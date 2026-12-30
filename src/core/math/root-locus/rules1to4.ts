import {
  DEFAULT_TOLERANCE,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type {
  ParametricPolynomial,
  PoleOrZero,
  RationalFunction,
  RealPolynomial,
} from '../types';
import {
  cleanFloat,
  derivativePolynomial,
  evaluatePolynomial,
  multiplyPolynomials,
  subtractPolynomials,
} from '../polynomial/operations';
import {
  addParametricPolynomials,
  normalizeOpenLoopRational,
  rationalToParametric,
} from '../polynomial/parametric';
import { findPolynomialRoots } from '../polynomial/roots';

export const ROOT_LOCUS_AXIS_TOL = 1e-6;
const HIGH_DEGREE_MAX_MULT = 16;
const REAL_ROOT_MERGE_TOL = 1e-5;
const BREAKAWAY_K_TOL = 1e-9;

export interface NormalizedRootLocusInput {
  openLoopGH: RationalFunction;
  n: number;
  m: number;
  openLoopPoles: PoleOrZero[];
  openLoopZeros: PoleOrZero[];
  characteristicPoly: ParametricPolynomial;
  /** Factor de ganancia en forma mónica: kMultiplier / den[0] > 0 */
  monicGainFactor: number;
}

export interface BreakawayAnalysis {
  derivativeNumPoly: RealPolynomial;
  breakawayPoints: Array<{ s: number; k: number; valid: boolean }>;
}

/**
 * Valida y normaliza la función de transferencia de lazo abierto G(s)H(s)
 * para el motor de Lugar Geométrico de las Raíces (RF-16..RF-20, SEC-04).
 */
export function validateOpenLoopForRootLocus(
  openLoopGH: RationalFunction
): NormalizedRootLocusInput {
  const norm = normalizeOpenLoopRational(openLoopGH);

  if (!norm.hasSymbolicK) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'El Lugar Geométrico de las Raíces requiere una ganancia simbólica K en G(s)H(s).'
    );
  }
  if (norm.kMultiplier <= 0) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'El Lugar Geométrico de las Raíces requiere un multiplicador positivo para la ganancia K (K > 0).'
    );
  }

  const n = norm.den.length - 1;
  const m = norm.num.length - 1;

  if (n < 1) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      'El Lugar Geométrico de las Raíces requiere un denominador de grado al menos 1.'
    );
  }
  if (n > MAX_POLYNOMIAL_DEGREE) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El denominador de G(s)H(s) excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
    );
  }
  if (m > n) {
    throw new MathParserError(
      'IMPROPER_RATIONAL',
      'El Lugar Geométrico de las Raíces requiere una función de lazo abierto propia (grado del numerador <= grado del denominador).'
    );
  }

  const openLoopPoles = findPolynomialRoots(norm.den, { kind: 'pole' });
  const openLoopZeros = findPolynomialRoots(norm.num, {
    kind: 'zero',
    allowConstant: true,
  });
  const ghParam = rationalToParametric(norm);
  const characteristicPoly = addParametricPolynomials(ghParam.den, ghParam.num);

  return {
    openLoopGH: norm,
    n,
    m,
    openLoopPoles,
    openLoopZeros,
    characteristicPoly,
    monicGainFactor: norm.kMultiplier / norm.den[0]!,
  };
}

/**
 * Regla 2 del LGR (RF-16): identifica los segmentos del eje real pertenecientes al LGR
 * contando las singularidades reales (polos y ceros con multiplicidad) estrictamente a la derecha.
 */
export function computeRealAxisSegments(
  openLoopPoles: readonly PoleOrZero[],
  openLoopZeros: readonly PoleOrZero[]
): Array<{ from: number; to: number; belongs: boolean }> {
  const realEntries: Array<{ x: number; mult: number }> = [];

  for (const item of [...openLoopPoles, ...openLoopZeros]) {
    if (Math.abs(item.value.im) > ROOT_LOCUS_AXIS_TOL) {
      continue;
    }
    const existing = realEntries.find(
      (entry) => Math.abs(entry.x - item.value.re) <= REAL_ROOT_MERGE_TOL
    );
    if (existing) {
      existing.mult += item.multiplicity;
    } else {
      realEntries.push({ x: cleanFloat(item.value.re, DEFAULT_TOLERANCE), mult: item.multiplicity });
    }
  }

  if (realEntries.length === 0) {
    return [{ from: -Infinity, to: Infinity, belongs: false }];
  }

  realEntries.sort((a, b) => a.x - b.x);

  const segments: Array<{ from: number; to: number; belongs: boolean }> = [];
  const boundaries: number[] = [-Infinity, ...realEntries.map((e) => e.x), Infinity];

  let rightCount = realEntries.reduce((acc, e) => acc + e.mult, 0);
  for (let i = 0; i < boundaries.length - 1; i += 1) {
    segments.push({
      from: boundaries[i]!,
      to: boundaries[i + 1]!,
      belongs: rightCount % 2 === 1,
    });
    if (i < realEntries.length) {
      rightCount -= realEntries[i]!.mult;
    }
  }

  return segments;
}

/**
 * Regla 3 del LGR (RF-16): calcula cantidad de asíntotas (n - m), centroide σ_a en coordenadas
 * reales del plano s y ángulos directores ±180°(2k+1)/(n - m) normalizados en (-180°, 180°].
 */
export function computeAsymptotes(
  openLoopPoles: readonly PoleOrZero[],
  openLoopZeros: readonly PoleOrZero[]
): { count: number; centroid: number; anglesDeg: number[] } {
  const n = openLoopPoles.reduce((acc, p) => acc + p.multiplicity, 0);
  const m = openLoopZeros.reduce((acc, z) => acc + z.multiplicity, 0);
  const count = n - m;

  if (count <= 0) {
    return { count: 0, centroid: 0, anglesDeg: [] };
  }

  const sumRePoles = openLoopPoles.reduce((acc, p) => acc + p.value.re * p.multiplicity, 0);
  const sumReZeros = openLoopZeros.reduce((acc, z) => acc + z.value.re * z.multiplicity, 0);
  const centroid = cleanFloat((sumRePoles - sumReZeros) / count, DEFAULT_TOLERANCE);

  const anglesDeg: number[] = [];
  for (let k = 0; k < count; k += 1) {
    const raw = (180 * (2 * k + 1)) / count;
    const normalized = raw > 180 + 1e-9 ? raw - 360 : raw;
    anglesDeg.push(cleanFloat(normalized, 1e-9));
  }

  return { count, centroid, anglesDeg };
}

function bisectRealRoot(poly: RealPolynomial, left: number, right: number): number {
  let lo = left;
  let hi = right;
  let fLo = evaluatePolynomial(poly, lo);

  for (let iter = 0; iter < 54; iter += 1) {
    const mid = 0.5 * (lo + hi);
    const fMid = evaluatePolynomial(poly, mid);
    if ((fLo <= 0 && fMid <= 0) || (fLo > 0 && fMid > 0)) {
      lo = mid;
      fLo = fMid;
    } else {
      hi = mid;
    }
  }
  return cleanFloat(0.5 * (lo + hi), DEFAULT_TOLERANCE);
}

/**
 * Localiza raíces reales de D'(s)N(s) - D(s)N'(s) cuando su grado excede MAX_POLYNOMIAL_DEGREE
 * (ej. sistema de orden 6 con 4 ceros -> grado 9), dentro de la cota real de Cauchy.
 */
function findRealRootsHighDegree(poly: RealPolynomial): number[] {
  const lead = Math.abs(poly[0]!);
  let maxOther = 0;
  for (let i = 1; i < poly.length; i += 1) {
    maxOther = Math.max(maxOther, Math.abs(poly[i]!));
  }
  const cauchyRadius = Math.min(100, 1 + maxOther / lead);
  const steps = 400;
  const h = (2 * cauchyRadius) / steps;
  const roots: number[] = [];

  let prevX = -cauchyRadius;
  let prevF = evaluatePolynomial(poly, prevX);

  for (let i = 1; i <= steps; i += 1) {
    const currX = -cauchyRadius + i * h;
    const currF = evaluatePolynomial(poly, currX);

    if (prevF * currF < 0) {
      roots.push(bisectRealRoot(poly, prevX, currX));
    }

    prevX = currX;
    prevF = currF;
  }

  return roots;
}

/**
 * Regla 4 del LGR (RF-16, CT-08, CT-10): despeja K(s) = -D(s)/(kMultiplier·N(s)),
 * resuelve dK/ds = 0 <=> D'(s)N(s) - D(s)N'(s) = 0 y valida K(s) > 0 sobre las raíces reales.
 */
export function computeBreakawayPoints(input: NormalizedRootLocusInput): BreakawayAnalysis {
  const { num, den, kMultiplier } = input.openLoopGH;
  const dPrime = derivativePolynomial(den);
  const nPrime = derivativePolynomial(num);

  const term1 = multiplyPolynomials(dPrime, num, HIGH_DEGREE_MAX_MULT);
  const term2 = multiplyPolynomials(den, nPrime, HIGH_DEGREE_MAX_MULT);
  const derivativeNumPoly = subtractPolynomials(term1, term2);

  const derivDegree = derivativeNumPoly.length - 1;
  if (derivDegree < 1) {
    return { derivativeNumPoly, breakawayPoints: [] };
  }

  const realCandidates =
    derivDegree <= MAX_POLYNOMIAL_DEGREE
      ? findPolynomialRoots(derivativeNumPoly)
          .filter((r) => Math.abs(r.value.im) <= ROOT_LOCUS_AXIS_TOL)
          .map((r) => r.value.re)
      : findRealRootsHighDegree(derivativeNumPoly);

  realCandidates.sort((a, b) => a - b);

  const breakawayPoints: Array<{ s: number; k: number; valid: boolean }> = [];
  for (const s of realCandidates) {
    const nVal = evaluatePolynomial(num, s);
    if (Math.abs(nVal) <= 1e-10) {
      continue;
    }
    const dVal = evaluatePolynomial(den, s);
    const k = cleanFloat(-dVal / (kMultiplier * nVal), DEFAULT_TOLERANCE);
    const cleanS = cleanFloat(s, DEFAULT_TOLERANCE);

    breakawayPoints.push({
      s: cleanS,
      k,
      valid: k > BREAKAWAY_K_TOL,
    });
  }

  return { derivativeNumPoly, breakawayPoints };
}
