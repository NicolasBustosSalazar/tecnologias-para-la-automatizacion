import {
  DEFAULT_TOLERANCE,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type {
  Complex,
  NumericRationalFunction,
  RationalFunction,
  RealPolynomial,
  VectorGeometry,
} from '../types';
import {
  addPolynomials,
  cleanFloat,
  evaluatePolynomialComplex,
  normalizePolynomial,
  powerPolynomial,
  scalePolynomial,
} from './operations';
import {
  complex,
  complexAbs,
  complexArgDeg,
  complexDiv,
  complexMul,
  complexSub,
} from './roots';

/**
 * Realiza la sustitución binomial exacta s = r - sigma sobre un polinomio q(s)
 * para análisis de desplazamiento de eje en Routh (RF-15, CT-05).
 */
export function shiftPolynomialAxis(poly: RealPolynomial, sigma: number): RealPolynomial {
  const shift = cleanFloat(sigma, 0);
  const norm = normalizePolynomial(poly);
  const degree = norm.length - 1;

  if (degree < 1) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      'El desplazamiento de eje requiere un polinomio de grado al menos 1.'
    );
  }
  if (degree > MAX_POLYNOMIAL_DEGREE) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El polinomio excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
    );
  }
  if (shift === 0) {
    return norm;
  }

  const binomial: RealPolynomial = [1, -shift];
  let acc: RealPolynomial = [0];

  for (let i = 0; i < norm.length; i += 1) {
    const coeff = norm[i]!;
    if (coeff === 0) {
      continue;
    }
    const power = degree - i;
    const term = scalePolynomial(powerPolynomial(binomial, power), coeff);
    acc = addPolynomials(acc, term);
  }

  return normalizePolynomial(acc);
}

/**
 * Evalúa una función racional numérica N(s) / D(s) en un punto complejo s = re + j*im.
 */
export function evaluateNumericRationalComplex(
  fn: NumericRationalFunction,
  s: Complex
): Complex {
  const numVal = evaluatePolynomialComplex(fn.num, s);
  const denVal = evaluatePolynomialComplex(fn.den, s);
  return complexDiv(numVal, denVal);
}

/**
 * Evalúa la función de lazo abierto G(s)H(s) en un punto complejo s = re + j*im
 * aplicando el factor simbólico kMultiplier * gainK cuando corresponde (RF-18).
 */
export function evaluateOpenLoopComplex(
  fn: RationalFunction,
  s: Complex,
  gainK = 1
): Complex {
  const k = cleanFloat(gainK, 0);
  const numVal = evaluatePolynomialComplex(fn.num, s);
  const denVal = evaluatePolynomialComplex(fn.den, s);
  const scale = fn.hasSymbolicK ? cleanFloat(fn.kMultiplier * k, 0) : 1;
  return complexDiv(complexMul(numVal, complex(scale, 0)), denVal);
}

/**
 * Calcula desplazamiento, longitud y ángulo antihorario en [0°, 360°) del vector
 * dirigido desde `from` (polo o cero) hacia `to` (punto de evaluación s_1 o polo) (RF-10, RF-18, RF-19).
 */
export function computeVectorGeometry(from: Complex, to: Complex): VectorGeometry {
  const diff = complexSub(to, from);
  const dx = cleanFloat(diff.re, DEFAULT_TOLERANCE);
  const dy = cleanFloat(diff.im, DEFAULT_TOLERANCE);
  return {
    from: complex(from.re, from.im),
    to: complex(to.re, to.im),
    dx,
    dy,
    length: complexAbs(diff),
    angleDeg: complexArgDeg({ re: dx, im: dy }),
  };
}
