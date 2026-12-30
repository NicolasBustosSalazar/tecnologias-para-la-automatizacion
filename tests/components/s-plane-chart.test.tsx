import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SPlaneChart } from '../../src/components/charts/SPlaneChart';
import { serializeSvgElement } from '../../src/core/export/chartExport';

describe('SPlaneChart (TC-MA01-03, ADR-002, RF-02, RF-05, SRS Sec. 2.2)', () => {
  it('TC-MA01-03a: renderiza polos, polos complejos ±jω, ceros, entrada 1/s, vectores, asíntotas, eje desplazado y leyenda oficial', () => {
    const { container } = render(
      <SPlaneChart
        title="Plano s de prueba"
        poles={[
          { value: { re: -4, im: 0 }, multiplicity: 1, kind: 'pole' },
          { value: { re: -1, im: 2 }, multiplicity: 1, kind: 'pole' },
          { value: { re: -1, im: -2 }, multiplicity: 1, kind: 'pole' },
          { value: { re: -3, im: 0 }, multiplicity: 2, kind: 'pole' },
        ]}
        zeros={[{ value: { re: -2, im: 0 }, multiplicity: 1, kind: 'zero' }]}
        inputPoles={[{ value: { re: 0, im: 0 }, multiplicity: 1, kind: 'input-pole' }]}
        vectors={[
          {
            from: { re: -4, im: 0 },
            to: { re: -1, im: 2 },
            label: 'd₁',
          },
        ]}
        asymptotes={{ centroid: -2, anglesDeg: [90, -90] }}
        realAxisSegments={[{ from: -4, to: 0 }]}
        lociBranches={[
          [
            { re: -4, im: 0 },
            { re: -2, im: 0 },
            { re: -2, im: 3 },
          ],
        ]}
        closedLoopPoles={[{ re: -2, im: 1 }]}
        testPoint={{ re: -2, im: 1, valid: true, label: 's₁' }}
        shiftedAxisSigma={1}
      />
    );

    const svg = container.querySelector<SVGSVGElement>('svg[data-export-chart="true"]');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('aria-label')).toContain('Plano s de prueba');

    // Símbolos semánticos SRS Sec. 2.2
    expect(container.querySelectorAll('[data-splane-element="pole"]').length).toBe(4);
    expect(container.querySelectorAll('[data-splane-element="complex-pole-label"]').length).toBe(2);
    expect(container.querySelectorAll('[data-splane-element="zero"]').length).toBe(1);
    expect(container.querySelectorAll('[data-splane-element="input-pole"]').length).toBe(1);
    expect(container.querySelectorAll('[data-splane-element="vector"]').length).toBe(1);
    expect(container.querySelectorAll('[data-splane-element="asymptote"]').length).toBe(2);
    expect(container.querySelectorAll('[data-splane-element="real-axis-segment"]').length).toBe(1);
    expect(container.querySelectorAll('[data-splane-element="loci-branch"]').length).toBe(1);
    expect(container.querySelectorAll('[data-splane-element="shifted-axis"]').length).toBe(1);
    expect(container.querySelectorAll('[data-splane-element="test-point"]').length).toBe(1);

    // Leyenda fija obligatoria RF-05
    expect(screen.getByRole('region', { name: /leyenda de símbolos del plano s/i })).toBeInTheDocument();

    // Compatible con exportación SVG de RF-02 y halo de legibilidad en etiquetas (AUD-MA5-07)
    const vectorLabel = container.querySelector('[data-splane-element="vector"] text');
    expect(vectorLabel).not.toBeNull();
    expect(vectorLabel).toHaveClass('ctrl-chart-label-halo');
    expect(vectorLabel?.getAttribute('stroke')).toBe('var(--surface-card)');

    const exported = serializeSvgElement(svg);
    expect(exported.ok).toBe(true);
    if (exported.ok) {
      expect(exported.svgMarkup).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(exported.svgMarkup).toContain('.ctrl-chart-label-halo');
    }

    // Exportación directa por botón SVG en cabecera del gráfico (AUD-MA5-04)
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-splane');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: /Descargar Plano s de prueba en SVG/i }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    createUrlSpy.mockRestore();
    revokeUrlSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it('TC-MA01-03b: emite coordenada compleja al hacer clic y maneja estado vacío de forma segura', () => {
    const handleClick = vi.fn();
    const { container } = render(
      <SPlaneChart
        poles={[]}
        zeros={[]}
        xDomain={[-4, 4]}
        yDomain={[-4, 4]}
        onPlaneClick={handleClick}
      />
    );

    const svg = container.querySelector<SVGSVGElement>('svg[data-export-chart="true"]');
    expect(svg).not.toBeNull();

    // Simular bounding rect consistente con viewBox 640x400
    vi.spyOn(svg!, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 640,
      height: 400,
      right: 640,
      bottom: 400,
      toJSON: () => ({}),
    });

    // Clic en el centro exacto del área de trazado -> debe mapear cerca de (0, 0)
    fireEvent.click(svg!, { clientX: 336, clientY: 196 });
    expect(handleClick).toHaveBeenCalledTimes(1);
    const point = handleClick.mock.calls[0]![0] as { re: number; im: number };
    expect(Number.isFinite(point.re)).toBe(true);
    expect(Number.isFinite(point.im)).toBe(true);
  });
});
