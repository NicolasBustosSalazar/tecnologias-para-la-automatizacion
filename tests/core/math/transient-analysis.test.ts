import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { computeSystemRadiography } from '../../../src/core/math/radiography';
import { linear } from '../../../src/core/math/polynomial/parametric';
import {
  DAMPING_REGIME_TABLE,
  analyzeNonSecondOrderSystem,
  analyzeSecondOrderSystem,
  analyzeTransientResponse,
  classifyDampingRegime,
  detectDisplacedPoles,
  measureNumericalStepMetrics,
  type TransientAnalysisOutput,
} from '../../../src/core/math/transient';
import { MathParserError, type NumericRationalFunction } from '../../../src/core/math/types';
import { getHelpTopic } from '../../../src/data/helpTopics';
import { getPresetById } from '../../../src/data/presetsCatalog';

function assertValidKatexStrict(latex: string): void {
  expect(() =>
    katex.renderToString(latex, {
      throwOnError: true,
      trust: false,
      strict: 'error',
    })
  ).not.toThrow();
}

function assertStepsAndFiniteness(res: TransientAnalysisOutput): void {
  expect(Number.isFinite(res.yFinal)).toBe(true);
  expect(Number.isFinite(res.metrics.tr)).toBe(true);
  expect(Number.isFinite(res.metrics.tc)).toBe(true);
  expect(Number.isFinite(res.metrics.spPercent)).toBe(true);
  expect(res.samples.length).toBeGreaterThanOrEqual(10);
  for (const sample of res.samples) {
    expect(Number.isFinite(sample.t)).toBe(true);
    expect(Number.isFinite(sample.y)).toBe(true);
  }
  expect(res.steps.length).toBeGreaterThanOrEqual(1);
  for (const step of res.steps) {
    expect(step.helpTopicId).toBeTruthy();
    expect(getHelpTopic(step.helpTopicId!)).toBeDefined();
    for (const block of step.latexBlocks) {
      assertValidKatexStrict(block);
    }
  }
}

describe('Respuesta Transitoria — 2.º orden, métricas sobre y(∞) y orden > 2 (RF-21..RF-23, CT-09, CT-10, SUP-01, SUP-02)', () => {
  it('TC-MA10-01 (RF-21, CT-09, RNF-02, SRS Sec. 2.3): TP5-Ej7 K=22 por doble método paralelo, polos desplazados e inviabilidad t_{s5%}', () => {
    const preset = getPresetById('TP5-Ej7');
    const radio = computeSystemRadiography({
      mode: 'G_and_H',
      G: preset.project.G!,
      H: preset.project.H!,
      gainK: 22,
    });

    const res = analyzeTransientResponse(
      {
        closedLoopP: radio.closedLoopPEvaluated!,
        openLoopGH: radio.openLoopGH,
        gainK: 22,
      },
      { decimals: 3, semanticColors: true }
    );

    const expectedWn = Math.sqrt(32); // 5.656854249492381
    const expectedZeta = 8 / (2 * expectedWn); // 0.7071067811865476
    const expectedPhiRad = Math.PI / 4;
    const expectedSpPercent = Math.exp((-expectedZeta * Math.PI) / Math.sqrt(1 - expectedZeta ** 2)) * 100;

    expect(res.order).toBe(2);
    expect(res.mode).toBe('exact-2nd-order');
    expect(res.isStable).toBe(true);
    expect(res.stabilityKind).toBe('stable');
    expect(res.yFinal).toBeCloseTo(22 / 32, 6); // 0.6875

    // Polos en -4 ± j4
    expect(res.closedLoopPoles).toHaveLength(2);
    expect(res.closedLoopPoles[0]!.value.re).toBeCloseTo(-4, 6);
    expect(Math.abs(res.closedLoopPoles[0]!.value.im)).toBeCloseTo(4, 6);

    // Parámetros del sistema exactos (RNF-02 <= 1e-6)
    expect(res.systemParams).toBeDefined();
    expect(res.systemParams!.wn).toBeCloseTo(expectedWn, 6);
    expect(res.systemParams!.zeta).toBeCloseTo(expectedZeta, 6);
    expect(res.systemParams!.phiRad).toBeCloseTo(expectedPhiRad, 6);
    expect(res.systemParams!.phiDeg).toBeCloseTo(45, 6);
    expect(res.systemParams!.wd).toBeCloseTo(4, 6);
    expect(res.systemParams!.regime).toBe('Subamortiguado');

    // Coincidencia entre Pitágoras e igualación a forma estándar <= 1e-12
    expect(res.dualMethod).toBeDefined();
    expect(res.dualMethod!.maxDiff).toBeLessThanOrEqual(1e-12);
    expect(res.dualMethod!.graphical.wn).toBeCloseTo(expectedWn, 10);
    expect(res.dualMethod!.standardForm.wn).toBeCloseTo(expectedWn, 10);

    // Sobrepico y alertas obligatorias (SRS Sec. 2.3)
    expect(res.metrics.spPercent).toBeCloseTo(expectedSpPercent, 6); // 4.321392%
    expect(res.metrics.tr).toBeCloseTo(res.metrics.tc / 2, 10);
    expect(res.alerts).toContain('displaced-poles');
    expect(res.alerts).toContain('ts5-not-viable');
    expect(res.alerts).not.toContain('ts2-not-viable');
    expect(res.alerts).not.toContain('ts1-not-viable');

    // Evaluación de rango óptimo (0,4 < ζ < 0,8) y umbral práctico ζ = 0,69
    expect(res.dampingEvaluation?.inOptimalRange).toBe(true);
    expect(res.dampingEvaluation?.abovePracticalThreshold).toBe(true);
    expect(DAMPING_REGIME_TABLE).toHaveLength(5);
    const overdampedRow = DAMPING_REGIME_TABLE.find((row) => row.key === 'overdamped')!;
    expect(overdampedRow.formulaLatex).not.toContain('j');
    expect(overdampedRow.formulaLatex).toContain('\\sqrt{\\zeta^2 - 1}');

    assertStepsAndFiniteness(res);
  });

  it('TC-MA10-02 (RF-22, CT-10, SUP-01, RNF-02): TP8-Ej2 K=20 con y(∞)=2,727273, bandas fijas, t_{sx%} configurable y alerta S_p% < 1%', () => {
    const preset = getPresetById('TP8-Ej2');
    const radio = computeSystemRadiography({
      mode: 'G_and_H',
      G: preset.project.G!,
      H: preset.project.H!,
      gainK: 20,
    });

    const res = analyzeTransientResponse(
      {
        closedLoopP: radio.closedLoopPEvaluated!,
        openLoopGH: radio.openLoopGH,
        gainK: 20,
      },
      { customBandPercent: 0.5, decimals: 3 }
    );

    const expectedYFinal = 60 / 22; // 2.727272727272727
    const expectedWn = Math.sqrt(22); // 4.69041575982343
    const expectedZeta = 4 / expectedWn; // 0.8528028654224418
    const expectedWd = Math.sqrt(6);
    const expectedPhi = Math.acos(expectedZeta);
    const expectedTc = (Math.PI - expectedPhi) / expectedWd; // 1.058230804556956
    const expectedTr = expectedTc / 2; // 0.529115402278478
    const expectedTp = Math.PI / expectedWd; // 1.282549830161864
    const expectedSpPercent = Math.exp((-expectedZeta * Math.PI) / Math.sqrt(1 - expectedZeta ** 2)) * 100; // 0.591538%
    const expectedT = 1 / 4; // 0.25
    const expectedTsCustom = Math.log(0.005) / (-expectedZeta * expectedWn);

    expect(res.order).toBe(2);
    expect(res.mode).toBe('exact-2nd-order');
    expect(res.yFinal).toBeCloseTo(expectedYFinal, 6);
    expect(res.systemParams!.wn).toBeCloseTo(expectedWn, 6);
    expect(res.systemParams!.zeta).toBeCloseTo(expectedZeta, 6);
    expect(res.metrics.tc).toBeCloseTo(expectedTc, 6);
    expect(res.metrics.tr).toBeCloseTo(expectedTr, 6);
    expect(res.metrics.tp).toBeCloseTo(expectedTp, 6);
    expect(res.metrics.spPercent).toBeCloseTo(expectedSpPercent, 6);
    expect(res.metrics.T).toBeCloseTo(expectedT, 6);
    expect(res.metrics.ts5).toBeCloseTo(0.75, 6);
    expect(res.metrics.ts2).toBeCloseTo(1.0, 6);
    expect(res.metrics.ts1).toBeCloseTo(1.15, 6);
    expect(res.metrics.tsCustom).toBeDefined();
    expect(res.metrics.tsCustom!.bandPercent).toBe(0.5);
    expect(res.metrics.tsCustom!.value).toBeCloseTo(expectedTsCustom, 6);

    // Alerta de polos desplazados y de todas las bandas fijas (S_p% < 1%)
    expect(res.alerts).toContain('displaced-poles');
    expect(res.alerts).toContain('ts5-not-viable');
    expect(res.alerts).toContain('ts2-not-viable');
    expect(res.alerts).toContain('ts1-not-viable');
    expect(res.dampingEvaluation?.inOptimalRange).toBe(false);
    expect(res.dampingEvaluation?.abovePracticalThreshold).toBe(true);

    // Contraste: TP7-Ej1b (polo abierto en el origen s(s+4)) NO dispara displaced-poles
    const tp7 = getPresetById('TP7-Ej1b');
    const radioTp7 = computeSystemRadiography({
      mode: 'G_and_H',
      G: tp7.project.G!,
      H: tp7.project.H!,
      gainK: 5,
    });
    const resTp7 = analyzeTransientResponse({
      closedLoopP: radioTp7.closedLoopPEvaluated!,
      openLoopGH: radioTp7.openLoopGH,
      gainK: 5,
    });
    expect(resTp7.alerts).not.toContain('displaced-poles');
    expect(resTp7.yFinal).toBeCloseTo(1, 6);

    // Detección alternativa de polos desplazados vía characteristicPoly sin openLoopGH ni gainK
    const resViaQ = analyzeTransientResponse({
      closedLoopP: { num: [22], den: [1, 8, 32] },
      characteristicPoly: [linear(1), linear(8), linear(10, 1)],
    });
    expect(resViaQ.alerts).toContain('displaced-poles');
    expect(detectDisplacedPoles({ characteristicPoly: [linear(1), linear(4), linear(0, 1)] })).toBe(false);
    expect(detectDisplacedPoles({})).toBe(false);

    assertStepsAndFiniteness(res);
    assertStepsAndFiniteness(resTp7);
    assertStepsAndFiniteness(resViaQ);
  });

  it('TC-MA10-03 (RF-23, SUP-01, SUP-02): política para orden > 2 (dominante, no dominante y cero cercano)', () => {
    // (a) Orden 3 dominante: polos -1 ± j y -10 -> cociente 10 >= 5, conservando y(∞) = P(0) = 2,5
    // Denominador: (s + 10)(s^2 + 2s + 2) = s^3 + 12s^2 + 22s + 20
    const dominantP: NumericRationalFunction = {
      num: [50],
      den: [1, 12, 22, 20],
    };
    const resDom = analyzeTransientResponse({ closedLoopP: dominantP }, { customBandPercent: 0.5 });
    expect(resDom.order).toBe(3);
    expect(resDom.mode).toBe('dominant-poles-approx');
    expect(resDom.dominanceRatio).toBeCloseTo(10, 6);
    expect(resDom.yFinal).toBeCloseTo(2.5, 6);
    expect(resDom.alerts).not.toContain('non-dominant');
    expect(resDom.systemParams).toBeDefined();
    expect(resDom.systemParams!.wn).toBeCloseTo(Math.SQRT2, 6);
    expect(resDom.systemParams!.zeta).toBeCloseTo(Math.SQRT1_2, 6);
    expect(resDom.higherOrderDetail?.canApproximate).toBe(true);
    expect(resDom.higherOrderDetail?.reducedSecondOrderP?.num[0]).toBeCloseTo(5, 6); // y(∞)*c = 2.5*2 = 5
    expect(resDom.steps[0]!.title).toContain('Aproximación por Polos Dominantes');
    assertStepsAndFiniteness(resDom);

    // (b) Orden 3 NO dominante: polos -1 ± j y -2 -> cociente 2 < 5 -> medición numérica sobre y(t)
    // Denominador: (s + 2)(s^2 + 2s + 2) = s^3 + 4s^2 + 6s + 4; P(0) = 1
    // Solución exacta: y(t) = 1 - e^{-2t} - 2 e^{-t} sin(t)
    const nonDomP: NumericRationalFunction = {
      num: [4],
      den: [1, 4, 6, 4],
    };
    const resNonDom = analyzeTransientResponse({ closedLoopP: nonDomP }, { customBandPercent: 0.5 });
    expect(resNonDom.order).toBe(3);
    expect(resNonDom.mode).toBe('numerical-higher-order');
    expect(resNonDom.dominanceRatio).toBeCloseTo(2, 6);
    expect(resNonDom.alerts).toContain('non-dominant');
    expect(resNonDom.systemParams).toBeUndefined(); // Fórmulas cerradas de 2.º orden bloqueadas
    expect(resNonDom.yFinal).toBeCloseTo(1, 6);
    expect(resNonDom.metrics.tr).toBeCloseTo(resNonDom.metrics.tc / 2, 10); // SUP-01
    expect(resNonDom.metrics.tp).toBeDefined();
    expect(resNonDom.metrics.spPercent).toBeGreaterThan(2.7);
    expect(resNonDom.metrics.spPercent).toBeLessThan(2.8);
    expect(resNonDom.metrics.tsCustom?.bandPercent).toBe(0.5);
    // Verifica que y(t_c) = y(∞) = 1 y el pico coincide con la solución exacta y(t) = 1 - e^{-2t} - 2e^{-t}sin(t)
    const evalExact = (t: number): number => 1 - Math.exp(-2 * t) - 2 * Math.exp(-t) * Math.sin(t);
    expect(evalExact(resNonDom.metrics.tc)).toBeCloseTo(1, 5);
    expect(evalExact(resNonDom.metrics.tp!)).toBeCloseTo(1 + resNonDom.metrics.spPercent / 100, 6);
    expect(resNonDom.metrics.spPercent).toBeCloseTo((evalExact(resNonDom.metrics.tp!) - 1) * 100, 6);
    assertStepsAndFiniteness(resNonDom);

    // (c) Orden 3 con cociente 10 >= 5 PERO cero cercano en s = -3 (|Re(z)| = 3 < 5*1 = 5, SUP-02)
    const closeZeroP: NumericRationalFunction = {
      num: [20, 60], // 20(s + 3)
      den: [3, 36, 66, 60], // 3(s + 10)(s^2 + 2s + 2) -> P(0) = 1
    };
    const resCloseZero = analyzeTransientResponse({ closedLoopP: closeZeroP });
    expect(resCloseZero.order).toBe(3);
    expect(resCloseZero.mode).toBe('numerical-higher-order');
    expect(resCloseZero.dominanceRatio).toBeCloseTo(10, 6);
    expect(resCloseZero.alerts).toContain('non-dominant');
    expect(resCloseZero.systemParams).toBeUndefined();
    expect(resCloseZero.higherOrderDetail?.closeZeros).toHaveLength(1);
    expect(resCloseZero.metrics.tr).toBeCloseTo(resCloseZero.metrics.tc / 2, 10);
    assertStepsAndFiniteness(resCloseZero);

    // (d) Orden 3 con cero lejano en s = -8 (|Re(z)| = 8 >= 5*1) -> SÍ permite aproximación
    const farZeroP: NumericRationalFunction = {
      num: [2.5, 20], // 2.5(s + 8)
      den: [1, 12, 22, 20], // (s + 10)(s^2 + 2s + 2) -> P(0) = 1
    };
    const resFarZero = analyzeTransientResponse({ closedLoopP: farZeroP });
    expect(resFarZero.mode).toBe('dominant-poles-approx');
    expect(resFarZero.yFinal).toBeCloseTo(1, 6);
    assertStepsAndFiniteness(resFarZero);

    // (e) Orden 3 con polo más cercano real simple, siguientes complejos conjugados (-1 y -2 ± j3) y un cero en -2
    //     No forma un par cuadrático dominante real -> modo numérico
    // (s + 1)(s^2 + 4s + 13) = s^3 + 5s^2 + 17s + 13
    const realFirstP: NumericRationalFunction = {
      num: [6.5, 13], // 6,5(s + 2) -> P(0) = 1
      den: [1, 5, 17, 13],
    };
    const resRealFirst = analyzeTransientResponse({ closedLoopP: realFirstP });
    expect(resRealFirst.mode).toBe('numerical-higher-order');
    expect(resRealFirst.alerts).toContain('non-dominant');
    expect(resRealFirst.higherOrderDetail?.dominantPoles).toHaveLength(1);
    expect(resRealFirst.higherOrderDetail?.closeZeros).toHaveLength(1);
    assertStepsAndFiniteness(resRealFirst);

    // Invocación directa de los sub-motores con opciones por defecto
    const direct2nd = analyzeSecondOrderSystem({ num: [4], den: [1, 2, 4] });
    expect(direct2nd.isStable).toBe(true);
    const directHigher = analyzeNonSecondOrderSystem(dominantP);
    expect(directHigher.mode).toBe('dominant-poles-approx');

    // (f) Orden 3 con par dominante real doble (-1, -1) y polo lejano -10 -> cociente 10 >= 5
    // (s + 1)^2 (s + 10) = s^3 + 12s^2 + 21s + 10
    const doubleRealDomP: NumericRationalFunction = {
      num: [10],
      den: [1, 12, 21, 10],
    };
    const resDoubleRealDom = analyzeTransientResponse({ closedLoopP: doubleRealDomP });
    expect(resDoubleRealDom.mode).toBe('dominant-poles-approx');
    expect(resDoubleRealDom.systemParams?.zeta).toBeCloseTo(1, 6);
    assertStepsAndFiniteness(resDoubleRealDom);
  });

  it('cubre todos los regímenes de ζ, rangos de viabilidad de banda, 1.er orden, ceros y sistemas inestables sin NaN/Infinity', () => {
    // 1) Subamortiguado con ζ = 0,5 (dentro del rango óptimo, < 0,69 -> 0 alertas de banda)
    const resOpt = analyzeTransientResponse({
      closedLoopP: { num: [4], den: [1, 2, 4] }, // wn = 2, zeta = 0.5, Sp = 16.30%
    });
    expect(resOpt.dampingEvaluation?.inOptimalRange).toBe(true);
    expect(resOpt.dampingEvaluation?.abovePracticalThreshold).toBe(false);
    expect(resOpt.alerts).toEqual([]);
    assertStepsAndFiniteness(resOpt);

    // 2) Subamortiguado con ζ = 0,2 (<= 0,4, por debajo del rango óptimo)
    const resLowZeta = analyzeTransientResponse({
      closedLoopP: { num: [25], den: [1, 2, 25] }, // wn = 5, zeta = 0.2
    });
    expect(resLowZeta.dampingEvaluation?.inOptimalRange).toBe(false);
    expect(resLowZeta.dampingEvaluation?.optimalRangeNote).toMatch(/0,4/);
    assertStepsAndFiniteness(resLowZeta);

    // 3) Subamortiguado con S_p% entre 1% y 2% (ζ = 0,8 -> S_p ≈ 1,516% -> ts5 y ts2 no viables, ts1 sí viable)
    const resBetween1And2 = analyzeTransientResponse({
      closedLoopP: { num: [1], den: [1, 1.6, 1] }, // wn = 1, zeta = 0.8
    });
    expect(resBetween1And2.alerts).toContain('ts5-not-viable');
    expect(resBetween1And2.alerts).toContain('ts2-not-viable');
    expect(resBetween1And2.alerts).not.toContain('ts1-not-viable');
    assertStepsAndFiniteness(resBetween1And2);

    // 4) Críticamente amortiguado ζ = 1 (CT-11: P(s) = 9/(s+3)^2)
    const resCrit = analyzeTransientResponse(
      { closedLoopP: { num: [9], den: [1, 6, 9] } },
      { customBandPercent: 0.5 }
    );
    expect(resCrit.systemParams?.zeta).toBeCloseTo(1, 6);
    expect(resCrit.systemParams?.regime).toBe('Críticamente amortiguado');
    expect(resCrit.metrics.spPercent).toBe(0);
    expect(resCrit.metrics.tp).toBeUndefined();
    expect(resCrit.metrics.tr).toBeCloseTo(resCrit.metrics.tc / 2, 10);
    expect(resCrit.metrics.tsCustom?.bandPercent).toBe(0.5);
    assertStepsAndFiniteness(resCrit);

    // 5) Sobreamortiguado ζ > 1 (polos reales -2 y -5, fórmula sin j)
    const resOver = analyzeTransientResponse({
      closedLoopP: { num: [10], den: [1, 7, 10] },
    });
    expect(resOver.systemParams?.zeta).toBeGreaterThan(1);
    expect(resOver.systemParams?.regime).toBe('Sobreamortiguado');
    expect(resOver.dampingEvaluation?.poleFormulaLatex).not.toContain('j');
    expect(resOver.metrics.spPercent).toBe(0);
    assertStepsAndFiniteness(resOver);

    // 6) Oscilatorio permanente ζ = 0 (polos ±j2)
    const resUndamped = analyzeTransientResponse({
      closedLoopP: { num: [4], den: [1, 0, 4] },
    });
    expect(resUndamped.isStable).toBe(false);
    expect(resUndamped.stabilityKind).toBe('marginally-stable');
    expect(resUndamped.systemParams?.zeta).toBe(0);
    expect(resUndamped.metrics.spPercent).toBe(100);
    expect(resUndamped.metrics.ts5).toBeUndefined();
    assertStepsAndFiniteness(resUndamped);

    // 7) Inestable ζ < 0 complejo (-1 < ζ < 0) y real (ζ <= -1)
    const resUnstableComplex = analyzeTransientResponse({
      closedLoopP: { num: [5], den: [1, -2, 5] },
    });
    expect(resUnstableComplex.isStable).toBe(false);
    expect(resUnstableComplex.stabilityKind).toBe('unstable');
    expect(resUnstableComplex.systemParams!.zeta).toBeLessThan(0);
    assertStepsAndFiniteness(resUnstableComplex);

    const resUnstableReal = analyzeTransientResponse({
      closedLoopP: { num: [6], den: [1, -5, 6] }, // polos +2 y +3 -> ζ < -1
    });
    expect(resUnstableReal.isStable).toBe(false);
    expect(resUnstableReal.systemParams!.zeta).toBeLessThan(-1);
    expect(resUnstableReal.dampingEvaluation?.poleFormulaLatex).toContain('\\sqrt{\\zeta^2 - 1}');
    assertStepsAndFiniteness(resUnstableReal);

    // 8) Inestable/integrador con c <= 0 (c < 0 y c = 0)
    const resNegC = analyzeTransientResponse({
      closedLoopP: { num: [1], den: [1, 2, -3] },
    });
    expect(resNegC.isStable).toBe(false);
    expect(resNegC.systemParams).toBeUndefined();
    assertStepsAndFiniteness(resNegC);

    const resZeroC = analyzeTransientResponse({
      closedLoopP: { num: [1], den: [1, 2, 0] },
    });
    expect(resZeroC.isStable).toBe(false);
    expect(resZeroC.yFinal).toBe(0);
    assertStepsAndFiniteness(resZeroC);

    // 9) 2.º orden con cero finito (medido sobre y(t)), y 2.º orden con y(∞) = 0 (cero en origen)
    const res2ndWithZero = analyzeTransientResponse({
      closedLoopP: { num: [5, 5], den: [1, 2, 5] },
    });
    expect(res2ndWithZero.isStable).toBe(true);
    expect(res2ndWithZero.metrics.spPercent).toBeGreaterThan(0);
    assertStepsAndFiniteness(res2ndWithZero);

    const res2ndZeroFinal = analyzeTransientResponse({
      closedLoopP: { num: [1, 0], den: [1, 2, 5] },
    });
    expect(res2ndZeroFinal.yFinal).toBe(0);
    expect(res2ndZeroFinal.metrics.tc).toBe(0);
    assertStepsAndFiniteness(res2ndZeroFinal);

    // 10) Denominador con coeficiente principal negativo normalizado
    const resNegLead = analyzeTransientResponse({
      closedLoopP: { num: [-22], den: [-1, -8, -32] },
    });
    expect(resNegLead.yFinal).toBeCloseTo(22 / 32, 6);

    // 11) 1.er orden estable, 1.er orden con y(∞)=0, 1.er orden dentro de banda desde t=0,
    //     1.er orden inestable y 1.er orden marginalmente estable (integrador)
    const res1st = analyzeTransientResponse({ closedLoopP: { num: [5], den: [1, 2] } });
    expect(res1st.order).toBe(1);
    expect(res1st.isStable).toBe(true);
    expect(res1st.yFinal).toBeCloseTo(2.5, 6);
    expect(res1st.metrics.T).toBeCloseTo(0.5, 6);
    assertStepsAndFiniteness(res1st);

    const res1stZeroFinal = analyzeTransientResponse({ closedLoopP: { num: [1, 0], den: [1, 2] } });
    expect(res1stZeroFinal.yFinal).toBe(0);
    expect(res1stZeroFinal.metrics.ts5).toBeUndefined();
    assertStepsAndFiniteness(res1stZeroFinal);

    // P(s) = (s + 1,01) / (s + 1): y(0+) = 1, y(∞) = 1,01 -> siempre dentro de ±5% (ts5 = 0)
    const res1stInsideBand = analyzeTransientResponse({
      closedLoopP: { num: [1, 1.01], den: [1, 1] },
    });
    expect(res1stInsideBand.metrics.ts5).toBe(0);
    assertStepsAndFiniteness(res1stInsideBand);

    const res1stUnstable = analyzeTransientResponse({ closedLoopP: { num: [1], den: [1, -2] } });
    expect(res1stUnstable.isStable).toBe(false);
    expect(res1stUnstable.alerts).toEqual([]);
    assertStepsAndFiniteness(res1stUnstable);

    const res1stIntegr = analyzeTransientResponse({ closedLoopP: { num: [1], den: [1, 0] } });
    expect(res1stIntegr.isStable).toBe(false);
    expect(res1stIntegr.stabilityKind).toBe('marginally-stable');
    assertStepsAndFiniteness(res1stIntegr);

    // 12) Orden 3 inestable, marginalmente estable y con y(∞) = 0
    const res3Unstable = analyzeTransientResponse({
      closedLoopP: { num: [1], den: [1, 1, 0, -2] }, // (s - 1)(s^2 + 2s + 2)
    });
    expect(res3Unstable.isStable).toBe(false);
    expect(res3Unstable.alerts).toContain('non-dominant');
    assertStepsAndFiniteness(res3Unstable);

    const res3Marginal = analyzeTransientResponse({
      closedLoopP: { num: [1], den: [1, 1, 4, 4] }, // (s + 1)(s^2 + 4)
    });
    expect(res3Marginal.isStable).toBe(false);
    expect(res3Marginal.stabilityKind).toBe('marginally-stable');
    assertStepsAndFiniteness(res3Marginal);

    const res3ZeroFinal = analyzeTransientResponse({
      closedLoopP: { num: [1, 0], den: [1, 6, 11, 6] }, // s / [(s+1)(s+2)(s+3)]
    });
    expect(res3ZeroFinal.yFinal).toBe(0);
    expect(res3ZeroFinal.metrics.ts5).toBeUndefined();
    assertStepsAndFiniteness(res3ZeroFinal);

    // 13) Helper directo measureNumericalStepMetrics cuando la señal no logra estabilizarse en el horizonte
    const slowRes = measureNumericalStepMetrics(
      (t) => 1 - Math.exp(-0.01 * t),
      1,
      [{ value: { re: -1, im: 0 }, multiplicity: 1, kind: 'pole' }],
      { sampleCount: 20 }
    );
    expect(slowRes.metrics.ts5).toBeCloseTo(slowRes.horizon, 6);
    expect(classifyDampingRegime(0.5).regimeKey).toBe('underdamped');
  });

  it('TC-MA10-05 (SEC-04): rechaza bandas x% <= 0 o >= 100, muestras inválidas, denominador nulo, impropias, grado 0 / > 8 y no finitos', () => {
    const validP: NumericRationalFunction = { num: [22], den: [1, 8, 32] };

    expect(() => analyzeTransientResponse({ closedLoopP: validP }, { customBandPercent: 0 })).toThrow(
      MathParserError
    );
    expect(() => analyzeTransientResponse({ closedLoopP: validP }, { customBandPercent: -2 })).toThrow(
      MathParserError
    );
    expect(() => analyzeTransientResponse({ closedLoopP: validP }, { customBandPercent: 100 })).toThrow(
      MathParserError
    );
    expect(() =>
      analyzeTransientResponse({ closedLoopP: validP }, { customBandPercent: Number.NaN })
    ).toThrow(MathParserError);
    expect(() => analyzeTransientResponse({ closedLoopP: validP }, { sampleCount: 5 })).toThrow(
      MathParserError
    );
    expect(() => analyzeTransientResponse({ closedLoopP: validP }, { sampleCount: 5001 })).toThrow(
      MathParserError
    );
    expect(() => analyzeTransientResponse({ closedLoopP: validP }, { sampleCount: 25.5 })).toThrow(
      MathParserError
    );
    expect(() =>
      analyzeTransientResponse({ closedLoopP: { num: [1], den: [0] } })
    ).toThrow(MathParserError);
    expect(() =>
      analyzeTransientResponse({ closedLoopP: { num: [1], den: [5] } })
    ).toThrow(MathParserError);
    expect(() =>
      analyzeTransientResponse({
        closedLoopP: { num: [1], den: [1, 0, 0, 0, 0, 0, 0, 0, 0, 1] },
      })
    ).toThrow(MathParserError);
    expect(() =>
      analyzeTransientResponse({ closedLoopP: { num: [1, 2, 3], den: [1, 1] } })
    ).toThrow(MathParserError);
    expect(() =>
      analyzeTransientResponse({ closedLoopP: validP, gainK: Number.POSITIVE_INFINITY })
    ).toThrow(MathParserError);
  });
});
