import { useMemo, useState, type FormEvent } from 'react';
import { KatexFormula } from '../../../components/math/KatexFormula';
import {
  parseCharacteristicPolynomial,
  parseOpenLoopRational,
  parseParametricRational,
} from '../../../core/math/parser/toRational';
import {
  formatCharacteristicEqLatex,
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
  isZeroLinear,
  isZeroParametricPolynomial,
  normalizeOpenLoopRational,
  normalizeParametricPolynomial,
  simplifyParametricRational,
} from '../../../core/math/polynomial/parametric';
import { computeSystemRadiography } from '../../../core/math/radiography';
import {
  DEFAULT_TOLERANCE,
  MathParserError,
  type DirectInputMode,
  type InputSignalType,
  type ParametricPolynomial,
  type ParametricRationalFunction,
  type RationalFunction,
  type RealPolynomial,
} from '../../../core/math/types';
import type { ActiveSystemProject } from '../../../core/persistence/ctrlprojSchema';
import { useControlStore } from '../../../store/useControlStore';

interface ModeOption {
  id: DirectInputMode;
  shortLabel: string;
  hint: string;
  enabledSummary: string;
}

const MODE_OPTIONS: readonly ModeOption[] = [
  {
    id: 'G_and_H',
    shortLabel: '(a) G(s) y H(s)',
    hint: 'Bloques de trayectoria directa y realimentación separados',
    enabledSummary: 'Habilita los 6 módulos académicos y las 4 expresiones de la Radiografía.',
  },
  {
    id: 'GH_open_loop',
    shortLabel: '(b) Lazo abierto G(s)H(s)',
    hint: 'Producto de lazo abierto sin separar G(s) y H(s)',
    enabledSummary: 'Habilita Estabilidad (Routh) y Lugar de las Raíces; omite P(s).',
  },
  {
    id: 'P_closed_loop',
    shortLabel: '(c) Lazo cerrado P(s)',
    hint: 'Función de transferencia cerrada Y(s)/R(s) directa',
    enabledSummary: 'Habilita Residuos/TIL, Routh y Transitoria; deshabilita LGR (requiere G(s)H(s)).',
  },
  {
    id: 'q_characteristic',
    shortLabel: '(d) Polinomio característico q(s)',
    hint: 'Polinomio o ecuación característica q(s) = 0',
    enabledSummary: 'Habilita únicamente Estabilidad (Routh-Hurwitz) y muestra solo q(s) (SUP-03).',
  },
];

function formatPlainNumber(value: number): string {
  const clean = cleanFloat(value);
  if (clean === 0) {
    return '0';
  }
  const intVal = Math.round(clean);
  if (Math.abs(clean - intVal) <= 1e-9) {
    return String(intVal);
  }
  return String(Number(clean.toFixed(6)));
}

function formatPlainPower(power: number): string {
  if (power === 0) {
    return '';
  }
  if (power === 1) {
    return 's';
  }
  return `s^${power}`;
}

function formatRealPolyPlain(poly: RealPolynomial): string {
  const norm = normalizePolynomial(poly);
  if (isZeroPolynomial(norm)) {
    return '0';
  }
  const degree = norm.length - 1;
  const parts: Array<{ sign: '+' | '-'; body: string }> = [];
  for (let i = 0; i < norm.length; i += 1) {
    const coeff = norm[i]!;
    if (coeff === 0) {
      continue;
    }
    const power = degree - i;
    const absCoeff = Math.abs(coeff);
    const varPart = formatPlainPower(power);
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

function formatParametricPolyPlain(poly: ParametricPolynomial): string {
  const norm = normalizeParametricPolynomial(poly);
  if (isZeroParametricPolynomial(norm)) {
    return '0';
  }
  const degree = norm.length - 1;
  const parts: Array<{ sign: '+' | '-'; body: string }> = [];

  for (let i = 0; i < norm.length; i += 1) {
    const coeff = norm[i]!;
    if (isZeroLinear(coeff)) {
      continue;
    }
    const power = degree - i;
    const varPart = formatPlainPower(power);
    const hasConst = coeff.constant !== 0;
    const hasK = coeff.kCoeff !== 0;

    if (hasConst && !hasK) {
      const absConst = Math.abs(coeff.constant);
      const constPart =
        power > 0 && Math.abs(absConst - 1) <= DEFAULT_TOLERANCE
          ? ''
          : formatPlainNumber(absConst);
      parts.push({ sign: coeff.constant < 0 ? '-' : '+', body: `${constPart}${varPart}` });
      continue;
    }

    if (!hasConst && hasK) {
      const absK = Math.abs(coeff.kCoeff);
      const kCoeffPart = Math.abs(absK - 1) <= DEFAULT_TOLERANCE ? '' : formatPlainNumber(absK);
      parts.push({ sign: coeff.kCoeff < 0 ? '-' : '+', body: `${kCoeffPart}K${varPart}` });
      continue;
    }

    if (power === 0) {
      parts.push({
        sign: coeff.constant < 0 ? '-' : '+',
        body: formatPlainNumber(Math.abs(coeff.constant)),
      });
      const absK = Math.abs(coeff.kCoeff);
      const kCoeffPart = Math.abs(absK - 1) <= DEFAULT_TOLERANCE ? '' : formatPlainNumber(absK);
      parts.push({ sign: coeff.kCoeff < 0 ? '-' : '+', body: `${kCoeffPart}K` });
      continue;
    }

    const constPart = formatPlainNumber(coeff.constant);
    const absK = Math.abs(coeff.kCoeff);
    const kCoeffPart = Math.abs(absK - 1) <= DEFAULT_TOLERANCE ? '' : formatPlainNumber(absK);
    const kSign = coeff.kCoeff < 0 ? ' - ' : ' + ';
    parts.push({ sign: '+', body: `(${constPart}${kSign}${kCoeffPart}K)${varPart}` });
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

function wrapFractionPart(expr: string, isDenominator: boolean): string {
  if (/^\d+(?:\.\d+)?$/.test(expr) || expr === 's' || expr === 'K') {
    return expr;
  }
  if (!isDenominator && /^\d*(?:\.\d+)?K$/.test(expr)) {
    return expr;
  }
  return `(${expr})`;
}

function formatOpenLoopToPlain(fn: RationalFunction): string {
  const norm = normalizeOpenLoopRational(fn);
  let numStr: string;
  if (!norm.hasSymbolicK) {
    numStr = formatRealPolyPlain(norm.num);
  } else {
    const kSign = norm.kMultiplier < 0 ? '-' : '';
    const kAbs = Math.abs(norm.kMultiplier);
    const kCoeff = Math.abs(kAbs - 1) <= DEFAULT_TOLERANCE ? '' : formatPlainNumber(kAbs);
    const isUnitPoly = norm.num.length === 1 && Math.abs(norm.num[0]! - 1) <= DEFAULT_TOLERANCE;
    if (isUnitPoly) {
      numStr = `${kSign}${kCoeff}K`;
    } else {
      const polyStr = formatRealPolyPlain(norm.num);
      const nonZero = norm.num.filter((c) => Math.abs(c) > DEFAULT_TOLERANCE).length;
      numStr = `${kSign}${kCoeff}K*${nonZero > 1 ? `(${polyStr})` : polyStr}`;
    }
  }

  const denIsOne = norm.den.length === 1 && Math.abs(norm.den[0]! - 1) <= DEFAULT_TOLERANCE;
  if (denIsOne) {
    return numStr;
  }
  const denStr = formatRealPolyPlain(norm.den);
  return `${wrapFractionPart(numStr, false)}/${wrapFractionPart(denStr, true)}`;
}

function formatParametricRationalToPlain(fn: ParametricRationalFunction): string {
  const norm = simplifyParametricRational(fn.num, fn.den);
  const numStr = formatParametricPolyPlain(norm.num);
  const denIsOne =
    norm.den.length === 1 &&
    Math.abs(norm.den[0]!.constant - 1) <= DEFAULT_TOLERANCE &&
    norm.den[0]!.kCoeff === 0;
  if (denIsOne) {
    return numStr;
  }
  const denStr = formatParametricPolyPlain(norm.den);
  return `${wrapFractionPart(numStr, false)}/${wrapFractionPart(denStr, true)}`;
}

function buildModelSyncKey(project: ActiveSystemProject): string {
  return JSON.stringify({
    projectId: project.projectId,
    sourcePresetId: project.sourcePresetId ?? null,
    directInputMode: project.directInputMode ?? null,
    G: project.G ?? null,
    H: project.H ?? null,
    P: project.P ?? null,
    q: project.q ?? null,
  });
}

function parseGainInput(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
    throw new MathParserError(
      'NON_FINITE_NUMBER',
      'El valor de la ganancia K debe ser un número real finito válido.'
    );
  }
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    throw new MathParserError(
      'NON_FINITE_NUMBER',
      'El valor de la ganancia K debe ser un número real finito válido.'
    );
  }
  return parsed;
}

interface DraftEvaluation {
  status: 'empty' | 'valid' | 'error';
  errorMessage?: string;
  previewLatex?: string;
  project?: ActiveSystemProject;
}

/**
 * Panel de ingreso directo de expresiones algebraicas en 4 modos (RF-31, CU-03, SUP-03, RNF-05).
 * Valida en vivo mediante el parser seguro sin eval/Function, muestra vista previa KaTeX y
 * actualiza el estado global y la Radiografía solo cuando el modelo es válido.
 */
export function DirectInputPanel() {
  const activeSystem = useControlStore((state) => state.activeSystem);
  const displayDecimals = useControlStore((state) => state.ui.displayDecimals);
  const setActiveSystem = useControlStore((state) => state.setActiveSystem);
  const setInputSignal = useControlStore((state) => state.setInputSignal);

  const initialMode: DirectInputMode = activeSystem.directInputMode ?? 'G_and_H';
  const currentModelKey = buildModelSyncKey(activeSystem);

  const [collapsed, setCollapsed] = useState(false);
  const [syncedModelKey, setSyncedModelKey] = useState(currentModelKey);
  const [syncedGainK, setSyncedGainK] = useState(activeSystem.gainK);
  const [selectedMode, setSelectedMode] = useState<DirectInputMode>(initialMode);
  const [gExpr, setGExpr] = useState(() =>
    initialMode === 'G_and_H' && activeSystem.G ? formatOpenLoopToPlain(activeSystem.G) : ''
  );
  const [hExpr, setHExpr] = useState(() =>
    initialMode === 'G_and_H' && activeSystem.H ? formatOpenLoopToPlain(activeSystem.H) : '1'
  );
  const [ghExpr, setGhExpr] = useState(() =>
    initialMode === 'GH_open_loop' && activeSystem.G ? formatOpenLoopToPlain(activeSystem.G) : ''
  );
  const [pExpr, setPExpr] = useState(() =>
    initialMode === 'P_closed_loop' && activeSystem.P
      ? formatParametricRationalToPlain(activeSystem.P)
      : ''
  );
  const [qExpr, setQExpr] = useState(() =>
    initialMode === 'q_characteristic' && activeSystem.q
      ? `${formatParametricPolyPlain(activeSystem.q)} = 0`
      : ''
  );
  const [gainKInput, setGainKInput] = useState(() => String(activeSystem.gainK));
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Sincronización limpia ante cambios externos (PresetMenu o importación .ctrlproj) sin useEffect
  if (syncedModelKey !== currentModelKey) {
    setSyncedModelKey(currentModelKey);
    const nextMode: DirectInputMode = activeSystem.directInputMode ?? 'G_and_H';
    setSelectedMode(nextMode);
    if (nextMode === 'G_and_H') {
      setGExpr(activeSystem.G ? formatOpenLoopToPlain(activeSystem.G) : '');
      setHExpr(activeSystem.H ? formatOpenLoopToPlain(activeSystem.H) : '1');
    } else if (nextMode === 'GH_open_loop') {
      setGhExpr(activeSystem.G ? formatOpenLoopToPlain(activeSystem.G) : '');
    } else if (nextMode === 'P_closed_loop') {
      setPExpr(activeSystem.P ? formatParametricRationalToPlain(activeSystem.P) : '');
    } else if (nextMode === 'q_characteristic') {
      setQExpr(activeSystem.q ? `${formatParametricPolyPlain(activeSystem.q)} = 0` : '');
    }
    setSubmitAttempted(false);
    setStatusMessage(null);
  }

  if (syncedGainK !== activeSystem.gainK) {
    setSyncedGainK(activeSystem.gainK);
    setGainKInput(String(activeSystem.gainK));
  }

  const evaluation = useMemo<DraftEvaluation>(() => {
    const formatOpts = { decimals: displayDecimals, semanticColors: true };
    const isAutoProjectName =
      Boolean(activeSystem.sourcePresetId) ||
      activeSystem.projectName.startsWith('Sistema directo (');
    const modeLabel =
      MODE_OPTIONS.find((m) => m.id === selectedMode)?.shortLabel ?? selectedMode;
    const baseProjectId =
      activeSystem.sourcePresetId || activeSystem.projectId.startsWith('direct-')
        ? `direct-${selectedMode}`
        : activeSystem.projectId;
    const baseProjectName = isAutoProjectName
      ? `Sistema directo (${modeLabel})`
      : activeSystem.projectName;

    try {
      switch (selectedMode) {
        case 'G_and_H': {
          if (gExpr.trim().length === 0 && hExpr.trim().length === 0) {
            return { status: 'empty' };
          }
          if (gExpr.trim().length === 0) {
            return { status: 'empty' };
          }
          if (hExpr.trim().length === 0) {
            return {
              status: 'error',
              errorMessage: 'Ingresá la expresión de realimentación H(s) (por ejemplo 1 o 1/3).',
            };
          }
          const parsedK = parseGainInput(gainKInput);
          const G = parseOpenLoopRational(gExpr, { minOrder: 0 });
          const H = parseOpenLoopRational(hExpr, { minOrder: 0 });

          // Valida orden global del sistema (1 <= n <= 8), no-linealidad y denominador evaluado
          computeSystemRadiography({
            mode: 'G_and_H',
            G,
            H,
            gainK: parsedK,
            decimals: displayDecimals,
            semanticColors: true,
          });

          const gLatex = formatRationalFunctionLatex(G, formatOpts);
          const hLatex = formatRationalFunctionLatex(H, formatOpts);
          return {
            status: 'valid',
            previewLatex: `G(s) = ${gLatex}, \\quad H(s) = ${hLatex}`,
            project: {
              projectId: baseProjectId,
              projectName: baseProjectName,
              inputOrigin: 'direct',
              directInputMode: 'G_and_H',
              G,
              H,
              gainK: parsedK,
              inputSignal: activeSystem.inputSignal,
            },
          };
        }

        case 'GH_open_loop': {
          if (ghExpr.trim().length === 0) {
            return { status: 'empty' };
          }
          const parsedK = parseGainInput(gainKInput);
          const GH = parseOpenLoopRational(ghExpr, { minOrder: 1 });
          computeSystemRadiography({
            mode: 'GH_open_loop',
            GH,
            gainK: parsedK,
            decimals: displayDecimals,
            semanticColors: true,
          });
          const ghLatex = formatRationalFunctionLatex(GH, formatOpts);
          return {
            status: 'valid',
            previewLatex: `G(s)H(s) = ${ghLatex}`,
            project: {
              projectId: baseProjectId,
              projectName: baseProjectName,
              inputOrigin: 'direct',
              directInputMode: 'GH_open_loop',
              G: GH,
              gainK: parsedK,
              inputSignal: activeSystem.inputSignal,
            },
          };
        }

        case 'P_closed_loop': {
          if (pExpr.trim().length === 0) {
            return { status: 'empty' };
          }
          const parsedK = parseGainInput(gainKInput);
          const P = parseParametricRational(pExpr, { minOrder: 1 });
          computeSystemRadiography({
            mode: 'P_closed_loop',
            P,
            gainK: parsedK,
            decimals: displayDecimals,
            semanticColors: true,
          });
          const pLatex = formatParametricRationalLatex(P, formatOpts);
          return {
            status: 'valid',
            previewLatex: `P(s) = ${pLatex}`,
            project: {
              projectId: baseProjectId,
              projectName: baseProjectName,
              inputOrigin: 'direct',
              directInputMode: 'P_closed_loop',
              P,
              gainK: parsedK,
              inputSignal: activeSystem.inputSignal,
            },
          };
        }

        case 'q_characteristic': {
          if (qExpr.trim().length === 0) {
            return { status: 'empty' };
          }
          const q = parseCharacteristicPolynomial(qExpr, { minOrder: 1 });
          computeSystemRadiography({
            mode: 'q_characteristic',
            q,
            decimals: displayDecimals,
            semanticColors: true,
          });
          const qEqLatex = formatCharacteristicEqLatex(undefined, q, formatOpts);
          const qBodyLatex = formatParametricPolynomialLatex(q, formatOpts);
          return {
            status: 'valid',
            previewLatex: qEqLatex || `q(s) = ${qBodyLatex}`,
            project: {
              projectId: baseProjectId,
              projectName: baseProjectName,
              inputOrigin: 'direct',
              directInputMode: 'q_characteristic',
              q,
              gainK: activeSystem.gainK,
              inputSignal: activeSystem.inputSignal,
            },
          };
        }
      }
    } catch (err) {
      return {
        status: 'error',
        errorMessage:
          err instanceof Error
            ? err.message
            : 'No se pudo interpretar la expresión algebraica ingresada.',
      };
    }
  }, [
    selectedMode,
    gExpr,
    hExpr,
    ghExpr,
    pExpr,
    qExpr,
    gainKInput,
    displayDecimals,
    activeSystem.projectId,
    activeSystem.projectName,
    activeSystem.sourcePresetId,
    activeSystem.gainK,
    activeSystem.inputSignal,
  ]);

  const currentModeMeta =
    MODE_OPTIONS.find((item) => item.id === selectedMode) ?? MODE_OPTIONS[0]!;

  const handleModeChange = (mode: DirectInputMode) => {
    setSelectedMode(mode);
    setSubmitAttempted(false);
    setStatusMessage(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitAttempted(true);

    if (evaluation.status !== 'valid' || !evaluation.project) {
      setStatusMessage(null);
      return;
    }

    const nextProject = evaluation.project;
    setSyncedModelKey(buildModelSyncKey(nextProject));
    setSyncedGainK(nextProject.gainK);
    setActiveSystem(nextProject);
    setStatusMessage(
      `Sistema aplicado en modo ${currentModeMeta.shortLabel}. Radiografía y módulos actualizados.`
    );
  };

  const handleInputSignalChange = (signal: InputSignalType) => {
    setInputSignal(signal);
  };

  const visibleError =
    evaluation.status === 'error'
      ? evaluation.errorMessage
      : submitAttempted && evaluation.status === 'empty'
        ? 'Completá la expresión matemática antes de aplicar el sistema.'
        : null;

  return (
    <section
      aria-label="Ingreso directo de expresiones"
      className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] shadow-xs print:hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--surface-outline-subtle)] px-4 py-3 md:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-brand-primary)]">
            RF-31
          </span>
          <h2 className="text-sm font-semibold text-[var(--on-surface)]">
            Ingreso directo de expresiones algebraicas
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-expanded={!collapsed}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--surface-outline-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)]"
        >
          {collapsed ? 'Expandir ingreso directo' : 'Contraer ingreso directo'}
        </button>
      </div>

      {!collapsed && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-4 md:p-5">
          {/* Selector de los 4 modos de entrada (RF-31) */}
          <div className="space-y-1.5">
            <div
              role="radiogroup"
              aria-label="Modo de ingreso algebraico"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4"
            >
              {MODE_OPTIONS.map((option) => {
                const isSelected = option.id === selectedMode;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleModeChange(option.id)}
                    className={`rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] ${
                      isSelected
                        ? 'border-[var(--color-brand-primary)] bg-blue-50/70 text-[var(--color-brand-primary)]'
                        : 'border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] text-[var(--on-surface)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <p className="text-xs font-semibold">{option.shortLabel}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[var(--on-surface-muted)]">
                      {option.hint}
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[var(--on-surface-muted)]">
              {currentModeMeta.enabledSummary}
            </p>
          </div>

          {/* Campos de entrada según el modo seleccionado */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {selectedMode === 'G_and_H' && (
              <>
                <div className="lg:col-span-5">
                  <label
                    htmlFor="direct-input-g"
                    className="block text-xs font-semibold text-[var(--on-surface)]"
                  >
                    Expresión de G(s)
                  </label>
                  <input
                    id="direct-input-g"
                    type="text"
                    value={gExpr}
                    onChange={(event) => {
                      setGExpr(event.target.value);
                      setStatusMessage(null);
                    }}
                    placeholder="ej. 3K/(s^2+8s+2)"
                    autoComplete="off"
                    spellCheck={false}
                    className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  />
                </div>
                <div className="lg:col-span-4">
                  <label
                    htmlFor="direct-input-h"
                    className="block text-xs font-semibold text-[var(--on-surface)]"
                  >
                    Expresión de H(s)
                  </label>
                  <input
                    id="direct-input-h"
                    type="text"
                    value={hExpr}
                    onChange={(event) => {
                      setHExpr(event.target.value);
                      setStatusMessage(null);
                    }}
                    placeholder="ej. 1 o 1/3"
                    autoComplete="off"
                    spellCheck={false}
                    className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  />
                </div>
                <div className="lg:col-span-3">
                  <label
                    htmlFor="direct-input-k"
                    className="block text-xs font-semibold text-[var(--on-surface)]"
                  >
                    Ganancia inicial K
                  </label>
                  <input
                    id="direct-input-k"
                    type="text"
                    inputMode="decimal"
                    value={gainKInput}
                    onChange={(event) => {
                      setGainKInput(event.target.value);
                      setStatusMessage(null);
                    }}
                    placeholder="ej. 20"
                    className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  />
                </div>
              </>
            )}

            {selectedMode === 'GH_open_loop' && (
              <>
                <div className="lg:col-span-9">
                  <label
                    htmlFor="direct-input-gh"
                    className="block text-xs font-semibold text-[var(--on-surface)]"
                  >
                    Expresión de G(s)H(s)
                  </label>
                  <input
                    id="direct-input-gh"
                    type="text"
                    value={ghExpr}
                    onChange={(event) => {
                      setGhExpr(event.target.value);
                      setStatusMessage(null);
                    }}
                    placeholder="ej. K/(s(s+4))"
                    autoComplete="off"
                    spellCheck={false}
                    className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  />
                </div>
                <div className="lg:col-span-3">
                  <label
                    htmlFor="direct-input-k"
                    className="block text-xs font-semibold text-[var(--on-surface)]"
                  >
                    Ganancia inicial K
                  </label>
                  <input
                    id="direct-input-k"
                    type="text"
                    inputMode="decimal"
                    value={gainKInput}
                    onChange={(event) => {
                      setGainKInput(event.target.value);
                      setStatusMessage(null);
                    }}
                    placeholder="ej. 5"
                    className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  />
                </div>
              </>
            )}

            {selectedMode === 'P_closed_loop' && (
              <>
                <div className="lg:col-span-9">
                  <label
                    htmlFor="direct-input-p"
                    className="block text-xs font-semibold text-[var(--on-surface)]"
                  >
                    Expresión de P(s)
                  </label>
                  <input
                    id="direct-input-p"
                    type="text"
                    value={pExpr}
                    onChange={(event) => {
                      setPExpr(event.target.value);
                      setStatusMessage(null);
                    }}
                    placeholder="ej. 15(s+2)/((s+3)(s+10)) o K/(s+3)^2"
                    autoComplete="off"
                    spellCheck={false}
                    className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  />
                </div>
                <div className="lg:col-span-3">
                  <label
                    htmlFor="direct-input-k"
                    className="block text-xs font-semibold text-[var(--on-surface)]"
                  >
                    Ganancia inicial K
                  </label>
                  <input
                    id="direct-input-k"
                    type="text"
                    inputMode="decimal"
                    value={gainKInput}
                    onChange={(event) => {
                      setGainKInput(event.target.value);
                      setStatusMessage(null);
                    }}
                    placeholder="ej. 9"
                    className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  />
                </div>
              </>
            )}

            {selectedMode === 'q_characteristic' && (
              <div className="lg:col-span-12">
                <label
                  htmlFor="direct-input-q"
                  className="block text-xs font-semibold text-[var(--on-surface)]"
                >
                  Polinomio o ecuación característica q(s)
                </label>
                <input
                  id="direct-input-q"
                  type="text"
                  value={qExpr}
                  onChange={(event) => {
                    setQExpr(event.target.value);
                    setStatusMessage(null);
                  }}
                  placeholder="ej. s^3 + 6s^2 + 12s + K = 0"
                  autoComplete="off"
                  spellCheck={false}
                  className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Vista previa KaTeX en vivo o alerta de validación segura (SEC-01, SEC-04) */}
          {visibleError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {visibleError}
            </div>
          ) : evaluation.status === 'valid' && evaluation.previewLatex ? (
            <div
              aria-label="Vista previa LaTeX"
              className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] px-4 py-3"
            >
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
                Vista previa validada (grado 1 a 8)
              </p>
              <KatexFormula displayMode expression={evaluation.previewLatex} />
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[var(--surface-outline)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-xs text-[var(--on-surface-muted)]">
              Escribí una expresión algebraica en variable <code className="font-mono">s</code> (y
              ganancia opcional <code className="font-mono">K</code>, decimales con{' '}
              <code className="font-mono">.</code> o <code className="font-mono">,</code>) para ver
              la vista previa en LaTeX.
            </div>
          )}

          {/* Barra inferior: señal de entrada y botón Aplicar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[var(--on-surface-muted)]">
                Entrada R(s):
              </span>
              <div
                role="group"
                aria-label="Tipo de señal de entrada"
                className="inline-flex rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] p-0.5 text-xs"
              >
                <button
                  type="button"
                  aria-pressed={activeSystem.inputSignal === 'step'}
                  onClick={() => handleInputSignalChange('step')}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    activeSystem.inputSignal === 'step'
                      ? 'bg-[var(--surface-card)] text-[var(--on-surface)] shadow-xs'
                      : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                  }`}
                >
                  Escalón 1(t)
                </button>
                <button
                  type="button"
                  aria-pressed={activeSystem.inputSignal === 'impulse'}
                  onClick={() => handleInputSignalChange('impulse')}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    activeSystem.inputSignal === 'impulse'
                      ? 'bg-[var(--surface-card)] text-[var(--on-surface)] shadow-xs'
                      : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                  }`}
                >
                  Impulso δ(t)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {statusMessage && (
                <p role="status" className="text-xs font-medium text-emerald-700">
                  {statusMessage}
                </p>
              )}
              <button
                type="submit"
                disabled={evaluation.status !== 'valid'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brand-primary)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Aplicar sistema
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
