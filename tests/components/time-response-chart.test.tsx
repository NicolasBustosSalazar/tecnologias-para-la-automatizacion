import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TimeResponseChart } from '../../src/components/charts/TimeResponseChart';
import { serializeSvgElement } from '../../src/core/export/chartExport';

const SAMPLE_CURVE = Array.from({ length: 21 }, (_, idx) => {
  const t = idx * 0.25;
  const y = 1 - Math.exp(-t) * (Math.cos(2 * t) + 0.5 * Math.sin(2 * t));
  return { t, y };
});

describe('TimeResponseChart (TC-MA01-04, ADR-002, RF-02, RF-05, RF-11, RF-22)', () => {
  it('TC-MA01-04a: renderiza curva y(t), referencia r(t), y(∞), bandas, marcadores, controles de animación y leyenda', () => {
    const { container } = render(
      <TimeResponseChart
        title="Respuesta al escalón"
        samples={SAMPLE_CURVE}
        referenceValue={1}
        yFinal={1}
        settlingBands={[
          { percent: 5, label: '±5%' },
          { percent: 2, label: '±2%' },
        ]}
        markers={[
          { id: 'tp', t: 1.57, y: 1.208, label: 'tₚ' },
          { id: 'ts2', t: 4, y: 1, label: 'tₛ₂%' },
        ]}
        animatable
      />
    );

    const svg = container.querySelector<SVGSVGElement>('svg[data-export-chart="true"]');
    expect(svg).not.toBeNull();
    expect(container.querySelector('[data-time-element="curve-y"]')).not.toBeNull();
    expect(container.querySelector('[data-time-element="reference-r"]')).not.toBeNull();
    expect(container.querySelector('[data-time-element="final-value"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-time-element="settling-band"]').length).toBe(2);
    expect(container.querySelectorAll('[data-time-element="marker"]').length).toBe(2);

    // Leyenda fija obligatoria RF-05
    expect(
      screen.getByRole('region', { name: /leyenda de referencias de la respuesta temporal/i })
    ).toBeInTheDocument();

    // Controles de animación reproducir / pausar / reiniciar (RF-11)
    const playPauseBtn = screen.getByRole('button', { name: /reproducir|pausar/i });
    const resetBtn = screen.getByRole('button', { name: /reiniciar/i });
    fireEvent.click(playPauseBtn);
    expect(screen.getByRole('button', { name: /pausar/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /pausar/i }));
    expect(screen.getByRole('button', { name: /reproducir/i })).toBeInTheDocument();
    fireEvent.click(resetBtn);

    // Compatible con exportación SVG de RF-02
    const exported = serializeSvgElement(svg);
    expect(exported.ok).toBe(true);
  });

  it('TC-MA01-04b: maneja muestras vacías o valores no finitos de forma segura sin producir NaN en SVG', () => {
    const { container, rerender } = render(<TimeResponseChart samples={[]} />);
    expect(screen.getByText(/no hay datos válidos para graficar/i)).toBeInTheDocument();

    rerender(
      <TimeResponseChart
        samples={[
          { t: 0, y: 0 },
          { t: 1, y: Number.NaN },
          { t: 2, y: Number.POSITIVE_INFINITY },
          { t: 3, y: 1 },
        ]}
        yFinal={Number.NaN}
      />
    );

    const path = container.querySelector<SVGPathElement>('[data-time-element="curve-y"]');
    expect(path).not.toBeNull();
    const dAttr = path?.getAttribute('d') ?? '';
    expect(dAttr).not.toContain('NaN');
    expect(dAttr).not.toContain('Infinity');
  });

  it('AUD-MA5-06 / AUD-MA5-04: mantiene estable el bucle requestAnimationFrame entre frames y permite exportar SVG directo', () => {
    const callbacks: FrameRequestCallback[] = [];
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      callbacks.push(cb);
      return callbacks.length;
    });
    const cafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const nowSpy = vi.spyOn(performance, 'now').mockReturnValue(1000);

    const { unmount } = render(
      <TimeResponseChart
        title="Curva de prueba rAF"
        samples={SAMPLE_CURVE}
        animatable
        animationDurationMs={1000}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /^Reproducir$/i }));
    expect(rafSpy).toHaveBeenCalledTimes(1);

    // Ejecutar 3 frames intermedios: no debe cancelarse ni reiniciarse el efecto entre frames
    act(() => {
      callbacks[0]?.(1200);
    });
    act(() => {
      callbacks[1]?.(1500);
    });
    act(() => {
      callbacks[2]?.(1800);
    });
    expect(cafSpy).toHaveBeenCalledTimes(0);
    expect(screen.getByText(/Avance:\s*80%/i)).toBeInTheDocument();

    // Finalizar animación
    act(() => {
      callbacks[3]?.(2050);
    });
    expect(screen.getByRole('button', { name: /^Reproducir$/i })).toBeInTheDocument();
    expect(screen.getByText(/Avance:\s*100%/i)).toBeInTheDocument();

    // Botón directo SVG (AUD-MA5-04)
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-time-svg');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: /Descargar Curva de prueba rAF en SVG/i }));
    expect(clickSpy).toHaveBeenCalledTimes(1);

    unmount();
    rafSpy.mockRestore();
    cafSpy.mockRestore();
    nowSpy.mockRestore();
    createUrlSpy.mockRestore();
    revokeUrlSpy.mockRestore();
    clickSpy.mockRestore();
  });
});
