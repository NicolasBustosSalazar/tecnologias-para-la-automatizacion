import { useMemo, useState, type FormEvent } from 'react';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import {
  StepViewContainer,
  type StepViewItem,
} from '../../../../components/layout/StepViewContainer';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { transformEdoToTransferFunction } from '../../../../core/math/blocks/edoTransform';
import { formatNumericRationalLatex } from '../../../../core/math/polynomial/latex';
import type { AcademicModuleId, EdoTransformResult } from '../../../../core/math/types';

export interface EdoInputPanelProps {
  edoDraft: string;
  edoResult: EdoTransformResult | null;
  displayDecimals: 2 | 3;
  showAllSteps: boolean;
  onDraftChange: (value: string) => void;
  onApplyEdo: (result: EdoTransformResult, rawInput: string) => void;
  onResetEdo: () => void;
  onSwitchToBlocks: () => void;
  onNavigateModule: (moduleId: AcademicModuleId) => void;
  onToggleShowAllSteps: () => void;
}

const EDO_EXAMPLES: readonly { label: string; expression: string }[] = [
  { label: "y'' + 2y' + 5y = 5r", expression: "y'' + 2y' + 5y = 5r" },
  { label: 'd²y/dt² + 2 dy/dt + 5y = 5r', expression: 'd^2y/dt^2 + 2 dy/dt + 5y = 5r' },
  { label: "y' + 3y = 6r", expression: "y' + 3y = 6r" },
];

/**
 * Panel de entrada alternativa por Ecuación Diferencial Ordinaria lineal (RF-08, CU-06, SEC-01 Contexto 2).
 * Valida en vivo sin eval/Function, aplica Transformada de Laplace con condiciones iniciales nulas,
 * despeja P(s) = Y(s)/R(s) paso a paso y actualiza el store manteniendo visibles los pasos bajo SUP-03.
 */
export function EdoInputPanel({
  edoDraft,
  edoResult,
  displayDecimals,
  showAllSteps,
  onDraftChange,
  onApplyEdo,
  onResetEdo,
  onSwitchToBlocks,
  onNavigateModule,
  onToggleShowAllSteps,
}: EdoInputPanelProps) {
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const liveEvaluation = useMemo(() => {
    const trimmed = edoDraft.trim();
    if (trimmed.length === 0) {
      return { status: 'empty' as const };
    }
    try {
      const result = transformEdoToTransferFunction(trimmed, {
        decimals: displayDecimals,
        semanticColors: true,
      });
      return {
        status: 'valid' as const,
        result,
        pLatex: formatNumericRationalLatex(result.transferFunction, {
          decimals: displayDecimals,
          semanticColors: true,
        }),
      };
    } catch (err) {
      return {
        status: 'error' as const,
        error:
          err instanceof Error
            ? err.message
            : 'No se pudo interpretar la ecuación diferencial ingresada.',
      };
    }
  }, [edoDraft, displayDecimals]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitAttempted(true);
    if (liveEvaluation.status !== 'valid') {
      return;
    }
    onApplyEdo(liveEvaluation.result, edoDraft.trim());
  };

  const stepItems = useMemo<StepViewItem[]>(() => {
    if (!edoResult) {
      return [];
    }
    return edoResult.steps.map((step) => ({
      id: step.id,
      title: step.title,
      summary: step.summary,
      content: (
        <div className="space-y-3">
          <div className="flex justify-end">
            <HelpTrigger topicId={step.helpTopicId ?? 'lazo-cerrado'} align="right" />
          </div>
          <div className="space-y-2 rounded-lg bg-[var(--surface-subtle)] p-4">
            {step.latexBlocks.map((latex, idx) => (
              <div key={`${step.id}-eq-${idx}`} className="overflow-x-auto py-1">
                <KatexFormula displayMode expression={latex} />
              </div>
            ))}
          </div>
        </div>
      ),
    }));
  }, [edoResult]);

  const visibleError =
    liveEvaluation.status === 'error'
      ? liveEvaluation.error
      : submitAttempted && liveEvaluation.status === 'empty'
        ? 'Ingresá una ecuación diferencial lineal antes de aplicar Laplace.'
        : null;

  return (
    <div className="space-y-4">
      <section
        aria-label="Panel de entrada por EDO"
        className="space-y-4 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-xs md:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-brand-primary)]">
              RF-08
            </span>
            <h3 className="text-sm font-semibold text-[var(--on-surface)]">
              Obtener P(s) = Y(s)/R(s) desde una EDO lineal
            </h3>
          </div>
          <HelpTrigger topicId="lazo-cerrado" align="right" />
        </div>

        <p className="text-xs leading-relaxed text-[var(--on-surface-muted)]">
          Ingresá una ecuación diferencial lineal con coeficientes constantes (condiciones iniciales
          nulas, orden 1 a 8) en notación prima (<code className="font-mono">y&apos;&apos;</code>) o
          de Leibniz (<code className="font-mono">d^2y/dt^2</code>).
        </p>

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div>
            <label
              htmlFor="edo-expression-input"
              className="block text-xs font-semibold text-[var(--on-surface)]"
            >
              Ecuación diferencial lineal (EDO)
            </label>
            <input
              id="edo-expression-input"
              type="text"
              value={edoDraft}
              onChange={(event) => {
                onDraftChange(event.target.value);
                setSubmitAttempted(false);
              }}
              placeholder="ej. y'' + 2y' + 5y = 5r  o  d^2y/dt^2 + 2 dy/dt + 5y = 5r"
              autoComplete="off"
              spellCheck={false}
              className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 print:hidden">
            <span className="text-[11px] font-medium text-[var(--on-surface-muted)]">
              Ejemplos:
            </span>
            {EDO_EXAMPLES.map((example) => (
              <button
                key={example.expression}
                type="button"
                onClick={() => {
                  onDraftChange(example.expression);
                  setSubmitAttempted(false);
                }}
                className="rounded-md bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[11px] text-[var(--on-surface)] transition-colors hover:bg-slate-200/80"
              >
                {example.label}
              </button>
            ))}
          </div>

          {liveEvaluation.status === 'valid' && (
            <div
              aria-label="Vista previa LaTeX de la EDO"
              className="space-y-1.5 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3"
            >
              <p className="text-[11px] font-semibold text-[var(--on-surface-muted)]">
                Vista previa en tiempo real
              </p>
              <div className="overflow-x-auto">
                <KatexFormula
                  displayMode
                  expression={`${liveEvaluation.result.originalEdoLatex} \\;\\Longrightarrow\\; P(s) = ${liveEvaluation.pLatex}`}
                />
              </div>
            </div>
          )}

          {visibleError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              {visibleError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              {edoResult && (
                <button
                  type="button"
                  onClick={onResetEdo}
                  className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
                >
                  Nueva EDO
                </button>
              )}
              <button
                type="button"
                onClick={onSwitchToBlocks}
                className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                Iniciar nuevo diagrama de bloques
              </button>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-primary)] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
            >
              Aplicar Transformada de Laplace y cargar P(s)
            </button>
          </div>
        </form>
      </section>

      {edoResult && (
        <section aria-label="Desarrollo paso a paso de la EDO" className="space-y-4">
          <div
            role="status"
            className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/60 p-4 text-xs text-teal-950"
          >
            <p className="font-semibold">
              P(s) cargada en el estado global y en la Radiografía del Sistema (CU-06 · SUP-03)
            </p>
            <p className="text-teal-900">
              Al provenir de una EDO se dispone de P(s) = Y(s)/R(s) y q(s), por lo que{' '}
              <strong>Residuos Gráficos y TIL</strong>, <strong>Estabilidad (Routh-Hurwitz)</strong>{' '}
              y <strong>Respuesta Transitoria</strong> quedan habilitados, mientras que{' '}
              <strong>Lugar de las Raíces</strong> permanece bloqueado por requerir G(s)H(s).
            </p>
            <div className="flex flex-wrap gap-2 pt-1 print:hidden">
              <button
                type="button"
                onClick={() => onNavigateModule('residuos-til')}
                className="rounded-md border border-teal-300 bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-teal-950 transition-colors hover:bg-teal-100"
              >
                Ir a Residuos Gráficos y TIL
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('estabilidad-routh')}
                className="rounded-md border border-teal-300 bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-teal-950 transition-colors hover:bg-teal-100"
              >
                Ir a Estabilidad (Routh-Hurwitz)
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('respuesta-transitoria')}
                className="rounded-md border border-teal-300 bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-teal-950 transition-colors hover:bg-teal-100"
              >
                Ir a Respuesta Transitoria
              </button>
            </div>
          </div>

          <StepViewContainer
            key={edoResult.originalEdoLatex}
            steps={stepItems}
            showAllSteps={showAllSteps}
            onToggleShowAllSteps={onToggleShowAllSteps}
            sectionLabel="Pasos de Transformada de Laplace de la EDO"
          />
        </section>
      )}
    </div>
  );
}
