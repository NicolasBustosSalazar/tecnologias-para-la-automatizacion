import { describe, expect, it } from 'vitest';
import type { BlockDiagramState } from '../../../src/core/math/types';
import { evaluateParametricRational } from '../../../src/core/math/polynomial/parametric';
import { validateBlockDiagram } from '../../../src/core/math/blocks/validator';
import { reduceBlockDiagram } from '../../../src/core/math/blocks/reducer';
import { createProjectFromPreset } from '../../../src/data/presetsCatalog';

function makeNode(
  id: string,
  type: BlockDiagramState['nodes'][number]['type'],
  label: string,
  expression?: string,
  portSigns?: Record<string, '+' | '-'>
): BlockDiagramState['nodes'][number] {
  return {
    id,
    type,
    position: { x: 0, y: 0 },
    data: {
      kind: type,
      label,
      ...(expression !== undefined ? { expression } : {}),
      ...(portSigns !== undefined ? { portSigns } : {}),
    },
  };
}

describe('Álgebra de bloques — validador topológico y reductor canónico (RF-06, RF-07)', () => {
  it('TC-MA02-01a: reproduce exactamente CT-01 (TP3-Ej8 lazos anidados con K simbólica)', () => {
    const tp3Ej8 = createProjectFromPreset('TP3-Ej8');
    const diagram = tp3Ej8.blockDiagram!;

    const result = reduceBlockDiagram(diagram);

    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.pr).toBeDefined();
    expect(result.pn).toBeUndefined();
    expect(result.steps.length).toBeGreaterThanOrEqual(2);
    expect(
      result.steps.every((s) => (s.visualLayerState?.snapshot.nodes.length ?? 0) >= 2)
    ).toBe(true);

    // P(s) = K / [(1 + K)s + (1 + 0,1K)]
    expect(result.pr!.hasSymbolicK).toBe(true);
    expect(result.pr!.num).toHaveLength(1);
    expect(result.pr!.num[0]!.constant).toBeCloseTo(0, 10);
    expect(result.pr!.num[0]!.kCoeff).toBeCloseTo(1, 10);

    expect(result.pr!.den).toHaveLength(2);
    expect(result.pr!.den[0]!.constant).toBeCloseTo(1, 10);
    expect(result.pr!.den[0]!.kCoeff).toBeCloseTo(1, 10);
    expect(result.pr!.den[1]!.constant).toBeCloseTo(1, 10);
    expect(result.pr!.den[1]!.kCoeff).toBeCloseTo(0.1, 10);

    // Equivalentes G(s), H(s) y G(s)H(s) extraídos para Radiografía (RF-04)
    expect(result.openLoopGH).toBeDefined();
    expect(result.openLoopGH!.hasSymbolicK).toBe(true);
    expect(result.openLoopGH!.kMultiplier).toBeCloseTo(1, 10);
    expect(result.openLoopGH!.num[0]).toBeCloseTo(1, 10);
    expect(result.openLoopGH!.num[1]).toBeCloseTo(0.1, 10);
    expect(result.openLoopGH!.den).toEqual([1, 1]);

    expect(result.equivalentG).toEqual({
      num: [1],
      den: [1, 1],
      hasSymbolicK: true,
      kMultiplier: 1,
    });
    expect(result.equivalentH).toBeDefined();
    expect(result.equivalentH!.num[0]).toBeCloseTo(1, 10);
    expect(result.equivalentH!.num[1]).toBeCloseTo(0.1, 10);
    expect(result.equivalentH!.den).toEqual([1]);

    // Evaluación en K = 10 -> 10 / (11s + 2)
    const evaluated = evaluateParametricRational(result.pr!, 10);
    expect(evaluated.num).toEqual([10]);
    expect(evaluated.den[0]).toBeCloseTo(11, 10);
    expect(evaluated.den[1]).toBeCloseTo(2, 10);
  });

  it('TC-MA02-01b: reduce exactamente CT-12 (G1=30, G2=25, H=0,05) y CT-13 (G=600, H=0,003) en orden 0', () => {
    const ct12Diagram: BlockDiagramState = {
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum', 'sum-point', 'Σ'),
        makeNode('g1', 'transfer-block', 'G1', '30'),
        makeNode('g2', 'transfer-block', 'G2', '25'),
        makeNode('bp', 'branch-point', 'Bif'),
        makeNode('h', 'transfer-block', 'H', '0,05'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum', sign: '+' },
        { id: 'e2', source: 'sum', target: 'g1' },
        { id: 'e3', source: 'g1', target: 'g2' },
        { id: 'e4', source: 'g2', target: 'bp' },
        { id: 'e5', source: 'bp', target: 'y' },
        { id: 'e6', source: 'bp', target: 'h' },
        { id: 'e7', source: 'h', target: 'sum', sign: '-' },
      ],
      hasDisturbanceN: false,
    };

    const res12 = reduceBlockDiagram(ct12Diagram);
    expect(res12.valid).toBe(true);
    expect(res12.steps.some((s) => s.visualLayerState?.ruleApplied === 'series')).toBe(true);
    expect(res12.steps.some((s) => s.visualLayerState?.ruleApplied === 'feedback-canonical')).toBe(true);
    const p12Value = res12.pr!.num[0]!.constant / res12.pr!.den[0]!.constant;
    expect(p12Value).toBeCloseTo(750 / 38.5, 9);
    expect(res12.equivalentG?.num[0]).toBeCloseTo(750, 9);
    expect(res12.equivalentH?.num[0]).toBeCloseTo(0.05, 9);
    expect(res12.openLoopGH?.num[0]).toBeCloseTo(37.5, 9);

    const ct13Diagram: BlockDiagramState = {
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum', 'sum-point', 'Σ'),
        makeNode('g', 'transfer-block', 'G', '600'),
        makeNode('h', 'transfer-block', 'H', '0,003'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum', sign: '+' },
        { id: 'e2', source: 'sum', target: 'g' },
        { id: 'e3', source: 'g', target: 'y' },
        { id: 'e4', source: 'g', target: 'h' },
        { id: 'e5', source: 'h', target: 'sum', sign: '-' },
      ],
      hasDisturbanceN: false,
    };

    const res13 = reduceBlockDiagram(ct13Diagram);
    expect(res13.valid).toBe(true);
    const p13Value = res13.pr!.num[0]!.constant / res13.pr!.den[0]!.constant;
    expect(p13Value).toBeCloseTo(600 / 2.8, 9);
  });

  it('TC-MA02-02: calcula superposición lineal para perturbación N(s) en salida y en punto intermedio', () => {
    // Caso 1: Perturbación en suma de salida (tipo TP6-Ej10) -> P_N(s) = 1 / (1 + G*H)
    const outputDisturbance: BlockDiagramState = {
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum1', 'sum-point', 'Σ1'),
        makeNode('k', 'gain-k', 'aK', 'a*K'),
        makeNode('g', 'transfer-block', 'G(s)', '1/(s+4)'),
        makeNode('sum2', 'sum-point', 'Σ2'),
        makeNode('n', 'disturbance-n', 'N(s)'),
        makeNode('h', 'transfer-block', 'H(s)', '1'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum1', sign: '+' },
        { id: 'e2', source: 'sum1', target: 'k' },
        { id: 'e3', source: 'k', target: 'g' },
        { id: 'e4', source: 'g', target: 'sum2', sign: '+' },
        { id: 'e5', source: 'n', target: 'sum2', sign: '+' },
        { id: 'e6', source: 'sum2', target: 'y' },
        { id: 'e7', source: 'sum2', target: 'h' },
        { id: 'e8', source: 'h', target: 'sum1', sign: '-' },
      ],
      hasDisturbanceN: true,
    };

    const resOut = reduceBlockDiagram(outputDisturbance, { extraParams: { a: 5 } });
    expect(resOut.valid).toBe(true);
    expect(resOut.pr).toBeDefined();
    expect(resOut.pn).toBeDefined();
    expect(resOut.totalOutputLatex).toContain('R(s)');
    expect(resOut.totalOutputLatex).toContain('N(s)');
    expect(resOut.steps.some((s) => s.visualLayerState?.ruleApplied === 'superposition-n')).toBe(
      true
    );

    // P_R(s) = 5K / (s + 4 + 5K)
    expect(resOut.pr!.num[0]!.kCoeff).toBeCloseTo(5, 10);
    expect(resOut.pr!.den[0]!.constant).toBeCloseTo(1, 10);
    expect(resOut.pr!.den[1]!.constant).toBeCloseTo(4, 10);
    expect(resOut.pr!.den[1]!.kCoeff).toBeCloseTo(5, 10);

    // P_N(s) = (s + 4) / (s + 4 + 5K) = 1 / (1 + 5K/(s+4))
    expect(resOut.pn!.num).toHaveLength(2);
    expect(resOut.pn!.num[0]!.constant).toBeCloseTo(1, 10);
    expect(resOut.pn!.num[1]!.constant).toBeCloseTo(4, 10);
    expect(resOut.pn!.den[0]!.constant).toBeCloseTo(1, 10);
    expect(resOut.pn!.den[1]!.constant).toBeCloseTo(4, 10);
    expect(resOut.pn!.den[1]!.kCoeff).toBeCloseTo(5, 10);

    // Caso 2: Perturbación intermedia entre G1 y G2 -> P_N(s) = G2 / (1 + G1*G2*H)
    const midDisturbance: BlockDiagramState = {
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum1', 'sum-point', 'Σ1'),
        makeNode('g1', 'transfer-block', 'G1', '2K/(s+1)'),
        makeNode('sum2', 'sum-point', 'Σ2'),
        makeNode('n', 'disturbance-n', 'N(s)'),
        makeNode('g2', 'transfer-block', 'G2', '3/(s+2)'),
        makeNode('h', 'transfer-block', 'H', '1'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum1', sign: '+' },
        { id: 'e2', source: 'sum1', target: 'g1' },
        { id: 'e3', source: 'g1', target: 'sum2', sign: '+' },
        { id: 'e4', source: 'n', target: 'sum2', sign: '+' },
        { id: 'e5', source: 'sum2', target: 'g2' },
        { id: 'e6', source: 'g2', target: 'y' },
        { id: 'e7', source: 'g2', target: 'h' },
        { id: 'e8', source: 'h', target: 'sum1', sign: '-' },
      ],
      hasDisturbanceN: true,
    };

    const resMid = reduceBlockDiagram(midDisturbance);
    expect(resMid.valid).toBe(true);
    // P_R(s) = 6K / (s^2 + 3s + 2 + 6K)
    expect(resMid.pr!.num[0]!.kCoeff).toBeCloseTo(6, 10);
    expect(resMid.pr!.den.map((c) => [c.constant, c.kCoeff])).toEqual([
      [1, 0],
      [3, 0],
      [2, 6],
    ]);
    // P_N(s) = 3(s+1) / (s^2 + 3s + 2 + 6K)
    expect(resMid.pn!.num.map((c) => [c.constant, c.kCoeff])).toEqual([
      [3, 0],
      [3, 0],
    ]);
    expect(resMid.pn!.den.map((c) => [c.constant, c.kCoeff])).toEqual([
      [1, 0],
      [3, 0],
      [2, 6],
    ]);
  });

  it('soporta reglas parallel, sum-transpose, realimentación unitaria/positiva y cadena abierta', () => {
    // Paralelo con dos bloques + cable directo + realimentación unitaria
    const parallelDiagram: BlockDiagramState = {
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum1', 'sum-point', 'Σ1'),
        makeNode('bp', 'branch-point', 'B1'),
        makeNode('g1', 'transfer-block', 'G1', '2/(s+1)'),
        makeNode('g2', 'transfer-block', 'G2', '3/(s+1)'),
        makeNode('sum2', 'sum-point', 'Σ2'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum1', sign: '+' },
        { id: 'e2', source: 'sum1', target: 'bp' },
        { id: 'e3', source: 'bp', target: 'g1' },
        { id: 'e4', source: 'bp', target: 'g2' },
        { id: 'e5', source: 'g1', target: 'sum2', sign: '+' },
        { id: 'e6', source: 'g2', target: 'sum2', sign: '+' },
        { id: 'e7', source: 'sum2', target: 'y' },
        // Realimentación directa unitaria negativa sin bloque H
        { id: 'e8', source: 'sum2', target: 'sum1', sign: '-' },
      ],
      hasDisturbanceN: false,
    };

    const resPar = reduceBlockDiagram(parallelDiagram);
    expect(resPar.valid).toBe(true);
    expect(resPar.steps.some((s) => s.visualLayerState?.ruleApplied === 'parallel')).toBe(true);
    // G_par = 5/(s+1), P = 5 / (s + 6)
    expect(resPar.pr!.num[0]!.constant).toBeCloseTo(5, 10);
    expect(resPar.pr!.den.map((c) => c.constant)).toEqual([1, 6]);

    // Realimentación positiva con G = 2/(s+5), H = 1 -> P = 2 / (s + 3)
    const posFeedback: BlockDiagramState = {
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum', 'sum-point', 'Σ', undefined, { in: '+', fb: '+' }),
        makeNode('g', 'transfer-block', 'G', '2/(s+5)'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum', targetHandle: 'in' },
        { id: 'e2', source: 'sum', target: 'g' },
        { id: 'e3', source: 'g', target: 'y' },
        { id: 'e4', source: 'g', target: 'sum', targetHandle: 'fb' },
      ],
      hasDisturbanceN: false,
    };

    const resPos = reduceBlockDiagram(posFeedback);
    expect(resPos.valid).toBe(true);
    expect(resPos.pr!.num[0]!.constant).toBeCloseTo(2, 10);
    expect(resPos.pr!.den.map((c) => c.constant)).toEqual([1, 3]);

    // Lazo con dos puntos de suma adyacentes + paralelo directo (sum-transpose)
    const transposeDiagram: BlockDiagramState = {
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum1', 'sum-point', 'Σ1'),
        makeNode('sum2', 'sum-point', 'Σ2'),
        makeNode('g1', 'transfer-block', 'G1', '2/(s+3)'),
        makeNode('h1', 'transfer-block', 'H1', '1'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum1', sign: '+' },
        { id: 'e2', source: 'sum1', target: 'sum2', sign: '+' },
        { id: 'e3', source: 'sum2', target: 'g1' },
        { id: 'e4', source: 'r', target: 'sum2', sign: '+' },
        { id: 'e5', source: 'g1', target: 'h1' },
        { id: 'e6', source: 'h1', target: 'sum1', sign: '-' },
        { id: 'e7', source: 'g1', target: 'y' },
      ],
      hasDisturbanceN: false,
    };

    const resTr = reduceBlockDiagram(transposeDiagram);
    expect(resTr.valid).toBe(true);
    expect(resTr.steps.some((s) => s.visualLayerState?.ruleApplied === 'sum-transpose')).toBe(true);
    // Y = G1*(R + (R - H1*Y)) = 2*G1*R - G1*H1*Y => Y/R = 2*G1/(1 + G1) = 4/(s+5)
    expect(resTr.pr!.num[0]!.constant).toBeCloseTo(4, 10);
    expect(resTr.pr!.den.map((c) => c.constant)).toEqual([1, 5]);

    // Cadena abierta simple (sin lazo de realimentación): R -> G1 -> Y
    const openChain: BlockDiagramState = {
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('g', 'transfer-block', 'G(s)', '3/(s+2)'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'g' },
        { id: 'e2', source: 'g', target: 'y' },
      ],
      hasDisturbanceN: false,
    };
    const resOpen = reduceBlockDiagram(openChain);
    expect(resOpen.valid).toBe(true);
    expect(resOpen.openLoopGH).toBeUndefined();
    expect(resOpen.pr!.num[0]!.constant).toBeCloseTo(3, 10);
    expect(resOpen.pr!.den.map((c) => c.constant)).toEqual([1, 2]);
  });

  it('TC-MA02-03: detecta y reporta errores topológicos, expresiones inválidas, denominador nulo y límites SEC-04 sin lanzar excepciones', () => {
    // 1. Falta R(s) o Y(s)
    const missingIO = reduceBlockDiagram({
      nodes: [makeNode('g', 'transfer-block', 'G', '1/(s+1)')],
      edges: [],
      hasDisturbanceN: false,
    });
    expect(missingIO.valid).toBe(false);
    expect(missingIO.issues.some((i) => i.code === 'missing-input-or-output')).toBe(true);

    // 2. Bloque desconectado
    const disconnected = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('g1', 'transfer-block', 'G1', '1/(s+1)'),
        makeNode('orphan', 'transfer-block', 'G_suelto', '2/(s+3)'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'g1' },
        { id: 'e2', source: 'g1', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(disconnected.valid).toBe(false);
    expect(disconnected.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'disconnected-node',
          nodeIds: ['orphan'],
        }),
      ])
    );

    // 3. Lazo sin cierre (rama H sale de G1 pero no vuelve a ningún punto de suma)
    const unclosedLoop = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('g1', 'transfer-block', 'G1', '1/(s+1)'),
        makeNode('h-open', 'transfer-block', 'H_abierto', '0,5'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'g1' },
        { id: 'e2', source: 'g1', target: 'y' },
        { id: 'e3', source: 'g1', target: 'h-open' },
      ],
      hasDisturbanceN: false,
    });
    expect(unclosedLoop.valid).toBe(false);
    expect(unclosedLoop.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'open-loop-unclosed',
          nodeIds: ['h-open'],
        }),
      ])
    );

    // 4. Denominador nulo en bloque: 1/(s-s)
    const zeroDen = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('g-bad', 'transfer-block', 'G_nulo', '1/(s-s)'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'g-bad' },
        { id: 'e2', source: 'g-bad', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(zeroDen.valid).toBe(false);
    expect(zeroDen.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'zero-denominator',
          nodeIds: ['g-bad'],
        }),
      ])
    );

    // 5. Denominador nulo en lazo cerrado: realimentación positiva con G=1, H=1 -> 1 - 1 = 0
    const zeroLoopDen = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum', 'sum-point', 'Σ'),
        makeNode('g', 'transfer-block', 'G', '1'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum', sign: '+' },
        { id: 'e2', source: 'sum', target: 'g' },
        { id: 'e3', source: 'g', target: 'y' },
        { id: 'e4', source: 'g', target: 'sum', sign: '+' },
      ],
      hasDisturbanceN: false,
    });
    expect(zeroLoopDen.valid).toBe(false);
    expect(zeroLoopDen.issues.some((i) => i.code === 'zero-denominator')).toBe(true);

    // 6. Grado > 8 y payload malicioso SEC-01 (alert(1))
    const badExpr = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('g-deg', 'transfer-block', 'G_deg', '1/(s^9+1)'),
        makeNode('g-xss', 'transfer-block', 'G_xss', 'alert(1)'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'g-deg' },
        { id: 'e2', source: 'g-deg', target: 'g-xss' },
        { id: 'e3', source: 'g-xss', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(badExpr.valid).toBe(false);
    expect(badExpr.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'degree-exceeded', nodeIds: ['g-deg'] }),
        expect.objectContaining({ code: 'invalid-expression', nodeIds: ['g-xss'] }),
      ])
    );

    // 7. Límites SEC-04 (> 50 nodos y > 100 aristas)
    const manyNodes = Array.from({ length: 51 }, (_, idx) =>
      makeNode(`n-${idx}`, 'transfer-block', `G${idx}`, '1')
    );
    const tooManyNodes = validateBlockDiagram({
      nodes: manyNodes,
      edges: [],
      hasDisturbanceN: false,
    });
    expect(tooManyNodes.valid).toBe(false);
    expect(tooManyNodes.issues.some((i) => i.code === 'degree-exceeded')).toBe(true);

    const manyEdges = Array.from({ length: 101 }, (_, idx) => ({
      id: `e-${idx}`,
      source: 'r',
      target: 'y',
    }));
    const tooManyEdges = validateBlockDiagram({
      nodes: [makeNode('r', 'input-r', 'R(s)'), makeNode('y', 'output-y', 'Y(s)')],
      edges: manyEdges,
      hasDisturbanceN: false,
    });
    expect(tooManyEdges.valid).toBe(false);
    expect(tooManyEdges.issues.some((i) => i.code === 'degree-exceeded')).toBe(true);

    // 8. No linealidad en K durante reducción (K en serie con K -> K^2)
    const nonlinearK = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('k1', 'gain-k', 'K', 'K'),
        makeNode('k2', 'gain-k', '2K', '2K'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'k1' },
        { id: 'e2', source: 'k1', target: 'k2' },
        { id: 'e3', source: 'k2', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(nonlinearK.valid).toBe(false);
    expect(nonlinearK.issues.some((i) => i.code === 'invalid-expression')).toBe(true);
  });

  it('cubre validaciones topológicas adicionales y casos borde algebraicos del reductor', () => {
    // Validaciones: bloque vacío, IDs duplicados, múltiples R/Y/N, aristas colgantes, puertos inválidos, caminos cortados
    const emptyExpr = validateBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('g-empty', 'transfer-block', 'G', '   '),
        makeNode('g-undef', 'gain-k', 'K'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'g-empty' },
        { id: 'e2', source: 'g-empty', target: 'g-undef' },
        { id: 'e3', source: 'g-undef', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(emptyExpr.valid).toBe(false);
    expect(emptyExpr.issues.filter((i) => i.code === 'invalid-expression')).toHaveLength(2);

    const dupAndMultiIO = validateBlockDiagram({
      nodes: [
        makeNode('r1', 'input-r', 'R1'),
        makeNode('r2', 'input-r', 'R2'),
        makeNode('y1', 'output-y', 'Y1'),
        makeNode('y2', 'output-y', 'Y2'),
        makeNode('n1', 'disturbance-n', 'N1'),
        makeNode('n2', 'disturbance-n', 'N2'),
        makeNode('r1', 'transfer-block', 'Dup', '1'),
      ],
      edges: [
        { id: 'bad-1', source: 'ghost', target: 'y1' },
        { id: 'bad-2', source: 'r1', target: 'ghost2' },
        { id: 'bad-3', source: 'ghost3', target: 'ghost4' },
        { id: 'in-r', source: 'r2', target: 'r1' },
        { id: 'out-y', source: 'y1', target: 'y2' },
        { id: 'conv-1', source: 'r1', target: 'y2' },
      ],
      hasDisturbanceN: true,
    });
    expect(dupAndMultiIO.valid).toBe(false);
    expect(dupAndMultiIO.issues.some((i) => i.code === 'missing-input-or-output')).toBe(true);
    expect(dupAndMultiIO.issues.some((i) => i.code === 'disconnected-node')).toBe(true);
    expect(dupAndMultiIO.issues.some((i) => i.code === 'open-loop-unclosed')).toBe(true);

    // R(s) y N(s) sin camino hacia Y(s)
    const cutPath = validateBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('n', 'disturbance-n', 'N(s)'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [],
      hasDisturbanceN: true,
    });
    expect(cutPath.valid).toBe(false);
    expect(cutPath.issues.filter((i) => i.code === 'open-loop-unclosed')).toHaveLength(2);

    // Conexión directa R -> Y (ganancia unitaria) y sum-point con portSigns sin handle coincidente
    const directWire = reduceBlockDiagram({
      nodes: [makeNode('r', 'input-r', 'R(s)'), makeNode('y', 'output-y', 'Y(s)')],
      edges: [{ id: 'e1', source: 'r', target: 'y' }],
      hasDisturbanceN: false,
    });
    expect(directWire.valid).toBe(true);
    expect(directWire.pr!.num[0]!.constant).toBe(1);

    // Paralelo con denominadores diferentes (mismo grado y distinto grado) + signos negativos + bloque en rama N(s)
    const diffDenParallel = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('g1', 'transfer-block', 'G1', '1/(s+1)'),
        makeNode('g2', 'transfer-block', 'G2', '2/(s+2)'),
        makeNode('g3', 'transfer-block', 'G3', '1/(s+3)'),
        makeNode('gn', 'transfer-block', 'Gn', '2'),
        makeNode('n', 'disturbance-n', 'N(s)'),
        makeNode('sum1', 'sum-point', 'Σ1', undefined, { a: '+' }),
        makeNode('sum2', 'sum-point', 'Σ2'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'g1' },
        { id: 'e2', source: 'r', target: 'g2' },
        { id: 'e3', source: 'r', target: 'g3' },
        { id: 'e4', source: 'g1', target: 'sum1', sign: '-' },
        { id: 'e5', source: 'g2', target: 'sum1', sign: '-' },
        { id: 'e6', source: 'g3', target: 'sum1', targetHandle: 'unknown' },
        { id: 'e7', source: 'sum1', target: 'sum2', targetHandle: 'no-portsigns' },
        { id: 'e8', source: 'n', target: 'gn' },
        { id: 'e9', source: 'gn', target: 'sum2' },
        { id: 'e10', source: 'sum2', target: 'y' },
      ],
      hasDisturbanceN: true,
    });
    expect(diffDenParallel.valid).toBe(true);
    expect(diffDenParallel.pn!.num[0]!.constant).toBeCloseTo(2, 10);

    // Sum-point inversor (entrada única '-') hacia otro sum-point, hacia salida directa, y realimentación positiva con bloque H y Variante B positiva
    const sumInvertToSumAndPosFb = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum1', 'sum-point', 'Σ1'),
        makeNode('sum2', 'sum-point', 'Σ2'),
        makeNode('n', 'disturbance-n', 'N(s)'),
        makeNode('h', 'transfer-block', 'H', '0,5/(s+1)'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum1', sign: '+' },
        { id: 'e2', source: 'sum1', target: 'sum2', sign: '+' },
        { id: 'e3', source: 'n', target: 'sum2', sign: '+' },
        { id: 'e4', source: 'sum2', target: 'y' },
        { id: 'e5', source: 'sum2', target: 'h' },
        { id: 'e6', source: 'h', target: 'sum1', sign: '-' },
      ],
      hasDisturbanceN: true,
    });
    expect(sumInvertToSumAndPosFb.valid).toBe(true);
    // P_N(s) = 1 / (1 + 0,5/(s+1)) = (s+1)/(s+1,5)
    expect(sumInvertToSumAndPosFb.pn!.num.map((c) => c.constant)).toEqual([1, 1]);
    expect(sumInvertToSumAndPosFb.pn!.den[1]!.constant).toBeCloseTo(1.5, 10);

    // Sum-point inversor directo hacia output (R --(-)--> Σ -> Y) y realimentación positiva con bloque H
    const invertAndPosBlock = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sumInv', 'sum-point', 'Σinv'),
        makeNode('sumFb', 'sum-point', 'Σfb'),
        makeNode('g', 'transfer-block', 'G', '1/(s+4)'),
        makeNode('h', 'transfer-block', 'H', '2'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sumInv', sign: '-' },
        { id: 'e2', source: 'sumInv', target: 'sumFb', sign: '-' },
        { id: 'e3', source: 'sumFb', target: 'g' },
        { id: 'e4', source: 'g', target: 'h' },
        { id: 'e5', source: 'h', target: 'sumFb', sign: '+' },
        { id: 'e6', source: 'g', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(invertAndPosBlock.valid).toBe(true);
    // Doble inversión (- y -) = +, G/(1 - GH) = 1/(s+2)
    expect(invertAndPosBlock.pr!.num[0]!.constant).toBeCloseTo(1, 10);
    expect(invertAndPosBlock.pr!.den.map((c) => c.constant)).toEqual([1, 2]);

    // Sum-point inversor que sale directamente a output (ganancia -1) y variante B positiva con N(s)
    const invToOutputAndPosVarB = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum1', 'sum-point', 'Σ1'),
        makeNode('g', 'transfer-block', 'G', '1/(s+3)'),
        makeNode('sum2', 'sum-point', 'Σ2'),
        makeNode('n', 'disturbance-n', 'N(s)'),
        makeNode('h', 'transfer-block', 'H', '1'),
        makeNode('sumOut', 'sum-point', 'Σout'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum1', sign: '+' },
        { id: 'e2', source: 'sum1', target: 'g' },
        { id: 'e3', source: 'g', target: 'sum2', sign: '+' },
        { id: 'e4', source: 'n', target: 'sum2', sign: '+' },
        { id: 'e5', source: 'sum2', target: 'h' },
        { id: 'e6', source: 'h', target: 'sum1', sign: '+' },
        { id: 'e7', source: 'sum2', target: 'sumOut', sign: '-' },
        { id: 'e8', source: 'sumOut', target: 'y' },
      ],
      hasDisturbanceN: true,
    });
    expect(invToOutputAndPosVarB.valid).toBe(true);
    // En lazo positivo: 1/(1 - 1/(s+3)) = (s+3)/(s+2), invertido en salida => -(s+3)/(s+2)
    expect(invToOutputAndPosVarB.pn!.num[0]!.constant).toBeCloseTo(-1, 10);

    // Extracción de equivalentes cuando numerador tiene constante + K (no multiplicativo puro),
    // cuando H es fracción no entera (nK no divisible por nPk), y cuando d0 = 0
    const nonMultK = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum', 'sum-point', 'Σ'),
        makeNode('g', 'transfer-block', 'G', '(K+1)/(s+2)'),
        makeNode('h', 'transfer-block', 'H', '1'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum', sign: '+' },
        { id: 'e2', source: 'sum', target: 'g' },
        { id: 'e3', source: 'g', target: 'h' },
        { id: 'e4', source: 'h', target: 'sum', sign: '-' },
        { id: 'e5', source: 'g', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(nonMultK.valid).toBe(true);
    expect(nonMultK.openLoopGH).toBeDefined();
    expect(nonMultK.equivalentG).toBeUndefined();

    const fracH = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum1', 'sum-point', 'Σ1'),
        makeNode('sum2', 'sum-point', 'Σ2'),
        makeNode('g', 'transfer-block', 'G', 'K*(s+2)/(s+1)'),
        makeNode('h1', 'transfer-block', 'H1', '1/(s+3)'),
        makeNode('h2', 'transfer-block', 'H2', '1'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum1', sign: '+' },
        { id: 'e2', source: 'sum1', target: 'sum2', sign: '+' },
        { id: 'e3', source: 'sum2', target: 'g' },
        { id: 'e4', source: 'g', target: 'h1' },
        { id: 'e5', source: 'h1', target: 'sum2', sign: '-' },
        { id: 'e6', source: 'g', target: 'h2' },
        { id: 'e7', source: 'h2', target: 'sum1', sign: '-' },
        { id: 'e8', source: 'g', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(fracH.valid).toBe(true);
    expect(fracH.equivalentH).toBeDefined();

    const pureKDen = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('g', 'transfer-block', 'G', '1/(K*s+K)'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'g' },
        { id: 'e2', source: 'g', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(pureKDen.valid).toBe(true);
    expect(pureKDen.openLoopGH).toBeUndefined();

    // Grado > 8 durante la reducción (5 + 5 = 10 > 8) -> code: 'degree-exceeded'
    const degOverflowInSeries = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('g1', 'transfer-block', 'G1', '1/(s^5+1)'),
        makeNode('g2', 'transfer-block', 'G2', '1/(s^5+2)'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'g1' },
        { id: 'e2', source: 'g1', target: 'g2' },
        { id: 'e3', source: 'g2', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(degOverflowInSeries.valid).toBe(false);
    expect(degOverflowInSeries.issues[0]?.code).toBe('degree-exceeded');

    // Sum-point inversor (única entrada '-') con múltiples salidas en paralelo (se convierte en bloque -1)
    const invFanOut = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sumInv', 'sum-point', 'Σinv'),
        makeNode('g1', 'transfer-block', 'G1', '1'),
        makeNode('g2', 'transfer-block', 'G2', '2'),
        makeNode('sumOut', 'sum-point', 'Σout'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sumInv', sign: '-' },
        { id: 'e2', source: 'sumInv', target: 'g1' },
        { id: 'e3', source: 'sumInv', target: 'g2' },
        { id: 'e4', source: 'g1', target: 'sumOut', sign: '+' },
        { id: 'e5', source: 'g2', target: 'sumOut', sign: '+' },
        { id: 'e6', source: 'sumOut', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(invFanOut.valid).toBe(true);
    expect(invFanOut.pr!.num[0]!.constant).toBeCloseTo(-3, 10);

    // Lazo cruzado irreductible en puente (sum1 con 2 salidas, sum2/sum3 no adyacentes sin serie/paralelo/lazo directo)
    const irreducibleCrossLoop = reduceBlockDiagram({
      nodes: [
        makeNode('r', 'input-r', 'R(s)'),
        makeNode('sum1', 'sum-point', 'Σ1'),
        makeNode('g1', 'transfer-block', 'G1', '1/(s+1)'),
        makeNode('sum2', 'sum-point', 'Σ2'),
        makeNode('g2', 'transfer-block', 'G2', '1/(s+2)'),
        makeNode('sum3', 'sum-point', 'Σ3'),
        makeNode('h1', 'transfer-block', 'H1', '1'),
        makeNode('h2', 'transfer-block', 'H2', '1'),
        makeNode('y', 'output-y', 'Y(s)'),
      ],
      edges: [
        { id: 'e1', source: 'r', target: 'sum1', sign: '+' },
        { id: 'e2', source: 'sum1', target: 'g1' },
        { id: 'e3', source: 'sum1', target: 'h2' },
        { id: 'e4', source: 'g1', target: 'sum2', sign: '+' },
        { id: 'e5', source: 'r', target: 'sum2', sign: '+' },
        { id: 'e6', source: 'sum2', target: 'g2' },
        { id: 'e7', source: 'g2', target: 'h1' },
        { id: 'e8', source: 'h1', target: 'sum1', sign: '-' },
        { id: 'e9', source: 'g2', target: 'sum3', sign: '+' },
        { id: 'e10', source: 'h2', target: 'sum3', sign: '+' },
        { id: 'e11', source: 'sum3', target: 'y' },
      ],
      hasDisturbanceN: false,
    });
    expect(irreducibleCrossLoop.valid).toBe(false);
    expect(irreducibleCrossLoop.issues[0]?.code).toBe('open-loop-unclosed');
  });
});
