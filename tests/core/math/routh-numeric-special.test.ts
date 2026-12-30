import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { linear } from '../../../src/core/math/polynomial/parametric';
import { evaluateAxisShift, evaluateRouth } from '../../../src/core/math/routh';
import { evaluateNecessaryConditions } from '../../../src/core/math/routh/necessaryConditions';
import { buildNumericRouthTable } from '../../../src/core/math/routh/tableBuilder';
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

describe('Motor Routh-Hurwitz numérico, condiciones necesarias, casos especiales y desplazamiento (RF-12, RF-14, RF-15)', () => {
  it('TC-MA06-01 (RF-12): evalúa las 3 condiciones necesarias (completo positivo vs. negativo vs. término faltante)', () => {
    // Polinomio completo y con todos los coeficientes del mismo signo (positivo)
    const ok = evaluateNecessaryConditions([linear(1), linear(6), linear(11), linear(6)]);
    expect(ok.allReal).toBe(true);
    expect(ok.sameSign).toBe(true);
    expect(ok.complete).toBe(true);
    expect(ok.preliminaryVerdict).toBe('pass');
    expect(ok.summary).toMatch(/cumplen las 3 condiciones necesarias/i);

    // Todos negativos -> mismo signo válido y completo
    const allNeg = evaluateNecessaryConditions([linear(-1), linear(-3), linear(-2)]);
    expect(allNeg.sameSign).toBe(true);
    expect(allNeg.complete).toBe(true);

    // Coeficiente de signo opuesto -> inestable detectado antes de armar la tabla
    const negCoeff = evaluateNecessaryConditions([linear(1), linear(-2), linear(5), linear(1)]);
    expect(negCoeff.allReal).toBe(true);
    expect(negCoeff.sameSign).toBe(false);
    expect(negCoeff.complete).toBe(true);
    expect(negCoeff.preliminaryVerdict).toBe('unstable-sign-mismatch');
    expect(negCoeff.summary).toMatch(/inestable/i);

    // Término faltante (coeficiente nulo) -> en el mejor de los casos, marginalmente estable
    const missingTerm = evaluateNecessaryConditions([linear(1), linear(0), linear(4), linear(2)]);
    expect(missingTerm.allReal).toBe(true);
    expect(missingTerm.sameSign).toBe(true);
    expect(missingTerm.complete).toBe(false);
    expect(missingTerm.preliminaryVerdict).toBe('marginally-or-unstable-missing-terms');
    expect(missingTerm.summary).toMatch(/mejor de los casos.*marginalmente estable/i);

    // Faltan términos Y además hay cambio de signo -> inestable prioritario
    const bothBad = evaluateNecessaryConditions([linear(1), linear(0), linear(-4), linear(2)]);
    expect(bothBad.sameSign).toBe(false);
    expect(bothBad.complete).toBe(false);
    expect(bothBad.preliminaryVerdict).toBe('unstable-sign-mismatch');
    expect(bothBad.summary).toMatch(/signos? opuestos?|inestable/i);
  });

  it('TC-MA06-03a (RF-14, CT-07 8a): resuelve Caso Especial 1 (ε -> 0+) en s^4+s^3+3s^2+3s+10=0 -> 2 cambios, inestable', () => {
    const res = evaluateRouth([1, 1, 3, 3, 10], { decimals: 3, semanticColors: true });

    expect(res.necessaryConditions.allReal).toBe(true);
    expect(res.necessaryConditions.sameSign).toBe(true);
    expect(res.necessaryConditions.complete).toBe(true);
    expect(res.rows.map((r) => r.power)).toEqual([4, 3, 2, 1, 0]);
    expect(res.rows[2]?.replacedWithEpsilon).toBe(true);
    expect(res.rows[2]?.cells[0]?.latex).toContain('\\varepsilon');
    expect(res.rows[3]?.cells[0]?.latex).toContain('\\varepsilon');
    expect(res.rows[3]?.cells[0]?.formulaLatex).toBeTruthy();
    expect(res.rows[3]?.cells[0]?.crossRefs).toBeDefined();

    expect(res.specialCaseBanners).toHaveLength(1);
    expect(res.specialCaseBanners[0]?.type).toBe('first-col-zero');
    expect(res.specialCaseBanners[0]?.rowPower).toBe(2);
    expect(res.specialCaseBanners[0]?.conclusion).toMatch(/\\?ε|épsilon|límite/i);

    expect(res.signChanges).toBe(2);
    expect(res.stabilityVerdict).toBe('unstable');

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

  it('TC-MA06-03b (RF-14, CT-07 8c, SRS Sec. 7): resuelve doble fila nula en s^6+s^5+3s^4+2s^3+3s^2+s+1=0 -> 2 banners, polos dobles ±j, INESTABLE', () => {
    const res = evaluateRouth([1, 1, 3, 2, 3, 1, 1], { decimals: 3 });

    expect(res.rows.map((r) => r.power)).toEqual([6, 5, 4, 3, 2, 1, 0]);
    expect(res.rows[3]?.replacedWithAuxDerivative).toBe(true);
    expect(res.rows[5]?.replacedWithAuxDerivative).toBe(true);
    expect(res.signChanges).toBe(0);
    // Corrección de cátedra obligatoria (SRS Sec. 7): 0 cambios pero polos dobles en ±j => INESTABLE
    expect(res.stabilityVerdict).toBe('unstable');

    const allZeroBanners = res.specialCaseBanners.filter((b) => b.type === 'all-zero-row');
    expect(allZeroBanners).toHaveLength(2);
    expect(allZeroBanners.map((b) => b.rowPower)).toEqual([3, 1]);

    // Primera ecuación auxiliar A_1(s) = s^4 + 2s^2 + 1 -> polos dobles en ±j
    const firstBanner = allZeroBanners[0]!;
    expect(firstBanner.auxiliaryPolyLatex).toContain('s^4');
    expect(firstBanner.auxiliaryDerivLatex).toContain('s^3');
    expect(firstBanner.auxiliaryRoots).toBeDefined();
    expect(
      firstBanner.auxiliaryRoots!.some(
        (r) =>
          Math.abs(r.value.re) <= 1e-6 &&
          Math.abs(Math.abs(r.value.im) - 1) <= 1e-6 &&
          r.multiplicity === 2
      )
    ).toBe(true);
    expect(firstBanner.conclusion).toMatch(/inestable/i);
    expect(firstBanner.conclusion).toMatch(/no garantiza estabilidad/i);

    // Segunda ecuación auxiliar A_2(s) = s^2 + 1 -> derivada 2s
    const secondBanner = allZeroBanners[1]!;
    expect(secondBanner.auxiliaryPolyLatex).toContain('s^2');
    expect(secondBanner.auxiliaryDerivLatex).toContain('2s');
    expect(secondBanner.conclusion).toMatch(/no garantiza estabilidad/i);

    for (const banner of allZeroBanners) {
      assertValidKatex(banner.auxiliaryPolyLatex!);
      assertValidKatex(banner.auxiliaryDerivLatex!);
    }
    expect(res.steps.some((s) => s.alertIds?.includes('routh-all-zero-row'))).toBe(true);
  });

  it('TC-MA06-03c (RF-14): clasifica marginalmente estable ante raíces simples en ±jω y cubre estable, polo simple en origen y auxiliar con polo en SPD', () => {
    // 1) Marginalmente estable: (s + 1)(s^2 + 4) = s^3 + s^2 + 4s + 4 -> ±j2 simples, 0 cambios
    const marginal = evaluateRouth([1, 1, 4, 4]);
    expect(marginal.signChanges).toBe(0);
    expect(marginal.stabilityVerdict).toBe('marginally-stable');
    expect(marginal.specialCaseBanners).toHaveLength(1);
    expect(marginal.specialCaseBanners[0]?.type).toBe('all-zero-row');
    expect(marginal.specialCaseBanners[0]?.rowPower).toBe(1);
    expect(
      marginal.specialCaseBanners[0]?.auxiliaryRoots?.every(
        (r) => Math.abs(r.value.re) <= 1e-6 && r.multiplicity === 1
      )
    ).toBe(true);

    // 2) Sistema estrictamente estable (sin casos especiales): (s+1)(s+2)(s+3) = s^3+6s^2+11s+6
    const stable = evaluateRouth([1, 6, 11, 6]);
    expect(stable.signChanges).toBe(0);
    expect(stable.stabilityVerdict).toBe('stable');
    expect(stable.specialCaseBanners).toHaveLength(0);

    // 3) Grado 1 estable e inestable y polo simple en origen s(s+1) = s^2 + s
    expect(evaluateRouth([2, 5]).stabilityVerdict).toBe('stable');
    expect(evaluateRouth([2, -5]).stabilityVerdict).toBe('unstable');
    expect(evaluateRouth([2, -5]).signChanges).toBe(1);
    const originSimple = evaluateRouth([1, 1, 0]);
    expect(originSimple.stabilityVerdict).toBe('marginally-stable');
    expect(originSimple.signChanges).toBe(0);

    // 4) Fila completa de ceros con raíces simétricas en SPD/SPI: (s+2)(s^2 - 1) = s^3 + 2s^2 - s - 2
    const rhpAux = evaluateRouth([1, 2, -1, -2]);
    expect(rhpAux.stabilityVerdict).toBe('unstable');
    expect(rhpAux.signChanges).toBe(1);
    expect(rhpAux.specialCaseBanners[0]?.type).toBe('all-zero-row');
    expect(rhpAux.specialCaseBanners[0]?.conclusion).toMatch(/semiplano derecho|inestable/i);

    // 5) Fila completa de ceros seguida de otra fila con cero inicial (grado 5: s^5 + s^4 + 2s^3 + 2s^2 + s + 1 = (s+1)(s^2+1)^2)
    const deg5DoubleJw = evaluateRouth([1, 1, 2, 2, 1, 1]);
    expect(deg5DoubleJw.signChanges).toBe(0);
    expect(deg5DoubleJw.stabilityVerdict).toBe('unstable');

    // 6) Grado 1 con polo en origen: q(s) = s
    const deg1Origin = evaluateRouth([1, 0]);
    expect(deg1Origin.stabilityVerdict).toBe('marginally-stable');

    // 7) Caso Especial 1 en fila s^{n-1} (a_{n-1} = 0 pero fila no nula): q(s) = s^3 + 2s + 1
    const firstRowZero = evaluateRouth([1, 0, 2, 1]);
    expect(firstRowZero.necessaryConditions.complete).toBe(false);
    expect(firstRowZero.rows[1]?.replacedWithEpsilon).toBe(true);
    expect(firstRowZero.specialCaseBanners[0]?.type).toBe('first-col-zero');
    expect(firstRowZero.specialCaseBanners[0]?.rowPower).toBe(2);
    expect(firstRowZero.signChanges).toBe(2);
    expect(firstRowZero.stabilityVerdict).toBe('unstable');

    // 8) Polinomio paramétrico sin K simbólica (formato de presets TP6-Ej4 / TP6-Ej8c)
    const paramNoK = evaluateRouth([linear(1), linear(6), linear(11), linear(6)]);
    expect(paramNoK.stabilityVerdict).toBe('stable');
    expect(paramNoK.signChanges).toBe(0);

    // 9) Invocación directa de buildNumericRouthTable con opciones por defecto
    const directTable = buildNumericRouthTable([1, 3, 2]);
    expect(directTable.stabilityVerdict).toBe('stable');
  });

  it('TC-MA06-04 (RF-15, CT-05): desplazamiento de eje s = r - 1 en 5s^3+4s^2+5s+1=0 -> 5r^3-11r^2+12r-5, 3 polos en (-1, 0)', () => {
    const shift = evaluateAxisShift([5, 4, 5, 1], 1, { decimals: 3, semanticColors: true });

    expect(shift.sigma).toBe(1);
    expect(shift.shiftedPoly).toEqual([5, -11, 12, -5]);
    expect(shift.shiftedPolyLatex).toContain('5r^3');
    expect(shift.shiftedPolyLatex).toContain('11r^2');
    expect(shift.shiftedTable.signChanges).toBe(3);
    expect(shift.polesBetweenMinusSigmaAndZero).toBe(3);
    expect(shift.polesLeftOfMinusSigma).toBe(0);
    assertValidKatex(shift.shiftedPolyLatex);

    // Integrado vía evaluateRouth(..., { axisShiftSigma: 1 })
    const full = evaluateRouth([5, 4, 5, 1], { axisShiftSigma: 1, decimals: 3 });
    expect(full.stabilityVerdict).toBe('stable');
    expect(full.axisShift?.shiftedPoly).toEqual([5, -11, 12, -5]);
    expect(full.axisShift?.polesBetweenMinusSigmaAndZero).toBe(3);
    expect(full.axisShift?.polesLeftOfMinusSigma).toBe(0);
    expect(full.steps.some((s) => s.id === 'routh-step-axis-shift')).toBe(true);
    for (const step of full.steps) {
      for (const block of step.latexBlocks) {
        assertValidKatex(block);
      }
    }

    // Caso con polos a ambos lados del eje desplazado: (s+0,5)(s+2)(s+3) = s^3 + 5,5s^2 + 8,5s + 3, eje en -1
    const split = evaluateAxisShift([1, 5.5, 8.5, 3], 1);
    expect(split.polesBetweenMinusSigmaAndZero).toBe(1);
    expect(split.polesLeftOfMinusSigma).toBe(2);

    // Caso con polo exactamente sobre el eje desplazado Re(s) = -1: (s+1)(s+3) = s^2 + 4s + 3 -> r^2 + 2r
    const onAxis = evaluateAxisShift([1, 4, 3], 1);
    expect(onAxis.shiftedPoly).toEqual([1, 2, 0]);
    expect(onAxis.polesBetweenMinusSigmaAndZero).toBe(0);
    expect(onAxis.polesLeftOfMinusSigma).toBe(1);

    // Polos en eje imaginario original s^2 + 4 = 0 desplazados a Re(s) = -1: no quedan en (-1, 0) ni en (-∞, -1)
    const origImagAxis = evaluateAxisShift([1, 0, 4], 1);
    expect(origImagAxis.polesBetweenMinusSigmaAndZero).toBe(0);
    expect(origImagAxis.polesLeftOfMinusSigma).toBe(0);
  });

  it('TC-MA06-05 (SEC-04): rechaza grado 0, grado > 8, coeficientes no finitos y σ <= 0 con MathParserError', () => {
    expect(() => evaluateRouth([5])).toThrow(MathParserError);
    expect(() => evaluateRouth([0, 0])).toThrow(MathParserError);
    expect(() => evaluateRouth([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toThrow(MathParserError);
    expect(() => evaluateRouth([1, Number.NaN, 2])).toThrow(MathParserError);
    expect(() => evaluateRouth([1, Number.POSITIVE_INFINITY, 2])).toThrow(MathParserError);

    // Polinomio paramétrico inválido
    expect(() => evaluateRouth([linear(5, 0)])).toThrow(MathParserError);
    expect(() =>
      evaluateRouth([
        linear(1),
        linear(1),
        linear(1),
        linear(1),
        linear(1),
        linear(1),
        linear(1),
        linear(1),
        linear(1),
        linear(1),
      ])
    ).toThrow(MathParserError);

    // Desplazamiento de eje con σ <= 0 o no finito o sobre polinomio paramétrico
    expect(() => evaluateAxisShift([5, 4, 5, 1], 0)).toThrow(MathParserError);
    expect(() => evaluateAxisShift([5, 4, 5, 1], -2)).toThrow(MathParserError);
    expect(() => evaluateAxisShift([5, 4, 5, 1], Number.NaN)).toThrow(MathParserError);
    expect(() =>
      evaluateRouth([linear(1), linear(6), linear(12), linear(0, 1)], { axisShiftSigma: 1 })
    ).toThrow(MathParserError);
  });

  it('regresión AUD-MA-02 / AUD-MA-01: expone firstColLimitSign en TP6-Ej8a (Caso 1 ε→0⁺) y regionHalfLines en modo paramétrico', () => {
    const ej8a = evaluateRouth([1, 1, 3, 3, 10], { decimals: 3 });
    expect(ej8a.signChanges).toBe(2);
    expect(ej8a.rows.map((r) => r.firstColLimitSign)).toEqual([1, 1, 1, -1, 1]);
    expect(ej8a.rows[3]?.power).toBe(1);
    expect(ej8a.rows[3]?.numericFirstCol).toBeUndefined();
    expect(ej8a.rows[3]?.firstColLimitSign).toBe(-1);

    // CT-04 paramétrico expone regionHalfLines directamente desde evaluateRouth sin recomputar
    const ct04 = evaluateRouth([linear(1), linear(6), linear(12), linear(0, 1)], { decimals: 2 });
    expect(ct04.regionHalfLines).toBeDefined();
    expect(ct04.regionHalfLines!.length).toBeGreaterThanOrEqual(2);
  });
});
