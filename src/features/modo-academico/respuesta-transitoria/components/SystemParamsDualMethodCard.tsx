import { useMemo } from 'react';
import {
  SPlaneChart,
  type SPlaneAngleArc,
  type SPlaneVector,
} from '../../../../components/charts/SPlaneChart';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { formatLatexNumber } from '../../../../core/math/polynomial/latex';
import { formatNumberPlainEs } from '../../../../core/math/routh/tableBuilder';
import {
  DAMPING_REGIME_TABLE,
  OPTIMAL_ZETA_MAX,
  OPTIMAL_ZETA_MIN,
  PRACTICAL_ZETA_THRESHOLD,
  TRANSIENT_AXIS_TOL,
  type TransientAnalysisOutput,
} from '../../../../core/math/transient';
import type { PoleOrZero } from '../../../../core/math/types';

export interface SystemParamsDualMethodCardProps {
  result: TransientAnalysisOutput;
  gainK?: number;
  hasSymbolicK: boolean;
  decimals: 2 | 3;
}

/**
 * Tarjeta de parámetros de 2.º orden por doble método paralelo (Pitágoras en plano s +
 * igualación a la forma estándar), tabla verificada de regímenes de ζ, evaluación del rango
 * óptimo (0,4 < ζ < 0,8) y umbral práctico (ζ = 0,69), y alerta de polos desplazados
 * (RF-21, RF-23, SRS Sec. 2.1/2.2/2.3, CT-09, CT-10).
 */
export function SystemParamsDualMethodCard({
  result,
  gainK,
  hasSymbolicK,
  decimals,
}: SystemParamsDualMethodCardProps) {
  const { dualMethod, dampingEvaluation, systemParams, higherOrderDetail } = result;
  const hasDisplacedPoles = result.alerts.includes('displaced-poles');
  const isDominantApprox = result.mode === 'dominant-poles-approx';

  const geometryOverlay = useMemo<{
    poles: PoleOrZero[];
    vectors: SPlaneVector[];
    angleArcs: SPlaneAngleArc[];
  }>(() => {
    const basePoles: PoleOrZero[] = isDominantApprox && higherOrderDetail
      ? higherOrderDetail.dominantPoles.map((p) => ({
          value: p,
          multiplicity: 1,
          kind: 'pole',
        }))
      : result.closedLoopPoles;

    if (!dualMethod || !systemParams) {
      return { poles: basePoles, vectors: [], angleArcs: [] };
    }

    const { wn, wd, phiDeg, zeta } = dualMethod.graphical;
    if (wd <= TRANSIENT_AXIS_TOL) {
      return { poles: basePoles, vectors: [], angleArcs: [] };
    }

    const sigma = zeta * wn;
    const poleUpper = { re: -sigma, im: wd };
    const vectors: SPlaneVector[] = [
      {
        from: { re: 0, im: 0 },
        to: poleUpper,
        label: `ωₙ=${formatNumberPlainEs(wn, decimals)}`,
      },
      {
        from: { re: -sigma, im: 0 },
        to: poleUpper,
        label: `ωd=${formatNumberPlainEs(wd, decimals)}`,
      },
    ];
    if (Math.abs(sigma) > TRANSIENT_AXIS_TOL) {
      vectors.push({
        from: { re: 0, im: 0 },
        to: { re: -sigma, im: 0 },
        label: `σ=${formatNumberPlainEs(Math.abs(sigma), decimals)}`,
      });
    }

    const rayAngleFromPosX = 180 - phiDeg;
    const angleArcs: SPlaneAngleArc[] =
      phiDeg > 1 && phiDeg < 179
        ? [
            {
              center: { re: 0, im: 0 },
              startAngleDeg: rayAngleFromPosX,
              endAngleDeg: 180,
              radiusPx: 30,
              label: `φ=${formatNumberPlainEs(phiDeg, decimals)}°`,
            },
          ]
        : [];

    return { poles: basePoles, vectors, angleArcs };
  }, [dualMethod, systemParams, isDominantApprox, higherOrderDetail, result.closedLoopPoles, decimals]);

  const displacedEqLatex = useMemo(() => {
    if (!hasDisplacedPoles || !dualMethod) {
      return '';
    }
    const cStr = formatLatexNumber(dualMethod.c, decimals);
    const wnStr = formatLatexNumber(dualMethod.standardForm.wn, decimals);
    if (hasSymbolicK && gainK !== undefined) {
      const kStr = formatLatexNumber(gainK, decimals);
      return String.raw`\omega_n^2 = c = ${cStr} \neq K = ${kStr} \;\Longrightarrow\; \omega_n = \sqrt{${cStr}} = ${wnStr} \neq \sqrt{${kStr}}`;
    }
    return String.raw`\omega_n^2 = c = ${cStr} \neq K \;\Longrightarrow\; \omega_n = \sqrt{${cStr}} = ${wnStr}`;
  }, [hasDisplacedPoles, dualMethod, decimals, hasSymbolicK, gainK]);

  const activeRegimeKey = dampingEvaluation?.regimeKey;

  return (
    <section
      role="region"
      aria-label="Parámetros del sistema por doble método"
      data-transient-mode={result.mode}
      className="space-y-4"
    >
      {/* Badge de aproximación por polos dominantes (RF-23) */}
      {isDominantApprox && higherOrderDetail && (
        <div
          data-transient-badge="dominant-poles-approx"
          className="rounded-xl border border-cyan-300 bg-cyan-50/75 p-4 text-xs text-cyan-950"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-cyan-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                  Aproximación por Polos Dominantes
                </span>
                <span className="font-mono font-semibold text-[var(--ctrl-geometric)]">
                  |Re(p_lejano)| / |Re(p_dom)| ={' '}
                  {formatNumberPlainEs(higherOrderDetail.dominanceRatio, decimals)} ≥ 5
                </span>
              </div>
              <p className="leading-relaxed text-cyan-900">{higherOrderDetail.reason}</p>
            </div>
            <HelpTrigger topicId="polos-dominantes" align="right" />
          </div>
          {result.steps[0]?.id === 'transient-step-dominance' && (
            <div className="mt-3 space-y-2">
              {result.steps[0].latexBlocks.map((expr, idx) => (
                <div
                  key={`dom-eq-${idx}`}
                  className="overflow-x-auto rounded-lg border border-cyan-200 bg-[var(--surface-card)] px-3 py-2"
                >
                  <KatexFormula displayMode expression={expr} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Alerta pedagógica obligatoria: Polos desplazados del origen (SRS Sec. 2.3 #1, RF-21) */}
      {hasDisplacedPoles && (
        <div
          role="alert"
          data-transient-alert="displaced-poles"
          className="rounded-xl border border-amber-300 bg-amber-50/85 p-4 text-xs text-amber-950 shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-amber-950">
                Alerta pedagógica: Polos desplazados del origen (ωₙ² = c ≠ K)
              </p>
              <p className="leading-relaxed text-amber-900">
                Ningún polo de lazo abierto está en s = 0, por lo que el término independiente de la
                ecuación característica es c = K + a₁a₂ y no coincide con K. Calculá siempre ωₙ = √c
                y nunca ωₙ = √K.
              </p>
            </div>
            <HelpTrigger topicId="polos-desplazados" align="right" />
          </div>
          {displacedEqLatex && (
            <div className="mt-2.5 overflow-x-auto rounded-lg border border-amber-200 bg-[var(--surface-card)] px-3 py-2">
              <KatexFormula displayMode expression={displacedEqLatex} />
            </div>
          )}
        </div>
      )}

      {/* Tarjetas de parámetros principales */}
      {systemParams && dualMethod ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/45 p-3">
              <p className="text-xs font-semibold text-[var(--ctrl-geometric)]">
                Frecuencia natural ωₙ
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--on-surface)]">
                {formatNumberPlainEs(systemParams.wn, decimals)}{' '}
                <span className="text-xs font-medium text-[var(--on-surface-muted)]">rad/s</span>
              </p>
            </div>
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/45 p-3">
              <p className="text-xs font-semibold text-[var(--ctrl-geometric)]">
                Amortiguamiento ζ
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--on-surface)]">
                {formatNumberPlainEs(systemParams.zeta, decimals)}
              </p>
            </div>
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/45 p-3">
              <p className="text-xs font-semibold text-[var(--ctrl-geometric)]">
                Ángulo φ
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--on-surface)]">
                {formatNumberPlainEs(systemParams.phiDeg, decimals)}°
              </p>
              <p className="font-mono text-[11px] text-[var(--on-surface-muted)]">
                {formatNumberPlainEs(systemParams.phiRad, decimals)} rad
              </p>
            </div>
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/45 p-3">
              <p className="text-xs font-semibold text-[var(--ctrl-geometric)]">
                Frec. amortiguada ω_d
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--on-surface)]">
                {formatNumberPlainEs(systemParams.wd, decimals)}{' '}
                <span className="text-xs font-medium text-[var(--on-surface-muted)]">rad/s</span>
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-blue-200 bg-blue-50/50 p-3 sm:col-span-1">
              <p className="text-xs font-semibold text-[var(--ctrl-gain)]">
                Valor final y(∞) = P(0)
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[var(--on-surface)]">
                {result.isStable ? formatNumberPlainEs(result.yFinal, decimals) : 'No aplica'}
              </p>
              <p className="text-[11px] text-[var(--on-surface-muted)]">
                {result.isStable
                  ? Math.abs(result.yFinal - 1) > 1e-4
                    ? 'y(∞) ≠ 1 (referencia real)'
                    : 'Error estacionario nulo'
                  : 'TVF no aplicable'}
              </p>
            </div>
          </div>

          {/* Comparación paralela de ambos métodos (RF-21) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Columna izquierda: Método Gráfico (Pitágoras en el plano s) */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-[var(--ctrl-geometric)]">
                      Método 1
                    </span>
                    <h4 className="mt-1 text-sm font-semibold text-[var(--on-surface)]">
                      Método Gráfico (Pitágoras en el plano s)
                    </h4>
                  </div>
                  <HelpTrigger topicId="tiempos-transitorios" align="right" />
                </div>

                <div className="space-y-2">
                  {dualMethod.graphical.latexBlocks.map((expr, idx) => (
                    <div
                      key={`graph-eq-${idx}`}
                      className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-2.5 py-2 text-[0.9rem]"
                    >
                      <KatexFormula displayMode expression={expr} />
                    </div>
                  ))}
                </div>
              </div>

              <SPlaneChart
                title="Triángulo geométrico (σ, ω_d, ωₙ) y ángulo φ en el plano s"
                poles={geometryOverlay.poles}
                vectors={geometryOverlay.vectors}
                angleArcs={geometryOverlay.angleArcs}
                showStabilityRegions
                decimals={decimals}
                legendItems={['pole', 'complex-pole', 'vector']}
                legendNote="La hipotenusa desde el origen al polo mide ωₙ = √(σ² + ω_d²) y el ángulo con el semieje real negativo es φ = arccos(ζ)."
              />
            </div>

            {/* Columna derecha: Método Analítico (Igualación a forma estándar) */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-[var(--ctrl-characteristic)]">
                      Método 2
                    </span>
                    <h4 className="mt-1 text-sm font-semibold text-[var(--on-surface)]">
                      Igualación a la Forma Estándar de 2.º Orden
                    </h4>
                  </div>
                  <HelpTrigger topicId="tiempos-transitorios" align="right" />
                </div>

                <div className="space-y-2">
                  {dualMethod.standardForm.latexBlocks.map((expr, idx) => (
                    <div
                      key={`std-eq-${idx}`}
                      className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-2.5 py-2 text-[0.9rem]"
                    >
                      <KatexFormula displayMode expression={expr} />
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
                  <p className="font-semibold">Concordancia verificada entre ambos métodos</p>
                  <p className="mt-0.5 text-emerald-900">
                    Diferencia máxima en precisión doble (IEEE-754):{' '}
                    <span className="font-mono font-semibold">
                      {dualMethod.maxDiff <= 1e-12
                        ? '≤ 10⁻¹²'
                        : dualMethod.maxDiff.toExponential(2).replace('.', ',')}
                    </span>
                    .
                  </p>
                </div>
              </div>

              {/* Diagnóstico de rango óptimo 0,4 < ζ < 0,8 y umbral práctico ζ = 0,69 */}
              {dampingEvaluation && (
                <div className="space-y-2.5 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--on-surface)]">
                      Régimen activo: {dampingEvaluation.regime}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 font-semibold ${
                          dampingEvaluation.inOptimalRange
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        Rango óptimo ({formatNumberPlainEs(OPTIMAL_ZETA_MIN, 2)} &lt; ζ &lt;{' '}
                        {formatNumberPlainEs(OPTIMAL_ZETA_MAX, 2)}):{' '}
                        {dampingEvaluation.inOptimalRange ? 'Sí' : 'No'}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-semibold ${
                          dampingEvaluation.abovePracticalThreshold
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-cyan-100 text-cyan-900'
                        }`}
                      >
                        Umbral práctico ζ = {formatNumberPlainEs(PRACTICAL_ZETA_THRESHOLD, 2)}:{' '}
                        {dampingEvaluation.abovePracticalThreshold ? 'ζ > 0,69' : 'ζ ≤ 0,69'}
                      </span>
                    </div>
                  </div>
                  <p className="leading-relaxed text-[var(--on-surface-muted)]">
                    {dampingEvaluation.optimalRangeNote}
                  </p>
                  <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-3 py-1.5">
                    <KatexFormula displayMode expression={dampingEvaluation.poleFormulaLatex} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50/80 p-4 text-xs text-red-950"
        >
          <p className="font-semibold">
            Sistema inestable (término independiente c ≤ 0): forma estándar ωₙ² = c &gt; 0 no
            aplicable
          </p>
          {dampingEvaluation && (
            <p className="mt-1 leading-relaxed text-red-900">
              {dampingEvaluation.optimalRangeNote}
            </p>
          )}
        </div>
      )}

      {/* Tabla oficial verificada de regímenes de amortiguamiento según ζ (RF-21) */}
      <div className="overflow-hidden rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] px-4 py-2.5">
          <div>
            <h4 className="text-xs font-semibold text-[var(--on-surface)]">
              Tabla verificada de regímenes de amortiguamiento según ζ (RF-21)
            </h4>
            <p className="text-[11px] text-[var(--on-surface-muted)]">
              Incluye fórmula real sin j para ζ &gt; 1, rango óptimo teórico 0,4 &lt; ζ &lt; 0,8 y
              umbral práctico ζ = 0,69 (S_p = 5%).
            </p>
          </div>
          <HelpTrigger topicId="tiempos-transitorios" align="right" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 text-[11px] uppercase tracking-wide text-[var(--on-surface-muted)]">
                <th className="px-3 py-2 font-semibold">Condición</th>
                <th className="px-3 py-2 font-semibold">Régimen</th>
                <th className="px-3 py-2 font-semibold">Polos</th>
                <th className="px-3 py-2 font-semibold">Fórmula de raíces</th>
                <th className="px-3 py-2 font-semibold">Observación de cátedra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--surface-outline-subtle)]">
              {DAMPING_REGIME_TABLE.map((entry) => {
                const isActive = activeRegimeKey === entry.key;
                return (
                  <tr
                    key={entry.key}
                    data-active-regime={isActive ? entry.key : undefined}
                    className={
                      isActive
                        ? 'bg-cyan-50/75 font-medium text-[var(--on-surface)]'
                        : 'text-[var(--on-surface)]'
                    }
                  >
                    <td className="whitespace-nowrap px-3 py-2">
                      <KatexFormula expression={entry.conditionLatex} />
                    </td>
                    <td className="px-3 py-2 font-semibold">
                      {entry.regime}
                      {isActive && (
                        <span className="ml-1.5 inline-block rounded bg-[var(--ctrl-geometric)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Actual
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-[var(--on-surface-muted)]">
                      {entry.polesDescription}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <KatexFormula expression={entry.formulaLatex} />
                    </td>
                    <td className="px-3 py-2 text-[var(--on-surface-muted)]">
                      {entry.observation}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
