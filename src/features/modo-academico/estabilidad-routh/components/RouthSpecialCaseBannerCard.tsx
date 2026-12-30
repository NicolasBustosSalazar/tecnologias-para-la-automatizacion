import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import type { Complex, PoleOrZero, RouthSpecialCaseBanner } from '../../../../core/math/types';

export interface RouthSpecialCaseBannerCardProps {
  banner: RouthSpecialCaseBanner;
  variable?: 's' | 'r';
  decimals?: 2 | 3;
  occurrenceIndex?: number;
  totalOccurrences?: number;
}

function formatNumEs(value: number, decimals: 2 | 3): string {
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

function formatComplexEs(value: Complex, decimals: 2 | 3): string {
  const re = Math.abs(value.re) <= 1e-6 ? 0 : value.re;
  const im = Math.abs(value.im) <= 1e-6 ? 0 : value.im;
  if (im === 0) {
    return formatNumEs(re, decimals);
  }
  const imStr = formatNumEs(Math.abs(im), decimals);
  if (re === 0) {
    return `${im < 0 ? '−' : '+'}j${imStr}`;
  }
  return `${formatNumEs(re, decimals)} ${im >= 0 ? '+' : '−'} j${imStr}`;
}

function classifyRootChip(root: PoleOrZero): { label: string; className: string } {
  const isImagAxis = Math.abs(root.value.re) <= 1e-6;
  const isRhp = root.value.re > 1e-6;
  if (isRhp) {
    return {
      label: 'SPD (inestable)',
      className: 'border-red-300 bg-red-100 text-red-900',
    };
  }
  if (isImagAxis && root.multiplicity >= 2) {
    return {
      label: 'Eje jω repetido (inestable)',
      className: 'border-red-400 bg-red-100 text-red-950 font-semibold',
    };
  }
  if (isImagAxis) {
    return {
      label: 'Eje jω simple',
      className: 'border-purple-300 bg-purple-50 text-[var(--ctrl-pole-complex-label)]',
    };
  }
  return {
    label: 'SPI',
    className: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  };
}

/**
 * Cartel destacado obligatorio para los Casos Especiales de Routh (RF-14, SRS Sec. 2.3, Sec. 7, CU-08).
 * En el Caso 2 (fila completa de ceros) muestra siempre potencia de s, A(s), dA(s)/ds,
 * raíces con multiplicidad y conclusión de estabilidad sin depender de tooltips ni de la ayuda.
 */
export function RouthSpecialCaseBannerCard({
  banner,
  variable = 's',
  decimals = 3,
  occurrenceIndex,
  totalOccurrences,
}: RouthSpecialCaseBannerCardProps) {
  if (banner.type === 'first-col-zero') {
    return (
      <article
        role="note"
        data-routh-banner="first-col-zero"
        data-row-power={banner.rowPower}
        className="rounded-xl border-2 border-amber-300 bg-amber-50/90 p-4 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-amber-200 px-2 py-0.5 text-[11px] font-bold tracking-wide text-amber-950">
              <span className="uppercase">Caso especial 1</span> · ε → 0⁺
            </span>
            <h3 className="text-sm font-bold text-amber-950">
              Cero en la primera columna (fila {variable}
              <sup>{banner.rowPower}</sup>)
            </h3>
          </div>
          <HelpTrigger topicId="routh-caso-1" align="right" />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-amber-950">{banner.conclusion}</p>
      </article>
    );
  }

  const hasRepeatedJw = Boolean(
    banner.auxiliaryRoots?.some((r) => Math.abs(r.value.re) <= 1e-6 && r.multiplicity >= 2)
  );
  const hasRhp = Boolean(banner.auxiliaryRoots?.some((r) => r.value.re > 1e-6));
  const isCriticalUnstable = hasRepeatedJw || hasRhp;

  return (
    <article
      role="alert"
      data-routh-banner="all-zero-row"
      data-row-power={banner.rowPower}
      className={`rounded-xl border-2 p-4 shadow-xs ${
        isCriticalUnstable
          ? 'border-red-400 bg-red-50/90 text-red-950'
          : 'border-amber-400 bg-amber-50/90 text-amber-950'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                isCriticalUnstable ? 'bg-red-200 text-red-950' : 'bg-amber-200 text-amber-950'
              }`}
            >
              Fila {variable}
              <sup>{banner.rowPower}</sup>
            </span>
            {occurrenceIndex !== undefined && totalOccurrences !== undefined && totalOccurrences > 1 && (
              <span className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                Fila nula {occurrenceIndex} de {totalOccurrences}
              </span>
            )}
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                isCriticalUnstable ? 'bg-red-700 text-white' : 'bg-amber-700 text-white'
              }`}
            >
              {isCriticalUnstable ? 'Inestable' : 'Revisar multiplicidad'}
            </span>
          </div>
          <h3 className="text-base font-bold">Caso especial: fila completa de ceros</h3>
        </div>
        <HelpTrigger topicId="routh-caso-2" align="right" />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {banner.auxiliaryPolyLatex && (
          <div className="rounded-lg border border-black/10 bg-white/85 px-3 py-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              Ecuación auxiliar A({variable}) (desde fila {variable}
              <sup>{banner.rowPower + 1}</sup>)
            </p>
            <div className="mt-1 overflow-x-auto">
              <KatexFormula displayMode expression={banner.auxiliaryPolyLatex} />
            </div>
          </div>
        )}
        {banner.auxiliaryDerivLatex && (
          <div className="rounded-lg border border-black/10 bg-white/85 px-3 py-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              Derivada de reemplazo dA({variable})/d{variable}
            </p>
            <div className="mt-1 overflow-x-auto">
              <KatexFormula displayMode expression={banner.auxiliaryDerivLatex} />
            </div>
          </div>
        )}
      </div>

      {banner.auxiliaryRoots && banner.auxiliaryRoots.length > 0 && (
        <div className="mt-3 rounded-lg border border-black/10 bg-white/85 px-3 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Raíces de A({variable}) = 0 y multiplicidad
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {banner.auxiliaryRoots.map((root, idx) => {
              const chip = classifyRootChip(root);
              return (
                <span
                  key={`aux-root-${banner.rowPower}-${idx}`}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs ${chip.className}`}
                >
                  <span className="font-mono font-semibold">
                    {variable} = {formatComplexEs(root.value, decimals)}
                  </span>
                  <span className="rounded bg-white/80 px-1.5 py-0.5 text-[11px] font-bold">
                    r = {root.multiplicity}
                  </span>
                  <span className="text-[11px] opacity-90">{chip.label}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      <p className="mt-3 text-sm leading-relaxed font-medium">{banner.conclusion}</p>
      {!banner.conclusion.toLowerCase().includes('no garantiza estabilidad') && (
        <p className="mt-1 text-xs leading-relaxed opacity-90">
          Recordatorio de cátedra (RF-14): ante una fila completa de ceros, la ausencia de cambios
          de signo en la primera columna no garantiza estabilidad por sí sola.
        </p>
      )}
    </article>
  );
}
