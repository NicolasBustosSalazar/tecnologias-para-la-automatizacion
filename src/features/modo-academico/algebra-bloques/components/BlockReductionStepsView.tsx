import { useMemo } from 'react';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import {
  StepViewContainer,
  type StepViewItem,
} from '../../../../components/layout/StepViewContainer';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import {
  formatLatexNumber,
  formatParametricRationalLatex,
} from '../../../../core/math/polynomial/latex';
import type {
  BlockDiagramState,
  BlockReductionResult,
  BlockReductionStepData,
  ParametricRationalFunction,
} from '../../../../core/math/types';
import { isZeroLinear, parametricDegree } from '../../../../core/math/polynomial/parametric';

export interface RadiographySyncStatus {
  state: 'idle' | 'applied' | 'static-order-zero' | 'error';
  message?: string;
}

export interface BlockReductionStepsViewProps {
  reductionResult: BlockReductionResult<BlockDiagramState> | null;
  showAllSteps: boolean;
  onToggleShowAllSteps: () => void;
  displayDecimals: 2 | 3;
  radiographyStatus: RadiographySyncStatus;
  onApplyToRadiography?: () => void;
}

const RULE_LABELS: Record<BlockReductionStepData['ruleApplied'], string> = {
  series: 'Regla de Serie',
  parallel: 'Regla de Paralelo',
  'feedback-canonical': 'Realimentación Canónica',
  'sum-transpose': 'Transposición de Suma',
  'superposition-n': 'Superposición N(s)',
};

function formatStaticRatioSummary(
  pr: ParametricRationalFunction,
  decimals: 2 | 3
): { exactLatex: string; decimalText?: string } {
  const exactLatex = formatParametricRationalLatex(pr, { decimals, semanticColors: true });
  const numConst = pr.num[0];
  const denConst = pr.den[0];
  if (
    pr.num.length === 1 &&
    pr.den.length === 1 &&
    numConst &&
    denConst &&
    !pr.hasSymbolicK &&
    !isZeroLinear(denConst) &&
    Math.abs(denConst.constant) > 0
  ) {
    const numeric = numConst.constant / denConst.constant;
    if (Number.isFinite(numeric)) {
      return {
        exactLatex,
        decimalText: formatLatexNumber(numeric, decimals).replace('{,}', ','),
      };
    }
  }
  return { exactLatex };
}

function SnapshotMiniDiagram({ snapshot }: { snapshot: BlockDiagramState }) {
  const nodeMap = new Map(snapshot.nodes.map((n) => [n.id, n]));
  const orderedNodes = [...snapshot.nodes].sort((a, b) => a.position.x - b.position.x);

  return (
    <div className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
        Diagrama intermedio reducido ({snapshot.nodes.length} nodos · {snapshot.edges.length}{' '}
        conexiones)
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2 overflow-x-auto pb-1">
        {orderedNodes.map((node) => {
          const isBlock = node.type === 'transfer-block' || node.type === 'gain-k';
          const isSum = node.type === 'sum-point';
          return (
            <div
              key={node.id}
              className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                isSum
                  ? 'rounded-full border-slate-500 bg-[var(--surface-card)] font-bold'
                  : isBlock
                    ? 'border-blue-200 bg-[var(--surface-card)]'
                    : node.type === 'disturbance-n'
                      ? 'rounded-full border-amber-400 bg-amber-50 font-semibold text-amber-950'
                      : 'rounded-full border-slate-300 bg-[var(--surface-subtle)] font-semibold'
              }`}
            >
              <span className="text-[10px] font-semibold text-[var(--on-surface-muted)]">
                {node.data.label}
              </span>
              {isBlock && node.data.expression && (
                <div className="mt-0.5 text-xs">
                  <KatexFormula expression={node.data.expression} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {snapshot.edges.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[var(--surface-outline-subtle)] pt-2">
          {snapshot.edges.map((edge) => {
            const src = nodeMap.get(edge.source)?.data.label ?? edge.source;
            const dst = nodeMap.get(edge.target)?.data.label ?? edge.target;
            const signSuffix =
              nodeMap.get(edge.target)?.type === 'sum-point' && edge.sign ? ` (${edge.sign})` : '';
            return (
              <span
                key={edge.id}
                className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--on-surface-muted)]"
              >
                {src} → {dst}
                {signSuffix}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Vista de desarrollo paso a paso de reducción de diagramas de bloques y superposición N(s)
 * integrada con StepViewContainer (RF-03, RF-06, RF-07, RF-04, CU-05).
 */
export function BlockReductionStepsView({
  reductionResult,
  showAllSteps,
  onToggleShowAllSteps,
  displayDecimals,
  radiographyStatus,
  onApplyToRadiography,
}: BlockReductionStepsViewProps) {
  const guideSteps = useMemo<StepViewItem[]>(
    () => [
      {
        id: 'blocks-guide-1',
        title: 'Construcción y edición del diagrama de bloques',
        summary:
          'Seleccioná cualquier bloque en el lienzo o en el inspector para editar su función de transferencia racional con vista previa KaTeX, ajustar signos (+/-) o añadir perturbación N(s).',
        content: (
          <div className="flex items-start justify-between gap-3 rounded-lg bg-[var(--surface-subtle)] p-4">
            <p className="text-sm text-[var(--on-surface-muted)]">
              Cuando el diagrama esté listo, presioná{' '}
              <strong className="text-[var(--on-surface)]">Reducir diagrama</strong> para ejecutar
              la validación topológica y desplegar cada paso canónico intermedio.
            </p>
            <HelpTrigger topicId="lazo-cerrado" align="right" />
          </div>
        ),
      },
      {
        id: 'blocks-guide-2',
        title: 'Reducción canónica, superposición N(s) y Radiografía',
        summary:
          'El motor aplica las reglas de serie, paralelo, realimentación canónica y superposición lineal enviando el modelo resultante a la Radiografía del Sistema (RF-04).',
        content: (
          <div className="space-y-3 rounded-lg bg-[var(--surface-subtle)] p-4">
            <div className="overflow-x-auto">
              <KatexFormula
                displayMode
                expression={String.raw`P_R(s) = \frac{\textcolor{#2563eb}{G(s)}}{1 + \textcolor{#2563eb}{G(s)}H(s)}, \qquad Y(s) = P_R(s)R(s) + P_N(s)N(s)`}
              />
            </div>
          </div>
        ),
      },
    ],
    []
  );

  const reductionSteps = useMemo<StepViewItem[]>(() => {
    if (!reductionResult || !reductionResult.valid) {
      return [];
    }
    return reductionResult.steps.map((step) => {
      const stepData = step.visualLayerState;
      const ruleBadge = stepData ? RULE_LABELS[stepData.ruleApplied] : 'Reducción';
      return {
        id: step.id,
        title: step.title,
        summary: step.summary,
        content: (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-brand-primary)]">
                {ruleBadge}
              </span>
              <HelpTrigger topicId={step.helpTopicId ?? 'lazo-cerrado'} align="right" />
            </div>

            <div className="space-y-2 rounded-lg bg-[var(--surface-subtle)] p-3.5">
              {step.latexBlocks.map((latex, blockIdx) => (
                <div key={`${step.id}-latex-${blockIdx}`} className="overflow-x-auto py-1">
                  <KatexFormula displayMode expression={latex} />
                </div>
              ))}
            </div>

            {stepData?.snapshot && <SnapshotMiniDiagram snapshot={stepData.snapshot} />}
          </div>
        ),
      };
    });
  }, [reductionResult]);

  if (!reductionResult || !reductionResult.valid || !reductionResult.pr) {
    return (
      <section aria-label="Pasos de reducción canónica">
        <StepViewContainer
          key="blocks-guide"
          steps={guideSteps}
          showAllSteps={showAllSteps}
          onToggleShowAllSteps={onToggleShowAllSteps}
          sectionLabel="Guía de Álgebra de Bloques"
        />
      </section>
    );
  }

  const pr = reductionResult.pr;
  const pn = reductionResult.pn;
  const isStaticOrderZero = parametricDegree(pr.den) < 1;
  const staticSummary = isStaticOrderZero ? formatStaticRatioSummary(pr, displayDecimals) : null;
  const prLatex = formatParametricRationalLatex(pr, {
    decimals: displayDecimals,
    semanticColors: true,
  });
  const pnLatex = pn
    ? formatParametricRationalLatex(pn, { decimals: displayDecimals, semanticColors: true })
    : null;
  const stepKey = reductionResult.steps.map((s) => s.id).join('|');

  return (
    <section aria-label="Pasos de reducción canónica" className="space-y-4">
      {/* Tarjeta resumen del resultado reducido (RF-06, RF-07, CT-01, CT-12, CT-13) */}
      <section
        aria-label="Resultado reducido del diagrama"
        className="space-y-3 rounded-xl border border-blue-200/80 bg-[var(--surface-card)] p-4 shadow-xs md:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-brand-primary)]">
              RF-07
            </span>
            <h3 className="text-sm font-semibold text-[var(--on-surface)]">
              Función de transferencia reducida
            </h3>
          </div>

          {!isStaticOrderZero && onApplyToRadiography && (
            <button
              type="button"
              onClick={onApplyToRadiography}
              className="rounded-lg border border-[var(--color-brand-primary)] bg-blue-50 px-3 py-1 text-xs font-semibold text-[var(--color-brand-primary)] transition-colors hover:bg-blue-100 print:hidden"
            >
              Aplicar a Radiografía del Sistema
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3">
            <p className="text-[11px] font-semibold text-[var(--on-surface-muted)]">
              {pn ? 'Respuesta a referencia P_R(s) = Y(s)/R(s) (con N(s) = 0)' : 'Lazo cerrado P(s) = Y(s)/R(s)'}
            </p>
            <div className="mt-2">
              <KatexFormula
                displayMode
                expression={pn ? `P_R(s) = ${prLatex}` : `P(s) = ${prLatex}`}
              />
            </div>
            {staticSummary?.decimalText && (
              <p className="mt-1 text-center font-mono text-xs text-[var(--on-surface-muted)]">
                Valor numérico exacto aproximado: {staticSummary.decimalText}
              </p>
            )}
          </div>

          {pnLatex && (
            <div className="overflow-x-auto rounded-lg border border-amber-200 bg-amber-50/40 p-3">
              <p className="text-[11px] font-semibold text-amber-950">
                Respuesta a perturbación P_N(s) = Y(s)/N(s) (con R(s) = 0)
              </p>
              <div className="mt-2">
                <KatexFormula displayMode expression={`P_N(s) = ${pnLatex}`} />
              </div>
            </div>
          )}
        </div>

        {reductionResult.totalOutputLatex && (
          <div className="overflow-x-auto rounded-lg border border-teal-200/80 bg-teal-50/40 p-3">
            <p className="text-[11px] font-semibold text-[var(--ctrl-temporal)]">
              Salida total por superposición lineal (RF-06)
            </p>
            <div className="mt-1.5">
              <KatexFormula displayMode expression={reductionResult.totalOutputLatex} />
            </div>
          </div>
        )}

        {radiographyStatus.state === 'static-order-zero' && (
          <div
            role="status"
            className="rounded-lg border border-amber-300 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950"
          >
            <p className="font-semibold">Resultado estático de orden 0 (sin dinámica en s)</p>
            <p className="mt-0.5 text-amber-900">
              {radiographyStatus.message ??
                'Se muestra la ganancia reducida exacta, pero la Radiografía del Sistema dinámica requiere un sistema de orden ≥ 1. El sistema previo en la Radiografía se mantuvo sin cambios.'}
            </p>
          </div>
        )}

        {radiographyStatus.state === 'applied' && radiographyStatus.message && (
          <p
            role="status"
            className="rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs font-medium text-teal-900"
          >
            {radiographyStatus.message}
          </p>
        )}

        {radiographyStatus.state === 'error' && radiographyStatus.message && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
          >
            {radiographyStatus.message}
          </p>
        )}
      </section>

      <StepViewContainer
        key={stepKey}
        steps={reductionSteps}
        showAllSteps={showAllSteps}
        onToggleShowAllSteps={onToggleShowAllSteps}
        sectionLabel="Pasos canónicos de reducción"
      />
    </section>
  );
}
