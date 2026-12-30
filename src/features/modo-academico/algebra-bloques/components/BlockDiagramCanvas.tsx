import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  type Connection,
  type Edge,
  type EdgeChangeset,
  type NodeChangeset,
  type ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/style.css';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { resolveEdgeSign } from '../../../../core/math/blocks/validator';
import { tokenizeAlgebraic } from '../../../../core/math/parser/tokenizer';
import { parseParametricRational } from '../../../../core/math/parser/toRational';
import { formatParametricRationalLatex } from '../../../../core/math/polynomial/latex';
import {
  MAX_BLOCK_EDGES,
  MAX_BLOCK_NODES,
  type BlockDiagramEdge,
  type BlockDiagramNode,
  type BlockDiagramState,
  type BlockNodeKind,
  type ExtraParamName,
  type TopologyValidationIssue,
} from '../../../../core/math/types';
import { BLOCK_NODE_TYPES, type BlockFlowNode } from './BlockCanvasNodes';

export type DiagramTemplateId = 'simple-gh' | 'tp3-ej8' | 'ct12-static' | 'empty';

export interface BlockDiagramCanvasProps {
  diagram: BlockDiagramState;
  extraParams: Partial<Record<ExtraParamName, number>>;
  issues: TopologyValidationIssue[];
  displayDecimals: 2 | 3;
  onDiagramChange: (nextDiagram: BlockDiagramState) => void;
  onExtraParamsChange: (nextExtraParams: Partial<Record<ExtraParamName, number>>) => void;
  onReduce: () => void;
  onApplyTemplate: (templateId: DiagramTemplateId) => void;
}

const NODE_KIND_LABELS: Record<BlockNodeKind, string> = {
  'input-r': 'Entrada R(s)',
  'output-y': 'Salida Y(s)',
  'disturbance-n': 'Perturbación N(s)',
  'transfer-block': 'Bloque G/H',
  'gain-k': 'Ganancia K',
  'sum-point': 'Punto de suma',
  'branch-point': 'Bifurcación',
};

const EXTRA_PARAM_NAMES: readonly ExtraParamName[] = ['a', 'K1', 'K2'];

function detectReferencedExtraParams(diagram: BlockDiagramState): ExtraParamName[] {
  const found = new Set<ExtraParamName>();
  for (const node of diagram.nodes) {
    const expr = node.data.expression?.trim() ?? '';
    if (expr.length === 0) {
      continue;
    }
    try {
      const tokens = tokenizeAlgebraic(expr, { allowExtraParams: true });
      for (const token of tokens) {
        if (token.type === 'param' && token.paramName) {
          found.add(token.paramName);
        }
      }
    } catch {
      // Expresión incompleta o inválida mientras el usuario escribe
    }
  }
  return EXTRA_PARAM_NAMES.filter((name) => found.has(name));
}

function nextUniqueId(prefix: string, existingIds: ReadonlySet<string>): string {
  let idx = 1;
  while (existingIds.has(`${prefix}-${idx}`)) {
    idx += 1;
  }
  return `${prefix}-${idx}`;
}

/**
 * Inserta una perturbación externa N(s) en el punto de suma de salida (como TP6 Ej. 10, RF-06)
 * re-enrutando la salida y las tomas de realimentación desde el nuevo punto de suma Σ_N,
 * de modo que el diagrama permanezca topológicamente válido y listo para superposición lineal.
 */
function insertDisturbanceAtOutput(diagram: BlockDiagramState): BlockDiagramState {
  if (diagram.nodes.some((n) => n.type === 'disturbance-n')) {
    return diagram;
  }
  if (diagram.nodes.length + 2 > MAX_BLOCK_NODES || diagram.edges.length + 2 > MAX_BLOCK_EDGES) {
    return diagram;
  }

  const existingNodeIds = new Set(diagram.nodes.map((n) => n.id));
  const existingEdgeIds = new Set(diagram.edges.map((e) => e.id));
  const outputNode = diagram.nodes.find((n) => n.type === 'output-y');
  const edgeIntoY = outputNode ? diagram.edges.find((e) => e.target === outputNode.id) : undefined;
  const distId = nextUniqueId('dist-n', existingNodeIds);
  existingNodeIds.add(distId);

  if (!outputNode || !edgeIntoY) {
    return {
      nodes: [
        ...diagram.nodes,
        {
          id: distId,
          type: 'disturbance-n',
          position: { x: 460, y: 20 },
          data: { kind: 'disturbance-n', label: 'N(s)' },
        },
      ],
      edges: [...diagram.edges],
      hasDisturbanceN: true,
    };
  }

  const upstreamNode = diagram.nodes.find((n) => n.id === edgeIntoY.source);
  const sumNId = existingNodeIds.has('sum-n') ? nextUniqueId('sum-n', existingNodeIds) : 'sum-n';
  const sumX = upstreamNode
    ? Math.max(upstreamNode.position.x + 190, outputNode.position.x)
    : outputNode.position.x - 110;
  const sumY = outputNode.position.y;

  const newNodes: BlockDiagramNode[] = [
    ...diagram.nodes.map((node) =>
      node.id === outputNode.id
        ? { ...node, position: { x: Math.max(node.position.x + 135, sumX + 130), y: node.position.y } }
        : node
    ),
    {
      id: sumNId,
      type: 'sum-point',
      position: { x: sumX, y: sumY },
      data: { kind: 'sum-point', label: 'ΣN', portSigns: { in: '+', dist: '+' } },
    },
    {
      id: distId,
      type: 'disturbance-n',
      position: { x: sumX - 10, y: Math.max(8, sumY - 104) },
      data: { kind: 'disturbance-n', label: 'N(s)' },
    },
  ];

  const redirectedEdges: BlockDiagramEdge[] = diagram.edges.map((edge) =>
    edge.source === edgeIntoY.source ? { ...edge, source: sumNId } : edge
  );

  const linkToSumId = nextUniqueId('e-n', existingEdgeIds);
  existingEdgeIds.add(linkToSumId);
  const distToSumId = nextUniqueId('e-n', existingEdgeIds);

  return {
    nodes: newNodes,
    edges: [
      ...redirectedEdges,
      { id: linkToSumId, source: edgeIntoY.source, target: sumNId, sign: '+' },
      { id: distToSumId, source: distId, target: sumNId, targetHandle: 'top', sign: '+' },
    ],
    hasDisturbanceN: true,
  };
}

function removeDisturbanceFromDiagram(diagram: BlockDiagramState): BlockDiagramState {
  const distNode = diagram.nodes.find((n) => n.type === 'disturbance-n');
  if (!distNode) {
    return diagram;
  }

  const distOuts = diagram.edges.filter((e) => e.source === distNode.id);
  const dedicatedSumId =
    distOuts.length === 1 && distOuts[0]!.target.startsWith('sum-n')
      ? distOuts[0]!.target
      : undefined;

  if (dedicatedSumId) {
    const otherInEdges = diagram.edges.filter(
      (e) => e.target === dedicatedSumId && e.source !== distNode.id
    );
    if (otherInEdges.length === 1) {
      const upstreamId = otherInEdges[0]!.source;
      const nodes = diagram.nodes.filter((n) => n.id !== distNode.id && n.id !== dedicatedSumId);
      const edges = diagram.edges
        .filter(
          (e) =>
            e.source !== distNode.id &&
            e.target !== distNode.id &&
            !(e.source === upstreamId && e.target === dedicatedSumId)
        )
        .map((e) => (e.source === dedicatedSumId ? { ...e, source: upstreamId } : e));
      return { nodes, edges, hasDisturbanceN: false };
    }
  }

  return {
    nodes: diagram.nodes.filter((n) => n.id !== distNode.id),
    edges: diagram.edges.filter((e) => e.source !== distNode.id && e.target !== distNode.id),
    hasDisturbanceN: false,
  };
}

/**
 * Lienzo interactivo de diagramas de bloques sobre @xyflow/react@13.1.0 (RF-06, CU-05, ADR-002).
 * Incluye paleta de bloques/perturbación N(s), inspector accesible con vista previa KaTeX,
 * gestor de conexiones (+/-), parámetros extra (a, K1, K2) y resaltado de errores topológicos.
 */
export function BlockDiagramCanvas({
  diagram,
  extraParams,
  issues,
  displayDecimals,
  onDiagramChange,
  onExtraParamsChange,
  onReduce,
  onApplyTemplate,
}: BlockDiagramCanvasProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string>(() => {
    const firstEditable = diagram.nodes.find(
      (n) => n.type === 'transfer-block' || n.type === 'gain-k'
    );
    return firstEditable?.id ?? diagram.nodes[0]?.id ?? '';
  });
  const [connectSourceId, setConnectSourceId] = useState<string>('');
  const [connectTargetId, setConnectTargetId] = useState<string>('');
  const [connectSign, setConnectSign] = useState<'+' | '-'>('+');
  const flowInstanceRef = useRef<ReactFlowInstance<BlockFlowNode, Edge> | null>(null);
  const nodeLayoutSignature = useMemo(
    () => diagram.nodes.map((n) => n.id).join('|'),
    [diagram.nodes]
  );

  useEffect(() => {
    const instance = flowInstanceRef.current;
    if (!instance || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      void instance.fitView({ padding: 0.2, duration: 150 });
    });
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [nodeLayoutSignature]);

  const nodeMap = useMemo(
    () => new Map(diagram.nodes.map((node) => [node.id, node])),
    [diagram.nodes]
  );

  const effectiveSelectedId = nodeMap.has(selectedNodeId)
    ? selectedNodeId
    : (diagram.nodes.find((n) => n.type === 'transfer-block' || n.type === 'gain-k')?.id ??
      diagram.nodes[0]?.id ??
      '');

  const selectedNode = effectiveSelectedId ? nodeMap.get(effectiveSelectedId) : undefined;
  const issueNodeIds = useMemo(() => {
    const set = new Set<string>();
    for (const issue of issues) {
      for (const id of issue.nodeIds) {
        set.add(id);
      }
    }
    return set;
  }, [issues]);

  const referencedExtraParams = useMemo(() => detectReferencedExtraParams(diagram), [diagram]);
  const effectiveExtraParams = useMemo<Partial<Record<ExtraParamName, number>>>(() => {
    const merged: Partial<Record<ExtraParamName, number>> = { ...extraParams };
    for (const name of referencedExtraParams) {
      if (merged[name] === undefined) {
        merged[name] = 1;
      }
    }
    return merged;
  }, [extraParams, referencedExtraParams]);

  const flowNodes = useMemo<BlockFlowNode[]>(
    () =>
      diagram.nodes.map((node) => ({
        id: node.id,
        type: node.type,
        position: { x: node.position.x, y: node.position.y },
        selected: node.id === effectiveSelectedId,
        data: {
          kind: node.data.kind,
          label: node.data.label,
          expression: node.data.expression,
          portSigns: node.data.portSigns,
          hasIssue: issueNodeIds.has(node.id),
          decimals: displayDecimals,
          extraParams: effectiveExtraParams,
        },
      })),
    [diagram.nodes, effectiveSelectedId, issueNodeIds, displayDecimals, effectiveExtraParams]
  );

  const flowEdges = useMemo<Edge[]>(
    () =>
      diagram.edges.map((edge) => {
        const targetNode = nodeMap.get(edge.target);
        const sourceNode = nodeMap.get(edge.source);
        const targetIsSum = targetNode?.type === 'sum-point';
        const effectiveSign =
          targetIsSum && targetNode ? resolveEdgeSign(edge, targetNode) : undefined;
        const isNegative = effectiveSign === '-';
        const isDisturbanceEdge = sourceNode?.type === 'disturbance-n';
        const strokeColor = isDisturbanceEdge
          ? '#d97706'
          : isNegative
            ? '#dc2626'
            : '#475569';

        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle,
          targetHandle:
            edge.targetHandle ??
            (isDisturbanceEdge && targetIsSum
              ? 'top'
              : targetIsSum && isNegative
                ? 'bottom'
                : undefined),
          type: 'smoothstep',
          label: effectiveSign,
          labelStyle: {
            fill: isNegative ? '#991b1b' : '#0f172a',
            fontWeight: 700,
            fontSize: 12,
          },
          labelBgStyle: {
            fill: isNegative ? '#fef2f2' : '#f8fafc',
            stroke: isNegative ? '#fca5a5' : '#cbd5e1',
          },
          labelBgPadding: [4, 2] as [number, number],
          labelBgBorderRadius: 4,
          style: { stroke: strokeColor, strokeWidth: 1.8 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
            width: 16,
            height: 16,
          },
        };
      }),
    [diagram.edges, nodeMap]
  );

  const handleNodesChange = useCallback(
    (changes: NodeChangeset<BlockFlowNode>) => {
      const hasPersistentChange =
        changes.getByType('position').length > 0 || changes.getByType('remove').length > 0;
      if (!hasPersistentChange) {
        return;
      }

      const updatedFlowNodes = changes.applyTo(flowNodes);
      const remainingIds = new Set(updatedFlowNodes.map((n) => n.id));
      const nextNodes: BlockDiagramNode[] = updatedFlowNodes.map((flowNode) => {
        const original = nodeMap.get(flowNode.id);
        const kind = original?.type ?? flowNode.data.kind;
        const data: BlockDiagramNode['data'] = {
          kind,
          label: original?.data.label ?? flowNode.data.label,
          ...(original?.data.expression !== undefined
            ? { expression: original.data.expression }
            : {}),
          ...(original?.data.portSigns !== undefined ? { portSigns: original.data.portSigns } : {}),
        };
        return {
          id: flowNode.id,
          type: kind,
          position: {
            x: Math.round(flowNode.position.x),
            y: Math.round(flowNode.position.y),
          },
          data,
        };
      });
      const nextEdges = diagram.edges.filter(
        (edge) => remainingIds.has(edge.source) && remainingIds.has(edge.target)
      );
      onDiagramChange({
        nodes: nextNodes,
        edges: nextEdges,
        hasDisturbanceN: nextNodes.some((n) => n.type === 'disturbance-n'),
      });
    },
    [diagram.edges, flowNodes, nodeMap, onDiagramChange]
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChangeset<Edge>) => {
      const hasRemove = changes.getByType('remove').length > 0;
      if (!hasRemove) {
        return;
      }
      const updated = changes.applyTo(flowEdges);
      const remainingIds = new Set(updated.map((e) => e.id));
      onDiagramChange({
        ...diagram,
        edges: diagram.edges.filter((edge) => remainingIds.has(edge.id)),
      });
    },
    [diagram, flowEdges, onDiagramChange]
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || diagram.edges.length >= MAX_BLOCK_EDGES) {
        return;
      }
      const targetNode = nodeMap.get(connection.target);
      const existingIds = new Set(diagram.edges.map((e) => e.id));
      const newEdge: BlockDiagramEdge = {
        id: nextUniqueId('e', existingIds),
        source: connection.source,
        target: connection.target,
        ...(connection.sourceHandle ? { sourceHandle: connection.sourceHandle } : {}),
        ...(connection.targetHandle ? { targetHandle: connection.targetHandle } : {}),
        ...(targetNode?.type === 'sum-point'
          ? { sign: connection.targetHandle === 'bottom' ? '-' : '+' }
          : {}),
      };
      onDiagramChange({
        ...diagram,
        edges: [...diagram.edges, newEdge],
      });
    },
    [diagram, nodeMap, onDiagramChange]
  );

  const handleAddNode = (kind: BlockNodeKind) => {
    if (diagram.nodes.length >= MAX_BLOCK_NODES) {
      return;
    }
    if (kind === 'disturbance-n') {
      onDiagramChange(insertDisturbanceAtOutput(diagram));
      return;
    }

    const existingIds = new Set(diagram.nodes.map((n) => n.id));
    const offset = (diagram.nodes.length % 6) * 32;
    let idPrefix = 'blk';
    let label = 'G(s)';
    let expression: string | undefined;

    if (kind === 'transfer-block') {
      const count = diagram.nodes.filter((n) => n.type === 'transfer-block').length + 1;
      idPrefix = 'blk';
      label = `G${count}(s)`;
      expression = '1/(s+1)';
    } else if (kind === 'gain-k') {
      const count = diagram.nodes.filter((n) => n.type === 'gain-k').length + 1;
      idPrefix = 'gain';
      label = count === 1 ? 'K' : `K${count}`;
      expression = 'K';
    } else if (kind === 'sum-point') {
      const count = diagram.nodes.filter((n) => n.type === 'sum-point').length + 1;
      idPrefix = 'sum';
      label = `Σ${count}`;
    } else if (kind === 'branch-point') {
      idPrefix = 'br';
      label = 'Bif.';
    } else if (kind === 'input-r') {
      idPrefix = 'r-in';
      label = 'R(s)';
    } else if (kind === 'output-y') {
      idPrefix = 'y-out';
      label = 'Y(s)';
    }

    const newId = nextUniqueId(idPrefix, existingIds);
    const newNode: BlockDiagramNode = {
      id: newId,
      type: kind,
      position: { x: 180 + offset, y: 260 + offset },
      data: {
        kind,
        label,
        ...(expression !== undefined ? { expression } : {}),
        ...(kind === 'sum-point' ? { portSigns: { in: '+', fb: '-' } } : {}),
      },
    };

    onDiagramChange({
      ...diagram,
      nodes: [...diagram.nodes, newNode],
    });
    setSelectedNodeId(newId);
  };

  const handleToggleDisturbance = () => {
    if (diagram.hasDisturbanceN || diagram.nodes.some((n) => n.type === 'disturbance-n')) {
      onDiagramChange(removeDisturbanceFromDiagram(diagram));
    } else {
      onDiagramChange(insertDisturbanceAtOutput(diagram));
    }
  };

  const handleUpdateSelectedNode = (patch: Partial<Pick<BlockDiagramNode['data'], 'label' | 'expression'>>) => {
    if (!selectedNode) {
      return;
    }
    onDiagramChange({
      ...diagram,
      nodes: diagram.nodes.map((node) =>
        node.id === selectedNode.id
          ? {
              ...node,
              data: {
                ...node.data,
                ...patch,
              },
            }
          : node
      ),
    });
  };

  const handleDeleteSelectedNode = () => {
    if (!selectedNode) {
      return;
    }
    const remainingNodes = diagram.nodes.filter((n) => n.id !== selectedNode.id);
    const remainingEdges = diagram.edges.filter(
      (e) => e.source !== selectedNode.id && e.target !== selectedNode.id
    );
    onDiagramChange({
      nodes: remainingNodes,
      edges: remainingEdges,
      hasDisturbanceN: remainingNodes.some((n) => n.type === 'disturbance-n'),
    });
    setSelectedNodeId(remainingNodes[0]?.id ?? '');
  };

  const handleToggleEdgeSign = (edgeId: string) => {
    onDiagramChange({
      ...diagram,
      edges: diagram.edges.map((edge) => {
        if (edge.id !== edgeId) {
          return edge;
        }
        const targetNode = nodeMap.get(edge.target);
        const current = targetNode ? resolveEdgeSign(edge, targetNode) : '+';
        return { ...edge, sign: current === '+' ? '-' : '+' };
      }),
    });
  };

  const handleDeleteEdge = (edgeId: string) => {
    onDiagramChange({
      ...diagram,
      edges: diagram.edges.filter((e) => e.id !== edgeId),
    });
  };

  const handleAddManualEdge = () => {
    if (
      !connectSourceId ||
      !connectTargetId ||
      connectSourceId === connectTargetId ||
      diagram.edges.length >= MAX_BLOCK_EDGES
    ) {
      return;
    }
    const targetNode = nodeMap.get(connectTargetId);
    const existingIds = new Set(diagram.edges.map((e) => e.id));
    const newEdge: BlockDiagramEdge = {
      id: nextUniqueId('e', existingIds),
      source: connectSourceId,
      target: connectTargetId,
      ...(targetNode?.type === 'sum-point' ? { sign: connectSign } : {}),
    };
    onDiagramChange({
      ...diagram,
      edges: [...diagram.edges, newEdge],
    });
  };

  const selectedExpressionCheck = useMemo(() => {
    if (!selectedNode || (selectedNode.type !== 'transfer-block' && selectedNode.type !== 'gain-k')) {
      return null;
    }
    const raw = selectedNode.data.expression?.trim() ?? '';
    if (raw.length === 0) {
      return { valid: false as const, error: 'Ingresá una expresión racional válida para este bloque.' };
    }
    try {
      const parsed = parseParametricRational(raw, {
        allowExtraParams: true,
        extraParams: effectiveExtraParams,
        minOrder: 0,
      });
      return {
        valid: true as const,
        latex: formatParametricRationalLatex(parsed, {
          decimals: displayDecimals,
          semanticColors: true,
        }),
      };
    } catch (err) {
      return {
        valid: false as const,
        error:
          err instanceof Error
            ? err.message
            : 'La expresión algebraica del bloque no es válida.',
      };
    }
  }, [selectedNode, effectiveExtraParams, displayDecimals]);

  const hasDisturbance =
    diagram.hasDisturbanceN || diagram.nodes.some((n) => n.type === 'disturbance-n');

  const selectedSumInEdges = useMemo(() => {
    if (!selectedNode || selectedNode.type !== 'sum-point') {
      return [];
    }
    return diagram.edges.filter((edge) => edge.target === selectedNode.id);
  }, [diagram.edges, selectedNode]);

  const effectiveSourceId = nodeMap.has(connectSourceId)
    ? connectSourceId
    : (diagram.nodes[0]?.id ?? '');
  const effectiveTargetId = nodeMap.has(connectTargetId)
    ? connectTargetId
    : (diagram.nodes[1]?.id ?? diagram.nodes[0]?.id ?? '');
  const targetIsSum = nodeMap.get(effectiveTargetId)?.type === 'sum-point';

  return (
    <section
      aria-label="Editor visual de diagramas de bloques"
      className="space-y-4 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-xs md:p-5"
    >
      {/* Paleta de nodos y plantillas rápidas (RF-06) */}
      <div className="space-y-2.5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleAddNode('transfer-block')}
              disabled={diagram.nodes.length >= MAX_BLOCK_NODES}
              className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs font-semibold text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-45"
            >
              + Bloque G/H
            </button>
            <button
              type="button"
              onClick={() => handleAddNode('gain-k')}
              disabled={diagram.nodes.length >= MAX_BLOCK_NODES}
              className="rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-semibold text-[var(--ctrl-gain)] transition-colors hover:bg-blue-100/80 disabled:opacity-45"
            >
              + Ganancia K
            </button>
            <button
              type="button"
              onClick={() => handleAddNode('sum-point')}
              disabled={diagram.nodes.length >= MAX_BLOCK_NODES}
              className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs font-semibold text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-45"
            >
              + Punto de suma Σ
            </button>
            <button
              type="button"
              onClick={() => handleAddNode('branch-point')}
              disabled={diagram.nodes.length >= MAX_BLOCK_NODES}
              className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs font-semibold text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-45"
            >
              + Bifurcación
            </button>
            <button
              type="button"
              onClick={handleToggleDisturbance}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                hasDisturbance
                  ? 'border-amber-400 bg-amber-100 text-amber-950 hover:bg-amber-200/70'
                  : 'border-amber-300 bg-amber-50/80 text-amber-900 hover:bg-amber-100'
              }`}
            >
              {hasDisturbance ? 'Quitar perturbación N(s)' : 'Añadir perturbación N(s)'}
            </button>
          </div>

          <span className="font-mono text-[11px] text-[var(--on-surface-muted)]">
            Nodos: {diagram.nodes.length}/{MAX_BLOCK_NODES} · Aristas: {diagram.edges.length}/
            {MAX_BLOCK_EDGES}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--surface-outline-subtle)] pt-2">
          <span className="text-[11px] font-medium text-[var(--on-surface-muted)]">
            Plantillas rápidas:
          </span>
          <button
            type="button"
            onClick={() => onApplyTemplate('simple-gh')}
            className="rounded-md bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--on-surface)] transition-colors hover:bg-slate-200/80"
          >
            Lazo simple G/H
          </button>
          <button
            type="button"
            onClick={() => onApplyTemplate('tp3-ej8')}
            className="rounded-md bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--on-surface)] transition-colors hover:bg-slate-200/80"
          >
            Lazo anidado (TP3-Ej8)
          </button>
          <button
            type="button"
            onClick={() => onApplyTemplate('ct12-static')}
            className="rounded-md bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--on-surface)] transition-colors hover:bg-slate-200/80"
          >
            Plantilla CT-12 (estática)
          </button>
          <button
            type="button"
            onClick={() => onApplyTemplate('empty')}
            className="rounded-md bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--on-surface)] transition-colors hover:bg-slate-200/80"
          >
            Nuevo diagrama vacío
          </button>
        </div>
      </div>

      {/* Lienzo visual @xyflow/react */}
      <div className="h-[340px] w-full overflow-hidden rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] md:h-[380px]">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={BLOCK_NODE_TYPES}
          onInit={(instance) => {
            flowInstanceRef.current = instance;
          }}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={handleConnect}
          onNodeClick={(_event, node) => setSelectedNodeId(node.id)}
          forceColorMode="light"
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.4}
          maxZoom={1.8}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#cbd5e1" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* Reporte visual de errores topológicos / algebraicos (CU-05 FE-01) */}
      {issues.length > 0 && (
        <div
          role="alert"
          aria-label="Errores de validación del diagrama"
          className="rounded-xl border border-red-300 bg-red-50/90 p-3.5 text-sm text-red-950"
        >
          <p className="font-semibold">
            No se pudo reducir el diagrama: corregí los elementos resaltados en rojo
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-red-900">
            {issues.map((issue, idx) => {
              const affectedLabels = issue.nodeIds
                .map((id) => nodeMap.get(id)?.data.label ?? id)
                .join(', ');
              return (
                <li key={`${issue.code}-${idx}`}>
                  <span>{issue.message}</span>
                  {affectedLabels.length > 0 && (
                    <span className="ml-1 font-mono font-semibold">[{affectedLabels}]</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Parámetros simbólicos extra a, K1, K2 cuando algún bloque los utiliza (RF-06, SEC-01) */}
      {referencedExtraParams.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-blue-50/50 px-3.5 py-2.5 print:hidden">
          <span className="text-xs font-semibold text-[var(--on-surface)]">
            Parámetros adicionales del bloque:
          </span>
          {referencedExtraParams.map((paramName) => (
            <label key={paramName} className="inline-flex items-center gap-1.5 text-xs font-medium">
              <span className="font-mono font-semibold text-[var(--ctrl-gain)]">{paramName} =</span>
              <input
                type="number"
                step="any"
                aria-label={`Valor del parámetro ${paramName}`}
                value={extraParams[paramName] ?? 1}
                onChange={(event) => {
                  const val = Number(event.target.value);
                  if (Number.isFinite(val)) {
                    onExtraParamsChange({ ...extraParams, [paramName]: val });
                  }
                }}
                className="w-20 rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2 py-1 text-right font-mono text-xs text-[var(--on-surface)]"
              />
            </label>
          ))}
        </div>
      )}

      {/* Inspector de nodo seleccionado y gestor accesible de conexiones (RF-06, RNF-04) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 print:hidden">
        {/* Columna izquierda: Edición de bloque seleccionado */}
        <div className="space-y-3 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
              Inspector del elemento seleccionado
            </h3>
            <button
              type="button"
              disabled={!selectedNode}
              onClick={handleDeleteSelectedNode}
              className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-800 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Eliminar elemento seleccionado
            </button>
          </div>

          <div>
            <label
              htmlFor="block-node-selector"
              className="block text-xs font-semibold text-[var(--on-surface)]"
            >
              Seleccionar elemento del diagrama
            </label>
            <select
              id="block-node-selector"
              value={effectiveSelectedId}
              onChange={(event) => setSelectedNodeId(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
            >
              {diagram.nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.data.label} — {NODE_KIND_LABELS[node.type]}
                </option>
              ))}
            </select>
          </div>

          {selectedNode && (
            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="block-node-label"
                  className="block text-xs font-semibold text-[var(--on-surface)]"
                >
                  Etiqueta del elemento
                </label>
                <input
                  id="block-node-label"
                  type="text"
                  maxLength={60}
                  value={selectedNode.data.label}
                  onChange={(event) => handleUpdateSelectedNode({ label: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                />
              </div>

              {(selectedNode.type === 'transfer-block' || selectedNode.type === 'gain-k') && (
                <>
                  <div>
                    <label
                      htmlFor="block-node-expression"
                      className="block text-xs font-semibold text-[var(--on-surface)]"
                    >
                      Expresión algebraica del bloque
                    </label>
                    <input
                      id="block-node-expression"
                      type="text"
                      value={selectedNode.data.expression ?? ''}
                      onChange={(event) =>
                        handleUpdateSelectedNode({ expression: event.target.value })
                      }
                      placeholder="ej. K/(s+1), 3K/(s^2+8s+2), a*K/(s+2), 0,1"
                      autoComplete="off"
                      spellCheck={false}
                      className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                    />
                  </div>

                  {selectedExpressionCheck?.valid ? (
                    <div
                      aria-label="Vista previa KaTeX del bloque"
                      className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-3 py-2 text-center"
                    >
                      <KatexFormula expression={selectedExpressionCheck.latex} />
                    </div>
                  ) : (
                    selectedExpressionCheck && (
                      <p
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-800"
                      >
                        {selectedExpressionCheck.error}
                      </p>
                    )
                  )}
                </>
              )}

              {selectedNode.type === 'sum-point' && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--on-surface)]">
                    Signos de señales entrantes a {selectedNode.data.label}
                  </p>
                  {selectedSumInEdges.length === 0 ? (
                    <p className="text-xs text-[var(--on-surface-muted)]">
                      Este punto de suma todavía no recibe conexiones entrantes.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {selectedSumInEdges.map((edge) => {
                        const sign = resolveEdgeSign(edge, selectedNode);
                        const sourceLabel = nodeMap.get(edge.source)?.data.label ?? edge.source;
                        return (
                          <div
                            key={edge.id}
                            className="flex items-center justify-between gap-2 rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs"
                          >
                            <span className="truncate">
                              Desde <strong>{sourceLabel}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleEdgeSign(edge.id)}
                              className={`rounded px-2 py-0.5 font-mono text-xs font-bold transition-colors ${
                                sign === '-'
                                  ? 'bg-red-100 text-red-900 hover:bg-red-200'
                                  : 'bg-teal-100 text-teal-900 hover:bg-teal-200'
                              }`}
                            >
                              Signo: {sign}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Columna derecha: Conexiones entre bloques */}
        <div className="space-y-3 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
            Conexiones dirigidas ({diagram.edges.length})
          </h3>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label
                htmlFor="edge-source-select"
                className="block text-[11px] font-semibold text-[var(--on-surface-muted)]"
              >
                Origen
              </label>
              <select
                id="edge-source-select"
                value={effectiveSourceId}
                onChange={(event) => setConnectSourceId(event.target.value)}
                className="mt-0.5 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2 py-1 text-xs text-[var(--on-surface)]"
              >
                {diagram.nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.data.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-5">
              <label
                htmlFor="edge-target-select"
                className="block text-[11px] font-semibold text-[var(--on-surface-muted)]"
              >
                Destino
              </label>
              <select
                id="edge-target-select"
                value={effectiveTargetId}
                onChange={(event) => setConnectTargetId(event.target.value)}
                className="mt-0.5 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2 py-1 text-xs text-[var(--on-surface)]"
              >
                {diagram.nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.data.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-1 sm:col-span-2">
              {targetIsSum && (
                <button
                  type="button"
                  aria-label="Alternar signo de nueva conexión"
                  onClick={() => setConnectSign((prev) => (prev === '+' ? '-' : '+'))}
                  className="h-7 rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2 font-mono text-xs font-bold text-[var(--on-surface)]"
                >
                  {connectSign}
                </button>
              )}
              <button
                type="button"
                onClick={handleAddManualEdge}
                disabled={
                  !effectiveSourceId ||
                  !effectiveTargetId ||
                  effectiveSourceId === effectiveTargetId ||
                  diagram.edges.length >= MAX_BLOCK_EDGES
                }
                className="h-7 flex-1 rounded-md bg-slate-800 px-2 text-xs font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-45"
              >
                Unir
              </button>
            </div>
          </div>

          <div className="max-h-36 space-y-1 overflow-y-auto pr-0.5">
            {diagram.edges.map((edge) => {
              const srcLabel = nodeMap.get(edge.source)?.data.label ?? edge.source;
              const dstNode = nodeMap.get(edge.target);
              const dstLabel = dstNode?.data.label ?? edge.target;
              const isSum = dstNode?.type === 'sum-point';
              const sign = isSum && dstNode ? resolveEdgeSign(edge, dstNode) : undefined;
              return (
                <div
                  key={edge.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs"
                >
                  <span className="truncate font-mono text-[11px] text-[var(--on-surface)]">
                    {srcLabel} → {dstLabel}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    {isSum && sign && (
                      <button
                        type="button"
                        aria-label={`Cambiar signo de ${srcLabel} hacia ${dstLabel}`}
                        onClick={() => handleToggleEdgeSign(edge.id)}
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                          sign === '-'
                            ? 'bg-red-100 text-red-900'
                            : 'bg-teal-100 text-teal-900'
                        }`}
                      >
                        {sign}
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Eliminar conexión ${srcLabel} hacia ${dstLabel}`}
                      onClick={() => handleDeleteEdge(edge.id)}
                      className="rounded px-1.5 py-0.5 text-xs font-semibold text-[var(--on-surface-muted)] hover:bg-red-50 hover:text-red-700"
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Barra inferior de acción principal */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--surface-outline-subtle)] pt-3 print:hidden">
        <p className="text-xs text-[var(--on-surface-muted)]">
          Arrastrá desde los puertos para conectar bloques o utilizá el inspector inferior para
          editar expresiones y signos.
        </p>
        <button
          type="button"
          onClick={onReduce}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-brand-primary)] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
        >
          Reducir diagrama
        </button>
      </div>
    </section>
  );
}
