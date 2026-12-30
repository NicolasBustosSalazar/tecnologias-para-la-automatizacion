import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { SPlaneChart } from '../../../components/charts/SPlaneChart';
import { HelpTrigger } from '../../../components/help/HelpTrigger';
import {
  StepViewContainer,
  type StepViewItem,
} from '../../../components/layout/StepViewContainer';
import { KatexFormula } from '../../../components/math/KatexFormula';
import { formatNumericRationalLatex } from '../../../core/math/polynomial/latex';
import { formatNumberPlainEs } from '../../../core/math/routh/tableBuilder';
import {
  analyzeTransientResponse,
  type TransientAnalysisOutput,
} from '../../../core/math/transient';
import { useControlStore } from '../../../store/useControlStore';
import { InverseDesignPanel } from './components/InverseDesignPanel';
import { SystemParamsDualMethodCard } from './components/SystemParamsDualMethodCard';
import { TransientMetricsPanel } from './components/TransientMetricsPanel';

type TransientComputeState =
  | { status: 'missing-p' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      result: TransientAnalysisOutput;
      pLatex: string;
    };

function parsePositivePercent(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
    throw new Error(
      'La banda configurable x% debe ser un número finito estrictamente entre 0 y 100.'
    );
  }
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0 || value >= 100) {
    throw new Error(
      'La banda configurable x% debe ser un número finito estrictamente entre 0 y 100.'
    );
  }
  return value;
}

/**
 * Módulo 11 de modo-academico: Respuesta Transitoria y Diseño Inverso
 * (RF-21, RF-22, RF-23, RF-24, RF-03, RF-05, CU-10, CU-11, SUP-01, SUP-02, CT-09..CT-12).
 */
export function RespuestaTransitoriaModule() {
  const activeSystem = useControlStore((state) => state.activeSystem);
  const displayDecimals = useControlStore((state) => state.ui.displayDecimals);
  const showAllSteps = useControlStore((state) => state.ui.showAllSteps);
  const toggleShowAllSteps = useControlStore((state) => state.toggleShowAllSteps);
  const setGainK = useControlStore((state) => state.setGainK);
  const setActiveSystem = useControlStore((state) => state.setActiveSystem);

  const {
    projectId,
    gainK,
    G: openLoopG,
    H: openLoopH,
    radiography,
  } = activeSystem;

  const closedLoopPEvaluated = radiography.closedLoopPEvaluated;
  const closedLoopP = radiography.closedLoopP;
  const openLoopGH = radiography.openLoopGH;
  const characteristicPoly = radiography.characteristicPoly;
  const hasSymbolicK = Boolean(
    closedLoopP?.hasSymbolicK ||
      openLoopGH?.hasSymbolicK ||
      characteristicPoly?.some((c) => Math.abs(c.kCoeff) > 1e-12)
  );

  // Clave estructural estable (no cambia al variar solo gainK) para preservar el paso activo
  const structuralModelKey = useMemo(
    () =>
      JSON.stringify({
        projectId,
        directInputMode: activeSystem.directInputMode ?? null,
        G: openLoopG ?? null,
        H: openLoopH ?? null,
        P: activeSystem.P ?? null,
      }),
    [projectId, activeSystem.directInputMode, openLoopG, openLoopH, activeSystem.P]
  );

  // Estado local de banda configurable t_{sx%} y control rápido de K
  const [syncedModelKey, setSyncedModelKey] = useState(structuralModelKey);
  const [syncedGainK, setSyncedGainK] = useState(gainK);
  const [quickGainInput, setQuickGainInput] = useState(() =>
    formatNumberPlainEs(gainK, displayDecimals)
  );
  const [quickGainError, setQuickGainError] = useState<string | null>(null);
  const [customBandInput, setCustomBandInput] = useState('');
  const [customBandPercent, setCustomBandPercent] = useState<number | undefined>(undefined);
  const [customBandError, setCustomBandError] = useState<string | null>(null);
  const [stepControlVersion, setStepControlVersion] = useState(0);
  const [requestedStepIndex, setRequestedStepIndex] = useState(0);

  if (syncedModelKey !== structuralModelKey) {
    setSyncedModelKey(structuralModelKey);
    setCustomBandInput('');
    setCustomBandPercent(undefined);
    setCustomBandError(null);
    setQuickGainError(null);
  }

  if (syncedGainK !== gainK) {
    setSyncedGainK(gainK);
    setQuickGainInput(formatNumberPlainEs(gainK, displayDecimals));
    setQuickGainError(null);
  }

  const computeState = useMemo<TransientComputeState>(() => {
    if (!closedLoopPEvaluated) {
      return { status: 'missing-p' };
    }
    try {
      const result = analyzeTransientResponse(
        {
          closedLoopP: closedLoopPEvaluated,
          openLoopGH,
          characteristicPoly,
          gainK,
        },
        {
          customBandPercent,
          decimals: displayDecimals,
          semanticColors: true,
        }
      );
      const pLatex = `P(s) = ${formatNumericRationalLatex(closedLoopPEvaluated, {
        decimals: displayDecimals,
        semanticColors: true,
      })}`;
      return { status: 'ready', result, pLatex };
    } catch (err) {
      return {
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo analizar la respuesta transitoria del sistema activo.',
      };
    }
  }, [
    closedLoopPEvaluated,
    openLoopGH,
    characteristicPoly,
    gainK,
    customBandPercent,
    displayDecimals,
  ]);

  const handleApplyCustomBand = useCallback(
    (overrideValue?: string) => {
      const raw = overrideValue ?? customBandInput;
      if (overrideValue !== undefined) {
        setCustomBandInput(overrideValue);
      }
      if (raw.trim().length === 0) {
        setCustomBandPercent(undefined);
        setCustomBandError(null);
        return;
      }
      try {
        const parsed = parsePositivePercent(raw);
        setCustomBandPercent(parsed);
        setCustomBandError(null);
      } catch (err) {
        setCustomBandError(
          err instanceof Error
            ? err.message
            : 'La banda configurable x% debe estar estrictamente entre 0 y 100.'
        );
      }
    },
    [customBandInput]
  );

  const handleClearCustomBand = useCallback(() => {
    setCustomBandInput('');
    setCustomBandPercent(undefined);
    setCustomBandError(null);
  }, []);

  const handleQuickGainSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = quickGainInput.trim().replace(',', '.');
    if (!normalized || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
      setQuickGainError('Ingresá un valor real finito para K.');
      return;
    }
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed)) {
      setQuickGainError('Ingresá un valor real finito para K.');
      return;
    }
    setQuickGainError(null);
    setGainK(parsed);
  };

  const handleApplyFeedbackH = useCallback(
    (nextH: number) => {
      if (!openLoopG) {
        return;
      }
      setActiveSystem({
        projectId: activeSystem.projectId,
        projectName: activeSystem.projectName,
        inputOrigin: 'direct',
        directInputMode: 'G_and_H',
        G: openLoopG,
        H: { num: [nextH], den: [1], hasSymbolicK: false, kMultiplier: 1 },
        gainK: activeSystem.gainK,
        inputSignal: activeSystem.inputSignal,
      });
    },
    [activeSystem, openLoopG, setActiveSystem]
  );

  const handleJumpToMetrics = useCallback(() => {
    setRequestedStepIndex(1);
    setStepControlVersion((v) => v + 1);
  }, []);

  const stepItems = useMemo<StepViewItem[]>(() => {
    if (computeState.status !== 'ready') {
      return [];
    }
    const { result } = computeState;
    const supportsSecondOrderForm =
      result.mode === 'exact-2nd-order' || result.mode === 'dominant-poles-approx';

    const step1Title = supportsSecondOrderForm
      ? result.mode === 'dominant-poles-approx'
        ? 'Polos dominantes (RF-23) y parámetros de 2.º orden (doble método)'
        : 'Parámetros del sistema (doble método) y tabla de regímenes'
      : `Diagnóstico de orden ${result.order} y política de polos dominantes (RF-23)`;

    const step1Summary = supportsSecondOrderForm
      ? 'Cálculo paralelo por método gráfico (Pitágoras en el plano s) e igualación a la forma estándar, con clasificación del régimen de ζ y alertas de cátedra.'
      : result.order > 2
        ? 'Evaluación del cociente de polos dominantes (≥ 5) y ausencia de ceros cercanos (SUP-02) antes de habilitar fórmulas de 2.º orden.'
        : 'Sistema de 1.er orden: análisis directo de polos, constante de tiempo T y valor final y(∞) = P(0).';

    const step1Content = supportsSecondOrderForm ? (
      <SystemParamsDualMethodCard
        result={result}
        gainK={gainK}
        hasSymbolicK={hasSymbolicK}
        decimals={displayDecimals}
      />
    ) : (
      <div
        data-transient-mode={result.mode}
        className="space-y-4"
      >
        {result.order > 2 && result.higherOrderDetail && (
          <div
            role="status"
            data-transient-alert="non-dominant"
            className="rounded-xl border border-amber-300 bg-amber-50/85 p-4 text-xs text-amber-950"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <p className="text-sm font-semibold">
                  Fórmulas cerradas de 2.º orden bloqueadas (RF-23) — Medición numérica sobre y(t)
                </p>
                <p className="leading-relaxed text-amber-900">
                  {result.higherOrderDetail.reason}
                </p>
                <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px]">
                  <span className="rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-950">
                    Cociente: {formatNumberPlainEs(result.higherOrderDetail.dominanceRatio, displayDecimals)}{' '}
                    (umbral ≥ 5)
                  </span>
                  <span className="rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-950">
                    Ceros cercanos (SUP-02): {result.higherOrderDetail.closeZeros.length}
                  </span>
                </div>
              </div>
              <HelpTrigger topicId="polos-dominantes" align="right" />
            </div>
          </div>
        )}

        {result.steps[0] && (
          <div className="space-y-2">
            {result.steps[0].latexBlocks.map((expr, idx) => (
              <div
                key={`non2-eq-${idx}`}
                className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-3 py-2"
              >
                <KatexFormula displayMode expression={expr} />
              </div>
            ))}
          </div>
        )}

        <SPlaneChart
          title={`Mapa de polos y ceros de P(s) (orden ${result.order})`}
          poles={result.closedLoopPoles}
          zeros={result.closedLoopZeros}
          showStabilityRegions
          decimals={displayDecimals}
          legendItems={['pole', 'complex-pole', 'zero']}
          legendNote={
            result.order > 2
              ? 'Verificación visual de la distancia relativa entre el par dominante, los polos lejanos y los ceros (RF-23, SUP-02).'
              : 'Ubicación del polo real de 1.er orden y eventuales ceros de P(s).'
          }
        />
      </div>
    );

    return [
      {
        id: 'transient-ui-step-params',
        title: step1Title,
        summary: step1Summary,
        content: step1Content,
      },
      {
        id: 'transient-ui-step-metrics',
        title: 'Métricas temporales referidas a y(∞), bandas y curva y(t)',
        summary:
          'Cálculo de tᵣ = t_c/2, t_c, tₚ, S_p, S_p%, T, t_s5%, t_s2%, t_s1% y banda configurable t_sx% centradas en y(∞) = P(0).',
        content: (
          <TransientMetricsPanel
            result={result}
            customBandInput={customBandInput}
            customBandError={customBandError}
            onCustomBandInputChange={(val) => {
              setCustomBandInput(val);
              setCustomBandError(null);
            }}
            onApplyCustomBand={handleApplyCustomBand}
            onClearCustomBand={handleClearCustomBand}
            decimals={displayDecimals}
          />
        ),
      },
      {
        id: 'transient-ui-step-inverse',
        title: 'Diseño Inverso (sobrepico, rango de K, ζ/ωₙ objetivo y error nulo)',
        summary:
          'Despeje de parámetros de diseño en las 4 modalidades de RF-24 con aplicación directa al estado global.',
        content: (
          <InverseDesignPanel
            modelKey={structuralModelKey}
            characteristicPoly={characteristicPoly}
            openLoopG={openLoopG}
            openLoopH={openLoopH}
            closedLoopP={closedLoopP}
            gainK={gainK}
            decimals={displayDecimals}
            onApplyGainK={setGainK}
            onApplyFeedbackH={openLoopG ? handleApplyFeedbackH : undefined}
            onJumpToMetrics={showAllSteps ? undefined : handleJumpToMetrics}
          />
        ),
      },
    ];
  }, [
    computeState,
    gainK,
    hasSymbolicK,
    displayDecimals,
    customBandInput,
    customBandError,
    handleApplyCustomBand,
    handleClearCustomBand,
    structuralModelKey,
    characteristicPoly,
    openLoopG,
    openLoopH,
    closedLoopP,
    setGainK,
    handleApplyFeedbackH,
    showAllSteps,
    handleJumpToMetrics,
  ]);

  if (computeState.status === 'missing-p') {
    return (
      <section
        role="region"
        aria-label="Resumen de Respuesta Transitoria"
        className="rounded-xl border border-amber-300 bg-amber-50/70 p-5 text-sm text-amber-950"
      >
        El análisis de Respuesta Transitoria requiere una función de transferencia de lazo cerrado
        P(s). Seleccioná un ejercicio como TP5-Ej7 o TP8-Ej2 en Ejemplos o ingresá G(s)/H(s) o P(s)
        en el panel superior.
      </section>
    );
  }

  if (computeState.status === 'error') {
    return (
      <section
        role="alert"
        aria-label="Error en Respuesta Transitoria"
        className="rounded-xl border border-red-300 bg-red-50/85 p-5 text-sm text-red-950"
      >
        <p className="font-semibold">
          No se pudo calcular la Respuesta Transitoria para el sistema activo
        </p>
        <p className="mt-1 text-xs leading-relaxed text-red-900">{computeState.message}</p>
      </section>
    );
  }

  const { result, pLatex } = computeState;

  return (
    <div className="space-y-5">
      {/* Cabecera de resumen del sistema en análisis transitorio */}
      <section
        role="region"
        aria-label="Resumen de Respuesta Transitoria"
        className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <h2 className="text-sm font-semibold text-[var(--on-surface)]">
              Diagnóstico de Respuesta Transitoria (orden n = {result.order})
            </h2>

            <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono font-semibold text-[var(--ctrl-gain)]">
              y(∞) = {result.isStable ? formatNumberPlainEs(result.yFinal, displayDecimals) : 'N/A'}
            </span>

            {result.systemParams && (
              <span className="rounded-md border border-cyan-200 bg-cyan-50 px-2 py-0.5 font-semibold text-[var(--ctrl-geometric)]">
                {result.systemParams.regime} (ζ ={' '}
                {formatNumberPlainEs(result.systemParams.zeta, displayDecimals)})
              </span>
            )}

            {result.mode === 'dominant-poles-approx' && (
              <span className="rounded-md bg-cyan-700 px-2 py-0.5 font-semibold text-white">
                Aproximación por Polos Dominantes
              </span>
            )}

            {result.mode === 'numerical-higher-order' && result.order > 2 && (
              <span className="rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-950">
                Medición numérica (RF-23)
              </span>
            )}

            {result.alerts.includes('displaced-poles') && (
              <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-semibold text-amber-900">
                Polos desplazados
              </span>
            )}
          </div>

          <HelpTrigger topicId="tiempos-transitorios" align="right" />
        </div>

        <div className="mt-3 overflow-x-auto rounded-lg border border-blue-200/70 bg-blue-50/35 px-3.5 py-2">
          <KatexFormula displayMode expression={pLatex} />
        </div>

        {hasSymbolicK && (
          <form
            onSubmit={handleQuickGainSubmit}
            noValidate
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--surface-outline-subtle)] pt-3 text-xs print:hidden"
          >
            <label
              htmlFor="transient-quick-k"
              className="font-semibold text-[var(--on-surface)]"
            >
              Ganancia activa K:
            </label>
            <input
              id="transient-quick-k"
              type="text"
              inputMode="decimal"
              value={quickGainInput}
              onChange={(e) => {
                setQuickGainInput(e.target.value);
                setQuickGainError(null);
              }}
              className="w-28 rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-xs text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md border border-[var(--color-brand-primary)] bg-blue-50 px-2.5 py-1 font-semibold text-[var(--color-brand-primary)] transition-colors hover:bg-blue-100"
            >
              Actualizar K
            </button>
            {quickGainError && (
              <span role="alert" className="font-medium text-red-700">
                {quickGainError}
              </span>
            )}
          </form>
        )}
      </section>

      {/* Flujo paso a paso / vista completa (RF-03, CU-04, CU-10, CU-11) */}
      <StepViewContainer
        key={`transient-steps-${stepControlVersion}`}
        steps={stepItems}
        showAllSteps={showAllSteps}
        onToggleShowAllSteps={toggleShowAllSteps}
        initialStepIndex={requestedStepIndex}
        sectionLabel="Desarrollo paso a paso de Respuesta Transitoria"
      />
    </div>
  );
}

export default RespuestaTransitoriaModule;
