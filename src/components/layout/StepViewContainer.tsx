import { useState, type ReactNode } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  LayersViewIcon,
} from '../icons/AppIcons';

export interface StepViewItem {
  id: string;
  title: string;
  summary?: string;
  content: ReactNode;
}

export interface StepViewContainerProps {
  steps: StepViewItem[];
  showAllSteps: boolean;
  onToggleShowAllSteps: () => void;
  initialStepIndex?: number;
  onStepChange?: (stepIndex: number) => void;
  sectionLabel?: string;
}

function clampStepIndex(index: number, length: number): number {
  if (length <= 0) {
    return 0;
  }
  return Math.min(Math.max(index, 0), length - 1);
}

/**
 * Contenedor transversal de resolución guiada paso a paso vs. vista completa (RF-03, CU-04).
 * Por defecto muestra expandido únicamente el paso activo; "Ver todo desarrollado" despliega
 * todas las tarjetas en orden continuo y permite regresar sin perder índice ni estado.
 */
export function StepViewContainer({
  steps,
  showAllSteps,
  onToggleShowAllSteps,
  initialStepIndex = 0,
  onStepChange,
  sectionLabel = 'Desarrollo guiado paso a paso',
}: StepViewContainerProps) {
  const [rawStepIndex, setRawStepIndex] = useState<number>(() =>
    clampStepIndex(initialStepIndex, steps.length)
  );

  if (steps.length === 0) {
    return (
      <section
        aria-label={sectionLabel}
        className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 text-sm text-[var(--on-surface-muted)]"
      >
        No hay pasos disponibles para mostrar en este módulo.
      </section>
    );
  }

  const activeIndex = clampStepIndex(rawStepIndex, steps.length);
  const currentStep = steps[activeIndex];
  const isFirst = activeIndex === 0;
  const isLast = activeIndex === steps.length - 1;

  const goToStep = (nextIndex: number) => {
    const clamped = clampStepIndex(nextIndex, steps.length);
    setRawStepIndex(clamped);
    onStepChange?.(clamped);
  };

  return (
    <section aria-label={sectionLabel} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-4 py-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--on-surface)]">
            {showAllSteps
              ? `Vista completa (${steps.length} pasos)`
              : `Paso ${activeIndex + 1} de ${steps.length}`}
          </span>

          {!showAllSteps && (
            <nav aria-label="Navegación directa entre pasos" className="flex flex-wrap items-center gap-1.5">
              {steps.map((step, idx) => {
                const isCurrent = idx === activeIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => goToStep(idx)}
                    aria-label={`Ir al paso ${idx + 1}: ${step.title}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`h-7 min-w-7 rounded-md px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] ${
                      isCurrent
                        ? 'bg-[var(--color-brand-primary)] text-white'
                        : 'border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] text-[var(--on-surface-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleShowAllSteps}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
        >
          <LayersViewIcon className="h-4 w-4 text-[var(--color-brand-primary)]" />
          {showAllSteps ? 'Volver a paso a paso' : 'Ver todo desarrollado'}
        </button>
      </div>

      {showAllSteps ? (
        <div className="space-y-4">
          {steps.map((step, idx) => (
            <article
              key={step.id}
              className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-5 shadow-xs"
            >
              <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-[var(--surface-outline-subtle)] pb-2.5">
                <h3 className="text-base font-semibold text-[var(--on-surface)]">
                  <span className="mr-2 text-xs font-semibold uppercase tracking-wide text-[var(--ctrl-gain)]">
                    Paso {idx + 1}
                  </span>
                  {step.title}
                </h3>
              </div>
              {step.summary && (
                <p className="mb-3 text-sm text-[var(--on-surface-muted)]">{step.summary}</p>
              )}
              <div>{step.content}</div>
            </article>
          ))}
        </div>
      ) : (
        currentStep && (
          <article className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-5 shadow-xs">
            <div className="mb-3 border-b border-[var(--surface-outline-subtle)] pb-2.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ctrl-gain)]">
                Paso {activeIndex + 1} de {steps.length}
              </p>
              <h3 className="mt-1 text-base font-semibold text-[var(--on-surface)]">
                {currentStep.title}
              </h3>
              {currentStep.summary && (
                <p className="mt-1 text-sm text-[var(--on-surface-muted)]">
                  {currentStep.summary}
                </p>
              )}
            </div>

            <div className="min-h-[4rem]">{currentStep.content}</div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--surface-outline-subtle)] pt-4 print:hidden">
              <button
                type="button"
                disabled={isFirst}
                onClick={() => goToStep(activeIndex - 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3.5 py-2 text-sm font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeftIcon className="h-4 w-4" />
                Paso anterior
              </button>

              <button
                type="button"
                disabled={isLast}
                onClick={() => goToStep(activeIndex + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brand-primary)] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Paso siguiente
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          </article>
        )
      )}
    </section>
  );
}
