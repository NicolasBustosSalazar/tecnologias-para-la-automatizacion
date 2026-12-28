import {
  DEFAULT_TOLERANCE,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type {
  EvaluateParametricRational,
  LinearInK,
  NumericRationalFunction,
  ParametricPolynomial,
  ParametricRationalFunction,
  RationalFunction,
  RealPolynomial,
} from '../types';
import {
  cleanFloat,
  computeIntegerScalarGcd,
  isZeroPolynomial,
  multiplyPolynomials,
  normalizePolynomial,
  scalePolynomial,
} from './operations';

export function linear(constant: number, kCoeff = 0): LinearInK {
  return {
    constant: cleanFloat(constant),
    kCoeff: cleanFloat(kCoeff),
  };
}

export function isZeroLinear(c: LinearInK, tolerance = DEFAULT_TOLERANCE): boolean {
  return Math.abs(c.constant) <= tolerance && Math.abs(c.kCoeff) <= tolerance;
}

export function addLinear(a: LinearInK, b: LinearInK): LinearInK {
  return linear(a.constant + b.constant, a.kCoeff + b.kCoeff);
}

export function subtractLinear(a: LinearInK, b: LinearInK): LinearInK {
  return linear(a.constant - b.constant, a.kCoeff - b.kCoeff);
}

export function scaleLinear(a: LinearInK, scalar: number): LinearInK {
  const s = cleanFloat(scalar);
  return linear(a.constant * s, a.kCoeff * s);
}

export function multiplyLinear(a: LinearInK, b: LinearInK): LinearInK {
  if (Math.abs(a.kCoeff * b.kCoeff) > DEFAULT_TOLERANCE) {
    throw new MathParserError(
      'NONLINEAR_IN_K',
      'No se admiten términos no lineales en K (como K^2).'
    );
  }
  return linear(
    a.constant * b.constant,
    a.constant * b.kCoeff + a.kCoeff * b.constant
  );
}

export function realToParametric(poly: RealPolynomial): ParametricPolynomial {
  return normalizePolynomial(poly).map((c) => linear(c, 0));
}

export function normalizeParametricPolynomial(
  poly: ParametricPolynomial,
  tolerance = DEFAULT_TOLERANCE
): ParametricPolynomial {
  const cleaned = poly.map((c) => ({
    constant: cleanFloat(c.constant, tolerance),
    kCoeff: cleanFloat(c.kCoeff, tolerance),
  }));
  const firstNonZero = cleaned.findIndex((c) => !isZeroLinear(c, tolerance));
  if (firstNonZero === -1) {
    return [{ constant: 0, kCoeff: 0 }];
  }
  return cleaned.slice(firstNonZero);
}

export function isZeroParametricPolynomial(
  poly: ParametricPolynomial,
  tolerance = DEFAULT_TOLERANCE
): boolean {
  const norm = normalizeParametricPolynomial(poly, tolerance);
  return norm.length === 1 && isZeroLinear(norm[0]!, tolerance);
}

export function parametricDegree(poly: ParametricPolynomial): number {
  return normalizeParametricPolynomial(poly).length - 1;
}

export function hasSymbolicKInPolynomial(poly: ParametricPolynomial): boolean {
  return poly.some((c) => Math.abs(c.kCoeff) > DEFAULT_TOLERANCE);
}

export function scaleParametricPolynomial(
  poly: ParametricPolynomial,
  scalar: number
): ParametricPolynomial {
  const s = cleanFloat(scalar);
  if (s === 0) {
    return [{ constant: 0, kCoeff: 0 }];
  }
  return normalizeParametricPolynomial(poly.map((c) => scaleLinear(c, s)));
}

export function negateParametricPolynomial(
  poly: ParametricPolynomial
): ParametricPolynomial {
  return scaleParametricPolynomial(poly, -1);
}

export function addParametricPolynomials(
  a: ParametricPolynomial,
  b: ParametricPolynomial
): ParametricPolynomial {
  const normA = normalizeParametricPolynomial(a);
  const normB = normalizeParametricPolynomial(b);
  const len = Math.max(normA.length, normB.length);
  const offsetA = len - normA.length;
  const offsetB = len - normB.length;
  const result = new Array<LinearInK>(len);

  for (let i = 0; i < len; i += 1) {
    const valA = i >= offsetA ? normA[i - offsetA]! : { constant: 0, kCoeff: 0 };
    const valB = i >= offsetB ? normB[i - offsetB]! : { constant: 0, kCoeff: 0 };
    result[i] = addLinear(valA, valB);
  }
  return normalizeParametricPolynomial(result);
}

export function subtractParametricPolynomials(
  a: ParametricPolynomial,
  b: ParametricPolynomial
): ParametricPolynomial {
  return addParametricPolynomials(a, negateParametricPolynomial(b));
}

export function multiplyParametricPolynomials(
  a: ParametricPolynomial,
  b: ParametricPolynomial,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): ParametricPolynomial {
  const normA = normalizeParametricPolynomial(a);
  const normB = normalizeParametricPolynomial(b);
  if (isZeroParametricPolynomial(normA) || isZeroParametricPolynomial(normB)) {
    return [{ constant: 0, kCoeff: 0 }];
  }

  const degA = normA.length - 1;
  const degB = normB.length - 1;
  if (degA + degB > maxDegree) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El producto excede el grado máximo permitido (${maxDegree}).`
    );
  }

  const result = Array.from({ length: degA + degB + 1 }, () => ({
    constant: 0,
    kCoeff: 0,
  }));
  for (let i = 0; i < normA.length; i += 1) {
    for (let j = 0; j < normB.length; j += 1) {
      const prod = multiplyLinear(normA[i]!, normB[j]!);
      result[i + j] = addLinear(result[i + j]!, prod);
    }
  }
  return normalizeParametricPolynomial(result);
}

export function powerParametricPolynomial(
  base: ParametricPolynomial,
  exponent: number,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): ParametricPolynomial {
  if (!Number.isInteger(exponent) || exponent < 0) {
    throw new MathParserError(
      'INVALID_EXPONENT',
      'El exponente polinómico debe ser un número entero no negativo.'
    );
  }
  if (exponent === 0) {
    return [linear(1, 0)];
  }
  const normBase = normalizeParametricPolynomial(base);
  if (isZeroParametricPolynomial(normBase)) {
    return [linear(0, 0)];
  }
  const degBase = normBase.length - 1;
  if (degBase > 0 && degBase * exponent > maxDegree) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `La potencia excede el grado máximo permitido (${maxDegree}).`
    );
  }

  let acc: ParametricPolynomial = [linear(1, 0)];
  let factor: ParametricPolynomial = normBase;
  let remaining = exponent;
  while (remaining > 0) {
    if (remaining % 2 === 1) {
      acc = multiplyParametricPolynomials(acc, factor, maxDegree);
    }
    remaining = Math.floor(remaining / 2);
    if (remaining > 0) {
      factor = multiplyParametricPolynomials(factor, factor, maxDegree);
    }
  }
  return acc;
}

export function evaluateParametricPolynomial(
  poly: ParametricPolynomial,
  gainK: number
): RealPolynomial {
  const k = cleanFloat(gainK, 0);
  const norm = normalizeParametricPolynomial(poly);
  return normalizePolynomial(norm.map((c) => c.constant + c.kCoeff * k));
}

export function simplifyParametricRational(
  num: ParametricPolynomial,
  den: ParametricPolynomial
): ParametricRationalFunction {
  let normNum = normalizeParametricPolynomial(num);
  let normDen = normalizeParametricPolynomial(den);

  if (isZeroParametricPolynomial(normDen)) {
    throw new MathParserError('ZERO_DENOMINATOR', 'Denominador nulo en la función racional.');
  }
  if (isZeroParametricPolynomial(normNum)) {
    return {
      num: [linear(0, 0)],
      den: [linear(1, 0)],
      hasSymbolicK: false,
    };
  }

  // Normaliza signo cuando el coeficiente principal del denominador es puramente real y negativo
  const leadDen = normDen[0]!;
  if (leadDen.kCoeff === 0 && leadDen.constant < 0) {
    normNum = negateParametricPolynomial(normNum);
    normDen = negateParametricPolynomial(normDen);
  }

  // Cancela factor escalar entero común exacto (ej. factor 3 en TP8-Ej2 / CT-10)
  const allValues: number[] = [];
  for (const c of normNum) {
    allValues.push(c.constant, c.kCoeff);
  }
  for (const c of normDen) {
    allValues.push(c.constant, c.kCoeff);
  }
  const gcd = computeIntegerScalarGcd(allValues);
  if (gcd > 1) {
    normNum = scaleParametricPolynomial(normNum, 1 / gcd);
    normDen = scaleParametricPolynomial(normDen, 1 / gcd);
  }

  return {
    num: normNum,
    den: normDen,
    hasSymbolicK: hasSymbolicKInPolynomial(normNum) || hasSymbolicKInPolynomial(normDen),
  };
}

export const evaluateParametricRational: EvaluateParametricRational = (
  fn: ParametricRationalFunction,
  gainK: number
): NumericRationalFunction => {
  let evalNum = evaluateParametricPolynomial(fn.num, gainK);
  let evalDen = evaluateParametricPolynomial(fn.den, gainK);

  if (isZeroPolynomial(evalDen)) {
    throw new MathParserError(
      'ZERO_DENOMINATOR',
      `Denominador nulo al evaluar la función racional en K = ${gainK}.`
    );
  }
  if (isZeroPolynomial(evalNum)) {
    return { num: [0], den: [1] };
  }
  if (evalDen[0]! < 0) {
    evalNum = scalePolynomial(evalNum, -1);
    evalDen = scalePolynomial(evalDen, -1);
  }
  const gcd = computeIntegerScalarGcd([...evalNum, ...evalDen]);
  if (gcd > 1) {
    evalNum = scalePolynomial(evalNum, 1 / gcd);
    evalDen = scalePolynomial(evalDen, 1 / gcd);
  }
  return { num: evalNum, den: evalDen };
};

export function addParametricRationals(
  a: ParametricRationalFunction,
  b: ParametricRationalFunction,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): ParametricRationalFunction {
  const num = addParametricPolynomials(
    multiplyParametricPolynomials(a.num, b.den, maxDegree),
    multiplyParametricPolynomials(b.num, a.den, maxDegree)
  );
  const den = multiplyParametricPolynomials(a.den, b.den, maxDegree);
  return simplifyParametricRational(num, den);
}

export function subtractParametricRationals(
  a: ParametricRationalFunction,
  b: ParametricRationalFunction,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): ParametricRationalFunction {
  return addParametricRationals(
    a,
    { num: negateParametricPolynomial(b.num), den: b.den, hasSymbolicK: b.hasSymbolicK },
    maxDegree
  );
}

export function multiplyParametricRationals(
  a: ParametricRationalFunction,
  b: ParametricRationalFunction,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): ParametricRationalFunction {
  const num = multiplyParametricPolynomials(a.num, b.num, maxDegree);
  const den = multiplyParametricPolynomials(a.den, b.den, maxDegree);
  return simplifyParametricRational(num, den);
}

export function divideParametricRationals(
  a: ParametricRationalFunction,
  b: ParametricRationalFunction,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): ParametricRationalFunction {
  if (isZeroParametricPolynomial(b.num)) {
    throw new MathParserError(
      'DIVISION_BY_ZERO',
      'División por cero detectada en la expresión racional.'
    );
  }
  const num = multiplyParametricPolynomials(a.num, b.den, maxDegree);
  const den = multiplyParametricPolynomials(a.den, b.num, maxDegree);
  return simplifyParametricRational(num, den);
}

export function powerParametricRational(
  base: ParametricRationalFunction,
  exponent: number,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): ParametricRationalFunction {
  const num = powerParametricPolynomial(base.num, exponent, maxDegree);
  const den = powerParametricPolynomial(base.den, exponent, maxDegree);
  return simplifyParametricRational(num, den);
}

export function normalizeOpenLoopRational(fn: RationalFunction): RationalFunction {
  let normDen = normalizePolynomial(fn.den);
  if (isZeroPolynomial(normDen)) {
    throw new MathParserError(
      'ZERO_DENOMINATOR',
      'Denominador nulo en función de transferencia de lazo abierto.'
    );
  }
  const kMult = cleanFloat(fn.kMultiplier);
  let effectiveNum = normalizePolynomial(
    fn.hasSymbolicK ? scalePolynomial(fn.num, kMult) : fn.num
  );

  if (isZeroPolynomial(effectiveNum)) {
    return {
      num: [0],
      den: [1],
      hasSymbolicK: false,
      kMultiplier: 1,
    };
  }

  if (normDen[0]! < 0) {
    effectiveNum = scalePolynomial(effectiveNum, -1);
    normDen = scalePolynomial(normDen, -1);
  }

  const gcd = computeIntegerScalarGcd([...effectiveNum, ...normDen]);
  if (gcd > 1) {
    effectiveNum = scalePolynomial(effectiveNum, 1 / gcd);
    normDen = scalePolynomial(normDen, 1 / gcd);
  }

  if (fn.hasSymbolicK) {
    const lead = effectiveNum[0]!;
    return {
      num: scalePolynomial(effectiveNum, 1 / lead),
      den: normDen,
      hasSymbolicK: true,
      kMultiplier: lead,
    };
  }

  return {
    num: effectiveNum,
    den: normDen,
    hasSymbolicK: false,
    kMultiplier: 1,
  };
}

export function rationalToParametric(fn: RationalFunction): ParametricRationalFunction {
  const norm = normalizeOpenLoopRational(fn);
  const num: ParametricPolynomial = norm.hasSymbolicK
    ? norm.num.map((c) => linear(0, c * norm.kMultiplier))
    : realToParametric(norm.num);
  return simplifyParametricRational(num, realToParametric(norm.den));
}

export function multiplyOpenLoopRationals(
  a: RationalFunction,
  b: RationalFunction,
  maxDegree = MAX_POLYNOMIAL_DEGREE
): RationalFunction {
  const normA = normalizeOpenLoopRational(a);
  const normB = normalizeOpenLoopRational(b);
  if (normA.hasSymbolicK && normB.hasSymbolicK) {
    throw new MathParserError(
      'NONLINEAR_IN_K',
      'No se admiten términos no lineales en K (G(s) y H(s) no pueden contener K simultáneamente).'
    );
  }
  const num = multiplyPolynomials(normA.num, normB.num, maxDegree);
  const den = multiplyPolynomials(normA.den, normB.den, maxDegree);
  const hasSymbolicK = normA.hasSymbolicK || normB.hasSymbolicK;
  const kMultiplier = normA.hasSymbolicK
    ? normA.kMultiplier
    : normB.hasSymbolicK
      ? normB.kMultiplier
      : 1;

  return normalizeOpenLoopRational({
    num,
    den,
    hasSymbolicK,
    kMultiplier,
  });
}
