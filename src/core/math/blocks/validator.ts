import {
  MAX_BLOCK_EDGES,
  MAX_BLOCK_NODES,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type {
  BlockDiagramEdge,
  BlockDiagramNode,
  BlockDiagramState,
  ExtraParamName,
  ParametricRationalFunction,
  TopologyValidationIssue,
} from '../types';
import { parseParametricRational } from '../parser/toRational';

export interface BlockValidationOptions {
  /** Valores numéricos para parámetros adicionales (a, K1, K2) habilitados en bloques (SEC-01) */
  extraParams?: Partial<Record<ExtraParamName, number>>;
  /** Grado polinómico máximo permitido (por defecto 8 según SRS Sec. 1.4 y SEC-04) */
  maxDegree?: number;
}

export interface BlockValidationResult {
  valid: boolean;
  issues: TopologyValidationIssue[];
  parsedBlocks: Record<string, ParametricRationalFunction>;
}

/**
 * Resuelve el signo efectivo de una arista entrante a un punto de suma,
 * priorizando edge.sign y recurriendo a targetNode.data.portSigns[targetHandle].
 */
export function resolveEdgeSign(
  edge: BlockDiagramEdge,
  targetNode: BlockDiagramNode
): '+' | '-' {
  if (edge.sign !== undefined) {
    return edge.sign;
  }
  if (edge.targetHandle && targetNode.data.portSigns) {
    const handleSign = targetNode.data.portSigns[edge.targetHandle];
    if (handleSign !== undefined) {
      return handleSign;
    }
  }
  return '+';
}

function collectReachable(
  startIds: readonly string[],
  adjacency: ReadonlyMap<string, readonly string[]>
): Set<string> {
  const visited = new Set<string>();
  const queue: string[] = [];

  for (const id of startIds) {
    visited.add(id);
    queue.push(id);
  }

  let head = 0;
  while (head < queue.length) {
    const current = queue[head]!;
    head += 1;
    for (const next of adjacency.get(current)!) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  return visited;
}

function parseBlockExpressionOrIssue(
  node: BlockDiagramNode,
  options: BlockValidationOptions,
  maxDegree: number,
  issues: TopologyValidationIssue[],
  parsedBlocks: Record<string, ParametricRationalFunction>
): void {
  const rawExpr = node.data.expression?.trim() ?? '';
  if (rawExpr.length === 0) {
    issues.push({
      code: 'invalid-expression',
      nodeIds: [node.id],
      message: `El bloque "${node.data.label}" requiere una expresión algebraica válida.`,
    });
    return;
  }

  try {
    parsedBlocks[node.id] = parseParametricRational(rawExpr, {
      allowExtraParams: true,
      extraParams: options.extraParams,
      maxDegree,
      minOrder: 0,
    });
  } catch (error) {
    const parserError = error as MathParserError;
    const issueCode: TopologyValidationIssue['code'] =
      parserError.code === 'ZERO_DENOMINATOR' || parserError.code === 'DIVISION_BY_ZERO'
        ? 'zero-denominator'
        : parserError.code === 'DEGREE_EXCEEDED'
          ? 'degree-exceeded'
          : 'invalid-expression';

    issues.push({
      code: issueCode,
      nodeIds: [node.id],
      message: `Bloque "${node.data.label}": ${parserError.message}`,
    });
  }
}

/**
 * Valida exhaustivamente la topología, los límites de seguridad (SEC-04) y las expresiones
 * algebraicas (SEC-01) de un diagrama de bloques antes de ejecutar la reducción canónica (RF-06).
 */
export function validateBlockDiagram(
  diagram: BlockDiagramState,
  options: BlockValidationOptions = {}
): BlockValidationResult {
  const issues: TopologyValidationIssue[] = [];
  const parsedBlocks: Record<string, ParametricRationalFunction> = {};
  const maxDegree = options.maxDegree ?? MAX_POLYNOMIAL_DEGREE;

  if (diagram.nodes.length > MAX_BLOCK_NODES) {
    issues.push({
      code: 'degree-exceeded',
      nodeIds: [],
      message: `El diagrama supera el límite máximo permitido de ${MAX_BLOCK_NODES} nodos (SEC-04).`,
    });
  }

  if (diagram.edges.length > MAX_BLOCK_EDGES) {
    issues.push({
      code: 'degree-exceeded',
      nodeIds: [],
      message: `El diagrama supera el límite máximo permitido de ${MAX_BLOCK_EDGES} aristas (SEC-04).`,
    });
  }

  if (issues.length > 0) {
    return { valid: false, issues, parsedBlocks };
  }

  const nodeMap = new Map<string, BlockDiagramNode>();
  const inputsR: BlockDiagramNode[] = [];
  const outputsY: BlockDiagramNode[] = [];
  const disturbancesN: BlockDiagramNode[] = [];

  for (const node of diagram.nodes) {
    if (nodeMap.has(node.id)) {
      issues.push({
        code: 'invalid-expression',
        nodeIds: [node.id],
        message: `Identificador de nodo duplicado "${node.id}".`,
      });
      continue;
    }
    nodeMap.set(node.id, node);

    if (node.type === 'input-r') {
      inputsR.push(node);
    } else if (node.type === 'output-y') {
      outputsY.push(node);
    } else if (node.type === 'disturbance-n') {
      disturbancesN.push(node);
    } else if (node.type === 'transfer-block' || node.type === 'gain-k') {
      parseBlockExpressionOrIssue(node, options, maxDegree, issues, parsedBlocks);
    }
  }

  if (inputsR.length !== 1) {
    issues.push({
      code: 'missing-input-or-output',
      nodeIds: inputsR.map((n) => n.id),
      message:
        inputsR.length === 0
          ? 'El diagrama debe incluir exactamente una entrada R(s).'
          : 'El diagrama no puede tener más de una entrada R(s).',
    });
  }

  if (outputsY.length !== 1) {
    issues.push({
      code: 'missing-input-or-output',
      nodeIds: outputsY.map((n) => n.id),
      message:
        outputsY.length === 0
          ? 'El diagrama debe incluir exactamente una salida Y(s).'
          : 'El diagrama no puede tener más de una salida Y(s).',
    });
  }

  if (disturbancesN.length > 1) {
    issues.push({
      code: 'missing-input-or-output',
      nodeIds: disturbancesN.map((n) => n.id),
      message: 'El diagrama admite como máximo una perturbación externa N(s) para superposición.',
    });
  }

  const outAdj = new Map<string, string[]>();
  const inAdj = new Map<string, string[]>();
  for (const id of nodeMap.keys()) {
    outAdj.set(id, []);
    inAdj.set(id, []);
  }

  for (const edge of diagram.edges) {
    const hasSource = nodeMap.has(edge.source);
    const hasTarget = nodeMap.has(edge.target);
    if (!hasSource || !hasTarget) {
      const existingIds: string[] = [];
      if (hasSource) {
        existingIds.push(edge.source);
      }
      if (hasTarget) {
        existingIds.push(edge.target);
      }
      issues.push({
        code: 'disconnected-node',
        nodeIds: existingIds,
        message: `La conexión "${edge.id}" referencia un nodo inexistente.`,
      });
      continue;
    }
    outAdj.get(edge.source)!.push(edge.target);
    inAdj.get(edge.target)!.push(edge.source);
  }

  for (const node of nodeMap.values()) {
    const inCount = inAdj.get(node.id)!.length;
    const outCount = outAdj.get(node.id)!.length;

    if ((node.type === 'input-r' || node.type === 'disturbance-n') && inCount > 0) {
      issues.push({
        code: 'open-loop-unclosed',
        nodeIds: [node.id],
        message: `La señal de entrada "${node.data.label}" no puede recibir conexiones entrantes.`,
      });
    }

    if (node.type === 'output-y' && outCount > 0) {
      issues.push({
        code: 'open-loop-unclosed',
        nodeIds: [node.id],
        message: `La salida "${node.data.label}" no puede tener conexiones salientes.`,
      });
    }

    if (node.type !== 'sum-point' && inCount > 1) {
      issues.push({
        code: 'open-loop-unclosed',
        nodeIds: [node.id],
        message: `Múltiples señales convergen en "${node.data.label}" sin un punto de suma.`,
      });
    }
  }

  if (inputsR.length === 1 && outputsY.length === 1) {
    const inputR = inputsR[0]!;
    const outputY = outputsY[0]!;
    const sourceIds = [inputR.id, ...disturbancesN.map((n) => n.id)];

    const reachableFromSources = collectReachable(sourceIds, outAdj);
    const canReachOutput = collectReachable([outputY.id], inAdj);

    if (!canReachOutput.has(inputR.id)) {
      issues.push({
        code: 'open-loop-unclosed',
        nodeIds: [inputR.id, outputY.id],
        message: 'No existe un camino cerrado desde la entrada R(s) hasta la salida Y(s).',
      });
    }

    for (const distNode of disturbancesN) {
      if (!canReachOutput.has(distNode.id)) {
        issues.push({
          code: 'open-loop-unclosed',
          nodeIds: [distNode.id],
          message: `La perturbación "${distNode.data.label}" no alcanza la salida Y(s).`,
        });
      }
    }

    for (const node of nodeMap.values()) {
      if (node.type === 'input-r' || node.type === 'output-y' || node.type === 'disturbance-n') {
        continue;
      }
      if (!reachableFromSources.has(node.id)) {
        issues.push({
          code: 'disconnected-node',
          nodeIds: [node.id],
          message: `El nodo "${node.data.label}" está desconectado de las entradas del diagrama.`,
        });
      } else if (!canReachOutput.has(node.id)) {
        issues.push({
          code: 'open-loop-unclosed',
          nodeIds: [node.id],
          message: `La rama de "${node.data.label}" queda abierta sin cerrar el lazo hacia un punto de suma o hacia Y(s).`,
        });
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    parsedBlocks,
  };
}
