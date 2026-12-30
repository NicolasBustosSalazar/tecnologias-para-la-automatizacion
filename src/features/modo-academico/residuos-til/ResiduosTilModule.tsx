import { useMemo } from 'react';
import { SPlaneChart } from '../../../components/charts/SPlaneChart';
import { HelpTrigger } from '../../../components/help/HelpTrigger';
import {
  StepViewContainer,
  type StepViewItem,
} from '../../../components/layout/StepViewContainer';
import { KatexFormula } from '../../../components/math/KatexFormula';
import { computeResiduesAndTil } from '../../../core/math/residues/til';
import type {
  Complex,
  InputSignalType,
  PoleOrZero,
  ResiduesResult,
} from '../../../core/math/types';
import { useControlStore } from '../../../store/useControlStore';
import { ResiduesVectorPanel } from './components/ResiduesVectorPanel';
import { TilTimeResponsePanel } from './components/TilTimeResponsePanel';

function formatNumberEs(value: number, decimals: 2 | 3): string {
  if (!Number.isFinite(value)) {
    return '—';
  }
  const clean = Math.abs(value) <= 1e-10 ? 0 : value;
  const rounded = Number(clean.toFixed(decimals));
  if (Math.abs(rounded - Math.round(rounded)) <= 1e-9) {
    return String(Math.round(rounded));
  }
  return rounded.toFixed(decimals).replace(/0+$/, '').replace('.', ',');
}

function formatComplexLabel(value: Complex, decimals: 2 | 3): string {
  if (Math.abs(value.im) <= 1e-6) {
    return formatNumberEs(value.re, decimals);
  }
  const imPart = formatNumberEs(Math.abs(value.im), decimals);
  if (Math.abs(value.re) <= 1e-6) {
    return `${value.im < 0 ? '−' : '+'}j${imPart}`;
  }
  return `${formatNumberEs(value.re, decimals)} ${value.im >= 0 ? '+' : '−'} j${imPart}`;
}

function describePoleBadge(pole: PoleOrZero, decimals: 2 | 3): {
  label: string;
  toneClass: string;
} {
  const multSuffix = pole.multiplicity > 1 ? ` (r = ${pole.multiplicity})` : '';
  if (pole.kind === 'input-pole') {
    return {
      label: `Entrada 1/s en s = 0${multSuffix}`,
      toneClass: 'border-slate-300 bg-slate-100 text-[var(--ctrl-input-pole)]',
    };
  }
  if (Math.abs(pole.value.im) > 1e-6) {
    return {
      label: `Polo complejo s = ${formatComplexLabel(pole.value, decimals)}${multSuffix}`,
      toneClass: 'border-purple-200 bg-purple-50 text-[var(--ctrl-pole-complex-label)]',
    };
  }
  return {
    label: `Polo real s = ${formatComplexLabel(pole.value, decimals)}${multSuffix}`,
    toneClass: 'border-red-200 bg-red-50 text-[var(--ctrl-pole)]',
  };
}

type ComputeState =
  | { status: 'missing-p' }
  | { status: 'error'; message: string }
  | { status: 'ready'; result: ResiduesResult };

/**
 * Módulo 5 de modo-academico: Residuos Gráficos, Polos Múltiples y Transformada Inversa de Laplace (TIL)
 * (RF-09, RF-10, RF-11, RF-03, RF-05, CU-07).
 */
export function ResiduosTilModule() {
  const closedLoopPEvaluated = useControlStore(
    (state) => state.activeSystem.radiography.closedLoopPEvaluated
  );
  const hasSymbolicK = useControlStore(
    (state) => state.activeSystem.radiography.closedLoopP?.hasSymbolicK ?? false
  );
  const gainK = useControlStore((state) => state.activeSystem.gainK);
  const inputSignal = useControlStore((state) => state.activeSystem.inputSignal);
  const displayDecimals = useControlStore((state) => state.ui.displayDecimals);
  const showAllSteps = useControlStore((state) => state.ui.showAllSteps);
  const setInputSignal = useControlStore((state) => state.setInputSignal);
  const toggleShowAllSteps = useControlStore((state) => state.toggleShowAllSteps);

  const computeState = useMemo<ComputeState>(() => {
    if (!closedLoopPEvaluated) {
      return { status: 'missing-p' };
    }
    try {
      const result = computeResiduesAndTil(closedLoopPEvaluated, inputSignal, {
        decimals: displayDecimals,
        semanticColors: true,
      });
      return { status: 'ready', result };
    } catch (err) {
      return {
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo calcular la expansión en residuos para la función P(s) activa.',
      };
    }
  }, [closedLoopPEvaluated, inputSignal, displayDecimals]);

  const handleSelectSignal = (nextSignal: InputSignalType) => {
    if (nextSignal !== inputSignal) {
      setInputSignal(nextSignal);
    }
  };

  const stepItems = useMemo<StepViewItem[]>(() => {
    if (computeState.status !== 'ready') {
      return [];
    }
    const { result } = computeState;
    const systemPoles = result.poles.filter((p) => p.kind !== 'input-pole');
    const inputPoles = result.poles.filter((p) => p.kind === 'input-pole');

    return result.steps.map((step) => {
      if (step.id === 'residues-step-residues') {
        return {
          id: step.id,
          title: step.title,
          summary: step.summary,
          content: (
            <ResiduesVectorPanel
              result={result}
              step={step}
              displayDecimals={displayDecimals}
            />
          ),
        };
      }

      if (step.id === 'residues-step-til') {
        return {
          id: step.id,
          title: step.title,
          summary: step.summary,
          content: (
            <TilTimeResponsePanel
              result={result}
              inputSignal={inputSignal}
              displayDecimals={displayDecimals}
            />
          ),
        };
      }

      if (step.id === 'residues-step-factorization') {
        return {
          id: step.id,
          title: step.title,
          summary: step.summary,
          content: (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs text-[var(--on-surface-muted)]">
                  Clasificación de polos de Y(s) en reales simples, múltiples (s + p)ʳ y complejos
                  conjugados en forma de completado de cuadrados [(s + σ)² + ω²] (RF-09).
                </p>
                <HelpTrigger topicId={step.helpTopicId ?? 'residuos-til'} align="right" />
              </div>

              <div className="space-y-2">
                {step.latexBlocks.map((expr, idx) => (
                  <div
                    key={`fact-block-${idx}`}
                    className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-3.5 py-2.5"
                  >
                    <KatexFormula displayMode expression={expr} />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {result.poles.map((pole, idx) => {
                  const badge = describePoleBadge(pole, displayDecimals);
                  return (
                    <span
                      key={`pole-badge-${idx}`}
                      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${badge.toneClass}`}
                    >
                      {badge.label}
                    </span>
                  );
                })}
                {result.zeros.map((zero, idx) => (
                  <span
                    key={`zero-badge-${idx}`}
                    className="inline-flex items-center rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-medium text-[var(--ctrl-zero)]"
                  >
                    Cero s = {formatComplexLabel(zero.value, displayDecimals)}
                    {zero.multiplicity > 1 ? ` (r = ${zero.multiplicity})` : ''}
                  </span>
                ))}
              </div>

              <SPlaneChart
                title="Plano complejo s — Ubicación de polos y ceros de Y(s)"
                poles={systemPoles}
                inputPoles={inputPoles}
                zeros={result.zeros}
                decimals={displayDecimals}
                legendItems={['pole', 'complex-pole', 'zero', 'input-pole']}
                legendNote="Mapa inicial de polos (△), ceros (○) y polo de entrada 1/s (×) antes del trazado de vectores de distancia."
              />
            </div>
          ),
        };
      }

      // Paso inicial: Formación de Y(s) = P(s)R(s)
      const degNum = Math.max(0, result.Y.num.length - 1);
      const degDen = Math.max(0, result.Y.den.length - 1);
      return {
        id: step.id,
        title: step.title,
        summary: step.summary,
        content: (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--on-surface-muted)]">
                <span className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-1 font-medium text-[var(--on-surface)]">
                  Grado N(s): {degNum} · Grado D(s): {degDen}
                </span>
                <span className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-1 font-medium text-[var(--on-surface)]">
                  Polos distintos: {result.poles.length} · Ceros distintos: {result.zeros.length}
                </span>
              </div>
              <HelpTrigger topicId={step.helpTopicId ?? 'residuos-til'} align="right" />
            </div>

            <div className="space-y-2">
              {step.latexBlocks.map((expr, idx) => (
                <div
                  key={`setup-block-${idx}`}
                  className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-3.5 py-2.5"
                >
                  <KatexFormula displayMode expression={expr} />
                </div>
              ))}
            </div>
          </div>
        ),
      };
    });
  }, [computeState, displayDecimals, inputSignal]);

  return (
    <div className="space-y-4">
      {/* Selector de señal de entrada R(s) (RF-09, SRS Sec. 1.3) */}
      <section
        role="region"
        aria-label="Selector de señal de entrada"
        className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[var(--on-surface)]">
                Señal de entrada R(s)
              </h2>
              {hasSymbolicK && (
                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-[var(--ctrl-gain)]">
                  K = {formatNumberEs(gainK, displayDecimals)}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--on-surface-muted)]">
              Seleccioná la excitación aplicada a P(s) para formar Y(s) = P(s)R(s) y recalcular
              residuos y y(t) en vivo.
            </p>
          </div>
          <HelpTrigger topicId="residuos-til" align="right" />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={inputSignal === 'step'}
            onClick={() => handleSelectSignal('step')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] sm:text-sm ${
              inputSignal === 'step'
                ? 'bg-[var(--color-brand-primary)] text-white shadow-xs'
                : 'border border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            <span>Escalón unitario</span>
            <span className="font-mono text-xs opacity-85">R(s) = 1/s</span>
          </button>

          <button
            type="button"
            aria-pressed={inputSignal === 'impulse'}
            onClick={() => handleSelectSignal('impulse')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] sm:text-sm ${
              inputSignal === 'impulse'
                ? 'bg-[var(--color-brand-primary)] text-white shadow-xs'
                : 'border border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            <span>Impulso unitario</span>
            <span className="font-mono text-xs opacity-85">R(s) = 1</span>
          </button>

          <button
            type="button"
            disabled
            aria-disabled="true"
            title="La entrada rampa R(s) = 1/s² (CT-14) está diferida a Fase 2 según SRS Sec. 1.3"
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-dashed border-[var(--surface-outline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--on-surface-muted)] opacity-75"
          >
            <span>Rampa 1/s²</span>
            <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 text-[10px] font-semibold">
              Fase 2
            </span>
          </button>
        </div>

        <p className="mt-2.5 text-[11px] leading-snug text-[var(--on-surface-muted)]">
          Nota de alcance (SRS Sec. 1.3): la entrada rampa R(s) = 1/s² con doble cruz en el origen
          (CT-14, TP4 Ej. 5b) queda diferida a Fase 2.
        </p>
      </section>

      {computeState.status === 'missing-p' && (
        <section
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 text-sm text-amber-950"
        >
          No hay una función de transferencia de lazo cerrado P(s) evaluable en el sistema activo.
          Ingresá un modelo en el panel superior o elegí un ejercicio del catálogo (ej. TP3-Ej5,
          TP3-Ej9 o TP4-Ej5).
        </section>
      )}

      {computeState.status === 'error' && (
        <section
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50/85 p-5 shadow-xs"
        >
          <p className="text-sm font-semibold text-red-900">
            No se puede calcular la expansión en residuos para el sistema actual
          </p>
          <p className="mt-1 text-xs leading-relaxed text-red-900">{computeState.message}</p>
        </section>
      )}

      {computeState.status === 'ready' && (
        <StepViewContainer
          steps={stepItems}
          showAllSteps={showAllSteps}
          onToggleShowAllSteps={toggleShowAllSteps}
          sectionLabel="Desarrollo paso a paso de Residuos y TIL"
        />
      )}
    </div>
  );
}

export default ResiduosTilModule;
