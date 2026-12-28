import {
  DEFAULT_TOLERANCE,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type {
  ParametricPolynomial,
  ParametricRationalFunction,
  ParserContextOptions,
  RationalFunction,
} from '../types';
import { polynomialDegree } from '../polynomial/operations';
import {
  addParametricRationals,
  divideParametricRationals,
  hasSymbolicKInPolynomial,
  isZeroParametricPolynomial,
  linear,
  multiplyParametricRationals,
  negateParametricPolynomial,
  normalizeOpenLoopRational,
  parametricDegree,
  powerParametricRational,
  scaleParametricPolynomial,
  subtractParametricRationals,
} from '../polynomial/parametric';
import { parseAlgebraicExpression } from './parser';
import type { ExprNode } from './parser';

const MAX_CONSTANT_EXPONENT = 32;

function evalAstToParametricRational(
  node: ExprNode,
  options: ParserContextOptions,
  maxDegree: number
): ParametricRationalFunction {
  switch (node.type) {
    case 'number':
      return { num: [linear(node.value)], den: [linear(1)], hasSymbolicK: false };
    case 'var_s':
      return { num: [linear(1), linear(0)], den: [linear(1)], hasSymbolicK: false };
    case 'gain_k':
      return { num: [linear(0, 1)], den: [linear(1)], hasSymbolicK: true };
    case 'param': {
      const value = options.extraParams?.[node.name];
      if (value === undefined || !Number.isFinite(value)) {
        throw new MathParserError(
          'UNBOUND_PARAMETER',
          `El parámetro "${node.name}" requiere un valor numérico finito para evaluarse.`
        );
      }
      return { num: [linear(value)], den: [linear(1)], hasSymbolicK: false };
    }
    case 'unary': {
      const inner = evalAstToParametricRational(node.operand, options, maxDegree);
      return node.operator === '+'
        ? inner
        : {
            num: negateParametricPolynomial(inner.num),
            den: inner.den,
            hasSymbolicK: inner.hasSymbolicK,
          };
    }
    case 'equation': {
      const left = evalAstToParametricRational(node.left, options, maxDegree);
      const right = evalAstToParametricRational(node.right, options, maxDegree);
      return subtractParametricRationals(left, right, maxDegree);
    }
    case 'binary': {
      const left = evalAstToParametricRational(node.left, options, maxDegree);
      const right = evalAstToParametricRational(node.right, options, maxDegree);

      switch (node.operator) {
        case '+':
          return addParametricRationals(left, right, maxDegree);
        case '-':
          return subtractParametricRationals(left, right, maxDegree);
        case '*':
          return multiplyParametricRationals(left, right, maxDegree);
        case '/':
          return divideParametricRationals(left, right, maxDegree);
        case '^': {
          if (
            parametricDegree(right.num) > 0 ||
            parametricDegree(right.den) > 0 ||
            right.hasSymbolicK
          ) {
            throw new MathParserError(
              'INVALID_EXPONENT',
              'El exponente debe ser una constante numérica entera no negativa.'
            );
          }

          const rawExp = right.num[0]!.constant / right.den[0]!.constant;
          const roundedExp = Math.round(rawExp);
          if (Math.abs(rawExp - roundedExp) > DEFAULT_TOLERANCE || roundedExp < 0) {
            throw new MathParserError(
              'INVALID_EXPONENT',
              `Exponente inválido (${rawExp}): solo se admiten enteros no negativos.`
            );
          }

          const maxBaseDeg = Math.max(parametricDegree(left.num), parametricDegree(left.den));
          if (maxBaseDeg > 0 && maxBaseDeg * roundedExp > maxDegree) {
            throw new MathParserError(
              'DEGREE_EXCEEDED',
              `La potencia excede el grado máximo permitido (${maxDegree}).`
            );
          }

          if (roundedExp > MAX_CONSTANT_EXPONENT) {
            throw new MathParserError(
              'INVALID_EXPONENT',
              `El exponente constante supera el límite permitido (${MAX_CONSTANT_EXPONENT}).`
            );
          }

          return powerParametricRational(left, roundedExp, maxDegree);
        }
      }
    }
  }
}

/**
 * Parsea una expresión algebraica en función racional paramétrica (ej. P(s) en modo c).
 * Admite grado 0..8 por defecto; pasar minOrder: 1 para validar orden mínimo del sistema.
 */
export function parseParametricRational(
  input: string,
  options: ParserContextOptions = {}
): ParametricRationalFunction {
  const maxDegree = options.maxDegree ?? MAX_POLYNOMIAL_DEGREE;
  const minOrder = options.minOrder ?? 0;
  const ast = parseAlgebraicExpression(input, { ...options, allowEquals: false });
  const result = evalAstToParametricRational(ast, options, maxDegree);

  if (parametricDegree(result.den) < minOrder) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      `El denominador requiere grado mínimo ${minOrder} para conformar un sistema dinámico válido.`
    );
  }
  return result;
}

/**
 * Parsea una función de transferencia de lazo abierto G(s), H(s) o G(s)H(s)
 * donde K actúa exclusivamente como factor multiplicativo en el numerador (RF-16..RF-20, RF-31).
 * Admite constantes de grado 0 (H = 1, H = 1/3, H_2 = 0,1) cuando minOrder = 0.
 */
export function parseOpenLoopRational(
  input: string,
  options: ParserContextOptions = {}
): RationalFunction {
  const minOrder = options.minOrder ?? 0;
  const pr = parseParametricRational(input, { ...options, minOrder: 0 });

  if (hasSymbolicKInPolynomial(pr.den)) {
    throw new MathParserError(
      'K_IN_OPEN_LOOP_DENOMINATOR',
      'En una función de lazo abierto G(s) o H(s), la ganancia K no puede aparecer en el denominador.'
    );
  }

  const den = pr.den.map((c) => c.constant);
  let rational: RationalFunction;

  if (!hasSymbolicKInPolynomial(pr.num)) {
    rational = normalizeOpenLoopRational({
      num: pr.num.map((c) => c.constant),
      den,
      hasSymbolicK: false,
      kMultiplier: 1,
    });
  } else {
    const hasAdditiveConstant = pr.num.some((c) => Math.abs(c.constant) > DEFAULT_TOLERANCE);
    if (hasAdditiveConstant) {
      throw new MathParserError(
        'NON_MULTIPLICATIVE_K',
        'En lazo abierto la ganancia K debe aparecer como factor multiplicativo global del numerador.'
      );
    }
    rational = normalizeOpenLoopRational({
      num: pr.num.map((c) => c.kCoeff),
      den,
      hasSymbolicK: true,
      kMultiplier: 1,
    });
  }

  const order = Math.max(polynomialDegree(rational.num), polynomialDegree(rational.den));
  if (order < minOrder) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      `La función requiere orden mínimo ${minOrder} (se obtuvo grado ${order}).`
    );
  }

  return rational;
}

/**
 * Parsea un polinomio o ecuación característica q(s) = 0 (modo d de RF-31, Routh RF-12..RF-15).
 * Permite "=" únicamente en este modo (SEC-01) y exige orden 1 <= n <= 8 por defecto.
 */
export function parseCharacteristicPolynomial(
  input: string,
  options: ParserContextOptions = {}
): ParametricPolynomial {
  const maxDegree = options.maxDegree ?? MAX_POLYNOMIAL_DEGREE;
  const minOrder = options.minOrder ?? 1;
  const ast = parseAlgebraicExpression(input, { ...options, allowEquals: true });
  const pr = evalAstToParametricRational(ast, options, maxDegree);

  if (parametricDegree(pr.den) > 0 || hasSymbolicKInPolynomial(pr.den)) {
    throw new MathParserError(
      'NON_POLYNOMIAL_EXPRESSION',
      'El polinomio característico q(s) no puede contener s ni K en el denominador.'
    );
  }

  const denScalar = pr.den[0]!.constant;
  const poly = denScalar === 1 ? pr.num : scaleParametricPolynomial(pr.num, 1 / denScalar);

  if (isZeroParametricPolynomial(poly) || parametricDegree(poly) < minOrder) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      `El polinomio característico q(s) requiere orden mínimo ${minOrder} (se obtuvo grado ${parametricDegree(poly)}).`
    );
  }

  return poly;
}
