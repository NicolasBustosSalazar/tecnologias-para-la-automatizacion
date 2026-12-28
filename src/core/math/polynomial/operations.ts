import {
  DEFAULT_TOLERANCE,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type { Complex, RealPolynomial } from '../types';

const MAX_GCD_INTEGER = 1e12;

function gcdTwoInts(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y !== 0) {
    const temp = x % y;
    x = y;
    y = temp;
  }
  return x;
}

/**
 * Calcula el máximo común divisor entero positivo de un conjunto de coeficientes
 * únicamente cuando todos los valores no nulos son enteros exactos (dentro de tolerancia).
 * Si algún coeficiente es decimal o supera 1e12, retorna 1 para evitar distorsión numérica.
 */
export function computeIntegerScalarGcd(values: readonly number[]): number {
  let currentGcd = 0;
  for (const raw of values) {
    if (Math.abs(raw) <= DEFAULT_TOLERANCE) {
      continue;
    }
    const rounded = Math.round(raw);
    if (Math.abs(raw) > MAX_GCD_INTEGER || Math.abs(raw - rounded) > DEFAULT_TOLERANCE) {
      return 1;
    }
    const absInt = Math.abs(rounded);
    currentGcd = currentGcd === 0 ? absInt : gcdTwoInts(currentGcd, absInt);
    if (currentGcd === 1) {
      return 1;
    }
  }
  return currentGcd === 0 ? 1 : currentGcd;
}

export function cleanFloat(value: number, tolerance = DEFAULT_TOLERANCE): number {
  if (!Number.isFinite(value)) {
    throw new MathParserError(
      'NON_FINITE_NUMBER',
      'Se detectó un coeficiente numérico no finito (NaN o Infinity).'
    );
  }
  return Math.abs(value) <= tolerance ? 0 : value;
}

/**
 * Normaliza un polinomio real en potencias descendentes [a_n, ..., a_0],
 * eliminando ceros iniciales y limpiando valores residuales por debajo de la tolerancia (RNF-02).
 */
export function normalizePolynomial(
  poly: RealPolynomial,
  tolerance = DEFAULT_TOLERANCE
): RealPolynomial {
  const cleaned = poly.map((c) => cleanFloat(c, tolerance));
  const firstNonZero = cleaned.findIndex((c) => c !== 0);
  if (firstNonZero === -1) {
    return [0];
  }
  return cleaned.slice(firstNonZero);
}

export function isZeroPolynomial(
  poly: RealPolynomial,
  tolerance = DEFAULT_TOLERANCE
): boolean {
  const norm = normalizePolynomial(poly, tolerance);
  return norm.length === 1 && norm[0] === 0;
}

export function polynomialDegree(
  poly: RealPolynomial,
  tolerance = DEFAULT_TOLERANCE
): number {
  return normalizePolynomial(poly, tolerance).length - 1;
}

export function scalePolynomial(poly: RealPolynomial, scalar: number): RealPolynomial {
  const cleanScalar = cleanFloat(scalar);
  if (cleanScalar === 0) {
    return [0];
  }
  return normalizePolynomial(poly.map((c) => cleanFloat(c) * cleanScalar));
}

export function negatePolynomial(poly: RealPolynomial): RealPolynomial {
  return scalePolynomial(poly, -1);
}

export function addPolynomials(a: RealPolynomial, b: RealPolynomial): RealPolynomial {
  const normA = normalizePolynomial(a);
  const normB = normalizePolynomial(b);
  const len = Math.max(normA.length, normB.length);
  const offsetA = len - normA.length;
  const offsetB = len - normB.length;
  const result = new Array<number>(len);

  for (let i = 0; i < len; i += 1) {
    const valA = i >= offsetA ? normA[i - offsetA]! : 0;
    const valB = i >= offsetB ? normB[i - offsetB]! : 0;
    result[i] = valA + valB;
  }
  return normalizePolynomial(result);
}

export function subtractPolynomials(a: RealPolynomial, b: RealPolynomial): RealPolynomial {
  return addPolynomials(a, negatePolynomial(b));
}

export function multiplyPolynomials(
  a: RealPolynomial,
  b: RealPolynomial,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): RealPolynomial {
  const normA = normalizePolynomial(a);
  const normB = normalizePolynomial(b);
  if (isZeroPolynomial(normA) || isZeroPolynomial(normB)) {
    return [0];
  }

  const degA = normA.length - 1;
  const degB = normB.length - 1;
  if (degA + degB > maxDegree) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El producto excede el grado máximo permitido (${maxDegree}).`
    );
  }

  const result = new Array<number>(degA + degB + 1).fill(0);
  for (let i = 0; i < normA.length; i += 1) {
    for (let j = 0; j < normB.length; j += 1) {
      result[i + j] = result[i + j]! + normA[i]! * normB[j]!;
    }
  }
  return normalizePolynomial(result);
}

export function powerPolynomial(
  base: RealPolynomial,
  exponent: number,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): RealPolynomial {
  if (!Number.isInteger(exponent) || exponent < 0) {
    throw new MathParserError(
      'INVALID_EXPONENT',
      'El exponente polinómico debe ser un número entero no negativo.'
    );
  }
  if (exponent === 0) {
    return [1];
  }
  const normBase = normalizePolynomial(base);
  if (isZeroPolynomial(normBase)) {
    return [0];
  }
  const degBase = normBase.length - 1;
  if (degBase > 0 && degBase * exponent > maxDegree) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `La potencia excede el grado máximo permitido (${maxDegree}).`
    );
  }

  let acc: RealPolynomial = [1];
  let factor: RealPolynomial = normBase;
  let remaining = exponent;
  while (remaining > 0) {
    if (remaining % 2 === 1) {
      acc = multiplyPolynomials(acc, factor, maxDegree);
    }
    remaining = Math.floor(remaining / 2);
    if (remaining > 0) {
      factor = multiplyPolynomials(factor, factor, maxDegree);
    }
  }
  return acc;
}

export function dividePolynomials(
  dividend: RealPolynomial,
  divisor: RealPolynomial
): { quotient: RealPolynomial; remainder: RealPolynomial } {
  const normDivisor = normalizePolynomial(divisor);
  if (isZeroPolynomial(normDivisor)) {
    throw new MathParserError('DIVISION_BY_ZERO', 'División por cero entre polinomios.');
  }
  const normDividend = normalizePolynomial(dividend);
  if (isZeroPolynomial(normDividend) || normDividend.length < normDivisor.length) {
    return { quotient: [0], remainder: normDividend };
  }

  const rem = [...normDividend];
  const divisorLen = normDivisor.length;
  const leadDivisor = normDivisor[0]!;
  const quotientLen = normDividend.length - divisorLen + 1;
  const quotient = new Array<number>(quotientLen).fill(0);

  for (let i = 0; i < quotientLen; i += 1) {
    const qCoeff = rem[i]! / leadDivisor;
    quotient[i] = qCoeff;
    for (let j = 0; j < divisorLen; j += 1) {
      rem[i + j] = rem[i + j]! - qCoeff * normDivisor[j]!;
    }
  }

  return {
    quotient: normalizePolynomial(quotient),
    remainder: normalizePolynomial(rem),
  };
}

export function derivativePolynomial(poly: RealPolynomial): RealPolynomial {
  const norm = normalizePolynomial(poly);
  const degree = norm.length - 1;
  if (degree === 0) {
    return [0];
  }
  const result = new Array<number>(degree);
  for (let i = 0; i < degree; i += 1) {
    result[i] = norm[i]! * (degree - i);
  }
  return normalizePolynomial(result);
}

/** Evaluación por esquema de Horner en punto real (float64, RNF-02) */
export function evaluatePolynomial(poly: RealPolynomial, s: number): number {
  const x = cleanFloat(s, 0);
  const norm = normalizePolynomial(poly);
  let acc = 0;
  for (const coeff of norm) {
    acc = acc * x + coeff;
  }
  return acc;
}

/** Evaluación por esquema de Horner en punto complejo s = re + j*im (float64, RNF-02) */
export function evaluatePolynomialComplex(poly: RealPolynomial, z: Complex): Complex {
  const re = cleanFloat(z.re, 0);
  const im = cleanFloat(z.im, 0);
  const norm = normalizePolynomial(poly);
  let accRe = 0;
  let accIm = 0;
  for (const coeff of norm) {
    const nextRe = accRe * re - accIm * im + coeff;
    const nextIm = accRe * im + accIm * re;
    accRe = nextRe;
    accIm = nextIm;
  }
  return { re: accRe, im: accIm };
}
