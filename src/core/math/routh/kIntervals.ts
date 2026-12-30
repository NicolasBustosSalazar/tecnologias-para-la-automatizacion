import type { HalfLineInterval, ParametricPolynomial } from '../types';
import { evaluateParametricPolynomial } from '../polynomial/parametric';
import { formatLatexNumber } from '../polynomial/latex';
import {
  evaluateRationalAt,
  findRationalCriticalPoints,
  type RationalInVar,
} from './rationalInK';
import { buildNumericRouthTable, formatNumberPlainEs } from './tableBuilder';

const CRIT_TOL = 1e-7;

export interface KIntervalAnalysisOutput {
  kStabilityRange: {
    analytical: string;
    physicalPositiveK: string;
    kCritical?: number;
  };
  minInstabilityRange?: {
    analytical: string;
    physicalMinRhpPoles: number;
    halfLines: HalfLineInterval[];
  };
  regionHalfLines: HalfLineInterval[];
}

interface EvaluatedRegion {
  from: number | '-inf';
  to: number | '+inf';
  signChanges: number;
  stable: boolean;
}

function chooseSamplePoint(from: number | '-inf', to: number | '+inf'): number {
  if (from === '-inf' && to === '+inf') {
    return 1;
  }
  if (from === '-inf') {
    const hi = to as number;
    return hi - Math.max(1, Math.abs(hi) * 0.25 + 1);
  }
  if (to === '+inf') {
    const lo = from;
    return lo + Math.max(1, Math.abs(lo) * 0.25 + 1);
  }
  return (from + to) / 2;
}

function formatRegionConditionLatex(
  from: number | '-inf',
  to: number | '+inf',
  decimals: 2 | 3
): string {
  if (from === '-inf' && to === '+inf') {
    return 'K \\in \\mathbb{R}';
  }
  if (from === '-inf') {
    return `K < ${formatLatexNumber(to as number, decimals)}`;
  }
  if (to === '+inf') {
    return `K > ${formatLatexNumber(from, decimals)}`;
  }
  return `${formatLatexNumber(from, decimals)} < K < ${formatLatexNumber(to, decimals)}`;
}

function formatRegionTextEs(
  from: number | '-inf',
  to: number | '+inf',
  decimals: 2 | 3
): string {
  if (from === '-inf' && to === '+inf') {
    return 'Todo K ∈ ℝ';
  }
  if (from === '-inf') {
    return `K < ${formatNumberPlainEs(to as number, decimals)}`;
  }
  if (to === '+inf') {
    return `K > ${formatNumberPlainEs(from, decimals)}`;
  }
  return `${formatNumberPlainEs(from, decimals)} < K < ${formatNumberPlainEs(to, decimals)}`;
}

function intersectWithPositiveK(
  region: Pick<EvaluatedRegion, 'from' | 'to'>
): { from: number; to: number | '+inf' } | null {
  if (region.to !== '+inf' && region.to <= CRIT_TOL) {
    return null;
  }
  const lower = region.from === '-inf' ? 0 : Math.max(0, region.from);
  return { from: lower, to: region.to };
}

/**
 * Despeja con precisión float64 los intervalos de estabilidad en K, la ganancia crítica K_crit,
 * la distinción obligatoria entre rango analítico y rango físico (K > 0) y la zona de mínima
 * inestabilidad con sus semirrectas (RF-13, SRS Sec. 2.3, CT-04, CT-06).
 */
export function analyzeParametricKIntervals(
  poly: ParametricPolynomial,
  firstColumnRationals: readonly RationalInVar[],
  hasStructuralSpecialCase: boolean,
  options: { decimals?: 2 | 3 } = {}
): KIntervalAnalysisOutput {
  const decimals = options.decimals ?? 3;

  const criticalRaw: number[] = [];
  for (const rat of firstColumnRationals) {
    for (const pt of findRationalCriticalPoints(rat)) {
      criticalRaw.push(pt);
    }
  }
  criticalRaw.sort((a, b) => a - b);

  const criticalPoints: number[] = [];
  for (const pt of criticalRaw) {
    if (
      criticalPoints.length === 0 ||
      Math.abs(pt - criticalPoints[criticalPoints.length - 1]!) > CRIT_TOL
    ) {
      criticalPoints.push(pt);
    }
  }

  const rawBounds: Array<{ from: number | '-inf'; to: number | '+inf' }> = [];
  if (criticalPoints.length === 0) {
    rawBounds.push({ from: '-inf', to: '+inf' });
  } else {
    rawBounds.push({ from: '-inf', to: criticalPoints[0]! });
    for (let i = 0; i < criticalPoints.length - 1; i += 1) {
      rawBounds.push({ from: criticalPoints[i]!, to: criticalPoints[i + 1]! });
    }
    rawBounds.push({ from: criticalPoints[criticalPoints.length - 1]!, to: '+inf' });
  }

  const regions: EvaluatedRegion[] = rawBounds.map(({ from, to }) => {
    const sampleK = chooseSamplePoint(from, to);

    if (hasStructuralSpecialCase) {
      const numericPoly = evaluateParametricPolynomial(poly, sampleK);
      const numericRes = buildNumericRouthTable(numericPoly, { decimals });
      return {
        from,
        to,
        signChanges: numericRes.signChanges,
        stable: numericRes.stabilityVerdict === 'stable',
      };
    }

    let signChanges = 0;
    let prevSign = 0;
    for (const rat of firstColumnRationals) {
      const val = evaluateRationalAt(rat, sampleK);
      const sign = val > 0 ? 1 : -1;
      if (prevSign !== 0 && sign !== prevSign) {
        signChanges += 1;
      }
      prevSign = sign;
    }

    return {
      from,
      to,
      signChanges,
      stable: signChanges === 0,
    };
  });

  const regionHalfLines: HalfLineInterval[] = regions.map((r) => ({
    conditionLatex: formatRegionConditionLatex(r.from, r.to, decimals),
    from: r.from,
    to: r.to,
    inclusiveFrom: false,
    inclusiveTo: false,
    signChangesInRegion: r.signChanges,
  }));

  const stableRegions = regions.filter((r) => r.stable);
  if (stableRegions.length > 0) {
    const analytical = stableRegions
      .map((r) => formatRegionTextEs(r.from, r.to, decimals))
      .join(' ∪ ');

    const positiveStable = stableRegions
      .map((r) => intersectWithPositiveK(r))
      .filter((r): r is { from: number; to: number | '+inf' } => r !== null);

    let physicalPositiveK: string;
    let kCritical: number | undefined;

    if (positiveStable.length === 0) {
      physicalPositiveK = 'Sin rango estable en dominio físico (K > 0)';
    } else {
      physicalPositiveK = positiveStable
        .map((r) => formatRegionTextEs(r.from, r.to, decimals))
        .join(' ∪ ');

      const finitePositiveUpper = positiveStable
        .map((r) => (r.to === '+inf' ? undefined : r.to))
        .filter((v): v is number => v !== undefined && v > CRIT_TOL);
      if (finitePositiveUpper.length > 0) {
        kCritical = Math.min(...finitePositiveUpper);
      } else {
        const finitePositiveLower = positiveStable
          .map((r) => r.from)
          .filter((v) => v > CRIT_TOL);
        if (finitePositiveLower.length > 0) {
          kCritical = Math.min(...finitePositiveLower);
        }
      }
    }

    return {
      kStabilityRange: {
        analytical,
        physicalPositiveK,
        ...(kCritical !== undefined ? { kCritical } : {}),
      },
      regionHalfLines,
    };
  }

  // Ningún K estabiliza el sistema -> analizar mínima inestabilidad analítica vs. física (K > 0) (CT-06)
  const minGlobalChanges = Math.min(...regions.map((r) => r.signChanges));
  const minGlobalRegions = regions.filter((r) => r.signChanges === minGlobalChanges);
  const minAnalyticalExpr = minGlobalRegions
    .map((r) => formatRegionTextEs(r.from, r.to, decimals))
    .join(' ∪ ');
  const polesWord = minGlobalChanges === 1 ? 'cambio de signo' : 'cambios de signo';

  const physicalRegions = regions.filter((r) => intersectWithPositiveK(r) !== null);
  const physicalMinRhpPoles = Math.min(...physicalRegions.map((r) => r.signChanges));

  return {
    kStabilityRange: {
      analytical: 'Inestable para todo K',
      physicalPositiveK: `Inestable para todo K > 0 (mínimo ${physicalMinRhpPoles} polos en SPD)`,
    },
    minInstabilityRange: {
      analytical: `${minAnalyticalExpr} (${minGlobalChanges} ${polesWord})`,
      physicalMinRhpPoles,
      halfLines: regionHalfLines,
    },
    regionHalfLines,
  };
}
