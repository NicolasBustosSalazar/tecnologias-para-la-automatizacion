import { useEffect, useId, useRef, useState } from 'react';
import {
  dispatchHelpOpenRequest,
  getHelpTopic,
  type HelpTabId,
} from '../../data/helpTopics';
import { useControlStore } from '../../store/useControlStore';
import { KatexFormula } from '../math/KatexFormula';

export interface HelpTriggerProps {
  /** Identificador del tema en HELP_TOPICS (compatible con CalculationStep.helpTopicId) */
  topicId: string;
  /** Etiqueta accesible opcional */
  label?: string;
  /** Alineación horizontal del popover desplegable */
  align?: 'left' | 'right';
  /** Clases CSS opcionales para el contenedor */
  className?: string;
  /** Callback opcional al solicitar abrir el panel lateral en un tema */
  onOpenInDrawer?: (topicId: string, tab: HelpTabId) => void;
}

/**
 * Ícono '?' SVG propio reutilizable junto a reglas, parámetros o pasos (RF-05, ADR-002).
 * Despliega un popover rápido con fórmula KaTeX (trust: false) y enlace directo al HelpDrawer
 * sin alterar el estado del cálculo activo. Si el topicId no existe, presenta un fallback seguro.
 */
export function HelpTrigger({
  topicId,
  label,
  align = 'left',
  className,
  onOpenInDrawer,
}: HelpTriggerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const popoverId = useId();

  const topic = getHelpTopic(topicId);
  const ariaLabel = label ?? (topic ? `Ayuda sobre ${topic.title}` : 'Ayuda contextual');

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleOpenInDrawer = () => {
    const targetTab: HelpTabId = topic?.drawerTab ?? 'guide';
    setOpen(false);
    if (onOpenInDrawer) {
      onOpenInDrawer(topic?.id ?? topicId, targetTab);
      return;
    }
    dispatchHelpOpenRequest({ tab: targetTab, topicId: topic?.id });
    useControlStore.getState().setHelpDrawerOpen(true);
  };

  return (
    <div ref={containerRef} className={`relative inline-flex items-center print:hidden ${className ?? ''}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? popoverId : undefined}
        title={ariaLabel}
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface-muted)] transition-colors hover:border-[var(--color-brand-primary)] hover:bg-blue-50 hover:text-[var(--color-brand-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-3.5 w-3.5"
        >
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={topic ? `Ayuda rápida: ${topic.title}` : 'Ayuda rápida'}
          className={`absolute top-full z-30 mt-2 w-72 max-w-[85vw] rounded-xl border border-[var(--surface-outline)] bg-[var(--surface-card)] p-3.5 text-left shadow-lg sm:w-80 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-brand-primary)]">
              {topic ? topic.sourceRef : 'RF-05'}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar ayuda rápida"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="h-3.5 w-3.5"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          {topic ? (
            <>
              <h4 className="mt-1.5 text-xs font-semibold text-[var(--on-surface)]">
                {topic.title}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[var(--on-surface-muted)]">
                {topic.summary}
              </p>
              {topic.latex && (
                <div className="mt-2 overflow-x-auto rounded-lg bg-[var(--surface-subtle)] px-2.5 py-2 text-xs">
                  <KatexFormula displayMode expression={topic.latex} />
                </div>
              )}
            </>
          ) : (
            <>
              <h4 className="mt-1.5 text-xs font-semibold text-[var(--on-surface)]">
                Tema no disponible en acceso rápido
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[var(--on-surface-muted)]">
                No se encontró un artículo específico para este tema. Podés consultar el Formulario
                oficial o la Guía de pantalla desde el panel de ayuda.
              </p>
            </>
          )}

          <div className="mt-3 border-t border-[var(--surface-outline-subtle)] pt-2.5">
            <button
              type="button"
              onClick={handleOpenInDrawer}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-brand-primary)] hover:underline"
            >
              <span>Ver en panel de ayuda</span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="h-3.5 w-3.5"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
