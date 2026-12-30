import { describe, expect, it } from 'vitest';
import {
  factorizeForResidues,
  MAX_RESIDUES_Y_DEGREE,
} from '../../../src/core/math/residues/factorization';
import {
  computeComplexConjugateResidue,
  computeSimpleRealResidue,
  normalizePhaseDeg,
} from '../../../src/core/math/residues/graphical';
import { computeResiduesAndTil } from '../../../src/core/math/residues/til';
import { multiplyPolynomials } from '../../../src/core/math/polynomial/operations';
import { MathParserError } from '../../../src/core/math/types';
import type { NumericRationalFunction, PoleOrZero, ResidueTerm } from '../../../src/core/math/types';

function findTermNearPole(
  terms: readonly ResidueTerm[],
  re: number,
  im: number,
  kind?: ResidueTerm['kind'],
  tol = 1e-6
): ResidueTerm | undefined {
  return terms.find(
    (term) =>
      term.pole !== undefined &&
      Math.abs(term.pole.re - re) <= tol &&
      Math.abs(term.pole.im - im) <= tol &&
      (kind === undefined || term.kind === kind)
  );
}

function findPoleNear(
  poles: readonly PoleOrZero[],
  re: number,
  im: number,
  tol = 1e-6
): PoleOrZero | undefined {
  return poles.find(
    (pole) => Math.abs(pole.value.re - re) <= tol && Math.abs(pole.value.im - im) <= tol
  );
}

describe('Factorización, completado de cuadrados y residuos gráficos (RF-09, RF-10, CT-02, CT-03, RNF-02)', () => {
  it('TC-MA04-01: reproduce exactamente CT-02 (P(s) = 15(s+2)/[(s+3)(s+10)], escalón 1/s)', () => {
    const pCt02: NumericRationalFunction = {
      num: [15, 30],
      den: [1, 13, 30],
    };

    const result = computeResiduesAndTil(pCt02, 'step');

    // Y(s) = 15(s+2) / (s(s+3)(s+10)) = (15s + 30) / (s^3 + 13s^2 + 30s)
    expect(result.Y.num).toEqual([15, 30]);
    expect(result.Y.den).toEqual([1, 13, 30, 0]);
    expect(result.completedSquaresLatex).toEqual([]);
    expect(result.zeros).toHaveLength(1);
    expect(result.zeros[0]!.value.re).toBeCloseTo(-2, 12);
    expect(result.poles).toHaveLength(3);
    expect(findPoleNear(result.poles, 0, 0)?.kind).toBe('input-pole');
    expect(findPoleNear(result.poles, -3, 0)?.kind).toBe('pole');
    expect(findPoleNear(result.poles, -10, 0)?.kind).toBe('pole');

    // Residuos exactos CT-02 dentro de RNF-02 (<= 1e-6)
    const r0 = findTermNearPole(result.terms, 0, 0, 'real-simple');
    const r3 = findTermNearPole(result.terms, -3, 0, 'real-simple');
    const r10 = findTermNearPole(result.terms, -10, 0, 'real-simple');

    expect(r0).toBeDefined();
    expect(r3).toBeDefined();
    expect(r10).toBeDefined();
    expect(Math.abs(r0!.magnitude - 1)).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(r3!.magnitude - 5 / 7)).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(r10!.magnitude - -12 / 7)).toBeLessThanOrEqual(1e-6);

    // Cada residuo real simple incluye vectores de distancia desde ceros y los demás polos
    expect(r0!.vectors).toHaveLength(3);
    expect(r3!.vectors).toHaveLength(3);
    expect(r10!.vectors).toHaveLength(3);

    // Teorema del Valor Final y evaluación exacta y(t) = 1 + (5/7)e^{-3t} - (12/7)e^{-10t}
    expect(result.finalValueTheorem.applicable).toBe(true);
    expect(Math.abs(result.finalValueTheorem.value! - 1)).toBeLessThanOrEqual(1e-6);

    for (const t of [0, 0.1, 0.5, 1, 2.5]) {
      const expected = 1 + (5 / 7) * Math.exp(-3 * t) - (12 / 7) * Math.exp(-10 * t);
      expect(Math.abs(result.evaluateY(t) - expected)).toBeLessThanOrEqual(1e-6);
    }

    expect(result.steps.length).toBeGreaterThanOrEqual(4);
    expect(result.yOfTLatex).toContain('e^{-3t}');
    expect(result.yOfTLatex).toContain('e^{-10t}');
  });

  it('TC-MA04-02: reproduce exactamente CT-03 (P(s) = 10(s+2)/[(s+4)(s^2+2s+5)], escalón 1/s)', () => {
    const pCt03: NumericRationalFunction = {
      num: [10, 20],
      den: [1, 6, 13, 20],
    };

    const factorized = factorizeForResidues(pCt03, 'step');
    expect(factorized.completedSquaresLatex).toEqual(['[(s + 1)^2 + 2^2]']);
    expect(factorized.complexPairsLatex).toEqual(['(-1; \\pm j2)']);
    expect(factorized.steps.some((step) => step.latexBlocks.some((b) => b.includes('(-1; j2)')))).toBe(
      true
    );

    const result = computeResiduesAndTil(pCt03, 'step');

    expect(result.completedSquaresLatex).toEqual(['[(s + 1)^2 + 2^2]']);
    expect(findPoleNear(result.poles, -1, 2)?.multiplicity).toBe(1);
    expect(findPoleNear(result.poles, -1, -2)?.multiplicity).toBe(1);

    const r0 = findTermNearPole(result.terms, 0, 0, 'real-simple');
    const r4 = findTermNearPole(result.terms, -4, 0, 'real-simple');
    const rpc = findTermNearPole(result.terms, -1, 2, 'complex-conjugate');

    expect(r0).toBeDefined();
    expect(r4).toBeDefined();
    expect(rpc).toBeDefined();

    const expectedR4 = 5 / 13;
    const expectedRpc = 5 / Math.sqrt(13);
    const expectedPhiDeg =
      ((Math.atan2(2, 1) - Math.atan2(2, -1) - Math.atan2(2, 3)) * 180) / Math.PI;

    expect(Math.abs(r0!.magnitude - 1)).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(r4!.magnitude - expectedR4)).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(rpc!.magnitude - expectedRpc)).toBeLessThanOrEqual(1e-6);
    expect(rpc!.magnitude).toBeGreaterThan(0);
    expect(Math.abs(rpc!.phaseDeg! - expectedPhiDeg)).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(rpc!.phaseDeg! - -86.82017)).toBeLessThanOrEqual(1e-6);

    // Vectores de s1 = -1 + j2 incluyen cero en -2, polos en 0 y -4, y conjugado s2 = -1 - j2 (longitud 2*omega_d = 4)
    expect(rpc!.vectors).toHaveLength(4);
    const conjVec = rpc!.vectors!.find(
      (v) => !v.isZero && Math.abs(v.from.re - -1) <= 1e-6 && Math.abs(v.from.im - -2) <= 1e-6
    );
    expect(conjVec).toBeDefined();
    expect(conjVec!.length).toBeCloseTo(4, 12);

    // Verificación directa de computeComplexConjugateResidue (exclusión explícita de s1 y s2 en ángulo)
    const upperPole = findPoleNear(factorized.poles, -1, 2)!;
    const detail = computeComplexConjugateResidue(
      upperPole,
      factorized.poles,
      factorized.zeros,
      factorized.effectiveGainK
    );
    expect(Math.abs(detail.rawPhaseDeg - expectedPhiDeg)).toBeLessThanOrEqual(1e-6);
    expect(detail.phaseFormulaLatex).toContain('\\varphi');

    // Verificación exacta de y(t) = 1 + (5/13)e^{-4t} + (5/sqrt(13))e^{-t} sin(2t + phi)
    expect(result.finalValueTheorem.applicable).toBe(true);
    expect(Math.abs(result.finalValueTheorem.value! - 1)).toBeLessThanOrEqual(1e-6);

    const phiRad = (expectedPhiDeg * Math.PI) / 180;
    for (const t of [0, 0.25, 0.75, 1.5, 3]) {
      const expected =
        1 +
        expectedR4 * Math.exp(-4 * t) +
        expectedRpc * Math.exp(-t) * Math.sin(2 * t + phiRad);
      expect(Math.abs(result.evaluateY(t) - expected)).toBeLessThanOrEqual(1e-6);
    }
    expect(Math.abs(result.evaluateY(0))).toBeLessThanOrEqual(1e-6);
  });

  it('cubre ganancia negativa K < 0, múltiples pares complejos, ceros complejos, cancelación y normalización de fase', () => {
    // Normalización de ángulos a (-180, 180]
    expect(normalizePhaseDeg(0)).toBe(0);
    expect(normalizePhaseDeg(360)).toBe(0);
    expect(normalizePhaseDeg(-360)).toBe(0);
    expect(normalizePhaseDeg(180)).toBe(180);
    expect(normalizePhaseDeg(-180)).toBe(180);
    expect(normalizePhaseDeg(270)).toBe(-90);
    expect(normalizePhaseDeg(-270)).toBe(90);

    // Ganancia negativa K < 0 con polo real simple y polo complejo conjugado:
    // P(s) = -10 / [(s+2)(s^2+2s+5)], impulso
    const negRes = computeResiduesAndTil(
      { num: [-10], den: multiplyPolynomials([1, 2], [1, 2, 5]) },
      'impulse',
      { decimals: 2, semanticColors: true }
    );
    const rNeg2 = findTermNearPole(negRes.terms, -2, 0, 'real-simple')!;
    const rpcNeg = findTermNearPole(negRes.terms, -1, 2, 'complex-conjugate')!;
    expect(rNeg2.magnitude).toBeCloseTo(-2, 12);
    expect(rpcNeg.magnitude).toBeGreaterThan(0);
    // Verificación por transformada inversa exacta:
    // -10/[(s+2)(s^2+2s+5)] = -2/(s+2) + (2s)/(s^2+2s+5) = -2/(s+2) + 2(s+1)/((s+1)^2+4) - (2)/((s+1)^2+4)
    // y(t) = -2e^{-2t} + e^{-t}(2 cos(2t) - sin(2t))
    for (const t of [0, 0.3, 1.2, 2.5]) {
      const expected = -2 * Math.exp(-2 * t) + Math.exp(-t) * (2 * Math.cos(2 * t) - Math.sin(2 * t));
      expect(Math.abs(negRes.evaluateY(t) - expected)).toBeLessThanOrEqual(1e-6);
    }

    // Denominador con coeficiente líder negativo: -1 / (-s - 2) = 1 / (s + 2)
    const flipped = computeResiduesAndTil({ num: [-1], den: [-1, -2] }, 'impulse');
    expect(flipped.Y.num).toEqual([1]);
    expect(flipped.Y.den).toEqual([1, 2]);
    expect(flipped.evaluateY(1)).toBeCloseTo(Math.exp(-2), 12);

    // Denominador no mónico (coeficiente líder != 1) y simplificación por MCD entero escalar:
    // P1(s) = 4 / (2s + 6) -> 2 / (s + 3); P2(s) = 3 / (2s + 5) -> líder 2 en denominador factorizado
    const gcdSimplified = factorizeForResidues({ num: [4], den: [2, 6] }, 'impulse');
    expect(gcdSimplified.Y).toEqual({ num: [2], den: [1, 3] });
    const nonMonic = factorizeForResidues({ num: [3], den: [2, 5] }, 'impulse');
    expect(nonMonic.denominatorFactorization.leadingCoeff).toBe(2);
    expect(nonMonic.denominatorFactorization.factoredLatex).toBe('2(s + 2{,}5)');
    const nonMonicRes = computeResiduesAndTil({ num: [3], den: [2, 5] }, 'impulse');
    expect(nonMonicRes.evaluateY(1)).toBeCloseTo(1.5 * Math.exp(-2.5), 12);

    // Dos pares complejos conjugados distintos + ceros complejos:
    // P(s) = (s^2 + 2s + 2) / [(s^2 + 2s + 5)(s^2 + 4s + 13)], impulso
    // = (1/10)*(-s + 3)/(s^2+2s+5) + (1/10)*(s + 1)/(s^2+4s+13)? Comprobemos descomposición exacta:
    // Res en -1+j2: (-1+j2)^2+2(-1+j2)+2 = -3-4j-2+4j+2 = -3. Den: (4j)*((-1+j2)^2+4(-1+j2)+13)
    // (-1+j2)^2 + 4(-1+j2) + 13 = (-3-4j) + (-4+8j) + 13 = 6 + 4j.
    const twoComplex = computeResiduesAndTil(
      {
        num: [1, 2, 2],
        den: multiplyPolynomials([1, 2, 5], [1, 4, 13]),
      },
      'impulse'
    );
    expect(twoComplex.completedSquaresLatex).toEqual(['[(s + 1)^2 + 2^2]', '[(s + 2)^2 + 3^2]']);
    expect(twoComplex.terms.filter((t) => t.kind === 'complex-conjugate')).toHaveLength(2);
    // y(0) = lim_{s->inf} s Y(s) = 0, y'(0) = lim_{s->inf} s^2 Y(s) = 1
    expect(Math.abs(twoComplex.evaluateY(0))).toBeLessThanOrEqual(1e-6);
    const dt = 1e-6;
    expect(Math.abs((twoComplex.evaluateY(dt) - twoComplex.evaluateY(0)) / dt - 1)).toBeLessThanOrEqual(
      1e-4
    );

    // Cancelación de factor común entre N(s) y D(s) y cancelación de s con 1/s del escalón
    // P(s) = s(s+2) / [(s+2)(s+5)] = s / (s+5); con escalón -> Y(s) = 1 / (s+5)
    const cancelled = computeResiduesAndTil(
      { num: multiplyPolynomials([1, 0], [1, 2]), den: multiplyPolynomials([1, 2], [1, 5]) },
      'step'
    );
    expect(cancelled.Y.num).toEqual([1]);
    expect(cancelled.Y.den).toEqual([1, 5]);
    expect(cancelled.finalValueTheorem).toEqual({ applicable: true, value: 0 });
    expect(cancelled.evaluateY(0.5)).toBeCloseTo(Math.exp(-2.5), 12);

    // Cero real a la derecha de polo real simple (con multiplicidad 2) en computeSimpleRealResidue
    // Y(s) = (s - 1)^2 / [(s + 2)(s^2 + 1)] -> polo en -2 tiene cero doble en +1 a la derecha (r = 2, signo +)
    const factRightZero = factorizeForResidues(
      { num: [1, -2, 1], den: multiplyPolynomials([1, 2], [1, 0, 1]) },
      'impulse'
    );
    const poleM2 = findPoleNear(factRightZero.poles, -2, 0)!;
    const realDetail = computeSimpleRealResidue(
      poleM2,
      factRightZero.poles,
      factRightZero.zeros,
      factRightZero.effectiveGainK
    );
    expect(realDetail.rightSideCount).toBe(2);
    expect(realDetail.sign).toBe(1);
    expect(realDetail.term.magnitude).toBeCloseTo(9 / 5, 12);
  });

  it('TC-MA04-05: rechaza funciones impropias, denominador nulo, grado > 9 en Y(s) y no finitos con MathParserError', () => {
    expect(MAX_RESIDUES_Y_DEGREE).toBe(9);

    // Función impropia: deg(N) > deg(D)
    expect(() => factorizeForResidues({ num: [1, 0, 1], den: [1, 1] }, 'step')).toThrowError(
      MathParserError
    );
    try {
      factorizeForResidues({ num: [1, 0, 1], den: [1, 1] }, 'impulse');
    } catch (err) {
      expect(err).toBeInstanceOf(MathParserError);
      expect((err as MathParserError).code).toBe('IMPROPER_RATIONAL');
    }

    // Denominador nulo
    try {
      factorizeForResidues({ num: [1], den: [0] }, 'step');
    } catch (err) {
      expect(err).toBeInstanceOf(MathParserError);
      expect((err as MathParserError).code).toBe('ZERO_DENOMINATOR');
    }

    // Grado de P(s) = 9 -> tras multiplicar por 1/s resulta grado 10 > 9 (SEC-04)
    const deg9 = [1, 0, 0, 0, 0, 0, 0, 0, 0, 1];
    try {
      factorizeForResidues({ num: [1], den: deg9 }, 'step');
    } catch (err) {
      expect(err).toBeInstanceOf(MathParserError);
      expect((err as MathParserError).code).toBe('DEGREE_EXCEEDED');
    }
    expect(() => factorizeForResidues({ num: [1], den: deg9 }, 'impulse')).toThrowError(
      MathParserError
    );

    // Grado de P(s) = 8 con escalón -> Y(s) tiene grado 9 (límite máximo permitido)
    const deg8Den = multiplyPolynomials(
      multiplyPolynomials([1, 1], [1, 2]),
      multiplyPolynomials(
        multiplyPolynomials([1, 3], [1, 4]),
        multiplyPolynomials(multiplyPolynomials([1, 5], [1, 6]), multiplyPolynomials([1, 7], [1, 8]))
      )
    );
    const deg8Step = computeResiduesAndTil({ num: [40320], den: deg8Den }, 'step');
    expect(deg8Step.Y.den.length - 1).toBe(9);
    expect(deg8Step.poles).toHaveLength(9);
    expect(deg8Step.finalValueTheorem.applicable).toBe(true);
    expect(Math.abs(deg8Step.finalValueTheorem.value! - 1)).toBeLessThanOrEqual(1e-6);

    // Coeficientes no finitos
    expect(() => factorizeForResidues({ num: [Number.NaN], den: [1, 1] }, 'step')).toThrowError(
      MathParserError
    );
    expect(() =>
      factorizeForResidues({ num: [1], den: [1, Number.POSITIVE_INFINITY] }, 'step')
    ).toThrowError(MathParserError);
  });
});
