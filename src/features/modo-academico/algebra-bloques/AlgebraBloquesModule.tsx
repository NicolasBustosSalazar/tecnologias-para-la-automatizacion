import { useCallback, useState, type KeyboardEvent } from 'react';
import { reduceBlockDiagram } from '../../../core/math/blocks/reducer';
import { tokenizeAlgebraic } from '../../../core/math/parser/tokenizer';
import {
  cleanFloat,
  isZeroPolynomial,
  normalizePolynomial,
} from '../../../core/math/polynomial/operations';
import {
  linear,
  normalizeOpenLoopRational,
  parametricDegree,
} from '../../../core/math/polynomial/parametric';
import { computeSystemRadiography } from '../../../core/math/radiography';
import {
  DEFAULT_TOLERANCE,
  type BlockDiagramEdge,
  type BlockDiagramNode,
  type BlockDiagramState,
  type BlockReductionResult,
  type EdoTransformResult,
  type ExtraParamName,
  type ParametricRationalFunction,
  type RationalFunction,
  type RealPolynomial,
  type TopologyValidationIssue,
} from '../../../core/math/types';
import type { ActiveSystemProject } from '../../../core/persistence/ctrlprojSchema';
import { createProjectFromPreset } from '../../../data/presetsCatalog';
import { useControlStore } from '../../../store/useControlStore';
import { BlockDiagramCanvas, type DiagramTemplateId } from './components/BlockDiagramCanvas';
import {
  BlockReductionStepsView,
  type RadiographySyncStatus,
} from './components/BlockReductionStepsView';
import { EdoInputPanel } from './components/EdoInputPanel';

type AlgebraBloquesTab = 'blocks' | 'edo';

function formatPlainNumber(value: number): string {
  const clean = cleanFloat(value);
  if (clean === 0) {
    return '0';
  }
  const intVal = Math.round(clean);
  if (Math.abs(clean - intVal) <= 1e-9) {
    return String(intVal);
  }
  return String(Number(clean.toFixed(6))).replace('.', ',');
}

function formatPlainPoly(poly: RealPolynomial): string {
  const norm = normalizePolynomial(poly);
  if (isZeroPolynomial(norm)) {
    return '0';
  }
  const deg = norm.length - 1;
  const parts: Array<{ sign: '+' | '-'; body: string }> = [];
  for (let i = 0; i < norm.length; i += 1) {
    const coeff = norm[i]!;
    if (coeff === 0) {
      continue;
    }
    const power = deg - i;
    const absCoeff = Math.abs(coeff);
    const varPart = power === 0 ? '' : power === 1 ? 's' : `s^${power}`;
    const coeffPart =
      power > 0 && Math.abs(absCoeff - 1) <= DEFAULT_TOLERANCE ? '' : formatPlainNumber(absCoeff);
    parts.push({ sign: coeff < 0 ? '-' : '+', body: `${coeffPart}${varPart}` });
  }
  return parts
    .map((part, idx) =>
      idx === 0
        ? part.sign === '-'
          ? `-${part.body}`
          : part.body
        : part.sign === '-'
          ? ` - ${part.body}`
          : ` + ${part.body}`
    )
    .join('');
}

function formatRationalPlain(fn: RationalFunction): string {
  const norm = normalizeOpenLoopRational(fn);
  let numStr: string;
  if (!norm.hasSymbolicK) {
    numStr = formatPlainPoly(norm.num);
  } else {
    const sign = norm.kMultiplier < 0 ? '-' : '';
    const absMult = Math.abs(norm.kMultiplier);
    const multStr = Math.abs(absMult - 1) <= DEFAULT_TOLERANCE ? '' : formatPlainNumber(absMult);
    const isUnit = norm.num.length === 1 && Math.abs(norm.num[0]! - 1) <= DEFAULT_TOLERANCE;
    if (isUnit) {
      numStr = `${sign}${multStr}K`;
    } else {
      const polyStr = formatPlainPoly(norm.num);
      const nonZero = norm.num.filter((c) => Math.abs(c) > DEFAULT_TOLERANCE).length;
      numStr = `${sign}${multStr}K*${nonZero > 1 ? `(${polyStr})` : polyStr}`;
    }
  }
  const denIsOne = norm.den.length === 1 && Math.abs(norm.den[0]! - 1) <= DEFAULT_TOLERANCE;
  if (denIsOne) {
    return numStr;
  }
  const denStr = formatPlainPoly(norm.den);
  const wrappedNum =
    /^\d+(?:,\d+)?$/.test(numStr) || numStr === 's' || /^\d*(?:,\d+)?K$/.test(numStr)
      ? numStr
      : `(${numStr})`;
  const wrappedDen = /^\d+(?:,\d+)?$/.test(denStr) || denStr === 's' ? denStr : `(${denStr})`;
  return `${wrappedNum}/${wrappedDen}`;
}

function createCanonicalFeedbackDiagram(gExpr: string, hExpr: string): BlockDiagramState {
  return {
    nodes: [
      {
        id: 'r-in',
        type: 'input-r',
        position: { x: 40, y: 120 },
        data: { kind: 'input-r', label: 'R(s)' },
      },
      {
        id: 'sum-1',
        type: 'sum-point',
        position: { x: 170, y: 112 },
        data: { kind: 'sum-point', label: 'Σ1', portSigns: { in: '+', fb: '-' } },
      },
      {
        id: 'blk-g',
        type: 'transfer-block',
        position: { x: 300, y: 108 },
        data: { kind: 'transfer-block', label: 'G(s)', expression: gExpr },
      },
      {
        id: 'y-out',
        type: 'output-y',
        position: { x: 520, y: 120 },
        data: { kind: 'output-y', label: 'Y(s)' },
      },
      {
        id: 'blk-h',
        type: 'transfer-block',
        position: { x: 300, y: 235 },
        data: { kind: 'transfer-block', label: 'H(s)', expression: hExpr },
      },
    ],
    edges: [
      { id: 'e1', source: 'r-in', target: 'sum-1', sign: '+' },
      { id: 'e2', source: 'sum-1', target: 'blk-g', sign: '+' },
      { id: 'e3', source: 'blk-g', target: 'y-out', sign: '+' },
      { id: 'e4', source: 'blk-g', target: 'blk-h' },
      { id: 'e5', source: 'blk-h', target: 'sum-1', sign: '-' },
    ],
    hasDisturbanceN: false,
  };
}

function createCt12StaticDiagram(): BlockDiagramState {
  return {
    nodes: [
      {
        id: 'r-in',
        type: 'input-r',
        position: { x: 30, y: 120 },
        data: { kind: 'input-r', label: 'R(s)' },
      },
      {
        id: 'sum-1',
        type: 'sum-point',
        position: { x: 145, y: 112 },
        data: { kind: 'sum-point', label: 'Σ1', portSigns: { in: '+', fb: '-' } },
      },
      {
        id: 'blk-g1',
        type: 'transfer-block',
        position: { x: 255, y: 108 },
        data: { kind: 'transfer-block', label: 'G1 (mA/V)', expression: '30' },
      },
      {
        id: 'blk-g2',
        type: 'transfer-block',
        position: { x: 420, y: 108 },
        data: { kind: 'transfer-block', label: 'G2 (mm/mA)', expression: '25' },
      },
      {
        id: 'y-out',
        type: 'output-y',
        position: { x: 600, y: 120 },
        data: { kind: 'output-y', label: 'Y(s)' },
      },
      {
        id: 'blk-h',
        type: 'transfer-block',
        position: { x: 335, y: 235 },
        data: { kind: 'transfer-block', label: 'H (V/mm)', expression: '0,05' },
      },
    ],
    edges: [
      { id: 'e1', source: 'r-in', target: 'sum-1', sign: '+' },
      { id: 'e2', source: 'sum-1', target: 'blk-g1', sign: '+' },
      { id: 'e3', source: 'blk-g1', target: 'blk-g2', sign: '+' },
      { id: 'e4', source: 'blk-g2', target: 'y-out', sign: '+' },
      { id: 'e5', source: 'blk-g2', target: 'blk-h' },
      { id: 'e6', source: 'blk-h', target: 'sum-1', sign: '-' },
    ],
    hasDisturbanceN: false,
  };
}

function createEmptyDiagram(): BlockDiagramState {
  return {
    nodes: [
      {
        id: 'r-in',
        type: 'input-r',
        position: { x: 60, y: 140 },
        data: { kind: 'input-r', label: 'R(s)' },
      },
      {
        id: 'y-out',
        type: 'output-y',
        position: { x: 480, y: 140 },
        data: { kind: 'output-y', label: 'Y(s)' },
      },
    ],
    edges: [],
    hasDisturbanceN: false,
  };
}

function sanitizeDiagramForPersistence(diagram: BlockDiagramState): BlockDiagramState {
  const nodes: BlockDiagramNode[] = diagram.nodes.map((node) => ({
    id: node.id,
    type: node.type,
    position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
    data: {
      kind: node.type,
      label: node.data.label.trim() || node.id,
      ...(node.data.expression !== undefined ? { expression: node.data.expression } : {}),
      ...(node.data.portSigns !== undefined ? { portSigns: { ...node.data.portSigns } } : {}),
    },
  }));
  const edges: BlockDiagramEdge[] = diagram.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    ...(edge.sourceHandle !== undefined ? { sourceHandle: edge.sourceHandle } : {}),
    ...(edge.targetHandle !== undefined ? { targetHandle: edge.targetHandle } : {}),
    ...(edge.sign !== undefined ? { sign: edge.sign } : {}),
  }));
  return {
    nodes,
    edges,
    hasDisturbanceN: nodes.some((n) => n.type === 'disturbance-n'),
  };
}

function deriveInitialDiagramFromSystem(project: ActiveSystemProject): BlockDiagramState {
  if (project.blockDiagram && project.blockDiagram.nodes.length > 0) {
    return structuredClone(project.blockDiagram);
  }
  if (project.G && project.H) {
    return createCanonicalFeedbackDiagram(
      formatRationalPlain(project.G),
      formatRationalPlain(project.H)
    );
  }
  return createCanonicalFeedbackDiagram('K/(s+1)', '1');
}

function resolveDiagramExtraParams(
  diagram: BlockDiagramState,
  currentExtraParams: Partial<Record<ExtraParamName, number>>
): Partial<Record<ExtraParamName, number>> {
  const resolved: Partial<Record<ExtraParamName, number>> = { ...currentExtraParams };
  for (const node of diagram.nodes) {
    const expr = node.data.expression?.trim() ?? '';
    if (expr.length === 0) {
      continue;
    }
    try {
      for (const token of tokenizeAlgebraic(expr, { allowExtraParams: true })) {
        if (token.type === 'param' && token.paramName && resolved[token.paramName] === undefined) {
          resolved[token.paramName] = 1;
        }
      }
    } catch {
      // El validador topológico informará el error léxico/sintáctico exacto
    }
  }
  return resolved;
}

function buildExternalSystemSignature(project: ActiveSystemProject): string {
  return JSON.stringify({
    projectId: project.projectId,
    sourcePresetId: project.sourcePresetId ?? null,
    inputOrigin: project.inputOrigin,
    directInputMode: project.directInputMode ?? null,
    G: project.G ?? null,
    H: project.H ?? null,
    P: project.P ?? null,
    q: project.q ?? null,
    blockDiagram: project.blockDiagram ?? null,
  });
}

/**
 * Módulo 3 de modo-academico: Álgebra de Bloques y Entrada por EDO
 * (RF-06, RF-07, RF-08, RF-03, RF-04, CU-05, CU-06, SUP-03).
 * Cargado de forma diferida (React.lazy) desde ModeWorkspaceShell para aislar @xyflow/react.
 */
export function AlgebraBloquesModule() {
  const activeSystem = useControlStore((state) => state.activeSystem);
  const displayDecimals = useControlStore((state) => state.ui.displayDecimals);
  const showAllSteps = useControlStore((state) => state.ui.showAllSteps);
  const toggleShowAllSteps = useControlStore((state) => state.toggleShowAllSteps);
  const setActiveSystem = useControlStore((state) => state.setActiveSystem);
  const setActiveModule = useControlStore((state) => state.setActiveModule);

  const currentExternalSig = buildExternalSystemSignature(activeSystem);

  const [activeTab, setActiveTab] = useState<AlgebraBloquesTab>(() =>
    activeSystem.inputOrigin === 'edo' ? 'edo' : 'blocks'
  );
  const [syncedExternalSig, setSyncedExternalSig] = useState<string>(currentExternalSig);
  const [draftDiagram, setDraftDiagram] = useState<BlockDiagramState>(() =>
    deriveInitialDiagramFromSystem(activeSystem)
  );
  const [extraParams, setExtraParams] = useState<Partial<Record<ExtraParamName, number>>>(
    () => ({ ...(activeSystem.extraParams ?? {}) })
  );
  const [validationIssues, setValidationIssues] = useState<TopologyValidationIssue[]>([]);
  const [reductionResult, setReductionResult] =
    useState<BlockReductionResult<BlockDiagramState> | null>(null);
  const [radiographyStatus, setRadiographyStatus] = useState<RadiographySyncStatus>({
    state: 'idle',
  });
  const [edoDraft, setEdoDraft] = useState<string>("y'' + 2y' + 5y = 5r");
  const [edoResult, setEdoResult] = useState<EdoTransformResult | null>(null);

  // Sincronización ante cambios externos (PresetMenu, DirectInputPanel o importación .ctrlproj)
  if (syncedExternalSig !== currentExternalSig) {
    setSyncedExternalSig(currentExternalSig);
    setDraftDiagram(deriveInitialDiagramFromSystem(activeSystem));
    setExtraParams({ ...(activeSystem.extraParams ?? {}) });
    setValidationIssues([]);
    setReductionResult(null);
    setRadiographyStatus({ state: 'idle' });
  }

  const syncReductionToStore = useCallback(
    (
      result: BlockReductionResult<BlockDiagramState>,
      cleanDiagram: BlockDiagramState,
      resolvedExtraParams?: Partial<Record<ExtraParamName, number>>
    ) => {
      if (!result.valid || !result.pr) {
        return;
      }

      if (parametricDegree(result.pr.den) < 1) {
        setRadiographyStatus({
          state: 'static-order-zero',
          message:
            'El diagrama reduce a una ganancia estática de orden 0 (sin dependencia en s, como CT-12/CT-13). Se muestra el resultado exacto reducido, pero la Radiografía dinámica y los módulos de análisis requieren orden ≥ 1.',
        });
        return;
      }

      const effectiveParams =
        resolvedExtraParams ?? resolveDiagramExtraParams(cleanDiagram, extraParams);
      const persistedExtraParams =
        Object.keys(effectiveParams).length > 0 ? { ...effectiveParams } : undefined;
      const baseProjectId =
        activeSystem.projectId.startsWith('preset-') ||
        activeSystem.projectId.startsWith('direct-') ||
        activeSystem.projectId.startsWith('edo-')
          ? 'blocks-diagram'
          : activeSystem.projectId;
      const baseProjectName =
        activeSystem.sourcePresetId ||
        activeSystem.projectName.startsWith('Sistema directo (') ||
        activeSystem.projectName.startsWith('Sistema por EDO')
          ? activeSystem.sourcePresetId
            ? `${activeSystem.sourcePresetId} (Diagrama de bloques)`
            : 'Diagrama de bloques reducido'
          : activeSystem.projectName;

      let nextProject: ActiveSystemProject;
      if (result.equivalentG && result.equivalentH) {
        nextProject = {
          projectId: baseProjectId,
          projectName: baseProjectName,
          inputOrigin: 'blocks',
          directInputMode: 'G_and_H',
          G: result.equivalentG,
          H: result.equivalentH,
          ...(persistedExtraParams ? { extraParams: persistedExtraParams } : {}),
          gainK: activeSystem.gainK,
          inputSignal: activeSystem.inputSignal,
          blockDiagram: cleanDiagram,
        };
      } else {
        nextProject = {
          projectId: baseProjectId,
          projectName: baseProjectName,
          inputOrigin: 'blocks',
          directInputMode: 'P_closed_loop',
          P: result.pr,
          ...(persistedExtraParams ? { extraParams: persistedExtraParams } : {}),
          gainK: activeSystem.gainK,
          inputSignal: activeSystem.inputSignal,
          blockDiagram: cleanDiagram,
        };
      }

      try {
        // Pre-validación estricta contra radiography.ts sin modificarlo (TC-02-06f)
        if (nextProject.directInputMode === 'G_and_H' && nextProject.G && nextProject.H) {
          computeSystemRadiography({
            mode: 'G_and_H',
            G: nextProject.G,
            H: nextProject.H,
            gainK: nextProject.gainK,
            perturbationPN: result.pn,
            decimals: displayDecimals,
            semanticColors: true,
          });
        } else if (nextProject.P) {
          computeSystemRadiography({
            mode: 'P_closed_loop',
            P: nextProject.P,
            gainK: nextProject.gainK,
            decimals: displayDecimals,
            semanticColors: true,
          });
        }

        const nextSig = buildExternalSystemSignature(nextProject);
        setSyncedExternalSig(nextSig);
        if (persistedExtraParams) {
          setExtraParams(persistedExtraParams);
        }
        setActiveSystem(nextProject);
        setRadiographyStatus({
          state: 'applied',
          message:
            nextProject.directInputMode === 'G_and_H'
              ? 'Radiografía del Sistema actualizada automáticamente con G(s), H(s), P(s) y q(s) equivalentes.'
              : 'Radiografía del Sistema actualizada con P(s) y q(s) reducidos (sin lazo de realimentación separado).',
        });
      } catch (err) {
        setRadiographyStatus({
          state: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'No se pudo sincronizar el sistema reducido con la Radiografía.',
        });
      }
    },
    [
      activeSystem.gainK,
      activeSystem.inputSignal,
      activeSystem.projectId,
      activeSystem.projectName,
      activeSystem.sourcePresetId,
      displayDecimals,
      extraParams,
      setActiveSystem,
    ]
  );

  const handleReduceDiagram = useCallback(() => {
    const cleanDiagram = sanitizeDiagramForPersistence(draftDiagram);
    const resolvedExtraParams = resolveDiagramExtraParams(cleanDiagram, extraParams);

    const result = reduceBlockDiagram(cleanDiagram, {
      extraParams: resolvedExtraParams,
      decimals: displayDecimals,
      semanticColors: true,
    });

    if (!result.valid) {
      setValidationIssues(result.issues);
      setReductionResult(null);
      setRadiographyStatus({ state: 'idle' });
      return;
    }

    setValidationIssues([]);
    setReductionResult(result);
    syncReductionToStore(result, cleanDiagram, resolvedExtraParams);
  }, [draftDiagram, extraParams, displayDecimals, syncReductionToStore]);

  const handleApplyTemplate = useCallback((templateId: DiagramTemplateId) => {
    let next: BlockDiagramState;
    if (templateId === 'tp3-ej8') {
      const preset = createProjectFromPreset('TP3-Ej8');
      next = preset.blockDiagram
        ? structuredClone(preset.blockDiagram)
        : createCanonicalFeedbackDiagram('K/(s+1)', 's+0,1');
    } else if (templateId === 'ct12-static') {
      next = createCt12StaticDiagram();
    } else if (templateId === 'empty') {
      next = createEmptyDiagram();
    } else {
      next = createCanonicalFeedbackDiagram('K/(s+1)', '1');
    }
    setDraftDiagram(next);
    setValidationIssues([]);
    setReductionResult(null);
    setRadiographyStatus({ state: 'idle' });
  }, []);

  const handleApplyEdo = useCallback(
    (result: EdoTransformResult, rawInput: string) => {
      const parametricP: ParametricRationalFunction = {
        num: result.transferFunction.num.map((c) => linear(c, 0)),
        den: result.transferFunction.den.map((c) => linear(c, 0)),
        hasSymbolicK: false,
      };
      const nextProject: ActiveSystemProject = {
        projectId: 'edo-system',
        projectName: `Sistema por EDO (${rawInput.slice(0, 42)})`,
        inputOrigin: 'edo',
        directInputMode: 'P_closed_loop',
        P: parametricP,
        gainK: 1,
        inputSignal: activeSystem.inputSignal,
      };

      const nextSig = buildExternalSystemSignature(nextProject);
      setSyncedExternalSig(nextSig);
      setEdoResult(result);
      setActiveSystem(nextProject);
    },
    [activeSystem.inputSignal, setActiveSystem]
  );

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveTab((prev) => (prev === 'blocks' ? 'edo' : 'blocks'));
    }
  };

  return (
    <div className="space-y-4">
      {/* Selector de pestañas Bloques / EDO (RF-06..RF-08, CU-05, CU-06) */}
      <div
        role="tablist"
        aria-label="Modos de entrada de Álgebra de Bloques"
        onKeyDown={handleTabKeyDown}
        className="flex flex-wrap gap-2 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-2 shadow-xs print:hidden"
      >
        <button
          id="tab-algebra-blocks"
          type="button"
          role="tab"
          aria-selected={activeTab === 'blocks'}
          aria-controls="panel-algebra-blocks"
          onClick={() => setActiveTab('blocks')}
          className={`flex-1 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            activeTab === 'blocks'
              ? 'bg-[var(--color-brand-primary)] text-white shadow-xs'
              : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)]'
          }`}
        >
          Diagrama de bloques (RF-06 · RF-07)
        </button>
        <button
          id="tab-algebra-edo"
          type="button"
          role="tab"
          aria-selected={activeTab === 'edo'}
          aria-controls="panel-algebra-edo"
          onClick={() => setActiveTab('edo')}
          className={`flex-1 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            activeTab === 'edo'
              ? 'bg-[var(--color-brand-primary)] text-white shadow-xs'
              : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)]'
          }`}
        >
          Ecuación diferencial — EDO (RF-08)
        </button>
      </div>

      {activeTab === 'blocks' ? (
        <div
          id="panel-algebra-blocks"
          role="tabpanel"
          aria-labelledby="tab-algebra-blocks"
          className="space-y-4"
        >
          <BlockDiagramCanvas
            diagram={draftDiagram}
            extraParams={extraParams}
            issues={validationIssues}
            displayDecimals={displayDecimals}
            onDiagramChange={(next) => {
              setDraftDiagram(next);
              setValidationIssues([]);
            }}
            onExtraParamsChange={setExtraParams}
            onReduce={handleReduceDiagram}
            onApplyTemplate={handleApplyTemplate}
          />
          <BlockReductionStepsView
            reductionResult={reductionResult}
            showAllSteps={showAllSteps}
            onToggleShowAllSteps={toggleShowAllSteps}
            displayDecimals={displayDecimals}
            radiographyStatus={radiographyStatus}
            onApplyToRadiography={
              reductionResult?.valid
                ? () => {
                    const cleanDiagram = sanitizeDiagramForPersistence(draftDiagram);
                    syncReductionToStore(
                      reductionResult,
                      cleanDiagram,
                      resolveDiagramExtraParams(cleanDiagram, extraParams)
                    );
                  }
                : undefined
            }
          />
        </div>
      ) : (
        <div
          id="panel-algebra-edo"
          role="tabpanel"
          aria-labelledby="tab-algebra-edo"
        >
          <EdoInputPanel
            edoDraft={edoDraft}
            edoResult={edoResult}
            displayDecimals={displayDecimals}
            showAllSteps={showAllSteps}
            onDraftChange={setEdoDraft}
            onApplyEdo={handleApplyEdo}
            onResetEdo={() => {
              setEdoResult(null);
              setEdoDraft('');
            }}
            onSwitchToBlocks={() => setActiveTab('blocks')}
            onNavigateModule={setActiveModule}
            onToggleShowAllSteps={toggleShowAllSteps}
          />
        </div>
      )}
    </div>
  );
}

export default AlgebraBloquesModule;
