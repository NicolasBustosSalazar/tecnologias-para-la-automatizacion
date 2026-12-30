import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { multiplyOpenLoopRationals } from '../../../src/core/math/polynomial/parametric';
import {
  computeRootLocus,
  evaluateTestPoint,
} from '../../../src/core/math/root-locus';
import {
  computeAsymptotes,
  computeBreakawayPoints,
  computeRealAxisSegments,
  validateOpenLoopForRootLocus,
} from '../../../src/core/math/root-locus/rules1to4';
import { computeRule5JwCrossings } from '../../../src/core/math/root-locus/rule5JwCrossings';
import { suggestValidTestPoint } from '../../../src/core/math/root-locus/rules6to7TestPoint';
import { MathParserError, type RationalFunction } from '../../../src/core/math/types';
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

describe('Lugar de las Raíces — Reglas 1 a 7 y validaciones (RF-16..RF-19, CT-08, RNF-02)', () => {
  it('TC-MA08-01 (RF-16, RF-18, RF-19, CT-08, RNF-02): G(s)=K/[s(s+4)], H=1 con s1 = -2 + j', () => {
    const preset = getPresetById('TP7-Ej1b');
    const openLoopGH = multiplyOpenLoopRationals(preset.project.G!, preset.project.H!);

    const res = computeRootLocus(openLoopGH, {
      testPoint: { re: -2, im: 1 },
      testPointMode: 'free-test',
      decimals: 3,
      semanticColors: true,
    });

    // Regla 1: 2 polos (0 y -4), 0 ceros, 2 ramas
    expect(res.branchCount).toBe(2);
    expect(res.openLoopPoles).toHaveLength(2);
    expect(res.openLoopZeros).toHaveLength(0);
    expect(res.openLoopPoles.map((p) => p.value.re)).toEqual([0, -4]);

    // Regla 2: único segmento perteneciente al LGR es (-4, 0)
    const belonging = res.realAxisSegments.filter((seg) => seg.belongs);
    expect(belonging).toHaveLength(1);
    expect(belonging[0]?.from).toBeCloseTo(-4, 6);
    expect(belonging[0]?.to).toBeCloseTo(0, 6);

    // Regla 3: 2 asíntotas, centroide σ_a = -2, ángulos ±90°
    expect(res.asymptotes.count).toBe(2);
    expect(res.asymptotes.centroid).toBeCloseTo(-2, 6);
    expect(res.asymptotes.anglesDeg).toEqual([90, -90]);

    // Regla 4: ruptura en s = -2 con K = 4
    const validBreakaways = res.breakawayPoints.filter((bp) => bp.valid);
    expect(validBreakaways).toHaveLength(1);
    expect(validBreakaways[0]?.s).toBeCloseTo(-2, 6);
    expect(validBreakaways[0]?.k).toBeCloseTo(4, 6);

    // Regla 5: 2.º orden sin cruce jω -> no corresponde
    expect(res.jwCrossings.applicable).toBe(false);
    expect(res.jwCrossings.reason).toMatch(/no corresponde/i);
    expect(res.jwCrossings.points).toHaveLength(0);

    // Reglas 6 y 7: en s1 = -2 + j -> ángulo -180°, pertenece al LGR, K_módulo = K_distancias = 5
    expect(res.testPointEvaluation).toBeDefined();
    const tp = res.testPointEvaluation!;
    expect(tp.mode).toBe('free-test');
    expect(tp.angleSumDeg).toBeCloseTo(-180, 6);
    expect(tp.belongsToLocus).toBe(true);
    expect(tp.kByMagnitude).toBeCloseTo(5, 6);
    expect(tp.kByDistances).toBeCloseTo(5, 6);
    expect(Math.abs(tp.kByMagnitude! - tp.kByDistances!)).toBeLessThanOrEqual(1e-6);
    expect(tp.vectors).toHaveLength(2);

    // 7 pasos reversibles con capas acumulativas y ayuda válida
    expect(res.steps).toHaveLength(7);
    expect(res.steps.map((s) => s.visualLayerState?.visibleRules)).toEqual([
      [1],
      [1, 2],
      [1, 2, 3],
      [1, 2, 3, 4],
      [1, 2, 3, 4, 5],
      [1, 2, 3, 4, 5, 6],
      [1, 2, 3, 4, 5, 6, 7],
    ]);
    expect(res.steps[5]?.visualLayerState?.highlightTestPoint).toEqual({ re: -2, im: 1 });
    expect(res.steps[6]?.visualLayerState?.highlightTestPoint).toEqual({ re: -2, im: 1 });

    // Aclaración pedagógica sobre (s + a_i) en Regla 3 y KaTeX estricto en los 7 pasos
    expect(res.steps[2]?.summary).toMatch(/s \+ a_i/i);
    for (const step of res.steps) {
      expect(step.helpTopicId).toBeTruthy();
      expect(getHelpTopic(step.helpTopicId!)).toBeDefined();
      for (const block of step.latexBlocks) {
        assertValidKatexStrict(block);
      }
    }
  });

  it('TC-MA08-02 (RF-17, RF-18, RF-19, RNF-02): orden 3 G(s)H(s)=K/[s(s+1)(s+2)] -> K_crit = 6, s = ±j√2 y sugerencia válida', () => {
    const gh: RationalFunction = {
      num: [1],
      den: [1, 3, 2, 0], // s(s+1)(s+2) = s^3 + 3s^2 + 2s
      hasSymbolicK: true,
      kMultiplier: 1,
    };

    const res = computeRootLocus(gh, { decimals: 3 });

    // Regla 3: 3 asíntotas, σ_a = -1, ángulos 60°, 180°, -60°
    expect(res.asymptotes.count).toBe(3);
    expect(res.asymptotes.centroid).toBeCloseTo(-1, 6);
    expect(res.asymptotes.anglesDeg).toEqual([60, 180, -60]);

    // Regla 4: ruptura válida s = -1 + √3/3 ≈ -0.422650 con K ≈ 0.384900; raíz en (-2, -1) descartada (valid: false)
    const validBps = res.breakawayPoints.filter((bp) => bp.valid);
    const invalidBps = res.breakawayPoints.filter((bp) => !bp.valid);
    expect(validBps).toHaveLength(1);
    expect(validBps[0]?.s).toBeCloseTo(-1 + Math.sqrt(3) / 3, 6);
    expect(validBps[0]?.k).toBeCloseTo((2 * Math.sqrt(3)) / 9, 6);
    expect(invalidBps).toHaveLength(1);
    expect(invalidBps[0]?.s).toBeCloseTo(-1 - Math.sqrt(3) / 3, 6);

    // Regla 5: cruce jω por Routh Caso 2 y por s = jω
    expect(res.jwCrossings.applicable).toBe(true);
    expect(res.jwCrossings.points).toHaveLength(1);
    expect(res.jwCrossings.points[0]?.kCrit).toBeCloseTo(6, 6);
    expect(res.jwCrossings.points[0]?.omega).toBeCloseTo(Math.SQRT2, 6);

    // Doble verificación explícita del puente Routh + método s = jω
    const normalized = validateOpenLoopForRootLocus(gh);
    const rule5 = computeRule5JwCrossings(normalized, { decimals: 3 });
    expect(rule5.routhCrossings).toHaveLength(1);
    expect(rule5.routhCrossings[0]?.kCrit).toBeCloseTo(6, 6);
    expect(rule5.routhCrossings[0]?.omega).toBeCloseTo(Math.SQRT2, 6);
    expect(rule5.directJwCrossings).toHaveLength(1);
    expect(rule5.directJwCrossings[0]?.kCrit).toBeCloseTo(6, 6);
    expect(rule5.directJwCrossings[0]?.omega).toBeCloseTo(Math.SQRT2, 6);
    expect(rule5.auxiliaryPolyLatexList.length).toBeGreaterThanOrEqual(1);

    // Regla 6: "Sugerir punto válido" propone s1 complejo exacto sobre la rama con belongsToLocus: true
    expect(res.testPointEvaluation).toBeDefined();
    const suggested = res.testPointEvaluation!;
    expect(suggested.mode).toBe('suggested');
    expect(Math.abs(suggested.s1.im)).toBeGreaterThan(0.05);
    expect(suggested.belongsToLocus).toBe(true);
    expect(suggested.kByMagnitude).toBeGreaterThan(0);
    expect(suggested.kByDistances).toBeDefined();
    expect(Math.abs(suggested.kByMagnitude! - suggested.kByDistances!)).toBeLessThanOrEqual(1e-6);

    for (const step of res.steps) {
      for (const block of step.latexBlocks) {
        assertValidKatexStrict(block);
      }
    }
  });

  it('TC-MA08-04 (RF-18, CU-09 FE-01, SEC-04): punto fuera del LGR bloquea K y entradas inválidas lanzan MathParserError', () => {
    const ghCt08: RationalFunction = {
      num: [1],
      den: [1, 4, 0],
      hasSymbolicK: true,
      kMultiplier: 1,
    };

    // s1 = -1 + j fuera del LGR de K/[s(s+4)]
    const outside = evaluateTestPoint(ghCt08, { re: -1, im: 1 }, 'free-test');
    expect(outside.belongsToLocus).toBe(false);
    expect(outside.kByMagnitude).toBeUndefined();
    expect(outside.kByDistances).toBeUndefined();
    expect(outside.angleSumDeg).not.toBeCloseTo(-180, 1);
    expect(outside.vectors).toHaveLength(2);

    // También vía computeRootLocus omitiendo testPointMode (usa default 'free-test') y con angleToleranceDeg custom
    const resOutside = computeRootLocus(ghCt08, {
      testPoint: { re: -1, im: 1 },
    });
    expect(resOutside.testPointEvaluation?.belongsToLocus).toBe(false);
    expect(resOutside.testPointEvaluation?.kByMagnitude).toBeUndefined();
    expect(resOutside.testPointEvaluation?.kByDistances).toBeUndefined();
    const customTol = evaluateTestPoint(
      ghCt08,
      { re: -2.001, im: 1 },
      'free-test',
      { angleToleranceDeg: 0.2 }
    );
    expect(customTol.belongsToLocus).toBe(true);
    for (const step of resOutside.steps) {
      for (const block of step.latexBlocks) {
        assertValidKatexStrict(block);
      }
    }

    // Punto exactamente sobre un polo o cero de lazo abierto -> belongsToLocus: false sin NaN/Infinity
    const ghWithZero: RationalFunction = {
      num: [1, 2],
      den: [1, 4, 0],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const onPole = evaluateTestPoint(ghWithZero, { re: 0, im: 0 });
    expect(onPole.belongsToLocus).toBe(false);
    expect(onPole.kByMagnitude).toBeUndefined();
    const onZero = evaluateTestPoint(ghWithZero, { re: -2, im: 0 });
    expect(onZero.belongsToLocus).toBe(false);
    expect(onZero.kByMagnitude).toBeUndefined();

    // Sin K simbólica -> MathParserError
    expect(() =>
      computeRootLocus({
        num: [1],
        den: [1, 4, 0],
        hasSymbolicK: false,
        kMultiplier: 1,
      })
    ).toThrow(MathParserError);

    // Multiplicador negativo de K -> MathParserError
    expect(() =>
      computeRootLocus({
        num: [1],
        den: [1, 4, 0],
        hasSymbolicK: true,
        kMultiplier: -1,
      })
    ).toThrow(MathParserError);

    // Grado 0 -> MathParserError
    expect(() =>
      computeRootLocus({
        num: [1],
        den: [5],
        hasSymbolicK: true,
        kMultiplier: 1,
      })
    ).toThrow(MathParserError);

    // Grado > 8 -> MathParserError
    expect(() =>
      computeRootLocus({
        num: [1],
        den: [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        hasSymbolicK: true,
        kMultiplier: 1,
      })
    ).toThrow(MathParserError);

    // Función impropia (grado num > grado den) -> MathParserError
    expect(() =>
      computeRootLocus({
        num: [1, 2, 3],
        den: [1, 1],
        hasSymbolicK: true,
        kMultiplier: 1,
      })
    ).toThrow(MathParserError);

    // Punto de prueba no finito -> MathParserError
    expect(() => evaluateTestPoint(ghCt08, { re: Number.NaN, im: 1 })).toThrow(MathParserError);
  });

  it('cubre casos borde: kMultiplier != 1, ceros finitos con reingreso, n = m (0 asíntotas), polos complejos de lazo abierto, 1.er orden y n >= 3 sin cruce jω', () => {
    // 1) Sistema con kMultiplier = 3, denominador no mónico (d_n = 2) y cero finito (s+4)/[2s(s+2)]
    //    Comprueba que kByMagnitude y kByDistances coincidan con kMultiplier / d_n y haya ruptura + reingreso
    const ghScaledWithZero: RationalFunction = {
      num: [1, 4],
      den: [2, 4, 0], // 2s(s+2)
      hasSymbolicK: true,
      kMultiplier: 3,
    };
    const resScaled = computeRootLocus(ghScaledWithZero, { decimals: 2 });
    expect(resScaled.asymptotes.count).toBe(1);
    expect(resScaled.asymptotes.anglesDeg).toEqual([180]);
    const validScaledBps = resScaled.breakawayPoints.filter((bp) => bp.valid);
    expect(validScaledBps).toHaveLength(2); // ruptura y reingreso en -4 ± 2√2
    expect(resScaled.testPointEvaluation?.belongsToLocus).toBe(true);
    expect(
      Math.abs(
        resScaled.testPointEvaluation!.kByMagnitude! -
          resScaled.testPointEvaluation!.kByDistances!
      )
    ).toBeLessThanOrEqual(1e-6);

    // 2) Sistema con n = m (sin asíntotas): G(s)H(s) = K(s+1)/(s+3)
    const ghEqualOrder: RationalFunction = {
      num: [1, 1],
      den: [1, 3],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resEqual = computeRootLocus(ghEqualOrder);
    expect(resEqual.asymptotes.count).toBe(0);
    expect(resEqual.asymptotes.anglesDeg).toEqual([]);
    expect(resEqual.breakawayPoints).toHaveLength(0);
    expect(resEqual.jwCrossings.applicable).toBe(false);
    expect(resEqual.testPointEvaluation?.belongsToLocus).toBe(true);

    // 3) 1.er orden puro sin ceros: K/(s+2) -> sin ramas complejas, sugiere punto real válido
    const ghFirstOrder: RationalFunction = {
      num: [1],
      den: [1, 2],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resFirst = computeRootLocus(ghFirstOrder);
    expect(resFirst.branchCount).toBe(1);
    expect(resFirst.testPointEvaluation?.belongsToLocus).toBe(true);
    expect(resFirst.testPointEvaluation?.s1.im).toBe(0);

    // 4) Polos complejos conjugados de lazo abierto (sin singularidades reales): K/(s^2 + 2s + 5)
    const ghComplexOpenLoop: RationalFunction = {
      num: [1],
      den: [1, 2, 5], // polos en -1 ± j2
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const normComplex = validateOpenLoopForRootLocus(ghComplexOpenLoop);
    const segsNone = computeRealAxisSegments(normComplex.openLoopPoles, normComplex.openLoopZeros);
    expect(segsNone).toEqual([{ from: -Infinity, to: Infinity, belongs: false }]);
    const resComplex = computeRootLocus(ghComplexOpenLoop);
    expect(resComplex.testPointEvaluation?.belongsToLocus).toBe(true);
    expect(resComplex.testPointEvaluation!.s1.im).toBeGreaterThan(2);

    // 5) Sistema de orden 2 que SÍ cruza jω (polo en SPD + cero): K(s+2)/(s^2 - 2s + 5) -> ω = 3, K = 2
    const ghSecondOrderCrossing: RationalFunction = {
      num: [1, 2],
      den: [1, -2, 5],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resCross2 = computeRootLocus(ghSecondOrderCrossing);
    expect(resCross2.jwCrossings.applicable).toBe(true);
    expect(resCross2.jwCrossings.points[0]?.omega).toBeCloseTo(3, 6);
    expect(resCross2.jwCrossings.points[0]?.kCrit).toBeCloseTo(2, 6);

    // 6) Sistema de orden 3 SIN cruce jω para K > 0: K(s+1)(s+2)/[s(s+3)(s+4)]
    const ghOrder3NoCross: RationalFunction = {
      num: [1, 3, 2],
      den: [1, 7, 12, 0],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resOrd3NoCross = computeRootLocus(ghOrder3NoCross);
    expect(resOrd3NoCross.jwCrossings.applicable).toBe(false);

    // 7) Regresión AUD-MA-04: polo múltiple r = 2 y factor monicGainFactor != 1 reflejados en Reglas 6 y 7
    const ghDoublePoleScaled: RationalFunction = {
      num: [1],
      den: [1, 4, 4], // (s+2)^2
      hasSymbolicK: true,
      kMultiplier: 2, // k_mónico = 2
    };
    const resDoubleScaled = computeRootLocus(ghDoublePoleScaled, {
      decimals: 2,
      testPoint: { re: -2, im: 1 },
    });
    expect(resDoubleScaled.testPointEvaluation?.belongsToLocus).toBe(true);
    expect(resDoubleScaled.testPointEvaluation?.monicGainFactor).toBeCloseTo(2, 6);
    expect(resDoubleScaled.testPointEvaluation?.vectors[0]?.multiplicity).toBe(2);
    expect(resDoubleScaled.testPointEvaluation?.kByMagnitude).toBeCloseTo(0.5, 6);
    expect(resDoubleScaled.testPointEvaluation?.kByDistances).toBeCloseTo(0.5, 6);
    const step7ScaledLatex = resDoubleScaled.steps[6]!.latexBlocks[0]!;
    expect(step7ScaledLatex).toContain('^{2}');
    expect(step7ScaledLatex).toContain('k_{\\text{mónico}} = 2');
    assertValidKatexStrict(step7ScaledLatex);
    expect(resOrd3NoCross.jwCrossings.points).toHaveLength(0);

    // 7) Sistema puramente par (todo sobre jω): K/(s^2 + 4) -> E(u) === 0
    const ghPureImag: RationalFunction = {
      num: [1],
      den: [1, 0, 4],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resPureImag = computeRootLocus(ghPureImag);
    expect(resPureImag.jwCrossings.applicable).toBe(false);

    // 8) Sistema con cero doble en s = -2 coincidente con polo en s = -2 (agrupamiento de multiplicidad y N(s)=0)
    const ghDoubleZero: RationalFunction = {
      num: [1, 4, 4], // (s+2)^2
      den: [1, 6, 8, 0], // s(s+2)(s+4)
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const normDZ = validateOpenLoopForRootLocus(ghDoubleZero);
    const bpDZ = computeBreakawayPoints(normDZ);
    expect(bpDZ.breakawayPoints.every((bp) => Number.isFinite(bp.k))).toBe(true);
    const resDZ = computeRootLocus(ghDoubleZero);
    expect(resDZ.branchCount).toBe(3);

    // 9) Sistema de orden 6 con 4 ceros (deg(D'N - DN') = 9 > 8) para cubrir solver real de alto grado y guarda Routh
    //    (s+0.5)(s+1.5)(s+2.5)(s+3.5) / [(s+1)(s+2)(s+3)(s+4)(s+5)(s+6)]
    const ghHighDeriv: RationalFunction = {
      num: [1, 8, 21.5, 22, 6.5625],
      den: [1, 21, 175, 735, 1624, 1764, 720],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resHighDeriv = computeRootLocus(ghHighDeriv, { autoSuggestTestPoint: false });
    expect(resHighDeriv.branchCount).toBe(6);
    expect(resHighDeriv.testPointEvaluation).toBeUndefined();

    // 10) Regla 5 casos avanzados:
    //     (a) Dos cruces distintos en distinto K_crit: K / (s^5 + s^4 + 5s^3 + 6s^2 + 4s + 1) -> (ω=1, K=4) y (ω=2, K=7)
    const ghTwoCrossings: RationalFunction = {
      num: [1],
      den: [1, 1, 5, 6, 4, 1],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const rule5Two = computeRule5JwCrossings(validateOpenLoopForRootLocus(ghTwoCrossings));
    expect(rule5Two.jwCrossings.applicable).toBe(true);
    expect(rule5Two.jwCrossings.points).toHaveLength(2);
    expect(rule5Two.jwCrossings.points[0]?.kCrit).toBeCloseTo(4, 6);
    expect(rule5Two.jwCrossings.points[0]?.omega).toBeCloseTo(1, 6);
    expect(rule5Two.jwCrossings.points[1]?.kCrit).toBeCloseTo(7, 6);
    expect(rule5Two.jwCrossings.points[1]?.omega).toBeCloseTo(2, 6);

    //     (b) Dos cruces distintos en el MISMO K_crit = 4: K / (s^5 + s^4 + 5s^3 + 5s^2 + 4s) -> ω=1 y ω=2
    const ghSameKCrossings: RationalFunction = {
      num: [1],
      den: [1, 1, 5, 5, 4, 0],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const rule5SameK = computeRule5JwCrossings(validateOpenLoopForRootLocus(ghSameKCrossings));
    expect(rule5SameK.jwCrossings.points).toHaveLength(2);
    expect(rule5SameK.jwCrossings.points[0]?.omega).toBeCloseTo(1, 6);
    expect(rule5SameK.jwCrossings.points[1]?.omega).toBeCloseTo(2, 6);

    //     (c) Cero en el origen (N_odd != 0, N_even = 0) y Caso 1 en Routh (fila s^2: [(4-K)/2, 1] -> K=4 da [0,1])
    const ghZeroAtOrigin: RationalFunction = {
      num: [1, 0],
      den: [1, 2, 3, 2, 1],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resZeroAtOrigin = computeRootLocus(ghZeroAtOrigin);
    expect(resZeroAtOrigin.branchCount).toBe(4);

    //     (d) Ceros imaginarios puros N(s) = s^2 + 1 que anulan N_even y N_odd simultáneamente en u = 1
    const ghImagZeros: RationalFunction = {
      num: [1, 0, 1],
      den: [1, 2, 2, 1], // (s+1)(s^2+s+1)
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resImagZeros = computeRootLocus(ghImagZeros);
    expect(resImagZeros.branchCount).toBe(3);

    //     (e) Fila nula de Routh en K = 2 con raíces reales simétricas A(s) = 2s^2 - 2 (s = ±1, NO cruce jω)
    const ghRealSymAux: RationalFunction = {
      num: [1],
      den: [1, 2, -1, -4],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resRealSymAux = computeRootLocus(ghRealSymAux);
    expect(resRealSymAux.jwCrossings.applicable).toBe(false);
    expect(resRealSymAux.jwCrossings.points).toHaveLength(0);

    // 11) Sistema de orden 3 con todas las ramas complejas en SPD: K / [(s-1)(s-2)(s-3)]
    const ghAllRhp: RationalFunction = {
      num: [1],
      den: [1, -6, 11, -6],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const resAllRhp = computeRootLocus(ghAllRhp);
    expect(resAllRhp.testPointEvaluation?.belongsToLocus).toBe(true);
    expect(resAllRhp.testPointEvaluation!.s1.re).toBeGreaterThan(0);

    // 12) Helper directo suggestValidTestPoint (segmento infinito y segmento finito) y computeAsymptotes en n = 4
    const asym4 = computeAsymptotes(
      [
        { value: { re: 0, im: 0 }, multiplicity: 1, kind: 'pole' },
        { value: { re: -1, im: 0 }, multiplicity: 1, kind: 'pole' },
        { value: { re: -2, im: 0 }, multiplicity: 1, kind: 'pole' },
        { value: { re: -3, im: 0 }, multiplicity: 1, kind: 'pole' },
      ],
      []
    );
    expect(asym4.count).toBe(4);
    expect(asym4.centroid).toBeCloseTo(-1.5, 6);
    expect(asym4.anglesDeg).toEqual([45, 135, -135, -45]);

    const suggestedFirst = suggestValidTestPoint(validateOpenLoopForRootLocus(ghFirstOrder), []);
    expect(evaluateTestPoint(ghFirstOrder, suggestedFirst, 'suggested').belongsToLocus).toBe(true);
    const suggestedFinite = suggestValidTestPoint(validateOpenLoopForRootLocus(ghEqualOrder), []);
    expect(suggestedFinite.re).toBeCloseTo(-2, 6);
    expect(evaluateTestPoint(ghEqualOrder, suggestedFinite, 'suggested').belongsToLocus).toBe(true);

    for (const r of [
      resScaled,
      resEqual,
      resFirst,
      resComplex,
      resCross2,
      resOrd3NoCross,
      resPureImag,
      resDZ,
      resHighDeriv,
      resZeroAtOrigin,
      resImagZeros,
      resAllRhp,
    ]) {
      for (const step of r.steps) {
        for (const block of step.latexBlocks) {
          assertValidKatexStrict(block);
        }
      }
    }
  });
});
