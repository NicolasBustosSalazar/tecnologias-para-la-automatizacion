import { describe, expect, it } from 'vitest';
import {
  complex,
  complexAbs,
  complexAdd,
  complexArgDeg,
  complexDiv,
  complexMul,
  complexSub,
  factorizePolynomial,
  findPolynomialRoots,
  polynomialGcd,
  squareFreeDecomposition,
} from '../../../src/core/math/polynomial/roots';
import {
  computeVectorGeometry,
  evaluateNumericRationalComplex,
  evaluateOpenLoopComplex,
  shiftPolynomialAxis,
} from '../../../src/core/math/polynomial/transform';
import { multiplyPolynomials } from '../../../src/core/math/polynomial/operations';
import { MathParserError } from '../../../src/core/math/types';
import type { PoleOrZero } from '../../../src/core/math/types';

function expectComplexClose(
  actual: { re: number; im: number },
  expected: { re: number; im: number },
  tol = 1e-6
): void {
  expect(Math.abs(actual.re - expected.re)).toBeLessThanOrEqual(tol);
  expect(Math.abs(actual.im - expected.im)).toBeLessThanOrEqual(tol);
}

function findRootMatch(
  roots: readonly PoleOrZero[],
  re: number,
  im: number,
  tol = 1e-6
): PoleOrZero | undefined {
  return roots.find(
    (item) => Math.abs(item.value.re - re) <= tol && Math.abs(item.value.im - im) <= tol
  );
}

describe('Raíces polinómicas, multiplicidades y completado de cuadrados (TC-MA01-01, ADR-001, RNF-02)', () => {
  it('opera correctamente la aritmética compleja básica y ángulos en [0, 360)', () => {
    const a = complex(3, 4);
    const b = complex(1, -2);

    expect(complexAdd(a, b)).toEqual({ re: 4, im: 2 });
    expect(complexSub(a, b)).toEqual({ re: 2, im: 6 });
    expect(complexMul(a, b)).toEqual({ re: 11, im: -2 });
    expectComplexClose(complexDiv(a, b), { re: -1, im: 2 }, 1e-12);
    expect(complexAbs(a)).toBeCloseTo(5, 12);
    expect(complexArgDeg(complex(1, 0))).toBeCloseTo(0, 12);
    expect(complexArgDeg(complex(0, 2))).toBeCloseTo(90, 12);
    expect(complexArgDeg(complex(-2, 0))).toBeCloseTo(180, 12);
    expect(complexArgDeg(complex(0, -2))).toBeCloseTo(270, 12);
    expect(complexArgDeg(complex(1, -1))).toBeCloseTo(315, 12);
    expect(() => complexDiv(a, complex(0, 0))).toThrowError(MathParserError);
  });

  it('TC-MA01-01a: calcula raíces de grado 1 y grado 2 (reales distintas, doble, b=0 y complejas CT-03)', () => {
    // Grado 1: 2s + 6 = 0 -> s = -3
    const deg1 = findPolynomialRoots([2, 6]);
    expect(deg1).toHaveLength(1);
    expectComplexClose(deg1[0]!.value, { re: -3, im: 0 });
    expect(deg1[0]!.multiplicity).toBe(1);

    // Grado 2 reales distintas: (s + 3)(s + 10) = s^2 + 13s + 30 (CT-02)
    const deg2Real = findPolynomialRoots([1, 13, 30]);
    expect(deg2Real).toHaveLength(2);
    expect(findRootMatch(deg2Real, -3, 0)?.multiplicity).toBe(1);
    expect(findRootMatch(deg2Real, -10, 0)?.multiplicity).toBe(1);

    // Grado 2 con b < 0 (prueba signo positivo/negativo en fórmula cuadrática estable): (s - 2)(s - 5) = s^2 - 7s + 10
    const deg2Pos = findPolynomialRoots([1, -7, 10]);
    expect(findRootMatch(deg2Pos, 5, 0)?.multiplicity).toBe(1);
    expect(findRootMatch(deg2Pos, 2, 0)?.multiplicity).toBe(1);

    // Grado 2 con b = 0 y raíces reales simétricas: s^2 - 4 = 0 -> +-2
    const deg2Sym = findPolynomialRoots([1, 0, -4]);
    expect(findRootMatch(deg2Sym, 2, 0)?.multiplicity).toBe(1);
    expect(findRootMatch(deg2Sym, -2, 0)?.multiplicity).toBe(1);

    // Grado 2 complejo conjugado (CT-03): s^2 + 2s + 5 -> -1 +- j2 y completado [(s + 1)^2 + 2^2]
    const factCt03 = factorizePolynomial([1, 2, 5]);
    expect(factCt03.roots).toHaveLength(2);
    expect(findRootMatch(factCt03.roots, -1, 2)?.multiplicity).toBe(1);
    expect(findRootMatch(factCt03.roots, -1, -2)?.multiplicity).toBe(1);
    expect(factCt03.complexFactors).toHaveLength(1);
    expect(factCt03.complexFactors[0]!.sigma).toBeCloseTo(1, 12);
    expect(factCt03.complexFactors[0]!.omega).toBeCloseTo(2, 12);
    expect(factCt03.complexFactors[0]!.completedSquareLatex).toBe('[(s + 1)^2 + 2^2]');
    expect(factCt03.complexFactors[0]!.pairLatex).toBe('(-1; \\pm j2)');
  });

  it('TC-MA01-01b: detecta multiplicidades exactas vía gcd (CT-11 y CT-07 8c polos dobles en ±j)', () => {
    // CT-11: (s + 3)^2 = s^2 + 6s + 9 -> polo doble en -3
    const ct11 = factorizePolynomial([1, 6, 9]);
    expect(ct11.roots).toHaveLength(1);
    expectComplexClose(ct11.roots[0]!.value, { re: -3, im: 0 });
    expect(ct11.roots[0]!.multiplicity).toBe(2);
    expect(ct11.realFactors).toHaveLength(1);
    expect(ct11.realFactors[0]!.latex).toBe('(s + 3)^2');

    // CT-07 8c: s^6 + s^5 + 3s^4 + 2s^3 + 3s^2 + s + 1 = (s^2 + 1)^2 (s^2 + s + 1)
    const poly8c = [1, 1, 3, 2, 3, 1, 1];
    const decomp8c = squareFreeDecomposition(poly8c);
    expect(decomp8c).toHaveLength(2);
    expect(decomp8c[0]!.multiplicity).toBe(1);
    expect(decomp8c[1]!.multiplicity).toBe(2);

    const fact8c = factorizePolynomial(poly8c);
    const plusJ = findRootMatch(fact8c.roots, 0, 1);
    const minusJ = findRootMatch(fact8c.roots, 0, -1);
    const leftTop = findRootMatch(fact8c.roots, -0.5, Math.sqrt(3) / 2);
    const leftBot = findRootMatch(fact8c.roots, -0.5, -Math.sqrt(3) / 2);

    expect(plusJ?.multiplicity).toBe(2);
    expect(minusJ?.multiplicity).toBe(2);
    expect(leftTop?.multiplicity).toBe(1);
    expect(leftBot?.multiplicity).toBe(1);
    expect(fact8c.complexFactors.some((f) => f.multiplicity === 2 && Math.abs(f.sigma) < 1e-9)).toBe(
      true
    );

    // Polo triple real: (s - 2)^3 = s^3 - 6s^2 + 12s - 8
    const triple = factorizePolynomial([1, -6, 12, -8]);
    expect(triple.roots).toHaveLength(1);
    expectComplexClose(triple.roots[0]!.value, { re: 2, im: 0 });
    expect(triple.roots[0]!.multiplicity).toBe(3);
    expect(triple.realFactors[0]!.latex).toBe('(s - 2)^3');

    // gcd directo con polinomio nulo
    expect(polynomialGcd([1, 2, 1], [0])).toEqual([1, 2, 1]);
    expect(polynomialGcd([0], [2, 4])).toEqual([1, 2]);
    expect(polynomialGcd([0], [0])).toEqual([0]);
  });

  it('TC-MA01-01c: resuelve grados 3 a 8 con Aberth-Ehrlich, raíces en el origen y ordenamiento estable', () => {
    // Grado 3 con polo en el origen: s(s+1)(s+2) = s^3 + 3s^2 + 2s
    const deg3Origin = factorizePolynomial([1, 3, 2, 0]);
    expect(findRootMatch(deg3Origin.roots, 0, 0)?.multiplicity).toBe(1);
    expect(findRootMatch(deg3Origin.roots, -1, 0)?.multiplicity).toBe(1);
    expect(findRootMatch(deg3Origin.roots, -2, 0)?.multiplicity).toBe(1);
    expect(deg3Origin.factoredLatex).toContain('s');

    // Grado 4 simétrico en círculo unitario: s^4 + 1 = 0 -> (+-1 +- j)/sqrt(2)
    const deg4Sym = findPolynomialRoots([1, 0, 0, 0, 1], { kind: 'zero' });
    expect(deg4Sym).toHaveLength(4);
    expect(deg4Sym.every((r) => r.kind === 'zero')).toBe(true);
    const invSqrt2 = Math.SQRT1_2;
    expect(findRootMatch(deg4Sym, invSqrt2, invSqrt2)).toBeDefined();
    expect(findRootMatch(deg4Sym, invSqrt2, -invSqrt2)).toBeDefined();
    expect(findRootMatch(deg4Sym, -invSqrt2, invSqrt2)).toBeDefined();
    expect(findRootMatch(deg4Sym, -invSqrt2, -invSqrt2)).toBeDefined();

    // Grado 5 con múltiples tipos: 2 s^2 (s + 4)(s^2 - 2s + 10)
    const p5 = multiplyPolynomials(
      multiplyPolynomials([2, 0, 0], [1, 4]),
      [1, -2, 10]
    );
    const fact5 = factorizePolynomial(p5);
    expect(fact5.leadingCoeff).toBeCloseTo(2, 12);
    expect(findRootMatch(fact5.roots, 0, 0)?.multiplicity).toBe(2);
    expect(findRootMatch(fact5.roots, -4, 0)?.multiplicity).toBe(1);
    expect(findRootMatch(fact5.roots, 1, 3)?.multiplicity).toBe(1);
    expect(findRootMatch(fact5.roots, 1, -3)?.multiplicity).toBe(1);
    expect(fact5.complexFactors[0]!.completedSquareLatex).toBe('[(s - 1)^2 + 3^2]');
    expect(fact5.complexFactors[0]!.pairLatex).toBe('(1; \\pm j3)');

    // Grado 8 completo: (s+1)(s+2)(s+3)(s+4)(s^2+2s+5)(s^2+4s+13)
    const p8 = multiplyPolynomials(
      multiplyPolynomials(
        multiplyPolynomials([1, 1], [1, 2]),
        multiplyPolynomials([1, 3], [1, 4])
      ),
      multiplyPolynomials([1, 2, 5], [1, 4, 13])
    );
    const roots8 = findPolynomialRoots(p8);
    expect(roots8).toHaveLength(8);
    expect(findRootMatch(roots8, -1, 0)).toBeDefined();
    expect(findRootMatch(roots8, -2, 0)).toBeDefined();
    expect(findRootMatch(roots8, -3, 0)).toBeDefined();
    expect(findRootMatch(roots8, -4, 0)).toBeDefined();
    expect(findRootMatch(roots8, -1, 2)).toBeDefined();
    expect(findRootMatch(roots8, -1, -2)).toBeDefined();
    expect(findRootMatch(roots8, -2, 3)).toBeDefined();
    expect(findRootMatch(roots8, -2, -3)).toBeDefined();

    // Polinomio square-free de grado 3 con raíces puramente imaginarias en ±j2: (s^2 + 4)(s + 1)
    const imagDeg3 = findPolynomialRoots([1, 1, 4, 4]);
    expect(imagDeg3).toHaveLength(3);
    expect(findRootMatch(imagDeg3, 0, 2)).toBeDefined();
    expect(findRootMatch(imagDeg3, 0, -2)).toBeDefined();
    expect(findRootMatch(imagDeg3, -1, 0)).toBeDefined();

    // Polos cercanos pero distintos (-1 y -1.001) permanecen separados como simples
    const closeDistinct = findPolynomialRoots(multiplyPolynomials([1, 1], [1, 1.001]));
    expect(closeDistinct).toHaveLength(2);
    expect(findRootMatch(closeDistinct, -1, 0, 1e-6)?.multiplicity).toBe(1);
    expect(findRootMatch(closeDistinct, -1.001, 0, 1e-6)?.multiplicity).toBe(1);

    // Coeficiente líder -1 y fusión de raíces dentro de tolerancia numérica (8e-6 < 1e-5)
    const negFact = factorizePolynomial([-1, -2, -1]);
    expect(negFact.factoredLatex).toBe('-(s + 1)^2');

    const nearDouble = findPolynomialRoots(multiplyPolynomials([1, 1], [1, 1 + 8e-6]));
    expect(nearDouble).toHaveLength(1);
    expect(nearDouble[0]!.multiplicity).toBe(2);

    // Constante permitida explícitamente (ej. numerador constante)
    expect(findPolynomialRoots([7], { allowConstant: true })).toEqual([]);
    const constFact = factorizePolynomial([-5], { allowConstant: true });
    expect(constFact.leadingCoeff).toBe(-5);
    expect(constFact.roots).toEqual([]);
    expect(constFact.factoredLatex).toBe('-5');
  });
});

describe('Sustitución binomial, evaluación compleja y casos negativos (TC-MA01-02, RF-15, CT-05, SEC-04)', () => {
  it('TC-MA01-02a: realiza desplazamiento de eje exacto CT-05 (s = r - 1 en 5s^3 + 4s^2 + 5s + 1)', () => {
    const shifted = shiftPolynomialAxis([5, 4, 5, 1], 1);
    expect(shifted).toEqual([5, -11, 12, -5]);

    // Desplazamiento 0 devuelve polinomio normalizado idéntico
    expect(shiftPolynomialAxis([0, 2, 3, 1], 0)).toEqual([2, 3, 1]);

    // Polinomio con términos intermedios nulos (s^3 + 2s + 1 con s = r - 1 -> r^3 - 3r^2 + 5r - 2)
    expect(shiftPolynomialAxis([1, 0, 2, 1], 1)).toEqual([1, -3, 5, -2]);
  });

  it('TC-MA01-02b: evalúa funciones racionales complejas y geometría vectorial en [0, 360)', () => {
    // CT-08: G(s)H(s) = K / (s(s+4)) en s1 = -2 + j con K = 5 -> 5 / ((-2+j)(2+j)) = 5 / (-5) = -1
    const val = evaluateOpenLoopComplex(
      { num: [1], den: [1, 4, 0], hasSymbolicK: true, kMultiplier: 1 },
      complex(-2, 1),
      5
    );
    expectComplexClose(val, { re: -1, im: 0 }, 1e-12);

    // Lazo abierto sin K simbólica
    const valNoK = evaluateOpenLoopComplex(
      { num: [10], den: [1, 2], hasSymbolicK: false, kMultiplier: 1 },
      complex(0, 2)
    );
    expectComplexClose(valNoK, { re: 2.5, im: -2.5 }, 1e-12);

    // Función racional numérica: 15(s+2)/((s+3)(s+10)) en s = 0 -> 1
    const numVal = evaluateNumericRationalComplex({ num: [15, 30], den: [1, 13, 30] }, complex(0, 0));
    expectComplexClose(numVal, { re: 1, im: 0 }, 1e-12);

    // Geometría vectorial desde polo en -4 hacia s1 = -1 + j2 (CT-03)
    const vec = computeVectorGeometry(complex(-4, 0), complex(-1, 2));
    expect(vec.dx).toBeCloseTo(3, 12);
    expect(vec.dy).toBeCloseTo(2, 12);
    expect(vec.length).toBeCloseTo(Math.hypot(3, 2), 12);
    expect(vec.angleDeg).toBeCloseTo((Math.atan2(2, 3) * 180) / Math.PI, 12);
  });

  it('TC-MA01-02c: rechaza grado 0, grado > 8, división por cero y valores no finitos con MathParserError', () => {
    // Grado 0 sin allowConstant
    expect(() => findPolynomialRoots([5])).toThrowError(MathParserError);
    expect(() => factorizePolynomial([0])).toThrowError(MathParserError);
    expect(() => shiftPolynomialAxis([5], 1)).toThrowError(MathParserError);

    // Grado 9 > MAX_POLYNOMIAL_DEGREE
    const deg9 = [1, 0, 0, 0, 0, 0, 0, 0, 0, 1];
    expect(() => findPolynomialRoots(deg9)).toThrowError(MathParserError);
    expect(() => shiftPolynomialAxis(deg9, 1)).toThrowError(MathParserError);

    // Coeficientes o parámetros no finitos
    expect(() => findPolynomialRoots([1, Number.NaN, 1])).toThrowError(MathParserError);
    expect(() => findPolynomialRoots([1, Number.POSITIVE_INFINITY])).toThrowError(MathParserError);
    expect(() => shiftPolynomialAxis([1, 2, 1], Number.NaN)).toThrowError(MathParserError);
    expect(() =>
      evaluateOpenLoopComplex(
        { num: [1], den: [1, 1], hasSymbolicK: true, kMultiplier: 1 },
        complex(-1, 0),
        Number.POSITIVE_INFINITY
      )
    ).toThrowError(MathParserError);

    // Polo exacto en denominador (división por cero)
    expect(() =>
      evaluateNumericRationalComplex({ num: [1], den: [1, 3] }, complex(-3, 0))
    ).toThrowError(MathParserError);
  });
});
