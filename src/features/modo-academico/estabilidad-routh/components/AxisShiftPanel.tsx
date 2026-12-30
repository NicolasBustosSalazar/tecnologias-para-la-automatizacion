import { useMemo, useState, type FormEvent } from 'react';
import { SPlaneChart } from '../../../../components/charts/SPlaneChart';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { findPolynomialRoots } from '../../../../core/math/polynomial/roots';
import { evaluateAxisShift } from '../../../../core/math/routh';
import type { AxisShiftResult, RealPolynomial } from '../../../../core/math/types';
import { RouthTableView } from './RouthTableView';

export interface AxisShiftPanelProps {
  numericPoly?: RealPolynomial;
  hasSymbolicK: boolean;
  gainK: number;
  decimals: 2 | 3;
  systemKey: string;
}

const MAX_SHIFT_MAGNITUDE = 1000;

function formatNumberEs(value: number, decimals: 2 | 3): string {
  if (!Number.isFinite(value)) {
    return '—';
  }
  const clean = Math.abs(value) <= 1e-10 ? 0 : value;
  const rounded = Number(clean.toFixed(decimals));
  if (Math.abs(rounded - Math.round(rounded)) <= 1e-9) {
    return String(Math.round(rounded));
  }
  return rounded.toFixed(decimals).replace(/0+$/, '').replace('.', ',');
}

function parseShiftAxisCoordinate(raw: string): { ok: true; sigma: number } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Ingresá una posición negativa en el semiplano izquierdo (ej. -1 para Re(s) = -1).',
    };
  }
  const normalized = trimmed.replace(',', '.');
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
    return {
      ok: false,
      error: `Valor inválido ("${trimmed}"): ingresá un número real negativo en el semiplano izquierdo (ej. -1).`,
    };
  }
  const coord = Number(normalized);
  if (!Number.isFinite(coord)) {
    return {
      ok: false,
      error: 'El valor ingresado no es finito; ingresá un número negativo válido (ej. -1).',
    };
  }
  if (coord >= 0) {
    return {
      ok: false,
      error:
        'El desplazamiento de eje debe ser estrictamente negativo en el semiplano izquierdo (Re(s) = −σ < 0, por ejemplo -1).',
    };
  }
  const sigma = -coord;
  if (sigma > MAX_SHIFT_MAGNITUDE) {
    return {
      ok: false,
      error: `La magnitud del desplazamiento excede el límite seguro (σ ≤ ${MAX_SHIFT_MAGNITUDE}).`,
    };
  }
  return { ok: true, sigma };
}

/**
 * Panel interactivo de Desplazamiento de Eje s = r - σ (RF-15, CT-05, CU-08, SEC-04).
 * Muestra la expansión en r, la tabla de Routh en r, el conteo de polos en (-σ, 0) y (-∞, -σ)
 * y el eje vertical desplazado animado sobre `SPlaneChart`.
 */
export function AxisShiftPanel({
  numericPoly,
  hasSymbolicK,
  gainK,
  decimals,
  systemKey,
}: AxisShiftPanelProps) {
  const [inputValue, setInputValue] = useState('-1');
  const [appliedState, setAppliedState] = useState<{ key: string; sigma: number } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeSigma = appliedState?.key === systemKey ? appliedState.sigma : null;

  const originalPoles = useMemo(() => {
    if (!numericPoly || numericPoly.length < 2) {
      return [];
    }
    try {
      return findPolynomialRoots(numericPoly, { kind: 'pole' });
    } catch {
      return [];
    }
  }, [numericPoly]);

  const shiftComputation = useMemo<{
    result?: AxisShiftResult;
    computeError?: string;
  }>(() => {
    if (!numericPoly || activeSigma === null) {
      return {};
    }
    try {
      const result = evaluateAxisShift(numericPoly, activeSigma, {
        decimals,
        semanticColors: true,
      });
      return { result };
    } catch (err) {
      return {
        computeError:
          err instanceof Error
            ? err.message
            : 'No se pudo calcular el desplazamiento de eje para el polinomio actual.',
      };
    }
  }, [numericPoly, activeSigma, decimals]);

  const applyCoordinateString = (rawCoord: string) => {
    const parsed = parseShiftAxisCoordinate(rawCoord);
    if (!parsed.ok) {
      setErrorMessage(parsed.error);
      return;
    }
    setErrorMessage(null);
    setAppliedState({ key: systemKey, sigma: parsed.sigma });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    applyCoordinateString(inputValue);
  };

  const handleQuickPreset = (coordText: string) => {
    setInputValue(coordText);
    applyCoordinateString(coordText);
  };

  const handleClear = () => {
    setErrorMessage(null);
    setAppliedState(null);
  };

  if (!numericPoly || numericPoly.length < 2) {
    return (
      <section
        role="region"
        aria-label="Desplazamiento de eje (estabilidad relativa)"
        className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950"
      >
        El desplazamiento de eje requiere un polinomio característico numérico de grado al menos 1.
      </section>
    );
  }

  const axisShift = shiftComputation.result;
  const sigmaPlain = axisShift ? formatNumberEs(axisShift.sigma, decimals) : null;
  const sigmaLatex = sigmaPlain ? sigmaPlain.replace(',', '{,}') : null;

  return (
    <section
      role="region"
      aria-label="Desplazamiento de eje (estabilidad relativa)"
      className="space-y-4 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--on-surface)]">
            Desplazamiento de eje vertical en Re(s) = −σ (RF-15)
          </h3>
          <p className="mt-0.5 text-xs text-[var(--on-surface-muted)]">
            Ingresá una abscisa negativa en el semiplano izquierdo (ej. −1) para sustituir s = r − σ
            y contar cuántos polos se ubican en (−σ, 0) y en (−∞, −σ).
            {hasSymbolicK && (
              <span className="ml-1 font-semibold text-[var(--ctrl-gain)]">
                (Polinomio evaluado en K = {formatNumberEs(gainK, decimals)}.)
              </span>
            )}
          </p>
        </div>
        <HelpTrigger topicId="routh-desplazamiento" align="right" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2.5">
        <div className="min-w-[190px] flex-1 sm:flex-none">
          <label
            htmlFor="routh-axis-shift-input"
            className="block text-xs font-medium text-[var(--on-surface)]"
          >
            Posición del eje desplazado Re(s) = −σ
          </label>
          <input
            id="routh-axis-shift-input"
            type="text"
            inputMode="decimal"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="ej. -1 o -0,5"
            className="mt-1 w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-1.5 font-mono text-sm text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="rounded-lg bg-[var(--color-brand-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
        >
          Aplicar desplazamiento
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          {['-0,5', '-1', '-2'].map((presetCoord) => (
            <button
              key={presetCoord}
              type="button"
              onClick={() => handleQuickPreset(presetCoord)}
              className="rounded-md border border-[var(--surface-outline)] bg-[var(--surface-canvas)] px-2.5 py-1.5 font-mono text-xs font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              {presetCoord}
            </button>
          ))}
          {axisShift && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-md border border-[var(--surface-outline-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)]"
            >
              Quitar eje
            </button>
          )}
        </div>
      </form>

      {(errorMessage || shiftComputation.computeError) && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900"
        >
          {errorMessage ?? shiftComputation.computeError}
        </div>
      )}

      {axisShift && sigmaPlain && sigmaLatex && (
        <div className="space-y-4 border-t border-[var(--surface-outline-subtle)] pt-4">
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            <div className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
                Sustitución binomial
              </p>
              <div className="mt-1 overflow-x-auto">
                <KatexFormula displayMode expression={`s = r - ${sigmaLatex}`} />
              </div>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/50 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ctrl-characteristic)]">
                Polinomio expandido en r
              </p>
              <div className="mt-1 overflow-x-auto">
                <KatexFormula displayMode expression={`q(r) = ${axisShift.shiftedPolyLatex} = 0`} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-cyan-200 bg-cyan-50/60 p-3.5">
              <p className="text-xs font-semibold text-[var(--ctrl-geometric)]">
                Polos en (-{sigmaPlain}, 0)
              </p>
              <p
                data-testid="axis-shift-between-count"
                className="mt-1 text-2xl font-bold text-[var(--on-surface)]"
              >
                {axisShift.polesBetweenMinusSigmaAndZero}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--on-surface-muted)]">
                Ubicados a la derecha de Re(s) = -{sigmaPlain} y a la izquierda del eje jω.
              </p>
            </div>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5">
              <p className="text-xs font-semibold text-emerald-800">
                Polos en (-∞, -{sigmaPlain})
              </p>
              <p
                data-testid="axis-shift-left-count"
                className="mt-1 text-2xl font-bold text-[var(--on-surface)]"
              >
                {axisShift.polesLeftOfMinusSigma}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--on-surface-muted)]">
                Ubicados estrictamente a la izquierda del eje desplazado Re(s) = -{sigmaPlain}.
              </p>
            </div>
          </div>

          <RouthTableView
            rows={axisShift.shiftedTable.rows}
            signChanges={axisShift.shiftedTable.signChanges}
            variable="r"
            title={`Tabla de Routh en variable desplazada r (eje en -${sigmaPlain})`}
            helpTopicId="routh-desplazamiento"
          />

          <div className="transition-all duration-300">
            <SPlaneChart
              title={`Plano complejo s — Eje desplazado en Re(s) = -${sigmaPlain}`}
              poles={originalPoles}
              shiftedAxisSigma={axisShift.sigma}
              showStabilityRegions
              decimals={decimals}
              legendItems={['pole', 'complex-pole']}
              legendNote={`Línea vertical punteada en Re(s) = -${sigmaPlain}: ${axisShift.polesBetweenMinusSigmaAndZero} polo(s) en (-${sigmaPlain}, 0) y ${axisShift.polesLeftOfMinusSigma} en (-∞, -${sigmaPlain}).`}
            />
          </div>
        </div>
      )}
    </section>
  );
}
