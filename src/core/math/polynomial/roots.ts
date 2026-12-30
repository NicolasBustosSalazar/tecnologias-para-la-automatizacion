import {
  DEFAULT_TOLERANCE,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type {
  CompletedSquareFactor,
  Complex,
  PoleOrZero,
  PolynomialFactorization,
  RealLinearFactor,
  RealPolynomial,
} from '../types';
import {
  cleanFloat,
  derivativePolynomial,
  dividePolynomials,
  evaluatePolynomialComplex,
  isZeroPolynomial,
  normalizePolynomial,
  scalePolynomial,
} from './operations';
import { formatLatexNumber } from './latex';

const GCD_TOLERANCE = 1e-11;
const IMAGINARY_CLEAN_TOLERANCE = 1e-7;
const ROOT_MERGE_TOLERANCE = 1e-5;
const ABERTH_MAX_ITERATIONS = 120;
const ABERTH_CONVERGENCE_TOL = 1e-13;

export interface FindRootsOptions {
  kind?: PoleOrZero['kind'];
  allowConstant?: boolean;
  maxDegree?: number;
}

export interface FactorizeOptions extends FindRootsOptions {
  decimals?: 2 | 3;
}

export interface SquareFreeFactor {
  factor: RealPolynomial;
  multiplicity: number;
}

export function complex(re: number, im = 0): Complex {
  return {
    re: cleanFloat(re, 0),
    im: cleanFloat(im, 0),
  };
}

export function complexAdd(a: Complex, b: Complex): Complex {
  return complex(a.re + b.re, a.im + b.im);
}

export function complexSub(a: Complex, b: Complex): Complex {
  return complex(a.re - b.re, a.im - b.im);
}

export function complexMul(a: Complex, b: Complex): Complex {
  return complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
}

export function complexDiv(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im;
  if (denom <= DEFAULT_TOLERANCE * DEFAULT_TOLERANCE) {
    throw new MathParserError(
      'DIVISION_BY_ZERO',
      'División por cero en aritmética compleja.'
    );
  }
  return complex((a.re * b.re + a.im * b.im) / denom, (a.im * b.re - a.re * b.im) / denom);
}

export function complexAbs(z: Complex): number {
  return Math.hypot(z.re, z.im);
}

/**
 * Ángulo de fase en sentido antihorario desde el semieje real positivo en [0°, 360°)
 * conforme a RF-10 y RF-18 (docs/SRS.md).
 */
export function complexArgDeg(z: Complex): number {
  const rawDeg = (Math.atan2(z.im, z.re) * 180) / Math.PI;
  const normalized = rawDeg < 0 ? rawDeg + 360 : rawDeg;
  return normalized >= 360 - 1e-11 || Math.abs(normalized) <= 1e-11 ? 0 : normalized;
}

function makeMonic(poly: RealPolynomial, tolerance = DEFAULT_TOLERANCE): RealPolynomial {
  const norm = normalizePolynomial(poly, tolerance);
  if (isZeroPolynomial(norm, tolerance)) {
    return [0];
  }
  const lead = norm[0]!;
  return scalePolynomial(norm, 1 / lead);
}

function normalizeRelative(poly: RealPolynomial, relTol: number): RealPolynomial {
  const maxCoeff = poly.reduce((acc, c) => Math.max(acc, Math.abs(c)), 0);
  const threshold = Math.max(DEFAULT_TOLERANCE, maxCoeff * relTol);
  return normalizePolynomial(poly, threshold);
}

/**
 * Calcula el máximo común divisor mónico entre dos polinomios reales en float64
 * con tolerancia relativa calibrada para detección de raíces múltiples (ADR-001).
 */
export function polynomialGcd(
  a: RealPolynomial,
  b: RealPolynomial,
  tolerance = GCD_TOLERANCE
): RealPolynomial {
  let u = makeMonic(a, tolerance);
  let v = makeMonic(b, tolerance);

  if (isZeroPolynomial(u, tolerance)) {
    return v;
  }
  if (isZeroPolynomial(v, tolerance)) {
    return u;
  }

  while (!isZeroPolynomial(v, tolerance)) {
    if (v.length === 1) {
      return [1];
    }
    const { remainder } = dividePolynomials(u, v);
    const cleanedRem = normalizeRelative(remainder, tolerance);
    u = v;
    v = makeMonic(cleanedRem, tolerance);
  }
  return u;
}

function validatePolynomialInput(
  poly: RealPolynomial,
  options: { allowConstant: boolean; maxDegree: number }
): RealPolynomial {
  const norm = normalizePolynomial(poly);
  const degree = norm.length - 1;
  if (degree > options.maxDegree) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El polinomio excede el grado máximo permitido (${options.maxDegree}).`
    );
  }
  if (degree < 1 && !options.allowConstant) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      'Se requiere un polinomio de grado al menos 1 para calcular raíces.'
    );
  }
  return norm;
}

/**
 * Descomposición libre de cuadrados (Yun / gcd(p, p')) para aislar con exactitud
 * factores de multiplicidad m >= 2 antes de ejecutar Aberth-Ehrlich (ADR-001, CT-07 8c, CT-11).
 */
export function squareFreeDecomposition(poly: RealPolynomial): SquareFreeFactor[] {
  const norm = validatePolynomialInput(poly, {
    allowConstant: false,
    maxDegree: MAX_POLYNOMIAL_DEGREE,
  });
  const monic = makeMonic(norm);
  let g = polynomialGcd(monic, derivativePolynomial(monic));

  if (g.length === 1) {
    return [{ factor: monic, multiplicity: 1 }];
  }

  let w = makeMonic(dividePolynomials(monic, g).quotient);
  let multiplicity = 1;
  const factors: SquareFreeFactor[] = [];

  while (w.length > 1) {
    const y = polynomialGcd(w, g);
    const z = makeMonic(dividePolynomials(w, y).quotient);
    if (z.length > 1) {
      factors.push({ factor: z, multiplicity });
    }
    w = y;
    g = makeMonic(dividePolynomials(g, y).quotient);
    multiplicity += 1;
  }

  return factors;
}

function solveAberthEhrlich(monicPoly: RealPolynomial): Complex[] {
  const degree = monicPoly.length - 1;
  const deriv = derivativePolynomial(monicPoly);
  const center = -monicPoly[1]! / degree;
  const radius = Math.max(0.5, Math.pow(Math.abs(monicPoly[degree]!), 1 / degree));

  const roots: Complex[] = Array.from({ length: degree }, (_, k) => {
    const angle = (2 * Math.PI * k) / degree + 0.137;
    return complex(center + radius * Math.cos(angle), radius * Math.sin(angle));
  });

  for (let iter = 0; iter < ABERTH_MAX_ITERATIONS; iter += 1) {
    let maxStep = 0;
    for (let k = 0; k < degree; k += 1) {
      const zk = roots[k]!;
      const pz = evaluatePolynomialComplex(monicPoly, zk);
      if (complexAbs(pz) <= 1e-14) {
        continue;
      }
      const dpz = evaluatePolynomialComplex(deriv, zk);
      const newton = complexDiv(pz, dpz);

      let sumRe = 0;
      let sumIm = 0;
      for (let j = 0; j < degree; j += 1) {
        if (j === k) {
          continue;
        }
        const inv = complexDiv(complex(1, 0), complexSub(zk, roots[j]!));
        sumRe += inv.re;
        sumIm += inv.im;
      }

      const denom = complexSub(complex(1, 0), complexMul(newton, complex(sumRe, sumIm)));
      const step = complexDiv(newton, denom);
      roots[k] = complexSub(zk, step);
      maxStep = Math.max(maxStep, complexAbs(step));
    }

    if (maxStep <= ABERTH_CONVERGENCE_TOL) {
      break;
    }
  }

  return roots.map((r) => ({
    re: Math.abs(r.re) <= IMAGINARY_CLEAN_TOLERANCE ? 0 : r.re,
    im: Math.abs(r.im) <= IMAGINARY_CLEAN_TOLERANCE ? 0 : r.im,
  }));
}

function solveSquareFreeRoots(monicPoly: RealPolynomial): Complex[] {
  const roots: Complex[] = [];
  let poly = monicPoly;

  // Deflación exacta de raíz simple en el origen s = 0
  if (Math.abs(poly[poly.length - 1]!) <= DEFAULT_TOLERANCE) {
    roots.push(complex(0, 0));
    poly = poly.slice(0, -1);
  }

  const degree = poly.length - 1;
  if (degree === 0) {
    return roots;
  }

  if (degree === 1) {
    roots.push(complex(cleanFloat(-poly[1]!, DEFAULT_TOLERANCE), 0));
    return roots;
  }

  if (degree === 2) {
    const b = poly[1]!;
    const c = poly[2]!;
    const disc = b * b - 4 * c;
    if (disc >= 0) {
      const sqrtD = Math.sqrt(disc);
      const q = -0.5 * (b + (b > 0 ? sqrtD : -sqrtD));
      roots.push(complex(cleanFloat(q, DEFAULT_TOLERANCE), 0));
      roots.push(complex(cleanFloat(c / q, DEFAULT_TOLERANCE), 0));
    } else {
      const re = cleanFloat(-b / 2, DEFAULT_TOLERANCE);
      const im = Math.sqrt(-disc) / 2;
      roots.push(complex(re, im));
      roots.push(complex(re, -im));
    }
    return roots;
  }

  roots.push(...solveAberthEhrlich(poly));
  return roots;
}

function sortRootsDeterministic(roots: PoleOrZero[]): PoleOrZero[] {
  return [...roots].sort((a, b) => {
    const diffRe = b.value.re - a.value.re;
    if (Math.abs(diffRe) > ROOT_MERGE_TOLERANCE) {
      return diffRe;
    }
    return b.value.im - a.value.im;
  });
}

/**
 * Calcula las raíces exactas (con multiplicidad) de un polinomio real de grado 1 <= n <= 8
 * mediante descomposición libre de cuadrados (gcd) + fórmulas cerradas / Aberth-Ehrlich (ADR-001, RNF-02).
 */
export function findPolynomialRoots(
  poly: RealPolynomial,
  options: FindRootsOptions = {}
): PoleOrZero[] {
  const kind = options.kind ?? 'pole';
  const allowConstant = options.allowConstant ?? false;
  const maxDegree = options.maxDegree ?? MAX_POLYNOMIAL_DEGREE;

  const norm = validatePolynomialInput(poly, { allowConstant, maxDegree });
  if (norm.length === 1) {
    return [];
  }

  const sqFree = squareFreeDecomposition(norm);
  const aggregated: PoleOrZero[] = [];

  for (const { factor, multiplicity } of sqFree) {
    const simpleRoots = solveSquareFreeRoots(factor);
    for (const root of simpleRoots) {
      const existing = aggregated.find(
        (item) => complexAbs(complexSub(item.value, root)) <= ROOT_MERGE_TOLERANCE
      );
      if (existing) {
        existing.multiplicity += multiplicity;
      } else {
        aggregated.push({
          value: root,
          multiplicity,
          kind,
        });
      }
    }
  }

  return sortRootsDeterministic(aggregated);
}

function formatRealLinearFactor(root: number, multiplicity: number, decimals: 2 | 3): string {
  const cleanRoot = Math.abs(root) <= IMAGINARY_CLEAN_TOLERANCE ? 0 : root;
  const exp = multiplicity > 1 ? `^${multiplicity}` : '';
  if (cleanRoot === 0) {
    return `s${exp}`;
  }
  const absStr = formatLatexNumber(Math.abs(cleanRoot), decimals);
  const sign = cleanRoot < 0 ? '+' : '-';
  return `(s ${sign} ${absStr})${exp}`;
}

function formatCompletedSquareFactor(
  sigma: number,
  omega: number,
  multiplicity: number,
  decimals: 2 | 3
): CompletedSquareFactor {
  const cleanSigma = Math.abs(sigma) <= IMAGINARY_CLEAN_TOLERANCE ? 0 : sigma;
  const omegaStr = formatLatexNumber(omega, decimals);
  const exp = multiplicity > 1 ? `^${multiplicity}` : '';

  let sigmaPart: string;
  if (cleanSigma === 0) {
    sigmaPart = 's^2';
  } else {
    const absSigmaStr = formatLatexNumber(Math.abs(cleanSigma), decimals);
    const sign = cleanSigma > 0 ? '+' : '-';
    sigmaPart = `(s ${sign} ${absSigmaStr})^2`;
  }

  const reCoordStr = formatLatexNumber(-cleanSigma, decimals);
  return {
    sigma: cleanSigma,
    omega,
    multiplicity,
    completedSquareLatex: `[${sigmaPart} + ${omegaStr}^2]${exp}`,
    pairLatex: `(${reCoordStr}; \\pm j${omegaStr})`,
  };
}

/**
 * Factoriza un polinomio real en factores lineales reales (s + p)^r y factores cuadráticos
 * irreducibles mediante completado de cuadrados [(s + sigma)^2 + omega^2] (RF-09, SRS Sec. 2.1).
 */
export function factorizePolynomial(
  poly: RealPolynomial,
  options: FactorizeOptions = {}
): PolynomialFactorization {
  const decimals = options.decimals ?? 3;
  const allowConstant = options.allowConstant ?? false;
  const maxDegree = options.maxDegree ?? MAX_POLYNOMIAL_DEGREE;

  const norm = validatePolynomialInput(poly, { allowConstant, maxDegree });
  const leadingCoeff = norm[0]!;
  const roots = findPolynomialRoots(norm, options);

  if (roots.length === 0) {
    return {
      leadingCoeff,
      roots: [],
      realFactors: [],
      complexFactors: [],
      factoredLatex: formatLatexNumber(leadingCoeff, decimals),
    };
  }

  const realFactors: RealLinearFactor[] = [];
  const complexFactors: CompletedSquareFactor[] = [];

  for (const item of roots) {
    if (Math.abs(item.value.im) <= IMAGINARY_CLEAN_TOLERANCE) {
      realFactors.push({
        root: item.value.re,
        multiplicity: item.multiplicity,
        latex: formatRealLinearFactor(item.value.re, item.multiplicity, decimals),
      });
    } else if (item.value.im > 0) {
      complexFactors.push(
        formatCompletedSquareFactor(-item.value.re, item.value.im, item.multiplicity, decimals)
      );
    }
  }

  const parts: string[] = [];
  if (Math.abs(leadingCoeff - 1) > DEFAULT_TOLERANCE) {
    parts.push(
      Math.abs(leadingCoeff + 1) <= DEFAULT_TOLERANCE
        ? '-'
        : formatLatexNumber(leadingCoeff, decimals)
    );
  }
  for (const rf of realFactors) {
    parts.push(rf.latex);
  }
  for (const cf of complexFactors) {
    parts.push(cf.completedSquareLatex);
  }

  return {
    leadingCoeff,
    roots,
    realFactors,
    complexFactors,
    factoredLatex: parts.join(''),
  };
}
