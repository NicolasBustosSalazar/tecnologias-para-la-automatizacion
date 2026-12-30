import {
  DEFAULT_TOLERANCE,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type {
  BlockDiagramEdge,
  BlockDiagramNode,
  BlockDiagramState,
  BlockNodeKind,
  BlockReductionResult,
  BlockReductionStepData,
  CalculationStep,
  ParametricPolynomial,
  ParametricRationalFunction,
  RationalFunction,
  TopologyValidationIssue,
} from '../types';
import { dividePolynomials, isZeroPolynomial, normalizePolynomial } from '../polynomial/operations';
import {
  addParametricPolynomials,
  addParametricRationals,
  hasSymbolicKInPolynomial,
  linear,
  multiplyOpenLoopRationals,
  multiplyParametricPolynomials,
  multiplyParametricRationals,
  negateParametricPolynomial,
  normalizeOpenLoopRational,
  simplifyParametricRational,
  subtractParametricPolynomials,
} from '../polynomial/parametric';
import { formatParametricRationalLatex } from '../polynomial/latex';
import { resolveEdgeSign, validateBlockDiagram } from './validator';
import type { BlockValidationOptions } from './validator';

const UNITY_RATIONAL: ParametricRationalFunction = {
  num: [linear(1, 0)],
  den: [linear(1, 0)],
  hasSymbolicK: false,
};

const NEG_UNITY_RATIONAL: ParametricRationalFunction = {
  num: [linear(-1, 0)],
  den: [linear(1, 0)],
  hasSymbolicK: false,
};

export interface BlockReductionOptions extends BlockValidationOptions {
  /** Decimales de presentación en fórmulas LaTeX de los pasos (RNF-02) */
  decimals?: 2 | 3;
  /** Aplica código de colores semántico SRS Sec. 2.2 en las fórmulas LaTeX */
  semanticColors?: boolean;
}

interface WorkingNode {
  id: string;
  kind: 'input' | 'output' | 'block' | 'sum' | 'branch';
  originalKind: BlockNodeKind;
  label: string;
  position: { x: number; y: number };
  tf?: ParametricRationalFunction;
}

interface WorkingEdge {
  id: string;
  source: string;
  target: string;
  sign: '+' | '-';
}

interface WorkingGraph {
  nodes: WorkingNode[];
  edges: WorkingEdge[];
  nextId: number;
}

interface LastFeedbackPair {
  g: ParametricRationalFunction;
  h: ParametricRationalFunction;
  feedbackSign: '+' | '-';
}

interface SubgraphReductionOutcome {
  tf: ParametricRationalFunction;
  steps: CalculationStep<BlockReductionStepData<BlockDiagramState>>[];
  lastFeedback?: LastFeedbackPair;
}

function flipSign(sign: '+' | '-'): '+' | '-' {
  return sign === '+' ? '-' : '+';
}

function combineSigns(a: '+' | '-', b: '+' | '-'): '+' | '-' {
  return a === b ? '+' : '-';
}

function negateRational(fn: ParametricRationalFunction): ParametricRationalFunction {
  return simplifyParametricRational(negateParametricPolynomial(fn.num), fn.den);
}

function areParametricPolynomialsEqual(
  a: ParametricPolynomial,
  b: ParametricPolynomial
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i += 1) {
    if (
      Math.abs(a[i]!.constant - b[i]!.constant) > DEFAULT_TOLERANCE ||
      Math.abs(a[i]!.kCoeff - b[i]!.kCoeff) > DEFAULT_TOLERANCE
    ) {
      return false;
    }
  }
  return true;
}

function addBlocks(
  a: ParametricRationalFunction,
  b: ParametricRationalFunction,
  maxDegree: number
): ParametricRationalFunction {
  if (areParametricPolynomialsEqual(a.den, b.den)) {
    return simplifyParametricRational(addParametricPolynomials(a.num, b.num), a.den);
  }
  return addParametricRationals(a, b, maxDegree);
}

function canonicalFeedback(
  g: ParametricRationalFunction,
  h: ParametricRationalFunction,
  feedbackSign: '+' | '-',
  maxDegree: number
): ParametricRationalFunction {
  const num = multiplyParametricPolynomials(g.num, h.den, maxDegree);
  const denBase = multiplyParametricPolynomials(g.den, h.den, maxDegree);
  const loopTerm = multiplyParametricPolynomials(g.num, h.num, maxDegree);
  const den =
    feedbackSign === '-'
      ? addParametricPolynomials(denBase, loopTerm)
      : subtractParametricPolynomials(denBase, loopTerm);
  return simplifyParametricRational(num, den);
}

function toOpenLoopRationalOrUndefined(
  fn: ParametricRationalFunction
): RationalFunction | undefined {
  if (hasSymbolicKInPolynomial(fn.den)) {
    return undefined;
  }
  const den = fn.den.map((c) => c.constant);
  if (!hasSymbolicKInPolynomial(fn.num)) {
    return normalizeOpenLoopRational({
      num: fn.num.map((c) => c.constant),
      den,
      hasSymbolicK: false,
      kMultiplier: 1,
    });
  }
  const hasAdditiveConstant = fn.num.some((c) => Math.abs(c.constant) > DEFAULT_TOLERANCE);
  if (hasAdditiveConstant) {
    return undefined;
  }
  return normalizeOpenLoopRational({
    num: fn.num.map((c) => c.kCoeff),
    den,
    hasSymbolicK: true,
    kMultiplier: 1,
  });
}

function extractEquivalents(
  pr: ParametricRationalFunction,
  lastFeedback?: LastFeedbackPair
): {
  equivalentG?: RationalFunction;
  equivalentH?: RationalFunction;
  openLoopGH?: RationalFunction;
} {
  if (lastFeedback) {
    const gOpen = toOpenLoopRationalOrUndefined(lastFeedback.g);
    const effectiveH =
      lastFeedback.feedbackSign === '-' ? lastFeedback.h : negateRational(lastFeedback.h);
    const hOpen = toOpenLoopRationalOrUndefined(effectiveH);

    if (gOpen && hOpen && !(gOpen.hasSymbolicK && hOpen.hasSymbolicK)) {
      return {
        equivalentG: gOpen,
        equivalentH: hOpen,
        openLoopGH: multiplyOpenLoopRationals(gOpen, hOpen),
      };
    }
  }

  // Extracción exacta para lazos anidados con ganancia simbólica K (ej. TP3-Ej8 / CT-01):
  // P(s) = N_P(s) / [D_0(s) + K * N_K(s)]  =>  G(s)H(s) = K * N_K(s) / D_0(s)
  if (pr.hasSymbolicK && hasSymbolicKInPolynomial(pr.den)) {
    const d0 = normalizePolynomial(pr.den.map((c) => c.constant));
    const nK = normalizePolynomial(pr.den.map((c) => c.kCoeff));
    if (!isZeroPolynomial(d0)) {
      const openLoopGH = normalizeOpenLoopRational({
        num: nK,
        den: d0,
        hasSymbolicK: true,
        kMultiplier: 1,
      });

      const numIsPureK =
        hasSymbolicKInPolynomial(pr.num) &&
        pr.num.every((c) => Math.abs(c.constant) <= DEFAULT_TOLERANCE);

      if (numIsPureK) {
        const nPk = normalizePolynomial(pr.num.map((c) => c.kCoeff));
        const equivalentG = normalizeOpenLoopRational({
          num: nPk,
          den: d0,
          hasSymbolicK: true,
          kMultiplier: 1,
        });
        const div = dividePolynomials(nK, nPk);
        const equivalentH = isZeroPolynomial(div.remainder)
          ? normalizeOpenLoopRational({
              num: div.quotient,
              den: [1],
              hasSymbolicK: false,
              kMultiplier: 1,
            })
          : normalizeOpenLoopRational({
              num: nK,
              den: nPk,
              hasSymbolicK: false,
              kMultiplier: 1,
            });
        return { equivalentG, equivalentH, openLoopGH };
      }

      return { openLoopGH };
    }
  }

  return {};
}

function getNode(graph: WorkingGraph, id: string): WorkingNode {
  return graph.nodes.find((n) => n.id === id)!;
}

function getInEdges(graph: WorkingGraph, nodeId: string): WorkingEdge[] {
  return graph.edges.filter((e) => e.target === nodeId);
}

function getOutEdges(graph: WorkingGraph, nodeId: string): WorkingEdge[] {
  return graph.edges.filter((e) => e.source === nodeId);
}

function removeNodeAndIncidentEdges(graph: WorkingGraph, nodeId: string): void {
  graph.nodes = graph.nodes.filter((n) => n.id !== nodeId);
  graph.edges = graph.edges.filter((e) => e.source !== nodeId && e.target !== nodeId);
}

function addEdge(
  graph: WorkingGraph,
  source: string,
  target: string,
  sign: '+' | '-' = '+'
): void {
  graph.nextId += 1;
  graph.edges.push({
    id: `red-e-${graph.nextId}`,
    source,
    target,
    sign,
  });
}

function createWorkingSubgraph(
  diagram: BlockDiagramState,
  parsedBlocks: Record<string, ParametricRationalFunction>,
  activeInputId: string,
  inactiveInputId?: string
): WorkingGraph {
  const nodeMap = new Map(diagram.nodes.map((n) => [n.id, n]));
  const nodes: WorkingNode[] = [];

  for (const node of diagram.nodes) {
    if (node.id === inactiveInputId) {
      continue;
    }
    const kind: WorkingNode['kind'] =
      node.id === activeInputId
        ? 'input'
        : node.type === 'output-y'
          ? 'output'
          : node.type === 'sum-point'
            ? 'sum'
            : node.type === 'branch-point'
              ? 'branch'
              : 'block';

    nodes.push({
      id: node.id,
      kind,
      originalKind: node.type,
      label: node.data.label,
      position: { ...node.position },
      tf: kind === 'block' ? parsedBlocks[node.id] : undefined,
    });
  }

  const edges: WorkingEdge[] = [];
  for (const edge of diagram.edges) {
    if (edge.source === inactiveInputId || edge.target === inactiveInputId) {
      continue;
    }
    const targetNode = nodeMap.get(edge.target);
    edges.push({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sign: targetNode?.type === 'sum-point' ? resolveEdgeSign(edge, targetNode) : '+',
    });
  }

  return { nodes, edges, nextId: edges.length + nodes.length + 1 };
}

function toSnapshot(
  graph: WorkingGraph,
  hasDisturbanceN: boolean,
  formatOptions: { decimals: 2 | 3; semanticColors: boolean }
): BlockDiagramState {
  const nodes: BlockDiagramNode[] = graph.nodes.map((n) => ({
    id: n.id,
    type: n.originalKind,
    position: { ...n.position },
    data: {
      kind: n.originalKind,
      label: n.label,
      ...(n.tf !== undefined
        ? { expression: formatParametricRationalLatex(n.tf, formatOptions) }
        : {}),
    },
  }));

  const edges: BlockDiagramEdge[] = graph.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sign: e.sign,
  }));

  return { nodes, edges, hasDisturbanceN };
}

/**
 * Elimina nodos estructurales triviales (bifurcaciones explícitas, puntos de suma de 1 entrada
 * y ramas huérfanas tras anular una señal en superposición) preservando los signos exactos.
 */
function collapseTrivialNodes(graph: WorkingGraph): void {
  let changed = true;

  while (changed) {
    changed = false;

    // 1. Podar nodos intermedios sin entradas o sin salidas
    const deadNode = graph.nodes.find(
      (n) =>
        n.kind !== 'input' &&
        n.kind !== 'output' &&
        (getInEdges(graph, n.id).length === 0 || getOutEdges(graph, n.id).length === 0)
    );
    if (deadNode) {
      removeNodeAndIncidentEdges(graph, deadNode.id);
      changed = true;
      continue;
    }

    // 2. Colapsar nodos branch-point explícitos en bifurcaciones implícitas sobre su predecesor
    const branchNode = graph.nodes.find((n) => n.kind === 'branch');
    if (branchNode) {
      const inEdge = getInEdges(graph, branchNode.id)[0]!;
      const outEdges = getOutEdges(graph, branchNode.id);
      removeNodeAndIncidentEdges(graph, branchNode.id);
      for (const outEdge of outEdges) {
        addEdge(graph, inEdge.source, outEdge.target, outEdge.sign);
      }
      changed = true;
      continue;
    }

    // 3. Colapsar puntos de suma con 1 sola entrada
    const trivialSum = graph.nodes.find(
      (n) => n.kind === 'sum' && getInEdges(graph, n.id).length === 1
    );
    if (trivialSum) {
      const inEdge = getInEdges(graph, trivialSum.id)[0]!;
      const outEdges = getOutEdges(graph, trivialSum.id);

      if (inEdge.sign === '+') {
        removeNodeAndIncidentEdges(graph, trivialSum.id);
        for (const outEdge of outEdges) {
          addEdge(graph, inEdge.source, outEdge.target, outEdge.sign);
        }
        changed = true;
        continue;
      }

      // Entrada única con signo negativo '-': propagar el signo de forma limpia
      const allTargetsAreSums = outEdges.every((e) => getNode(graph, e.target).kind === 'sum');
      if (allTargetsAreSums) {
        removeNodeAndIncidentEdges(graph, trivialSum.id);
        for (const outEdge of outEdges) {
          addEdge(graph, inEdge.source, outEdge.target, flipSign(outEdge.sign));
        }
        changed = true;
        continue;
      }

      // Si sale a un único bloque cuya única salida entra a un sum-point, invertir ese signo
      if (outEdges.length === 1) {
        const onlyTarget = getNode(graph, outEdges[0]!.target);
        if (onlyTarget.kind === 'block') {
          const targetOuts = getOutEdges(graph, onlyTarget.id);
          if (targetOuts.length === 1 && getNode(graph, targetOuts[0]!.target).kind === 'sum') {
            targetOuts[0]!.sign = flipSign(targetOuts[0]!.sign);
            removeNodeAndIncidentEdges(graph, trivialSum.id);
            addEdge(graph, inEdge.source, onlyTarget.id, '+');
            changed = true;
            continue;
          }
        }
      }

      // Caso general: convertir el sum-point inversor en un bloque de ganancia -1
      trivialSum.kind = 'block';
      trivialSum.originalKind = 'transfer-block';
      trivialSum.label = '-1';
      trivialSum.tf = NEG_UNITY_RATIONAL;
      inEdge.sign = '+';
      changed = true;
    }
  }
}

function tryReduceSeries(
  graph: WorkingGraph,
  maxDegree: number
): { label: string; expr: ParametricRationalFunction; summary: string } | undefined {
  for (const edge of graph.edges) {
    const src = getNode(graph, edge.source);
    const dst = getNode(graph, edge.target);
    if (
      src.kind === 'block' &&
      dst.kind === 'block' &&
      src.id !== dst.id &&
      getOutEdges(graph, src.id).length === 1 &&
      getInEdges(graph, dst.id).length === 1
    ) {
      const combined = multiplyParametricRationals(src.tf!, dst.tf!, maxDegree);
      const dstOuts = getOutEdges(graph, dst.id);
      const combinedLabel = `${src.label}·${dst.label}`;
      const summary = `Reducción en serie de ${src.label} y ${dst.label}: G_eq(s) = (${src.label})·(${dst.label}).`;

      src.tf = combined;
      src.label = combinedLabel;
      removeNodeAndIncidentEdges(graph, dst.id);
      for (const outEdge of dstOuts) {
        addEdge(graph, src.id, outEdge.target, outEdge.sign);
      }

      return { label: combinedLabel, expr: combined, summary };
    }
  }
  return undefined;
}

interface ParallelBranch {
  sourceId: string;
  blockNode?: WorkingNode;
  edgeToSum: WorkingEdge;
  tf: ParametricRationalFunction;
  label: string;
}

function tryReduceParallel(
  graph: WorkingGraph,
  maxDegree: number
): { label: string; expr: ParametricRationalFunction; summary: string } | undefined {
  for (const sumNode of graph.nodes) {
    if (sumNode.kind !== 'sum') {
      continue;
    }

    const inEdges = getInEdges(graph, sumNode.id);
    const branches: ParallelBranch[] = [];

    for (const edgeToSum of inEdges) {
      const prevNode = getNode(graph, edgeToSum.source);
      if (
        prevNode.kind === 'block' &&
        getInEdges(graph, prevNode.id).length === 1 &&
        getOutEdges(graph, prevNode.id).length === 1
      ) {
        const blockIn = getInEdges(graph, prevNode.id)[0]!;
        branches.push({
          sourceId: blockIn.source,
          blockNode: prevNode,
          edgeToSum,
          tf: prevNode.tf!,
          label: prevNode.label,
        });
      } else {
        branches.push({
          sourceId: edgeToSum.source,
          edgeToSum,
          tf: UNITY_RATIONAL,
          label: '1',
        });
      }
    }

    for (let i = 0; i < branches.length; i += 1) {
      for (let j = i + 1; j < branches.length; j += 1) {
        const b1 = branches[i]!;
        const b2 = branches[j]!;
        if (b1.sourceId !== b2.sourceId) {
          continue;
        }

        const signed1 = b1.edgeToSum.sign === '+' ? b1.tf : negateRational(b1.tf);
        const signed2 = b2.edgeToSum.sign === '+' ? b2.tf : negateRational(b2.tf);
        const combined = addBlocks(signed1, signed2, maxDegree);

        if (b1.blockNode) {
          removeNodeAndIncidentEdges(graph, b1.blockNode.id);
        } else {
          graph.edges = graph.edges.filter((e) => e.id !== b1.edgeToSum.id);
        }

        if (b2.blockNode) {
          removeNodeAndIncidentEdges(graph, b2.blockNode.id);
        } else {
          graph.edges = graph.edges.filter((e) => e.id !== b2.edgeToSum.id);
        }

        graph.nextId += 1;
        const newId = `par-${graph.nextId}`;
        const label = `(${b1.edgeToSum.sign === '-' ? '-' : ''}${b1.label} ${b2.edgeToSum.sign} ${b2.label})`;
        graph.nodes.push({
          id: newId,
          kind: 'block',
          originalKind: 'transfer-block',
          label,
          position: { ...sumNode.position },
          tf: combined,
        });
        addEdge(graph, b1.sourceId, newId, '+');
        addEdge(graph, newId, sumNode.id, '+');

        return {
          label,
          expr: combined,
          summary: `Reducción en paralelo en ${sumNode.label}: se combinan ${b1.label} y ${b2.label}.`,
        };
      }
    }
  }
  return undefined;
}

function tryReduceFeedback(
  graph: WorkingGraph,
  maxDegree: number
):
  | {
      expr: ParametricRationalFunction;
      summary: string;
      pair: LastFeedbackPair;
    }
  | undefined {
  for (const sumNode of graph.nodes) {
    if (sumNode.kind !== 'sum') {
      continue;
    }

    const sumOuts = getOutEdges(graph, sumNode.id);

    // Variante A: sumNode -> G (único bloque directo) con realimentación G -> H -> sumNode o G -> sumNode
    if (sumOuts.length === 1) {
      const forwardNode = getNode(graph, sumOuts[0]!.target);
      if (forwardNode.kind === 'block' && getInEdges(graph, forwardNode.id).length === 1) {
        const gOuts = getOutEdges(graph, forwardNode.id);
        for (const gOut of gOuts) {
          // Realimentación directa unitaria G -> sumNode
          if (gOut.target === sumNode.id) {
            const fbSign = gOut.sign;
            const closed = canonicalFeedback(forwardNode.tf!, UNITY_RATIONAL, fbSign, maxDegree);
            const pair: LastFeedbackPair = {
              g: forwardNode.tf!,
              h: UNITY_RATIONAL,
              feedbackSign: fbSign,
            };
            graph.edges = graph.edges.filter((e) => e.id !== gOut.id);
            forwardNode.tf = closed;
            forwardNode.label = `P(${forwardNode.label})`;
            return {
              expr: closed,
              summary: `Reducción canónica del lazo con realimentación unitaria (${fbSign === '-' ? 'negativa' : 'positiva'}) en ${sumNode.label}.`,
              pair,
            };
          }

          // Realimentación con bloque H: G -> H -> sumNode
          const candidateH = getNode(graph, gOut.target);
          if (
            candidateH.kind === 'block' &&
            candidateH.id !== forwardNode.id &&
            getInEdges(graph, candidateH.id).length === 1
          ) {
            const hOuts = getOutEdges(graph, candidateH.id);
            if (hOuts.length === 1 && hOuts[0]!.target === sumNode.id) {
              const fbSign = hOuts[0]!.sign;
              const closed = canonicalFeedback(forwardNode.tf!, candidateH.tf!, fbSign, maxDegree);
              const pair: LastFeedbackPair = {
                g: forwardNode.tf!,
                h: candidateH.tf!,
                feedbackSign: fbSign,
              };
              const summary = `Reducción canónica del lazo (${forwardNode.label} con ${candidateH.label}, realimentación ${fbSign === '-' ? 'negativa' : 'positiva'}) en ${sumNode.label}.`;
              removeNodeAndIncidentEdges(graph, candidateH.id);
              forwardNode.tf = closed;
              forwardNode.label = `P(${forwardNode.label},${candidateH.label})`;
              return { expr: closed, summary, pair };
            }
          }
        }
      }
    }

    // Variante B: rama directa unitaria desde sumNode con realimentación sumNode -> H -> sumNode
    // (ocurre al aplicar superposición con perturbación N(s) inyectada en el punto de suma de salida)
    for (const outEdge of sumOuts) {
      const candidateH = getNode(graph, outEdge.target);
      if (candidateH.kind === 'block' && getInEdges(graph, candidateH.id).length === 1) {
        const hOuts = getOutEdges(graph, candidateH.id);
        if (hOuts.length === 1 && hOuts[0]!.target === sumNode.id) {
          const fbSign = hOuts[0]!.sign;
          const closed = canonicalFeedback(UNITY_RATIONAL, candidateH.tf!, fbSign, maxDegree);
          const pair: LastFeedbackPair = {
            g: UNITY_RATIONAL,
            h: candidateH.tf!,
            feedbackSign: fbSign,
          };
          const hLabel = candidateH.label;
          removeNodeAndIncidentEdges(graph, candidateH.id);

          const remainingOuts = getOutEdges(graph, sumNode.id);
          graph.edges = graph.edges.filter((e) => e.source !== sumNode.id);

          graph.nextId += 1;
          const clId = `fb-${graph.nextId}`;
          graph.nodes.push({
            id: clId,
            kind: 'block',
            originalKind: 'transfer-block',
            label: `1/(1${fbSign === '-' ? '+' : '-'}${hLabel})`,
            position: { ...sumNode.position },
            tf: closed,
          });
          addEdge(graph, sumNode.id, clId, '+');
          for (const rem of remainingOuts) {
            addEdge(graph, clId, rem.target, rem.sign);
          }

          return {
            expr: closed,
            summary: `Reducción canónica con trayectoria directa unitaria y realimentación ${hLabel} (${fbSign === '-' ? 'negativa' : 'positiva'}) en ${sumNode.label}.`,
            pair,
          };
        }
      }
    }
  }
  return undefined;
}

function tryTransposeAdjacentSums(graph: WorkingGraph): { summary: string } | undefined {
  for (const s1 of graph.nodes) {
    if (s1.kind !== 'sum') {
      continue;
    }
    const s1Outs = getOutEdges(graph, s1.id);
    if (s1Outs.length !== 1) {
      continue;
    }
    const s2 = getNode(graph, s1Outs[0]!.target);
    if (s2.kind !== 'sum' || s2.id === s1.id) {
      continue;
    }

    const linkSign = s1Outs[0]!.sign;
    const s1Ins = getInEdges(graph, s1.id);
    const summary = `Transposición y fusión de puntos de suma adyacentes (${s1.label} hacia ${s2.label}).`;

    removeNodeAndIncidentEdges(graph, s1.id);
    for (const inEdge of s1Ins) {
      addEdge(graph, inEdge.source, s2.id, combineSigns(inEdge.sign, linkSign));
    }
    return { summary };
  }
  return undefined;
}

function extractFinalTransferFunction(graph: WorkingGraph): ParametricRationalFunction | undefined {
  if (graph.nodes.length === 2 && graph.edges.length === 1) {
    return UNITY_RATIONAL;
  }

  if (graph.nodes.length === 3 && graph.edges.length === 2) {
    const block = graph.nodes.find((n) => n.kind === 'block')!;
    return block.tf!;
  }

  return undefined;
}

function reduceSubgraph(
  graph: WorkingGraph,
  config: {
    prefix: string;
    startIndex: number;
    hasDisturbanceN: boolean;
    maxDegree: number;
    formatOptions: { decimals: 2 | 3; semanticColors: boolean };
  }
): SubgraphReductionOutcome {
  const steps: CalculationStep<BlockReductionStepData<BlockDiagramState>>[] = [];
  let lastFeedback: LastFeedbackPair | undefined;

  collapseTrivialNodes(graph);

  // Cada regla reduce estrictamente el tamaño del grafo (acotado por SEC-04: <= 50 nodos, <= 100 aristas).
  while (true) {
    const done = extractFinalTransferFunction(graph);
    if (done) {
      return { tf: done, steps, lastFeedback };
    }

    const series = tryReduceSeries(graph, config.maxDegree);
    if (series) {
      collapseTrivialNodes(graph);
      const exprLatex = formatParametricRationalLatex(series.expr, config.formatOptions);
      const stepIndex = config.startIndex + steps.length;
      steps.push({
        id: `${config.prefix}-step-${stepIndex}`,
        index: stepIndex,
        title: 'Reducción de bloques en serie',
        summary: series.summary,
        latexBlocks: [`G_{\\text{serie}}(s) = ${exprLatex}`],
        helpTopicId: 'lazo-cerrado',
        visualLayerState: {
          ruleApplied: 'series',
          snapshot: toSnapshot(graph, config.hasDisturbanceN, config.formatOptions),
          reducedExprLatex: exprLatex,
        },
      });
      continue;
    }

    const parallel = tryReduceParallel(graph, config.maxDegree);
    if (parallel) {
      collapseTrivialNodes(graph);
      const exprLatex = formatParametricRationalLatex(parallel.expr, config.formatOptions);
      const stepIndex = config.startIndex + steps.length;
      steps.push({
        id: `${config.prefix}-step-${stepIndex}`,
        index: stepIndex,
        title: 'Reducción de ramas en paralelo',
        summary: parallel.summary,
        latexBlocks: [`G_{\\text{paralelo}}(s) = ${exprLatex}`],
        helpTopicId: 'lazo-cerrado',
        visualLayerState: {
          ruleApplied: 'parallel',
          snapshot: toSnapshot(graph, config.hasDisturbanceN, config.formatOptions),
          reducedExprLatex: exprLatex,
        },
      });
      continue;
    }

    const feedback = tryReduceFeedback(graph, config.maxDegree);
    if (feedback) {
      lastFeedback = feedback.pair;
      collapseTrivialNodes(graph);
      const exprLatex = formatParametricRationalLatex(feedback.expr, config.formatOptions);
      const stepIndex = config.startIndex + steps.length;
      steps.push({
        id: `${config.prefix}-step-${stepIndex}`,
        index: stepIndex,
        title: 'Reducción canónica de lazo de realimentación',
        summary: feedback.summary,
        latexBlocks: [`P_{\\text{lazo}}(s) = ${exprLatex}`],
        helpTopicId: 'lazo-cerrado',
        visualLayerState: {
          ruleApplied: 'feedback-canonical',
          snapshot: toSnapshot(graph, config.hasDisturbanceN, config.formatOptions),
          reducedExprLatex: exprLatex,
        },
      });
      continue;
    }

    const transpose = tryTransposeAdjacentSums(graph);
    if (transpose) {
      collapseTrivialNodes(graph);
      const stepIndex = config.startIndex + steps.length;
      steps.push({
        id: `${config.prefix}-step-${stepIndex}`,
        index: stepIndex,
        title: 'Transposición de puntos de suma adyacentes',
        summary: transpose.summary,
        latexBlocks: ['\\Sigma_{\\text{eq}} = \\Sigma_1 + \\Sigma_2'],
        helpTopicId: 'lazo-cerrado',
        visualLayerState: {
          ruleApplied: 'sum-transpose',
          snapshot: toSnapshot(graph, config.hasDisturbanceN, config.formatOptions),
          reducedExprLatex: '\\Sigma_{\\text{eq}}',
        },
      });
      continue;
    }

    throw new MathParserError(
      'SYNTAX_ERROR',
      'La topología contiene lazos cruzados que no pudieron reducirse automáticamente con las reglas canónicas.'
    );
  }
}

/**
 * Reduce un diagrama de bloques paso a paso hasta su función de transferencia equivalente P_R(s)
 * y, cuando existe perturbación externa N(s), aplica superposición lineal para obtener P_N(s)
 * y Y(s) = P_R(s)R(s) + P_N(s)N(s) (RF-06, RF-07, CT-01, CT-12, CT-13).
 *
 * Admite ganancias estáticas de orden 0 (CT-12 y CT-13) sin alterar radiography.ts.
 * Nunca lanza excepciones no controladas: todo fallo algebraico o topológico se devuelve en issues.
 */
export function reduceBlockDiagram(
  diagram: BlockDiagramState,
  options: BlockReductionOptions = {}
): BlockReductionResult<BlockDiagramState> {
  const maxDegree = options.maxDegree ?? MAX_POLYNOMIAL_DEGREE;
  const formatOptions = {
    decimals: options.decimals ?? 3,
    semanticColors: options.semanticColors ?? false,
  };

  const validation = validateBlockDiagram(diagram, options);
  if (!validation.valid) {
    return {
      valid: false,
      issues: validation.issues,
      steps: [],
    };
  }

  const inputR = diagram.nodes.find((n) => n.type === 'input-r')!;
  const disturbanceN = diagram.nodes.find((n) => n.type === 'disturbance-n');
  const hasDisturbance = disturbanceN !== undefined;

  try {
    // 1. Subproblema principal: P_R(s) = Y(s)/R(s) (con N(s) = 0 si existe perturbación)
    const graphR = createWorkingSubgraph(diagram, validation.parsedBlocks, inputR.id, disturbanceN?.id);
    const outcomeR = reduceSubgraph(graphR, {
      prefix: 'pr',
      startIndex: 0,
      hasDisturbanceN: false,
      maxDegree,
      formatOptions,
    });

    const pr = outcomeR.tf;
    const steps: CalculationStep<BlockReductionStepData<BlockDiagramState>>[] = [...outcomeR.steps];
    const prLatex = formatParametricRationalLatex(pr, formatOptions);

    if (steps.length === 0) {
      steps.push({
        id: 'pr-step-0',
        index: 0,
        title: 'Función de transferencia directa P_R(s)',
        summary: 'El diagrama ya se encuentra en forma reducida de un único bloque.',
        latexBlocks: [`P_R(s) = \\frac{Y(s)}{R(s)} = ${prLatex}`],
        helpTopicId: 'lazo-cerrado',
        visualLayerState: {
          ruleApplied: 'series',
          snapshot: toSnapshot(graphR, false, formatOptions),
          reducedExprLatex: prLatex,
        },
      });
    }

    const { equivalentG, equivalentH, openLoopGH } = extractEquivalents(pr, outcomeR.lastFeedback);

    if (!hasDisturbance) {
      return {
        valid: true,
        issues: [],
        equivalentG,
        equivalentH,
        openLoopGH,
        pr,
        steps,
      };
    }

    // 2. Subproblema de superposición lineal: P_N(s) = Y(s)/N(s) con R(s) = 0 (RF-06)
    const graphN = createWorkingSubgraph(diagram, validation.parsedBlocks, disturbanceN.id, inputR.id);
    const outcomeN = reduceSubgraph(graphN, {
      prefix: 'pn',
      startIndex: steps.length,
      hasDisturbanceN: true,
      maxDegree,
      formatOptions,
    });

    const pn = outcomeN.tf;
    const pnLatex = formatParametricRationalLatex(pn, formatOptions);
    steps.push(...outcomeN.steps);

    const totalOutputLatex = `Y(s) = \\left(${prLatex}\\right) R(s) + \\left(${pnLatex}\\right) N(s)`;
    const supIndex = steps.length;
    steps.push({
      id: `superposition-step-${supIndex}`,
      index: supIndex,
      title: 'Superposición lineal con perturbación N(s)',
      summary:
        'Se combinan la respuesta a la referencia P_R(s) (con N(s) = 0) y la respuesta a la perturbación P_N(s) (con R(s) = 0).',
      latexBlocks: [
        `P_R(s) = \\left.\\frac{Y(s)}{R(s)}\\right|_{N=0} = ${prLatex}`,
        `P_N(s) = \\left.\\frac{Y(s)}{N(s)}\\right|_{R=0} = ${pnLatex}`,
        totalOutputLatex,
      ],
      helpTopicId: 'lazo-cerrado',
      visualLayerState: {
        ruleApplied: 'superposition-n',
        snapshot: toSnapshot(graphN, true, formatOptions),
        reducedExprLatex: totalOutputLatex,
      },
    });

    return {
      valid: true,
      issues: [],
      equivalentG,
      equivalentH,
      openLoopGH,
      pr,
      pn,
      totalOutputLatex,
      steps,
    };
  } catch (error) {
    const parserError = error as MathParserError;
    const issueCode: TopologyValidationIssue['code'] =
      parserError.code === 'ZERO_DENOMINATOR' || parserError.code === 'DIVISION_BY_ZERO'
        ? 'zero-denominator'
        : parserError.code === 'DEGREE_EXCEEDED'
          ? 'degree-exceeded'
          : parserError.code === 'SYNTAX_ERROR'
            ? 'open-loop-unclosed'
            : 'invalid-expression';

    return {
      valid: false,
      issues: [
        {
          code: issueCode,
          nodeIds: [],
          message: parserError.message,
        },
      ],
      steps: [],
    };
  }
}
