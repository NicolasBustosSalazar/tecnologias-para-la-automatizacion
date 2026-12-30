import { useMemo, useState } from 'react';
import {
  SPlaneChart,
  type SPlaneAngleArc,
  type SPlaneVector,
} from '../../../../components/charts/SPlaneChart';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import type {
  CalculationStep,
  Complex,
  PoleOrZero,
  ResidueTerm,
  ResiduesResult,
} from '../../../../core/math/types';

export interface ResiduesVectorPanelProps {
  result: ResiduesResult;
  step: CalculationStep;
  displayDecimals: 2 | 3;
}

const MATCH_TOLERANCE = 1e-6;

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

function formatComplexEs(value: Complex, decimals: 2 | 3): string {
  const reZero = Math.abs(value.re) <= MATCH_TOLERANCE;
  const imZero = Math.abs(value.im) <= MATCH_TOLERANCE;
  if (imZero) {
    return formatNumberEs(value.re, decimals);
  }
  const imAbs = formatNumberEs(Math.abs(value.im), decimals);
  const imSign = value.im >= 0 ? '+' : '−';
  if (reZero) {
    return `${value.im < 0 ? '−' : ''}j${imAbs}`;
  }
  return `${formatNumberEs(value.re, decimals)} ${imSign} j${imAbs}`;
}

function isSameComplex(a: Complex, b: Complex): boolean {
  return Math.abs(a.re - b.re) <= MATCH_TOLERANCE && Math.abs(a.im - b.im) <= MATCH_TOLERANCE;
}

function isConjugatePartner(from: Complex, to: Complex): boolean {
  return (
    Math.abs(to.im) > MATCH_TOLERANCE &&
    Math.abs(from.re - to.re) <= MATCH_TOLERANCE &&
    Math.abs(from.im + to.im) <= MATCH_TOLERANCE
  );
}

interface GraphicalTermItem {
  key: string;
  term: ResidueTerm;
  label: string;
  isInputOrigin: boolean;
}

function buildGraphicalTerms(
  terms: readonly ResidueTerm[],
  poles: readonly PoleOrZero[],
  decimals: 2 | 3
): GraphicalTermItem[] {
  const items: GraphicalTermItem[] = [];
  terms.forEach((term, idx) => {
    if (!term.pole || !term.vectors || term.vectors.length === 0) {
      return;
    }
    const matchingPole = poles.find((p) => isSameComplex(p.value, term.pole!));
    const isInputOrigin = matchingPole?.kind === 'input-pole';
    const baseLabel =
      term.kind === 'complex-conjugate'
        ? `s₁ = ${formatComplexEs(term.pole, decimals)}`
        : isInputOrigin
          ? 's = 0 (entrada 1/s)'
          : `s = ${formatComplexEs(term.pole, decimals)}`;
    items.push({
      key: `${term.kind}-${idx}-${term.pole.re.toFixed(4)}-${term.pole.im.toFixed(4)}`,
      term,
      label: baseLabel,
      isInputOrigin,
    });
  });
  return items;
}

function classifyVectorSource(
  from: Complex,
  to: Complex,
  isZero: boolean,
  isComplexTarget: boolean,
  inputPoles: readonly PoleOrZero[]
): { kindLabel: string; contribution: string; excludedFromPhase: boolean } {
  if (isZero) {
    return {
      kindLabel: 'Cero (○)',
      contribution: isComplexTarget ? 'Numerador (d) · +φ_z' : 'Numerador (d)',
      excludedFromPhase: false,
    };
  }
  if (isComplexTarget && isConjugatePartner(from, to)) {
    return {
      kindLabel: 'Polo conjugado s₂ (△)',
      contribution: 'Denominador (2ω_d) · excluido de φ',
      excludedFromPhase: true,
    };
  }
  const isInput = inputPoles.some((p) => isSameComplex(p.value, from));
  if (isInput) {
    return {
      kindLabel: 'Entrada 1/s (×)',
      contribution: isComplexTarget ? 'Denominador (d) · −φ_p' : 'Denominador (d)',
      excludedFromPhase: false,
    };
  }
  return {
    kindLabel: 'Polo (△)',
    contribution: isComplexTarget ? 'Denominador (d) · −φ_p' : 'Denominador (d)',
    excludedFromPhase: false,
  };
}

/**
 * Panel de cálculo geométrico y analítico de residuos con plano s interactivo
 * (RF-09, RF-10, RF-05, SRS Sec. 2.2, CU-07, CT-02, CT-03, CT-11).
 */
export function ResiduesVectorPanel({
  result,
  step,
  displayDecimals,
}: ResiduesVectorPanelProps) {
  const systemPoles = useMemo(
    () => result.poles.filter((pole) => pole.kind !== 'input-pole'),
    [result.poles]
  );
  const inputPoles = useMemo(
    () => result.poles.filter((pole) => pole.kind === 'input-pole'),
    [result.poles]
  );

  const graphicalTerms = useMemo(
    () => buildGraphicalTerms(result.terms, result.poles, displayDecimals),
    [result.terms, result.poles, displayDecimals]
  );

  const multipleTerms = useMemo(
    () =>
      result.terms.filter(
        (term) =>
          term.kind === 'real-multiple' ||
          (term.kind === 'complex-conjugate' && (!term.vectors || term.vectors.length === 0))
      ),
    [result.terms]
  );

  const constantTerm = useMemo(
    () => result.terms.find((term) => term.kind === 'constant'),
    [result.terms]
  );

  const defaultGraphicalKey = useMemo(() => {
    const complexPreferred = graphicalTerms.find((item) => item.term.kind === 'complex-conjugate');
    return complexPreferred?.key ?? graphicalTerms[0]?.key ?? null;
  }, [graphicalTerms]);

  const [selectedKey, setSelectedKey] = useState<string | null>(defaultGraphicalKey);

  const activeGraphical = useMemo(() => {
    if (graphicalTerms.length === 0) {
      return null;
    }
    const found = selectedKey ? graphicalTerms.find((item) => item.key === selectedKey) : undefined;
    return found ?? graphicalTerms.find((item) => item.key === defaultGraphicalKey) ?? graphicalTerms[0]!;
  }, [graphicalTerms, selectedKey, defaultGraphicalKey]);

  const chartVectors = useMemo<SPlaneVector[]>(() => {
    if (!activeGraphical?.term.vectors) {
      return [];
    }
    return activeGraphical.term.vectors.map((vec) => ({
      from: vec.from,
      to: vec.to,
      label: formatNumberEs(vec.length, displayDecimals),
      isZero: vec.isZero,
    }));
  }, [activeGraphical, displayDecimals]);

  const chartAngleArcs = useMemo<SPlaneAngleArc[]>(() => {
    if (!activeGraphical || activeGraphical.term.kind !== 'complex-conjugate') {
      return [];
    }
    const vectors = activeGraphical.term.vectors ?? [];
    const arcs: SPlaneAngleArc[] = [];
    for (const vec of vectors) {
      if (isConjugatePartner(vec.from, vec.to)) {
        continue;
      }
      arcs.push({
        center: vec.from,
        startAngleDeg: 0,
        endAngleDeg: vec.angleDeg,
        radiusPx: vec.angleDeg < 45 ? 28 : 22,
        label: `${formatNumberEs(vec.angleDeg, displayDecimals)}°`,
      });
    }
    return arcs;
  }, [activeGraphical, displayDecimals]);

  const isComplexActive = activeGraphical?.term.kind === 'complex-conjugate';

  return (
    <section
      role="region"
      aria-label="Panel de residuos y vectores en el plano s"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-[var(--on-surface)]">
            Residuos por método gráfico y analítico
          </h4>
          <p className="mt-0.5 text-xs text-[var(--on-surface-muted)]">
            Vectores de distancia celestes punteados en el plano s, ángulos medidos en [0°, 360°) y
            coeficientes analíticos Aᵢᵣ para polos múltiples (RF-10).
          </p>
        </div>
        <HelpTrigger topicId={step.helpTopicId ?? 'residuos-til'} align="right" />
      </div>

      {/* Completado de cuadrados destacado cuando existen polos complejos conjugados (RF-09) */}
      {result.completedSquaresLatex.length > 0 && (
        <div className="rounded-lg border border-purple-200 bg-purple-50/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--ctrl-pole-complex-label)]">
              Polos complejos en forma de completado de cuadrados
            </p>
            <HelpTrigger topicId="residuos-complejos" align="right" />
          </div>
          <div className="mt-2 flex flex-wrap gap-3 overflow-x-auto">
            {result.completedSquaresLatex.map((expr, idx) => (
              <div
                key={`cs-summary-${idx}`}
                className="rounded-md border border-purple-200/80 bg-[var(--surface-card)] px-3 py-1.5"
              >
                <KatexFormula expression={expr} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Término constante b para igual grado deg(N) = deg(D) (RF-10) */}
      {constantTerm && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5">
          <p className="text-xs font-semibold text-[var(--ctrl-characteristic)]">
            Término constante b (grado de numerador igual al de denominador)
          </p>
          <div className="mt-1.5 overflow-x-auto">
            <KatexFormula
              expression={`b = ${formatNumberEs(constantTerm.magnitude, displayDecimals).replace(',', '{,}')} \\implies ${constantTerm.timeDomainLatex}`}
            />
          </div>
        </div>
      )}

      {/* Selector de polo inspeccionado y gráfico SPlaneChart */}
      <div className="space-y-3">
        {graphicalTerms.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 p-3">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--on-surface)]">
                Inspeccionar vectores de distancia hacia:
              </p>
              <div
                role="group"
                aria-label="Polo inspeccionado en el plano s"
                className="flex flex-wrap gap-1.5"
              >
                {graphicalTerms.map((item) => {
                  const isActive = activeGraphical?.key === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedKey(item.key)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] ${
                        isActive
                          ? 'bg-[var(--color-brand-primary)] text-white shadow-xs'
                          : 'border border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeGraphical && (
              <div className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-3 py-2 text-right">
                <p className="text-[11px] font-medium text-[var(--on-surface-muted)]">
                  {isComplexActive ? 'Módulo y fase del residuo' : 'Residuo calculado'}
                </p>
                <p className="font-mono text-sm font-semibold text-[var(--on-surface)]">
                  {isComplexActive
                    ? `R_PC = ${formatNumberEs(activeGraphical.term.magnitude, displayDecimals)} · φ = ${formatNumberEs(activeGraphical.term.phaseDeg ?? 0, displayDecimals)}°`
                    : `R = ${formatNumberEs(activeGraphical.term.magnitude, displayDecimals)}`}
                </p>
              </div>
            )}
          </div>
        )}

        <SPlaneChart
          title="Plano complejo s — Vectores de distancia para residuos"
          poles={systemPoles}
          inputPoles={inputPoles}
          zeros={result.zeros}
          vectors={chartVectors}
          angleArcs={chartAngleArcs}
          decimals={displayDecimals}
          legendItems={['pole', 'complex-pole', 'zero', 'input-pole', 'vector']}
          legendNote={
            isComplexActive
              ? 'Vectores celestes hacia s₁: la distancia 2ω_d desde s₂ entra en R_PC, pero s₁ y s₂ se excluyen de la suma angular φ (RF-10).'
              : 'Los vectores punteados celestes miden distancias |pᵢ − zⱼ| y |pᵢ − pₖ|; el signo sigue (−1)ʳ según polos y ceros reales estrictamente a la derecha.'
          }
        />

        {/* Tabla de vectores, longitudes y ángulos */}
        {activeGraphical && activeGraphical.term.vectors && activeGraphical.term.vectors.length > 0 && (
          <div className="space-y-2">
            {isComplexActive && (
              <p className="rounded-lg border border-cyan-200 bg-cyan-50/70 px-3 py-2 text-xs text-cyan-950">
                Convención de cátedra (RF-10): se incluye la distancia 2ω_d desde s₂ en el
                denominador de R_PC, mientras que s₁ y s₂ se excluyen explícitamente de la suma de
                ángulos φ = ∑φ_z − ∑φ_p.
              </p>
            )}
            <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)]">
              <table className="w-full min-w-[34rem] border-collapse text-left text-xs">
                <thead className="bg-[var(--surface-subtle)] text-[var(--on-surface-muted)]">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Elemento origen
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Coordenada origen
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Polo evaluado
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Longitud d
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Ángulo [0°, 360°)
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Aporte a R y φ
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-outline-subtle)] bg-[var(--surface-card)]">
                  {activeGraphical.term.vectors.map((vec, idx) => {
                    const info = classifyVectorSource(
                      vec.from,
                      vec.to,
                      vec.isZero,
                      isComplexActive,
                      inputPoles
                    );
                    return (
                      <tr key={`vec-row-${idx}`}>
                        <td className="px-3 py-2 font-medium text-[var(--on-surface)]">
                          {info.kindLabel}
                        </td>
                        <td className="px-3 py-2 font-mono text-[var(--on-surface)]">
                          {formatComplexEs(vec.from, displayDecimals)}
                        </td>
                        <td className="px-3 py-2 font-mono text-[var(--on-surface)]">
                          {formatComplexEs(vec.to, displayDecimals)}
                        </td>
                        <td className="px-3 py-2 font-mono font-semibold text-[var(--ctrl-vector)]">
                          {formatNumberEs(vec.length, displayDecimals)}
                        </td>
                        <td className="px-3 py-2 font-mono text-[var(--ctrl-geometric)]">
                          {info.excludedFromPhase
                            ? `${formatNumberEs(vec.angleDeg, displayDecimals)}° (excluido)`
                            : `${formatNumberEs(vec.angleDeg, displayDecimals)}°`}
                        </td>
                        <td className="px-3 py-2 text-[var(--on-surface-muted)]">
                          {info.contribution}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Desarrollo analítico destacado para polos múltiples (TP4 Ej. 5 — CT-11) */}
      {multipleTerms.length > 0 && (
        <div className="space-y-2.5 rounded-xl border border-blue-200 bg-blue-50/55 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h5 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-brand-primary)]">
                Método analítico de derivación para polos múltiples (TP4 Ej. 5)
              </h5>
              <p className="mt-0.5 text-xs text-[var(--on-surface-muted)]">
                Para un polo de multiplicidad r ≥ 2 se derivan los coeficientes Aᵢᵣ evaluando
                derivadas de orden r − i en el polo.
              </p>
            </div>
            <HelpTrigger topicId="residuos-multiples" align="right" />
          </div>

          <div className="overflow-x-auto rounded-lg border border-blue-200/80 bg-[var(--surface-card)]">
            <table className="w-full min-w-[28rem] border-collapse text-left text-xs">
              <thead className="bg-[var(--surface-subtle)] text-[var(--on-surface-muted)]">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Polo múltiple
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Orden término (i)
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Coeficiente Aᵢᵣ / R_PC,i
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Término TIL
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-outline-subtle)]">
                {multipleTerms.map((term, idx) => {
                  const isComplexMultiple = term.kind === 'complex-conjugate';
                  const poleLabel = isComplexMultiple
                    ? `s₁,₂ = ${formatComplexEs(term.pole!, displayDecimals).replace(' + j', ' ± j')}`
                    : `s = ${formatComplexEs(term.pole!, displayDecimals)}`;
                  return (
                    <tr key={`mult-row-${idx}`}>
                      <td
                        className={`px-3 py-2 font-mono ${
                          isComplexMultiple
                            ? 'text-[var(--ctrl-pole-complex-label)]'
                            : 'text-[var(--ctrl-pole)]'
                        }`}
                      >
                        {poleLabel}
                      </td>
                      <td className="px-3 py-2 font-mono text-[var(--on-surface)]">
                        i = {term.multiplicity ?? 1}
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold text-[var(--on-surface)]">
                        {isComplexMultiple
                          ? `R_PC,${term.multiplicity ?? 1} = ${formatNumberEs(term.magnitude, displayDecimals)} · φ = ${formatNumberEs(term.phaseDeg ?? 0, displayDecimals)}°`
                          : formatNumberEs(term.magnitude, displayDecimals)}
                      </td>
                      <td className="px-3 py-2">
                        <KatexFormula expression={term.timeDomainLatex} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bloques algebraicos completos del motor (RF-10) */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
          Desarrollo de cada residuo
        </p>
        <div className="space-y-2">
          {step.latexBlocks.map((expr, idx) => (
            <div
              key={`res-formula-${idx}`}
              className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-3.5 py-2.5"
            >
              <KatexFormula displayMode expression={expr} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
