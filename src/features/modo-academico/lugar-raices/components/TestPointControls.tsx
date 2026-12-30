import { useState, type FormEvent } from 'react';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { formatLatexNumber } from '../../../../core/math/polynomial/latex';
import { formatNumberPlainEs } from '../../../../core/math/routh/tableBuilder';
import type { Complex, TestPointEvaluation } from '../../../../core/math/types';

export interface TestPointControlsProps {
  viewMode: 'rule-6' | 'rule-7';
  evaluation?: TestPointEvaluation;
  decimals: 2 | 3;
  onEvaluateFreePoint: (point: Complex) => void;
  onSuggestValidPoint: () => void;
  onApplyGainK?: (k: number) => void;
}

const MAX_COORD_ABS = 1000;

function parseSignedDecimalEs(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (trimmed.length === 0) {
    return null;
  }
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || Math.abs(value) > MAX_COORD_ABS) {
    return null;
  }
  return value;
}

function formatComplexLatex(z: Complex, decimals: 2 | 3): string {
  const reZero = Math.abs(z.re) <= 1e-6;
  const imZero = Math.abs(z.im) <= 1e-6;
  if (imZero) {
    return formatLatexNumber(z.re, decimals);
  }
  const absIm = Math.abs(z.im);
  const imCoeff = Math.abs(absIm - 1) <= 1e-6 ? 'j' : `j${formatLatexNumber(absIm, decimals)}`;
  if (reZero) {
    return z.im < 0 ? `-${imCoeff}` : imCoeff;
  }
  const sign = z.im < 0 ? ' - ' : ' + ';
  return `${formatLatexNumber(z.re, decimals)}${sign}${imCoeff}`;
}

function formatComplexPlain(z: Complex, decimals: 2 | 3): string {
  if (Math.abs(z.im) <= 1e-6) {
    return formatNumberPlainEs(z.re, decimals);
  }
  const imStr = formatNumberPlainEs(Math.abs(z.im), decimals);
  if (Math.abs(z.re) <= 1e-6) {
    return `${z.im < 0 ? '−' : '+'}j${imStr}`;
  }
  return `${formatNumberPlainEs(z.re, decimals)} ${z.im >= 0 ? '+' : '−'} j${imStr}`;
}

/**
 * Controles interactivos de Regla 6 (prueba libre / sugerencia de punto válido s₁, condición de ángulo
 * y bloqueo estricto de K fuera del LGR) y Regla 7 (tabla de distancias geométricas y verificación
 * del producto de distancias) (RF-18, RF-19, CT-08, CU-09 FE-01).
 */
export function TestPointControls({
  viewMode,
  evaluation,
  decimals,
  onEvaluateFreePoint,
  onSuggestValidPoint,
  onApplyGainK,
}: TestPointControlsProps) {
  const externalKey = evaluation
    ? `${evaluation.s1.re.toFixed(6)}|${evaluation.s1.im.toFixed(6)}|${evaluation.mode}`
    : 'none';

  const defaultReText = evaluation ? formatNumberPlainEs(evaluation.s1.re, decimals) : '-2';
  const defaultImText = evaluation ? formatNumberPlainEs(evaluation.s1.im, decimals) : '1';

  const [draft, setDraft] = useState<{
    baseKey: string;
    reText: string;
    imText: string;
  } | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  const reText = draft && draft.baseKey === externalKey ? draft.reText : defaultReText;
  const imText = draft && draft.baseKey === externalKey ? draft.imText : defaultImText;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedRe = parseSignedDecimalEs(reText);
    const parsedIm = parseSignedDecimalEs(imText);
    if (parsedRe === null || parsedIm === null) {
      setInputError(
        `Ingresá coordenadas reales válidas para Re(s₁) e Im(s₁) dentro de [−${MAX_COORD_ABS}; ${MAX_COORD_ABS}] (podés usar coma o punto decimal).`
      );
      return;
    }
    setInputError(null);
    setDraft(null);
    onEvaluateFreePoint({ re: parsedRe, im: parsedIm });
  };

  const handleSuggestClick = () => {
    setInputError(null);
    setDraft(null);
    onSuggestValidPoint();
  };

  if (viewMode === 'rule-7') {
    if (!evaluation || !evaluation.belongsToLocus || evaluation.kByDistances === undefined) {
      return (
        <section
          role="region"
          aria-label="Verificación geométrica de distancias (Regla 7)"
          data-rule7-status="locked"
          className="space-y-3 rounded-xl border border-amber-300 bg-amber-50/75 p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-amber-950">
                Verificación por producto de distancias bloqueada
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-900">
                El punto de prueba actual no pertenece al Lugar Geométrico de las Raíces (Regla 6 no
                satisfecha). Seleccioná un punto válido o utilizá la sugerencia automática para
                trazar los vectores celestes y verificar{' '}
                <KatexFormula expression={String.raw`K = \frac{\prod d_{\text{polos}}}{\prod d_{\text{ceros}}}`} />
                .
              </p>
            </div>
            <HelpTrigger topicId="lgr-regla-6-7" align="right" />
          </div>
          <button
            type="button"
            onClick={handleSuggestClick}
            className="rounded-lg bg-[var(--color-brand-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
          >
            Sugerir punto válido sobre el L.R.
          </button>
        </section>
      );
    }

    const formatDistTerm = (length: number, multiplicity?: number): string => {
      const base = formatLatexNumber(length, decimals);
      return multiplicity && multiplicity > 1 ? `${base}^{${multiplicity}}` : base;
    };
    const poleVectors = evaluation.vectors.filter((v) => !v.isZero);
    const zeroVectors = evaluation.vectors.filter((v) => v.isZero);
    const numLatex = poleVectors
      .map((v) => formatDistTerm(v.length, v.multiplicity))
      .join(' \\cdot ');
    const denLatex =
      zeroVectors.length > 0
        ? zeroVectors.map((v) => formatDistTerm(v.length, v.multiplicity)).join(' \\cdot ')
        : '1';
    const hasNonUnitMonic =
      evaluation.monicGainFactor !== undefined &&
      Math.abs(evaluation.monicGainFactor - 1) > 1e-9;
    const monicLatex = hasNonUnitMonic
      ? formatLatexNumber(evaluation.monicGainFactor!, decimals)
      : '';
    const kDistLatex = formatLatexNumber(evaluation.kByDistances, decimals);
    const kModLatex = formatLatexNumber(evaluation.kByMagnitude ?? evaluation.kByDistances, decimals);

    return (
      <section
        role="region"
        aria-label="Verificación geométrica de distancias (Regla 7)"
        data-rule7-status="verified"
        className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/45 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[var(--ctrl-vector)]">
              Vectores celestes y producto de distancias (s₁ = {formatComplexPlain(evaluation.s1, decimals)})
            </p>
            <p className="mt-0.5 text-xs text-[var(--on-surface-muted)]">
              Se corroboran las longitudes medidas desde cada polo y cero de lazo abierto hasta s₁ (RF-19).
            </p>
          </div>
          <HelpTrigger topicId="lgr-regla-6-7" align="right" />
        </div>

        <div className="space-y-1.5 overflow-x-auto rounded-lg border border-sky-200/80 bg-[var(--surface-card)] px-3.5 py-2.5">
          <KatexFormula
            displayMode
            expression={
              hasNonUnitMonic
                ? `K_{\\text{distancias}} = \\frac{\\prod d_{\\text{polos}}}{k_{\\text{mónico}} \\cdot \\prod d_{\\text{ceros}}} = ${kDistLatex}`
                : `K_{\\text{distancias}} = \\frac{\\prod d_{\\text{polos}}}{\\prod d_{\\text{ceros}}} = ${kDistLatex}`
            }
          />
          <KatexFormula
            displayMode
            expression={
              hasNonUnitMonic
                ? `d_p: ${numLatex}; \\qquad d_z: ${denLatex}; \\qquad k_{\\text{mónico}} = ${monicLatex}`
                : `d_p: ${numLatex}; \\qquad d_z: ${denLatex}`
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-900">
            Coincide con Regla 6: K_módulo = <KatexFormula expression={kModLatex} /> · K_distancias ={' '}
            <KatexFormula expression={kDistLatex} />
          </span>
          {onApplyGainK && (
            <button
              type="button"
              onClick={() => onApplyGainK(evaluation.kByDistances!)}
              className="rounded-lg border border-[var(--color-brand-primary)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-[var(--color-brand-primary)] transition-colors hover:bg-blue-50"
            >
              Aplicar K = {formatNumberPlainEs(evaluation.kByDistances, decimals)} al deslizador
            </button>
          )}
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)]">
          <table className="w-full min-w-[18rem] border-collapse text-left text-xs">
            <thead className="bg-[var(--surface-subtle)] text-[var(--on-surface-muted)]">
              <tr>
                <th scope="col" className="px-2.5 py-1.5 font-semibold">
                  Singularidad
                </th>
                <th scope="col" className="px-2.5 py-1.5 font-semibold">
                  Ubicación
                </th>
                <th scope="col" className="px-2.5 py-1.5 font-semibold">
                  Distancia d
                </th>
                <th scope="col" className="px-2.5 py-1.5 font-semibold">
                  Ángulo φ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--surface-outline-subtle)]">
              {evaluation.vectors.map((vec, idx) => (
                <tr key={`r7-vec-${idx}`}>
                  <td className="px-2.5 py-1.5 font-semibold">
                    <span className={vec.isZero ? 'text-[var(--ctrl-zero)]' : 'text-[var(--ctrl-pole)]'}>
                      {vec.isZero ? 'Cero (○)' : 'Polo (△)'}
                    </span>
                    {vec.multiplicity && vec.multiplicity > 1 && (
                      <span className="ml-1 rounded bg-[var(--surface-subtle)] px-1 py-0.5 font-mono text-[10px] font-bold text-[var(--on-surface)]">
                        ×{vec.multiplicity}
                      </span>
                    )}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono text-[var(--on-surface-muted)]">
                    {formatComplexPlain(vec.from, decimals)}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono font-semibold text-[var(--ctrl-vector)]">
                    {formatNumberPlainEs(vec.length, decimals)}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono text-[var(--on-surface)]">
                    {formatNumberPlainEs(vec.angleDeg, decimals)}°
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  // viewMode === 'rule-6'
  return (
    <section
      role="region"
      aria-label="Controles de punto de prueba s1 (Regla 6)"
      className="space-y-3 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/55 p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[var(--on-surface)]">
            Modalidad de selección de s₁ (prueba libre o punto sugerido)
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--on-surface-muted)]">
            Ingresá coordenadas σ y jω, hacé clic directamente sobre el plano s a la derecha o pedí
            un punto válido sobre el L.R. (RF-18).
          </p>
        </div>
        <HelpTrigger topicId="lgr-regla-6-7" align="right" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-2.5 print:hidden">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--on-surface)]">
              Parte real σ = Re(s₁)
            </span>
            <input
              type="text"
              inputMode="decimal"
              aria-label="Parte real de s1"
              value={reText}
              onChange={(e) => {
                setInputError(null);
                setDraft({ baseKey: externalKey, reText: e.target.value, imText });
              }}
              placeholder="-2"
              className="w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--on-surface)]">
              Parte imaginaria ω = Im(s₁)
            </span>
            <input
              type="text"
              inputMode="decimal"
              aria-label="Parte imaginaria de s1"
              value={imText}
              onChange={(e) => {
                setInputError(null);
                setDraft({ baseKey: externalKey, reText, imText: e.target.value });
              }}
              placeholder="1"
              className="w-full rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--on-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
            />
          </label>
        </div>

        {inputError && (
          <p
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-900"
          >
            {inputError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            className="rounded-lg bg-[var(--color-brand-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
          >
            Evaluar punto s₁
          </button>
          <button
            type="button"
            onClick={handleSuggestClick}
            className="rounded-lg border border-[var(--ctrl-geometric)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ctrl-geometric)] transition-colors hover:bg-cyan-50"
          >
            Sugerir punto válido sobre el L.R.
          </button>
        </div>
      </form>

      {evaluation && (
        <div className="space-y-2.5">
          <div className="overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-3.5 py-2">
            <KatexFormula
              displayMode
              expression={`s_1 = ${formatComplexLatex(evaluation.s1, decimals)}, \\qquad \\sum \\varphi_z - \\sum \\varphi_p = ${formatLatexNumber(evaluation.angleSumDeg, decimals)}^\\circ`}
            />
          </div>

          {/* Desglose de ángulos individuales */}
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {evaluation.vectors.map((vec, idx) => (
              <span
                key={`r6-ang-${idx}`}
                className="rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[var(--on-surface)]"
              >
                {vec.isZero ? 'φ_z' : 'φ_p'}
                {idx + 1} ({formatComplexPlain(vec.from, decimals)}) ={' '}
                {formatNumberPlainEs(vec.angleDeg, decimals)}°
                {vec.multiplicity && vec.multiplicity > 1 ? ` (×${vec.multiplicity})` : ''}
              </span>
            ))}
          </div>

          {evaluation.belongsToLocus && evaluation.kByMagnitude !== undefined ? (
            <div
              data-testpoint-status="on-locus"
              className="space-y-2 rounded-lg border border-emerald-300 bg-emerald-50/75 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-emerald-950">
                  Pertenece al LGR — Cumple la condición de ángulo (±180°(2k+1))
                </p>
                <span className="rounded bg-emerald-200/80 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-950">
                  {evaluation.mode === 'suggested' ? 'Punto sugerido' : 'Prueba libre'}
                </span>
              </div>
              <div className="overflow-x-auto rounded-md bg-[var(--surface-card)] px-3 py-1.5">
                <KatexFormula
                  displayMode
                  expression={`|G(s_1)H(s_1)| = 1 \\;\\Longrightarrow\\; K = ${formatLatexNumber(evaluation.kByMagnitude, decimals)}`}
                />
              </div>
              {onApplyGainK && (
                <button
                  type="button"
                  onClick={() => onApplyGainK(evaluation.kByMagnitude!)}
                  className="rounded-lg border border-emerald-400 bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-emerald-950 transition-colors hover:bg-emerald-100"
                >
                  Usar K = {formatNumberPlainEs(evaluation.kByMagnitude, decimals)} en el deslizador
                </button>
              )}
            </div>
          ) : (
            <div
              role="alert"
              data-testpoint-status="outside-locus"
              className="space-y-1.5 rounded-lg border-2 border-red-300 bg-red-50/85 p-3 text-red-950"
            >
              <p className="text-xs font-bold">
                El punto s₁ = {formatComplexPlain(evaluation.s1, decimals)} no pertenece al Lugar
                Geométrico de las Raíces
              </p>
              <p className="text-xs leading-relaxed text-red-900">
                La suma angular arroja{' '}
                <strong>{formatNumberPlainEs(evaluation.angleSumDeg, decimals)}°</strong> ≠
                ±180°(2k+1). Conforme a la Regla 6 (RF-18, CU-09 FE-01), el{' '}
                <strong>cálculo de K queda bloqueado</strong> hasta elegir un punto perteneciente al
                L.R.
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
