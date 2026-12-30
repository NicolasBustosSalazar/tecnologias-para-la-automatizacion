/**
 * Utilidades de exportación de gráficos SVG/PNG e impresión PDF (RF-02, ADR-002).
 * Embebe tokens semánticos de cátedra (SRS Sec. 2.2) en el SVG exportado para que
 * conserve los colores oficiales fuera de la aplicación.
 */

const EMBEDDED_CHART_STYLES = `
:root {
  --surface-canvas: #f8fafc;
  --surface-card: #ffffff;
  --on-surface: #0f172a;
  --on-surface-muted: #475569;
  --ctrl-pole: #dc2626;
  --ctrl-pole-complex-label: #7c3aed;
  --ctrl-zero: #c2410c;
  --ctrl-input-pole: #334155;
  --ctrl-vector: #0284c7;
  --ctrl-asymptote: #ef4444;
  --ctrl-asymptote-alt: #475569;
  --ctrl-gain: #2563eb;
  --ctrl-characteristic: #b45309;
  --ctrl-geometric: #0e7490;
  --ctrl-temporal: #0f766e;
  font-family: "Inter", ui-sans-serif, system-ui, sans-serif;
}
svg {
  font-family: "Inter", ui-sans-serif, system-ui, sans-serif;
  background-color: #ffffff;
}
.ctrl-chart-label-halo {
  paint-order: stroke fill;
  stroke: #ffffff;
  stroke-width: 3.5px;
  stroke-linejoin: round;
}
`.trim();

export type SvgSerializeResult =
  | { ok: true; svgMarkup: string; blob: Blob }
  | { ok: false; error: string };

export type ChartExportResult =
  | { ok: true; filename: string }
  | { ok: false; error: string };

export function sanitizeFilenameSlug(raw: string, fallback = 'grafico-control'): string {
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized.length > 0 ? normalized.slice(0, 80) : fallback;
}

/**
 * Lista todos los gráficos SVG exportables presentes en el contenedor indicado (RF-02, AUD-MA5-04).
 * Excluye explícitamente íconos decorativos de interfaz (aria-hidden="true").
 */
export function findAllChartSvgs(root: ParentNode = document): SVGSVGElement[] {
  return Array.from(root.querySelectorAll<SVGSVGElement>('svg[data-export-chart="true"]'));
}

/**
 * Localiza el gráfico SVG exportable activo en la vista actual.
 * Cuando conviven múltiples gráficos (ej. "Ver todo desarrollado"), prioriza el primero visible
 * dentro del viewport y conserva el primero del DOM como fallback determinista (jsdom/SSR).
 */
export function findActiveChartSvg(root: ParentNode = document): SVGSVGElement | null {
  const all = findAllChartSvgs(root);
  if (all.length === 0) {
    return null;
  }
  if (all.length === 1 || typeof window === 'undefined') {
    return all[0]!;
  }
  const vh = window.innerHeight || 0;
  if (vh > 0) {
    const visible = all.find((svg) => {
      const rect = svg.getBoundingClientRect();
      return rect.height > 0 && rect.bottom > 80 && rect.top < vh - 40;
    });
    if (visible) {
      return visible;
    }
  }
  return all[0]!;
}

/**
 * Clona un nodo <svg>, añade xmlns y estilos semánticos embebidos, y lo serializa a XML/Blob.
 */
export function serializeSvgElement(
  svgElement: SVGSVGElement | null | undefined
): SvgSerializeResult {
  if (!svgElement || svgElement.tagName.toLowerCase() !== 'svg') {
    return {
      ok: false,
      error: 'No hay ningún gráfico SVG activo en la vista actual para exportar.',
    };
  }

  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  const viewBox = clone.getAttribute('viewBox');
  if (viewBox && (!clone.getAttribute('width') || !clone.getAttribute('height'))) {
    const parts = viewBox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3])) {
      clone.setAttribute('width', String(parts[2]));
      clone.setAttribute('height', String(parts[3]));
    }
  }

  const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  styleEl.textContent = EMBEDDED_CHART_STYLES;
  clone.insertBefore(styleEl, clone.firstChild);

  const serializer = new XMLSerializer();
  const body = serializer.serializeToString(clone);
  const svgMarkup = `<?xml version="1.0" encoding="UTF-8"?>\n${body}`;
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });

  return { ok: true, svgMarkup, blob };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportChartAsSvg(
  svgElement: SVGSVGElement | null | undefined,
  filenameBase = 'grafico-control'
): ChartExportResult {
  const serialized = serializeSvgElement(svgElement);
  if (!serialized.ok) {
    return serialized;
  }
  const filename = `${sanitizeFilenameSlug(filenameBase)}.svg`;
  triggerBlobDownload(serialized.blob, filename);
  return { ok: true, filename };
}

export async function exportChartAsPng(
  svgElement: SVGSVGElement | null | undefined,
  filenameBase = 'grafico-control',
  scale = 2
): Promise<ChartExportResult> {
  const serialized = serializeSvgElement(svgElement);
  if (!serialized.ok) {
    return serialized;
  }

  const width = Number(svgElement!.getAttribute('width')) || 800;
  const height = Number(svgElement!.getAttribute('height')) || 500;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      ok: false,
      error: 'El navegador no pudo inicializar el contexto 2D para rasterizar el PNG.',
    };
  }

  const svgUrl = URL.createObjectURL(serialized.blob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('No se pudo decodificar el gráfico SVG para PNG.'));
      img.src = svgUrl;
    });

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const pngBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
    if (!pngBlob) {
      return {
        ok: false,
        error: 'No se pudo generar el archivo PNG desde el lienzo temporal.',
      };
    }

    const filename = `${sanitizeFilenameSlug(filenameBase)}.png`;
    triggerBlobDownload(pngBlob, filename);
    return { ok: true, filename };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error al exportar el gráfico en PNG.',
    };
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export function triggerPrintableSummary(): { ok: true } | { ok: false; error: string } {
  if (typeof window === 'undefined' || typeof window.print !== 'function') {
    return { ok: false, error: 'La función de impresión no está disponible en este entorno.' };
  }
  window.print();
  return { ok: true };
}
