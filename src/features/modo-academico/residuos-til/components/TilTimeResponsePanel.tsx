import { useMemo, useState } from 'react';
import type { TimeResponseLegendKey } from '../../../../components/charts/ChartLegendBar';
import {
  TimeResponseChart,
  type TimeSample,
} from '../../../../components/charts/TimeResponseChart';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import type {
  Complex,
  InputSignalType,
  ResidueTerm,
  ResiduesResult,
} from '../../../../core/math/types';

export interface TilTimeResponsePanelProps {
  result: ResiduesResult;
  inputSignal: InputSignalType;
  displayDecimals: 2 | 3;
}

const AXIS_TOL = 1e-7;
const MAX_PLOT_MAGNITUDE = 1e7;
const SAMPLE_COUNT = 240;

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

function formatComplexShort(value: Complex, decimals: 2 | 3): string {
  if (Math.abs(value.im) <= AXIS_TOL) {
    return formatNumberEs(value.re, decimals);
  }
  const imStr = formatNumberEs(Math.abs(value.im), decimals);
  if (Math.abs(value.re) <= AXIS_TOL) {
    return `±j${imStr}`;
  }
  return `${formatNumberEs(value.re, decimals)} ± j${imStr}`;
}

function roundHorizonHalf(value: number): number {
  return Math.max(1, Math.round(value * 2) / 2);
}

/**
 * Calcula un horizonte temporal determinista t ∈ [0, T_max] adaptado a la dinámica dominante
 * de los polos propios (estable, marginalmente estable o divergente en SPD).
 */
function computeSuggestedHorizon(result: ResiduesResult): number {
  const systemPoles = result.poles.filter(
    (pole) =>
      !(
        pole.kind === 'input-pole' &&
        pole.multiplicity === 1 &&
        Math.abs(pole.value.re) <= AXIS_TOL &&
        Math.abs(pole.value.im) <= AXIS_TOL
      )
  );

  if (systemPoles.length === 0) {
    return 5;
  }

  const rhpReals = systemPoles.filter((p) => p.value.re > AXIS_TOL).map((p) => p.value.re);
  if (rhpReals.length > 0) {
    const maxPos = Math.max(...rhpReals);
    return roundHorizonHalf(Math.min(6, Math.max(1, 4 / maxPos)));
  }

  const imagOmegas = systemPoles
    .filter((p) => Math.abs(p.value.re) <= AXIS_TOL && Math.abs(p.value.im) > AXIS_TOL)
    .map((p) => Math.abs(p.value.im));
  if (imagOmegas.length > 0) {
    const minOmega = Math.min(...imagOmegas);
    const threePeriods = (3 * 2 * Math.PI) / minOmega;
    return roundHorizonHalf(Math.min(30, Math.max(4, threePeriods)));
  }

  const lhpPoles = systemPoles.filter((p) => p.value.re < -AXIS_TOL);
  if (lhpPoles.length > 0) {
    const minDecay = Math.min(...lhpPoles.map((p) => Math.abs(p.value.re)));
    const maxMultiplicity = Math.max(...lhpPoles.map((p) => p.multiplicity));
    const suggested = (5 + maxMultiplicity) / minDecay;
    return roundHorizonHalf(Math.min(40, Math.max(2.5, suggested)));
  }

  return 5;
}

function sampleResponse(result: ResiduesResult, horizonSec: number): TimeSample[] {
  const safeHorizon = Math.max(0.5, horizonSec);
  const samples: TimeSample[] = [];
  for (let i = 0; i <= SAMPLE_COUNT; i += 1) {
    const t = (i / SAMPLE_COUNT) * safeHorizon;
    const y = result.evaluateY(t);
    if (Number.isFinite(y) && Math.abs(y) <= MAX_PLOT_MAGNITUDE) {
      samples.push({ t, y });
    }
  }
  return samples;
}

function describeTermKind(term: ResidueTerm): string {
  switch (term.kind) {
    case 'constant':
      return 'Constante b (grado igual)';
    case 'real-simple':
      return 'Polo real simple';
    case 'real-multiple':
      return `Polo real múltiple (i = ${term.multiplicity ?? 1})`;
    case 'complex-conjugate':
      return (term.multiplicity ?? 1) > 1
        ? `Polos complejos múltiples (i = ${term.multiplicity})`
        : 'Polos complejos conjugados';
  }
}

/**
 * Panel de Transformada Inversa de Laplace (TIL), diagnóstico/alerta del Teorema del Valor Final
 * y gráfica animada y(t) (RF-11, RF-05, RF-02, CU-07 FA-01).
 */
export function TilTimeResponsePanel({
  result,
  inputSignal,
  displayDecimals,
}: TilTimeResponsePanelProps) {
  const suggestedHorizon = useMemo(() => computeSuggestedHorizon(result), [result]);
  const [horizonScale, setHorizonScale] = useState<number>(1);
  const effectiveHorizon = useMemo(
    () => roundHorizonHalf(Math.min(60, Math.max(1, suggestedHorizon * horizonScale))),
    [suggestedHorizon, horizonScale]
  );

  const samples = useMemo(
    () => sampleResponse(result, effectiveHorizon),
    [result, effectiveHorizon]
  );

  const hasImpulseDelta = useMemo(
    () => result.terms.some((term) => term.kind === 'constant'),
    [result.terms]
  );

  const tvf = result.finalValueTheorem;
  const tvfValueLatex =
    tvf.applicable && tvf.value !== undefined
      ? formatNumberEs(tvf.value, displayDecimals).replace(',', '{,}')
      : null;

  const legendItems = useMemo<TimeResponseLegendKey[]>(() => {
    const items: TimeResponseLegendKey[] = ['output-y'];
    if (inputSignal === 'step') {
      items.push('reference-r');
    }
    if (tvf.applicable && tvf.value !== undefined) {
      items.push('final-value');
    }
    return items;
  }, [inputSignal, tvf.applicable, tvf.value]);

  const legendNote = tvf.applicable
    ? inputSignal === 'step'
      ? 'Curva y(t) ante entrada escalón unitario r(t) = 1(t) junto al valor asintótico y(∞) = P(0).'
      : 'Curva y(t) ante entrada impulso unitario r(t) = δ(t) junto al régimen permanente y(∞).'
    : 'Teorema del Valor Final no aplicable: se omite y(∞) porque el sistema presenta polos en el SPD o sobre el eje imaginario.';

  return (
    <section
      role="region"
      aria-label="Transformada Inversa de Laplace y respuesta temporal"
      className="space-y-4"
    >
      {/* Expresión analítica total y(t) en KaTeX */}
      <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/45 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-[var(--ctrl-temporal)]">
              Transformada Inversa de Laplace — Expresión analítica y(t)
            </h4>
            <p className="mt-0.5 text-xs text-[var(--on-surface-muted)]">
              Construida término a término con la tabla TIL oficial de cátedra para t ≥ 0 (RF-11).
            </p>
          </div>
          <HelpTrigger topicId="respuesta-transitoria-estacionaria" align="right" />
        </div>

        <div className="overflow-x-auto rounded-lg border border-teal-200/80 bg-[var(--surface-card)] px-4 py-3">
          <KatexFormula displayMode expression={result.yOfTLatex} />
        </div>

        {hasImpulseDelta && (
          <p className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-950">
            Nota: el término b·δ(t) representa un impulso en t = 0 producto de deg(N) = deg(D). La
            gráfica temporal muestra la componente continua regular para t ≥ 0.
          </p>
        )}

        {result.terms.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)]">
            <table className="w-full min-w-[30rem] border-collapse text-left text-xs">
              <thead className="bg-[var(--surface-subtle)] text-[var(--on-surface-muted)]">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Tipo de término
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Polo asociado
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Parámetro(s)
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Aporte temporal TIL
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-outline-subtle)]">
                {result.terms.map((term, idx) => (
                  <tr key={`til-term-${idx}`}>
                    <td className="px-3 py-2 font-medium text-[var(--on-surface)]">
                      {describeTermKind(term)}
                    </td>
                    <td className="px-3 py-2 font-mono text-[var(--on-surface-muted)]">
                      {term.pole ? `s = ${formatComplexShort(term.pole, displayDecimals)}` : '—'}
                    </td>
                    <td className="px-3 py-2 font-mono text-[var(--on-surface)]">
                      {term.kind === 'complex-conjugate'
                        ? `R_PC = ${formatNumberEs(term.magnitude, displayDecimals)}, φ = ${formatNumberEs(term.phaseDeg ?? 0, displayDecimals)}°`
                        : formatNumberEs(term.magnitude, displayDecimals)}
                    </td>
                    <td className="px-3 py-2">
                      <KatexFormula expression={term.timeDomainLatex} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Diagnóstico o alerta obligatoria del Teorema del Valor Final (RF-11, CU-07 FA-01) */}
      {tvf.applicable && tvfValueLatex !== null ? (
        <div
          data-tvf-status="applicable"
          className="rounded-xl border border-blue-200 bg-blue-50/60 p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-brand-primary)]">
            Teorema del Valor Final aplicable
          </p>
          <div className="mt-2 overflow-x-auto rounded-lg bg-[var(--surface-card)] px-3.5 py-2.5">
            <KatexFormula
              displayMode
              expression={`y(\\infty) = \\lim_{s \\to 0} s \\cdot Y(s) = ${tvfValueLatex}`}
            />
          </div>
          <p className="mt-2 text-xs text-[var(--on-surface-muted)]">
            Todos los polos de s·Y(s) pertenecen al semiplano izquierdo estricto (Re(p) &lt; 0), por
            lo que la respuesta converge al régimen estacionario indicado.
          </p>
        </div>
      ) : (
        <div
          role="alert"
          data-alert-id="tvf-not-applicable"
          className="rounded-xl border-2 border-red-300 bg-red-50/85 p-4 shadow-xs"
        >
          <p className="text-sm font-bold text-red-900">Teorema del Valor Final no aplicable</p>
          <p className="mt-1 text-xs leading-relaxed text-red-900">
            {tvf.warning ??
              'Existen polos en el semiplano derecho o sobre el eje imaginario distintos de 1/s, por lo que no puede calcularse un valor final finito.'}
          </p>
          <p className="mt-1.5 text-xs text-red-800/90">
            Conforme a las condiciones del Teorema del Valor Final (RF-11, CU-07 FA-01), no se
            informa ningún valor asintótico finito ni se traza una línea de régimen permanente.
          </p>
        </div>
      )}

      {/* Gráfica animada y(t) con controles reproducir / pausar / reiniciar */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <p className="text-xs font-medium text-[var(--on-surface-muted)]">
            Horizonte de visualización: t ∈ [0; {formatNumberEs(effectiveHorizon, displayDecimals)} s]
          </p>
          <div
            role="group"
            aria-label="Escala de horizonte temporal"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] p-0.5 text-xs"
          >
            {(
              [
                { label: '0,5×', value: 0.5 },
                { label: 'Auto', value: 1 },
                { label: '2×', value: 2 },
              ] as const
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                aria-pressed={horizonScale === opt.value}
                onClick={() => setHorizonScale(opt.value)}
                className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                  horizonScale === opt.value
                    ? 'bg-[var(--surface-card)] text-[var(--on-surface)] shadow-xs'
                    : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <TimeResponseChart
          title="Respuesta temporal y(t) — Transformada Inversa de Laplace"
          samples={samples}
          referenceValue={inputSignal === 'step' ? 1 : undefined}
          yFinal={tvf.applicable ? tvf.value : undefined}
          animatable
          decimals={displayDecimals}
          legendItems={legendItems}
          legendNote={legendNote}
        />
      </div>
    </section>
  );
}
