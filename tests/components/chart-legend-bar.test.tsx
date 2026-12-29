import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChartLegendBar } from '../../src/components/charts/ChartLegendBar';

describe('ChartLegendBar — Leyenda fija oficial (RF-05, SRS Sec. 2.2, TC-05-03)', () => {
  it('TC-05-03a: renderiza todos los símbolos SVG oficiales del plano s (△, ○, ×, vectores, asíntotas)', () => {
    const { container } = render(<ChartLegendBar variant="s-plane" />);

    const region = screen.getByRole('region', { name: /Leyenda de símbolos del plano s/i });
    expect(region).toBeInTheDocument();

    const expectedKeys = ['pole', 'complex-pole', 'zero', 'input-pole', 'vector', 'asymptote'];
    for (const key of expectedKeys) {
      const item = container.querySelector(`[data-legend-item="${key}"]`);
      expect(item).not.toBeNull();
      const svg = item!.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg).not.toHaveAttribute('data-export-chart', 'true');
    }

    // Verificar primitivas SVG exactas de SRS Sec. 2.2
    expect(container.querySelector('[data-legend-item="pole"] polygon')).not.toBeNull();
    expect(container.querySelector('[data-legend-item="zero"] circle')).not.toBeNull();
    expect(container.querySelector('[data-legend-item="input-pole"] path')).not.toBeNull();
    expect(
      container.querySelector('[data-legend-item="vector"] line[stroke-dasharray]')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-legend-item="asymptote"] line[stroke-dasharray]')
    ).not.toBeNull();

    // Textos pedagógicos visibles
    expect(region).toHaveTextContent(/Polo/i);
    expect(region).toHaveTextContent(/±jω/);
    expect(region).toHaveTextContent(/Cero/i);
    expect(region).toHaveTextContent(/Entrada 1\/s/i);
    expect(region).toHaveTextContent(/Vectores/i);
    expect(region).toHaveTextContent(/Asíntotas/i);
  });

  it('TC-05-03b: renderiza todos los símbolos SVG oficiales del plano temporal (y(t), r(t), y(∞), bandas, métricas)', () => {
    const { container } = render(<ChartLegendBar variant="time-response" />);

    const region = screen.getByRole('region', {
      name: /Leyenda de referencias de la respuesta temporal/i,
    });
    expect(region).toBeInTheDocument();

    const expectedKeys = [
      'output-y',
      'reference-r',
      'final-value',
      'settling-bands',
      'time-metrics',
    ];
    for (const key of expectedKeys) {
      const item = container.querySelector(`[data-legend-item="${key}"]`);
      expect(item).not.toBeNull();
      expect(item!.querySelector('svg')).not.toBeNull();
    }

    expect(region).toHaveTextContent(/y\(t\)/i);
    expect(region).toHaveTextContent(/r\(t\)\s*=\s*1\(t\)/i);
    expect(region).toHaveTextContent(/y\(∞\)/i);
    expect(region).toHaveTextContent(/±5%/);
    expect(region).toHaveTextContent(/±2%/);
    expect(region).toHaveTextContent(/±1%/);
  });

  it('TC-05-03c: soporta modo combinado (both), subconjuntos de ítems y nota explicativa opcional', () => {
    const { container, rerender } = render(
      <ChartLegendBar
        variant="both"
        note="Símbolos sincronizados con la Sección 2.2 del SRS."
      />
    );

    expect(container.querySelector('[data-legend-item="pole"]')).not.toBeNull();
    expect(container.querySelector('[data-legend-item="output-y"]')).not.toBeNull();
    expect(screen.getByText(/Sección 2\.2 del SRS/i)).toBeInTheDocument();

    // Filtrado por subconjunto explícito
    rerender(
      <ChartLegendBar
        variant="s-plane"
        sPlaneItems={['pole', 'zero', 'vector']}
      />
    );
    expect(container.querySelectorAll('[data-legend-item]')).toHaveLength(3);
    expect(container.querySelector('[data-legend-item="asymptote"]')).toBeNull();
  });
});
