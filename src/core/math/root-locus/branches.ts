import { DEFAULT_TOLERANCE } from '../types';
import type {
  Complex,
  ParametricPolynomial,
  PoleOrZero,
  RealPolynomial,
  RootLocusResult,
} from '../types';
import { cleanFloat, derivativePolynomial, normalizePolynomial } from '../polynomial/operations';
import { evaluateParametricPolynomial } from '../polynomial/parametric';
import { complex, complexAbs, complexSub, findPolynomialRoots } from '../polynomial/roots';
import { formatNumberPlainEs } from '../routh/tableBuilder';
import type { JwCrossingPoint } from './rule5JwCrossings';
import { ROOT_LOCUS_AXIS_TOL, type NormalizedRootLocusInput } from './rules1to4';

const CRITICAL_MERGE_TOL = 1e-5;
const STABILITY_RE_TOL = 1e-5;
const WARM_ABERTH_MAX_ITER = 48;
const WARM_ABERTH_TOL = 1e-11;
const SEED_CLUSTER_TOL = 1e-3;
const IMAG_CLEAN_TOL = 1e-7;

export interface TraceBranchesOptions {
  kMax?: number;
  sampleCount?: number;
}

export interface TracedBranchesResult {
  branches: RootLocusResult['branches'];
  kMax: number;
}

function expandPolesWithMultiplicity(poles: readonly PoleOrZero[]): Complex[] {
  const expanded: Complex[] = [];
  for (const pole of poles) {
    for (let i = 0; i < pole.multiplicity; i += 1) {
      expanded.push(complex(pole.value.re, pole.value.im));
    }
  }
  return expanded;
}

/**
 * Resuelve un polinomio mónico de grado n >= 1 partiendo de las n raíces del paso previo
 * (warm-start Aberth-Ehrlich en primitivas float64, fórmula cerrada para n <= 2).
 * Garantiza exactamente n raíces continuas con latencia < 10 ms en orden 6 (RNF-01, RNF-02).
 */
function solveMonicWarmStart(poly: RealPolynomial, prevSeeds: readonly Complex[]): Complex[] {
  const norm = normalizePolynomial(poly);
  const lead = norm[0]!;
  const degree = norm.length - 1;

  if (degree === 1) {
    return [complex(cleanFloat(-norm[1]! / lead, DEFAULT_TOLERANCE), 0)];
  }

  if (degree === 2) {
    const b = norm[1]! / lead;
    const c = norm[2]! / lead;
    const disc = b * b - 4 * c;
    if (disc >= 0) {
      const sqrtD = Math.sqrt(disc);
      const r1 = cleanFloat(-0.5 * (b + sqrtD), DEFAULT_TOLERANCE);
      const r2 = cleanFloat(-0.5 * (b - sqrtD), DEFAULT_TOLERANCE);
      return [complex(r1, 0), complex(r2, 0)];
    }
    const re = cleanFloat(-b / 2, DEFAULT_TOLERANCE);
    const im = Math.sqrt(-disc) / 2;
    return [complex(re, im), complex(re, -im)];
  }

  const monic = norm.map((c) => c / lead);
  const deriv = derivativePolynomial(monic);

  // Separación determinista mínima si dos semillas previas coinciden (p. ej. ruptura o polo múltiple)
  const re = new Float64Array(degree);
  const im = new Float64Array(degree);
  for (let i = 0; i < degree; i += 1) {
    re[i] = prevSeeds[i]!.re;
    im[i] = prevSeeds[i]!.im;
  }
  for (let i = 0; i < degree; i += 1) {
    for (let j = i + 1; j < degree; j += 1) {
      const d = Math.hypot(re[i]! - re[j]!, im[i]! - im[j]!);
      if (d < SEED_CLUSTER_TOL) {
        const angle = (2 * Math.PI * j) / degree + 0.37;
        re[j] = re[j]! + SEED_CLUSTER_TOL * Math.cos(angle);
        im[j] = im[j]! + SEED_CLUSTER_TOL * Math.sin(angle);
      }
    }
  }

  for (let iter = 0; iter < WARM_ABERTH_MAX_ITER; iter += 1) {
    let maxStep = 0;
    for (let k = 0; k < degree; k += 1) {
      const zr = re[k]!;
      const zi = im[k]!;

      // Evaluación simultánea de P(z) y P'(z) por Horner sin alojar objetos
      let pr = monic[0]!;
      let pi = 0;
      for (let i = 1; i <= degree; i += 1) {
        const nr = pr * zr - pi * zi + monic[i]!;
        pi = pr * zi + pi * zr;
        pr = nr;
      }
      if (pr * pr + pi * pi <= 1e-28) {
        continue;
      }

      let dpr = deriv[0]!;
      let dpi = 0;
      for (let i = 1; i < deriv.length; i += 1) {
        const nr = dpr * zr - dpi * zi + deriv[i]!;
        dpi = dpr * zi + dpi * zr;
        dpr = nr;
      }

      const dpDen = Math.max(dpr * dpr + dpi * dpi, 1e-30);
      const nr = (pr * dpr + pi * dpi) / dpDen;
      const ni = (pi * dpr - pr * dpi) / dpDen;

      let sumR = 0;
      let sumI = 0;
      for (let j = 0; j < degree; j += 1) {
        if (j === k) {
          continue;
        }
        const dr = zr - re[j]!;
        const di = zi - im[j]!;
        const d2 = Math.max(dr * dr + di * di, 1e-30);
        sumR += dr / d2;
        sumI -= di / d2;
      }

      const denR = 1 - (nr * sumR - ni * sumI);
      const denI = -(nr * sumI + ni * sumR);
      const den2 = Math.max(denR * denR + denI * denI, 1e-30);
      const stepR = (nr * denR + ni * denI) / den2;
      const stepI = (ni * denR - nr * denI) / den2;

      re[k] = zr - stepR;
      im[k] = zi - stepI;
      const stepAbs = Math.hypot(stepR, stepI);
      if (stepAbs > maxStep) {
        maxStep = stepAbs;
      }
    }

    if (maxStep <= WARM_ABERTH_TOL) {
      break;
    }
  }

  return Array.from({ length: degree }, (_, i) =>
    complex(
      Math.abs(re[i]!) <= IMAG_CLEAN_TOL ? 0 : re[i]!,
      Math.abs(im[i]!) <= IMAG_CLEAN_TOL ? 0 : im[i]!
    )
  );
}

/**
 * Evalúa los n polos de lazo cerrado para una ganancia K dada (expandidos con multiplicidad)
 * para barrido del LGR y sincronización interactiva del deslizador K (RF-20, RNF-01).
 */
export function evaluateClosedLoopPolesAtK(
  characteristicPoly: ParametricPolynomial,
  gainK: number
): Complex[] {
  const numericPoly = evaluateParametricPolynomial(characteristicPoly, gainK);
  return expandPolesWithMultiplicity(findPolynomialRoots(numericPoly));
}

function distanceBetween(a: Complex, b: Complex): number {
  return complexAbs(complexSub(a, b));
}

/**
 * Empareja las n raíces actuales con las n ramas del paso anterior minimizando la suma
 * de distancias mediante asignación voraz por mínimo global (O(n²), n <= 8).
 */
function matchRootsContinuously(prev: readonly Complex[], curr: readonly Complex[]): Complex[] {
  const n = prev.length;
  const used = new Array<boolean>(n).fill(false);
  const assigned = new Array<Complex>(n);

  const pairs: Array<{ i: number; j: number; dist: number }> = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      pairs.push({ i, j, dist: distanceBetween(prev[i]!, curr[j]!) });
    }
  }
  pairs.sort((a, b) => a.dist - b.dist);

  const filled = new Array<boolean>(n).fill(false);
  for (const pair of pairs) {
    if (!filled[pair.i] && !used[pair.j]) {
      assigned[pair.i] = curr[pair.j]!;
      filled[pair.i] = true;
      used[pair.j] = true;
    }
  }

  return assigned;
}

function computeDefaultKMax(
  input: NormalizedRootLocusInput,
  validBreakaways: ReadonlyArray<{ s: number; k: number; valid: boolean }>,
  jwPoints: readonly JwCrossingPoint[]
): number {
  const maxBreakK = validBreakaways.reduce((acc, bp) => Math.max(acc, bp.k), 0);
  const maxCritK = jwPoints.reduce((acc, pt) => Math.max(acc, pt.kCrit), 0);

  if (maxCritK > 0) {
    return Math.max(maxCritK * 2.2, maxBreakK * 3, 20);
  }
  if (maxBreakK > 0) {
    return Math.max(maxBreakK * 4, 20);
  }

  const maxRadius = [...input.openLoopPoles, ...input.openLoopZeros].reduce(
    (acc, item) => Math.max(acc, complexAbs(item.value)),
    2
  );
  const relDegree = Math.max(1, input.n - input.m);
  const geomK = Math.pow(maxRadius, relDegree) / input.monicGainFactor;
  return Math.max(20, Math.min(200, geomK * 3));
}

function buildAdaptiveKGrid(
  kMax: number,
  criticalKs: readonly number[],
  sampleCount: number
): number[] {
  const raw: number[] = [0, kMax];
  const baseCount = Math.max(12, Math.min(120, Math.round(sampleCount)));

  const linearSteps = Math.floor(baseCount * 0.45);
  const logSteps = baseCount - linearSteps;
  const kMinLog = Math.min(0.05, kMax * 1e-3);

  for (let i = 1; i < linearSteps; i += 1) {
    raw.push((kMax * i) / linearSteps);
  }
  for (let i = 0; i < logSteps; i += 1) {
    const t = i / logSteps;
    raw.push(kMinLog * Math.pow(kMax / kMinLog, t));
  }

  // Refinamiento local alrededor de cada ruptura y cruce jω dentro de (0, kMax)
  const offsets = [-0.03, -0.004, 0, 0.004, 0.03];
  for (const kCrit of criticalKs) {
    if (kCrit <= 0 || kCrit >= kMax) {
      continue;
    }
    for (const rel of offsets) {
      const val = kCrit * (1 + rel);
      if (val > 0 && val < kMax) {
        raw.push(val);
      }
    }
  }

  raw.sort((a, b) => a - b);

  const deduped: number[] = [];
  const mergeTol = Math.max(1e-7, kMax * 1e-6);
  for (const k of raw) {
    const cleanK = cleanFloat(k, DEFAULT_TOLERANCE);
    if (deduped.length === 0 || cleanK - deduped[deduped.length - 1]! > mergeTol) {
      deduped.push(cleanK);
    }
  }

  return deduped;
}

/**
 * Traza las n ramas continuas del LGR para K ∈ [0, K_max] con muestreo adaptativo
 * alrededor de rupturas y cruces jω, warm-start Aberth-Ehrlich y emparejamiento continuo (RF-20, RNF-01).
 */
export function traceRootLocusBranches(
  input: NormalizedRootLocusInput,
  breakawayPoints: ReadonlyArray<{ s: number; k: number; valid: boolean }>,
  jwPoints: readonly JwCrossingPoint[],
  options: TraceBranchesOptions = {}
): TracedBranchesResult {
  const validBreakaways = breakawayPoints.filter((bp) => bp.valid && bp.k > 0);
  const kMax =
    options.kMax !== undefined && options.kMax > 0
      ? options.kMax
      : computeDefaultKMax(input, validBreakaways, jwPoints);

  const criticalKs = [
    ...validBreakaways.map((bp) => bp.k),
    ...jwPoints.map((pt) => pt.kCrit),
  ];

  const defaultSamples = input.n >= 5 ? 38 : 56;
  const kGrid = buildAdaptiveKGrid(kMax, criticalKs, options.sampleCount ?? defaultSamples);

  const initialRoots = expandPolesWithMultiplicity(input.openLoopPoles);
  const branches: RootLocusResult['branches'] = initialRoots.map((s) => [{ k: 0, s }]);

  let prevRoots = initialRoots;
  for (let idx = 1; idx < kGrid.length; idx += 1) {
    const k = kGrid[idx]!;
    const numericPoly = evaluateParametricPolynomial(input.characteristicPoly, k);
    const rawCurr = solveMonicWarmStart(numericPoly, prevRoots);
    const matched = matchRootsContinuously(prevRoots, rawCurr);
    for (let b = 0; b < branches.length; b += 1) {
      branches[b]!.push({ k, s: matched[b]! });
    }
    prevRoots = matched;
  }

  return { branches, kMax };
}

function classifyClosedLoopRegime(
  characteristicPoly: ParametricPolynomial,
  gainK: number
): { polesType: string; zetaRange: string; regime: string } {
  const numericPoly = evaluateParametricPolynomial(characteristicPoly, gainK);
  const poles = findPolynomialRoots(numericPoly);

  const hasRhp = poles.some((p) => p.value.re > STABILITY_RE_TOL);
  if (hasRhp) {
    return {
      polesType: 'Polos en semiplano derecho (SPD)',
      zetaRange: 'ζ < 0',
      regime: 'Inestable',
    };
  }

  const imagAxisPoles = poles.filter((p) => Math.abs(p.value.re) <= STABILITY_RE_TOL);
  if (imagAxisPoles.length > 0) {
    const hasRepeatedImag = imagAxisPoles.some((p) => p.multiplicity >= 2);
    if (hasRepeatedImag) {
      return {
        polesType: 'Polos repetidos sobre el eje jω',
        zetaRange: 'ζ = 0 (múltiple)',
        regime: 'Inestable (polos múltiples en jω)',
      };
    }
    const hasOscillatory = imagAxisPoles.some((p) => Math.abs(p.value.im) > ROOT_LOCUS_AXIS_TOL);
    if (hasOscillatory) {
      return {
        polesType: 'Polos imaginarios puros ±jω',
        zetaRange: 'ζ = 0',
        regime: 'Oscilatorio permanente (marginalmente estable)',
      };
    }
    return {
      polesType: 'Polo en el origen s = 0',
      zetaRange: 'ζ = 0',
      regime: 'Marginalmente estable',
    };
  }

  const hasComplex = poles.some((p) => Math.abs(p.value.im) > ROOT_LOCUS_AXIS_TOL);
  if (hasComplex) {
    return {
      polesType: 'Complejos conjugados en SPI',
      zetaRange: '0 < ζ < 1',
      regime: 'Subamortiguado',
    };
  }

  const hasMultipleReal = poles.some((p) => p.multiplicity >= 2);
  if (hasMultipleReal) {
    return {
      polesType: 'Reales negativos iguales (polo múltiple / ruptura)',
      zetaRange: 'ζ = 1',
      regime: 'Críticamente amortiguado',
    };
  }

  return {
    polesType: 'Reales negativos y distintos',
    zetaRange: 'ζ > 1',
    regime: 'Sobreamortiguado',
  };
}

/**
 * Construye la tabla de clasificación dinámica por tramos de K (RF-20, CT-10),
 * incluyendo siempre la nota teórica inicial para K = 0 (lazo abierto).
 */
export function buildKIntervalsTable(
  input: NormalizedRootLocusInput,
  breakawayPoints: ReadonlyArray<{ s: number; k: number; valid: boolean }>,
  jwPoints: readonly JwCrossingPoint[],
  decimals: 2 | 3 = 3
): RootLocusResult['kIntervalsTable'] {
  const rows: RootLocusResult['kIntervalsTable'] = [
    {
      rangeLabel: 'K = 0 (lazo abierto)',
      polesType: 'Polos de lazo abierto de G(s)H(s)',
      zetaRange: 'No aplica (lazo abierto)',
      regime:
        'Nota teórica (K = 0): los polos coinciden con los polos de lazo abierto, origen de las ramas sin realimentación activa',
    },
  ];

  const rawCrit = [
    ...breakawayPoints.filter((bp) => bp.valid && bp.k > CRITICAL_MERGE_TOL).map((bp) => bp.k),
    ...jwPoints.filter((pt) => pt.kCrit > CRITICAL_MERGE_TOL).map((pt) => pt.kCrit),
  ];
  rawCrit.sort((a, b) => a - b);

  const criticalKs: number[] = [];
  for (const k of rawCrit) {
    if (
      criticalKs.length === 0 ||
      Math.abs(k - criticalKs[criticalKs.length - 1]!) > CRITICAL_MERGE_TOL
    ) {
      criticalKs.push(k);
    }
  }

  if (criticalKs.length === 0) {
    rows.push({
      rangeLabel: 'K > 0',
      ...classifyClosedLoopRegime(input.characteristicPoly, 1),
    });
    return rows;
  }

  let prevK = 0;
  for (const critK of criticalKs) {
    const midK = 0.5 * (prevK + critK);
    const prevStr = formatNumberPlainEs(prevK, decimals);
    const critStr = formatNumberPlainEs(critK, decimals);

    rows.push({
      rangeLabel: `${prevStr} < K < ${critStr}`,
      ...classifyClosedLoopRegime(input.characteristicPoly, midK),
    });
    rows.push({
      rangeLabel: `K = ${critStr}`,
      ...classifyClosedLoopRegime(input.characteristicPoly, critK),
    });

    prevK = critK;
  }

  const lastCrit = criticalKs[criticalKs.length - 1]!;
  const afterK = lastCrit + Math.max(1, lastCrit * 0.5);
  rows.push({
    rangeLabel: `K > ${formatNumberPlainEs(lastCrit, decimals)}`,
    ...classifyClosedLoopRegime(input.characteristicPoly, afterK),
  });

  return rows;
}
