import { useCallback, useMemo, useState } from 'react';
import { HelpTrigger } from '../../../components/help/HelpTrigger';
import {
  StepViewContainer,
  type StepViewItem,
} from '../../../components/layout/StepViewContainer';
import { KatexFormula } from '../../../components/math/KatexFormula';
import { formatRationalFunctionLatex } from '../../../core/math/polynomial/latex';
import {
  computeRootLocus,
  evaluateClosedLoopPolesAtK,
  evaluateTestPoint,
  suggestValidTestPoint,
  validateOpenLoopForRootLocus,
  type NormalizedRootLocusInput,
} from '../../../core/math/root-locus';
import { formatNumberPlainEs } from '../../../core/math/routh/tableBuilder';
import type {
  Complex,
  RationalFunction,
  RootLocusResult,
  TestPointEvaluation,
} from '../../../core/math/types';
import { useControlStore } from '../../../store/useControlStore';
import { GainSliderSyncPanel } from './components/GainSliderSyncPanel';
import { RootLocusInteractiveCanvas } from './components/RootLocusInteractiveCanvas';
import { TestPointControls } from './components/TestPointControls';

type LgrComputeState =
  | { status: 'missing-gh' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      openLoopGH: RationalFunction;
      normalized: NormalizedRootLocusInput;
      result: RootLocusResult;
      ghLatex: string;
    };

const ALL_VISIBLE_RULES: ReadonlyArray<1 | 2 | 3 | 4 | 5 | 6 | 7> = [1, 2, 3, 4, 5, 6, 7];

/**
 * Módulo 9 de modo-academico: Interfaz interactiva y reversible del Lugar Geométrico de las Raíces
 * (RF-16, RF-17, RF-18, RF-19, RF-20, RF-03, RF-05, CU-09, RNF-01, RNF-04).
 */
export function LugarRaicesModule() {
  const openLoopGH = useControlStore((state) => state.activeSystem.radiography.openLoopGH);
  const closedLoopPEvaluated = useControlStore(
    (state) => state.activeSystem.radiography.closedLoopPEvaluated
  );
  const directInputMode = useControlStore((state) => state.activeSystem.directInputMode);
  const gainK = useControlStore((state) => state.activeSystem.gainK);
  const inputSignal = useControlStore((state) => state.activeSystem.inputSignal);
  const displayDecimals = useControlStore((state) => state.ui.displayDecimals);
  const showAllSteps = useControlStore((state) => state.ui.showAllSteps);
  const toggleShowAllSteps = useControlStore((state) => state.toggleShowAllSteps);
  const setGainK = useControlStore((state) => state.setGainK);

  // Clave estructural estable de G(s)H(s): mover el deslizador K no recomputa el LGR (RNF-01)
  const openLoopKey = openLoopGH
    ? JSON.stringify([
        openLoopGH.num,
        openLoopGH.den,
        openLoopGH.hasSymbolicK,
        openLoopGH.kMultiplier,
      ])
    : '';

  const stableOpenLoopGH = useMemo<RationalFunction | undefined>(() => {
    if (!openLoopKey) {
      return undefined;
    }
    const [num, den, hasSymbolicK, kMultiplier] = JSON.parse(openLoopKey) as [
      number[],
      number[],
      boolean,
      number,
    ];
    return { num, den, hasSymbolicK, kMultiplier };
  }, [openLoopKey]);

  const computeState = useMemo<LgrComputeState>(() => {
    if (!stableOpenLoopGH) {
      return { status: 'missing-gh' };
    }
    try {
      const normalized = validateOpenLoopForRootLocus(stableOpenLoopGH);
      const result = computeRootLocus(stableOpenLoopGH, {
        decimals: displayDecimals,
        semanticColors: true,
        autoSuggestTestPoint: true,
      });
      const ghLatex = `G(s)H(s) = ${formatRationalFunctionLatex(normalized.openLoopGH, {
        decimals: displayDecimals,
        semanticColors: true,
      })}`;
      return {
        status: 'ready',
        openLoopGH: normalized.openLoopGH,
        normalized,
        result,
        ghLatex,
      };
    } catch (err) {
      return {
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo calcular el Lugar Geométrico de las Raíces para el sistema activo.',
      };
    }
  }, [stableOpenLoopGH, displayDecimals]);

  // Estado reversible de paso activo, punto de prueba personalizado y superposición del deslizador K
  const [stepState, setStepState] = useState<{ key: string; index: number }>({
    key: '',
    index: 0,
  });
  const [customTestPoint, setCustomTestPoint] = useState<{
    key: string;
    s1: Complex;
    mode: 'free-test' | 'suggested';
  } | null>(null);
  const [sliderOverlay, setSliderOverlay] = useState<{ key: string; active: boolean }>({
    key: '',
    active: false,
  });

  const activeStepIndex = stepState.key === openLoopKey ? stepState.index : 0;
  const showLiveKOverlay = sliderOverlay.key === openLoopKey && sliderOverlay.active;

  const activeTestPointEvaluation = useMemo<TestPointEvaluation | undefined>(() => {
    if (computeState.status !== 'ready') {
      return undefined;
    }
    if (customTestPoint && customTestPoint.key === openLoopKey) {
      try {
        return evaluateTestPoint(
          computeState.openLoopGH,
          customTestPoint.s1,
          customTestPoint.mode
        );
      } catch {
        return computeState.result.testPointEvaluation;
      }
    }
    return computeState.result.testPointEvaluation;
  }, [computeState, customTestPoint, openLoopKey]);

  const closedLoopPoles = useMemo<Complex[]>(() => {
    if (computeState.status !== 'ready') {
      return [];
    }
    try {
      return evaluateClosedLoopPolesAtK(computeState.normalized.characteristicPoly, gainK);
    } catch {
      return [];
    }
  }, [computeState, gainK]);

  const activeVisibleRules = useMemo<ReadonlyArray<1 | 2 | 3 | 4 | 5 | 6 | 7>>(() => {
    if (computeState.status !== 'ready') {
      return [1];
    }
    if (showAllSteps) {
      return ALL_VISIBLE_RULES;
    }
    const step = computeState.result.steps[activeStepIndex];
    return step?.visualLayerState?.visibleRules ?? [1];
  }, [computeState, showAllSteps, activeStepIndex]);

  const handleStepChange = useCallback(
    (nextIndex: number) => {
      setStepState({ key: openLoopKey, index: nextIndex });
      // Al navegar entre reglas, la visibilidad vuelve a ser 100% gobernada por visibleRules (CU-09 FA-01)
      setSliderOverlay({ key: openLoopKey, active: false });
    },
    [openLoopKey]
  );

  const handleEvaluateFreePoint = useCallback(
    (point: Complex) => {
      setCustomTestPoint({ key: openLoopKey, s1: point, mode: 'free-test' });
    },
    [openLoopKey]
  );

  const handleSuggestValidPoint = useCallback(() => {
    if (computeState.status !== 'ready') {
      return;
    }
    const suggested = suggestValidTestPoint(computeState.normalized, computeState.result.branches);
    setCustomTestPoint({ key: openLoopKey, s1: suggested, mode: 'suggested' });
  }, [computeState, openLoopKey]);

  const handleGainSliderChange = useCallback(
    (nextK: number) => {
      setSliderOverlay({ key: openLoopKey, active: true });
      setGainK(nextK);
    },
    [openLoopKey, setGainK]
  );

  const stepItems = useMemo<StepViewItem[]>(() => {
    if (computeState.status !== 'ready') {
      return [];
    }
    const { result, normalized } = computeState;

    return result.steps.map((step) => {
      if (step.id === 'lgr-rule-6') {
        const dynamicRule6Summary = !activeTestPointEvaluation
          ? step.summary
          : activeTestPointEvaluation.belongsToLocus &&
              activeTestPointEvaluation.kByMagnitude !== undefined
            ? `El punto s₁ cumple la condición de ángulo (${formatNumberPlainEs(
                activeTestPointEvaluation.angleSumDeg,
                displayDecimals
              )}°) y pertenece al LGR. Por condición de módulo resulta K = ${formatNumberPlainEs(
                activeTestPointEvaluation.kByMagnitude,
                displayDecimals
              )}.`
            : `El punto s₁ arroja suma angular ${formatNumberPlainEs(
                activeTestPointEvaluation.angleSumDeg,
                displayDecimals
              )}° ≠ ±180°(2k+1): no pertenece al LGR y el cálculo de K queda bloqueado.`;
        return {
          id: step.id,
          title: step.title,
          summary: dynamicRule6Summary,
          content: (
            <TestPointControls
              viewMode="rule-6"
              evaluation={activeTestPointEvaluation}
              decimals={displayDecimals}
              onEvaluateFreePoint={handleEvaluateFreePoint}
              onSuggestValidPoint={handleSuggestValidPoint}
              onApplyGainK={handleGainSliderChange}
            />
          ),
        };
      }

      if (step.id === 'lgr-rule-7') {
        const dynamicRule7Summary =
          activeTestPointEvaluation?.belongsToLocus &&
          activeTestPointEvaluation.kByDistances !== undefined
            ? `La verificación geométrica por producto de distancias corrobora K = ${formatNumberPlainEs(
                activeTestPointEvaluation.kByDistances,
                displayDecimals
              )}, coincidente con la condición de módulo de la Regla 6.`
            : 'La verificación por producto de distancias se habilita únicamente cuando s₁ pertenece al LGR (Regla 6 aprobada).';
        return {
          id: step.id,
          title: step.title,
          summary: dynamicRule7Summary,
          content: (
            <TestPointControls
              viewMode="rule-7"
              evaluation={activeTestPointEvaluation}
              decimals={displayDecimals}
              onEvaluateFreePoint={handleEvaluateFreePoint}
              onSuggestValidPoint={handleSuggestValidPoint}
              onApplyGainK={handleGainSliderChange}
            />
          ),
        };
      }

      const validBreakaways = result.breakawayPoints.filter((bp) => bp.valid);
      const discardedBreakaways = result.breakawayPoints.filter((bp) => !bp.valid);

      return {
        id: step.id,
        title: step.title,
        summary: step.summary,
        content: (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-2">
                {step.latexBlocks.map((expr, idx) => (
                  <div
                    key={`${step.id}-eq-${idx}`}
                    className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-3 py-2"
                  >
                    <KatexFormula displayMode expression={expr} />
                  </div>
                ))}
              </div>
              {step.helpTopicId && <HelpTrigger topicId={step.helpTopicId} align="right" />}
            </div>

            {step.id === 'lgr-rule-3' && result.asymptotes.count > 0 && (
              <p className="rounded-lg border border-cyan-200 bg-cyan-50/60 px-3 py-2 text-xs leading-relaxed text-[var(--ctrl-geometric)]">
                Equivalencia pedagógica (RF-16): el centroide σₐ se calcula directamente con
                coordenadas reales del plano s (Re(pᵢ), Re(zⱼ)). Si el polinomio se expresa como
                factores (s + aᵢ) con polos pᵢ = −aᵢ, equivale a −(∑aᵢ − ∑bⱼ)/(n − m).
              </p>
            )}

            {step.id === 'lgr-rule-4' && (validBreakaways.length > 0 || discardedBreakaways.length > 0) && (
              <div className="space-y-1.5 text-xs">
                {validBreakaways.map((bp, idx) => (
                  <div
                    key={`bp-valid-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-emerald-950"
                  >
                    <span>
                      Punto válido en{' '}
                      <strong className="font-mono">
                        s = {formatNumberPlainEs(bp.s, displayDecimals)}
                      </strong>{' '}
                      con{' '}
                      <strong className="font-mono">
                        K = {formatNumberPlainEs(bp.k, displayDecimals)} &gt; 0
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleGainSliderChange(bp.k)}
                      className="rounded border border-emerald-400 bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-semibold text-emerald-950 hover:bg-emerald-100 print:hidden"
                    >
                      Probar K_pr
                    </button>
                  </div>
                ))}
                {discardedBreakaways.map((bp, idx) => (
                  <p
                    key={`bp-invalid-${idx}`}
                    className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[11px] text-[var(--on-surface-muted)]"
                  >
                    Raíz descartada de dK/ds = 0: s = {formatNumberPlainEs(bp.s, displayDecimals)}{' '}
                    produce K = {formatNumberPlainEs(bp.k, displayDecimals)} ≤ 0 (no pertenece al
                    LGR positivo).
                  </p>
                ))}
              </div>
            )}

            {step.id === 'lgr-rule-5' && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  result.jwCrossings.applicable
                    ? 'border-purple-200 bg-purple-50/60 text-purple-950'
                    : 'border-slate-200 bg-[var(--surface-subtle)] text-[var(--on-surface-muted)]'
                }`}
              >
                {result.jwCrossings.applicable ? (
                  <div className="space-y-1.5">
                    <p className="font-semibold">
                      Cruce verificado por puente Routh Caso 2 y sustitución directa s = jω (orden n
                      = {normalized.n}):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.jwCrossings.points.map((pt, idx) => (
                        <button
                          key={`jw-jump-${idx}`}
                          type="button"
                          onClick={() => handleGainSliderChange(pt.kCrit)}
                          className="rounded border border-purple-300 bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ctrl-pole-complex-label)] hover:bg-purple-100 print:hidden"
                        >
                          s = ±j{formatNumberPlainEs(pt.omega, displayDecimals)} · K_crit ={' '}
                          {formatNumberPlainEs(pt.kCrit, displayDecimals)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p>{result.jwCrossings.reason}</p>
                )}
              </div>
            )}
          </div>
        ),
      };
    });
  }, [
    computeState,
    activeTestPointEvaluation,
    displayDecimals,
    handleEvaluateFreePoint,
    handleSuggestValidPoint,
    handleGainSliderChange,
  ]);

  if (computeState.status === 'missing-gh') {
    return (
      <section
        role="region"
        aria-label="Resumen del Lugar Geométrico de las Raíces"
        className="rounded-xl border border-amber-300 bg-amber-50/70 p-5 text-sm text-amber-950"
      >
        El Lugar Geométrico de las Raíces requiere una función de transferencia de lazo abierto
        G(s)H(s) con ganancia simbólica K. Seleccioná un ejercicio como TP7-Ej1b o TP8-Ej2 en el
        catálogo de Ejemplos o ingresá G(s) y H(s) en el panel superior.
      </section>
    );
  }

  if (computeState.status === 'error') {
    return (
      <section
        role="alert"
        aria-label="Error en el Lugar Geométrico de las Raíces"
        className="rounded-xl border border-red-300 bg-red-50/85 p-5 text-sm text-red-950"
      >
        <p className="font-semibold">
          No se pudo trazar el Lugar Geométrico de las Raíces para el sistema activo
        </p>
        <p className="mt-1 text-xs leading-relaxed text-red-900">{computeState.message}</p>
      </section>
    );
  }

  const { result, normalized, openLoopGH: activeOpenLoopGH, ghLatex } = computeState;
  const firstBreakaway = result.breakawayPoints.find((bp) => bp.valid);
  const firstCrossing = result.jwCrossings.points[0];

  return (
    <div className="space-y-5">
      {/* Cabecera de resumen estructural del LGR (RF-16..RF-17) */}
      <section
        role="region"
        aria-label="Resumen del Lugar Geométrico de las Raíces"
        className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <h2 className="text-sm font-semibold text-[var(--on-surface)]">
              Diagnóstico de lazo abierto (7 Reglas de Cátedra)
            </h2>
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 font-mono font-semibold text-[var(--on-surface)]">
              n = {normalized.n} · m = {normalized.m} · {result.branchCount} rama(s)
            </span>
            {result.asymptotes.count > 0 && (
              <span className="rounded-md border border-cyan-200 bg-cyan-50 px-2 py-0.5 font-mono font-semibold text-[var(--ctrl-geometric)]">
                σₐ = {formatNumberPlainEs(result.asymptotes.centroid, displayDecimals)}
              </span>
            )}
            {firstBreakaway && (
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono font-semibold text-[var(--ctrl-characteristic)]">
                Ruptura s = {formatNumberPlainEs(firstBreakaway.s, displayDecimals)} (K ={' '}
                {formatNumberPlainEs(firstBreakaway.k, displayDecimals)})
              </span>
            )}
            {firstCrossing && (
              <span className="rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 font-mono font-semibold text-[var(--ctrl-pole-complex-label)]">
                K_crit = {formatNumberPlainEs(firstCrossing.kCrit, displayDecimals)} (±j
                {formatNumberPlainEs(firstCrossing.omega, displayDecimals)})
              </span>
            )}
          </div>
          <HelpTrigger topicId="lgr-7-reglas" align="right" />
        </div>

        <div className="mt-3 overflow-x-auto rounded-lg border border-blue-200/70 bg-blue-50/35 px-3.5 py-2">
          <KatexFormula displayMode expression={ghLatex} />
        </div>
      </section>

      {/* Layout responsivo 2 columnas en desktop (>= 736px útiles, ej. 1280×720) / apilado en tablet (768×1024) (RF-16, RNF-04) */}
      <div className="@container">
        <div
          data-lgr-layout="two-column"
          className="grid grid-cols-1 items-start gap-5 @[46rem]:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]"
        >
          <div className="min-w-0">
            <StepViewContainer
              key={`lgr-steps-${openLoopKey}`}
              steps={stepItems}
              showAllSteps={showAllSteps}
              onToggleShowAllSteps={toggleShowAllSteps}
              initialStepIndex={0}
              onStepChange={handleStepChange}
              sectionLabel="Desarrollo paso a paso de las 7 Reglas del LGR"
            />
          </div>

          <div className="min-w-0 @[46rem]:sticky @[46rem]:top-28">
            <RootLocusInteractiveCanvas
              result={result}
              visibleRules={activeVisibleRules}
              testPointEvaluation={activeTestPointEvaluation}
              closedLoopPoles={closedLoopPoles}
              gainK={gainK}
              showLiveKOverlay={showLiveKOverlay}
              decimals={displayDecimals}
              onPlaneClick={handleEvaluateFreePoint}
            />
          </div>
        </div>
      </div>

      {/* Tabla por tramos de K + deslizador K sincronizado con plano s y y(t) (RF-20, RNF-01) */}
      <GainSliderSyncPanel
        result={result}
        openLoopGH={activeOpenLoopGH}
        closedLoopPEvaluated={closedLoopPEvaluated}
        directInputMode={directInputMode}
        gainK={gainK}
        inputSignal={inputSignal}
        closedLoopPoles={closedLoopPoles}
        decimals={displayDecimals}
        testPointK={
          activeTestPointEvaluation?.belongsToLocus
            ? activeTestPointEvaluation.kByMagnitude
            : undefined
        }
        onChangeGainK={handleGainSliderChange}
      />
    </div>
  );
}

export default LugarRaicesModule;
