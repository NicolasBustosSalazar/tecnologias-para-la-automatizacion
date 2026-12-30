import { useMemo, useState, type FormEvent } from 'react';
import {
  TimeResponseChart,
  type SettlingBandSpec,
  type TimeMarkerSpec,
} from '../../../../components/charts/TimeResponseChart';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { formatNumberPlainEs } from '../../../../core/math/routh/tableBuilder';
import type { TransientAnalysisOutput } from '../../../../core/math/transient';

export interface TransientMetricsPanelProps {
  result: TransientAnalysisOutput;
  customBandInput: string;
  customBandError: string | null;
  onCustomBandInputChange: (value: string) => void;
  onApplyCustomBand: (overrideValue?: string) => void;
  onClearCustomBand: () => void;
  decimals: 2 | 3;
}

function interpolateSampleY(
  samples: ReadonlyArray<{ t: number; y: number }>,
  tTarget: number
): number {
  if (samples.length === 0) {
    return 0;
  }
  if (tTarget <= samples[0]!.t) {
    return samples[0]!.y;
  }
  const last = samples[samples.length - 1]!;
  if (tTarget >= last.t) {
    return last.y;
  }
  for (let i = 1; i < samples.length; i += 1) {
    const prev = samples[i - 1]!;
    const curr = samples[i]!;
    if (tTarget <= curr.t) {
      const span = curr.t - prev.t;
      if (span <= 1e-12) {
        return curr.y;
      }
      const alpha = (tTarget - prev.t) / span;
      return prev.y + alpha * (curr.y - prev.y);
    }
  }
  return last.y;
}

/**
 * Panel de métricas temporales referidas a y(∞) = P(0), banda configurable t_{sx%},
 * alertas obligatorias de inviabilidad de banda (SRS Sec. 2.3), política de orden > 2 (RF-23)
 * y gráfica animada TimeResponseChart con marcadores y bandas centradas en y(∞) (RF-22, SUP-01).
 */
export function TransientMetricsPanel({
  result,
  customBandInput,
  customBandError,
  onCustomBandInputChange,
  onApplyCustomBand,
  onClearCustomBand,
  decimals,
}: TransientMetricsPanelProps) {
  const [visibleBands, setVisibleBands] = useState({
    b5: true,
    b2: true,
    b1: true,
    bCustom: true,
  });

  const { metrics, alerts, mode, order, isStable, yFinal, higherOrderDetail } = result;
  const ts5NotViable = alerts.includes('ts5-not-viable');
  const ts2NotViable = alerts.includes('ts2-not-viable');
  const ts1NotViable = alerts.includes('ts1-not-viable');
  const isNonDominant = alerts.includes('non-dominant');

  const spRatio = metrics.spPercent / 100;
  const yPeak =
    isStable && metrics.tp !== undefined ? yFinal * (1 + spRatio) : undefined;

  const activeSettlingBands = useMemo<SettlingBandSpec[]>(() => {
    if (!isStable) {
      return [];
    }
    const list: SettlingBandSpec[] = [];
    if (visibleBands.b5 && metrics.ts5 !== undefined) {
      list.push({ percent: 5, label: '±5%' });
    }
    if (visibleBands.b2 && metrics.ts2 !== undefined) {
      list.push({ percent: 2, label: '±2%' });
    }
    if (visibleBands.b1 && metrics.ts1 !== undefined) {
      list.push({ percent: 1, label: '±1%' });
    }
    if (visibleBands.bCustom && metrics.tsCustom) {
      list.push({
        percent: metrics.tsCustom.bandPercent,
        label: `±${formatNumberPlainEs(metrics.tsCustom.bandPercent, decimals)}%`,
      });
    }
    return list;
  }, [isStable, visibleBands, metrics, decimals]);

  const timeMarkers = useMemo<TimeMarkerSpec[]>(() => {
    if (!isStable || result.samples.length === 0) {
      return [];
    }
    const list: TimeMarkerSpec[] = [];
    if (metrics.tr > 0) {
      list.push({
        id: 'marker-tr',
        t: metrics.tr,
        y: interpolateSampleY(result.samples, metrics.tr),
        label: `tᵣ=${formatNumberPlainEs(metrics.tr, decimals)}s`,
      });
    }
    if (metrics.tc > 0) {
      list.push({
        id: 'marker-tc',
        t: metrics.tc,
        y: interpolateSampleY(result.samples, metrics.tc),
        label: `t_c=${formatNumberPlainEs(metrics.tc, decimals)}s`,
      });
    }
    if (metrics.tp !== undefined && metrics.tp > 0) {
      list.push({
        id: 'marker-tp',
        t: metrics.tp,
        y: yPeak ?? interpolateSampleY(result.samples, metrics.tp),
        label: `tₚ=${formatNumberPlainEs(metrics.tp, decimals)}s`,
      });
    }
    if (metrics.tsCustom && visibleBands.bCustom) {
      list.push({
        id: 'marker-ts-custom',
        t: metrics.tsCustom.value,
        y: interpolateSampleY(result.samples, metrics.tsCustom.value),
        label: `t_s(${formatNumberPlainEs(metrics.tsCustom.bandPercent, decimals)}%)=${formatNumberPlainEs(metrics.tsCustom.value, decimals)}s`,
      });
    } else if (metrics.ts2 !== undefined && visibleBands.b2) {
      list.push({
        id: 'marker-ts2',
        t: metrics.ts2,
        y: interpolateSampleY(result.samples, metrics.ts2),
        label: `t_s2%=${formatNumberPlainEs(metrics.ts2, decimals)}s`,
      });
    } else if (metrics.ts5 !== undefined && visibleBands.b5) {
      list.push({
        id: 'marker-ts5',
        t: metrics.ts5,
        y: interpolateSampleY(result.samples, metrics.ts5),
        label: `t_s5%=${formatNumberPlainEs(metrics.ts5, decimals)}s`,
      });
    } else if (metrics.ts1 !== undefined && visibleBands.b1) {
      list.push({
        id: 'marker-ts1',
        t: metrics.ts1,
        y: interpolateSampleY(result.samples, metrics.ts1),
        label: `t_s1%=${formatNumberPlainEs(metrics.ts1, decimals)}s`,
      });
    }
    return list;
  }, [isStable, result.samples, metrics, yPeak, visibleBands, decimals]);

  const metricFormulaSteps = useMemo(
    () =>
      result.steps.filter(
        (step) =>
          step.id === 'transient-step-metrics' ||
          step.id === 'transient-step-bands' ||
          step.id === 'transient-step-numerical-metrics' ||
          step.id === 'transient-step-first-order'
      ),
    [result.steps]
  );

  const handleSubmitCustomBand = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApplyCustomBand();
  };

  return (
    <section
      role="region"
      aria-label="Métricas temporales y bandas sobre y(t)"
      data-transient-mode={mode}
      className="space-y-4"
    >
      {/* Badge / aviso de política para orden > 2 (RF-23, SUP-01, SUP-02) */}
      {mode === 'dominant-poles-approx' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-200 bg-cyan-50/70 px-4 py-2.5 text-xs text-cyan-950">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-cyan-700 px-2 py-0.5 text-[11px] font-semibold text-white">
              Aproximación por Polos Dominantes
            </span>
            <span>
              Métricas cerradas calculadas sobre el 2.º orden equivalente conservando y(∞) = P(0) ={' '}
              <strong className="font-mono">{formatNumberPlainEs(yFinal, decimals)}</strong>; curva
              graficada sobre la respuesta exacta de orden {order}.
            </span>
          </div>
          <HelpTrigger topicId="polos-dominantes" align="right" />
        </div>
      )}

      {mode === 'numerical-higher-order' && order > 2 && isStable && (
        <div
          role="status"
          data-transient-alert={isNonDominant ? 'non-dominant' : undefined}
          className="rounded-xl border border-amber-300 bg-amber-50/85 p-4 text-xs text-amber-950"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-950">
                Aviso teórico (RF-23 — orden {order}): fórmulas cerradas de 2.º orden bloqueadas
              </p>
              <p className="leading-relaxed text-amber-900">
                {higherOrderDetail?.reason ??
                  'No se cumple el criterio de polos dominantes sin ceros cercanos.'}
              </p>
              <p className="leading-relaxed text-amber-900">
                Las métricas t_c, tₚ, S_p y t_s se obtienen por{' '}
                <strong>medición numérica directa sobre y(t)</strong> respecto de y(∞) ={' '}
                <span className="font-mono font-semibold">
                  {formatNumberPlainEs(yFinal, decimals)}
                </span>
                , manteniendo la convención de cátedra <strong>tᵣ = t_c / 2</strong> (SUP-01).
              </p>
            </div>
            <HelpTrigger topicId="polos-dominantes" align="right" />
          </div>
        </div>
      )}

      {order === 1 && isStable && (
        <div className="rounded-xl border border-slate-200 bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--on-surface)]">
          Sistema estable de 1.er orden: las métricas temporales se miden directamente sobre la
          respuesta exacta y(t) respecto de y(∞) = P(0) ={' '}
          <strong className="font-mono">{formatNumberPlainEs(yFinal, decimals)}</strong>, con tᵣ =
          t_c / 2 (SUP-01).
        </div>
      )}

      {!isStable && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50/85 p-4 text-xs text-red-950"
        >
          <p className="text-sm font-semibold">
            {result.stabilityKind === 'marginally-stable'
              ? 'Sistema marginalmente estable (oscilatorio permanente)'
              : 'Sistema inestable: el Teorema del Valor Final y las bandas de establecimiento no aplican'}
          </p>
          <p className="mt-1 leading-relaxed text-red-900">
            {result.stabilityKind === 'marginally-stable'
              ? 'Existen polos sobre el eje imaginario jω: la respuesta oscila sin amortiguarse y no converge a un valor final y(∞) finito.'
              : 'Existen polos en el semiplano derecho (SPD): la salida diverge con el tiempo y las métricas de establecimiento carecen de sentido físico.'}
          </p>
        </div>
      )}

      {/* Alertas obligatorias de inviabilidad de banda (SRS Sec. 2.3 #2, RF-22, CT-09, CT-10) */}
      {isStable && ts1NotViable && (
        <div
          role="alert"
          data-transient-alert="ts1-not-viable"
          className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-xs text-amber-950 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                Alerta de inviabilidad de bandas: S_p% = {formatNumberPlainEs(metrics.spPercent, decimals)}% &lt; 1%
              </p>
              <p className="leading-relaxed text-amber-900">
                El sobrepico relativo es menor que 1%, por lo que ninguna de las bandas fijas del
                5%, 2% ni 1% resulta viable respecto del sobrepico (t_s5%, t_s2% y t_s1% quedan
                superadas por la envolvente). Utilizá el campo configurable t_sx% con una banda más
                estrecha (por ejemplo 0,5%).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onApplyCustomBand('0,5')}
                className="rounded-lg border border-amber-400 bg-[var(--surface-card)] px-2.5 py-1 text-[11px] font-semibold text-amber-950 transition-colors hover:bg-amber-100 print:hidden"
              >
                Probar banda 0,5%
              </button>
              <HelpTrigger topicId="banda-inviable" align="right" />
            </div>
          </div>
        </div>
      )}

      {isStable && !ts1NotViable && ts2NotViable && (
        <div
          role="alert"
          data-transient-alert="ts2-not-viable"
          className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-xs text-amber-950 shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                Alerta de inviabilidad de bandas: S_p% = {formatNumberPlainEs(metrics.spPercent, decimals)}% &lt; 2%
              </p>
              <p className="leading-relaxed text-amber-900">
                Tanto la banda del 5% como la del 2% son mayores que el sobrepico máximo. Se
                recomienda evaluar el tiempo de establecimiento con la banda del 1% (t_s1%).
              </p>
            </div>
            <HelpTrigger topicId="banda-inviable" align="right" />
          </div>
        </div>
      )}

      {isStable && !ts1NotViable && !ts2NotViable && ts5NotViable && (
        <div
          role="alert"
          data-transient-alert="ts5-not-viable"
          className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-xs text-amber-950 shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                Alerta de inviabilidad de banda: t_s5% no es viable (S_p% ={' '}
                {formatNumberPlainEs(metrics.spPercent, decimals)}% &lt; 5%, ζ &gt; 0,69)
              </p>
              <p className="leading-relaxed text-amber-900">
                Como el sobrepico máximo es inferior al 5%, la curva nunca abandona la banda ±5% tras
                superar y(∞). Se recomienda emplear la banda del 2% (t_s2% = 4T).
              </p>
            </div>
            <HelpTrigger topicId="banda-inviable" align="right" />
          </div>
        </div>
      )}

      {/* Grilla de tarjetas de métricas temporales (SRS Sec. 2.1 y 2.2 — color temporal teal) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-3">
          <p className="text-xs font-semibold text-[var(--ctrl-gain)]">
            y(∞) = P(0)
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {isStable ? formatNumberPlainEs(yFinal, decimals) : '—'}
          </p>
          <p className="text-[11px] text-[var(--on-surface-muted)]">Base de todas las métricas</p>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/45 p-3">
          <p className="text-xs font-semibold text-[var(--ctrl-temporal)]">
            Retardo tᵣ
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {isStable || result.stabilityKind === 'marginally-stable'
              ? `${formatNumberPlainEs(metrics.tr, decimals)} s`
              : '—'}
          </p>
          <p className="text-[11px] text-[var(--on-surface-muted)]">tᵣ = t_c / 2 (SUP-01)</p>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/45 p-3">
          <p className="text-xs font-semibold text-[var(--ctrl-temporal)]">
            Crecimiento t_c
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {isStable || result.stabilityKind === 'marginally-stable'
              ? `${formatNumberPlainEs(metrics.tc, decimals)} s`
              : '—'}
          </p>
          <p className="text-[11px] text-[var(--on-surface-muted)]">Primer cruce por y(∞)</p>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/45 p-3">
          <p className="text-xs font-semibold text-[var(--ctrl-temporal)]">
            Tiempo pico tₚ
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {metrics.tp !== undefined ? `${formatNumberPlainEs(metrics.tp, decimals)} s` : 'Sin pico'}
          </p>
          <p className="text-[11px] text-[var(--on-surface-muted)]">
            {yPeak !== undefined
              ? `y_máx = ${formatNumberPlainEs(yPeak, decimals)}`
              : 'Sin sobrepico'}
          </p>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/45 p-3">
          <p className="text-xs font-semibold text-[var(--ctrl-temporal)]">
            Sobrepico S_p / S_p%
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {isStable || result.stabilityKind === 'marginally-stable'
              ? `${formatNumberPlainEs(metrics.spPercent, decimals)}%`
              : '—'}
          </p>
          <p className="font-mono text-[11px] text-[var(--on-surface-muted)]">
            S_p = {formatNumberPlainEs(spRatio, decimals)}
          </p>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/45 p-3">
          <p className="text-xs font-semibold text-[var(--ctrl-temporal)]">
            Constante T
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {metrics.T !== undefined ? `${formatNumberPlainEs(metrics.T, decimals)} s` : '—'}
          </p>
          <p className="text-[11px] text-[var(--on-surface-muted)]">
            {order === 1 ? '1 / |p₁|' : '1 / (ζ·ωₙ)'}
          </p>
        </div>

        <div
          className={`rounded-xl border p-3 ${
            ts5NotViable
              ? 'border-amber-300 bg-amber-50/60'
              : 'border-teal-200 bg-teal-50/45'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-semibold text-[var(--ctrl-temporal)]">
              t_s5% (3T)
            </p>
            {ts5NotViable && (
              <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950">
                No viable
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {metrics.ts5 !== undefined ? `${formatNumberPlainEs(metrics.ts5, decimals)} s` : '—'}
          </p>
          <p className="text-[11px] text-[var(--on-surface-muted)]">Banda ±5% de y(∞)</p>
        </div>

        <div
          className={`rounded-xl border p-3 ${
            ts2NotViable
              ? 'border-amber-300 bg-amber-50/60'
              : 'border-teal-200 bg-teal-50/45'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-semibold text-[var(--ctrl-temporal)]">
              t_s2% (4T)
            </p>
            {ts2NotViable && (
              <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950">
                No viable
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {metrics.ts2 !== undefined ? `${formatNumberPlainEs(metrics.ts2, decimals)} s` : '—'}
          </p>
          <p className="text-[11px] text-[var(--on-surface-muted)]">Banda ±2% de y(∞)</p>
        </div>

        <div
          className={`rounded-xl border p-3 ${
            ts1NotViable
              ? 'border-amber-300 bg-amber-50/60'
              : 'border-teal-200 bg-teal-50/45'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-semibold text-[var(--ctrl-temporal)]">
              t_s1% (4,6T)
            </p>
            {ts1NotViable && (
              <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950">
                No viable
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {metrics.ts1 !== undefined ? `${formatNumberPlainEs(metrics.ts1, decimals)} s` : '—'}
          </p>
          <p className="text-[11px] text-[var(--on-surface-muted)]">Banda ±1% de y(∞)</p>
        </div>

        <div className="rounded-xl border border-cyan-300 bg-cyan-50/55 p-3">
          <p className="text-xs font-semibold text-[var(--ctrl-geometric)]">
            {metrics.tsCustom
              ? `t_s(${formatNumberPlainEs(metrics.tsCustom.bandPercent, decimals)}%)`
              : 'Banda t_sx%'}
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[var(--on-surface)]">
            {metrics.tsCustom
              ? `${formatNumberPlainEs(metrics.tsCustom.value, decimals)} s`
              : 'Configurable'}
          </p>
          <p className="text-[11px] text-[var(--on-surface-muted)]">
            {metrics.tsCustom ? 'Fórmula logarítmica / numérica' : 'Ingresá x% debajo'}
          </p>
        </div>
      </div>

      {/* Campo configurable t_{sx%} (RF-22, SRS Sec. 2.1) + conmutadores de bandas visibles */}
      <div className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h4 className="text-xs font-semibold text-[var(--on-surface)]">
              Banda de establecimiento configurable t_sx% y capas del gráfico
            </h4>
            <p className="mt-0.5 text-[11px] text-[var(--on-surface-muted)]">
              En 2.º orden subamortiguado aplica t_sx% = ln(x%) / (−ζ·ωₙ) (con x% en decimal); en
              orden superior o ζ ≥ 1 se mide numéricamente sobre y(t).
            </p>
          </div>
          <HelpTrigger topicId="bandas-establecimiento" align="right" />
        </div>

        <form
          onSubmit={handleSubmitCustomBand}
          noValidate
          className="mt-3 flex flex-wrap items-end gap-2.5"
        >
          <div className="w-48">
            <label
              htmlFor="transient-custom-band"
              className="block text-xs font-semibold text-[var(--on-surface)]"
            >
              Banda de establecimiento configurable x%
            </label>
            <input
              id="transient-custom-band"
              type="text"
              inputMode="decimal"
              value={customBandInput}
              onChange={(event) => onCustomBandInputChange(event.target.value)}
              placeholder="ej. 0,5 o 3"
              className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-1.5 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg bg-[var(--color-brand-primary)] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
          >
            Calcular banda
          </button>

          {metrics.tsCustom && (
            <button
              type="button"
              onClick={onClearCustomBand}
              className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 text-xs font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              Quitar banda x%
            </button>
          )}

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-[var(--on-surface-muted)]">Sugeridas:</span>
            {['0,5', '3', '10'].map((presetVal) => (
              <button
                key={presetVal}
                type="button"
                onClick={() => onApplyCustomBand(presetVal)}
                className="rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2 py-1 font-mono font-semibold text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                {presetVal}%
              </button>
            ))}
          </div>
        </form>

        {customBandError && (
          <p
            role="alert"
            data-custom-band-error="true"
            className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-900"
          >
            {customBandError}
          </p>
        )}

        {isStable && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--surface-outline-subtle)] pt-3 text-xs">
            <span className="font-medium text-[var(--on-surface-muted)]">
              Bandas proyectadas en y(t):
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1">
              <input
                type="checkbox"
                checked={visibleBands.b5}
                onChange={(e) => setVisibleBands((prev) => ({ ...prev, b5: e.target.checked }))}
              />
              <span>±5%</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1">
              <input
                type="checkbox"
                checked={visibleBands.b2}
                onChange={(e) => setVisibleBands((prev) => ({ ...prev, b2: e.target.checked }))}
              />
              <span>±2%</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1">
              <input
                type="checkbox"
                checked={visibleBands.b1}
                onChange={(e) => setVisibleBands((prev) => ({ ...prev, b1: e.target.checked }))}
              />
              <span>±1%</span>
            </label>
            {metrics.tsCustom && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-cyan-300 bg-cyan-50 px-2.5 py-1 font-medium text-[var(--ctrl-geometric)]">
                <input
                  type="checkbox"
                  checked={visibleBands.bCustom}
                  onChange={(e) =>
                    setVisibleBands((prev) => ({ ...prev, bCustom: e.target.checked }))
                  }
                />
                <span>±{formatNumberPlainEs(metrics.tsCustom.bandPercent, decimals)}%</span>
              </label>
            )}
          </div>
        )}
      </div>

      {/* Gráfico animado y(t) con bandas centradas en y(∞) y marcadores temporales (RF-22, ADR-002) */}
      <TimeResponseChart
        title="Respuesta al escalón unitario y(t) con bandas y marcadores temporales"
        samples={result.samples}
        referenceValue={1}
        yFinal={isStable ? yFinal : undefined}
        settlingBands={activeSettlingBands}
        markers={timeMarkers}
        animatable
        decimals={decimals}
        legendItems={['output-y', 'reference-r', 'final-value', 'settling-bands', 'time-metrics']}
        legendNote={`Todas las métricas y bandas están referidas al valor final real y(∞) = P(0)${isStable ? ` = ${formatNumberPlainEs(yFinal, decimals)}` : ''} (nunca asumiendo y(∞) = 1) y con tᵣ = t_c / 2 (SUP-01).`}
      />

      {/* Desarrollo simbólico KaTeX de fórmulas aplicadas */}
      {metricFormulaSteps.length > 0 && (
        <div className="space-y-3 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-[var(--on-surface)]">
              Desarrollo algebraico de métricas y bandas
            </h4>
            <HelpTrigger topicId="metricas-escalon" align="right" />
          </div>
          {metricFormulaSteps.map((step) => (
            <div key={step.id} className="space-y-2">
              <p className="text-xs font-semibold text-[var(--on-surface)]">{step.title}</p>
              {step.latexBlocks.map((expr, idx) => (
                <div
                  key={`${step.id}-eq-${idx}`}
                  className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-3 py-2"
                >
                  <KatexFormula displayMode expression={expr} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
