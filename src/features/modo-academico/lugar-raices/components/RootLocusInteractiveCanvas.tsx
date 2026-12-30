import { useMemo } from 'react';
import type { SPlaneLegendKey } from '../../../../components/charts/ChartLegendBar';
import {
  SPlaneChart,
  type SPlaneAngleArc,
  type SPlaneBreakawayPoint,
  type SPlaneJwCrossing,
  type SPlaneRealSegment,
  type SPlaneVector,
} from '../../../../components/charts/SPlaneChart';
import { formatNumberPlainEs } from '../../../../core/math/routh/tableBuilder';
import type { Complex, RootLocusResult, TestPointEvaluation } from '../../../../core/math/types';

export interface RootLocusInteractiveCanvasProps {
  result: RootLocusResult;
  visibleRules: ReadonlyArray<1 | 2 | 3 | 4 | 5 | 6 | 7>;
  testPointEvaluation?: TestPointEvaluation;
  closedLoopPoles: readonly Complex[];
  gainK: number;
  showLiveKOverlay: boolean;
  decimals: 2 | 3;
  onPlaneClick?: (point: Complex) => void;
}

const ALL_RULE_NUMBERS: ReadonlyArray<1 | 2 | 3 | 4 | 5 | 6 | 7> = [1, 2, 3, 4, 5, 6, 7];

const RULE_SHORT_LABELS: Readonly<Record<1 | 2 | 3 | 4 | 5 | 6 | 7, string>> = {
  1: 'R1 Polos/ceros',
  2: 'R2 Eje real',
  3: 'R3 Asíntotas',
  4: 'R4 Ruptura',
  5: 'R5 Cruce jω',
  6: 'R6 Prueba s₁',
  7: 'R7 Distancias/ramas',
};

function formatComplexShort(value: Complex, decimals: 2 | 3): string {
  const reZero = Math.abs(value.re) <= 1e-6;
  const imZero = Math.abs(value.im) <= 1e-6;
  if (imZero) {
    return formatNumberPlainEs(value.re, decimals);
  }
  const imStr = formatNumberPlainEs(Math.abs(value.im), decimals);
  if (reZero) {
    return `${value.im < 0 ? '−' : '+'}j${imStr}`;
  }
  return `${formatNumberPlainEs(value.re, decimals)} ${value.im >= 0 ? '+' : '−'} j${imStr}`;
}

/**
 * Calcula un encuadre estable del plano s para evitar saltos bruscos al recorrer
 * de forma reversible las Reglas 1 a 7, expandiéndose solo si s₁ o los polos activos
 * para la ganancia K actual superan la ventana base.
 */
function computeStableDomains(
  result: RootLocusResult,
  activeTestPoint: Complex | undefined,
  activeClosedLoopPoles: readonly Complex[],
  includeClosedLoopPoles: boolean
): { xDomain: [number, number]; yDomain: [number, number] } {
  const xs: number[] = [0];
  const ys: number[] = [0];

  const pushPt = (pt: Complex) => {
    if (Number.isFinite(pt.re) && Number.isFinite(pt.im)) {
      xs.push(pt.re);
      ys.push(pt.im);
    }
  };

  for (const p of result.openLoopPoles) pushPt(p.value);
  for (const z of result.openLoopZeros) pushPt(z.value);
  if (result.asymptotes.count > 0 && Number.isFinite(result.asymptotes.centroid)) {
    xs.push(result.asymptotes.centroid);
  }
  for (const bp of result.breakawayPoints) {
    if (bp.valid && Number.isFinite(bp.s)) {
      xs.push(bp.s);
    }
  }
  for (const jw of result.jwCrossings.points) {
    if (Number.isFinite(jw.omega)) {
      ys.push(jw.omega, -jw.omega);
    }
  }

  // Radio base de singularidades para acotar la porción visible de las ramas al infinito
  const baseRadius = Math.max(
    4,
    ...xs.map((x) => Math.abs(x)),
    ...ys.map((y) => Math.abs(y))
  );
  const branchSoftCap = Math.max(8, baseRadius * 2.1);

  for (const branch of result.branches) {
    for (const sample of branch) {
      if (
        Number.isFinite(sample.s.re) &&
        Number.isFinite(sample.s.im) &&
        Math.abs(sample.s.re) <= branchSoftCap &&
        Math.abs(sample.s.im) <= branchSoftCap
      ) {
        xs.push(sample.s.re);
        ys.push(sample.s.im);
      }
    }
  }

  if (activeTestPoint) {
    pushPt(activeTestPoint);
  }
  if (includeClosedLoopPoles) {
    for (const clp of activeClosedLoopPoles) {
      pushPt(clp);
    }
  }

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const maxAbsY = Math.max(...ys.map((y) => Math.abs(y)));

  const xSpan = Math.max(4, maxX - minX);
  const xPad = Math.max(1.2, xSpan * 0.2);
  const xMin = minX === 0 && maxX === 0 ? -6 : minX - xPad;
  const xMax = minX === 0 && maxX === 0 ? 2 : Math.max(maxX + xPad, 1.5);
  const yLimit = Math.max(3, maxAbsY * 1.2 + 0.8);

  return {
    xDomain: [xMin, xMax],
    yDomain: [-yLimit, yLimit],
  };
}

/**
 * Lienzo interactivo sticky del plano complejo s para las 7 Reglas del LGR (RF-16..RF-20,
 * CU-09 FA-01, SRS Sec. 2.2). Todas las capas SVG están gobernadas declarativamente por
 * `visibleRules` para garantizar remoción limpia al retroceder entre reglas.
 */
export function RootLocusInteractiveCanvas({
  result,
  visibleRules,
  testPointEvaluation,
  closedLoopPoles,
  gainK,
  showLiveKOverlay,
  decimals,
  onPlaneClick,
}: RootLocusInteractiveCanvasProps) {
  const showRule1 = visibleRules.includes(1);
  const showRule2 = visibleRules.includes(2);
  const showRule3 = visibleRules.includes(3);
  const showRule4 = visibleRules.includes(4);
  const showRule5 = visibleRules.includes(5);
  const showRule6 = visibleRules.includes(6);
  const showRule7 = visibleRules.includes(7);

  const showBranches = showRule7 || showLiveKOverlay;
  const showClosedLoop = showRule7 || showLiveKOverlay;

  const realAxisSegments = useMemo<SPlaneRealSegment[]>(() => {
    if (!showRule2) {
      return [];
    }
    return result.realAxisSegments
      .filter((seg) => seg.belongs)
      .map((seg) => ({ from: seg.from, to: seg.to }));
  }, [showRule2, result.realAxisSegments]);

  const asymptotes = useMemo(() => {
    if (!showRule3 || result.asymptotes.count <= 0) {
      return undefined;
    }
    return {
      centroid: result.asymptotes.centroid,
      anglesDeg: result.asymptotes.anglesDeg,
    };
  }, [showRule3, result.asymptotes]);

  const breakawayPoints = useMemo<SPlaneBreakawayPoint[]>(() => {
    if (!showRule4) {
      return [];
    }
    return result.breakawayPoints
      .filter((bp) => bp.valid)
      .map((bp) => ({ s: bp.s, k: bp.k }));
  }, [showRule4, result.breakawayPoints]);

  const jwCrossings = useMemo<SPlaneJwCrossing[]>(() => {
    if (!showRule5 || !result.jwCrossings.applicable) {
      return [];
    }
    return result.jwCrossings.points.map((pt) => ({
      omega: pt.omega,
      kCrit: pt.kCrit,
    }));
  }, [showRule5, result.jwCrossings]);

  const lociBranches = useMemo<Complex[][]>(() => {
    if (!showBranches) {
      return [];
    }
    return result.branches.map((branch) => branch.map((pt) => pt.s));
  }, [showBranches, result.branches]);

  const vectors = useMemo<SPlaneVector[]>(() => {
    if (!showRule6 || !testPointEvaluation) {
      return [];
    }
    if (showRule7 && !testPointEvaluation.belongsToLocus) {
      return [];
    }
    return testPointEvaluation.vectors.map((vec, idx) => ({
      from: vec.from,
      to: vec.to,
      isZero: vec.isZero,
      label: showRule7
        ? `d${idx + 1}=${formatNumberPlainEs(vec.length, decimals)}`
        : `${formatNumberPlainEs(vec.angleDeg, decimals)}°`,
    }));
  }, [showRule6, showRule7, testPointEvaluation, decimals]);

  const angleArcs = useMemo<SPlaneAngleArc[]>(() => {
    if (!showRule6 || !testPointEvaluation) {
      return [];
    }
    return testPointEvaluation.vectors
      .filter((vec) => vec.length > 1e-6)
      .map((vec, idx) => ({
        center: vec.from,
        startAngleDeg: 0,
        endAngleDeg: vec.angleDeg,
        radiusPx: 20,
        label: showRule7 ? undefined : `${vec.isZero ? 'φz' : 'φp'}${idx + 1}`,
      }));
  }, [showRule6, showRule7, testPointEvaluation]);

  const activeTestPoint = useMemo(() => {
    if (!showRule6 || !testPointEvaluation) {
      return undefined;
    }
    return {
      re: testPointEvaluation.s1.re,
      im: testPointEvaluation.s1.im,
      valid: testPointEvaluation.belongsToLocus,
      label: 's₁',
    };
  }, [showRule6, testPointEvaluation]);

  const { xDomain, yDomain } = useMemo(
    () =>
      computeStableDomains(
        result,
        showRule6 ? testPointEvaluation?.s1 : undefined,
        closedLoopPoles,
        showClosedLoop
      ),
    [result, showRule6, testPointEvaluation, closedLoopPoles, showClosedLoop]
  );

  const legendItems = useMemo<SPlaneLegendKey[]>(() => {
    const items: SPlaneLegendKey[] = ['pole'];
    if (result.openLoopPoles.some((p) => Math.abs(p.value.im) > 1e-6) || showRule5) {
      items.push('complex-pole');
    }
    if (result.openLoopZeros.length > 0) {
      items.push('zero');
    }
    if (showRule3 && result.asymptotes.count > 0) {
      items.push('asymptote');
    }
    if (showRule6) {
      items.push('vector');
    }
    return items;
  }, [result.openLoopPoles, result.openLoopZeros, result.asymptotes.count, showRule3, showRule5, showRule6]);

  const legendNote = showRule6
    ? 'Hacé clic directamente en el plano s para probar un punto s₁ (modo prueba libre). Los puntos ámbar indican polos de lazo cerrado para el valor activo de K.'
    : 'Las capas SVG se agregan y remueven de forma reversible al avanzar o retroceder entre las 7 Reglas del LGR.';

  const maxRule = visibleRules.length > 0 ? visibleRules[visibleRules.length - 1] : 1;

  return (
    <section
      role="region"
      aria-label="Gráfico interactivo del Lugar Geométrico de las Raíces"
      data-lgr-visible-rules={visibleRules.join(',')}
      className="space-y-3 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-3.5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
            Plano complejo s — Capas activas (hasta Regla {maxRule})
          </h3>
          {showRule6 && onPlaneClick && (
            <p className="mt-0.5 text-[11px] font-medium text-[var(--ctrl-geometric)]">
              Clic habilitado sobre el plano para evaluar s₁
            </p>
          )}
        </div>
        {showClosedLoop && (
          <span className="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ctrl-characteristic)] border border-amber-200">
            K activo = {formatNumberPlainEs(gainK, decimals)}
          </span>
        )}
      </div>

      {/* Indicador de capas reversibles R1..R7 */}
      <div
        aria-label="Capas activas por regla"
        className="flex flex-wrap items-center gap-1 print:hidden"
      >
        {ALL_RULE_NUMBERS.map((ruleNum) => {
          const active = visibleRules.includes(ruleNum) || (ruleNum === 7 && showLiveKOverlay);
          return (
            <span
              key={`layer-pill-${ruleNum}`}
              data-layer-rule={ruleNum}
              data-layer-active={active ? 'true' : 'false'}
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                active
                  ? 'bg-blue-50 text-[var(--color-brand-primary)] border border-blue-200'
                  : 'bg-[var(--surface-subtle)] text-[var(--on-surface-muted)] opacity-55'
              }`}
            >
              {RULE_SHORT_LABELS[ruleNum]}
            </span>
          );
        })}
      </div>

      <SPlaneChart
        title="Lugar Geométrico de las Raíces (Plano s)"
        poles={showRule1 ? result.openLoopPoles : []}
        zeros={showRule1 ? result.openLoopZeros : []}
        realAxisSegments={realAxisSegments}
        asymptotes={asymptotes}
        breakawayPoints={breakawayPoints}
        jwCrossings={jwCrossings}
        lociBranches={lociBranches}
        closedLoopPoles={showClosedLoop ? closedLoopPoles : []}
        vectors={vectors}
        angleArcs={angleArcs}
        testPoint={activeTestPoint}
        showStabilityRegions={showRule5}
        xDomain={xDomain}
        yDomain={yDomain}
        decimals={decimals}
        legendItems={legendItems}
        legendNote={legendNote}
        onPlaneClick={showRule6 ? onPlaneClick : undefined}
      />

      {showClosedLoop && closedLoopPoles.length > 0 && (
        <div
          data-testid="lgr-active-closed-loop-poles"
          className="rounded-lg border border-amber-200/80 bg-amber-50/50 px-3 py-2"
        >
          <p className="text-[11px] font-semibold text-[var(--ctrl-characteristic)]">
            Polos de lazo cerrado para K = {formatNumberPlainEs(gainK, decimals)}:
          </p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {closedLoopPoles.map((pole, idx) => (
              <span
                key={`clp-chip-${idx}`}
                className="rounded border border-amber-300/80 bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[11px] text-[var(--on-surface)]"
              >
                s_{idx + 1} = {formatComplexShort(pole, decimals)}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
