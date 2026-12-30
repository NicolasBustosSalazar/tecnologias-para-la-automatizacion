import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  exportChartAsPng,
  exportChartAsSvg,
  findActiveChartSvg,
  findAllChartSvgs,
  sanitizeFilenameSlug,
  triggerBlobDownload,
  triggerPrintableSummary,
} from '../../../core/export/chartExport';
import { MAX_CTRLPROJ_BYTES } from '../../../core/persistence/ctrlprojSchema';
import { useControlStore } from '../../../store/useControlStore';

interface FeedbackMessage {
  kind: 'success' | 'error';
  text: string;
}

/**
 * Controles de proyecto en Header (RF-02, CU-02, SEC-03):
 * - Edición inline de projectName
 * - Exportar / Importar archivo .ctrlproj validado
 * - Descargar gráfico SVG / PNG e imprimir resumen PDF
 */
export function ProjectIOControls() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [availableCharts, setAvailableCharts] = useState<Array<{ index: number; label: string }>>(
    []
  );
  const [selectedChartIndex, setSelectedChartIndex] = useState<number>(0);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const projectName = useControlStore((state) => state.activeSystem.projectName);
  const sourcePresetId = useControlStore((state) => state.activeSystem.sourcePresetId);
  const setProjectName = useControlStore((state) => state.setProjectName);
  const exportProjectJson = useControlStore((state) => state.exportProjectJson);
  const importProjectJson = useControlStore((state) => state.importProjectJson);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleNameBlur = () => {
    if (projectName.trim().length === 0) {
      setProjectName('Proyecto sin título');
    }
  };

  const handleExportCtrlProj = () => {
    try {
      const json = exportProjectJson();
      const filename = `${sanitizeFilenameSlug(projectName, 'proyecto-control')}.ctrlproj`;
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      triggerBlobDownload(blob, filename);
      setFeedback({ kind: 'success', text: `Proyecto exportado como ${filename}.` });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Error al exportar el proyecto.',
      });
    }
    setMenuOpen(false);
  };

  const handleTriggerImport = () => {
    setMenuOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    if (file.size > MAX_CTRLPROJ_BYTES) {
      setFeedback({
        kind: 'error',
        text: `El archivo supera el tamaño máximo permitido de 256 KB (${Math.ceil(file.size / 1024)} KB).`,
      });
      return;
    }
    try {
      const text = await file.text();
      const result = importProjectJson(text);
      if (result.ok) {
        setFeedback({ kind: 'success', text: `Archivo "${file.name}" importado correctamente.` });
      } else {
        setFeedback({
          kind: 'error',
          text: result.error ?? 'El archivo .ctrlproj es inválido.',
        });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'No se pudo leer el archivo seleccionado.',
      });
    }
  };

  const resolveSelectedChartSvg = (): { svg: SVGSVGElement | null; slugBase: string } => {
    const all = findAllChartSvgs();
    if (all.length > 1) {
      const target = all[selectedChartIndex] ?? findActiveChartSvg();
      const chartLabel = target?.getAttribute('aria-label')?.trim();
      return {
        svg: target,
        slugBase: chartLabel ? `${projectName}-${chartLabel}` : projectName,
      };
    }
    return { svg: findActiveChartSvg(), slugBase: projectName };
  };

  const handleToggleMenu = () => {
    setMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        const charts = findAllChartSvgs().map((svg, index) => ({
          index,
          label: svg.getAttribute('aria-label')?.trim() || `Gráfico ${index + 1}`,
        }));
        setAvailableCharts(charts);
        setSelectedChartIndex((curr) => (curr < charts.length ? curr : 0));
      }
      return next;
    });
  };

  const handleExportSvg = () => {
    const { svg, slugBase } = resolveSelectedChartSvg();
    const res = exportChartAsSvg(svg, slugBase);
    if (res.ok) {
      setFeedback({ kind: 'success', text: `Gráfico exportado como ${res.filename}.` });
    } else {
      setFeedback({ kind: 'error', text: res.error });
    }
    setMenuOpen(false);
  };

  const handleExportPng = async () => {
    setMenuOpen(false);
    const { svg, slugBase } = resolveSelectedChartSvg();
    const res = await exportChartAsPng(svg, slugBase);
    if (res.ok) {
      setFeedback({ kind: 'success', text: `Gráfico exportado como ${res.filename}.` });
    } else {
      setFeedback({ kind: 'error', text: res.error });
    }
  };

  const handlePrint = () => {
    setMenuOpen(false);
    const res = triggerPrintableSummary();
    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
    }
  };

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <label htmlFor="project-name-input" className="sr-only">
          Nombre del proyecto
        </label>
        <input
          id="project-name-input"
          type="text"
          value={projectName}
          maxLength={120}
          onChange={(event) => setProjectName(event.target.value)}
          onBlur={handleNameBlur}
          placeholder="Nombre del proyecto"
          className="w-48 rounded-md border border-transparent bg-transparent px-2 py-1 text-xs font-medium text-[var(--on-surface)] transition-colors hover:border-[var(--surface-outline)] focus:border-[var(--color-brand-primary)] focus:bg-[var(--surface-card)] focus:outline-none sm:w-64"
        />
        {sourcePresetId && (
          <span className="hidden rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-brand-primary)] sm:inline-block">
            {sourcePresetId}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {feedback && (
          <div
            role={feedback.kind === 'error' ? 'alert' : 'status'}
            className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium ${
              feedback.kind === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <span className="max-w-xs truncate">{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar notificación"
              className="rounded px-1 text-xs opacity-75 hover:opacity-100"
            >
              ×
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".ctrlproj,.json,application/json"
          aria-label="Importar archivo .ctrlproj"
          onChange={handleFileChange}
          className="sr-only"
        />

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={handleToggleMenu}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Proyecto y exportación"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-4 w-4 text-[var(--on-surface-muted)]"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Proyecto</span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Acciones de proyecto y exportación"
              className="absolute right-0 z-30 mt-1.5 w-56 rounded-xl border border-[var(--surface-outline)] bg-[var(--surface-card)] p-1.5 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={handleExportCtrlProj}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]"
              >
                Exportar proyecto (.ctrlproj)
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={handleTriggerImport}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]"
              >
                Importar proyecto (.ctrlproj)
              </button>
              <div className="my-1 border-t border-[var(--surface-outline-subtle)]" />
              {availableCharts.length > 1 && (
                <div className="px-2.5 py-1.5">
                  <label
                    htmlFor="header-export-chart-select"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]"
                  >
                    Gráfico activo ({availableCharts.length})
                  </label>
                  <select
                    id="header-export-chart-select"
                    value={selectedChartIndex}
                    onChange={(event) => setSelectedChartIndex(Number(event.target.value))}
                    className="mt-1 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-canvas)] px-2 py-1 text-[11px] text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  >
                    {availableCharts.map((chart) => (
                      <option key={`chart-opt-${chart.index}`} value={chart.index}>
                        {chart.index + 1}. {chart.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={handleExportSvg}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]"
              >
                Descargar gráfico SVG
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleExportPng()}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]"
              >
                Descargar gráfico PNG
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={handlePrint}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]"
              >
                Imprimir resumen (PDF)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
