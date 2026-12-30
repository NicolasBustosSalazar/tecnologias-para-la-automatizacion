import { useCallback, useMemo, useState } from 'react';
import { SPlaneChart } from '../../../components/charts/SPlaneChart';
import { HelpTrigger } from '../../../components/help/HelpTrigger';
import {
  StepViewContainer,
  type StepViewItem,
} from '../../../components/layout/StepViewContainer';
import { KatexFormula } from '../../../components/math/KatexFormula';
import {
  sanitizeFilenameSlug,
  triggerBlobDownload,
  triggerPrintableSummary,
} from '../../../core/export/chartExport';
import { reduceBlockDiagram } from '../../../core/math/blocks/reducer';
import {
  formatParametricPolynomialLatex,
  formatParametricRationalLatex,
  formatRationalFunctionLatex,
} from '../../../core/math/polynomial/latex';
import {
  cleanFloat,
  isZeroPolynomial,
  normalizePolynomial,
} from '../../../core/math/polynomial/operations';
import {
  evaluateParametricPolynomial,
  hasSymbolicKInPolynomial,
  normalizeOpenLoopRational,
} from '../../../core/math/polynomial/parametric';
import { findPolynomialRoots } from '../../../core/math/polynomial/roots';
import { computeResiduesAndTil } from '../../../core/math/residues/til';
import {
  computeRootLocus,
  evaluateClosedLoopPolesAtK,
  evaluateTestPoint,
  suggestValidTestPoint,
  validateOpenLoopForRootLocus,
  type NormalizedRootLocusInput,
} from '../../../core/math/root-locus';
import { evaluateRouth } from '../../../core/math/routh';
import { formatNumberPlainEs } from '../../../core/math/routh/tableBuilder';
import {
  analyzeTransientResponse,
  type TransientAnalysisOutput,
} from '../../../core/math/transient';
import {
  DEFAULT_TOLERANCE,
  type BlockDiagramState,
  type BlockReductionResult,
  type Complex,
  type HalfLineInterval,
  type ParametricPolynomial,
  type RationalFunction,
  type RealPolynomial,
  type ResiduesResult,
  type RootLocusResult,
  type RouthResult,
  type TestPointEvaluation,
} from '../../../core/math/types';
import { useControlStore } from '../../../store/useControlStore';
import { SystemRadiographyPanel } from '../../nucleo-ui-navegacion/components/SystemRadiographyPanel';
import { AxisShiftPanel } from '../estabilidad-routh/components/AxisShiftPanel';
import { KHalfLinesChart } from '../estabilidad-routh/components/KHalfLinesChart';
import { RouthSpecialCaseBannerCard } from '../estabilidad-routh/components/RouthSpecialCaseBannerCard';
import { RouthTableView } from '../estabilidad-routh/components/RouthTableView';
import { GainSliderSyncPanel } from '../lugar-raices/components/GainSliderSyncPanel';
import { RootLocusInteractiveCanvas } from '../lugar-raices/components/RootLocusInteractiveCanvas';
import { TestPointControls } from '../lugar-raices/components/TestPointControls';
import { InverseDesignPanel } from '../respuesta-transitoria/components/InverseDesignPanel';
import { SystemParamsDualMethodCard } from '../respuesta-transitoria/components/SystemParamsDualMethodCard';
import { TransientMetricsPanel } from '../respuesta-transitoria/components/TransientMetricsPanel';
import {
  IntegratorSummaryPrintHeader,
  type IntegratorExportFeedback,
  type IntegratorSummaryData,
} from './components/IntegratorSummaryPrintHeader';

const ALL_LGR_RULES: ReadonlyArray<1 | 2 | 3 | 4 | 5 | 6 | 7> = [1, 2, 3, 4, 5, 6, 7];

const BLOCK_RULE_LABELS: Readonly<Record<string, string>> = {
  series: 'Regla de Serie',
  parallel: 'Regla de Paralelo',
  'feedback-canonical': 'Realimentación Canónica',
  'sum-transpose': 'Transposición de Suma',
  'superposition-n': 'Superposición N(s)',
};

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

function buildCanonicalFeedbackDiagram(G: RationalFunction, H: RationalFunction): BlockDiagramState {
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
        data: { kind: 'transfer-block', label: 'G(s)', expression: formatRationalPlain(G) },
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
        data: { kind: 'transfer-block', label: 'H(s)', expression: formatRationalPlain(H) },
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

function parsePositivePercent(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
    throw new Error(
      'La banda configurable x% debe ser un número finito estrictamente entre 0 y 100.'
    );
  }
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0 || value >= 100) {
    throw new Error(
      'La banda configurable x% debe ser un número finito estrictamente entre 0 y 100.'
    );
  }
  return value;
}

function getRouthVerdictLabel(result: RouthResult): string {
  if (result.stabilityVerdict === 'stable') {
    return 'Sistema estable';
  }
  if (result.stabilityVerdict === 'marginally-stable') {
    return 'Marginalmente estable';
  }
  if (result.stabilityVerdict === 'unstable') {
    return 'Sistema inestable';
  }
  if (result.minInstabilityRange) {
    return 'Paramétrico · Inestable ∀K';
  }
  return 'Paramétrico en K';
}

function CanonicalFeedbackSchematic({
  gLatex,
  hLatex,
  hasCustomDiagram,
  diagram,
}: {
  gLatex: string;
  hLatex: string;
  hasCustomDiagram: boolean;
  diagram: BlockDiagramState;
}) {
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-4">
        <svg
          viewBox="0 0 640 190"
          role="img"
          aria-label="Esquema canónico de lazo cerrado con trayectoria directa G(s) y realimentación negativa H(s)"
          className="mx-auto h-auto w-full max-w-[36rem]"
        >
          <defs>
            <marker
              id="integrator-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155" />
            </marker>
          </defs>

          {/* Entrada R(s) */}
          <text x="26" y="64" fontSize="14" fontWeight="700" fill="#0f172a">
            R(s)
          </text>
          <line
            x1="62"
            y1="60"
            x2="132"
            y2="60"
            stroke="#334155"
            strokeWidth="2"
            markerEnd="url(#integrator-arrow)"
          />
          <text x="118" y="50" fontSize="12" fontWeight="700" fill="#0f172a">
            +
          </text>

          {/* Punto de suma Σ */}
          <circle cx="152" cy="60" r="18" fill="#ffffff" stroke="#334155" strokeWidth="2" />
          <text x="152" y="65" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0f172a">
            Σ
          </text>

          {/* Error E(s) -> Bloque G(s) */}
          <line
            x1="170"
            y1="60"
            x2="254"
            y2="60"
            stroke="#334155"
            strokeWidth="2"
            markerEnd="url(#integrator-arrow)"
          />
          <text x="212" y="50" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
            E(s)
          </text>

          {/* Bloque G(s) */}
          <rect
            x="258"
            y="34"
            width="136"
            height="52"
            rx="10"
            fill="#eff6ff"
            stroke="#2563eb"
            strokeWidth="2"
          />
          <text x="326" y="65" textAnchor="middle" fontSize="16" fontWeight="700" fill="#2563eb">
            G(s)
          </text>

          {/* Bifurcación -> Salida Y(s) */}
          <line
            x1="394"
            y1="60"
            x2="564"
            y2="60"
            stroke="#334155"
            strokeWidth="2"
            markerEnd="url(#integrator-arrow)"
          />
          <circle cx="486" cy="60" r="4" fill="#334155" />
          <text x="576" y="64" fontSize="14" fontWeight="700" fill="#0f172a">
            Y(s)
          </text>

          {/* Rama de realimentación -> Bloque H(s) -> Punto de suma (-) */}
          <polyline
            points="486,60 486,144 396,144"
            fill="none"
            stroke="#334155"
            strokeWidth="2"
            markerEnd="url(#integrator-arrow)"
          />
          <rect
            x="258"
            y="118"
            width="136"
            height="52"
            rx="10"
            fill="#ffffff"
            stroke="#475569"
            strokeWidth="2"
          />
          <text x="326" y="149" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">
            H(s)
          </text>
          <polyline
            points="258,144 152,144 152,82"
            fill="none"
            stroke="#334155"
            strokeWidth="2"
            markerEnd="url(#integrator-arrow)"
          />
          <text x="136" y="96" fontSize="14" fontWeight="700" fill="#dc2626">
            −
          </text>
          <text x="205" y="136" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
            B(s)
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-blue-200/80 bg-blue-50/35 px-3.5 py-2.5">
          <p className="text-[11px] font-semibold text-[var(--ctrl-gain)]">
            Trayectoria directa equivalente
          </p>
          <div className="mt-1 overflow-x-auto">
            <KatexFormula displayMode expression={gLatex} />
          </div>
        </div>
        <div className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/65 px-3.5 py-2.5">
          <p className="text-[11px] font-semibold text-[var(--on-surface)]">
            Realimentación equivalente
          </p>
          <div className="mt-1 overflow-x-auto">
            <KatexFormula displayMode expression={hLatex} />
          </div>
        </div>
      </div>

      {hasCustomDiagram && (
        <p className="rounded-lg border border-blue-200 bg-blue-50/40 px-3 py-2 text-xs text-[var(--on-surface-muted)]">
          Diagrama activo compuesto por{' '}
          <strong className="font-mono text-[var(--on-surface)]">{diagram.nodes.length}</strong>{' '}
          nodos y{' '}
          <strong className="font-mono text-[var(--on-surface)]">{diagram.edges.length}</strong>{' '}
          conexiones (incluye lazos personalizados o perturbación N(s) reducidos a continuación).
        </p>
      )}
    </div>
  );
}

/**
 * Módulo 12 de modo-academico: Modo Integrador (Flujo Continuo Estilo TP8)
 * (RF-25, RF-02, RF-03, RF-04, RF-05, CU-12, CT-10, SUP-03).
 * Encadena en una sola vista: Bloques -> Radiografía -> Routh (+ desplazamiento) ->
 * LGR (7 Reglas) -> Parámetros Transitorios y Diseño Inverso -> Curva y(t),
 * componiendo exclusivamente motores de `src/core/math/` y componentes probados (DRY).
 */
export function ModoIntegradorModule() {
  const activeSystem = useControlStore((state) => state.activeSystem);
  const displayDecimals = useControlStore((state) => state.ui.displayDecimals);
  const showAllSteps = useControlStore((state) => state.ui.showAllSteps);
  const toggleShowAllSteps = useControlStore((state) => state.toggleShowAllSteps);
  const setGainK = useControlStore((state) => state.setGainK);
  const setActiveSystem = useControlStore((state) => state.setActiveSystem);
  const setActiveModule = useControlStore((state) => state.setActiveModule);
  const exportProjectJson = useControlStore((state) => state.exportProjectJson);

  const {
    projectId,
    projectName,
    sourcePresetId,
    G: openLoopG,
    H: openLoopH,
    gainK,
    inputSignal,
    extraParams,
    blockDiagram,
    radiography,
  } = activeSystem;

  const openLoopGH = radiography.openLoopGH;
  const closedLoopP = radiography.closedLoopP;
  const closedLoopPEvaluated = radiography.closedLoopPEvaluated;
  const characteristicPoly = radiography.characteristicPoly;

  // Claves estructurales estables para Routh y LGR: mover el slider K no recomputa Routh ni LGR (RNF-01)
  const charPolyKey = characteristicPoly
    ? characteristicPoly.map((c) => `${c.constant}:${c.kCoeff}`).join('|')
    : '';

  const stableCharacteristicPoly = useMemo<ParametricPolynomial | undefined>(() => {
    if (!charPolyKey) {
      return undefined;
    }
    return charPolyKey.split('|').map((entry) => {
      const [constantStr, kCoeffStr] = entry.split(':');
      return { constant: Number(constantStr), kCoeff: Number(kCoeffStr) };
    });
  }, [charPolyKey]);

  const openLoopKey = openLoopGH
    ? JSON.stringify([
        openLoopGH.num,
        openLoopGH.den,
        openLoopGH.hasSymbolicK,
        openLoopGH.kMultiplier,
      ])
    : '';

  const stableOpenLoopGH = useMemo<RationalFunction | undefined>(() => {
    if (!openLoopKey) {
      return undefined;
    }
    const [num, den, hasSymbolicK, kMultiplier] = JSON.parse(openLoopKey) as [
      number[],
      number[],
      boolean,
      number,
    ];
    return { num, den, hasSymbolicK, kMultiplier };
  }, [openLoopKey]);

  // Clave estructural estable (no muta al arrastrar el slider de K -> RNF-01)
  const structuralKey = useMemo(
    () =>
      JSON.stringify({
        projectId,
        directInputMode: activeSystem.directInputMode ?? null,
        G: openLoopG ?? null,
        H: openLoopH ?? null,
        extraParams: extraParams ?? null,
        blockDiagram: blockDiagram ?? null,
      }),
    [projectId, activeSystem.directInputMode, openLoopG, openLoopH, extraParams, blockDiagram]
  );

  // Estado interactivo local del integrador (preservado al variar K)
  const [syncedKey, setSyncedKey] = useState(structuralKey);
  const [selectedLgrRule, setSelectedLgrRule] = useState<'all' | 1 | 2 | 3 | 4 | 5 | 6 | 7>('all');
  const [customTestPoint, setCustomTestPoint] = useState<{
    s1: Complex;
    mode: 'free-test' | 'suggested';
  } | null>(null);
  const [customBandInput, setCustomBandInput] = useState('');
  const [customBandPercent, setCustomBandPercent] = useState<number | undefined>(undefined);
  const [customBandError, setCustomBandError] = useState<string | null>(null);
  const [exportFeedback, setExportFeedback] = useState<IntegratorExportFeedback | null>(null);
  const [stepControlVersion, setStepControlVersion] = useState(0);
  const [requestedStepIndex, setRequestedStepIndex] = useState(0);

  if (syncedKey !== structuralKey) {
    setSyncedKey(structuralKey);
    setSelectedLgrRule('all');
    setCustomTestPoint(null);
    setCustomBandInput('');
    setCustomBandPercent(undefined);
    setCustomBandError(null);
    setExportFeedback(null);
  }

  // --- ETAPA 1: Reducción canónica de bloques (memoizada por estructura, sin recalcular en slider K) ---
  const blocksData = useMemo<{
    diagram: BlockDiagramState;
    hasCustomDiagram: boolean;
    reduction: BlockReductionResult<BlockDiagramState>;
    gLatex: string;
    hLatex: string;
  } | null>(() => {
    if (!openLoopG || !openLoopH) {
      return null;
    }
    const hasCustomDiagram = Boolean(blockDiagram && blockDiagram.nodes.length > 0);
    const diagram = hasCustomDiagram
      ? blockDiagram!
      : buildCanonicalFeedbackDiagram(openLoopG, openLoopH);
    const reduction = reduceBlockDiagram(diagram, {
      extraParams,
      decimals: displayDecimals,
      semanticColors: true,
    });
    const opts = { decimals: displayDecimals, semanticColors: true };
    const gLatex = `G(s) = ${formatRationalFunctionLatex(openLoopG, opts)}`;
    const hLatex = `H(s) = ${formatRationalFunctionLatex(openLoopH, opts)}`;
    return { diagram, hasCustomDiagram, reduction, gLatex, hLatex };
  }, [openLoopG, openLoopH, blockDiagram, extraParams, displayDecimals]);

  // --- ETAPA 3: Routh-Hurwitz (memoizado por polinomio característico estructural estable -> RNF-01) ---
  const routhData = useMemo<{
    status: 'ready';
    result: RouthResult;
    hasSymbolicK: boolean;
    regionHalfLines: HalfLineInterval[];
    qLatex: string;
  } | { status: 'error'; message: string } | null>(() => {
    if (!stableCharacteristicPoly || stableCharacteristicPoly.length < 2) {
      return null;
    }
    try {
      const hasSymbolicK = hasSymbolicKInPolynomial(stableCharacteristicPoly);
      const result = evaluateRouth(stableCharacteristicPoly, {
        decimals: displayDecimals,
        semanticColors: true,
      });
      const qLatex = `q(s) = ${formatParametricPolynomialLatex(stableCharacteristicPoly, {
        decimals: displayDecimals,
        semanticColors: true,
      })} = 0`;
      const regionHalfLines = hasSymbolicK
        ? (result.regionHalfLines ?? result.minInstabilityRange?.halfLines ?? [])
        : [];
      return { status: 'ready', result, hasSymbolicK, regionHalfLines, qLatex };
    } catch (err) {
      return {
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo evaluar el criterio de Routh-Hurwitz para el sistema activo.',
      };
    }
  }, [stableCharacteristicPoly, displayDecimals]);

  // Polinomio numérico evaluado en K activo (para Desplazamiento de Eje RF-15)
  const numericPolyAtK = useMemo<RealPolynomial | undefined>(() => {
    if (!stableCharacteristicPoly || stableCharacteristicPoly.length < 2) {
      return undefined;
    }
    try {
      const evaluated = hasSymbolicKInPolynomial(stableCharacteristicPoly)
        ? evaluateParametricPolynomial(stableCharacteristicPoly, gainK)
        : normalizePolynomial(stableCharacteristicPoly.map((c) => c.constant));
      return evaluated.length >= 2 ? evaluated : undefined;
    } catch {
      return undefined;
    }
  }, [stableCharacteristicPoly, gainK]);

  // --- ETAPA 4: Lugar Geométrico de las Raíces (7 Reglas, memoizado por G(s)H(s) estable -> RNF-01) ---
  const lgrData = useMemo<
    | {
        status: 'ready';
        openLoopGH: RationalFunction;
        normalized: NormalizedRootLocusInput;
        result: RootLocusResult;
      }
    | { status: 'unavailable'; message: string }
    | null
  >(() => {
    if (!stableOpenLoopGH) {
      return null;
    }
    try {
      const normalized = validateOpenLoopForRootLocus(stableOpenLoopGH);
      const result = computeRootLocus(stableOpenLoopGH, {
        decimals: displayDecimals,
        semanticColors: true,
        autoSuggestTestPoint: true,
      });
      return { status: 'ready', openLoopGH: normalized.openLoopGH, normalized, result };
    } catch (err) {
      return {
        status: 'unavailable',
        message:
          err instanceof Error
            ? err.message
            : 'El Lugar Geométrico de las Raíces requiere ganancia simbólica K positiva en G(s)H(s).',
      };
    }
  }, [stableOpenLoopGH, displayDecimals]);

  const activeTestPointEvaluation = useMemo<TestPointEvaluation | undefined>(() => {
    if (lgrData?.status !== 'ready') {
      return undefined;
    }
    if (customTestPoint) {
      try {
        return evaluateTestPoint(lgrData.openLoopGH, customTestPoint.s1, customTestPoint.mode);
      } catch {
        return lgrData.result.testPointEvaluation;
      }
    }
    return lgrData.result.testPointEvaluation;
  }, [lgrData, customTestPoint]);

  const closedLoopPolesAtK = useMemo<Complex[]>(() => {
    if (lgrData?.status === 'ready') {
      try {
        return evaluateClosedLoopPolesAtK(lgrData.normalized.characteristicPoly, gainK);
      } catch {
        return [];
      }
    }
    if (numericPolyAtK) {
      try {
        return findPolynomialRoots(numericPolyAtK, { kind: 'pole' }).map((p) => p.value);
      } catch {
        return [];
      }
    }
    return [];
  }, [lgrData, numericPolyAtK, gainK]);

  // --- ETAPAS 5 y 6: Análisis de Respuesta Transitoria y TIL analítica (reactivo a K) ---
  const transientData = useMemo<
    | { status: 'ready'; result: TransientAnalysisOutput }
    | { status: 'error'; message: string }
    | null
  >(() => {
    if (!closedLoopPEvaluated) {
      return null;
    }
    try {
      const result = analyzeTransientResponse(
        {
          closedLoopP: closedLoopPEvaluated,
          openLoopGH: stableOpenLoopGH,
          characteristicPoly: stableCharacteristicPoly,
          gainK,
        },
        {
          customBandPercent,
          decimals: displayDecimals,
          semanticColors: true,
        }
      );
      return { status: 'ready', result };
    } catch (err) {
      return {
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo analizar la respuesta transitoria del sistema activo.',
      };
    }
  }, [
    closedLoopPEvaluated,
    stableOpenLoopGH,
    stableCharacteristicPoly,
    gainK,
    customBandPercent,
    displayDecimals,
  ]);

  const tilData = useMemo<ResiduesResult | null>(() => {
    if (!closedLoopPEvaluated) {
      return null;
    }
    try {
      return computeResiduesAndTil(closedLoopPEvaluated, inputSignal, {
        decimals: displayDecimals,
        semanticColors: true,
      });
    } catch {
      return null;
    }
  }, [closedLoopPEvaluated, inputSignal, displayDecimals]);

  // --- Handlers de exportación y acciones interactivas ---
  const handleExportCtrlProj = useCallback(() => {
    try {
      const json = exportProjectJson();
      const filename = `${sanitizeFilenameSlug(projectName, 'proyecto-integrador')}.ctrlproj`;
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      triggerBlobDownload(blob, filename);
      setExportFeedback({
        kind: 'success',
        text: `Proyecto integrador exportado como ${filename}.`,
      });
    } catch (err) {
      setExportFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'No se pudo exportar el archivo .ctrlproj.',
      });
    }
  }, [exportProjectJson, projectName]);

  const handlePrintPdf = useCallback(() => {
    const res = triggerPrintableSummary();
    if (!res.ok) {
      setExportFeedback({ kind: 'error', text: res.error });
    }
  }, []);

  const handleEvaluateFreePoint = useCallback((point: Complex) => {
    setCustomTestPoint({ s1: point, mode: 'free-test' });
    setSelectedLgrRule('all');
  }, []);

  const handleSuggestValidPoint = useCallback(() => {
    if (lgrData?.status !== 'ready') {
      return;
    }
    const suggested = suggestValidTestPoint(lgrData.normalized, lgrData.result.branches);
    setCustomTestPoint({ s1: suggested, mode: 'suggested' });
    setSelectedLgrRule('all');
  }, [lgrData]);

  const handleApplyCustomBand = useCallback(
    (overrideValue?: string) => {
      const raw = overrideValue ?? customBandInput;
      if (overrideValue !== undefined) {
        setCustomBandInput(overrideValue);
      }
      if (raw.trim().length === 0) {
        setCustomBandPercent(undefined);
        setCustomBandError(null);
        return;
      }
      try {
        const parsed = parsePositivePercent(raw);
        setCustomBandPercent(parsed);
        setCustomBandError(null);
      } catch (err) {
        setCustomBandError(
          err instanceof Error
            ? err.message
            : 'La banda configurable x% debe estar estrictamente entre 0 y 100.'
        );
      }
    },
    [customBandInput]
  );

  const handleClearCustomBand = useCallback(() => {
    setCustomBandInput('');
    setCustomBandPercent(undefined);
    setCustomBandError(null);
  }, []);

  const handleApplyFeedbackH = useCallback(
    (nextH: number) => {
      if (!openLoopG) {
        return;
      }
      setActiveSystem({
        projectId: activeSystem.projectId,
        projectName: activeSystem.projectName,
        inputOrigin: 'direct',
        directInputMode: 'G_and_H',
        G: openLoopG,
        H: { num: [nextH], den: [1], hasSymbolicK: false, kMultiplier: 1 },
        gainK: activeSystem.gainK,
        inputSignal: activeSystem.inputSignal,
      });
    },
    [activeSystem, openLoopG, setActiveSystem]
  );

  const handleJumpToTimeStage = useCallback(() => {
    setRequestedStepIndex(5);
    setStepControlVersion((v) => v + 1);
  }, []);

  // --- Consolidación de datos para la cabecera ejecutiva / imprimible ---
  const summaryData = useMemo<IntegratorSummaryData>(() => {
    const opts = { decimals: displayDecimals, semanticColors: true };
    const order = characteristicPoly ? Math.max(1, characteristicPoly.length - 1) : 1;
    const hasSymbolicK = Boolean(
      openLoopGH?.hasSymbolicK ||
        closedLoopP?.hasSymbolicK ||
        (characteristicPoly && hasSymbolicKInPolynomial(characteristicPoly))
    );
    const closedLoopPLatex = closedLoopP
      ? `P(s) = ${formatParametricRationalLatex(closedLoopP, opts)}`
      : undefined;
    const characteristicPolyLatex = characteristicPoly
      ? `q(s) = ${formatParametricPolynomialLatex(characteristicPoly, opts)}`
      : undefined;

    const routhReady = routhData?.status === 'ready' ? routhData.result : undefined;
    const lgrReady = lgrData?.status === 'ready' ? lgrData.result : undefined;
    const firstBreakaway = lgrReady?.breakawayPoints.find((bp) => bp.valid);
    const firstCrossing = lgrReady?.jwCrossings.points[0];
    const transReady = transientData?.status === 'ready' ? transientData.result : undefined;

    const transientModeLabel =
      transReady?.mode === 'dominant-poles-approx'
        ? 'Aproximación por Polos Dominantes'
        : transReady?.mode === 'numerical-higher-order'
          ? `Medición numérica sobre y(t) (orden ${transReady.order})`
          : transReady
            ? '2.º orden exacto'
            : undefined;

    return {
      projectName,
      sourcePresetId,
      order,
      gainK,
      hasSymbolicK,
      inputSignal,
      gLatex: blocksData?.gLatex,
      hLatex: blocksData?.hLatex,
      closedLoopPLatex,
      characteristicPolyLatex,
      routhVerdictLabel: routhReady ? getRouthVerdictLabel(routhReady) : 'No evaluado',
      kStabilityAnalytical: routhReady?.kStabilityRange?.analytical,
      kStabilityPhysical: routhReady?.kStabilityRange?.physicalPositiveK,
      lgrSummaryLabel: lgrReady
        ? `${lgrReady.branchCount} ramas · ${lgrReady.asymptotes.count} asíntotas`
        : 'Requiere K simbólica en G(s)H(s)',
      lgrCentroid: lgrReady && lgrReady.asymptotes.count > 0 ? lgrReady.asymptotes.centroid : undefined,
      lgrBreakaway: firstBreakaway ? { s: firstBreakaway.s, k: firstBreakaway.k } : undefined,
      lgrJwCrossing: firstCrossing
        ? { omega: firstCrossing.omega, kCrit: firstCrossing.kCrit }
        : undefined,
      transientModeLabel,
      isStable: transReady?.isStable,
      yFinal: transReady?.yFinal,
      wn: transReady?.systemParams?.wn,
      zeta: transReady?.systemParams?.zeta,
      regime: transReady?.systemParams?.regime,
      tr: transReady?.metrics.tr,
      tc: transReady?.metrics.tc,
      tp: transReady?.metrics.tp,
      spPercent: transReady?.metrics.spPercent,
      ts5: transReady?.metrics.ts5,
      ts2: transReady?.metrics.ts2,
      ts1: transReady?.metrics.ts1,
    };
  }, [
    displayDecimals,
    characteristicPoly,
    openLoopGH,
    closedLoopP,
    routhData,
    lgrData,
    transientData,
    projectName,
    sourcePresetId,
    gainK,
    inputSignal,
    blocksData,
  ]);

  // --- Capas visibles del LGR dentro de la Etapa 4 ---
  const visibleLgrRules = useMemo<ReadonlyArray<1 | 2 | 3 | 4 | 5 | 6 | 7>>(() => {
    if (showAllSteps || selectedLgrRule === 'all') {
      return ALL_LGR_RULES;
    }
    return ALL_LGR_RULES.filter((r) => r <= selectedLgrRule);
  }, [showAllSteps, selectedLgrRule]);

  // Bloque estático de Etapa 3 (independiente de gainK -> evita re-render KaTeX/tabla en slider K, RNF-01)
  const routhStaticSection = useMemo(() => {
    if (routhData?.status !== 'ready') {
      return null;
    }
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-amber-200/80 bg-amber-50/45 px-3.5 py-2">
            <KatexFormula displayMode expression={routhData.qLatex} />
          </div>
          <HelpTrigger topicId="routh-hurwitz" align="right" />
        </div>

        {/* Checklist de condiciones necesarias (RF-12) */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {[
            {
              label: 'Coeficientes reales',
              ok: routhData.result.necessaryConditions.allReal,
            },
            {
              label: 'Mismo signo',
              ok: routhData.result.necessaryConditions.sameSign,
            },
            {
              label: 'Polinomio completo',
              ok: routhData.result.necessaryConditions.complete,
            },
          ].map((item) => (
            <div
              key={item.label}
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                item.ok
                  ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                  : 'border-red-300 bg-red-50/75 text-red-950'
              }`}
            >
              <span className="font-semibold">{item.label}</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  item.ok ? 'bg-emerald-200 text-emerald-950' : 'bg-red-200 text-red-950'
                }`}
              >
                {item.ok ? 'Cumple' : 'No cumple'}
              </span>
            </div>
          ))}
        </div>

        {/* Carteles obligatorios de Casos Especiales (RF-14) */}
        {routhData.result.specialCaseBanners.length > 0 && (
          <div className="space-y-3">
            {routhData.result.specialCaseBanners.map((banner, idx) => {
              const allZeroTotal = routhData.result.specialCaseBanners.filter(
                (b) => b.type === 'all-zero-row'
              ).length;
              const occurrenceIndex =
                banner.type === 'all-zero-row'
                  ? routhData.result.specialCaseBanners
                      .slice(0, idx + 1)
                      .filter((b) => b.type === 'all-zero-row').length
                  : undefined;
              return (
                <RouthSpecialCaseBannerCard
                  key={`int-routh-banner-${banner.type}-${banner.rowPower}-${idx}`}
                  banner={banner}
                  variable="s"
                  decimals={displayDecimals}
                  occurrenceIndex={occurrenceIndex}
                  totalOccurrences={banner.type === 'all-zero-row' ? allZeroTotal : undefined}
                />
              );
            })}
          </div>
        )}

        {/* Tabla interactiva de Routh-Hurwitz (RF-13) */}
        <RouthTableView
          rows={routhData.result.rows}
          signChanges={routhData.result.signChanges}
          variable="s"
          isParametric={routhData.hasSymbolicK}
          title="Tabla de Routh-Hurwitz"
          helpTopicId="routh-hurwitz"
        />
      </>
    );
  }, [routhData, displayDecimals]);

  // Bloque estático de Etapa 1 (independiente de gainK -> evita re-render al mover slider K, RNF-01)
  const stage1Content = useMemo(() => {
    if (!blocksData) {
      return null;
    }
    return (
      <div data-integrator-stage="blocks" className="space-y-4">
        <CanonicalFeedbackSchematic
          gLatex={blocksData.gLatex}
          hLatex={blocksData.hLatex}
          hasCustomDiagram={blocksData.hasCustomDiagram}
          diagram={blocksData.diagram}
        />

        {blocksData.reduction.valid ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-[var(--on-surface)]">
                Reducción canónica paso a paso (RF-07)
              </h4>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModule('algebra-bloques')}
                  className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] print:hidden"
                >
                  Abrir editor visual de bloques
                </button>
                <HelpTrigger topicId="lazo-cerrado" align="right" />
              </div>
            </div>

            <div className="space-y-2.5">
              {blocksData.reduction.steps.map((step, idx) => {
                const ruleLabel = step.visualLayerState?.ruleApplied
                  ? BLOCK_RULE_LABELS[step.visualLayerState.ruleApplied] ?? 'Reducción'
                  : 'Forma canónica';
                return (
                  <div
                    key={step.id}
                    className="integrator-print-card rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-brand-primary)]">
                        {idx + 1}. {ruleLabel}
                      </span>
                      <span className="text-xs font-semibold text-[var(--on-surface)]">
                        {step.title}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--on-surface-muted)]">{step.summary}</p>
                    <div className="mt-2 space-y-1.5">
                      {step.latexBlocks.map((expr, bIdx) => (
                        <div
                          key={`${step.id}-eq-${bIdx}`}
                          className="overflow-x-auto rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-3 py-1.5"
                        >
                          <KatexFormula displayMode expression={expr} />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {blocksData.reduction.totalOutputLatex && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                <p className="text-xs font-semibold text-amber-950">
                  Salida total por superposición con perturbación N(s) (RF-06)
                </p>
                <div className="mt-1.5 overflow-x-auto">
                  <KatexFormula displayMode expression={blocksData.reduction.totalOutputLatex} />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50/80 p-3.5 text-xs text-amber-950"
          >
            <p className="font-semibold">
              El diagrama visual guardado presenta incidencias topológicas; se utiliza el par
              equivalente G(s) y H(s) activo.
            </p>
          </div>
        )}
      </div>
    );
  }, [blocksData, setActiveModule]);

  // Columna de pasos LGR (independiente de gainK -> evita re-render KaTeX de las 7 reglas al mover K, RNF-01)
  const lgrStepsColumn = useMemo(() => {
    if (lgrData?.status !== 'ready') {
      return null;
    }
    return (
      <div className="min-w-0 space-y-3">
        {lgrData.result.steps
          .filter((_, idx) => visibleLgrRules.includes((idx + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7))
          .map((step) => {
            if (step.id === 'lgr-rule-6') {
              return (
                <div key={step.id} className="space-y-2">
                  <h4 className="text-xs font-bold text-[var(--on-surface)]">{step.title}</h4>
                  <TestPointControls
                    viewMode="rule-6"
                    evaluation={activeTestPointEvaluation}
                    decimals={displayDecimals}
                    onEvaluateFreePoint={handleEvaluateFreePoint}
                    onSuggestValidPoint={handleSuggestValidPoint}
                    onApplyGainK={setGainK}
                  />
                </div>
              );
            }
            if (step.id === 'lgr-rule-7') {
              return (
                <div key={step.id} className="space-y-2">
                  <h4 className="text-xs font-bold text-[var(--on-surface)]">{step.title}</h4>
                  <TestPointControls
                    viewMode="rule-7"
                    evaluation={activeTestPointEvaluation}
                    decimals={displayDecimals}
                    onEvaluateFreePoint={handleEvaluateFreePoint}
                    onSuggestValidPoint={handleSuggestValidPoint}
                    onApplyGainK={setGainK}
                  />
                </div>
              );
            }
            return (
              <div
                key={step.id}
                className="integrator-print-card rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3"
              >
                <h4 className="text-xs font-bold text-[var(--on-surface)]">{step.title}</h4>
                <p className="mt-0.5 text-xs text-[var(--on-surface-muted)]">{step.summary}</p>
                <div className="mt-2 space-y-1.5">
                  {step.latexBlocks.map((expr, bIdx) => (
                    <div
                      key={`${step.id}-eq-${bIdx}`}
                      className="overflow-x-auto rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5"
                    >
                      <KatexFormula displayMode expression={expr} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
      </div>
    );
  }, [
    lgrData,
    visibleLgrRules,
    activeTestPointEvaluation,
    displayDecimals,
    handleEvaluateFreePoint,
    handleSuggestValidPoint,
    setGainK,
  ]);

  // --- Construcción de las 6 etapas encadenadas del flujo TP8 (RF-25, CU-12) ---
  const stepItems = useMemo<StepViewItem[]>(() => {
    if (!blocksData || !stage1Content || !openLoopG || !openLoopH) {
      return [];
    }

    const hasSymbolicK = Boolean(
      openLoopGH?.hasSymbolicK ||
        closedLoopP?.hasSymbolicK ||
        (characteristicPoly && hasSymbolicKInPolynomial(characteristicPoly))
    );

    // ETAPA 2: Radiografía del Sistema
    const stage2Content = (
      <div data-integrator-stage="radiography" className="space-y-3">
        <p className="text-xs leading-relaxed text-[var(--on-surface-muted)]">
          Las cuatro expresiones nodales sincronizadas conectan todo el recorrido del ejercicio:{' '}
          <strong className="text-[var(--ctrl-characteristic)]">q(s)</strong> alimenta Routh-Hurwitz
          (Etapa 3), <strong className="text-[var(--on-surface)]">G(s)H(s)</strong> gobierna las 7
          Reglas del LGR (Etapa 4), y <strong className="text-[var(--ctrl-gain)]">P(s)</strong>{' '}
          determina los parámetros dinámicos, Diseño Inverso y la curva temporal y(t) (Etapas 5 y 6).
        </p>
        <SystemRadiographyPanel collapsible={false} />
      </div>
    );

    // ETAPA 3: Estabilidad Routh-Hurwitz y Desplazamiento de Eje
    const stage3Content = (
      <div data-integrator-stage="routh" className="space-y-4">
        {routhData?.status === 'ready' ? (
          <>
            {routhStaticSection}

            {/* Intervalos en K y semirrectas (RF-13, SRS Sec. 2.3) */}
            {routhData.hasSymbolicK ? (
              <KHalfLinesChart
                halfLines={routhData.regionHalfLines}
                kStabilityRange={routhData.result.kStabilityRange}
                minInstabilityRange={routhData.result.minInstabilityRange}
                currentK={gainK}
                decimals={displayDecimals}
              />
            ) : (
              <div
                className={`rounded-xl border p-4 text-xs ${
                  routhData.result.stabilityVerdict === 'stable'
                    ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                    : routhData.result.stabilityVerdict === 'marginally-stable'
                      ? 'border-amber-300 bg-amber-50/80 text-amber-950'
                      : 'border-red-300 bg-red-50/80 text-red-950'
                }`}
              >
                <p className="text-sm font-bold">
                  Veredicto absoluto: {getRouthVerdictLabel(routhData.result)}
                </p>
                <p className="mt-1">
                  {routhData.result.steps.find((s) => s.id === 'routh-step-verdict')?.summary}
                </p>
              </div>
            )}

            {/* Desplazamiento de eje (RF-15, exigido en RF-25 y CU-12) */}
            <AxisShiftPanel
              numericPoly={numericPolyAtK}
              hasSymbolicK={routhData.hasSymbolicK}
              gainK={gainK}
              decimals={displayDecimals}
              systemKey={structuralKey}
            />
          </>
        ) : (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50/80 p-4 text-xs text-red-950"
          >
            {routhData?.message ?? 'No hay un polinomio característico válido para analizar.'}
          </div>
        )}
      </div>
    );

    // ETAPA 4: Lugar Geométrico de las Raíces (7 Reglas + Tabla por tramos + Slider K)
    const stage4Content = (
      <div data-integrator-stage="root-locus" className="space-y-4">
        {lgrData?.status === 'ready' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 font-mono font-semibold text-[var(--on-surface)]">
                  n = {lgrData.normalized.n} · m = {lgrData.normalized.m} ·{' '}
                  {lgrData.result.branchCount} rama(s)
                </span>
                {lgrData.result.asymptotes.count > 0 && (
                  <span className="rounded-md border border-cyan-200 bg-cyan-50 px-2 py-0.5 font-mono font-semibold text-[var(--ctrl-geometric)]">
                    σₐ = {formatNumberPlainEs(lgrData.result.asymptotes.centroid, displayDecimals)}
                  </span>
                )}
                {lgrData.result.breakawayPoints
                  .filter((bp) => bp.valid)
                  .map((bp, idx) => (
                    <span
                      key={`int-lgr-bp-${idx}`}
                      className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono font-semibold text-[var(--ctrl-characteristic)]"
                    >
                      Ruptura: s = {formatNumberPlainEs(bp.s, displayDecimals)} (K ={' '}
                      {formatNumberPlainEs(bp.k, displayDecimals)})
                    </span>
                  ))}
              </div>
              <HelpTrigger topicId="lgr-7-reglas" align="right" />
            </div>

            {/* Control de capas reversibles dentro de la Etapa 4 (RF-16) */}
            {!showAllSteps && (
              <div
                role="group"
                aria-label="Selector de capas visibles del Lugar de las Raíces"
                className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/65 px-3 py-2 text-xs print:hidden"
              >
                <span className="mr-1 font-semibold text-[var(--on-surface-muted)]">
                  Capas LGR:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLgrRule('all')}
                  aria-pressed={selectedLgrRule === 'all'}
                  className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                    selectedLgrRule === 'all'
                      ? 'bg-[var(--color-brand-primary)] text-white'
                      : 'border border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                  }`}
                >
                  7 reglas
                </button>
                {ALL_LGR_RULES.map((ruleNum) => (
                  <button
                    key={`int-rule-btn-${ruleNum}`}
                    type="button"
                    onClick={() => setSelectedLgrRule(ruleNum)}
                    aria-pressed={selectedLgrRule === ruleNum}
                    className={`rounded-md px-2 py-0.5 font-mono font-semibold transition-colors ${
                      selectedLgrRule === ruleNum
                        ? 'bg-[var(--color-brand-primary)] text-white'
                        : 'border border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                    }`}
                  >
                    R{ruleNum}
                  </button>
                ))}
              </div>
            )}

            <div className="@container">
              <div className="grid grid-cols-1 items-start gap-5 @[40rem]:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] print:block print:space-y-4">
                {lgrStepsColumn}

                <div className="min-w-0 @[40rem]:sticky @[40rem]:top-28 print:static">
                  <RootLocusInteractiveCanvas
                    result={lgrData.result}
                    visibleRules={visibleLgrRules}
                    testPointEvaluation={activeTestPointEvaluation}
                    closedLoopPoles={closedLoopPolesAtK}
                    gainK={gainK}
                    showLiveKOverlay
                    decimals={displayDecimals}
                    onPlaneClick={handleEvaluateFreePoint}
                  />
                </div>
              </div>
            </div>

            <GainSliderSyncPanel
              result={lgrData.result}
              openLoopGH={lgrData.openLoopGH}
              closedLoopPEvaluated={closedLoopPEvaluated}
              directInputMode={activeSystem.directInputMode}
              gainK={gainK}
              inputSignal={inputSignal}
              closedLoopPoles={closedLoopPolesAtK}
              decimals={displayDecimals}
              testPointK={
                activeTestPointEvaluation?.belongsToLocus
                  ? activeTestPointEvaluation.kByMagnitude
                  : undefined
              }
              precomputedTil={tilData}
              onChangeGainK={setGainK}
            />
          </>
        ) : (
          <div
            role="status"
            className="rounded-xl border border-amber-300 bg-amber-50/75 p-4 text-xs text-amber-950"
          >
            <p className="font-semibold">
              Lugar Geométrico de las Raíces no parametrizado en K para este sistema
            </p>
            <p className="mt-1">
              {lgrData?.message ??
                'Ingresá una función de lazo abierto G(s)H(s) con ganancia simbólica K (ej. TP8-Ej2) para trazar las 7 Reglas del LGR.'}
            </p>
          </div>
        )}
      </div>
    );

    // ETAPA 5: Parámetros Transitorios (Doble Método / Orden > 2) y Diseño Inverso
    const stage5Content = (
      <div data-integrator-stage="transient-inverse" className="space-y-6">
        {transientData?.status === 'ready' ? (
          <>
            {transientData.result.mode === 'exact-2nd-order' ||
            transientData.result.mode === 'dominant-poles-approx' ? (
              <SystemParamsDualMethodCard
                result={transientData.result}
                gainK={gainK}
                hasSymbolicK={hasSymbolicK}
                decimals={displayDecimals}
              />
            ) : (
              <div data-transient-mode={transientData.result.mode} className="space-y-4">
                {transientData.result.order > 2 && transientData.result.higherOrderDetail && (
                  <div
                    role="status"
                    data-transient-alert="non-dominant"
                    className="rounded-xl border border-amber-300 bg-amber-50/85 p-4 text-xs text-amber-950"
                  >
                    <p className="text-sm font-semibold">
                      Fórmulas cerradas de 2.º orden bloqueadas (RF-23) — Medición numérica sobre y(t)
                    </p>
                    <p className="mt-1 leading-relaxed text-amber-900">
                      {transientData.result.higherOrderDetail.reason}
                    </p>
                  </div>
                )}
                <SPlaneChart
                  title={`Mapa de polos y ceros de P(s) (orden ${transientData.result.order})`}
                  poles={transientData.result.closedLoopPoles}
                  zeros={transientData.result.closedLoopZeros}
                  showStabilityRegions
                  decimals={displayDecimals}
                  legendItems={['pole', 'complex-pole', 'zero']}
                />
              </div>
            )}

            <div className="border-t border-[var(--surface-outline-subtle)] pt-5">
              <InverseDesignPanel
                modelKey={structuralKey}
                characteristicPoly={stableCharacteristicPoly}
                openLoopG={openLoopG}
                openLoopH={openLoopH}
                closedLoopP={closedLoopP}
                gainK={gainK}
                decimals={displayDecimals}
                onApplyGainK={setGainK}
                onApplyFeedbackH={handleApplyFeedbackH}
                onJumpToMetrics={showAllSteps ? undefined : handleJumpToTimeStage}
              />
            </div>
          </>
        ) : (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50/80 p-4 text-xs text-red-950"
          >
            {transientData?.message ?? 'No se pudieron calcular los parámetros transitorios.'}
          </div>
        )}
      </div>
    );

    // ETAPA 6: Métricas Temporales, TIL Analítica y Curva Animada y(t)
    const stage6Content = (
      <div data-integrator-stage="time-response" className="space-y-5">
        {transientData?.status === 'ready' ? (
          <TransientMetricsPanel
            result={transientData.result}
            customBandInput={customBandInput}
            customBandError={customBandError}
            onCustomBandInputChange={(val) => {
              setCustomBandInput(val);
              setCustomBandError(null);
            }}
            onApplyCustomBand={handleApplyCustomBand}
            onClearCustomBand={handleClearCustomBand}
            decimals={displayDecimals}
          />
        ) : (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50/80 p-4 text-xs text-red-950"
          >
            {transientData?.message ?? 'No se pudo generar la curva temporal y(t).'}
          </div>
        )}

        {/* Expresión analítica TIL y Teorema del Valor Final (RF-11) */}
        {tilData && (
          <section
            role="region"
            aria-label="Expresión analítica y(t) y Teorema del Valor Final"
            className="integrator-print-card space-y-3 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-[var(--on-surface)]">
                  Expresión analítica por Transformada Inversa de Laplace (RF-11)
                </h4>
                <p className="text-xs text-[var(--on-surface-muted)]">
                  Antitransformada exacta para K = {formatNumberPlainEs(gainK, displayDecimals)} con
                  entrada {inputSignal === 'step' ? 'escalón unitario 1(t)' : 'impulso δ(t)'}.
                </p>
              </div>
              <HelpTrigger topicId="residuos-til" align="right" />
            </div>

            <div className="overflow-x-auto rounded-lg border border-teal-200/80 bg-[var(--surface-card)] px-3.5 py-2.5">
              <KatexFormula displayMode expression={tilData.yOfTLatex} />
            </div>

            {tilData.finalValueTheorem.applicable &&
            tilData.finalValueTheorem.value !== undefined ? (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
                <strong>Teorema del Valor Final aplicable:</strong>{' '}
                <span className="font-mono font-semibold">
                  y(∞) = {formatNumberPlainEs(tilData.finalValueTheorem.value, displayDecimals)}
                </span>
                .
              </p>
            ) : (
              <p
                role="alert"
                data-tvf-alert="not-applicable"
                className="rounded-lg border border-red-300 bg-red-50/80 px-3 py-2 text-xs text-red-950"
              >
                <strong>Teorema del Valor Final no aplicable:</strong>{' '}
                {tilData.finalValueTheorem.warning ??
                  'Existen polos en el semiplano derecho o sobre el eje imaginario.'}
              </p>
            )}
          </section>
        )}

        {/* Cierre con acciones rápidas de exportación PDF / .ctrlproj */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200/80 bg-blue-50/40 px-4 py-3 print:hidden">
          <p className="text-xs text-[var(--on-surface)]">
            Desarrollo integrador completo listo para conservar o entregar en formato digital o
            impreso (RF-25, RF-02).
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCtrlProj}
              className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              Exportar .ctrlproj
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="rounded-lg bg-[var(--color-brand-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
            >
              Imprimir PDF
            </button>
          </div>
        </div>
      </div>
    );

    return [
      {
        id: 'integrator-stage-1-blocks',
        title: 'Bloques y Reducción Canónica (RF-06 · RF-07)',
        summary:
          'Representación de G(s) y H(s) en lazo cerrado y aplicación paso a paso de la forma canónica P(s) = G(s)/(1 + G(s)H(s)).',
        content: stage1Content,
      },
      {
        id: 'integrator-stage-2-radiography',
        title: 'Radiografía del Sistema (RF-04)',
        summary:
          'Las cuatro expresiones nodales sincronizadas (G(s)H(s), P(s), q(s) y 1 + G(s)H(s) = 0) con código semántico de cátedra.',
        content: stage2Content,
      },
      {
        id: 'integrator-stage-3-routh',
        title: 'Estabilidad por Routh-Hurwitz y Desplazamiento de Eje (RF-12..RF-15)',
        summary:
          'Condiciones necesarias, tabla de Routh paramétrica/numérica, rangos analítico vs. físico de K y estabilidad relativa s = r − σ.',
        content: stage3Content,
      },
      {
        id: 'integrator-stage-4-lgr',
        title: 'Lugar Geométrico de las Raíces — 7 Reglas de Cátedra (RF-16..RF-20)',
        summary:
          'Trazado interactivo y reversible de ramas, eje real, asíntotas, ruptura, cruce jω, punto de prueba s₁, distancias y deslizador de K.',
        content: stage4Content,
      },
      {
        id: 'integrator-stage-5-transient-inverse',
        title: 'Parámetros Dinámicos (Doble Método) y Diseño Inverso (RF-21 · RF-23 · RF-24)',
        summary:
          'Cálculo paralelo de ωₙ, ζ, φ, ω_d (o política de orden > 2) y despeje de K o H por sobrepico, rango de K, objetivo o error nulo.',
        content: stage5Content,
      },
      {
        id: 'integrator-stage-6-time-response',
        title: 'Métricas Temporales, TIL y Curva Animada y(t) (RF-11 · RF-22 · RF-25)',
        summary:
          'Tiempos tᵣ, t_c, tₚ, S_p%, bandas 3T/4T/4,6T y t_sx% referidas a y(∞) = P(0), expresión analítica y(t) y curva temporal animada.',
        content: stage6Content,
      },
    ];
  }, [
    blocksData,
    stage1Content,
    openLoopG,
    openLoopH,
    openLoopGH,
    closedLoopP,
    closedLoopPEvaluated,
    characteristicPoly,
    stableCharacteristicPoly,
    routhData,
    routhStaticSection,
    numericPolyAtK,
    lgrData,
    lgrStepsColumn,
    visibleLgrRules,
    selectedLgrRule,
    activeTestPointEvaluation,
    closedLoopPolesAtK,
    transientData,
    tilData,
    gainK,
    inputSignal,
    displayDecimals,
    showAllSteps,
    structuralKey,
    customBandInput,
    customBandError,
    activeSystem.directInputMode,
    setGainK,
    handleEvaluateFreePoint,
    handleApplyFeedbackH,
    handleJumpToTimeStage,
    handleApplyCustomBand,
    handleClearCustomBand,
    handleExportCtrlProj,
    handlePrintPdf,
  ]);

  if (!openLoopG || !openLoopH || !blocksData) {
    return (
      <section
        role="region"
        aria-label="Resumen ejecutivo del Modo Integrador"
        className="rounded-xl border border-amber-300 bg-amber-50/75 p-5 text-sm text-amber-950"
      >
        El Modo Integrador requiere G(s) y H(s) separados para encadenar los 6 análisis del flujo
        TP8. Seleccioná <strong>TP8-Ej2</strong> en el menú <em>Ejemplos</em> o ingresá un par
        G(s) y H(s) en el panel superior.
      </section>
    );
  }

  return (
    <div className="integrator-print-flow space-y-5">
      <IntegratorSummaryPrintHeader
        summary={summaryData}
        decimals={displayDecimals}
        showAllSteps={showAllSteps}
        onExportCtrlProj={handleExportCtrlProj}
        onPrintPdf={handlePrintPdf}
        onToggleShowAllSteps={toggleShowAllSteps}
        exportFeedback={exportFeedback}
        onDismissFeedback={() => setExportFeedback(null)}
      />

      <StepViewContainer
        key={`integrador-steps-${stepControlVersion}`}
        steps={stepItems}
        showAllSteps={showAllSteps}
        onToggleShowAllSteps={toggleShowAllSteps}
        initialStepIndex={requestedStepIndex}
        sectionLabel="Desarrollo encadenado del Modo Integrador"
      />
    </div>
  );
}

export default ModoIntegradorModule;
