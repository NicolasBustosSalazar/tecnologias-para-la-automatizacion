import { memo } from 'react';
import { Handle, Position, type Node as FlowNode, type NodeProps, type NodeTypes } from '@xyflow/react';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { parseParametricRational } from '../../../../core/math/parser/toRational';
import { formatParametricRationalLatex } from '../../../../core/math/polynomial/latex';
import type { BlockNodeKind, ExtraParamName } from '../../../../core/math/types';

/**
 * Datos extendidos exclusivos para renderizado en @xyflow/react (v13.1.0).
 * Al persistir en BlockDiagramState / .ctrlproj se conservan únicamente las claves
 * autorizadas por la lista blanca SEC-03 (kind, label, expression, portSigns).
 */
export type FlowBlockNodeData = {
  kind: BlockNodeKind;
  label: string;
  expression?: string;
  portSigns?: Record<string, '+' | '-'>;
  hasIssue?: boolean;
  decimals?: 2 | 3;
  extraParams?: Partial<Record<ExtraParamName, number>>;
  expressionIsLatex?: boolean;
};

export type BlockFlowNode = FlowNode<FlowBlockNodeData, BlockNodeKind>;

/**
 * Convierte de forma segura la expresión algebraica de un bloque en LaTeX validado
 * mediante el parser seguro (SEC-01, SEC-02), evitando inyectar texto crudo en KaTeX.
 */
function buildSafeBlockLatex(data: FlowBlockNodeData): { latex?: string; invalid?: boolean } {
  const raw = data.expression?.trim() ?? '';
  if (raw.length === 0) {
    return { invalid: true };
  }
  if (data.expressionIsLatex) {
    return { latex: raw };
  }
  try {
    const parsed = parseParametricRational(raw, {
      allowExtraParams: true,
      extraParams: data.extraParams,
      minOrder: 0,
    });
    return {
      latex: formatParametricRationalLatex(parsed, {
        decimals: data.decimals ?? 2,
        semanticColors: true,
      }),
    };
  } catch {
    return { invalid: true };
  }
}

function getCardBorderClasses(selected: boolean, hasIssue?: boolean, accent?: 'gain' | 'default'): string {
  if (hasIssue) {
    return 'border-red-600 bg-red-50/95 ring-2 ring-red-400/70 shadow-sm';
  }
  if (selected) {
    return accent === 'gain'
      ? 'border-[var(--ctrl-gain)] bg-blue-50/90 ring-2 ring-blue-300 shadow-sm'
      : 'border-[var(--color-brand-primary)] bg-blue-50/40 ring-2 ring-blue-300 shadow-sm';
  }
  if (accent === 'gain') {
    return 'border-blue-300 bg-blue-50/70 shadow-xs';
  }
  return 'border-[var(--surface-outline)] bg-[var(--surface-card)] shadow-xs';
}

const InputRNode = memo(function InputRNode({ data, selected }: NodeProps<BlockFlowNode>) {
  return (
    <div
      data-node-kind="input-r"
      data-node-issue={data.hasIssue ? 'true' : undefined}
      className={`flex min-w-16 items-center justify-center rounded-full border-2 px-3 py-1.5 text-xs font-bold transition-shadow ${
        data.hasIssue
          ? 'border-red-600 bg-red-50 text-red-900 ring-2 ring-red-400/70'
          : selected
            ? 'border-[var(--color-brand-primary)] bg-slate-100 text-[var(--on-surface)] ring-2 ring-blue-300'
            : 'border-slate-600 bg-slate-100 text-slate-900'
      }`}
    >
      <span>{data.label}</span>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-slate-700"
      />
    </div>
  );
});

const OutputYNode = memo(function OutputYNode({ data, selected }: NodeProps<BlockFlowNode>) {
  return (
    <div
      data-node-kind="output-y"
      data-node-issue={data.hasIssue ? 'true' : undefined}
      className={`flex min-w-16 items-center justify-center rounded-full border-2 px-3 py-1.5 text-xs font-bold transition-shadow ${
        data.hasIssue
          ? 'border-red-600 bg-red-50 text-red-900 ring-2 ring-red-400/70'
          : selected
            ? 'border-[var(--color-brand-primary)] bg-teal-50 text-[var(--ctrl-temporal)] ring-2 ring-blue-300'
            : 'border-[var(--ctrl-temporal)] bg-teal-50 text-[var(--ctrl-temporal)]'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[var(--ctrl-temporal)]"
      />
      <span>{data.label}</span>
    </div>
  );
});

const DisturbanceNNode = memo(function DisturbanceNNode({ data, selected }: NodeProps<BlockFlowNode>) {
  return (
    <div
      data-node-kind="disturbance-n"
      data-node-issue={data.hasIssue ? 'true' : undefined}
      className={`flex min-w-18 flex-col items-center justify-center rounded-full border-2 px-3 py-1 text-xs font-bold transition-shadow ${
        data.hasIssue
          ? 'border-red-600 bg-red-50 text-red-900 ring-2 ring-red-400/70'
          : selected
            ? 'border-[var(--ctrl-characteristic)] bg-amber-100 text-amber-950 ring-2 ring-amber-300'
            : 'border-amber-500 bg-amber-50 text-amber-950'
      }`}
    >
      <span>{data.label}</span>
      <span className="text-[9px] font-medium uppercase tracking-wide text-amber-800">
        Perturb.
      </span>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-amber-600"
      />
    </div>
  );
});

const TransferBlockNode = memo(function TransferBlockNode({
  data,
  selected,
}: NodeProps<BlockFlowNode>) {
  const safe = buildSafeBlockLatex(data);
  return (
    <div
      data-node-kind="transfer-block"
      data-node-issue={data.hasIssue ? 'true' : undefined}
      className={`min-w-28 max-w-48 rounded-lg border-2 px-3 py-2 text-center transition-shadow ${getCardBorderClasses(
        Boolean(selected),
        data.hasIssue,
        'default'
      )}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[var(--color-brand-primary)]"
      />
      <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
        {data.label}
      </p>
      <div className="mt-1 flex min-h-7 items-center justify-center overflow-visible px-1 py-0.5 text-xs">
        {safe.latex ? (
          <KatexFormula expression={safe.latex} />
        ) : (
          <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-red-800">
            {data.expression?.trim() || 'Sin expr.'}
          </span>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[var(--color-brand-primary)]"
      />
    </div>
  );
});

const GainKNode = memo(function GainKNode({ data, selected }: NodeProps<BlockFlowNode>) {
  const safe = buildSafeBlockLatex(data);
  return (
    <div
      data-node-kind="gain-k"
      data-node-issue={data.hasIssue ? 'true' : undefined}
      className={`min-w-24 max-w-40 rounded-lg border-2 px-3 py-2 text-center transition-shadow ${getCardBorderClasses(
        Boolean(selected),
        data.hasIssue,
        'gain'
      )}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[var(--ctrl-gain)]"
      />
      <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-[var(--ctrl-gain)]">
        {data.label}
      </p>
      <div className="mt-1 flex min-h-7 items-center justify-center overflow-visible px-1 py-0.5 text-xs font-semibold text-[var(--ctrl-gain)]">
        {safe.latex ? (
          <KatexFormula expression={safe.latex} />
        ) : (
          <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-red-800">
            {data.expression?.trim() || 'K'}
          </span>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[var(--ctrl-gain)]"
      />
    </div>
  );
});

const SumPointNode = memo(function SumPointNode({ data, selected }: NodeProps<BlockFlowNode>) {
  return (
    <div
      data-node-kind="sum-point"
      data-node-issue={data.hasIssue ? 'true' : undefined}
      className={`relative flex h-12 w-12 items-center justify-center rounded-full border-2 text-sm font-bold transition-shadow ${
        data.hasIssue
          ? 'border-red-600 bg-red-50 text-red-900 ring-2 ring-red-400/70'
          : selected
            ? 'border-[var(--color-brand-primary)] bg-amber-50 text-[var(--on-surface)] ring-2 ring-blue-300'
            : 'border-slate-700 bg-[var(--surface-card)] text-[var(--on-surface)] shadow-xs'
      }`}
      title={`Punto de suma ${data.label}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-slate-700"
      />
      <Handle
        type="target"
        id="top"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-amber-600"
      />
      <Handle
        type="target"
        id="bottom"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-red-600"
      />
      <div className="flex flex-col items-center leading-none">
        <span className="text-xs font-bold">{data.label}</span>
        <span className="mt-0.5 text-[9px] font-mono text-[var(--on-surface-muted)]">+ / −</span>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-slate-700"
      />
    </div>
  );
});

const BranchPointNode = memo(function BranchPointNode({ data, selected }: NodeProps<BlockFlowNode>) {
  return (
    <div
      data-node-kind="branch-point"
      data-node-issue={data.hasIssue ? 'true' : undefined}
      className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[10px] font-bold transition-shadow ${
        data.hasIssue
          ? 'border-red-600 bg-red-100 text-red-900 ring-2 ring-red-400/70'
          : selected
            ? 'border-[var(--color-brand-primary)] bg-slate-800 text-white ring-2 ring-blue-300'
            : 'border-slate-800 bg-slate-800 text-white'
      }`}
      title={`Bifurcación ${data.label}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border !border-white !bg-slate-700"
      />
      <span>•</span>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border !border-white !bg-slate-700"
      />
    </div>
  );
});

/**
 * Mapa estable de tipos de nodos personalizados para @xyflow/react (ADR-002, RF-06).
 * Definido a nivel de módulo para evitar recreación innecesaria en cada render.
 */
export const BLOCK_NODE_TYPES: NodeTypes = {
  'input-r': InputRNode,
  'output-y': OutputYNode,
  'disturbance-n': DisturbanceNNode,
  'transfer-block': TransferBlockNode,
  'gain-k': GainKNode,
  'sum-point': SumPointNode,
  'branch-point': BranchPointNode,
};
