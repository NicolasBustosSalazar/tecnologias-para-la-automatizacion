import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { computeSystemRadiography } from '../../../src/core/math/radiography';
import { linear } from '../../../src/core/math/polynomial/parametric';
import {
  computeZetaFromOvershootPercent,
  solveInverseDesign,
} from '../../../src/core/math/transient';
import {
  MathParserError,
  type InverseDesignResult,
  type ParametricPolynomial,
} from '../../../src/core/math/types';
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

function assertValidInverseResult(res: InverseDesignResult): void {
  if (res.zetaRange) {
    expect(Number.isFinite(res.zetaRange.min)).toBe(true);
    expect(Number.isFinite(res.zetaRange.max)).toBe(true);
  }
  if (res.kRange) {
    expect(Number.isFinite(res.kRange.min)).toBe(true);
    expect(Number.isFinite(res.kRange.max)).toBe(true);
  }
  if (res.solvedParams) {
    for (const val of Object.values(res.solvedParams)) {
      expect(Number.isFinite(val)).toBe(true);
    }
  }
  if (res.poleSegment) {
    for (const entry of res.poleSegment) {
      expect(Number.isFinite(entry.k)).toBe(true);
      for (const p of entry.poles) {
        expect(Number.isFinite(p.re)).toBe(true);
        expect(Number.isFinite(p.im)).toBe(true);
      }
    }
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

describe('Diseño Inverso — 4 modalidades (RF-24, CU-11, CT-10, CT-11, CT-12, RNF-02, SEC-04)', () => {
  it('TC-MA10-04a (RF-24, CT-10, RNF-02): por rango de sobrepico 7% <= S_p <= 9% en TP8-Ej2', () => {
    const preset = getPresetById('TP8-Ej2');
    const radio = computeSystemRadiography({
      mode: 'G_and_H',
      G: preset.project.G!,
      H: preset.project.H!,
      gainK: 20,
    });

    const res = solveInverseDesign(
      {
        kind: 'by-overshoot-range',
        minSpPercent: 7,
        maxSpPercent: 9,
        characteristicPoly: radio.characteristicPoly!,
      },
      { decimals: 3, semanticColors: true, segmentSamples: 15 }
    );

    const zMinExact = computeZetaFromOvershootPercent(9).zeta;
    const zMaxExact = computeZetaFromOvershootPercent(7).zeta;
    const kMinExact = (8 / (2 * zMaxExact)) ** 2 - 2;
    const kMaxExact = (8 / (2 * zMinExact)) ** 2 - 2;

    expect(res.kind).toBe('by-overshoot-range');
    expect(res.isStable).toBe(true);
    expect(res.zetaRange?.min).toBeCloseTo(0.608335, 6);
    expect(res.zetaRange?.max).toBeCloseTo(0.646082, 6);
    expect(res.zetaRange?.min).toBeCloseTo(zMinExact, 10);
    expect(res.zetaRange?.max).toBeCloseTo(zMaxExact, 10);
    expect(res.kRange?.min).toBeCloseTo(36.330483, 6);
    expect(res.kRange?.max).toBeCloseTo(41.234937, 6);
    expect(res.kRange?.min).toBeCloseTo(kMinExact, 10);
    expect(res.kRange?.max).toBeCloseTo(kMaxExact, 10);
    expect(res.poleSegment).toHaveLength(15);
    expect(res.warnings).toEqual([]);
    assertValidInverseResult(res);

    // Casos borde: S_p puntual (min === max), K analítico <= 0 (advertencia física) y b <= 0 (inestable)
    const resExactPoint = solveInverseDesign({
      kind: 'by-overshoot-range',
      minSpPercent: 5,
      maxSpPercent: 5,
      characteristicPoly: [linear(1), linear(8), linear(100, 1)],
    });
    expect(resExactPoint.kRange!.min).toBeLessThan(0);
    expect(resExactPoint.warnings.length).toBeGreaterThan(0);
    expect(resExactPoint.poleSegment).toHaveLength(1);
    assertValidInverseResult(resExactPoint);

    const resUnstableB = solveInverseDesign({
      kind: 'by-overshoot-range',
      minSpPercent: 5,
      maxSpPercent: 10,
      characteristicPoly: [linear(1), linear(-4), linear(2, 1)],
    });
    expect(resUnstableB.isStable).toBe(false);
    expect(resUnstableB.kRange).toBeUndefined();
    expect(resUnstableB.warnings.length).toBeGreaterThan(0);
    assertValidInverseResult(resUnstableB);
  });

  it('TC-MA10-04b (RF-24, CT-10): por rango de ganancia K en [20, 40] con tramo de polos y casos borde', () => {
    const qTp8: ParametricPolynomial = [linear(1), linear(8), linear(2, 1)];
    const res = solveInverseDesign(
      {
        kind: 'by-gain-range',
        kMin: 20,
        kMax: 40,
        characteristicPoly: qTp8,
      },
      { segmentSamples: 11, semanticColors: true }
    );

    expect(res.kind).toBe('by-gain-range');
    expect(res.isStable).toBe(true);
    expect(res.kRange).toEqual({ min: 20, max: 40 });
    expect(res.poleSegment).toHaveLength(11);
    expect(res.poleSegment![0]!.k).toBeCloseTo(20, 6);
    expect(res.poleSegment![0]!.poles[0]!.re).toBeCloseTo(-4, 6);
    expect(Math.abs(res.poleSegment![0]!.poles[0]!.im)).toBeCloseTo(Math.sqrt(6), 6);
    expect(res.poleSegment![10]!.k).toBeCloseTo(40, 6);
    expect(Math.abs(res.poleSegment![10]!.poles[0]!.im)).toBeCloseTo(Math.sqrt(26), 6);
    expect(res.zetaRange).toBeDefined();
    expect(res.warnings).toEqual([]);
    assertValidInverseResult(res);

    // Tramo que incluye K <= 0, polos imaginarios puros y caída de grado en K = 1
    const resMixed = solveInverseDesign({
      kind: 'by-gain-range',
      kMin: 0,
      kMax: 1,
      characteristicPoly: [linear(1, -1), linear(0), linear(1)], // (1-K)s^2 + 1: K=0 -> ±j, K=1 -> grado 0
    }, { segmentSamples: 2 });
    expect(resMixed.isStable).toBe(false);
    expect(resMixed.warnings.length).toBeGreaterThanOrEqual(2);
    assertValidInverseResult(resMixed);

    // Polos reales puros (K = 10 -> s = -4 ± √4) y K puntual (kMin === kMax)
    const resRealSingle = solveInverseDesign({
      kind: 'by-gain-range',
      kMin: 10,
      kMax: 10,
      characteristicPoly: qTp8,
    });
    expect(resRealSingle.poleSegment).toHaveLength(1);
    expect(resRealSingle.isStable).toBe(true);
    assertValidInverseResult(resRealSingle);

    // Tramo en orden 3 (s^3 + 3s^2 + 2s + K = 0, cruza jω en K_crit = 6 -> sin zetaRange de 2.º orden)
    const resOrder3Range = solveInverseDesign(
      {
        kind: 'by-gain-range',
        kMin: 1,
        kMax: 8,
        characteristicPoly: [linear(1), linear(3), linear(2), linear(0, 1)],
      },
      { segmentSamples: 8 }
    );
    expect(resOrder3Range.isStable).toBe(false);
    expect(resOrder3Range.zetaRange).toBeUndefined();
    expect(resOrder3Range.poleSegment).toHaveLength(8);
    assertValidInverseResult(resOrder3Range);

    // Caída de grado en el extremo inicial kMin = 1: (1-K)s^2 + 1 en K ∈ [1, 2]
    const resDropFirst = solveInverseDesign(
      {
        kind: 'by-gain-range',
        kMin: 1,
        kMax: 2,
        characteristicPoly: [linear(1, -1), linear(0), linear(1)],
      },
      { segmentSamples: 2 }
    );
    expect(resDropFirst.isStable).toBe(false);
    expect(resDropFirst.poleSegment![0]!.poles).toEqual([]);
    assertValidInverseResult(resDropFirst);

    // Polo imaginario con |im| != 1 y con c <= 0 en orden 2
    const resNegC = solveInverseDesign({
      kind: 'by-gain-range',
      kMin: 0,
      kMax: 4,
      characteristicPoly: [linear(1), linear(0), linear(-4, 2)], // K=0 -> ±2, K=4 -> ±j2
    }, { segmentSamples: 3 });
    expect(resNegC.isStable).toBe(false);
    assertValidInverseResult(resNegC);
  });

  it('TC-MA10-04c (RF-24): despeje de parámetros de bloques (K, K1, K2, a) a partir de ζ y ω_n objetivo', () => {
    // 1) 2 incógnitas canónicas ['K', 'a']: q(s) = s^2 + a*s + K -> ζ = 0,7, ω_n = 5 -> a = 7, K = 25
    const resKa = solveInverseDesign({
      kind: 'by-target-zeta-wn',
      targetZeta: 0.7,
      targetWn: 5,
      unknowns: ['K', 'a'],
      baseCoeffs: {},
    });
    expect(resKa.isStable).toBe(true);
    expect(resKa.solvedParams).toEqual({ K: 25, a: 7 });
    expect(resKa.warnings).toEqual([]);
    assertValidInverseResult(resKa);

    // 2) 2 incógnitas con acoplamiento tacométrico bilineal ['K1', 'K2']:
    //    q(s) = s^2 + (2 + K1*K2)s + K1 -> ζ = 0,5, ω_n = 4 -> b = 4, c = 16 -> K1 = 16, K2 = 0,125
    const resTach = solveInverseDesign({
      kind: 'by-target-zeta-wn',
      targetZeta: 0.5,
      targetWn: 4,
      unknowns: ['K1', 'K2'],
      baseCoeffs: { b0: 2, c_K1: 1, b_prod: 1 },
    });
    expect(resTach.isStable).toBe(true);
    expect(resTach.solvedParams?.['K1']).toBeCloseTo(16, 6);
    expect(resTach.solvedParams?.['K2']).toBeCloseTo(0.125, 6);
    expect(resTach.warnings).toEqual([]);
    assertValidInverseResult(resTach);

    // 3) 2 incógnitas sistema lineal 2×2 general con coeficientes explícitos (incluye resultado <= 0 con advertencia)
    const resLin2x2 = solveInverseDesign({
      kind: 'by-target-zeta-wn',
      targetZeta: 0.5,
      targetWn: 2,
      unknowns: ['K1', 'K2'],
      baseCoeffs: { b0: 10, c0: 0, b_K1: 1, b_K2: 2, c_K1: 1, c_K2: 0 },
    });
    expect(resLin2x2.solvedParams?.['K1']).toBeCloseTo(4, 6);
    expect(resLin2x2.solvedParams?.['K2']).toBeCloseTo(-6, 6);
    expect(resLin2x2.warnings.some((w) => w.includes('≤ 0'))).toBe(true);
    assertValidInverseResult(resLin2x2);

    // 4) 1 incógnita 'K' solo en c (con b0 coincidente y con b0 discrepante -> advertencia)
    const res1KMatch = solveInverseDesign({
      kind: 'by-target-zeta-wn',
      targetZeta: 0.8,
      targetWn: 5,
      unknowns: ['K'],
      baseCoeffs: { b0: 8, c0: 2, c_K: 1 },
    });
    expect(res1KMatch.solvedParams?.['K']).toBeCloseTo(23, 6);
    expect(res1KMatch.warnings).toEqual([]);
    assertValidInverseResult(res1KMatch);

    const res1KMismatch = solveInverseDesign({
      kind: 'by-target-zeta-wn',
      targetZeta: 0.5,
      targetWn: 5,
      unknowns: ['K'],
      baseCoeffs: { b0: -2, c0: 2 },
    });
    expect(res1KMismatch.isStable).toBe(false);
    expect(res1KMismatch.warnings.length).toBeGreaterThanOrEqual(2);
    assertValidInverseResult(res1KMismatch);

    // 5) 1 incógnita 'a' solo en b (con coeficiente explícito b_a sin c_a, y con c0 discrepante)
    const res1AMatch = solveInverseDesign({
      kind: 'by-target-zeta-wn',
      targetZeta: 0.5,
      targetWn: 4,
      unknowns: ['a'],
      baseCoeffs: { b0: 1, b_a: 2, c0: 16 },
    });
    expect(res1AMatch.solvedParams?.['a']).toBeCloseTo(1.5, 6);
    expect(res1AMatch.warnings).toEqual([]);
    assertValidInverseResult(res1AMatch);

    const res1AMismatch = solveInverseDesign({
      kind: 'by-target-zeta-wn',
      targetZeta: 0.5,
      targetWn: 4,
      unknowns: ['a'],
      baseCoeffs: { b0: 1, c0: 9 },
    });
    expect(res1AMismatch.warnings.length).toBeGreaterThan(0);
    assertValidInverseResult(res1AMismatch);

    // 6) 1 incógnita que aparece en b y c simultáneamente (consistente y sobredeterminada)
    const res1BothConsistent = solveInverseDesign({
      kind: 'by-target-zeta-wn',
      targetZeta: 0.5,
      targetWn: 2,
      unknowns: ['K'],
      baseCoeffs: { b_K: 1, c_K: 2 }, // b=2 -> K=2; c=4 -> K=2
    });
    expect(res1BothConsistent.solvedParams?.['K']).toBeCloseTo(2, 6);
    expect(res1BothConsistent.warnings).toEqual([]);
    assertValidInverseResult(res1BothConsistent);

    const res1BothOver = solveInverseDesign({
      kind: 'by-target-zeta-wn',
      targetZeta: 0.5,
      targetWn: 2,
      unknowns: ['K'],
      baseCoeffs: { b_K: 1, c_K: 1 }, // c=4 -> K=4, b=2 -> K=2
    });
    expect(res1BothOver.warnings.some((w) => w.includes('sobredeterminado'))).toBe(true);
    assertValidInverseResult(res1BothOver);
  });

  it('TC-MA10-04d (RF-24, CT-11, CT-12, RNF-02): error estacionario nulo P(0) = 1 para H y K', () => {
    // 1) CT-12: G = G1 * G2 = 30 * 25 = 750 (estático orden 0) -> H = 749/750 V/mm
    const resCt12 = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'H',
      G: { num: [750], den: [1], hasSymbolicK: false, kMultiplier: 1 },
    });
    expect(resCt12.isStable).toBe(true);
    expect(resCt12.solvedParams?.['H']).toBeCloseTo(749 / 750, 10);
    expect(resCt12.warnings).toEqual([]);
    assertValidInverseResult(resCt12);

    // 2) CT-11: P(s) = K / (s + 3)^2 -> K = 9
    const presetTp4 = getPresetById('TP4-Ej5');
    const resCt11 = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'K',
      P: presetTp4.project.P!,
    });
    expect(resCt11.isStable).toBe(true);
    expect(resCt11.solvedParams?.['K']).toBeCloseTo(9, 6);
    expect(resCt11.warnings).toEqual([]);
    assertValidInverseResult(resCt11);

    // 3) TP8-Ej2 vía G y H: G = 3K/(s^2+8s+2), H = 1/3 -> P(0) = 3K/(2+K) = 1 -> K = 1
    const presetTp8 = getPresetById('TP8-Ej2');
    const resTp8Zse = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'K',
      G: presetTp8.project.G!,
      H: presetTp8.project.H!,
    });
    expect(resTp8Zse.isStable).toBe(true);
    expect(resTp8Zse.solvedParams?.['K']).toBeCloseTo(1, 6);
    assertValidInverseResult(resTp8Zse);

    // 4) Dinámico con solveFor 'H': G(s) = 10/(s+2) -> G(0)=5 -> H = 4/5 = 0,8;
    //    y con K simbólica e integrador G(s) = K/[s(s+4)] -> H = 1
    const resHDyn = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'H',
      G: { num: [10], den: [1, 2], hasSymbolicK: false, kMultiplier: 1 },
    });
    expect(resHDyn.isStable).toBe(true);
    expect(resHDyn.solvedParams?.['H']).toBeCloseTo(0.8, 6);
    assertValidInverseResult(resHDyn);

    const resHIntegrator = solveInverseDesign(
      {
        kind: 'by-zero-steady-error',
        solveFor: 'H',
        G: { num: [1], den: [1, 4, 0], hasSymbolicK: true, kMultiplier: 1 },
      },
      { gainK: 5 }
    );
    expect(resHIntegrator.isStable).toBe(true);
    expect(resHIntegrator.solvedParams?.['H']).toBeCloseTo(1, 6);
    assertValidInverseResult(resHIntegrator);

    // 5) Identidad en sistema tipo 1 (TP7-Ej1b: P(0) = 1 para todo K estable) y caso inestable de identidad
    const presetTp7 = getPresetById('TP7-Ej1b');
    const resType1 = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'K',
      G: presetTp7.project.G!,
      H: presetTp7.project.H!,
    });
    expect(resType1.isStable).toBe(true);
    expect(resType1.warnings.length).toBeGreaterThan(0);
    assertValidInverseResult(resType1);

    const resType1Unstable = solveInverseDesign(
      {
        kind: 'by-zero-steady-error',
        solveFor: 'K',
        G: { num: [1], den: [1, -4, 0], hasSymbolicK: true, kMultiplier: 1 },
        H: { num: [1], den: [1], hasSymbolicK: false, kMultiplier: 1 },
      },
      { gainK: 5 }
    );
    expect(resType1Unstable.isStable).toBe(false);
    assertValidInverseResult(resType1Unstable);

    // 6) Tipo 0 con realimentación unitaria (TP5-Ej7) -> sin solución finita para K
    const presetTp5 = getPresetById('TP5-Ej7');
    const resType0Impossible = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'K',
      G: presetTp5.project.G!,
      H: presetTp5.project.H!,
    });
    expect(resType0Impossible.isStable).toBe(false);
    expect(resType0Impossible.solvedParams).toBeUndefined();
    expect(resType0Impossible.warnings.length).toBeGreaterThan(0);
    assertValidInverseResult(resType0Impossible);

    // 7) K despejada <= 0 pero estable (advertencia de dominio físico)
    const resNegKStable = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'K',
      P: {
        num: [linear(0, -1)],
        den: [linear(1), linear(5)],
        hasSymbolicK: true,
      },
    });
    expect(resNegKStable.isStable).toBe(true);
    expect(resNegKStable.solvedParams?.['K']).toBeCloseTo(-5, 6);
    expect(resNegKStable.warnings.some((w) => w.includes('≤ 0'))).toBe(true);
    assertValidInverseResult(resNegKStable);
  });

  it('TC-MA10-05 (RF-24, SEC-04): bloquea sistemas inestables en error nulo y rechaza entradas fuera de dominio sin NaN/Infinity', () => {
    // 1) Sistema inestable al imponer P(0) = 1 (solveFor K y solveFor H)
    const unstableK = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'K',
      P: {
        num: [linear(0, 1)],
        den: [linear(1), linear(-4), linear(9)],
        hasSymbolicK: true,
      },
    });
    expect(unstableK.isStable).toBe(false);
    expect(unstableK.solvedParams).toBeUndefined();
    expect(unstableK.warnings.length).toBeGreaterThan(0);
    assertValidInverseResult(unstableK);

    // K despejado anula D_P(0; K) (polo en el origen)
    const originPoleK = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'K',
      P: {
        num: [linear(0, 2)],
        den: [linear(1), linear(2), linear(0, 1)], // 2K = K -> K = 0 -> den(0) = 0
        hasSymbolicK: true,
      },
    });
    expect(originPoleK.isStable).toBe(false);
    expect(originPoleK.solvedParams).toBeUndefined();
    assertValidInverseResult(originPoleK);

    // G(s) = 1/(s^2 - 2s + 2) -> G(0)=0.5 -> H=-1 -> D_CL(s) = (s-1)^2 (polos dobles en +1, inestable)
    const unstableH = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'H',
      G: { num: [1], den: [1, -2, 2], hasSymbolicK: false, kMultiplier: 1 },
    });
    expect(unstableH.isStable).toBe(false);
    expect(unstableH.solvedParams).toBeUndefined();
    assertValidInverseResult(unstableH);

    // G(0) = 0 y G con indeterminación 0/0 en s = 0, y denominador cerrado nulo
    const zeroDcH = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'H',
      G: { num: [1, 0], den: [1, 2], hasSymbolicK: false, kMultiplier: 1 },
    });
    expect(zeroDcH.isStable).toBe(false);
    assertValidInverseResult(zeroDcH);

    const zeroOverZeroH = solveInverseDesign({
      kind: 'by-zero-steady-error',
      solveFor: 'H',
      G: { num: [1, 0], den: [1, 2, 0], hasSymbolicK: false, kMultiplier: 1 },
    });
    expect(zeroOverZeroH.isStable).toBe(false);
    assertValidInverseResult(zeroOverZeroH);

    // G(s) = -1/(s-1) con H = (G(0)-1)/G(0) = 0 -> denCL = s-1 (inestable);
    // y caso denominador idénticamente nulo: G = 1/(-1) -> G(0) = -1 -> H = 2 -> denCL = -1 + 2 = 1;
    // para anular denCL: P(s) = 0/(K-K) con K = 0 en den = [linear(0, 1)] -> checkDenominatorStability([0])
    const zeroDenIdent = solveInverseDesign(
      {
        kind: 'by-zero-steady-error',
        solveFor: 'K',
        P: {
          num: [linear(0, 1)],
          den: [linear(0, 1)],
          hasSymbolicK: true,
        },
      },
      { gainK: 0 }
    );
    expect(zeroDenIdent.isStable).toBe(false);
    assertValidInverseResult(zeroDenIdent);

    // 2) Entradas inválidas -> MathParserError controlado
    expect(() => computeZetaFromOvershootPercent(0)).toThrow(MathParserError);
    expect(() => computeZetaFromOvershootPercent(100)).toThrow(MathParserError);
    expect(() => computeZetaFromOvershootPercent(-5)).toThrow(MathParserError);
    expect(() => computeZetaFromOvershootPercent(Number.NaN)).toThrow(MathParserError);

    const qValid: ParametricPolynomial = [linear(1), linear(8), linear(2, 1)];
    expect(() =>
      solveInverseDesign({
        kind: 'by-overshoot-range',
        minSpPercent: 10,
        maxSpPercent: 5,
        characteristicPoly: qValid,
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign(
        {
          kind: 'by-overshoot-range',
          minSpPercent: 5,
          maxSpPercent: 10,
          characteristicPoly: qValid,
        },
        { segmentSamples: 1 }
      )
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-overshoot-range',
        minSpPercent: 5,
        maxSpPercent: 10,
        characteristicPoly: [linear(1), linear(2)], // grado 1
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-overshoot-range',
        minSpPercent: 5,
        maxSpPercent: 10,
        characteristicPoly: [linear(1, 1), linear(4), linear(2)], // a2 depende de K
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-overshoot-range',
        minSpPercent: 5,
        maxSpPercent: 10,
        characteristicPoly: [linear(1), linear(4, 1), linear(2, 1)], // b depende de K
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-overshoot-range',
        minSpPercent: 5,
        maxSpPercent: 10,
        characteristicPoly: [linear(1), linear(4), linear(2)], // sin K
      })
    ).toThrow(MathParserError);

    // by-gain-range inválidos
    expect(() =>
      solveInverseDesign({
        kind: 'by-gain-range',
        kMin: 30,
        kMax: 10,
        characteristicPoly: qValid,
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-gain-range',
        kMin: 1,
        kMax: 5,
        characteristicPoly: [linear(5)], // grado 0
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-gain-range',
        kMin: 1,
        kMax: 5,
        characteristicPoly: Array.from({ length: 10 }, () => linear(1)), // grado 9 > 8
      })
    ).toThrow(MathParserError);

    // by-target-zeta-wn inválidos
    expect(() =>
      solveInverseDesign({
        kind: 'by-target-zeta-wn',
        targetZeta: 0,
        targetWn: 4,
        unknowns: ['K'],
        baseCoeffs: {},
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-target-zeta-wn',
        targetZeta: 0.5,
        targetWn: -2,
        unknowns: ['K'],
        baseCoeffs: {},
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-target-zeta-wn',
        targetZeta: 0.5,
        targetWn: 4,
        unknowns: [],
        baseCoeffs: {},
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-target-zeta-wn',
        targetZeta: 0.5,
        targetWn: 4,
        unknowns: ['K', 'K'],
        baseCoeffs: {},
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-target-zeta-wn',
        targetZeta: 0.5,
        targetWn: 4,
        unknowns: ['K'],
        baseCoeffs: { b_K: 0, c_K: 0 },
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-target-zeta-wn',
        targetZeta: 0.5,
        targetWn: 4,
        unknowns: ['K1', 'K2'],
        baseCoeffs: { b_K1: 1, c_K1: 0, b_prod: 1 }, // c_K1 = 0 con b_prod
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-target-zeta-wn',
        targetZeta: 0.5,
        targetWn: 4,
        unknowns: ['K1', 'K2'],
        baseCoeffs: { c0: 16, c_K1: 1, b_prod: 1 }, // v1 = 0 con b_prod
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-target-zeta-wn',
        targetZeta: 0.5,
        targetWn: 4,
        unknowns: ['K', 'K1'],
        baseCoeffs: { b_K: 0, c_K: 1, b_K1: 0, c_K1: 2 }, // determinante nulo
      })
    ).toThrow(MathParserError);

    // by-zero-steady-error inválidos
    expect(() =>
      solveInverseDesign({
        kind: 'by-zero-steady-error',
        solveFor: 'H',
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-zero-steady-error',
        solveFor: 'K',
      })
    ).toThrow(MathParserError);
    expect(() =>
      solveInverseDesign({
        kind: 'by-zero-steady-error',
        solveFor: 'K',
        P: {
          num: [linear(0, 1)],
          den: Array.from({ length: 10 }, () => linear(1)), // grado 9 > 8
          hasSymbolicK: true,
        },
      })
    ).toThrow(MathParserError);
  });
});
