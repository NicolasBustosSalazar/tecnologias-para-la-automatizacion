import { useMemo, useState, type ChangeEvent } from 'react';
import {
  SemanticTooltipFormula,
  type SemanticTermOverrides,
} from '../../../components/math/SemanticTooltipFormula';
import {
  SEMANTIC_LATEX_COLORS,
  formatLatexNumber,
  formatNumericRationalLatex,
  formatParametricPolynomialLatex,
  formatParametricRationalLatex,
  formatRationalFunctionLatex,
  formatRealPolynomialLatex,
} from '../../../core/math/polynomial/latex';
import {
  evaluateParametricPolynomial,
  hasSymbolicKInPolynomial,
} from '../../../core/math/polynomial/parametric';
import { useControlStore } from '../../../store/useControlStore';

export interface SystemRadiographyPanelProps {
  /**
   * false en el cierre de algebra-bloques (panel fijo),
   * true en la cabecera de estabilidad-routh, lugar-raices, respuesta-transitoria, etc. (RF-04).
   */
  collapsible?: boolean;
  /** Estado inicial de colapso cuando collapsible es true (false = expandido por defecto) */
  defaultCollapsed?: boolean;
}

const OPEN_LOOP_OVERRIDES: SemanticTermOverrides = {
  gain: {
    label: 'Ganancia del sistema (K)',
    description: 'Factor de ganancia variable de la función de transferencia de lazo abierto.',
  },
  zero: {
    label: 'Ceros de lazo abierto',
    description: 'Raíces del numerador de G(s)H(s) (círculo naranja ○ en el plano s).',
  },
  pole: {
    label: 'Polos de lazo abierto',
    description: 'Raíces del denominador de G(s)H(s) (triángulo rojo △ en el plano s).',
  },
};

const CLOSED_LOOP_OVERRIDES: SemanticTermOverrides = {
  gain: {
    label: 'Ganancia del sistema (K)',
    description: 'Parámetro que desplaza los polos de lazo cerrado sobre el Lugar de las Raíces.',
  },
  zero: {
    label: 'Ceros de lazo cerrado',
    description: 'Numerador de P(s) = Y(s)/R(s) (círculo naranja ○ en el plano s).',
  },
  pole: {
    label: 'Polos de lazo cerrado',
    description: 'Denominador de P(s), coincidente con q(s) (triángulo rojo △ en el plano s).',
  },
};

const CHARACTERISTIC_POLY_OVERRIDES: SemanticTermOverrides = {
  characteristic: {
    label: 'Polinomio característico q(s)',
    description: 'Base de la tabla de Routh-Hurwitz; sus raíces son los polos de lazo cerrado.',
  },
  gain: {
    label: 'Ganancia del sistema (K)',
    description: 'Parámetro simbólico analizado en rangos de estabilidad y LGR.',
  },
};

const CHARACTERISTIC_EQ_OVERRIDES: SemanticTermOverrides = {
  characteristic: {
    label: 'Ecuación característica',
    description: 'Condición 1 + G(s)H(s) = 0 que define el Lugar Geométrico de las Raíces.',
  },
  gain: {
    label: 'Ganancia del sistema (K)',
    description: 'Factor variable en la condición de módulo |G(s)H(s)| = 1.',
  },
  zero: {
    label: 'Ceros de lazo abierto',
    description: 'Numerador de G(s)H(s) en la ecuación característica.',
  },
  pole: {
    label: 'Polos de lazo abierto',
    description: 'Denominador de G(s)H(s) en la ecuación característica.',
  },
};

/**
 * Componente transversal "Radiografía del Sistema" (RF-04, RF-31, SUP-03, SRS Sec. 2.2).
 * Muestra las expresiones disponibles del sistema activo con código de colores semántico
 * y tooltips técnicos interactivos, reaccionando en tiempo real a G(s), H(s) y K (< 150 ms).
 */
export function SystemRadiographyPanel({
  collapsible = false,
  defaultCollapsed = false,
}: SystemRadiographyPanelProps) {
  const activeSystem = useControlStore((state) => state.activeSystem);
  const displayDecimals = useControlStore((state) => state.ui.displayDecimals);
  const setGainK = useControlStore((state) => state.setGainK);

  const [collapsed, setCollapsed] = useState(collapsible ? defaultCollapsed : false);
  const [syncedGainK, setSyncedGainK] = useState(activeSystem.gainK);
  const [gainDraft, setGainDraft] = useState(() => String(activeSystem.gainK));
  const [gainError, setGainError] = useState<string | null>(null);

  if (syncedGainK !== activeSystem.gainK) {
    setSyncedGainK(activeSystem.gainK);
    setGainDraft(String(activeSystem.gainK));
    setGainError(null);
  }

  const { radiography, gainK, directInputMode } = activeSystem;

  const hasSymbolicK = useMemo(() => {
    return Boolean(
      radiography.openLoopGH?.hasSymbolicK ||
        radiography.closedLoopP?.hasSymbolicK ||
        (radiography.characteristicPoly &&
          hasSymbolicKInPolynomial(radiography.characteristicPoly))
    );
  }, [radiography]);

  const formulas = useMemo(() => {
    const opts = { decimals: displayDecimals, semanticColors: true };
    const kLabel = formatLatexNumber(gainK, displayDecimals);

    const openLoopLatex = radiography.openLoopGH
      ? `G(s)H(s) = ${formatRationalFunctionLatex(radiography.openLoopGH, opts)}`
      : null;

    const openLoopEvaluatedLatex =
      radiography.openLoopGH && radiography.openLoopGH.hasSymbolicK
        ? `\\left.G(s)H(s)\\right|_{K=${kLabel}} = ${formatNumericRationalLatex(
            {
              num: radiography.openLoopGH.num.map(
                (c) => c * radiography.openLoopGH!.kMultiplier * gainK
              ),
              den: radiography.openLoopGH.den,
            },
            opts
          )}`
        : null;

    const closedLoopLatex = radiography.closedLoopP
      ? `P(s) = ${formatParametricRationalLatex(radiography.closedLoopP, opts)}`
      : null;

    const closedLoopEvaluatedLatex =
      radiography.closedLoopP &&
      radiography.closedLoopP.hasSymbolicK &&
      radiography.closedLoopPEvaluated
        ? `\\left.P(s)\\right|_{K=${kLabel}} = ${formatNumericRationalLatex(
            radiography.closedLoopPEvaluated,
            opts
          )}`
        : null;

    const qRawBody = radiography.characteristicPoly
      ? formatParametricPolynomialLatex(radiography.characteristicPoly, opts)
      : null;
    const characteristicPolyLatex = qRawBody
      ? `q(s) = \\textcolor{${SEMANTIC_LATEX_COLORS.characteristic}}{${qRawBody}}`
      : null;

    const qEvaluatedPoly =
      radiography.characteristicPoly && hasSymbolicKInPolynomial(radiography.characteristicPoly)
        ? evaluateParametricPolynomial(radiography.characteristicPoly, gainK)
        : null;
    const characteristicPolyEvaluatedLatex = qEvaluatedPoly
      ? `\\left.q(s)\\right|_{K=${kLabel}} = \\textcolor{${SEMANTIC_LATEX_COLORS.characteristic}}{${formatRealPolynomialLatex(
          qEvaluatedPoly,
          opts
        )}}`
      : null;

    // En modos (a) y (b) existe G(s)H(s) y se muestra la 4.ª tarjeta 1 + G(s)H(s) = 0.
    // En modos (c) y (d) no existe G(s)H(s), por lo que se muestran solo las expresiones disponibles (RF-31, SUP-03).
    const characteristicEqLatex =
      radiography.openLoopGH && radiography.characteristicEqLatex
        ? radiography.characteristicEqLatex
        : null;

    const characteristicEqEvaluatedLatex =
      radiography.openLoopGH && radiography.openLoopGH.hasSymbolicK && qEvaluatedPoly
        ? `\\left.q(s)\\right|_{K=${kLabel}} = \\textcolor{${SEMANTIC_LATEX_COLORS.characteristic}}{${formatRealPolynomialLatex(
            qEvaluatedPoly,
            opts
          )}} = 0`
        : null;

    const availableCount =
      (openLoopLatex ? 1 : 0) +
      (closedLoopLatex ? 1 : 0) +
      (characteristicPolyLatex ? 1 : 0) +
      (characteristicEqLatex ? 1 : 0);

    return {
      openLoopLatex,
      openLoopEvaluatedLatex,
      closedLoopLatex,
      closedLoopEvaluatedLatex,
      characteristicPolyLatex,
      characteristicPolyEvaluatedLatex,
      characteristicEqLatex,
      characteristicEqEvaluatedLatex,
      availableCount,
    };
  }, [radiography, displayDecimals, gainK]);

  const applyGainK = (nextValue: number) => {
    try {
      setGainK(nextValue);
      setSyncedGainK(nextValue);
      setGainError(null);
    } catch (err) {
      setGainError(
        err instanceof Error ? err.message : 'No se pudo evaluar el sistema con ese valor de K.'
      );
    }
  };

  const handleGainTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    setGainDraft(raw);
    const normalized = raw.trim().replace(',', '.');
    if (!normalized || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
      return;
    }
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      applyGainK(parsed);
    }
  };

  const handleGainSliderChange = (event: ChangeEvent<HTMLInputElement>) => {
    const parsed = Number(event.target.value);
    if (Number.isFinite(parsed)) {
      setGainDraft(String(parsed));
      applyGainK(parsed);
    }
  };

  const sliderMax = Math.max(50, Math.ceil(Math.abs(gainK) * 2));
  const isExpanded = !collapsible || !collapsed;

  const modeBadgeText =
    directInputMode === 'q_characteristic'
      ? 'Modo solo q(s) · solo Routh-Hurwitz'
      : directInputMode === 'P_closed_loop'
        ? 'Modo solo P(s) · sin G(s)H(s)'
        : directInputMode === 'GH_open_loop'
          ? 'Modo lazo abierto G(s)H(s)'
          : 'Sistema completo G(s) y H(s)';

  return (
    <section
      aria-label="Radiografía del Sistema"
      className="rounded-xl border border-amber-200/80 bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--surface-outline-subtle)] bg-amber-50/50 px-4 py-3 md:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ctrl-characteristic)]">
            RF-04
          </span>
          <h2 className="text-sm font-semibold text-[var(--on-surface)]">
            Radiografía del Sistema
          </h2>
          <span className="rounded-full bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--on-surface-muted)] ring-1 ring-[var(--surface-outline-subtle)]">
            {formulas.availableCount}/4{' '}
            {formulas.availableCount === 1 ? 'expresión' : 'expresiones'} · {modeBadgeText}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!collapsible && (
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--on-surface-muted)]">
              Panel fijo
            </span>
          )}
          {collapsible && (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-expanded={isExpanded}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] print:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
              <span>{isExpanded ? 'Ocultar Radiografía' : 'Mostrar Radiografía'}</span>
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4 p-4 md:p-5">
          {/* Control reactivo de ganancia K (cuando el modelo contiene K simbólica) */}
          {hasSymbolicK && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50/40 px-3.5 py-2.5 print:hidden">
              <div className="flex shrink-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: SEMANTIC_LATEX_COLORS.gain }}
                />
                <label
                  htmlFor="radiography-gain-k-input"
                  className="text-xs font-semibold text-[var(--on-surface)]"
                >
                  Ganancia K activa
                </label>
              </div>

              <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
                <input
                  id="radiography-gain-k-slider"
                  type="range"
                  aria-label="Ajustar ganancia K"
                  min={0}
                  max={sliderMax}
                  step={0.5}
                  value={Math.max(0, Math.min(sliderMax, gainK))}
                  onChange={handleGainSliderChange}
                  className="h-1.5 min-w-24 max-w-52 flex-1 cursor-pointer accent-[var(--ctrl-gain)]"
                />
                <input
                  id="radiography-gain-k-input"
                  type="text"
                  inputMode="decimal"
                  value={gainDraft}
                  onChange={handleGainTextChange}
                  className="w-20 shrink-0 rounded-md border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1 text-right font-mono text-xs font-semibold text-[var(--ctrl-gain)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                />
              </div>

              {gainError && (
                <p role="alert" className="w-full text-xs font-medium text-red-700">
                  {gainError}
                </p>
              )}
            </div>
          )}

          {/* Grilla adaptativa de tarjetas nodales disponibles (1 col en tablet 768px, 2 cols en >= 1024px) */}
          <div
            className={`grid grid-cols-1 gap-3 ${
              formulas.availableCount > 1 ? 'lg:grid-cols-2' : ''
            }`}
          >
            {formulas.openLoopLatex && (
              <article
                data-radiography-card="open-loop-gh"
                className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--on-surface)]">
                    F.T. de Lazo Abierto G(s)H(s)
                  </h3>
                  <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-[var(--on-surface-muted)]">
                    Lazo abierto
                  </span>
                </div>
                <div className="mt-2.5 py-1">
                  <SemanticTooltipFormula
                    displayMode
                    expression={formulas.openLoopLatex}
                    ariaLabel="Función de transferencia de lazo abierto G(s)H(s)"
                    termOverrides={OPEN_LOOP_OVERRIDES}
                  />
                </div>
                {formulas.openLoopEvaluatedLatex && (
                  <div className="mt-2 border-t border-[var(--surface-outline-subtle)] pt-2 text-xs">
                    <SemanticTooltipFormula
                      expression={formulas.openLoopEvaluatedLatex}
                      ariaLabel="Función de transferencia de lazo abierto evaluada en K"
                      termOverrides={OPEN_LOOP_OVERRIDES}
                    />
                  </div>
                )}
              </article>
            )}

            {formulas.closedLoopLatex && (
              <article
                data-radiography-card="closed-loop-p"
                className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--on-surface)]">
                    F.T. de Lazo Cerrado P(s)
                  </h3>
                  <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-[var(--on-surface-muted)]">
                    Y(s) / R(s)
                  </span>
                </div>
                <div className="mt-2.5 py-1">
                  <SemanticTooltipFormula
                    displayMode
                    expression={formulas.closedLoopLatex}
                    ariaLabel="Función de transferencia de lazo cerrado P(s)"
                    termOverrides={CLOSED_LOOP_OVERRIDES}
                  />
                </div>
                {formulas.closedLoopEvaluatedLatex && (
                  <div className="mt-2 border-t border-[var(--surface-outline-subtle)] pt-2 text-xs">
                    <SemanticTooltipFormula
                      expression={formulas.closedLoopEvaluatedLatex}
                      ariaLabel="Función de transferencia de lazo cerrado evaluada en K"
                      termOverrides={CLOSED_LOOP_OVERRIDES}
                    />
                  </div>
                )}
              </article>
            )}

            {formulas.characteristicPolyLatex && (
              <article
                data-radiography-card="characteristic-poly"
                className="rounded-lg border border-amber-200/70 bg-amber-50/30 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--ctrl-characteristic)]">
                    Polinomio Característico q(s)
                  </h3>
                  <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-[var(--on-surface-muted)]">
                    {formulas.characteristicEqLatex ? 'Denominador de P(s)' : 'q(s) = 0'}
                  </span>
                </div>
                <div className="mt-2.5 py-1">
                  <SemanticTooltipFormula
                    displayMode
                    expression={formulas.characteristicPolyLatex}
                    ariaLabel="Polinomio característico q(s)"
                    termOverrides={CHARACTERISTIC_POLY_OVERRIDES}
                  />
                </div>
                {formulas.characteristicPolyEvaluatedLatex && (
                  <div className="mt-2 border-t border-amber-200/60 pt-2 text-xs">
                    <SemanticTooltipFormula
                      expression={formulas.characteristicPolyEvaluatedLatex}
                      ariaLabel="Polinomio característico evaluado en K"
                      termOverrides={CHARACTERISTIC_POLY_OVERRIDES}
                    />
                  </div>
                )}
              </article>
            )}

            {formulas.characteristicEqLatex && (
              <article
                data-radiography-card="characteristic-eq"
                className="rounded-lg border border-amber-200/70 bg-amber-50/30 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--ctrl-characteristic)]">
                    Ecuación Característica
                  </h3>
                  <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-[var(--on-surface-muted)]">
                    1 + G(s)H(s) = 0
                  </span>
                </div>
                <div className="mt-2.5 py-1">
                  <SemanticTooltipFormula
                    displayMode
                    expression={formulas.characteristicEqLatex}
                    ariaLabel="Ecuación característica 1 + G(s)H(s) = 0"
                    termOverrides={CHARACTERISTIC_EQ_OVERRIDES}
                  />
                </div>
                {formulas.characteristicEqEvaluatedLatex && (
                  <div className="mt-2 border-t border-amber-200/60 pt-2 text-xs">
                    <SemanticTooltipFormula
                      expression={formulas.characteristicEqEvaluatedLatex}
                      ariaLabel="Ecuación característica evaluada en K"
                      termOverrides={CHARACTERISTIC_EQ_OVERRIDES}
                    />
                  </div>
                )}
              </article>
            )}
          </div>

          <p className="text-[11px] text-[var(--on-surface-muted)] print:hidden">
            Pasá el cursor (o navegá con Tab) sobre los términos coloreados para ver su nombre
            técnico según el código semántico de cátedra (Sección 2.2 del SRS).
          </p>
        </div>
      )}
    </section>
  );
}
