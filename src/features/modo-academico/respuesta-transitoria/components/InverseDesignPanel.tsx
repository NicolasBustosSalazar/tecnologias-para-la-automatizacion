import { useMemo, useState, type FormEvent } from 'react';
import { SPlaneChart } from '../../../../components/charts/SPlaneChart';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { parseOpenLoopRational } from '../../../../core/math/parser/toRational';
import { normalizeParametricPolynomial } from '../../../../core/math/polynomial/parametric';
import { formatNumberPlainEs } from '../../../../core/math/routh/tableBuilder';
import { solveInverseDesign } from '../../../../core/math/transient';
import {
  DEFAULT_TOLERANCE,
  type Complex,
  type InverseDesignRequest,
  type InverseDesignResult,
  type ParametricPolynomial,
  type ParametricRationalFunction,
  type PoleOrZero,
  type RationalFunction,
} from '../../../../core/math/types';

export interface InverseDesignPanelProps {
  modelKey: string;
  characteristicPoly?: ParametricPolynomial;
  openLoopG?: RationalFunction;
  openLoopH?: RationalFunction;
  closedLoopP?: ParametricRationalFunction;
  gainK: number;
  decimals: 2 | 3;
  onApplyGainK: (nextK: number) => void;
  onApplyFeedbackH?: (nextH: number) => void;
  onJumpToMetrics?: () => void;
}

type InverseMode = InverseDesignRequest['kind'];
type UnknownName = 'K' | 'K1' | 'K2' | 'a';
type GainApplyChoice = 'mid' | 'min' | 'max';

const MODE_TABS: ReadonlyArray<{ id: InverseMode; label: string; hint: string }> = [
  {
    id: 'by-overshoot-range',
    label: 'Por sobrepico S_p',
    hint: 'Despeja ζ y el rango de K desde mín% ≤ S_p ≤ máx%',
  },
  {
    id: 'by-gain-range',
    label: 'Por rango de K',
    hint: 'Calcula y sombrea el tramo de polos s₁,₂ en el plano s',
  },
  {
    id: 'by-target-zeta-wn',
    label: 'Por ζ y ωₙ objetivo',
    hint: 'Despeja K, K₁, K₂ o a igualando q(s) objetivo',
  },
  {
    id: 'by-zero-steady-error',
    label: 'Error estacionario nulo',
    hint: 'Impone P(0) = 1 en sistemas estables para despejar K o H',
  },
];

const UNKNOWN_OPTIONS: readonly UnknownName[] = ['K', 'K1', 'K2', 'a'];

function parseDecimalInput(raw: string, fieldLabel: string): number {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
    throw new Error(`El campo "${fieldLabel}" debe contener un número real finito válido.`);
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) {
    throw new Error(`El campo "${fieldLabel}" debe contener un número real finito válido.`);
  }
  return value;
}

function extractSecondOrderDefaults(poly?: ParametricPolynomial): {
  b0: string;
  c0: string;
  bK: string;
  cK: string;
} {
  if (!poly) {
    return { b0: '8', c0: '2', bK: '0', cK: '1' };
  }
  const norm = normalizeParametricPolynomial(poly);
  if (norm.length !== 3) {
    return { b0: '8', c0: '2', bK: '0', cK: '1' };
  }
  const lead = norm[0]!.constant;
  if (Math.abs(norm[0]!.kCoeff) > DEFAULT_TOLERANCE || Math.abs(lead) <= DEFAULT_TOLERANCE) {
    return { b0: '8', c0: '2', bK: '0', cK: '1' };
  }
  return {
    b0: formatNumberPlainEs(norm[1]!.constant / lead, 3),
    c0: formatNumberPlainEs(norm[2]!.constant / lead, 3),
    bK: formatNumberPlainEs(norm[1]!.kCoeff / lead, 3),
    cK: formatNumberPlainEs(norm[2]!.kCoeff / lead, 3),
  };
}

/**
 * Agrupa las muestras de polos de `poleSegment` en ramas continuas ordenadas por proximidad
 * (evitando segmentos diagonales espurios entre ramas conjugadas s₁ y s₂).
 */
function buildContinuousPoleBranches(
  poleSegment: ReadonlyArray<{ k: number; poles: Complex[] }>
): Complex[][] {
  const nonEmpty = poleSegment.filter((entry) => entry.poles.length > 0);
  if (nonEmpty.length === 0) {
    return [];
  }

  const branchCount = nonEmpty[0]!.poles.length;
  const firstSorted = [...nonEmpty[0]!.poles].sort((a, b) => b.im - a.im || a.re - b.re);
  const branches: Complex[][] = firstSorted.map((p) => [p]);

  for (let i = 1; i < nonEmpty.length; i += 1) {
    const candidates = [...nonEmpty[i]!.poles];
    if (candidates.length !== branchCount) {
      continue;
    }
    const used = new Array<boolean>(candidates.length).fill(false);
    for (let b = 0; b < branchCount; b += 1) {
      const prev = branches[b]![branches[b]!.length - 1]!;
      let bestIdx = -1;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let c = 0; c < candidates.length; c += 1) {
        if (used[c]) {
          continue;
        }
        const cand = candidates[c]!;
        const dist = Math.hypot(cand.re - prev.re, cand.im - prev.im);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = c;
        }
      }
      if (bestIdx !== -1) {
        used[bestIdx] = true;
        branches[b]!.push(candidates[bestIdx]!);
      }
    }
  }

  return branches;
}

/**
 * Panel interactivo de Diseño Inverso en las 4 modalidades exigidas por RF-24 y CU-11:
 * 1) Por rango de sobrepico S_p (CT-10)
 * 2) Por rango de ganancia K con sombreado del tramo de polos en SPlaneChart
 * 3) Por ζ y ωₙ objetivo despejando K, K₁, K₂ o a
 * 4) Por error estacionario nulo P(0) = 1 en sistemas estables (CT-11, CT-12)
 */
export function InverseDesignPanel({
  modelKey,
  characteristicPoly,
  openLoopG,
  openLoopH,
  closedLoopP,
  gainK,
  decimals,
  onApplyGainK,
  onApplyFeedbackH,
  onJumpToMetrics,
}: InverseDesignPanelProps) {
  const initialCoeffs = extractSecondOrderDefaults(characteristicPoly);

  const [syncedModelKey, setSyncedModelKey] = useState(modelKey);
  const [activeTab, setActiveTab] = useState<InverseMode>('by-overshoot-range');

  // Entradas modalidad 1: sobrepico
  const [minSpInput, setMinSpInput] = useState('7');
  const [maxSpInput, setMaxSpInput] = useState('9');

  // Entradas modalidad 2: rango de K
  const [kMinInput, setKMinInput] = useState('20');
  const [kMaxInput, setKMaxInput] = useState('40');

  // Entradas modalidad 3: ζ y ωₙ objetivo
  const [targetZetaInput, setTargetZetaInput] = useState('0,7');
  const [targetWnInput, setTargetWnInput] = useState('6');
  const [selectedUnknowns, setSelectedUnknowns] = useState<UnknownName[]>(['K']);
  const [b0Input, setB0Input] = useState(initialCoeffs.b0);
  const [c0Input, setC0Input] = useState(initialCoeffs.c0);
  const [bCoeff1Input, setBCoeff1Input] = useState(initialCoeffs.bK);
  const [cCoeff1Input, setCCoeff1Input] = useState(initialCoeffs.cK);
  const [bCoeff2Input, setBCoeff2Input] = useState('1');
  const [cCoeff2Input, setCCoeff2Input] = useState('0');
  const [bProdInput, setBProdInput] = useState('0');

  // Entradas modalidad 4: error estacionario nulo
  const [solveForZeroErr, setSolveForZeroErr] = useState<'K' | 'H'>('K');
  const [customStaticGInput, setCustomStaticGInput] = useState('');

  // Resultado, error y feedback de aplicación
  const [result, setResult] = useState<InverseDesignResult | null>(null);
  const [usedCustomPlant, setUsedCustomPlant] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [gainChoice, setGainChoice] = useState<GainApplyChoice>('mid');
  const [applyStatus, setApplyStatus] = useState<string | null>(null);

  // Sincronización limpia al cambiar de ejercicio sin usar useEffect
  if (syncedModelKey !== modelKey) {
    setSyncedModelKey(modelKey);
    const nextCoeffs = extractSecondOrderDefaults(characteristicPoly);
    setB0Input(nextCoeffs.b0);
    setC0Input(nextCoeffs.c0);
    setBCoeff1Input(nextCoeffs.bK);
    setCCoeff1Input(nextCoeffs.cK);
    setResult(null);
    setUsedCustomPlant(false);
    setErrorMessage(null);
    setApplyStatus(null);
  }

  const handleToggleUnknown = (name: UnknownName) => {
    setErrorMessage(null);
    setApplyStatus(null);
    setSelectedUnknowns((prev) => {
      if (prev.includes(name)) {
        if (prev.length === 1) {
          return prev;
        }
        return prev.filter((item) => item !== name);
      }
      if (prev.length >= 2) {
        return [prev[1]!, name];
      }
      return [...prev, name];
    });
  };

  const handleSelectTab = (tab: InverseMode) => {
    setActiveTab(tab);
    setResult(null);
    setErrorMessage(null);
    setApplyStatus(null);
  };

  const handleCalculate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setApplyStatus(null);
    setUsedCustomPlant(false);

    try {
      if (activeTab === 'by-overshoot-range') {
        if (!characteristicPoly) {
          throw new Error(
            'El sistema activo no posee un polinomio característico paramétrico q(s; K) para despejar K.'
          );
        }
        const minSpPercent = parseDecimalInput(minSpInput, 'Sobrepico mínimo S_p,mín');
        const maxSpPercent = parseDecimalInput(maxSpInput, 'Sobrepico máximo S_p,máx');
        const res = solveInverseDesign(
          {
            kind: 'by-overshoot-range',
            minSpPercent,
            maxSpPercent,
            characteristicPoly,
          },
          { decimals, semanticColors: true, segmentSamples: 25 }
        );
        setResult(res);
        setGainChoice('mid');
        return;
      }

      if (activeTab === 'by-gain-range') {
        if (!characteristicPoly) {
          throw new Error(
            'El sistema activo no posee un polinomio característico q(s; K) para evaluar un tramo de K.'
          );
        }
        const kMin = parseDecimalInput(kMinInput, 'Ganancia mínima K');
        const kMax = parseDecimalInput(kMaxInput, 'Ganancia máxima K');
        const res = solveInverseDesign(
          {
            kind: 'by-gain-range',
            kMin,
            kMax,
            characteristicPoly,
          },
          { decimals, semanticColors: true, segmentSamples: 25 }
        );
        setResult(res);
        setGainChoice('mid');
        return;
      }

      if (activeTab === 'by-target-zeta-wn') {
        const targetZeta = parseDecimalInput(targetZetaInput, 'Amortiguamiento objetivo ζ');
        const targetWn = parseDecimalInput(targetWnInput, 'Frecuencia natural objetivo ωₙ');
        const baseCoeffs: Record<string, number> = {
          b0: parseDecimalInput(b0Input, 'Coeficiente base b₀'),
          c0: parseDecimalInput(c0Input, 'Coeficiente base c₀'),
        };
        const u1 = selectedUnknowns[0]!;
        baseCoeffs[`b_${u1}`] = parseDecimalInput(bCoeff1Input, `Coeficiente b_${u1}`);
        baseCoeffs[`c_${u1}`] = parseDecimalInput(cCoeff1Input, `Coeficiente c_${u1}`);

        if (selectedUnknowns.length === 2) {
          const u2 = selectedUnknowns[1]!;
          baseCoeffs[`b_${u2}`] = parseDecimalInput(bCoeff2Input, `Coeficiente b_${u2}`);
          baseCoeffs[`c_${u2}`] = parseDecimalInput(cCoeff2Input, `Coeficiente c_${u2}`);
          const bProd = parseDecimalInput(bProdInput, 'Acoplamiento b_prod');
          if (Math.abs(bProd) > DEFAULT_TOLERANCE) {
            baseCoeffs['b_prod'] = bProd;
          }
        }

        const res = solveInverseDesign(
          {
            kind: 'by-target-zeta-wn',
            targetZeta,
            targetWn,
            unknowns: selectedUnknowns,
            baseCoeffs,
          },
          { decimals, semanticColors: true }
        );
        setResult(res);
        return;
      }

      // Modalidad 4: by-zero-steady-error
      if (solveForZeroErr === 'H') {
        const trimmedG = customStaticGInput.trim();
        let targetG: RationalFunction | undefined = openLoopG;
        let isCustom = false;
        if (trimmedG.length > 0) {
          targetG = parseOpenLoopRational(trimmedG, { minOrder: 0 });
          isCustom = true;
        }
        if (!targetG) {
          throw new Error(
            'El sistema activo no separa G(s) (modo solo P(s)). Ingresá una expresión de G(s) en el campo opcional (ej. 750 para CT-12) o cargá un sistema G(s)/H(s).'
          );
        }
        const res = solveInverseDesign(
          {
            kind: 'by-zero-steady-error',
            solveFor: 'H',
            G: targetG,
          },
          { decimals, semanticColors: true, gainK }
        );
        setUsedCustomPlant(isCustom);
        setResult(res);
        return;
      }

      const res = solveInverseDesign(
        {
          kind: 'by-zero-steady-error',
          solveFor: 'K',
          ...(closedLoopP ? { P: closedLoopP } : { G: openLoopG, H: openLoopH }),
        },
        { decimals, semanticColors: true, gainK }
      );
      setResult(res);
    } catch (err) {
      setResult(null);
      setErrorMessage(
        err instanceof Error ? err.message : 'No se pudo resolver el problema de diseño inverso.'
      );
    }
  };

  const segmentVisualization = useMemo<{
    branches: Complex[][];
    endpointPoles: PoleOrZero[];
    endPoles: Complex[];
  } | null>(() => {
    if (!result?.poleSegment || result.poleSegment.length === 0) {
      return null;
    }
    const branches = buildContinuousPoleBranches(result.poleSegment);
    const first = result.poleSegment[0]!;
    const last = result.poleSegment[result.poleSegment.length - 1]!;
    const endpointPoles: PoleOrZero[] = first.poles.map((p) => ({
      value: p,
      multiplicity: 1,
      kind: 'pole',
    }));
    return {
      branches,
      endpointPoles,
      endPoles: last.poles,
    };
  }, [result]);

  const candidateGainToApply = useMemo<number | undefined>(() => {
    if (!result) {
      return undefined;
    }
    if (result.kRange) {
      if (gainChoice === 'min') {
        return result.kRange.min;
      }
      if (gainChoice === 'max') {
        return result.kRange.max;
      }
      return (result.kRange.min + result.kRange.max) / 2;
    }
    if (result.solvedParams && Number.isFinite(result.solvedParams['K'])) {
      if (result.kind === 'by-zero-steady-error' && !result.isStable) {
        return undefined;
      }
      return result.solvedParams['K'];
    }
    return undefined;
  }, [result, gainChoice]);

  const candidateHToApply = useMemo<number | undefined>(() => {
    if (
      !result ||
      result.kind !== 'by-zero-steady-error' ||
      !result.isStable ||
      usedCustomPlant ||
      !onApplyFeedbackH
    ) {
      return undefined;
    }
    return result.solvedParams?.['H'];
  }, [result, usedCustomPlant, onApplyFeedbackH]);

  const handleApplyToSystem = () => {
    if (candidateGainToApply !== undefined) {
      const rounded = Number(candidateGainToApply.toFixed(6));
      onApplyGainK(rounded);
      setApplyStatus(
        `Ganancia K = ${formatNumberPlainEs(rounded, decimals)} aplicada al sistema activo. Parámetros, métricas y curva y(t) actualizados.`
      );
      return;
    }
    if (candidateHToApply !== undefined && onApplyFeedbackH) {
      const rounded = Number(candidateHToApply.toFixed(6));
      onApplyFeedbackH(rounded);
      setApplyStatus(
        `Realimentación H = ${formatNumberPlainEs(rounded, decimals)} aplicada al sistema activo.`
      );
    }
  };

  const canApply = candidateGainToApply !== undefined || candidateHToApply !== undefined;

  return (
    <section
      role="region"
      aria-label="Diseño Inverso"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-[var(--on-surface)]">
            Modalidades de Diseño Inverso (RF-24, CU-11)
          </h4>
          <p className="mt-0.5 text-xs text-[var(--on-surface-muted)]">
            Seleccioná el tipo de requerimiento inverso, resolvé paso a paso y aplicá el valor
            diseñado directamente al sistema activo.
          </p>
        </div>
        <HelpTrigger topicId="diseno-inverso" align="right" />
      </div>

      {/* Selector de 4 modalidades (tabs accesibles) */}
      <div
        role="tablist"
        aria-label="Modalidades de Diseño Inverso"
        className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4"
      >
        {MODE_TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectTab(tab.id)}
              className={`rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] ${
                isSelected
                  ? 'border-[var(--color-brand-primary)] bg-blue-50/75 text-[var(--color-brand-primary)]'
                  : 'border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              <p className="text-xs font-semibold">{tab.label}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--on-surface-muted)]">
                {tab.hint}
              </p>
            </button>
          );
        })}
      </div>

      {/* Formulario según modalidad activa */}
      <form
        onSubmit={handleCalculate}
        noValidate
        className="space-y-3 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-4"
      >
        {activeTab === 'by-overshoot-range' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="inverse-sp-min"
                className="block text-xs font-semibold text-[var(--on-surface)]"
              >
                Sobrepico mínimo S_p,mín (%)
              </label>
              <input
                id="inverse-sp-min"
                type="text"
                inputMode="decimal"
                value={minSpInput}
                onChange={(e) => setMinSpInput(e.target.value)}
                placeholder="ej. 7"
                className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="inverse-sp-max"
                className="block text-xs font-semibold text-[var(--on-surface)]"
              >
                Sobrepico máximo S_p,máx (%)
              </label>
              <input
                id="inverse-sp-max"
                type="text"
                inputMode="decimal"
                value={maxSpInput}
                onChange={(e) => setMaxSpInput(e.target.value)}
                placeholder="ej. 9"
                className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {activeTab === 'by-gain-range' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="inverse-k-min"
                className="block text-xs font-semibold text-[var(--on-surface)]"
              >
                Ganancia mínima K_mín
              </label>
              <input
                id="inverse-k-min"
                type="text"
                inputMode="decimal"
                value={kMinInput}
                onChange={(e) => setKMinInput(e.target.value)}
                placeholder="ej. 20"
                className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="inverse-k-max"
                className="block text-xs font-semibold text-[var(--on-surface)]"
              >
                Ganancia máxima K_máx
              </label>
              <input
                id="inverse-k-max"
                type="text"
                inputMode="decimal"
                value={kMaxInput}
                onChange={(e) => setKMaxInput(e.target.value)}
                placeholder="ej. 40"
                className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {activeTab === 'by-target-zeta-wn' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="inverse-target-zeta"
                  className="block text-xs font-semibold text-[var(--on-surface)]"
                >
                  Amortiguamiento objetivo ζ
                </label>
                <input
                  id="inverse-target-zeta"
                  type="text"
                  inputMode="decimal"
                  value={targetZetaInput}
                  onChange={(e) => setTargetZetaInput(e.target.value)}
                  placeholder="ej. 0,7"
                  className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="inverse-target-wn"
                  className="block text-xs font-semibold text-[var(--on-surface)]"
                >
                  Frecuencia natural objetivo ωₙ (rad/s)
                </label>
                <input
                  id="inverse-target-wn"
                  type="text"
                  inputMode="decimal"
                  value={targetWnInput}
                  onChange={(e) => setTargetWnInput(e.target.value)}
                  placeholder="ej. 6"
                  className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--on-surface)]">
                Incógnitas a despejar (1 o 2):
              </span>
              {UNKNOWN_OPTIONS.map((name) => {
                const selected = selectedUnknowns.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleToggleUnknown(name)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-[var(--color-brand-primary)] bg-blue-50 text-[var(--color-brand-primary)]'
                        : 'border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface-muted)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-[var(--on-surface-muted)]">
              Forma mónica del polinomio característico: s² + (b₀ + b_{selectedUnknowns[0]}·
              {selectedUnknowns[0]}
              {selectedUnknowns[1]
                ? ` + b_${selectedUnknowns[1]}·${selectedUnknowns[1]} + b_prod·${selectedUnknowns[0]}·${selectedUnknowns[1]}`
                : ''}
              )s + (c₀ + c_{selectedUnknowns[0]}·{selectedUnknowns[0]}
              {selectedUnknowns[1] ? ` + c_${selectedUnknowns[1]}·${selectedUnknowns[1]}` : ''}) = 0.
            </p>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div>
                <label
                  htmlFor="inverse-b0"
                  className="block text-[11px] font-semibold text-[var(--on-surface-muted)]"
                >
                  Base b₀
                </label>
                <input
                  id="inverse-b0"
                  type="text"
                  inputMode="decimal"
                  value={b0Input}
                  onChange={(e) => setB0Input(e.target.value)}
                  className="mt-0.5 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)]"
                />
              </div>
              <div>
                <label
                  htmlFor="inverse-c0"
                  className="block text-[11px] font-semibold text-[var(--on-surface-muted)]"
                >
                  Base c₀
                </label>
                <input
                  id="inverse-c0"
                  type="text"
                  inputMode="decimal"
                  value={c0Input}
                  onChange={(e) => setC0Input(e.target.value)}
                  className="mt-0.5 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)]"
                />
              </div>
              <div>
                <label
                  htmlFor="inverse-bu1"
                  className="block text-[11px] font-semibold text-[var(--on-surface-muted)]"
                >
                  Coef. b_{selectedUnknowns[0]}
                </label>
                <input
                  id="inverse-bu1"
                  type="text"
                  inputMode="decimal"
                  value={bCoeff1Input}
                  onChange={(e) => setBCoeff1Input(e.target.value)}
                  className="mt-0.5 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)]"
                />
              </div>
              <div>
                <label
                  htmlFor="inverse-cu1"
                  className="block text-[11px] font-semibold text-[var(--on-surface-muted)]"
                >
                  Coef. c_{selectedUnknowns[0]}
                </label>
                <input
                  id="inverse-cu1"
                  type="text"
                  inputMode="decimal"
                  value={cCoeff1Input}
                  onChange={(e) => setCCoeff1Input(e.target.value)}
                  className="mt-0.5 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)]"
                />
              </div>
              {selectedUnknowns.length === 2 && (
                <>
                  <div>
                    <label
                      htmlFor="inverse-bu2"
                      className="block text-[11px] font-semibold text-[var(--on-surface-muted)]"
                    >
                      Coef. b_{selectedUnknowns[1]}
                    </label>
                    <input
                      id="inverse-bu2"
                      type="text"
                      inputMode="decimal"
                      value={bCoeff2Input}
                      onChange={(e) => setBCoeff2Input(e.target.value)}
                      className="mt-0.5 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inverse-cu2"
                      className="block text-[11px] font-semibold text-[var(--on-surface-muted)]"
                    >
                      Coef. c_{selectedUnknowns[1]}
                    </label>
                    <input
                      id="inverse-cu2"
                      type="text"
                      inputMode="decimal"
                      value={cCoeff2Input}
                      onChange={(e) => setCCoeff2Input(e.target.value)}
                      className="mt-0.5 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inverse-bprod"
                      className="block text-[11px] font-semibold text-[var(--on-surface-muted)]"
                    >
                      Acoplamiento b_prod
                    </label>
                    <input
                      id="inverse-bprod"
                      type="text"
                      inputMode="decimal"
                      value={bProdInput}
                      onChange={(e) => setBProdInput(e.target.value)}
                      className="mt-0.5 w-full rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)]"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'by-zero-steady-error' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[var(--on-surface)]">
                Parámetro a despejar imponiendo P(0) = 1:
              </span>
              <button
                type="button"
                aria-pressed={solveForZeroErr === 'K'}
                onClick={() => {
                  setSolveForZeroErr('K');
                  setResult(null);
                  setErrorMessage(null);
                }}
                className={`rounded-md border px-3 py-1 font-semibold transition-colors ${
                  solveForZeroErr === 'K'
                    ? 'border-[var(--color-brand-primary)] bg-blue-50 text-[var(--color-brand-primary)]'
                    : 'border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface-muted)]'
                }`}
              >
                Despejar ganancia K
              </button>
              <button
                type="button"
                aria-pressed={solveForZeroErr === 'H'}
                onClick={() => {
                  setSolveForZeroErr('H');
                  setResult(null);
                  setErrorMessage(null);
                }}
                className={`rounded-md border px-3 py-1 font-semibold transition-colors ${
                  solveForZeroErr === 'H'
                    ? 'border-[var(--color-brand-primary)] bg-blue-50 text-[var(--color-brand-primary)]'
                    : 'border-[var(--surface-outline)] bg-[var(--surface-card)] text-[var(--on-surface-muted)]'
                }`}
              >
                Despejar realimentación H
              </button>
            </div>

            {solveForZeroErr === 'H' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="inverse-custom-g"
                  className="block text-xs font-semibold text-[var(--on-surface)]"
                >
                  Planta directa G(s) opcional (dejar vacío para usar el sistema activo)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="inverse-custom-g"
                    type="text"
                    value={customStaticGInput}
                    onChange={(e) => setCustomStaticGInput(e.target.value)}
                    placeholder="ej. 750 (caso estático CT-12) o vacío para G(s) activa"
                    className="min-w-0 flex-1 rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-1.5 font-mono text-xs text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomStaticGInput('750')}
                    className="rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]"
                  >
                    Cargar CT-12 (G = 750)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="submit"
            className="rounded-lg bg-[var(--color-brand-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
          >
            Calcular diseño inverso
          </button>
          <span className="font-mono text-[11px] text-[var(--on-surface-muted)]">
            Sistema activo: K = {formatNumberPlainEs(gainK, decimals)}
          </span>
        </div>
      </form>

      {/* Error controlado (SEC-04, TC-MA11-03) */}
      {errorMessage && (
        <div
          role="alert"
          data-inverse-error="true"
          className="rounded-xl border border-red-300 bg-red-50/90 p-3.5 text-xs text-red-950"
        >
          <p className="font-semibold">Entrada inválida en Diseño Inverso</p>
          <p className="mt-0.5 leading-relaxed text-red-900">{errorMessage}</p>
        </div>
      )}

      {/* Resultados, tramo de polos en SPlaneChart y botón Aplicar al sistema activo */}
      {result && (
        <div className="space-y-4 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`rounded-md px-2.5 py-1 font-semibold ${
                  result.isStable
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-red-100 text-red-900'
                }`}
              >
                {result.isStable ? 'Lazo cerrado estable' : 'No estable / advertencia'}
              </span>

              {result.zetaRange && (
                <span className="rounded-md border border-cyan-200 bg-cyan-50 px-2.5 py-1 font-mono font-semibold text-[var(--ctrl-geometric)]">
                  {formatNumberPlainEs(result.zetaRange.min, decimals)} ≤ ζ ≤{' '}
                  {formatNumberPlainEs(result.zetaRange.max, decimals)}
                </span>
              )}

              {result.kRange && (
                <span className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono font-semibold text-[var(--ctrl-gain)]">
                  {formatNumberPlainEs(result.kRange.min, decimals)} ≤ K ≤{' '}
                  {formatNumberPlainEs(result.kRange.max, decimals)}
                </span>
              )}

              {result.solvedParams &&
                Object.entries(result.solvedParams).map(([key, val]) => (
                  <span
                    key={key}
                    className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono font-semibold text-[var(--ctrl-gain)]"
                  >
                    {key} = {formatNumberPlainEs(val, decimals)}
                  </span>
                ))}
            </div>

            {canApply && (
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                {result.kRange && (
                  <div className="inline-flex items-center rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-0.5 text-[11px]">
                    {(
                      [
                        { id: 'mid', label: 'K medio' },
                        { id: 'min', label: 'K mín' },
                        { id: 'max', label: 'K máx' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={gainChoice === opt.id}
                        onClick={() => setGainChoice(opt.id)}
                        className={`rounded-md px-2 py-1 font-semibold transition-colors ${
                          gainChoice === opt.id
                            ? 'bg-[var(--surface-card)] text-[var(--color-brand-primary)] shadow-xs'
                            : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleApplyToSystem}
                  className="rounded-lg bg-[var(--ctrl-temporal)] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:opacity-90"
                >
                  Aplicar al sistema activo
                </button>
              </div>
            )}
          </div>

          {applyStatus && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-950"
            >
              <span>{applyStatus}</span>
              {onJumpToMetrics && (
                <button
                  type="button"
                  onClick={onJumpToMetrics}
                  className="rounded border border-emerald-400 bg-[var(--surface-card)] px-2.5 py-1 text-[11px] font-semibold text-emerald-950 hover:bg-emerald-100 print:hidden"
                >
                  Ver métricas y curva y(t)
                </button>
              )}
            </div>
          )}

          {result.warnings.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-amber-300 bg-amber-50/80 px-3 py-2.5 text-xs text-amber-950">
              {result.warnings.map((warning, idx) => (
                <p key={`inv-warn-${idx}`} className="leading-relaxed">
                  {warning}
                </p>
              ))}
            </div>
          )}

          {/* Sombreado del tramo de polos s₁,₂ en el plano s (RF-24) */}
          {segmentVisualization && (
            <SPlaneChart
              title="Tramo sombreado de polos s₁,₂ en el plano s para el rango de K diseñado"
              poles={segmentVisualization.endpointPoles}
              closedLoopPoles={segmentVisualization.endPoles}
              highlightedSegments={segmentVisualization.branches}
              showStabilityRegions
              decimals={decimals}
              legendItems={['pole', 'complex-pole']}
              legendNote={
                result.kRange
                  ? `El trazo ámbar sombrea la ubicación exacta de los polos para ${formatNumberPlainEs(result.kRange.min, decimals)} ≤ K ≤ ${formatNumberPlainEs(result.kRange.max, decimals)} (△ inicio en K_mín, punto ámbar extremo en K_máx).`
                  : 'Tramo de polos calculado en el plano s.'
              }
            />
          )}

          {/* Desarrollo paso a paso en KaTeX */}
          <div className="space-y-3">
            {result.steps.map((step) => (
              <div
                key={step.id}
                className="space-y-2 rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5"
              >
                <p className="text-xs font-semibold text-[var(--on-surface)]">{step.title}</p>
                <p className="text-xs leading-relaxed text-[var(--on-surface-muted)]">
                  {step.summary}
                </p>
                <div className="space-y-1.5">
                  {step.latexBlocks.map((expr, idx) => (
                    <div
                      key={`${step.id}-eq-${idx}`}
                      className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-3 py-2"
                    >
                      <KatexFormula displayMode expression={expr} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
