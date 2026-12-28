import katex from 'katex';
import { describe, expect, it } from 'vitest';
import {
  addPolynomials,
  computeIntegerScalarGcd,
  derivativePolynomial,
  dividePolynomials,
  evaluatePolynomial,
  evaluatePolynomialComplex,
  isZeroPolynomial,
  multiplyPolynomials,
  negatePolynomial,
  normalizePolynomial,
  polynomialDegree,
  powerPolynomial,
  scalePolynomial,
  subtractPolynomials,
} from '../../../src/core/math/polynomial/operations';
import {
  addLinear,
  addParametricPolynomials,
  addParametricRationals,
  divideParametricRationals,
  evaluateParametricPolynomial,
  evaluateParametricRational,
  hasSymbolicKInPolynomial,
  isZeroLinear,
  isZeroParametricPolynomial,
  linear,
  multiplyLinear,
  multiplyOpenLoopRationals,
  multiplyParametricPolynomials,
  multiplyParametricRationals,
  negateParametricPolynomial,
  normalizeOpenLoopRational,
  normalizeParametricPolynomial,
  parametricDegree,
  powerParametricPolynomial,
  powerParametricRational,
  rationalToParametric,
  realToParametric,
  scaleLinear,
  scaleParametricPolynomial,
  simplifyParametricRational,
  subtractLinear,
  subtractParametricPolynomials,
  subtractParametricRationals,
} from '../../../src/core/math/polynomial/parametric';
import {
  SEMANTIC_LATEX_COLORS,
  formatCharacteristicEqLatex,
  formatLatexNumber,
  formatNumericRationalLatex,
  formatParametricPolynomialLatex,
  formatParametricRationalLatex,
  formatRationalFunctionLatex,
  formatRealPolynomialLatex,
} from '../../../src/core/math/polynomial/latex';
import { MathParserError } from '../../../src/core/math/types';
import type {
  ParametricRationalFunction,
  RationalFunction,
} from '../../../src/core/math/types';

const REL_TOLERANCE = 1e-12;

function expectRelClose(actual: number, expected: number): void {
  const denom = Math.max(1, Math.abs(expected));
  expect(Math.abs(actual - expected) / denom).toBeLessThanOrEqual(REL_TOLERANCE);
}

describe('Polinomios reales en float64 (TC-02-01, RNF-02)', () => {
  it('normaliza coeficientes, elimina ceros iniciales y rechaza no finitos', () => {
    expect(normalizePolynomial([0, 0, 1, -0, 2])).toEqual([1, 0, 2]);
    expect(normalizePolynomial([])).toEqual([0]);
    expect(normalizePolynomial([0, 1e-15, -1e-14])).toEqual([0]);
    expect(isZeroPolynomial([0, 0])).toBe(true);
    expect(isZeroPolynomial([0, 1])).toBe(false);
    expect(polynomialDegree([0])).toBe(0);
    expect(polynomialDegree([5])).toBe(0);
    expect(polynomialDegree([0, 2, 3, 4])).toBe(2);
    expect(computeIntegerScalarGcd([])).toBe(1);
    expect(computeIntegerScalarGcd([0, 0])).toBe(1);

    expect(() => normalizePolynomial([1, Number.NaN])).toThrowError(MathParserError);
    expect(() => normalizePolynomial([Number.POSITIVE_INFINITY])).toThrowError(MathParserError);
  });

  it('ejecuta suma, resta, escalado, negación, producto y potencia exacta', () => {
    expect(addPolynomials([1, 2, 3], [4, 5])).toEqual([1, 6, 8]);
    expect(addPolynomials([4, 5], [1, 2, 3])).toEqual([1, 6, 8]);
    expect(subtractPolynomials([1, 2, 3], [1, 2, 1])).toEqual([2]);
    expect(scalePolynomial([1, -2, 3], 2.5)).toEqual([2.5, -5, 7.5]);
    expect(scalePolynomial([1, 2], 0)).toEqual([0]);
    expect(negatePolynomial([1, -3, 2])).toEqual([-1, 3, -2]);

    // (s + 3)(s + 10) = s^2 + 13s + 30 (CT-02)
    expect(multiplyPolynomials([1, 3], [1, 10])).toEqual([1, 13, 30]);
    expect(multiplyPolynomials([0], [1, 2, 3])).toEqual([0]);
    expect(multiplyPolynomials([1, 2, 3], [0])).toEqual([0]);

    // (s + 3)^2 = s^2 + 6s + 9 (CT-11)
    expect(powerPolynomial([1, 3], 2)).toEqual([1, 6, 9]);
    expect(powerPolynomial([1, 3], 0)).toEqual([1]);
    expect(powerPolynomial([0], 3)).toEqual([0]);
    expect(powerPolynomial([2], 3)).toEqual([8]);

    expect(() => scalePolynomial([1, 2], Number.NaN)).toThrowError(MathParserError);
    expect(() => multiplyPolynomials([1, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0])).toThrowError(
      /grado máximo/i
    );
    expect(() => powerPolynomial([1, 1], 9)).toThrowError(/grado máximo/i);
    expect(() => powerPolynomial([1, 1], -1)).toThrowError(/exponente/i);
    expect(() => powerPolynomial([1, 1], 1.5)).toThrowError(/exponente/i);
  });

  it('ejecuta división euclidiana, derivada y evaluación de Horner real y compleja', () => {
    // (s^2 + 13s + 30) / (s + 3) = (s + 10), resto 0
    const exact = dividePolynomials([1, 13, 30], [1, 3]);
    expect(exact.quotient).toEqual([1, 10]);
    expect(exact.remainder).toEqual([0]);

    // (s^3 + 2s + 5) / (s + 1) = (s^2 - s + 3), resto 2
    const withRem = dividePolynomials([1, 0, 2, 5], [1, 1]);
    expect(withRem.quotient).toEqual([1, -1, 3]);
    expect(withRem.remainder).toEqual([2]);

    // Grado dividendo < grado divisor
    const small = dividePolynomials([2, 1], [1, 0, 1]);
    expect(small.quotient).toEqual([0]);
    expect(small.remainder).toEqual([2, 1]);

    // Dividendo nulo
    const zeroDiv = dividePolynomials([0], [1, 2]);
    expect(zeroDiv.quotient).toEqual([0]);
    expect(zeroDiv.remainder).toEqual([0]);

    expect(() => dividePolynomials([1, 2], [0])).toThrowError(/división por cero/i);

    // Derivada
    expect(derivativePolynomial([5])).toEqual([0]);
    expect(derivativePolynomial([3, 1, 5, 12, 1])).toEqual([12, 3, 10, 12]);

    // Horner real: P(s) = s^2 + 8s + 22 en s = -4 -> 16 - 32 + 22 = 6
    expectRelClose(evaluatePolynomial([1, 8, 22], -4), 6);
    expect(() => evaluatePolynomial([1, 2], Number.POSITIVE_INFINITY)).toThrowError(
      MathParserError
    );

    // Horner complejo: (s^2 + 2s + 5) en s = -1 + j2 -> 0 (CT-03)
    const rootVal = evaluatePolynomialComplex([1, 2, 5], { re: -1, im: 2 });
    expectRelClose(rootVal.re, 0);
    expectRelClose(rootVal.im, 0);
    expect(() =>
      evaluatePolynomialComplex([1, 2], { re: Number.NaN, im: 0 })
    ).toThrowError(MathParserError);
  });
});

describe('Polinomios y funciones racionales paramétricas en K (TC-02-01, AUD-02, RNF-02)', () => {
  it('TC-02-01: evalúa CT-01 y CT-10 en K = 20 con error relativo <= 1e-12', () => {
    // CT-01: P(s) = K / ((1 + K)s + 1 + 0.1K)
    const ct01: ParametricRationalFunction = simplifyParametricRational(
      [linear(0, 1)],
      [linear(1, 1), linear(1, 0.1)]
    );
    expect(ct01.hasSymbolicK).toBe(true);
    const ct01At20 = evaluateParametricRational(ct01, 20);
    expect(ct01At20.num.length).toBe(1);
    expect(ct01At20.den.length).toBe(2);
    expectRelClose(ct01At20.num[0]!, 20);
    expectRelClose(ct01At20.den[0]!, 21);
    expectRelClose(ct01At20.den[1]!, 3);
    // Valor final y(inf) = P(0) = 20 / 3
    expectRelClose(
      evaluatePolynomial(ct01At20.num, 0) / evaluatePolynomial(ct01At20.den, 0),
      20 / 3
    );

    // CT-10 (TP8-Ej2): P(s) = 3K / (s^2 + 8s + 2 + K)
    const ct10: ParametricRationalFunction = simplifyParametricRational(
      [linear(0, 3)],
      [linear(1, 0), linear(8, 0), linear(2, 1)]
    );
    const ct10At20 = evaluateParametricRational(ct10, 20);
    expect(ct10At20.num).toEqual([60]);
    expect(ct10At20.den).toEqual([1, 8, 22]);
    // Valor final y(inf) = P(0) = 60 / 22 = 30 / 11 ~= 2.727272727272727
    expectRelClose(
      evaluatePolynomial(ct10At20.num, 0) / evaluatePolynomial(ct10At20.den, 0),
      30 / 11
    );
  });

  it('cubre operaciones lineales, polinómicas y racionales paramétricas y rechaza no linealidad en K', () => {
    const a = linear(2, 3);
    const b = linear(4, 0);
    expect(isZeroLinear(linear(0, 0))).toBe(true);
    expect(isZeroLinear(a)).toBe(false);
    expect(addLinear(a, b)).toEqual({ constant: 6, kCoeff: 3 });
    expect(subtractLinear(a, b)).toEqual({ constant: -2, kCoeff: 3 });
    expect(scaleLinear(a, 2)).toEqual({ constant: 4, kCoeff: 6 });
    expect(multiplyLinear(a, b)).toEqual({ constant: 8, kCoeff: 12 });
    expect(() => multiplyLinear(linear(1, 1), linear(0, 2))).toThrowError(/no lineales en K/i);
    expect(() => linear(Number.NaN, 0)).toThrowError(MathParserError);
    expect(() => scaleLinear(a, Number.POSITIVE_INFINITY)).toThrowError(MathParserError);

    const pReal = realToParametric([1, 4]);
    expect(hasSymbolicKInPolynomial(pReal)).toBe(false);
    expect(normalizeParametricPolynomial([])).toEqual([{ constant: 0, kCoeff: 0 }]);
    expect(isZeroParametricPolynomial([linear(0, 0)])).toBe(true);
    expect(parametricDegree(pReal)).toBe(1);

    const pK = [linear(1, 1), linear(1, 0.1)];
    expect(hasSymbolicKInPolynomial(pK)).toBe(true);
    expect(addParametricPolynomials(pReal, pK)).toEqual([linear(2, 1), linear(5, 0.1)]);
    expect(addParametricPolynomials(pK, [linear(1, 0), linear(2, 0), linear(3, 0)])).toEqual([
      linear(1, 0),
      linear(3, 1),
      linear(4, 0.1),
    ]);
    expect(subtractParametricPolynomials(pK, pReal)).toEqual([linear(0, 1), linear(-3, 0.1)]);
    expect(negateParametricPolynomial([linear(1, -2)])).toEqual([linear(-1, 2)]);
    expect(scaleParametricPolynomial([linear(1, 2)], 0)).toEqual([linear(0, 0)]);
    expect(scaleParametricPolynomial([linear(1, 2)], 3)).toEqual([linear(3, 6)]);

    expect(multiplyParametricPolynomials([linear(0, 0)], pK)).toEqual([linear(0, 0)]);
    expect(multiplyParametricPolynomials(pK, [linear(0, 0)])).toEqual([linear(0, 0)]);
    expect(multiplyParametricPolynomials([linear(1, 0), linear(3, 0)], [linear(0, 2)])).toEqual([
      linear(0, 2),
      linear(0, 6),
    ]);
    expect(() =>
      multiplyParametricPolynomials(
        realToParametric([1, 0, 0, 0, 0, 0]),
        realToParametric([1, 0, 0, 0, 0])
      )
    ).toThrowError(/grado máximo/i);

    expect(powerParametricPolynomial([linear(1, 0), linear(3, 0)], 0)).toEqual([linear(1, 0)]);
    expect(powerParametricPolynomial([linear(0, 0)], 2)).toEqual([linear(0, 0)]);
    expect(powerParametricPolynomial([linear(1, 0), linear(3, 0)], 2)).toEqual([
      linear(1, 0),
      linear(6, 0),
      linear(9, 0),
    ]);
    expect(() => powerParametricPolynomial([linear(0, 1)], 2)).toThrowError(/no lineales en K/i);
    expect(() => powerParametricPolynomial([linear(1, 0), linear(1, 0)], 9)).toThrowError(
      /grado máximo/i
    );
    expect(() => powerParametricPolynomial([linear(1, 0)], -2)).toThrowError(/exponente/i);

    expect(evaluateParametricPolynomial(pK, 10)).toEqual([11, 2]);
    expect(() => evaluateParametricPolynomial(pK, Number.NaN)).toThrowError(MathParserError);
  });

  it('simplifica racionales paramétricos, normaliza lazo abierto y valida denominadores nulos', () => {
    // Simplificación de factor entero común 3 (como en TP8-Ej2: 9K / (3s^2 + 24s + 6 + 3K))
    const simplified = simplifyParametricRational(
      [linear(0, 9)],
      [linear(3, 0), linear(24, 0), linear(6, 3)]
    );
    expect(simplified.num).toEqual([linear(0, 3)]);
    expect(simplified.den).toEqual([linear(1, 0), linear(8, 0), linear(2, 1)]);

    // Signo negativo en término principal del denominador se normaliza
    const signFlipped = simplifyParametricRational([linear(1, 0)], [linear(-1, 0), linear(-2, 0)]);
    expect(signFlipped.num).toEqual([linear(-1, 0)]);
    expect(signFlipped.den).toEqual([linear(1, 0), linear(2, 0)]);

    // Numerador cero -> 0 / 1
    const zeroRat = simplifyParametricRational([linear(0, 0)], [linear(2, 0), linear(4, 0)]);
    expect(zeroRat).toEqual({
      num: [linear(0, 0)],
      den: [linear(1, 0)],
      hasSymbolicK: false,
    });

    // Factor decimal no entero no se altera erróneamente (CT-12: 750 / 38.5)
    const decimalRat = simplifyParametricRational([linear(750, 0)], [linear(38.5, 0)]);
    expect(decimalRat.num).toEqual([linear(750, 0)]);
    expect(decimalRat.den).toEqual([linear(38.5, 0)]);

    // Coeficiente entero muy grande (> 1e12) no dispara redondeo de GCD
    const hugeRat = simplifyParametricRational([linear(2e13, 0)], [linear(4e13, 0)]);
    expect(hugeRat.num).toEqual([linear(2e13, 0)]);

    // Denominador cero en simplificación o tras evaluar K
    expect(() => simplifyParametricRational([linear(1, 0)], [linear(0, 0)])).toThrowError(
      /denominador nulo/i
    );
    const singularInK = simplifyParametricRational([linear(1, 0)], [linear(1, 1)]);
    expect(() => evaluateParametricRational(singularInK, -1)).toThrowError(/denominador nulo/i);
    // Denominador evaluado con signo negativo -> se normaliza
    const negEval = evaluateParametricRational(singularInK, -2);
    expect(negEval.num).toEqual([-1]);
    expect(negEval.den).toEqual([1]);
    // Evaluación en K = 0 anula numerador -> 0 / 1 (RF-20)
    const zeroAtK0 = evaluateParametricRational(
      simplifyParametricRational([linear(0, 3)], [linear(1, 0), linear(8, 0), linear(2, 1)]),
      0
    );
    expect(zeroAtK0).toEqual({ num: [0], den: [1] });
    // Evaluación en K = 2 genera factor común entero 2 -> simplifica a 2 / (s + 2)
    const gcdEval = evaluateParametricRational(
      simplifyParametricRational([linear(0, 2)], [linear(2, 0), linear(2, 1)]),
      2
    );
    expect(gcdEval).toEqual({ num: [2], den: [1, 2] });

    // Aritmética racional paramétrica (+, -, *, /, ^)
    const r1 = simplifyParametricRational([linear(1, 0)], [linear(1, 0), linear(1, 0)]);
    const r2 = simplifyParametricRational([linear(2, 0)], [linear(1, 0), linear(2, 0)]);
    const sum = addParametricRationals(r1, r2);
    expect(sum.num).toEqual([linear(3, 0), linear(4, 0)]);
    expect(sum.den).toEqual([linear(1, 0), linear(3, 0), linear(2, 0)]);
    const diff = subtractParametricRationals(r2, r1);
    expect(diff.num).toEqual([linear(1, 0), linear(0, 0)]);
    const prod = multiplyParametricRationals(r1, r2);
    expect(prod.num).toEqual([linear(2, 0)]);
    const quot = divideParametricRationals(r1, r2);
    expect(quot.num).toEqual([linear(1, 0), linear(2, 0)]);
    expect(quot.den).toEqual([linear(2, 0), linear(2, 0)]);
    const pow = powerParametricRational(r1, 2);
    expect(pow.den).toEqual([linear(1, 0), linear(2, 0), linear(1, 0)]);

    expect(() =>
      divideParametricRationals(r1, {
        num: [linear(0, 0)],
        den: [linear(1, 0)],
        hasSymbolicK: false,
      })
    ).toThrowError(/división por cero/i);

    // Lazo abierto RationalFunction: normalización, conversión y producto
    const g: RationalFunction = {
      num: [1],
      den: [1, 8, 2],
      hasSymbolicK: true,
      kMultiplier: 3,
    };
    const h: RationalFunction = {
      num: [1],
      den: [3],
      hasSymbolicK: false,
      kMultiplier: 1,
    };
    const gh = multiplyOpenLoopRationals(g, h);
    expect(gh).toEqual({
      num: [1],
      den: [1, 8, 2],
      hasSymbolicK: true,
      kMultiplier: 1,
    });

    const gParam = rationalToParametric(g);
    expect(gParam.num).toEqual([linear(0, 3)]);
    const hParam = rationalToParametric(h);
    expect(hParam.num).toEqual([linear(1, 0)]);
    expect(hParam.den).toEqual([linear(3, 0)]);

    // Normalización de RationalFunction con denominador negativo, numerador cero o kMultiplier=0
    expect(
      normalizeOpenLoopRational({
        num: [0],
        den: [1, 2],
        hasSymbolicK: true,
        kMultiplier: 3,
      })
    ).toEqual({ num: [0], den: [1], hasSymbolicK: false, kMultiplier: 1 });
    expect(
      normalizeOpenLoopRational({
        num: [2, 4],
        den: [-2, -2],
        hasSymbolicK: false,
        kMultiplier: 1,
      })
    ).toEqual({ num: [-1, -2], den: [1, 1], hasSymbolicK: false, kMultiplier: 1 });
    expect(
      normalizeOpenLoopRational({
        num: [2, 4],
        den: [1, 1],
        hasSymbolicK: true,
        kMultiplier: 1,
      })
    ).toEqual({ num: [1, 2], den: [1, 1], hasSymbolicK: true, kMultiplier: 2 });

    expect(() =>
      normalizeOpenLoopRational({
        num: [1],
        den: [0],
        hasSymbolicK: false,
        kMultiplier: 1,
      })
    ).toThrowError(/denominador nulo/i);
    expect(() =>
      normalizeOpenLoopRational({
        num: [1],
        den: [1],
        hasSymbolicK: true,
        kMultiplier: Number.NaN,
      })
    ).toThrowError(MathParserError);
    expect(() => multiplyOpenLoopRationals(g, g)).toThrowError(/no lineales en K/i);
    // Producto de dos racionales sin K
    expect(multiplyOpenLoopRationals(h, h)).toEqual({
      num: [1],
      den: [9],
      hasSymbolicK: false,
      kMultiplier: 1,
    });
    // Producto donde el segundo tiene K y el primero no
    expect(multiplyOpenLoopRationals(h, g)).toEqual({
      num: [1],
      den: [1, 8, 2],
      hasSymbolicK: true,
      kMultiplier: 1,
    });
  });
});

describe('Formateo LaTeX canónico y colores semánticos (SRS Sec. 2.2)', () => {
  it('formatea números con coma decimal española y polinomios reales/paramétricos', () => {
    expect(formatLatexNumber(0)).toBe('0');
    expect(formatLatexNumber(-0)).toBe('0');
    expect(formatLatexNumber(15)).toBe('15');
    expect(formatLatexNumber(0.1)).toBe('0{,}1');
    expect(formatLatexNumber(2.727273, 3)).toBe('2{,}727');
    expect(formatLatexNumber(2.727273, 2)).toBe('2{,}73');
    expect(formatLatexNumber(-38.5)).toBe('-38{,}5');
    expect(formatLatexNumber(0.003, 3)).toBe('0{,}003');
    expect(formatLatexNumber(0.003, 2)).toBe('0');
    expect(formatLatexNumber(-0.001, 2)).toBe('0');
    expect(formatLatexNumber(10.001, 2)).toBe('10');

    expect(formatRealPolynomialLatex([0])).toBe('0');
    expect(formatRealPolynomialLatex([1])).toBe('1');
    expect(formatRealPolynomialLatex([-1])).toBe('-1');
    expect(formatRealPolynomialLatex([1, 8, 2])).toBe('s^2 + 8s + 2');
    expect(formatRealPolynomialLatex([-1, 0, -1, 2])).toBe('-s^3 - s + 2');
    expect(formatRealPolynomialLatex([5, -11, 12, -5], { variable: 'r' })).toBe(
      '5r^3 - 11r^2 + 12r - 5'
    );

    // Polinomios paramétricos (CT-01, CT-06, CT-10 y casos de signo)
    expect(formatParametricPolynomialLatex([linear(0, 0)])).toBe('0');
    expect(
      formatParametricPolynomialLatex([linear(1, 1), linear(1, 0.1)])
    ).toBe('(1 + K)s + 1 + 0{,}1K');
    expect(
      formatParametricPolynomialLatex([
        linear(3, 0),
        linear(1, 0),
        linear(5, 0),
        linear(12, 0),
        linear(1, 15),
      ])
    ).toBe('3s^4 + s^3 + 5s^2 + 12s + 1 + 15K');
    expect(
      formatParametricPolynomialLatex([linear(1, 0), linear(0, -1), linear(0, 1)])
    ).toBe('s^2 - Ks + K');
    expect(
      formatParametricPolynomialLatex([linear(0, -2), linear(-1, -1), linear(-2, -3)])
    ).toBe('-2Ks^2 - (1 + K)s - 2 - 3K');
    expect(
      formatParametricPolynomialLatex([linear(1, 0), linear(2, -1), linear(0, -1)])
    ).toBe('s^2 + (2 - K)s - K');
    expect(
      formatParametricPolynomialLatex([linear(-1, -2), linear(0, 0)])
    ).toBe('-(1 + 2K)s');
    expect(
      formatParametricPolynomialLatex([linear(0, 1), linear(-1, 2)])
    ).toBe('Ks - 1 + 2K');
    expect(
      formatParametricPolynomialLatex([linear(0, -1)])
    ).toBe('-K');
    expect(
      formatParametricPolynomialLatex([linear(-2, 0), linear(0, 1)])
    ).toBe('-2s + K');
  });

  it('formatea funciones racionales con colores semánticos compatibles con KaTeX trust:false', () => {
    const gh: RationalFunction = {
      num: [1, 0.1],
      den: [1, 1],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const latexPlain = formatRationalFunctionLatex(gh);
    expect(latexPlain).toBe('\\frac{K(s + 0{,}1)}{s + 1}');

    const latexColored = formatRationalFunctionLatex(gh, { semanticColors: true });
    expect(latexColored).toContain(SEMANTIC_LATEX_COLORS.gain);
    expect(latexColored).toContain(SEMANTIC_LATEX_COLORS.pole);
    expect(latexColored).toContain(SEMANTIC_LATEX_COLORS.zero);

    // Rational sin denominador no trivial, con kMultiplier negativo y con denominador constante
    expect(
      formatRationalFunctionLatex({
        num: [1],
        den: [1],
        hasSymbolicK: true,
        kMultiplier: -1,
      })
    ).toBe('-K');
    expect(
      formatRationalFunctionLatex({
        num: [1],
        den: [1, 8, 2],
        hasSymbolicK: true,
        kMultiplier: 3,
      })
    ).toBe('\\frac{3K}{s^2 + 8s + 2}');
    expect(
      formatRationalFunctionLatex({
        num: [1],
        den: [3],
        hasSymbolicK: false,
        kMultiplier: 1,
      })
    ).toBe('\\frac{1}{3}');
    expect(
      formatRationalFunctionLatex(
        {
          num: [1, 0],
          den: [1],
          hasSymbolicK: true,
          kMultiplier: 2,
        },
        { semanticColors: true }
      )
    ).toContain(SEMANTIC_LATEX_COLORS.gain);
    expect(
      formatRationalFunctionLatex(
        {
          num: [15, 30],
          den: [1, 13, 30],
          hasSymbolicK: false,
          kMultiplier: 1,
        },
        { semanticColors: true }
      )
    ).toContain(SEMANTIC_LATEX_COLORS.zero);

    // ParametricRationalFunction y NumericRationalFunction
    const pClosed = simplifyParametricRational(
      [linear(0, 3)],
      [linear(1, 0), linear(8, 0), linear(2, 1)]
    );
    expect(formatParametricRationalLatex(pClosed)).toBe('\\frac{3K}{s^2 + 8s + 2 + K}');
    const pColored = formatParametricRationalLatex(pClosed, { semanticColors: true });
    expect(pColored).toContain(SEMANTIC_LATEX_COLORS.gain);
    expect(pColored).toContain(SEMANTIC_LATEX_COLORS.pole);

    const pUnitDen = simplifyParametricRational([linear(1, 0), linear(2, 0)], [linear(1, 0)]);
    expect(formatParametricRationalLatex(pUnitDen)).toBe('s + 2');
    expect(formatParametricRationalLatex(pUnitDen, { semanticColors: true })).toContain(
      SEMANTIC_LATEX_COLORS.zero
    );

    expect(formatNumericRationalLatex({ num: [60], den: [1, 8, 22] })).toBe(
      '\\frac{60}{s^2 + 8s + 22}'
    );
    expect(
      formatNumericRationalLatex({ num: [60], den: [1, 8, 22] }, { semanticColors: true })
    ).toContain(SEMANTIC_LATEX_COLORS.zero);
    expect(formatNumericRationalLatex({ num: [5], den: [1] })).toBe('5');

    // Ecuación característica
    const eqFromGH = formatCharacteristicEqLatex(gh, undefined, { semanticColors: true });
    expect(eqFromGH).toContain('1 +');
    expect(eqFromGH).toContain('= 0');
    const eqFromPoly = formatCharacteristicEqLatex(
      undefined,
      [linear(1, 0), linear(8, 0), linear(2, 1)],
      { semanticColors: true }
    );
    expect(eqFromPoly).toContain(SEMANTIC_LATEX_COLORS.characteristic);
    expect(eqFromPoly).toContain('= 0');
    expect(formatCharacteristicEqLatex(undefined, [linear(1, 0), linear(1, 0)])).toBe('s + 1 = 0');
    expect(formatCharacteristicEqLatex(undefined, undefined)).toBe('');

    // Verifica que KaTeX con trust:false renderiza sin lanzar error todas las salidas coloreadas
    for (const expr of [latexColored, pColored, eqFromGH, eqFromPoly]) {
      const rendered = katex.renderToString(expr, {
        trust: false,
        strict: 'warn',
        throwOnError: true,
      });
      expect(rendered).toContain('katex');
    }
  });
});
