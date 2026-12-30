import { useMemo } from 'react';
import { SPlaneChart } from '../../../components/charts/SPlaneChart';
import { HelpTrigger } from '../../../components/help/HelpTrigger';
import {
  StepViewContainer,
  type StepViewItem,
} from '../../../components/layout/StepViewContainer';
import { KatexFormula } from '../../../components/math/KatexFormula';
import { formatParametricPolynomialLatex } from '../../../core/math/polynomial/latex';
import { normalizePolynomial } from '../../../core/math/polynomial/operations';
import {
  evaluateParametricPolynomial,
  hasSymbolicKInPolynomial,
} from '../../../core/math/polynomial/parametric';
import { findPolynomialRoots } from '../../../core/math/polynomial/roots';
import { evaluateRouth } from '../../../core/math/routh';
import type {
  HalfLineInterval,
  ParametricPolynomial,
  PoleOrZero,
  RealPolynomial,
  RouthResult,
} from '../../../core/math/types';
import { useControlStore } from '../../../store/useControlStore';
import { AxisShiftPanel } from './components/AxisShiftPanel';
import { KHalfLinesChart } from './components/KHalfLinesChart';
import { RouthSpecialCaseBannerCard } from './components/RouthSpecialCaseBannerCard';
import { RouthTableView } from './components/RouthTableView';

interface PoleRegionCounts {
  lhp: number;
  imagAxis: number;
  rhp: number;
}

function countPolesByRegion(poles: readonly PoleOrZero[]): PoleRegionCounts {
  let lhp = 0;
  let imagAxis = 0;
  let rhp = 0;
  for (const pole of poles) {
    if (pole.value.re > 1e-6) {
      rhp += pole.multiplicity;
    } else if (Math.abs(pole.value.re) <= 1e-6) {
      imagAxis += pole.multiplicity;
    } else {
      lhp += pole.multiplicity;
    }
  }
  return { lhp, imagAxis, rhp };
}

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

function getVerdictBadge(result: RouthResult): {
  label: string;
  className: string;
} {
  if (result.stabilityVerdict === 'stable') {
    return {
      label: 'Estable',
      className: 'border-emerald-300 bg-emerald-100 text-emerald-950',
    };
  }
  if (result.stabilityVerdict === 'marginally-stable') {
    return {
      label: 'Marginalmente estable',
      className: 'border-amber-300 bg-amber-100 text-amber-950',
    };
  }
  if (result.stabilityVerdict === 'unstable') {
    return {
      label: 'Inestable',
      className: 'border-red-300 bg-red-100 text-red-950',
    };
  }
  if (result.minInstabilityRange) {
    return {
      label: 'Paramétrico · Inestable ∀K',
      className: 'border-red-300 bg-red-100 text-red-950',
    };
  }
  return {
    label: 'Paramétrico en K',
    className: 'border-blue-300 bg-blue-100 text-[var(--ctrl-gain)]',
  };
}

type RouthComputeState =
  | { status: 'missing-q' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      result: RouthResult;
      hasSymbolicK: boolean;
      numericPoly?: RealPolynomial;
      poles: PoleOrZero[];
      regionHalfLines: HalfLineInterval[];
      qLatex: string;
    };

/**
 * Módulo 7 de modo-academico: Estabilidad por Criterio de Routh-Hurwitz y Desplazamiento de Eje
 * (RF-12, RF-13, RF-14, RF-15, RF-03, RF-05, CU-08, CT-04..CT-07).
 */
export function EstabilidadRouthModule() {
  const characteristicPoly = useControlStore(
    (state) => state.activeSystem.radiography.characteristicPoly
  );
  const gainK = useControlStore((state) => state.activeSystem.gainK);
  const projectId = useControlStore((state) => state.activeSystem.projectId);
  const displayDecimals = useControlStore((state) => state.ui.displayDecimals);
  const showAllSteps = useControlStore((state) => state.ui.showAllSteps);
  const toggleShowAllSteps = useControlStore((state) => state.toggleShowAllSteps);

  // Clave estructural estable del polinomio característico: mover K no recomputa Routh ni reinicia AxisShiftPanel (RNF-01, RF-15)
  const charPolyKey = characteristicPoly
    ? characteristicPoly.map((c) => `${c.constant}:${c.kCoeff}`).join('|')
    : '';

  const stableCharacteristicPoly = useMemo<ParametricPolynomial | undefined>(() => {
    if (!charPolyKey) {
      return undefined;
    }
    return charPolyKey.split('|').map((entry) => {
      const [constantStr, kCoeffStr] = entry.split(':');
      return { constant: Number(constantStr), kCoeff: Number(kCoeffStr) };
    });
  }, [charPolyKey]);

  const systemKey = charPolyKey ? `${projectId}:${charPolyKey}` : `${projectId}:empty`;

  const routhCore = useMemo<
    | { status: 'missing-q' }
    | { status: 'error'; message: string }
    | {
        status: 'ready';
        result: RouthResult;
        hasSymbolicK: boolean;
        regionHalfLines: HalfLineInterval[];
        qLatex: string;
      }
  >(() => {
    if (!stableCharacteristicPoly || stableCharacteristicPoly.length < 2) {
      return { status: 'missing-q' };
    }
    try {
      const hasSymbolicK = hasSymbolicKInPolynomial(stableCharacteristicPoly);
      const result = evaluateRouth(stableCharacteristicPoly, {
        decimals: displayDecimals,
        semanticColors: true,
      });
      const qLatex = `q(s) = ${formatParametricPolynomialLatex(stableCharacteristicPoly, {
        decimals: displayDecimals,
        semanticColors: true,
      })} = 0`;
      const regionHalfLines = hasSymbolicK
        ? (result.regionHalfLines ?? result.minInstabilityRange?.halfLines ?? [])
        : [];
      return {
        status: 'ready',
        result,
        hasSymbolicK,
        regionHalfLines,
        qLatex,
      };
    } catch (err) {
      return {
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo evaluar el criterio de Routh-Hurwitz para el polinomio característico activo.',
      };
    }
  }, [stableCharacteristicPoly, displayDecimals]);

  const effectiveGainK = routhCore.status === 'ready' && routhCore.hasSymbolicK ? gainK : 0;

  const evaluatedAtK = useMemo<{ numericPoly?: RealPolynomial; poles: PoleOrZero[] }>(() => {
    if (routhCore.status !== 'ready' || !stableCharacteristicPoly) {
      return { poles: [] };
    }
    let numericPoly: RealPolynomial | undefined;
    try {
      const evaluated = routhCore.hasSymbolicK
        ? evaluateParametricPolynomial(stableCharacteristicPoly, effectiveGainK)
        : normalizePolynomial(stableCharacteristicPoly.map((c) => c.constant));
      if (evaluated.length >= 2) {
        numericPoly = evaluated;
      }
    } catch {
      numericPoly = undefined;
    }

    let poles: PoleOrZero[] = [];
    if (numericPoly) {
      try {
        poles = findPolynomialRoots(numericPoly, { kind: 'pole' });
      } catch {
        poles = [];
      }
    }
    return { numericPoly, poles };
  }, [routhCore, stableCharacteristicPoly, effectiveGainK]);

  const computeState = useMemo<RouthComputeState>(() => {
    if (routhCore.status !== 'ready') {
      return routhCore;
    }
    return {
      ...routhCore,
      numericPoly: evaluatedAtK.numericPoly,
      poles: evaluatedAtK.poles,
    };
  }, [routhCore, evaluatedAtK]);

  const stepItems = useMemo<StepViewItem[]>(() => {
    if (computeState.status !== 'ready') {
      return [];
    }
    const { result, hasSymbolicK, numericPoly, poles, regionHalfLines, qLatex } = computeState;
    const poleCounts = countPolesByRegion(poles);
    const necessary = result.necessaryConditions;

    const necessaryStep = result.steps.find((s) => s.id === 'routh-step-necessary');
    const tableStep = result.steps.find((s) => s.id === 'routh-step-table');
    const verdictStep = result.steps.find((s) => s.id === 'routh-step-verdict');

    const checklistItems = [
      {
        label: 'Coeficientes reales',
        ok: necessary.allReal,
        detail: 'Todos los coeficientes del polinomio característico son reales.',
      },
      {
        label: 'Mismo signo',
        ok: necessary.sameSign,
        detail: necessary.sameSign
          ? 'Los coeficientes fijos no presentan cambios de signo.'
          : 'Existen coeficientes fijos con signos opuestos (inestable).',
      },
      {
        label: 'Polinomio completo',
        ok: necessary.complete,
        detail: necessary.complete
          ? 'No faltan potencias de s ni el término independiente.'
          : 'Falta al menos un término: en el mejor caso, marginalmente estable.',
      },
    ];

    const items: StepViewItem[] = [
      {
        id: 'routh-step-necessary',
        title: necessaryStep?.title ?? 'Verificación de condiciones necesarias y clasificación de polos',
        summary: necessaryStep?.summary ?? necessary.summary,
        content: (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-amber-200 bg-amber-50/50 px-3.5 py-2.5">
                <KatexFormula displayMode expression={qLatex} />
              </div>
              <HelpTrigger topicId="routh-hurwitz" align="right" />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {checklistItems.map((item) => (
                <div
                  key={item.label}
                  className={`rounded-lg border p-3 ${
                    item.ok
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : 'border-red-300 bg-red-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--on-surface)]">{item.label}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        item.ok ? 'bg-emerald-200 text-emerald-950' : 'bg-red-200 text-red-950'
                      }`}
                    >
                      {item.ok ? 'Cumple' : 'No cumple'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--on-surface-muted)]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            {poles.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-900">
                    SPI (estables): {poleCounts.lhp}
                  </span>
                  <span className="rounded-md border border-purple-200 bg-purple-50 px-2.5 py-1 font-semibold text-[var(--ctrl-pole-complex-label)]">
                    Eje jω: {poleCounts.imagAxis}
                  </span>
                  <span className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-semibold text-red-900">
                    SPD (inestables): {poleCounts.rhp}
                  </span>
                  {hasSymbolicK && (
                    <span className="rounded-md bg-blue-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--ctrl-gain)]">
                      Polos evaluados para K = {formatNumberEs(gainK, displayDecimals)}
                    </span>
                  )}
                </div>

                <SPlaneChart
                  title={
                    hasSymbolicK
                      ? `Plano complejo s — Polos de q(s) para K = ${formatNumberEs(gainK, displayDecimals)}`
                      : 'Plano complejo s — Regiones de estabilidad y polos de q(s)'
                  }
                  poles={poles}
                  showStabilityRegions
                  decimals={displayDecimals}
                  legendItems={['pole', 'complex-pole']}
                  legendNote="Región izquierda (SPI, verde) estable; eje jω marginalmente estable (solo polos simples) o inestable (repetidos); región derecha (SPD, rojo) inestable."
                />
              </div>
            )}
          </div>
        ),
      },
      {
        id: 'routh-step-table',
        title: tableStep?.title ?? 'Construcción de la tabla de Routh-Hurwitz',
        summary: tableStep?.summary ?? 'Tabla completa de s^n a s^0 con operaciones cruzadas.',
        content: (
          <RouthTableView
            rows={result.rows}
            signChanges={result.signChanges}
            variable="s"
            isParametric={hasSymbolicK}
            title="Tabla de Routh-Hurwitz"
            helpTopicId={tableStep?.helpTopicId ?? 'routh-hurwitz'}
          />
        ),
      },
      {
        id: 'routh-step-verdict',
        title: verdictStep?.title ?? 'Conclusión de estabilidad',
        summary: verdictStep?.summary ?? '',
        content: hasSymbolicK ? (
          <div className="space-y-4">
            <KHalfLinesChart
              halfLines={regionHalfLines}
              kStabilityRange={result.kStabilityRange}
              minInstabilityRange={result.minInstabilityRange}
              currentK={gainK}
              decimals={displayDecimals}
            />
            {verdictStep && verdictStep.latexBlocks.length > 0 && (
              <div className="space-y-2">
                {verdictStep.latexBlocks.map((expr, idx) => (
                  <div
                    key={`verdict-k-${idx}`}
                    className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-3.5 py-2"
                  >
                    <KatexFormula displayMode expression={expr} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div
              className={`rounded-xl border p-4 ${
                result.stabilityVerdict === 'stable'
                  ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                  : result.stabilityVerdict === 'marginally-stable'
                    ? 'border-amber-300 bg-amber-50/80 text-amber-950'
                    : 'border-red-300 bg-red-50/80 text-red-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold">
                  Veredicto absoluto:{' '}
                  {result.stabilityVerdict === 'stable'
                    ? 'Sistema ESTABLE'
                    : result.stabilityVerdict === 'marginally-stable'
                      ? 'Sistema MARGINALMENTE ESTABLE'
                      : 'Sistema INESTABLE'}
                </p>
                <HelpTrigger topicId={verdictStep?.helpTopicId ?? 'routh-hurwitz'} align="right" />
              </div>
              <p className="mt-1.5 text-sm leading-relaxed">{verdictStep?.summary}</p>
              {result.stabilityVerdict === 'unstable' && result.signChanges === 0 && (
                <p className="mt-2 rounded-md border border-red-300 bg-white/80 px-3 py-2 text-xs font-medium text-red-950">
                  Corrección de cátedra (SRS Sec. 7): aunque la primera columna registra 0 cambios de
                  signo, existen polos repetidos sobre el eje imaginario (multiplicidad ≥ 2), por lo
                  que la respuesta crece con el tiempo y el sistema es inestable.
                </p>
              )}
            </div>
            {verdictStep && verdictStep.latexBlocks.length > 0 && (
              <div className="space-y-2">
                {verdictStep.latexBlocks.map((expr, idx) => (
                  <div
                    key={`verdict-num-${idx}`}
                    className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-3.5 py-2"
                  >
                    <KatexFormula displayMode expression={expr} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ),
      },
      {
        id: 'routh-step-axis-shift',
        title: 'Desplazamiento de eje (s = r − σ) — Estabilidad relativa',
        summary:
          'Permite trasladar el eje vertical a Re(s) = −σ para contar polos en (−σ, 0) y (−∞, −σ) mediante Routh en variable r (RF-15).',
        content: (
          <AxisShiftPanel
            numericPoly={numericPoly}
            hasSymbolicK={hasSymbolicK}
            gainK={gainK}
            decimals={displayDecimals}
            systemKey={systemKey}
          />
        ),
      },
    ];

    return items;
  }, [computeState, displayDecimals, gainK, systemKey]);

  if (computeState.status === 'missing-q') {
    return (
      <section
        role="region"
        aria-label="Resumen de estabilidad de Routh-Hurwitz"
        className="rounded-xl border border-amber-300 bg-amber-50/70 p-5 text-sm text-amber-950"
      >
        Ingresá un sistema o seleccioná uno de los ejercicios de TP6 en el catálogo de ejemplos para
        evaluar la estabilidad mediante el criterio de Routh-Hurwitz.
      </section>
    );
  }

  if (computeState.status === 'error') {
    return (
      <section
        role="region"
        aria-label="Resumen de estabilidad de Routh-Hurwitz"
        className="rounded-xl border border-red-300 bg-red-50/80 p-5 text-sm text-red-950"
      >
        <p className="font-semibold">No se pudo evaluar el criterio de Routh-Hurwitz</p>
        <p className="mt-1">{computeState.message}</p>
      </section>
    );
  }

  const { result, qLatex, hasSymbolicK } = computeState;
  const verdictBadge = getVerdictBadge(result);
  const allZeroCount = result.specialCaseBanners.filter((b) => b.type === 'all-zero-row').length;

  return (
    <div className="space-y-4">
      {/* Cabecera de resumen y veredicto (RF-12..RF-14) */}
      <section
        role="region"
        aria-label="Resumen de estabilidad de Routh-Hurwitz"
        className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--on-surface)]">
              Diagnóstico de estabilidad (Routh-Hurwitz)
            </h2>
            <span
              className={`rounded-md border px-2.5 py-0.5 text-xs font-bold ${verdictBadge.className}`}
            >
              {verdictBadge.label}
            </span>
            {!hasSymbolicK && result.signChanges !== undefined && (
              <span className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--on-surface)]">
                Cambios de signo: {result.signChanges}
              </span>
            )}
            {hasSymbolicK && result.kStabilityRange?.kCritical !== undefined && (
              <span className="rounded-md bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--ctrl-gain)]">
                K_crit = {formatNumberEs(result.kStabilityRange.kCritical, displayDecimals)}
              </span>
            )}
          </div>
          <HelpTrigger topicId="routh-hurwitz" align="right" />
        </div>

        <div className="mt-3 overflow-x-auto rounded-lg border border-amber-200/80 bg-amber-50/40 px-3.5 py-2">
          <KatexFormula displayMode expression={qLatex} />
        </div>
      </section>

      {/* Carteles obligatorios de Casos Especiales — siempre visibles paso a paso y en "Ver todo desarrollado" (RF-14, CT-07) */}
      {result.specialCaseBanners.length > 0 && (
        <section
          role="region"
          aria-label="Alertas de casos especiales de Routh"
          className="space-y-3"
        >
          {result.specialCaseBanners.map((banner, idx) => {
            const occurrenceIndex =
              banner.type === 'all-zero-row'
                ? result.specialCaseBanners
                    .slice(0, idx + 1)
                    .filter((item) => item.type === 'all-zero-row').length
                : undefined;
            return (
              <RouthSpecialCaseBannerCard
                key={`routh-banner-${banner.type}-${banner.rowPower}-${idx}`}
                banner={banner}
                variable="s"
                decimals={displayDecimals}
                occurrenceIndex={occurrenceIndex}
                totalOccurrences={banner.type === 'all-zero-row' ? allZeroCount : undefined}
              />
            );
          })}
        </section>
      )}

      {/* Desarrollo paso a paso / "Ver todo desarrollado" (RF-03, CU-08) */}
      <section role="region" aria-label="Desarrollo paso a paso de Routh-Hurwitz">
        <StepViewContainer
          key={`routh-steps-${projectId}`}
          steps={stepItems}
          showAllSteps={showAllSteps}
          onToggleShowAllSteps={toggleShowAllSteps}
        />
      </section>
    </div>
  );
}

export default EstabilidadRouthModule;
