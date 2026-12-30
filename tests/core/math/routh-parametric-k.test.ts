import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { linear } from '../../../src/core/math/polynomial/parametric';
import { evaluateRouth } from '../../../src/core/math/routh';
import { analyzeParametricKIntervals } from '../../../src/core/math/routh/kIntervals';
import { buildParametricRouthTable } from '../../../src/core/math/routh/tableBuilder';
import {
  constantRational,
  evaluateRationalAt,
  findRationalCriticalPoints,
  formatRationalInVarLatex,
  isConstantRational,
  isZeroRational,
  linearInKToRational,
  routhCrossRational,
  signNearZeroPositive,
  simplifyRationalInVar,
  varRational,
} from '../../../src/core/math/routh/rationalInK';
import { MathParserError } from '../../../src/core/math/types';

function assertValidKatex(latex: string): void {
  expect(() =>
    katex.renderToString(latex, {
      throwOnError: true,
      trust: false,
      strict: 'warn',
    })
  ).not.toThrow();
}

describe('Aritmética racional en K / ε y Routh paramétrico (RF-13, CT-04, CT-06, RNF-02)', () => {
  it('verifica rationalInK: simplificación, cancelación GCD, evaluación, signo ε -> 0+, puntos críticos y LaTeX', () => {
    const zero = constantRational(0);
    expect(isZeroRational(zero)).toBe(true);
    expect(isConstantRational(zero)).toBe(true);
    expect(signNearZeroPositive(zero)).toBe(0);
    expect(formatRationalInVarLatex(zero)).toBe('0');

    // Denominador nulo rechazado
    expect(() => simplifyRationalInVar([1], [0])).toThrow(MathParserError);

    // Cancelación de factor común (K + 2) y signo de denominador negativo
    // (-2K - 4) / (-K - 2) = 2
    const cancelled = simplifyRationalInVar([-2, -4], [-1, -2]);
    expect(isConstantRational(cancelled)).toBe(true);
    expect(evaluateRationalAt(cancelled, 10)).toBeCloseTo(2, 10);

    // Operación cruzada exacta de CT-04: (6*12 - 1*K) / 6 = (-K + 72) / 6
    const b1 = routhCrossRational(
      constantRational(1),
      constantRational(6),
      constantRational(12),
      linearInKToRational(linear(0, 1))
    );
    expect(evaluateRationalAt(b1, 0)).toBeCloseTo(12, 10);
    expect(evaluateRationalAt(b1, 72)).toBeCloseTo(0, 10);
    expect(findRationalCriticalPoints(b1)).toEqual([72]);

    const b1Latex = formatRationalInVarLatex(b1, {
      variable: 'K',
      decimals: 3,
      semanticColors: true,
    });
    assertValidKatex(b1Latex);

    // Evaluación en polo del denominador lanza DIVISION_BY_ZERO
    const invEps = routhCrossRational(
      constantRational(1),
      varRational(),
      constantRational(3),
      constantRational(10)
    );
    expect(signNearZeroPositive(invEps)).toBe(-1);
    expect(() => evaluateRationalAt(invEps, 0)).toThrow(MathParserError);
    assertValidKatex(formatRationalInVarLatex(invEps, { variable: '\\varepsilon' }));

    // Coeficientes decimales con denominador no entero
    const decRat = simplifyRationalInVar([0.5, 1.5], [0.25, 0.5]);
    expect(evaluateRationalAt(decRat, 2)).toBeCloseTo((0.5 * 2 + 1.5) / (0.25 * 2 + 0.5), 10);
    assertValidKatex(formatRationalInVarLatex(decRat, { variable: 'K', decimals: 2 }));

    // División cruzada por pivote cero rechazada
    expect(() =>
      routhCrossRational(constantRational(1), zero, constantRational(2), constantRational(3))
    ).toThrow(MathParserError);

    // Raíces complejas en numerador (sin puntos críticos reales) y deduplicación de punto crítico repetido
    expect(findRationalCriticalPoints({ num: [1, 0, 1], den: [1] })).toEqual([]);
    expect(findRationalCriticalPoints({ num: [1, -2], den: [1, -2] })).toEqual([2]);
  });

  it('TC-MA06-02a (RF-13, CT-04, RNF-02): s^3+6s^2+12s+K=0 -> estable para 0 < K < 72 y K_crit = 72', () => {
    const q = [linear(1), linear(6), linear(12), linear(0, 1)];
    const res = evaluateRouth(q, { decimals: 3, semanticColors: true });

    expect(res.stabilityVerdict).toBe('parametric');
    expect(res.necessaryConditions.sameSign).toBe(true);
    expect(res.necessaryConditions.complete).toBe(true);
    expect(res.rows.map((r) => r.power)).toEqual([3, 2, 1, 0]);
    expect(res.rows[2]?.cells[0]?.formulaLatex).toBeTruthy();
    expect(res.rows[2]?.cells[0]?.crossRefs).toBeDefined();

    expect(res.kStabilityRange).toBeDefined();
    expect(res.kStabilityRange!.kCritical).toBeCloseTo(72, 6);
    expect(res.kStabilityRange!.analytical).toMatch(/0\s*<\s*K\s*<\s*72/);
    expect(res.kStabilityRange!.physicalPositiveK).toMatch(/0\s*<\s*K\s*<\s*72/);
    expect(res.minInstabilityRange).toBeUndefined();

    for (const row of res.rows) {
      for (const cell of row.cells) {
        assertValidKatex(cell.latex);
        if (cell.formulaLatex) {
          assertValidKatex(cell.formulaLatex);
        }
      }
    }
    for (const step of res.steps) {
      for (const block of step.latexBlocks) {
        assertValidKatex(block);
      }
    }
  });

  it('TC-MA06-02b (RF-13, CT-06, RNF-02, SRS Sec. 2.3): 3s^4+s^3+5s^2+12s+1+15K=0 -> inestable ∀K, mín. inestab. K < -373/15 y físico K > 0 mín. 2 polos SPD', () => {
    const q = [linear(3), linear(1), linear(5), linear(12), linear(1, 15)];
    const res = evaluateRouth(q, { decimals: 3, semanticColors: true });

    expect(res.stabilityVerdict).toBe('parametric');
    expect(res.rows.map((r) => r.power)).toEqual([4, 3, 2, 1, 0]);
    expect(res.rows[2]?.numericFirstCol).toBeCloseTo(-31, 6);

    expect(res.kStabilityRange).toBeDefined();
    expect(res.kStabilityRange!.analytical).toMatch(/inestable para todo K/i);
    expect(res.kStabilityRange!.physicalPositiveK).toMatch(/inestable para todo K\s*>\s*0/i);
    expect(res.kStabilityRange!.kCritical).toBeUndefined();

    expect(res.minInstabilityRange).toBeDefined();
    expect(res.minInstabilityRange!.physicalMinRhpPoles).toBe(2);
    expect(res.minInstabilityRange!.analytical).toMatch(/K\s*<\s*-24[.,]867/);

    const halfLines = res.minInstabilityRange!.halfLines;
    expect(halfLines.length).toBeGreaterThanOrEqual(3);
    const minRegion = halfLines.find((h) => h.from === '-inf');
    expect(minRegion).toBeDefined();
    expect(minRegion!.to as number).toBeCloseTo(-373 / 15, 6);
    expect(minRegion!.signChangesInRegion).toBe(1);

    const physRegion = halfLines.find((h) => h.to === '+inf');
    expect(physRegion).toBeDefined();
    expect(physRegion!.from as number).toBeCloseTo(-1 / 15, 6);
    expect(physRegion!.signChangesInRegion).toBe(2);

    for (const h of halfLines) {
      assertValidKatex(h.conditionLatex);
    }
    for (const step of res.steps) {
      for (const block of step.latexBlocks) {
        assertValidKatex(block);
      }
    }
  });

  it('cubre otros escenarios paramétricos en K: rango semi-infinito K > c, estabilidad solo para K negativo, rango acotado negativo, caso especial en K y grado 2 (CT-10)', () => {
    // 1) CT-10 (TP8-Ej2): s^2 + 8s + (2 + K) = 0 -> estable analítico K > -2, físico K > 0
    const ct10 = evaluateRouth([linear(1), linear(8), linear(2, 1)]);
    expect(ct10.kStabilityRange?.analytical).toMatch(/K\s*>\s*-2/);
    expect(ct10.kStabilityRange?.physicalPositiveK).toMatch(/K\s*>\s*0/);

    // 2) Rango estable estrictamente positivo abierto superior: s^2 + 4s + (K - 3) = 0 -> K > 3
    const gtThree = evaluateRouth([linear(1), linear(4), linear(-3, 1)]);
    expect(gtThree.kStabilityRange?.analytical).toMatch(/K\s*>\s*3/);
    expect(gtThree.kStabilityRange?.physicalPositiveK).toMatch(/K\s*>\s*3/);
    expect(gtThree.kStabilityRange?.kCritical).toBeCloseTo(3, 6);

    // 3) Estable solo en región negativa: s^2 + 2s + (-K - 1) = 0 -> K < -1 (sin estabilidad para K > 0)
    const negOnly = evaluateRouth([linear(1), linear(2), linear(-1, -1)]);
    expect(negOnly.kStabilityRange?.analytical).toMatch(/K\s*<\s*-1/);
    expect(negOnly.kStabilityRange?.physicalPositiveK).toMatch(/sin rango estable|inestable.*K\s*>\s*0/i);

    // 4) Estable en intervalo negativo acotado (-5 < K < -1): s^3 + 3s^2 + 2s + (-K - 1) -> 6 - (-K-1) > 0 => K > -7 y -K-1 > 0 => K < -1
    const negBounded = evaluateRouth([linear(1), linear(3), linear(2), linear(-1, -1)]);
    expect(negBounded.kStabilityRange?.analytical).toMatch(/-7\s*<\s*K\s*<\s*-1/);
    expect(negBounded.kStabilityRange?.physicalPositiveK).toMatch(/sin rango estable|inestable.*K\s*>\s*0/i);

    // 5) Estable para todo K (coeficiente con K no anula ni cambia signo en 1.ª col): s + (K^0)... -> (1)s^2 + (2)s + (1) pero con K en s^1 que cancela?
    // Mejor: K aparece en q(s) con coeficiente de signo opuesto fijo en otro término: s^3 - 2s^2 + 4s + K = 0
    const fixedNeg = evaluateRouth([linear(1), linear(-2), linear(4), linear(0, 1)]);
    expect(fixedNeg.necessaryConditions.sameSign).toBe(false);
    expect(fixedNeg.minInstabilityRange).toBeDefined();

    // 6) Caso especial 1 estructural en K: s^4 + s^3 + 3s^2 + 3s + K = 0 (fila s^2 es [0, K])
    const structuralEps = evaluateRouth([linear(1), linear(1), linear(3), linear(3), linear(0, 1)]);
    expect(structuralEps.specialCaseBanners.some((b) => b.type === 'first-col-zero')).toBe(true);
    expect(structuralEps.minInstabilityRange).toBeDefined();
    expect(structuralEps.minInstabilityRange!.physicalMinRhpPoles).toBe(2);

    // 7) Caso especial 2 estructural en K: (s^2 + 1)(s + K) = s^3 + K s^2 + s + K = 0 -> fila s^1 idénticamente 0!
    const structuralZeroRow = evaluateRouth([
      linear(1),
      linear(0, 1),
      linear(1),
      linear(0, 1),
    ]);
    expect(structuralZeroRow.specialCaseBanners.some((b) => b.type === 'all-zero-row')).toBe(true);

    // 8) Coeficiente principal dependiente de K (como CT-01: (1+K)s + 1 + 0,1K): estable para K > -1 (físico K > 0)
    const ct01 = evaluateRouth([linear(1, 1), linear(1, 0.1)]);
    expect(ct01.kStabilityRange?.analytical).toMatch(/K\s*<\s*-10|K\s*>\s*-1/);
    expect(ct01.kStabilityRange?.physicalPositiveK).toMatch(/K\s*>\s*0/);

    // 9) Coeficiente constante con 2 intervalos estables separados o K en varias potencias: (s+1)(s^2+K*s+4) = s^3 + (K+1)s^2 + (K+4)s + 4
    const multiK = evaluateRouth([linear(1), linear(1, 1), linear(4, 1), linear(4)]);
    expect(multiK.kStabilityRange?.physicalPositiveK).toMatch(/K\s*>\s*0/);

    // 10) Rango estable analítico K < 5 -> intersección física 0 < K < 5 con K_crit = 5
    const upperOnly = evaluateRouth([linear(1), linear(2), linear(5, -1)]);
    expect(upperOnly.kStabilityRange?.analytical).toMatch(/K\s*<\s*5/);
    expect(upperOnly.kStabilityRange?.physicalPositiveK).toMatch(/0\s*<\s*K\s*<\s*5/);
    expect(upperOnly.kStabilityRange?.kCritical).toBeCloseTo(5, 6);

    // 11) Caso especial 2 estructural en grado 5: (s^4 + 2s^2 + 1)(s + K) = s^5 + Ks^4 + 2s^3 + 2Ks^2 + s + K
    const deg5ZeroRow = evaluateRouth([
      linear(1),
      linear(0, 1),
      linear(2),
      linear(0, 2),
      linear(1),
      linear(0, 1),
    ]);
    expect(deg5ZeroRow.specialCaseBanners.some((b) => b.type === 'all-zero-row')).toBe(true);
    for (const banner of deg5ZeroRow.specialCaseBanners) {
      if (banner.auxiliaryPolyLatex) assertValidKatex(banner.auxiliaryPolyLatex);
      if (banner.auxiliaryDerivLatex) assertValidKatex(banner.auxiliaryDerivLatex);
    }

    // 12) Invocación directa de buildParametricRouthTable y analyzeParametricKIntervals sin puntos críticos reales
    const directParam = buildParametricRouthTable([linear(1), linear(2), linear(1, 1)]);
    expect(directParam.rows).toHaveLength(3);
    const noCritAnalysis = analyzeParametricKIntervals(
      [linear(1), linear(2), linear(1)],
      [constantRational(1), constantRational(2), { num: [1, 0, 1], den: [1] }],
      false
    );
    expect(noCritAnalysis.kStabilityRange.analytical).toContain('Todo K');
    expect(noCritAnalysis.kStabilityRange.physicalPositiveK).toMatch(/K\s*>\s*0/);
    expect(noCritAnalysis.regionHalfLines[0]?.conditionLatex).toBe('K \\in \\mathbb{R}');

    // 13) Casos especiales estructurales en fila s^{n-1}: q(s) = s^2 + K, q(s) = s^3 + Ks y q(s) = s^4 + 2s^2 + s + K
    const harmonicK = evaluateRouth([linear(1), linear(0), linear(0, 1)]);
    expect(harmonicK.rows[1]?.replacedWithAuxDerivative).toBe(true);
    expect(harmonicK.specialCaseBanners[0]?.type).toBe('all-zero-row');
    assertValidKatex(harmonicK.specialCaseBanners[0]!.auxiliaryPolyLatex!);
    assertValidKatex(harmonicK.specialCaseBanners[0]!.auxiliaryDerivLatex!);

    const oddZeroRowK = evaluateRouth([linear(1), linear(0), linear(0, 1), linear(0)]);
    expect(oddZeroRowK.rows[1]?.replacedWithAuxDerivative).toBe(true);
    assertValidKatex(oddZeroRowK.specialCaseBanners[0]!.auxiliaryPolyLatex!);
    assertValidKatex(oddZeroRowK.specialCaseBanners[0]!.auxiliaryDerivLatex!);

    const row1EpsK = evaluateRouth([linear(1), linear(0), linear(2), linear(1), linear(0, 1)]);
    expect(row1EpsK.rows[1]?.replacedWithEpsilon).toBe(true);
    expect(row1EpsK.specialCaseBanners[0]?.type).toBe('first-col-zero');
  });
});
