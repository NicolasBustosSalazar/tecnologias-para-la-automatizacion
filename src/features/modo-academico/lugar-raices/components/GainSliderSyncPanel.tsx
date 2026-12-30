import { useMemo, useState, type FormEvent } from 'react';
import type { TimeResponseLegendKey } from '../../../../components/charts/ChartLegendBar';
import {
  TimeResponseChart,
  type TimeSample,
} from '../../../../components/charts/TimeResponseChart';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import {
  addParametricPolynomials,
  evaluateParametricRational,
  rationalToParametric,
} from '../../../../core/math/polynomial/parametric';
import { computeResiduesAndTil } from '../../../../core/math/residues/til';
import { formatNumberPlainEs } from '../../../../core/math/routh/tableBuilder';
import type {
  Complex,
  DirectInputMode,
  InputSignalType,
  NumericRationalFunction,
  RationalFunction,
  ResiduesResult,
  RootLocusResult,
} from '../../../../core/math/types';

export interface GainSliderSyncPanelProps {
  result: RootLocusResult;
  openLoopGH: RationalFunction;
  closedLoopPEvaluated?: NumericRationalFunction;
  directInputMode?: DirectInputMode;
  gainK: number;
  inputSignal: InputSignalType;
  closedLoopPoles: readonly Complex[];
  decimals: 2 | 3;
  testPointK?: number;
  /** Resultado TIL precalculado por el padre (ej. ModoIntegradorModule) para evitar doble cómputo (RNF-01) */
  precomputedTil?: ResiduesResult | null;
  onChangeGainK: (nextK: number) => void;
}

const AXIS_TOL = 1e-6;
const SAMPLE_COUNT = 160;
const MAX_PLOT_MAGNITUDE = 1e7;

function parseGainInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (cleaned.length === 0 || !/^[+]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0 || value > 1e6) {
    return null;
  }
  return value;
}

function computeSliderBounds(result: RootLocusResult, currentK: number): {
  max: number;
  step: number;
} {
  let maxBranchK = 20;
  for (const branch of result.branches) {
    const last = branch[branch.length - 1];
    if (last && Number.isFinite(last.k) && last.k > maxBranchK) {
      maxBranchK = last.k;
    }
  }
  const rawMax = Math.max(maxBranchK, currentK > 0 ? currentK * 1.35 : 20, 10);
  const roundedMax = rawMax <= 25 ? Math.ceil(rawMax) : Math.ceil(rawMax / 10) * 10;
  const step = roundedMax <= 25 ? 0.1 : roundedMax <= 120 ? 0.5 : 1;
  return { max: roundedMax, step };
}

function computeSyncHorizon(poles: readonly Complex[]): number {
  if (poles.length === 0) {
    return 5;
  }
  const rhp = poles.filter((p) => p.re > AXIS_TOL).map((p) => p.re);
  if (rhp.length > 0) {
    const maxPos = Math.max(...rhp);
    return Math.max(1, Math.min(6, Math.round((3.5 / maxPos) * 2) / 2));
  }
  const imag = poles
    .filter((p) => Math.abs(p.re) <= AXIS_TOL && Math.abs(p.im) > AXIS_TOL)
    .map((p) => Math.abs(p.im));
  if (imag.length > 0) {
    const minOmega = Math.min(...imag);
    return Math.max(4, Math.min(25, Math.round(((3 * 2 * Math.PI) / minOmega) * 2) / 2));
  }
  const lhp = poles.filter((p) => p.re < -AXIS_TOL).map((p) => Math.abs(p.re));
  if (lhp.length > 0) {
    const minDecay = Math.min(...lhp);
    return Math.max(2, Math.min(30, Math.round((6 / minDecay) * 2) / 2));
  }
  return 5;
}

function describeActiveRegime(poles: readonly Complex[], gainK: number): {
  label: string;
  badgeClass: string;
} {
  if (Math.abs(gainK) <= 1e-9) {
    return {
      label: 'Lazo abierto (K = 0)',
      badgeClass: 'border-slate-300 bg-slate-100 text-slate-800',
    };
  }
  if (poles.some((p) => p.re > 1e-5)) {
    return {
      label: 'Inestable (polos en SPD)',
      badgeClass: 'border-red-300 bg-red-100 text-red-950',
    };
  }
  if (poles.some((p) => Math.abs(p.re) <= 1e-5)) {
    return {
      label: 'Marginalmente estable (eje jω)',
      badgeClass: 'border-amber-300 bg-amber-100 text-amber-950',
    };
  }
  if (poles.some((p) => Math.abs(p.im) > 1e-5)) {
    return {
      label: 'Subamortiguado (0 < ζ < 1)',
      badgeClass: 'border-blue-300 bg-blue-100 text-[var(--ctrl-gain)]',
    };
  }
  // Comprobar si hay polos reales prácticamente iguales (ruptura / amortiguamiento crítico)
  for (let i = 0; i < poles.length; i += 1) {
    for (let j = i + 1; j < poles.length; j += 1) {
      if (Math.abs(poles[i]!.re - poles[j]!.re) <= 1e-3) {
        return {
          label: 'Críticamente amortiguado (ζ = 1)',
          badgeClass: 'border-cyan-300 bg-cyan-100 text-[var(--ctrl-geometric)]',
        };
      }
    }
  }
  return {
    label: 'Sobreamortiguado (ζ > 1)',
    badgeClass: 'border-emerald-300 bg-emerald-100 text-emerald-950',
  };
}

function findActiveKIntervalIndex(
  result: RootLocusResult,
  gainK: number
): number {
  if (Math.abs(gainK) <= 1e-7) {
    return 0;
  }
  const criticals: number[] = [];
  const raw = [
    ...result.breakawayPoints.filter((bp) => bp.valid && bp.k > 1e-5).map((bp) => bp.k),
    ...result.jwCrossings.points.filter((pt) => pt.kCrit > 1e-5).map((pt) => pt.kCrit),
  ].sort((a, b) => a - b);

  for (const k of raw) {
    if (criticals.length === 0 || Math.abs(k - criticals[criticals.length - 1]!) > 1e-5) {
      criticals.push(k);
    }
  }

  if (criticals.length === 0) {
    return Math.min(1, result.kIntervalsTable.length - 1);
  }

  for (let i = 0; i < criticals.length; i += 1) {
    const crit = criticals[i]!;
    const tol = Math.max(1e-3, crit * 1e-3);
    if (Math.abs(gainK - crit) <= tol) {
      return 1 + i * 2 + 1;
    }
    if (gainK < crit) {
      return 1 + i * 2;
    }
  }
  return result.kIntervalsTable.length - 1;
}

type SyncResponseState =
  | { kind: 'zero-gain'; samples: TimeSample[] }
  | { kind: 'ready'; til: ResiduesResult; samples: TimeSample[]; assumedUnityH: boolean }
  | { kind: 'error'; message: string };

/**
 * Panel sincronizado de tabla por tramos de K (con nota teórica K = 0), deslizador de K
 * en tiempo real conectado a `useControlStore.setGainK` y gráfica temporal `y(t)` acoplada
 * en < 150 ms (RF-20, RNF-01, CU-09).
 */
export function GainSliderSyncPanel({
  result,
  openLoopGH,
  closedLoopPEvaluated,
  directInputMode,
  gainK,
  inputSignal,
  closedLoopPoles,
  decimals,
  testPointK,
  precomputedTil,
  onChangeGainK,
}: GainSliderSyncPanelProps) {
  const { max: sliderMax, step: sliderStep } = useMemo(
    () => computeSliderBounds(result, gainK),
    [result, gainK]
  );

  const [kDraft, setKDraft] = useState<{ baseK: number; text: string } | null>(null);
  const [kError, setKError] = useState<string | null>(null);

  const kInputText =
    kDraft && Math.abs(kDraft.baseK - gainK) <= 1e-9
      ? kDraft.text
      : formatNumberPlainEs(gainK, decimals);

  const activeIntervalIdx = useMemo(
    () => findActiveKIntervalIndex(result, gainK),
    [result, gainK]
  );

  const activeRegime = useMemo(
    () => describeActiveRegime(closedLoopPoles, gainK),
    [closedLoopPoles, gainK]
  );

  const syncResponse = useMemo<SyncResponseState>(() => {
    const assumedUnityH = !closedLoopPEvaluated && directInputMode === 'GH_open_loop';
    let numericP: NumericRationalFunction | undefined = closedLoopPEvaluated;

    if (!numericP) {
      try {
        const ghParam = rationalToParametric(openLoopGH);
        const denP = addParametricPolynomials(ghParam.den, ghParam.num);
        numericP = evaluateParametricRational(
          { num: ghParam.num, den: denP, hasSymbolicK: openLoopGH.hasSymbolicK },
          gainK
        );
      } catch (err) {
        return {
          kind: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'No se pudo construir P(s) equivalente para graficar y(t).',
        };
      }
    }

    const isZeroNum = numericP.num.every((c) => Math.abs(c) <= 1e-12);
    if (isZeroNum) {
      const flatSamples: TimeSample[] = Array.from({ length: 41 }, (_, i) => ({
        t: (i / 40) * 5,
        y: 0,
      }));
      return { kind: 'zero-gain', samples: flatSamples };
    }

    try {
      const til =
        !assumedUnityH && precomputedTil
          ? precomputedTil
          : computeResiduesAndTil(numericP, inputSignal, {
              decimals,
              semanticColors: false,
            });
      const horizon = computeSyncHorizon(closedLoopPoles);
      const samples: TimeSample[] = [];
      for (let i = 0; i <= SAMPLE_COUNT; i += 1) {
        const t = (i / SAMPLE_COUNT) * horizon;
        const y = til.evaluateY(t);
        if (Number.isFinite(y) && Math.abs(y) <= MAX_PLOT_MAGNITUDE) {
          samples.push({ t, y });
        }
      }
      return { kind: 'ready', til, samples, assumedUnityH };
    } catch (err) {
      return {
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo evaluar la respuesta temporal y(t) para el valor actual de K.',
      };
    }
  }, [
    closedLoopPEvaluated,
    directInputMode,
    openLoopGH,
    gainK,
    inputSignal,
    decimals,
    closedLoopPoles,
    precomputedTil,
  ]);

  const quickJumpTargets = useMemo(() => {
    const items: Array<{ label: string; k: number }> = [{ label: 'K = 0', k: 0 }];
    for (const bp of result.breakawayPoints) {
      if (bp.valid && bp.k > 0) {
        items.push({ label: `K_pr = ${formatNumberPlainEs(bp.k, decimals)}`, k: bp.k });
      }
    }
    for (const jw of result.jwCrossings.points) {
      if (jw.kCrit > 0) {
        items.push({ label: `K_crit = ${formatNumberPlainEs(jw.kCrit, decimals)}`, k: jw.kCrit });
      }
    }
    if (testPointK !== undefined && Number.isFinite(testPointK) && testPointK > 0) {
      items.push({ label: `K(s₁) = ${formatNumberPlainEs(testPointK, decimals)}`, k: testPointK });
    }
    return items;
  }, [result.breakawayPoints, result.jwCrossings.points, testPointK, decimals]);

  const handleNumericSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseGainInput(kInputText);
    if (parsed === null) {
      setKError('Ingresá una ganancia K ≥ 0 válida (con coma o punto decimal).');
      return;
    }
    setKError(null);
    setKDraft(null);
    onChangeGainK(parsed);
  };

  const timeLegendItems = useMemo<TimeResponseLegendKey[]>(() => {
    const items: TimeResponseLegendKey[] = ['output-y'];
    if (inputSignal === 'step') {
      items.push('reference-r');
    }
    if (
      syncResponse.kind === 'ready' &&
      syncResponse.til.finalValueTheorem.applicable &&
      syncResponse.til.finalValueTheorem.value !== undefined
    ) {
      items.push('final-value');
    }
    return items;
  }, [inputSignal, syncResponse]);

  return (
    <section
      role="region"
      aria-label="Clasificación por tramos de K y deslizador sincronizado"
      className="space-y-4 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--surface-outline-subtle)] pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-[var(--on-surface)]">
              Clasificación por tramos de K y exploración en tiempo real
            </h2>
            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${activeRegime.badgeClass}`}
            >
              {activeRegime.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--on-surface-muted)]">
            Al deslizar K se desplazan los polos de lazo cerrado sobre las ramas del plano s y se
            actualiza la curva temporal y(t) en vivo (RF-20, RNF-01).
          </p>
        </div>
        <HelpTrigger topicId="lgr-7-reglas" align="right" />
      </div>

      {/* Tabla de clasificación por tramos de K (con nota teórica K = 0) */}
      <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)]">
        <table className="w-full min-w-[34rem] border-collapse text-left text-xs">
          <thead className="bg-[var(--surface-subtle)] text-[var(--on-surface-muted)]">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">
                Tramo de K
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Tipo de polos
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Rango de ζ
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Régimen dinámico
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--surface-outline-subtle)]">
            {result.kIntervalsTable.map((row, idx) => {
              const isKZeroRow = idx === 0;
              const isCurrent = idx === activeIntervalIdx;
              return (
                <tr
                  key={`k-row-${idx}`}
                  data-k-interval-active={isCurrent ? 'true' : 'false'}
                  className={
                    isCurrent
                      ? 'bg-blue-50/75 font-medium text-[var(--on-surface)]'
                      : isKZeroRow
                        ? 'bg-[var(--surface-canvas)] text-[var(--on-surface-muted)]'
                        : 'bg-[var(--surface-card)] text-[var(--on-surface)]'
                  }
                >
                  <td className="px-3 py-2 font-mono font-semibold whitespace-nowrap">
                    {row.rangeLabel}
                    {isCurrent && (
                      <span className="ml-1.5 rounded bg-[var(--color-brand-primary)] px-1.5 py-0.5 font-sans text-[10px] font-bold text-white">
                        Actual
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">{row.polesType}</td>
                  <td className="px-3 py-2 font-mono whitespace-nowrap">{row.zetaRange}</td>
                  <td className="px-3 py-2 leading-snug">{row.regime}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Control deslizador K + input exacto + accesos rápidos */}
      <div className="space-y-3 rounded-xl border border-blue-200/80 bg-blue-50/40 p-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="lgr-gain-k-slider"
            className="text-xs font-semibold text-[var(--on-surface)]"
          >
            Deslizador de ganancia{' '}
            <span className="font-mono text-[var(--ctrl-gain)]">
              K = {formatNumberPlainEs(gainK, decimals)}
            </span>
          </label>

          <form onSubmit={handleNumericSubmit} className="flex items-center gap-1.5">
            <label htmlFor="lgr-gain-k-input" className="sr-only">
              Valor numérico de ganancia K
            </label>
            <input
              id="lgr-gain-k-input"
              type="text"
              inputMode="decimal"
              aria-label="Valor numérico de ganancia K"
              value={kInputText}
              onChange={(e) => {
                setKError(null);
                setKDraft({ baseK: gainK, text: e.target.value });
              }}
              className="w-24 rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2 py-1 font-mono text-xs text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-[var(--color-brand-primary)] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
            >
              Fijar K
            </button>
          </form>
        </div>

        <input
          id="lgr-gain-k-slider"
          type="range"
          aria-label="Deslizador de ganancia K"
          min={0}
          max={sliderMax}
          step={sliderStep}
          value={Math.max(0, Math.min(sliderMax, gainK))}
          onChange={(e) => {
            const nextK = Number(e.target.value);
            if (Number.isFinite(nextK)) {
              setKError(null);
              setKDraft(null);
              onChangeGainK(nextK);
            }
          }}
          className="h-2 w-full cursor-pointer accent-[var(--color-brand-primary)]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--on-surface-muted)]">
          <span>0</span>
          <span>{formatNumberPlainEs(sliderMax / 2, decimals)}</span>
          <span>{formatNumberPlainEs(sliderMax, decimals)}</span>
        </div>

        {kError && (
          <p role="alert" className="text-xs font-medium text-red-800">
            {kError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-[var(--on-surface-muted)]">
            Puntos notables:
          </span>
          {quickJumpTargets.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setKError(null);
                setKDraft(null);
                onChangeGainK(item.k);
              }}
              className="rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Gráfica temporal acoplada y(t) (RF-20, RNF-01) */}
      {syncResponse.kind === 'error' ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50/80 p-4 text-xs text-red-900"
        >
          {syncResponse.message}
        </div>
      ) : syncResponse.kind === 'zero-gain' ? (
        <div className="space-y-2.5">
          <p className="rounded-lg border border-slate-200 bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--on-surface-muted)]">
            Nota teórica (K = 0): sin ganancia de lazo directo activa, la salida en lazo cerrado es
            idénticamente nula y(t) = 0 y los polos coinciden con los polos de lazo abierto.
          </p>
          <TimeResponseChart
            title={`Respuesta temporal y(t) — K = ${formatNumberPlainEs(gainK, decimals)}`}
            samples={syncResponse.samples}
            referenceValue={inputSignal === 'step' ? 1 : undefined}
            yFinal={0}
            decimals={decimals}
            legendItems={inputSignal === 'step' ? ['output-y', 'reference-r', 'final-value'] : ['output-y', 'final-value']}
            legendNote="Con K = 0 la realimentación no transfiere señal desde R(s) hacia Y(s)."
          />
        </div>
      ) : (
        <div className="space-y-2.5">
          {syncResponse.assumedUnityH && (
            <p className="rounded-lg border border-amber-200 bg-amber-50/75 px-3 py-2 text-xs text-amber-950">
              Nota: al haber ingresado únicamente G(s)H(s) (modo b), la curva temporal y(t) asume
              realimentación unitaria H(s) = 1 con P(s) = G(s)H(s) / [1 + G(s)H(s)].
            </p>
          )}
          {!syncResponse.til.finalValueTheorem.applicable && (
            <p
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50/80 px-3 py-2 text-xs font-medium text-red-900"
            >
              {syncResponse.til.finalValueTheorem.warning ??
                'El sistema es inestable o marginalmente estable para este valor de K: se omite y(∞).'}
            </p>
          )}
          <TimeResponseChart
            title={`Respuesta temporal y(t) sincronizada — K = ${formatNumberPlainEs(gainK, decimals)}`}
            samples={syncResponse.samples}
            referenceValue={inputSignal === 'step' ? 1 : undefined}
            yFinal={
              syncResponse.til.finalValueTheorem.applicable
                ? syncResponse.til.finalValueTheorem.value
                : undefined
            }
            decimals={decimals}
            legendItems={timeLegendItems}
            legendNote={
              syncResponse.til.finalValueTheorem.applicable &&
              syncResponse.til.finalValueTheorem.value !== undefined
                ? `Valor final y(∞) = P(0) = ${formatNumberPlainEs(syncResponse.til.finalValueTheorem.value, decimals)} ante ${
                    inputSignal === 'step' ? 'escalón unitario r(t) = 1(t)' : 'impulso unitario δ(t)'
                  }.`
                : 'Se omite y(∞) porque el sistema posee polos en el SPD o sobre el eje imaginario para el valor actual de K.'
            }
          />
        </div>
      )}
    </section>
  );
}
