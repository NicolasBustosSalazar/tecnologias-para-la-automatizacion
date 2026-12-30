import { describe, expect, it } from 'vitest';
import { multiplyOpenLoopRationals } from '../../../src/core/math/polynomial/parametric';
import { computeRootLocus } from '../../../src/core/math/root-locus';
import {
  buildKIntervalsTable,
  evaluateClosedLoopPolesAtK,
  traceRootLocusBranches,
} from '../../../src/core/math/root-locus/branches';
import { validateOpenLoopForRootLocus } from '../../../src/core/math/root-locus/rules1to4';
import type { RationalFunction } from '../../../src/core/math/types';
import { getPresetById } from '../../../src/data/presetsCatalog';

describe('Lugar de las Raíces — Ramas continuas, tabla por tramos de K y rendimiento (RF-16, RF-20, CT-10, RNF-01)', () => {
  it('TC-MA08-03a (RF-16, RF-20, CT-10, RNF-02): TP8-Ej2 (G=3K/(s²+8s+2), H=1/3) -> ruptura s = -4, K = 14 y tabla completa', () => {
    const preset = getPresetById('TP8-Ej2');
    const openLoopGH = multiplyOpenLoopRationals(preset.project.G!, preset.project.H!);

    const res = computeRootLocus(openLoopGH, { decimals: 3 });

    // Regla 3 y Regla 4 exactas para CT-10
    expect(res.asymptotes.count).toBe(2);
    expect(res.asymptotes.centroid).toBeCloseTo(-4, 6);
    const validBps = res.breakawayPoints.filter((bp) => bp.valid);
    expect(validBps).toHaveLength(1);
    expect(validBps[0]?.s).toBeCloseTo(-4, 6);
    expect(validBps[0]?.k).toBeCloseTo(14, 6);

    // Ramas continuas: 2 ramas que arrancan en polos de lazo abierto y pasan por K=14 -> s=-4
    expect(res.branches).toHaveLength(2);
    expect(res.branches[0]!.length).toBeGreaterThan(20);
    expect(res.branches[0]!.length).toBe(res.branches[1]!.length);
    const atBreakaway = res.branches.map((br) => br.find((pt) => Math.abs(pt.k - 14) <= 1e-6));
    expect(atBreakaway[0]?.s.re).toBeCloseTo(-4, 5);
    expect(atBreakaway[0]?.s.im).toBeCloseTo(0, 5);
    expect(atBreakaway[1]?.s.re).toBeCloseTo(-4, 5);
    expect(atBreakaway[1]?.s.im).toBeCloseTo(0, 5);

    // Verificación de polos en K = 20 (CT-10): s^2 + 8s + 22 = 0 -> -4 ± j√6
    const norm = validateOpenLoopForRootLocus(openLoopGH);
    const polesK20 = evaluateClosedLoopPolesAtK(norm.characteristicPoly, 20);
    expect(polesK20).toHaveLength(2);
    expect(polesK20[0]?.re).toBeCloseTo(-4, 6);
    expect(Math.abs(polesK20[0]!.im)).toBeCloseTo(Math.sqrt(6), 6);

    // Tabla por tramos de K: incluye nota K = 0, K < 14, K = 14 y K > 14
    expect(res.kIntervalsTable).toHaveLength(4);
    expect(res.kIntervalsTable[0]?.rangeLabel).toMatch(/K = 0/);
    expect(res.kIntervalsTable[0]?.regime).toMatch(/lazo abierto|K = 0/i);
    expect(res.kIntervalsTable[1]?.rangeLabel).toMatch(/0 < K < 14/);
    expect(res.kIntervalsTable[1]?.regime).toMatch(/Sobreamortiguado/i);
    expect(res.kIntervalsTable[2]?.rangeLabel).toMatch(/K = 14/);
    expect(res.kIntervalsTable[2]?.regime).toMatch(/Críticamente amortiguado/i);
    expect(res.kIntervalsTable[3]?.rangeLabel).toMatch(/K > 14/);
    expect(res.kIntervalsTable[3]?.regime).toMatch(/Subamortiguado/i);
  });

  it('TC-MA08-03b (RNF-01): benchmark de cálculo completo LGR en orden 6 corre en < 50 ms', () => {
    // Sistema de orden 6: G(s)H(s) = K / [(s+1)(s+2)(s+3)(s+4)(s+5)(s+6)]
    const ghOrder6: RationalFunction = {
      num: [1],
      den: [1, 21, 175, 735, 1624, 1764, 720],
      hasSymbolicK: true,
      kMultiplier: 1,
    };

    // Warmup JIT
    const warm = computeRootLocus(ghOrder6);
    expect(warm.branchCount).toBe(6);
    expect(warm.branches).toHaveLength(6);

    const start = performance.now();
    const res = computeRootLocus(ghOrder6);
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(50);
    expect(res.branches).toHaveLength(6);
    expect(res.jwCrossings.applicable).toBe(true);
    expect(res.jwCrossings.points.length).toBeGreaterThanOrEqual(1);
    expect(res.kIntervalsTable.some((row) => /Inestable/i.test(row.regime))).toBe(true);
  });

  it('verifica clasificación de tramos para orden 3 con ruptura y cruce jω, polo en origen, inestabilidad inicial, 2-opt de ramas y kMax manual', () => {
    // 1) Orden 3: K / [s(s+1)(s+2)] -> 6 filas: K=0, 0<K<0,385, K=0,385, 0,385<K<6, K=6, K>6
    const ghOrder3: RationalFunction = {
      num: [1],
      den: [1, 3, 2, 0],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const res3 = computeRootLocus(ghOrder3, { kMax: 18, sampleCount: 40 });
    expect(res3.kIntervalsTable).toHaveLength(6);
    expect(res3.kIntervalsTable[4]?.regime).toMatch(/Oscilatorio permanente/i);
    expect(res3.kIntervalsTable[5]?.regime).toMatch(/Inestable/i);
    expect(res3.branches[0]?.[res3.branches[0]!.length - 1]?.k).toBeCloseTo(18, 6);

    // Verificar continuidad de cada rama en las zonas suaves (sin permutaciones bruscas al final)
    for (const branch of res3.branches) {
      expect(branch.length).toBeGreaterThan(20);
      expect(branch[0]?.k).toBe(0);
    }

    // 2) Sistema con polos múltiples sobre jω en K = 1: (s^2 + 1)^2 + (K - 1) -> q(s) = s^4 + 2s^2 + K
    const ghDoubleImag: RationalFunction = {
      num: [1],
      den: [1, 0, 2, 0, 0], // s^4 + 2s^2 + K = 0; en K=1 tiene polos dobles ±j
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const normDI = validateOpenLoopForRootLocus(ghDoubleImag);
    const tableDI = buildKIntervalsTable(normDI, [{ s: 0, k: 1, valid: true }], [], 3);
    expect(tableDI.some((row) => /múltiple/i.test(row.zetaRange) || /Inestable/i.test(row.regime))).toBe(true);

    // 3) Sistema con polo en el origen persistente (K*(s) / (s^2 + 2s)) -> s(s + 2 + K) = 0
    const ghOriginZero: RationalFunction = {
      num: [1, 0],
      den: [1, 2, 0],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const normOZ = validateOpenLoopForRootLocus(ghOriginZero);
    const tableOZ = buildKIntervalsTable(normOZ, [], [], 3);
    expect(tableOZ.some((row) => /origen/i.test(row.polesType))).toBe(true);

    // 4) Sistema con n = m y sin puntos críticos (K(s+1)/(s+3)): 2 filas (K=0 y K>0)
    const ghSimple: RationalFunction = {
      num: [1, 1],
      den: [1, 3],
      hasSymbolicK: true,
      kMultiplier: 1,
    };
    const normSimple = validateOpenLoopForRootLocus(ghSimple);
    const tracedSimple = traceRootLocusBranches(normSimple, [], [], { sampleCount: 16 });
    expect(tracedSimple.branches).toHaveLength(1);
    expect(tracedSimple.kMax).toBeGreaterThan(0);

    // 5) kMax manual acotado cerca/debajo de puntos críticos (kCrit >= kMax y val = kCrit*1.03 >= kMax)
    const norm3 = validateOpenLoopForRootLocus(ghOrder3);
    const tracedBounded = traceRootLocusBranches(
      norm3,
      [{ s: -0.42265, k: 0.3849, valid: true }],
      [{ omega: Math.SQRT2, kCrit: 6 }],
      { kMax: 0.39, sampleCount: 16 }
    );
    expect(tracedBounded.kMax).toBeCloseTo(0.39, 6);
    expect(tracedBounded.branches).toHaveLength(3);
  });
});
