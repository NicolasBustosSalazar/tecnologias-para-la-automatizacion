import { describe, expect, it } from 'vitest';
import katex from 'katex';
import {
  computeComplexMultipleResidues,
  computeRealMultipleResidues,
  differentiateRational,
} from '../../../src/core/math/residues/analyticMultiple';
import {
  computeResiduesAndTil,
  evaluateFinalValueTheorem,
  formatTotalYOfTLatex,
} from '../../../src/core/math/residues/til';
import { multiplyPolynomials, powerPolynomial } from '../../../src/core/math/polynomial/operations';
import { MathParserError } from '../../../src/core/math/types';
import type { NumericRationalFunction, ResidueTerm } from '../../../src/core/math/types';

function findMultipleTerm(
  terms: readonly ResidueTerm[],
  re: number,
  im: number,
  multiplicity: number,
  tol = 1e-6
): ResidueTerm | undefined {
  return terms.find(
    (term) =>
      term.pole !== undefined &&
      Math.abs(term.pole.re - re) <= tol &&
      Math.abs(term.pole.im - im) <= tol &&
      term.multiplicity === multiplicity
  );
}

function assertValidKatex(latex: string): void {
  expect(() =>
    katex.renderToString(latex, {
      throwOnError: true,
      trust: false,
      strict: 'warn',
    })
  ).not.toThrow();
}

describe('Polos múltiples, TIL, Teorema del Valor Final y casos borde (RF-09..RF-11, CT-11)', () => {
  it('TC-MA04-03: reproduce exactamente CT-11 (P(s) = 9/(s+3)^2, escalón 1/s -> y(t) = 1 - e^{-3t} - 3te^{-3t})', () => {
    const pCt11: NumericRationalFunction = {
      num: [9],
      den: [1, 6, 9],
    };

    const result = computeResiduesAndTil(pCt11, 'step');

    // Polo real múltiple s = -3 con multiplicidad r = 2 y polo de entrada s = 0
    expect(result.poles).toHaveLength(2);
    const poleOrigin = result.poles.find((p) => Math.abs(p.value.re) <= 1e-6);
    const poleM3 = result.poles.find((p) => Math.abs(p.value.re - -3) <= 1e-6);
    expect(poleOrigin?.kind).toBe('input-pole');
    expect(poleOrigin?.multiplicity).toBe(1);
    expect(poleM3?.kind).toBe('pole');
    expect(poleM3?.multiplicity).toBe(2);

    // Residuos exactos: R_1 = 1, A_12 = -1, A_22 = -3
    const r0 = findMultipleTerm(result.terms, 0, 0, 1);
    const a12 = findMultipleTerm(result.terms, -3, 0, 1);
    const a22 = findMultipleTerm(result.terms, -3, 0, 2);

    expect(r0?.kind).toBe('real-simple');
    expect(a12?.kind).toBe('real-multiple');
    expect(a22?.kind).toBe('real-multiple');
    expect(Math.abs(r0!.magnitude - 1)).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(a12!.magnitude - -1)).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(a22!.magnitude - -3)).toBeLessThanOrEqual(1e-6);

    // Teorema del Valor Final
    expect(result.finalValueTheorem.applicable).toBe(true);
    expect(Math.abs(result.finalValueTheorem.value! - 1)).toBeLessThanOrEqual(1e-6);

    // Verificación exacta de evaluateY(t) contra 1 - e^{-3t} - 3 t e^{-3t} (RNF-02)
    for (const t of [0, 0.2, 0.5, 1, 2, 4]) {
      const expected = 1 - Math.exp(-3 * t) - 3 * t * Math.exp(-3 * t);
      expect(Math.abs(result.evaluateY(t) - expected)).toBeLessThanOrEqual(1e-6);
    }

    // t < 0 causal devuelve 0 y t no finito lanza MathParserError
    expect(result.evaluateY(-0.5)).toBe(0);
    expect(() => result.evaluateY(Number.NaN)).toThrowError(MathParserError);
    expect(() => result.evaluateY(Number.POSITIVE_INFINITY)).toThrowError(MathParserError);

    // Fórmula LaTeX válida para KaTeX (trust: false)
    assertValidKatex(result.yOfTLatex);
    for (const step of result.steps) {
      for (const block of step.latexBlocks) {
        assertValidKatex(block);
      }
    }
  });

  it('TC-MA04-04: maneja grado igual con término constante b y alerta de TVF no aplicable en SPD y eje jω', () => {
    // (a) Grado igual con impulso: P(s) = (2s + 4) / (s + 1), R(s) = 1 -> Y(s) = 2 + 2/(s + 1)
    const equalDeg = computeResiduesAndTil({ num: [2, 4], den: [1, 1] }, 'impulse');
    const constTerm = equalDeg.terms.find((t) => t.kind === 'constant');
    const simpleTerm = findMultipleTerm(equalDeg.terms, -1, 0, 1);

    expect(constTerm).toBeDefined();
    expect(constTerm!.magnitude).toBeCloseTo(2, 12);
    expect(constTerm!.timeDomainLatex).toContain('\\delta(t)');
    expect(simpleTerm).toBeDefined();
    expect(simpleTerm!.magnitude).toBeCloseTo(2, 12);
    expect(equalDeg.yOfTLatex).toContain('\\delta(t)');
    expect(equalDeg.finalValueTheorem.applicable).toBe(true);
    expect(equalDeg.finalValueTheorem.value).toBe(0);
    expect(equalDeg.evaluateY(0)).toBeCloseTo(2, 12);
    expect(equalDeg.evaluateY(1)).toBeCloseTo(2 * Math.exp(-1), 12);
    assertValidKatex(equalDeg.yOfTLatex);

    // (b1) Sistema inestable con polo en SPD (s = +1)
    const unstable = computeResiduesAndTil({ num: [1], den: [1, -1] }, 'step');
    expect(unstable.finalValueTheorem.applicable).toBe(false);
    expect(unstable.finalValueTheorem.value).toBeUndefined();
    expect(unstable.finalValueTheorem.warning).toBeDefined();
    expect(unstable.finalValueTheorem.warning!.toLowerCase()).toContain('semiplano derecho');
    expect(unstable.steps.some((s) => s.alertIds?.includes('tvf-not-applicable'))).toBe(true);
    // y(t) = -1 + e^t
    expect(Math.abs(unstable.evaluateY(1) - (-1 + Math.E))).toBeLessThanOrEqual(1e-6);

    // (b2) Sistema marginalmente estable con polos imaginarios puros ±j2: P(s) = 4 / (s^2 + 4)
    const imagPoles = computeResiduesAndTil({ num: [4], den: [1, 0, 4] }, 'step');
    expect(imagPoles.finalValueTheorem.applicable).toBe(false);
    expect(imagPoles.finalValueTheorem.value).toBeUndefined();
    expect(imagPoles.finalValueTheorem.warning).toBeDefined();
    expect(imagPoles.finalValueTheorem.warning!.toLowerCase()).toContain('eje imaginario');
    // y(t) = 1 - cos(2t)
    for (const t of [0, 0.5, 1.2, Math.PI / 2]) {
      expect(Math.abs(imagPoles.evaluateY(t) - (1 - Math.cos(2 * t)))).toBeLessThanOrEqual(1e-6);
    }

    // (b3) Sistema con polos tanto en SPD como en eje imaginario (cubre mensaje combinado)
    const bothInvalid = evaluateFinalValueTheorem(
      { num: [1], den: [1, -1, 4, -4] },
      [
        { value: { re: 1, im: 0 }, multiplicity: 1, kind: 'pole' },
        { value: { re: 0, im: 2 }, multiplicity: 1, kind: 'pole' },
        { value: { re: 0, im: -2 }, multiplicity: 1, kind: 'pole' },
      ],
      false
    );
    expect(bothInvalid.applicable).toBe(false);
    expect(bothInvalid.warning!.toLowerCase()).toContain('semiplano derecho');
    expect(bothInvalid.warning!.toLowerCase()).toContain('eje imaginario');
  });

  it('resuelve polos reales múltiples de orden 3, polo doble en el origen y polos complejos repetidos', () => {
    // Polo real triple: P(s) = 8 / (s + 2)^3 con escalón
    // Y(s) = 8 / [s(s+2)^3] = 1/s - 1/(s+2) - 2/(s+2)^2 - 4/(s+2)^3
    // y(t) = 1 - e^{-2t} - 2te^{-2t} - 2t^2 e^{-2t}
    const tripleStep = computeResiduesAndTil(
      { num: [8], den: powerPolynomial([1, 2], 3) },
      'step'
    );
    const a13 = findMultipleTerm(tripleStep.terms, -2, 0, 1);
    const a23 = findMultipleTerm(tripleStep.terms, -2, 0, 2);
    const a33 = findMultipleTerm(tripleStep.terms, -2, 0, 3);
    expect(a13!.magnitude).toBeCloseTo(-1, 12);
    expect(a23!.magnitude).toBeCloseTo(-2, 12);
    expect(a33!.magnitude).toBeCloseTo(-4, 12);
    for (const t of [0, 0.4, 1.5, 3]) {
      const expected = 1 - Math.exp(-2 * t) * (1 + 2 * t + 2 * t * t);
      expect(Math.abs(tripleStep.evaluateY(t) - expected)).toBeLessThanOrEqual(1e-6);
    }
    assertValidKatex(tripleStep.yOfTLatex);

    // Polo real triple con impulso (A_13 = 0, A_23 = 0, A_33 = 8 -> y(t) = 4 t^2 e^{-2t})
    const tripleImpulse = computeResiduesAndTil(
      { num: [8], den: powerPolynomial([1, 2], 3) },
      'impulse'
    );
    expect(Math.abs(tripleImpulse.evaluateY(1.5) - 4 * 2.25 * Math.exp(-3))).toBeLessThanOrEqual(
      1e-6
    );
    assertValidKatex(tripleImpulse.yOfTLatex);

    // Polo múltiple en el origen: P(s) = 4 / [s(s + 2)] con escalón -> Y(s) = 4 / [s^2 (s + 2)]
    // y(t) = 2t - 1 + e^{-2t}; TVF no aplicable por polo doble en el origen
    const doubleOrigin = computeResiduesAndTil({ num: [4], den: [1, 2, 0] }, 'step');
    expect(doubleOrigin.finalValueTheorem.applicable).toBe(false);
    expect(findMultipleTerm(doubleOrigin.terms, 0, 0, 1)!.magnitude).toBeCloseTo(-1, 12);
    expect(findMultipleTerm(doubleOrigin.terms, 0, 0, 2)!.magnitude).toBeCloseTo(2, 12);
    expect(findMultipleTerm(doubleOrigin.terms, -2, 0, 1)!.magnitude).toBeCloseTo(1, 12);
    for (const t of [0, 0.5, 1.5, 3]) {
      const expected = 2 * t - 1 + Math.exp(-2 * t);
      expect(Math.abs(doubleOrigin.evaluateY(t) - expected)).toBeLessThanOrEqual(1e-6);
    }
    assertValidKatex(doubleOrigin.yOfTLatex);

    // Polo real múltiple de orden 3 en el origen: P(s) = 2 / s^2 con escalón -> Y(s) = 2 / s^3 -> y(t) = t^2
    const tripleOrigin = computeResiduesAndTil({ num: [2], den: [1, 0, 0] }, 'step');
    expect(tripleOrigin.finalValueTheorem.applicable).toBe(false);
    for (const t of [0, 0.5, 2]) {
      expect(Math.abs(tripleOrigin.evaluateY(t) - t * t)).toBeLessThanOrEqual(1e-6);
    }
    assertValidKatex(tripleOrigin.yOfTLatex);

    // Polos complejos conjugados repetidos de orden 2: P(s) = 1 / (s^2 + 1)^2 con impulso
    // y(t) = 0.5 * (sin(t) - t cos(t))
    const repeatedComplex = computeResiduesAndTil(
      { num: [1], den: powerPolynomial([1, 0, 1], 2) },
      'impulse'
    );
    expect(repeatedComplex.finalValueTheorem.applicable).toBe(false);
    for (const t of [0, 0.5, 1.2, 2.5]) {
      const expected = 0.5 * (Math.sin(t) - t * Math.cos(t));
      expect(Math.abs(repeatedComplex.evaluateY(t) - expected)).toBeLessThanOrEqual(1e-6);
    }
    assertValidKatex(repeatedComplex.yOfTLatex);

    // Polos complejos conjugados repetidos amortiguados de orden 3 con polo real adicional (cubre i = 3 en complejos)
    // P(s) = 1 / [(s+1)((s+1)^2 + 1)^2] con impulso
    const dampedRepeatedComplex = computeResiduesAndTil(
      { num: [1], den: multiplyPolynomials([1, 1], powerPolynomial([1, 2, 2], 2)) },
      'impulse'
    );
    expect(dampedRepeatedComplex.finalValueTheorem).toEqual({ applicable: true, value: 0 });
    expect(Math.abs(dampedRepeatedComplex.evaluateY(0))).toBeLessThanOrEqual(1e-6);
    assertValidKatex(dampedRepeatedComplex.yOfTLatex);

    // Polo complejo repetido con C_{12} = 0 exacto: P(s) = (s + 1) / (s^2 + 2s + 2)^2 con impulso
    // y(t) = 0.5 * t * e^{-t} * sin(t)
    const symmetricRepeatedComplex = computeResiduesAndTil(
      { num: [1, 1], den: powerPolynomial([1, 2, 2], 2) },
      'impulse'
    );
    expect(symmetricRepeatedComplex.terms[0]!.magnitude).toBe(0);
    expect(symmetricRepeatedComplex.terms[0]!.phaseDeg).toBe(0);
    for (const t of [0, 0.5, 1.5, 3]) {
      const expected = 0.5 * t * Math.exp(-t) * Math.sin(t);
      expect(Math.abs(symmetricRepeatedComplex.evaluateY(t) - expected)).toBeLessThanOrEqual(1e-6);
    }
    assertValidKatex(symmetricRepeatedComplex.yOfTLatex);

    // Polo complejo repetido de orden 3: P(s) = 1 / (s^2 + 2s + 2)^3 -> cubre t^2/2! en complejo
    const complexTriple = computeComplexMultipleResidues(
      { num: [1], den: powerPolynomial([1, 2, 2], 3) },
      { value: { re: -1, im: 1 }, multiplicity: 3, kind: 'pole' }
    );
    expect(complexTriple.entries).toHaveLength(3);
    assertValidKatex(complexTriple.entries[2]!.term.timeDomainLatex);

    // Derivación racional exacta directa (incluyendo simplificación por MCD entero escalar)
    const deriv = differentiateRational({ num: [9], den: [1, 0] });
    expect(deriv.num).toEqual([-9]);
    expect(deriv.den).toEqual([1, 0, 0]);
    const derivSimplified = differentiateRational({ num: [2, 0], den: [2, 4] });
    expect(derivSimplified.num).toEqual([2]);
    expect(derivSimplified.den).toEqual([1, 4, 4]);
    const realMultDirect = computeRealMultipleResidues(
      { num: [9], den: [1, 6, 9, 0] },
      { value: { re: -3, im: 0 }, multiplicity: 2, kind: 'pole' }
    );
    expect(realMultDirect.entries).toHaveLength(2);
    expect(realMultDirect.entries[0]!.label).toBe('A_{12}');
    expect(realMultDirect.entries[1]!.label).toBe('A_{22}');
  });

  it('cubre salida nula, ganancias estáticas de grado 0, b = ±1, y signo positivo/negativo en exponentes y fases', () => {
    // Salida idénticamente nula (escalón e impulso) y formateador sin términos activos
    const zeroOut = computeResiduesAndTil({ num: [0], den: [1, 2] }, 'step');
    expect(zeroOut.terms).toEqual([]);
    expect(zeroOut.yOfTLatex).toBe('y(t) = 0');
    expect(zeroOut.evaluateY(2)).toBe(0);
    expect(zeroOut.finalValueTheorem).toEqual({ applicable: true, value: 0 });
    assertValidKatex(zeroOut.yOfTLatex);

    const zeroImpulse = computeResiduesAndTil({ num: [0], den: [1, 2] }, 'impulse');
    expect(zeroImpulse.yOfTLatex).toBe('y(t) = 0');
    expect(formatTotalYOfTLatex([])).toBe('y(t) = 0');

    // Ganancia estática grado 0: P(s) = 1 con impulso -> Y(s) = 1 -> y(t) = \delta(t)
    const unitImpulse = computeResiduesAndTil({ num: [1], den: [1] }, 'impulse');
    expect(unitImpulse.terms).toHaveLength(1);
    expect(unitImpulse.terms[0]!.kind).toBe('constant');
    expect(unitImpulse.terms[0]!.timeDomainLatex).toBe('\\delta(t)');
    expect(unitImpulse.yOfTLatex).toBe('y(t) = \\delta(t)');
    expect(unitImpulse.evaluateY(0)).toBe(0);
    assertValidKatex(unitImpulse.yOfTLatex);

    // Ganancia estática grado 0 negativa: P(s) = -1 con impulso -> y(t) = -\delta(t)
    const negUnitImpulse = computeResiduesAndTil({ num: [-1], den: [1] }, 'impulse');
    expect(negUnitImpulse.yOfTLatex).toBe('y(t) = -\\delta(t)');
    assertValidKatex(negUnitImpulse.yOfTLatex);

    // Ganancia estática grado 0 con escalón: P(s) = 2 con escalón -> Y(s) = 2/s -> y(t) = 2
    const constStep = computeResiduesAndTil({ num: [2], den: [1] }, 'step');
    expect(constStep.finalValueTheorem).toEqual({ applicable: true, value: 2 });
    expect(constStep.evaluateY(5)).toBeCloseTo(2, 12);
    assertValidKatex(constStep.yOfTLatex);

    // Polo complejo inestable (sigma < 0) con fase positiva y omega = 1:
    // P(s) = (s + 1) / (s^2 - 2s + 2) con impulso -> polos 1 +- j1 -> y(t) = e^t (cos t + 2 sin t)
    const unstableComplex = computeResiduesAndTil({ num: [1, 1], den: [1, -2, 2] }, 'impulse');
    expect(unstableComplex.finalValueTheorem.applicable).toBe(false);
    for (const t of [0, 0.5, 1]) {
      const expected = Math.exp(t) * (Math.cos(t) + 2 * Math.sin(t));
      expect(Math.abs(unstableComplex.evaluateY(t) - expected)).toBeLessThanOrEqual(1e-6);
    }
    assertValidKatex(unstableComplex.yOfTLatex);

    // Polo complejo con R_PC = 1 y fase = 0: P(s) = 2 / (s^2 + 4s + 8) con impulso -> y(t) = e^{-2t} sin(2t)
    const unitRpcZeroPhase = computeResiduesAndTil({ num: [2], den: [1, 4, 8] }, 'impulse');
    expect(unitRpcZeroPhase.terms[0]!.magnitude).toBeCloseTo(1, 12);
    expect(unitRpcZeroPhase.terms[0]!.phaseDeg).toBe(0);
    expect(unitRpcZeroPhase.yOfTLatex).toBe('y(t) = e^{-2t}\\sin(2t)');
    assertValidKatex(unitRpcZeroPhase.yOfTLatex);

    // Polos reales positivos (+1 y +2) y negativo unitario (-1): e^{t}, e^{2t}, -e^{-t}
    const posExp = computeResiduesAndTil({ num: [1], den: [1, -1] }, 'impulse');
    expect(posExp.yOfTLatex).toBe('y(t) = e^{t}');
    const posExp2 = computeResiduesAndTil({ num: [1], den: [1, -2] }, 'impulse');
    expect(posExp2.yOfTLatex).toBe('y(t) = e^{2t}');
    const negUnitReal = computeResiduesAndTil({ num: [-1], den: [1, 1] }, 'impulse');
    expect(negUnitReal.yOfTLatex).toBe('y(t) = -e^{-t}');
    assertValidKatex(posExp.yOfTLatex);
    assertValidKatex(posExp2.yOfTLatex);
    assertValidKatex(negUnitReal.yOfTLatex);
  });
});
