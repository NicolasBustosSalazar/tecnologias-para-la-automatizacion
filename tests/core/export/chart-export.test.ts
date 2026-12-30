import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  exportChartAsPng,
  exportChartAsSvg,
  findActiveChartSvg,
  findAllChartSvgs,
  serializeSvgElement,
  triggerPrintableSummary,
} from '../../../src/core/export/chartExport';

describe('Exportación de gráficos SVG/PNG e impresión PDF (TC-03-05, RF-02, ADR-002)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('TC-03-05a: serializa un <svg> válido con xmlns y estilos semánticos embebidos', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('data-export-chart', 'true');
    svg.setAttribute('viewBox', '0 0 400 300');
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', '0');
    line.setAttribute('y1', '150');
    line.setAttribute('x2', '400');
    line.setAttribute('y2', '150');
    svg.appendChild(line);
    document.body.appendChild(svg);

    expect(findActiveChartSvg()).toBe(svg);

    const serialized = serializeSvgElement(svg);
    expect(serialized.ok).toBe(true);
    if (serialized.ok) {
      expect(serialized.svgMarkup).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(serialized.svgMarkup).toContain('<style');
      expect(serialized.svgMarkup).toContain('--ctrl-pole');
      expect(serialized.svgMarkup).toContain('.ctrl-chart-label-halo');
      expect(serialized.blob.type).toContain('image/svg+xml');
    }

    // Exportación SVG dispara descarga controlada con nombre saneado
    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-svg-url');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    const downloadRes = exportChartAsSvg(svg, 'TP8 - Ejercicio 2 / LGR');
    expect(downloadRes.ok).toBe(true);
    if (downloadRes.ok) {
      expect(downloadRes.filename).toBe('tp8-ejercicio-2-lgr.svg');
    }
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-svg-url');
  });

  it('TC-03-05b: maneja de forma segura la ausencia de gráfico SVG activo e ignora íconos decorativos', async () => {
    // Un ícono UI aria-hidden="true" NO debe ser seleccionado como gráfico exportable
    const iconSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    iconSvg.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iconSvg);

    expect(findActiveChartSvg()).toBeNull();

    const serFail = serializeSvgElement(null);
    expect(serFail.ok).toBe(false);
    if (!serFail.ok) {
      expect(serFail.error).toMatch(/gráfico/i);
    }

    const svgFail = exportChartAsSvg(null, 'test');
    expect(svgFail.ok).toBe(false);

    const pngFail = await exportChartAsPng(null, 'test');
    expect(pngFail.ok).toBe(false);
  });

  it('TC-03-05c: invoca window.print() de manera defensiva para resumen PDF y maneja fallo controlado en PNG sin contexto 2D', async () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const res = triggerPrintableSummary();
    expect(res).toEqual({ ok: true });
    expect(printSpy).toHaveBeenCalledTimes(1);

    // En jsdom sin canvas 2D nativo, exportChartAsPng retorna error controlado sin excepción
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 200 100');
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const pngRes = await exportChartAsPng(svg, 'test-png');
    expect(pngRes.ok).toBe(false);
    if (!pngRes.ok) {
      expect(pngRes.error).toMatch(/contexto 2D/i);
    }
  });

  it('AUD-MA5-04: lista múltiples gráficos con findAllChartSvgs y prioriza el visible en viewport', () => {
    const svg1 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg1.setAttribute('data-export-chart', 'true');
    svg1.setAttribute('aria-label', 'Gráfico 1');
    const svg2 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg2.setAttribute('data-export-chart', 'true');
    svg2.setAttribute('aria-label', 'Gráfico 2');
    document.body.append(svg1, svg2);

    expect(findAllChartSvgs(document)).toEqual([svg1, svg2]);

    // svg1 desplazado fuera del viewport arriba, svg2 visible en pantalla
    vi.spyOn(svg1, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: -500,
      top: -500,
      bottom: -100,
      left: 0,
      right: 600,
      width: 600,
      height: 400,
      toJSON: () => ({}),
    });
    vi.spyOn(svg2, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 120,
      top: 120,
      bottom: 460,
      left: 0,
      right: 600,
      width: 600,
      height: 340,
      toJSON: () => ({}),
    });

    expect(findActiveChartSvg(document)).toBe(svg2);
  });
});
