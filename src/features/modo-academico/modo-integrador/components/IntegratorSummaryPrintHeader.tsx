import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { formatNumberPlainEs } from '../../../../core/math/routh/tableBuilder';
import type { InputSignalType } from '../../../../core/math/types';

export interface IntegratorSummaryData {
  projectName: string;
  sourcePresetId?: string;
  order: number;
  gainK: number;
  hasSymbolicK: boolean;
  inputSignal: InputSignalType;
  gLatex?: string;
  hLatex?: string;
  closedLoopPLatex?: string;
  characteristicPolyLatex?: string;
  routhVerdictLabel: string;
  kStabilityAnalytical?: string;
  kStabilityPhysical?: string;
  lgrSummaryLabel: string;
  lgrCentroid?: number;
  lgrBreakaway?: { s: number; k: number };
  lgrJwCrossing?: { omega: number; kCrit: number };
  transientModeLabel?: string;
  isStable?: boolean;
  yFinal?: number;
  wn?: number;
  zeta?: number;
  regime?: string;
  tr?: number;
  tc?: number;
  tp?: number;
  spPercent?: number;
  ts5?: number;
  ts2?: number;
  ts1?: number;
}

export interface IntegratorExportFeedback {
  kind: 'success' | 'error';
  text: string;
}

export interface IntegratorSummaryPrintHeaderProps {
  summary: IntegratorSummaryData;
  decimals: 2 | 3;
  showAllSteps: boolean;
  onExportCtrlProj: () => void;
  onPrintPdf: () => void;
  onToggleShowAllSteps: () => void;
  exportFeedback: IntegratorExportFeedback | null;
  onDismissFeedback: () => void;
}

/**
 * Cabecera institucional y cuadro resumen ejecutivo del Modo Integrador (RF-25, RF-02, CU-12).
 * Visible en pantalla como tablero consolidado con acciones de exportación (.ctrlproj y PDF)
 * y optimizado para impresión limpia vía `@media print`.
 */
export function IntegratorSummaryPrintHeader({
  summary,
  decimals,
  showAllSteps,
  onExportCtrlProj,
  onPrintPdf,
  onToggleShowAllSteps,
  exportFeedback,
  onDismissFeedback,
}: IntegratorSummaryPrintHeaderProps) {
  const inputLabel =
    summary.inputSignal === 'step' ? 'Escalón unitario 1(t)' : 'Impulso unitario δ(t)';

  return (
    <section
      role="region"
      aria-label="Resumen ejecutivo del Modo Integrador"
      data-integrator-print-header="true"
      className="integrator-print-card rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-5 shadow-xs print:rounded-none print:border-slate-300 print:p-4 print:shadow-none"
    >
      {/* Cabecera institucional + acciones de exportación */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--surface-outline-subtle)] pb-4 print:border-slate-300">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--on-surface-muted)] print:text-slate-700">
            Tecnologías para la Automatización (ex Teoría de Control)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-[var(--on-surface)] print:text-black">
              {summary.projectName}
            </h2>
            {summary.sourcePresetId && (
              <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-brand-primary)] print:border print:border-slate-300 print:bg-white print:text-black">
                {summary.sourcePresetId}
              </span>
            )}
            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-[var(--ctrl-temporal)] print:border print:border-slate-300 print:bg-white print:text-black">
              Modo Integrador · RF-25
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-[var(--on-surface-muted)] print:text-slate-700">
            <span>
              Orden: <strong className="font-mono text-[var(--on-surface)]">n = {summary.order}</strong>
            </span>
            {summary.hasSymbolicK && (
              <span>
                Ganancia activa:{' '}
                <strong className="font-mono text-[var(--ctrl-gain)]">
                  K = {formatNumberPlainEs(summary.gainK, decimals)}
                </strong>
              </span>
            )}
            <span>
              Entrada: <strong className="text-[var(--on-surface)]">{inputLabel}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={onExportCtrlProj}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
          >
            Exportar proyecto (.ctrlproj)
          </button>
          <button
            type="button"
            onClick={onPrintPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brand-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
          >
            Imprimir resumen PDF
          </button>
          <button
            type="button"
            onClick={onToggleShowAllSteps}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-[var(--color-brand-primary)] transition-colors hover:bg-blue-100/80"
          >
            {showAllSteps ? 'Vista paso a paso' : 'Expandir 6 etapas'}
          </button>
          <HelpTrigger topicId="modo-integrador" align="right" />
        </div>
      </div>

      {!showAllSteps && (
        <p className="mt-2.5 text-[11px] text-[var(--on-surface-muted)] print:hidden">
          Para incluir el desarrollo completo de las 6 etapas en la impresión PDF, activá{' '}
          <strong>«Ver todo desarrollado»</strong> antes de imprimir. Esta tabla resumen se incluye
          siempre en la cabecera imprimible.
        </p>
      )}

      {exportFeedback && (
        <div
          role={exportFeedback.kind === 'error' ? 'alert' : 'status'}
          className={`mt-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium print:hidden ${
            exportFeedback.kind === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span>{exportFeedback.text}</span>
          <button
            type="button"
            onClick={onDismissFeedback}
            aria-label="Cerrar notificación de exportación"
            className="rounded px-1.5 py-0.5 text-xs opacity-75 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      {/* Tabla resumen consolidada de las 6 etapas (pantalla + @media print) */}
      <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--surface-outline-subtle)] print:overflow-visible print:border-slate-300">
        <table className="w-full min-w-[34rem] border-collapse text-left text-xs print:min-w-0">
          <thead className="bg-[var(--surface-subtle)] text-[var(--on-surface-muted)] print:bg-slate-100 print:text-black">
            <tr>
              <th scope="col" className="w-48 px-3 py-2 font-semibold">
                Etapa del flujo TP8
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Resultados consolidados del sistema activo
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--surface-outline-subtle)] print:divide-slate-300">
            <tr>
              <th scope="row" className="px-3 py-2 font-semibold text-[var(--on-surface)]">
                1. Bloques (RF-06 · RF-07)
              </th>
              <td className="px-3 py-2">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  {summary.gLatex && <KatexFormula expression={summary.gLatex} />}
                  {summary.hLatex && <KatexFormula expression={summary.hLatex} />}
                </div>
              </td>
            </tr>

            <tr>
              <th scope="row" className="px-3 py-2 font-semibold text-[var(--on-surface)]">
                2. Radiografía (RF-04)
              </th>
              <td className="px-3 py-2">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  {summary.closedLoopPLatex && <KatexFormula expression={summary.closedLoopPLatex} />}
                  {summary.characteristicPolyLatex && (
                    <KatexFormula expression={summary.characteristicPolyLatex} />
                  )}
                </div>
              </td>
            </tr>

            <tr>
              <th scope="row" className="px-3 py-2 font-semibold text-[var(--on-surface)]">
                3. Estabilidad Routh (RF-12..15)
              </th>
              <td className="px-3 py-2 text-[var(--on-surface)]">
                <span className="font-semibold">{summary.routhVerdictLabel}</span>
                {summary.kStabilityAnalytical && (
                  <span className="ml-2 text-[var(--on-surface-muted)]">
                    · Analítico:{' '}
                    <span className="font-mono text-[var(--on-surface)]">
                      {summary.kStabilityAnalytical}
                    </span>
                  </span>
                )}
                {summary.kStabilityPhysical && (
                  <span className="ml-2 text-[var(--on-surface-muted)]">
                    · Físico:{' '}
                    <span className="font-mono text-[var(--ctrl-gain)]">
                      {summary.kStabilityPhysical}
                    </span>
                  </span>
                )}
              </td>
            </tr>

            <tr>
              <th scope="row" className="px-3 py-2 font-semibold text-[var(--on-surface)]">
                4. Lugar de las Raíces (RF-16..20)
              </th>
              <td className="px-3 py-2 text-[var(--on-surface)]">
                <span>{summary.lgrSummaryLabel}</span>
                {summary.lgrCentroid !== undefined && (
                  <span className="ml-2 font-mono text-[var(--ctrl-geometric)]">
                    · σₐ = {formatNumberPlainEs(summary.lgrCentroid, decimals)}
                  </span>
                )}
                {summary.lgrBreakaway && (
                  <span className="ml-2 font-mono text-[var(--ctrl-characteristic)]">
                    · Ruptura: s = {formatNumberPlainEs(summary.lgrBreakaway.s, decimals)} (K ={' '}
                    {formatNumberPlainEs(summary.lgrBreakaway.k, decimals)})
                  </span>
                )}
                {summary.lgrJwCrossing && (
                  <span className="ml-2 font-mono text-[var(--ctrl-pole-complex-label)]">
                    · Cruce jω: ±j{formatNumberPlainEs(summary.lgrJwCrossing.omega, decimals)} (K_crit ={' '}
                    {formatNumberPlainEs(summary.lgrJwCrossing.kCrit, decimals)})
                  </span>
                )}
              </td>
            </tr>

            <tr>
              <th scope="row" className="px-3 py-2 font-semibold text-[var(--on-surface)]">
                5. Parámetros Dinámicos (RF-21 · RF-23)
              </th>
              <td className="px-3 py-2 text-[var(--on-surface)]">
                {summary.wn !== undefined && summary.zeta !== undefined ? (
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span className="font-mono font-semibold text-[var(--ctrl-geometric)]">
                      ωₙ = {formatNumberPlainEs(summary.wn, decimals)} rad/s
                    </span>
                    <span className="font-mono font-semibold text-[var(--ctrl-geometric)]">
                      ζ = {formatNumberPlainEs(summary.zeta, decimals)}
                    </span>
                    {summary.regime && <span>· {summary.regime}</span>}
                    {summary.transientModeLabel && (
                      <span className="text-[var(--on-surface-muted)]">
                        ({summary.transientModeLabel})
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-[var(--on-surface-muted)]">
                    {summary.transientModeLabel ?? 'Evaluación directa de orden n'}
                  </span>
                )}
              </td>
            </tr>

            <tr>
              <th scope="row" className="px-3 py-2 font-semibold text-[var(--on-surface)]">
                6. Respuesta y(t) (RF-11 · RF-22)
              </th>
              <td className="px-3 py-2 text-[var(--on-surface)]">
                {summary.isStable && summary.yFinal !== undefined ? (
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono">
                    <span className="font-semibold text-[var(--ctrl-gain)]">
                      y(∞) = {formatNumberPlainEs(summary.yFinal, decimals)}
                    </span>
                    {summary.tr !== undefined && (
                      <span>tᵣ = {formatNumberPlainEs(summary.tr, decimals)} s</span>
                    )}
                    {summary.tc !== undefined && (
                      <span>t_c = {formatNumberPlainEs(summary.tc, decimals)} s</span>
                    )}
                    {summary.tp !== undefined && (
                      <span>tₚ = {formatNumberPlainEs(summary.tp, decimals)} s</span>
                    )}
                    {summary.spPercent !== undefined && (
                      <span className="font-semibold text-[var(--ctrl-temporal)]">
                        S_p% = {formatNumberPlainEs(summary.spPercent, decimals)}%
                      </span>
                    )}
                    {summary.ts5 !== undefined && (
                      <span>t_s5% = {formatNumberPlainEs(summary.ts5, decimals)} s</span>
                    )}
                    {summary.ts2 !== undefined && (
                      <span>t_s2% = {formatNumberPlainEs(summary.ts2, decimals)} s</span>
                    )}
                    {summary.ts1 !== undefined && (
                      <span>t_s1% = {formatNumberPlainEs(summary.ts1, decimals)} s</span>
                    )}
                  </span>
                ) : (
                  <span className="text-red-800">
                    Sistema no asintóticamente estable en el punto de operación actual (TVF y bandas
                    no aplicables).
                  </span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-3 hidden border-t border-slate-200 pt-2 text-[10px] text-slate-600 print:block">
        Resumen generado en Modo Integrador (RF-25, CU-12) conforme a las convenciones de cátedra
        (SRS Sec. 2.1 y 2.2 · precisión interna IEEE-754 float64 según RNF-02).
      </p>
    </section>
  );
}
