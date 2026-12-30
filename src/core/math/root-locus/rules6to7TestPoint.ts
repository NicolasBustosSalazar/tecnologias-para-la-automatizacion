import { DEFAULT_TOLERANCE } from '../types';
import type { Complex, RationalFunction, TestPointEvaluation } from '../types';
import { cleanFloat } from '../polynomial/operations';
import { complex, complexAbs } from '../polynomial/roots';
import { computeVectorGeometry, evaluateOpenLoopComplex } from '../polynomial/transform';
import {
  ROOT_LOCUS_AXIS_TOL,
  computeRealAxisSegments,
  validateOpenLoopForRootLocus,
  type NormalizedRootLocusInput,
} from './rules1to4';

const DEFAULT_ANGLE_TOLERANCE_DEG = 0.1;
const SINGULARITY_HIT_TOL = 1e-9;

export interface EvaluateTestPointOptions {
  angleToleranceDeg?: number;
}

/**
 * Reglas 6 y 7 del LGR (RF-18, RF-19, CT-08, CU-09 FE-01):
 * - Evalúa la condición de ángulo ∑φ_z - ∑φ_p ≡ ±180°(2k+1) sobre el punto de prueba s_1.
 * - Si s_1 no pertenece al LGR, bloquea el cálculo de K (kByMagnitude y kByDistances quedan undefined).
 * - Si pertenece al LGR, calcula K por condición de módulo |G(s_1)H(s_1)| = 1 (Regla 6)
 *   y lo corrobora por producto de distancias K = (∏d_polos / ∏d_ceros) / (kMultiplier / d_n) (Regla 7).
 */
export function evaluateRootLocusTestPoint(
  openLoopGH: RationalFunction,
  s1: Complex,
  mode: 'free-test' | 'suggested' = 'free-test',
  options: EvaluateTestPointOptions = {}
): TestPointEvaluation {
  const normalized = validateOpenLoopForRootLocus(openLoopGH);
  const point = complex(s1.re, s1.im);
  const angleToleranceDeg = options.angleToleranceDeg ?? DEFAULT_ANGLE_TOLERANCE_DEG;

  const vectors: TestPointEvaluation['vectors'] = [];
  let zeroAnglesSum = 0;
  let poleAnglesSum = 0;
  let zeroDistProd = 1;
  let poleDistProd = 1;
  let hitsSingularity = false;

  for (const zero of normalized.openLoopZeros) {
    const vec = computeVectorGeometry(zero.value, point);
    vectors.push({
      from: vec.from,
      to: vec.to,
      length: vec.length,
      angleDeg: vec.angleDeg,
      isZero: true,
      multiplicity: zero.multiplicity,
    });
    if (vec.length <= SINGULARITY_HIT_TOL) {
      hitsSingularity = true;
    } else {
      zeroAnglesSum += vec.angleDeg * zero.multiplicity;
      zeroDistProd *= Math.pow(vec.length, zero.multiplicity);
    }
  }

  for (const pole of normalized.openLoopPoles) {
    const vec = computeVectorGeometry(pole.value, point);
    vectors.push({
      from: vec.from,
      to: vec.to,
      length: vec.length,
      angleDeg: vec.angleDeg,
      isZero: false,
      multiplicity: pole.multiplicity,
    });
    if (vec.length <= SINGULARITY_HIT_TOL) {
      hitsSingularity = true;
    } else {
      poleAnglesSum += vec.angleDeg * pole.multiplicity;
      poleDistProd *= Math.pow(vec.length, pole.multiplicity);
    }
  }

  if (hitsSingularity) {
    return {
      s1: point,
      mode,
      angleSumDeg: 0,
      belongsToLocus: false,
      monicGainFactor: normalized.monicGainFactor,
      vectors,
    };
  }

  const angleSumDeg = cleanFloat(zeroAnglesSum - poleAnglesSum, 1e-9);
  const mod360 = ((angleSumDeg % 360) + 360) % 360;
  const belongsToLocus = Math.abs(mod360 - 180) <= angleToleranceDeg;

  if (!belongsToLocus) {
    return {
      s1: point,
      mode,
      angleSumDeg,
      belongsToLocus: false,
      monicGainFactor: normalized.monicGainFactor,
      vectors,
    };
  }

  // Regla 6: condición de módulo |G(s_1)H(s_1)| = 1
  const ghAtK1 = evaluateOpenLoopComplex(normalized.openLoopGH, point, 1);
  const kByMagnitude = cleanFloat(1 / complexAbs(ghAtK1), DEFAULT_TOLERANCE);

  // Regla 7: verificación geométrica por producto de distancias escalada por monicGainFactor
  const kByDistances = cleanFloat(
    poleDistProd / (zeroDistProd * normalized.monicGainFactor),
    DEFAULT_TOLERANCE
  );

  return {
    s1: point,
    mode,
    angleSumDeg,
    belongsToLocus: true,
    kByMagnitude,
    kByDistances,
    monicGainFactor: normalized.monicGainFactor,
    vectors,
  };
}

/**
 * Modalidad "Sugerir punto válido sobre el L.R." (RF-18, TC-MA08-01, TC-MA08-02):
 * - En 2.º orden sin ceros (n = 2, m = 0): propone un punto limpio sobre la vertical σ_a (ej. -2 + j en CT-08).
 * - En orden n >= 3 (o 2.º orden con ceros): ubica un punto complejo exacto sobre una rama del LGR.
 * - En sistemas puramente reales sin ramas complejas (ej. 1.er orden): propone un punto real válido en el LGR.
 */
export function suggestValidTestPoint(
  input: NormalizedRootLocusInput,
  branches: ReadonlyArray<ReadonlyArray<{ k: number; s: Complex }>>
): Complex {
  if (input.n === 2 && input.m === 0) {
    const sumRe = input.openLoopPoles.reduce((acc, p) => acc + p.value.re * p.multiplicity, 0);
    const sigmaA = cleanFloat(sumRe / 2, DEFAULT_TOLERANCE);
    const maxOpenImag = input.openLoopPoles.reduce(
      (acc, p) => Math.max(acc, Math.abs(p.value.im)),
      0
    );
    const suggestedIm = maxOpenImag <= ROOT_LOCUS_AXIS_TOL ? 1 : Math.floor(maxOpenImag) + 1;
    return complex(sigmaA, suggestedIm);
  }

  const complexPoints: Array<{ k: number; s: Complex }> = [];
  const realBranchPoints: Array<{ k: number; s: Complex }> = [];

  for (const branch of branches) {
    for (const sample of branch) {
      if (sample.k <= 1e-6) {
        continue;
      }
      if (sample.s.im > 0.05) {
        complexPoints.push(sample);
      } else if (Math.abs(sample.s.im) <= ROOT_LOCUS_AXIS_TOL) {
        realBranchPoints.push(sample);
      }
    }
  }

  if (complexPoints.length > 0) {
    const stablePool = complexPoints.filter((pt) => pt.s.re <= ROOT_LOCUS_AXIS_TOL);
    const pool = stablePool.length > 0 ? stablePool : complexPoints;
    const chosen = pool[Math.floor(pool.length * 0.45)]!;
    return complex(chosen.s.re, chosen.s.im);
  }

  if (realBranchPoints.length > 0) {
    const chosen = realBranchPoints[Math.floor(realBranchPoints.length * 0.4)]!;
    return complex(chosen.s.re, 0);
  }

  const segments = computeRealAxisSegments(input.openLoopPoles, input.openLoopZeros);
  const firstValid = segments.find((seg) => seg.belongs)!;
  const x = Number.isFinite(firstValid.from)
    ? 0.5 * (firstValid.from + firstValid.to)
    : firstValid.to - 1;
  return complex(x, 0);
}
