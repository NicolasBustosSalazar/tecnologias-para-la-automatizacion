import { useId, useMemo, useRef, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { HelpTrigger } from '../../../../components/help/HelpTrigger';
import { KatexFormula } from '../../../../components/math/KatexFormula';
import { exportChartAsPng, exportChartAsSvg } from '../../../../core/export/chartExport';
import type { HalfLineInterval, RouthResult } from '../../../../core/math/types';

export interface KHalfLinesChartProps {
  halfLines: readonly HalfLineInterval[];
  kStabilityRange?: RouthResult['kStabilityRange'];
  minInstabilityRange?: RouthResult['minInstabilityRange'];
  currentK?: number;
  decimals?: 2 | 3;
  title?: string;
}

const VIEW_WIDTH = 640;
const MARGIN = { top: 30, right: 32, bottom: 42, left: 32 } as const;
const LANE_HEIGHT = 38;
const PLOT_WIDTH = VIEW_WIDTH - MARGIN.left - MARGIN.right;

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

function formatBoundPlain(
  from: number | '-inf',
  to: number | '+inf',
  decimals: 2 | 3
): string {
  if (from === '-inf' && to === '+inf') {
    return 'K ∈ ℝ';
  }
  if (from === '-inf') {
    return `K < ${formatNumberEs(to as number, decimals)}`;
  }
  if (to === '+inf') {
    return `K > ${formatNumberEs(from, decimals)}`;
  }
  return `${formatNumberEs(from, decimals)} < K < ${formatNumberEs(to, decimals)}`;
}

/**
 * Gráfico SVG reactivo y exportable (`data-export-chart="true"`) de semirrectas superpuestas
 * para intervalos de estabilidad y mínima inestabilidad en K, distinguiendo siempre el rango
 * analítico frente al dominio físico K > 0 (RF-13, SRS Sec. 2.3, CT-04, CT-06).
 */
export function KHalfLinesChart({
  halfLines,
  kStabilityRange,
  minInstabilityRange,
  currentK,
  decimals = 3,
  title = 'Gráfico de semirrectas para intervalos de K',
}: KHalfLinesChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const clipId = useId();
  const [exportStatus, setExportStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  const handleExportSvg = () => {
    const res = exportChartAsSvg(svgRef.current, title);
    setExportStatus(
      res.ok ? { kind: 'ok', text: `Exportado: ${res.filename}` } : { kind: 'err', text: res.error }
    );
  };

  const handleExportPng = async () => {
    const res = await exportChartAsPng(svgRef.current, title);
    setExportStatus(
      res.ok ? { kind: 'ok', text: `Exportado: ${res.filename}` } : { kind: 'err', text: res.error }
    );
  };

  const minSignChanges = useMemo(() => {
    const counts = halfLines
      .map((h) => h.signChangesInRegion)
      .filter((c): c is number => c !== undefined);
    return counts.length > 0 ? Math.min(...counts) : 0;
  }, [halfLines]);

  const { domain, criticalPoints } = useMemo(() => {
    const pts: number[] = [0];
    for (const h of halfLines) {
      if (h.from !== '-inf' && Number.isFinite(h.from)) {
        pts.push(h.from);
      }
      if (h.to !== '+inf' && Number.isFinite(h.to)) {
        pts.push(h.to);
      }
    }
    const sorted = [...pts].sort((a, b) => a - b);
    const dedup: number[] = [];
    for (const pt of sorted) {
      if (dedup.length === 0 || Math.abs(pt - dedup[dedup.length - 1]!) > 1e-6) {
        dedup.push(pt);
      }
    }

    const baseMin = dedup[0] ?? -10;
    const baseMax = dedup[dedup.length - 1] ?? 10;
    let lo = baseMin;
    let hi = baseMax;
    if (
      currentK !== undefined &&
      Number.isFinite(currentK) &&
      Math.abs(currentK) <= Math.max(20, Math.max(Math.abs(baseMin), Math.abs(baseMax)) * 2.5)
    ) {
      lo = Math.min(lo, currentK);
      hi = Math.max(hi, currentK);
    }
    const span = Math.max(4, hi - lo);
    const pad = span * 0.25;
    return {
      domain: [lo - pad, hi + pad] as [number, number],
      criticalPoints: dedup,
    };
  }, [halfLines, currentK]);

  const xScale = useMemo(
    () => scaleLinear().domain(domain).range([MARGIN.left, MARGIN.left + PLOT_WIDTH]),
    [domain]
  );

  const totalLanes = halfLines.length + 1; // Carril 0: restricción física K > 0 + regiones de la tabla
  const plotHeight = totalLanes * LANE_HEIGHT + 16;
  const viewHeight = MARGIN.top + plotHeight + MARGIN.bottom;
  const axisY = MARGIN.top + plotHeight;
  const xTicks = useMemo(() => xScale.ticks(6), [xScale]);

  const isAllUnstable = Boolean(minInstabilityRange);

  return (
    <section
      role="region"
      aria-label="Intervalos de K y gráfico de semirrectas"
      className="space-y-4 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--on-surface)]">
            Intervalos de ganancia K — Rango analítico vs. físico (K &gt; 0)
          </h3>
          <p className="mt-0.5 text-xs text-[var(--on-surface-muted)]">
            Comparación obligatoria entre las cotas algebraicas de la primera columna y la
            restricción física/conceptual K &gt; 0 (RF-13, SRS Sec. 2.3).
          </p>
        </div>
        <HelpTrigger topicId="rango-routh" align="right" />
      </div>

      {/* Contraste obligatorio Analítico vs. Físico (SRS Sec. 2.3) */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div
          className={`rounded-lg border p-3.5 ${
            isAllUnstable
              ? 'border-amber-300 bg-amber-50/80'
              : 'border-emerald-200 bg-emerald-50/60'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Rango analítico (algebraico)
          </p>
          <p className="mt-1 text-sm font-bold text-[var(--on-surface)]">
            {kStabilityRange?.analytical ?? 'Evaluado por regiones de K'}
          </p>
          {minInstabilityRange && (
            <p className="mt-1.5 text-xs font-semibold text-amber-950">
              Mínima inestabilidad analítica: {minInstabilityRange.analytical}
            </p>
          )}
        </div>

        <div
          className={`rounded-lg border p-3.5 ${
            isAllUnstable ||
            kStabilityRange?.physicalPositiveK.toLowerCase().includes('sin rango estable')
              ? 'border-red-300 bg-red-50/80'
              : 'border-blue-200 bg-blue-50/70'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Rango físico / conceptual (K &gt; 0)
          </p>
          <p className="mt-1 text-sm font-bold text-[var(--on-surface)]">
            {kStabilityRange?.physicalPositiveK ?? 'K > 0'}
          </p>
          {kStabilityRange?.kCritical !== undefined && (
            <p className="mt-1 text-xs font-semibold text-[var(--ctrl-gain)]">
              Ganancia crítica: K<sub>crit</sub> = {formatNumberEs(kStabilityRange.kCritical, decimals)}
            </p>
          )}
          {minInstabilityRange && (
            <p className="mt-1.5 text-xs font-medium text-red-900">
              En dominio físico (K &gt; 0) el sistema nunca es estable: presenta un mínimo de{' '}
              <strong>{minInstabilityRange.physicalMinRhpPoles} polos en SPD</strong>.
            </p>
          )}
        </div>
      </div>

      {/* Gráfico SVG de semirrectas superpuestas exportable (RF-13, RF-02) */}
      <div className="overflow-hidden rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] px-3 py-1.5 print:hidden">
          <span className="text-xs font-medium text-[var(--on-surface-muted)]">{title}</span>
          <div className="flex items-center gap-1.5">
            {exportStatus && (
              <span
                role={exportStatus.kind === 'err' ? 'alert' : 'status'}
                className={`text-[11px] font-medium ${
                  exportStatus.kind === 'err' ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {exportStatus.text}
              </span>
            )}
            <button
              type="button"
              onClick={handleExportSvg}
              aria-label={`Descargar ${title} en SVG`}
              className="rounded border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              SVG
            </button>
            <button
              type="button"
              onClick={() => void handleExportPng()}
              aria-label={`Descargar ${title} en PNG`}
              className="rounded border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              PNG
            </button>
          </div>
        </div>

        <svg
          ref={svgRef}
          data-export-chart="true"
          data-chart-title={title}
          role="img"
          aria-label={title}
          viewBox={`0 0 ${VIEW_WIDTH} ${viewHeight}`}
          width={VIEW_WIDTH}
          height={viewHeight}
          className="block h-auto w-full select-none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={MARGIN.left} y={MARGIN.top - 10} width={PLOT_WIDTH} height={plotHeight + 14} />
            </clipPath>
          </defs>

          <rect x={0} y={0} width={VIEW_WIDTH} height={viewHeight} fill="var(--surface-card)" />

          {/* Guías verticales en puntos críticos finitos */}
          <g clipPath={`url(#${clipId})`}>
            {criticalPoints.map((pt) => {
              const px = xScale(pt);
              const isZero = Math.abs(pt) <= 1e-6;
              return (
                <line
                  key={`crit-line-${pt}`}
                  x1={px}
                  y1={MARGIN.top - 4}
                  x2={px}
                  y2={axisY}
                  stroke={isZero ? 'var(--ctrl-gain)' : 'var(--surface-outline)'}
                  strokeWidth={isZero ? 1.5 : 1}
                  strokeDasharray="4 4"
                />
              );
            })}

            {/* Carril 0: Restricción física K > 0 */}
            {(() => {
              const y0 = MARGIN.top + 16;
              const xZero = Math.max(MARGIN.left, Math.min(MARGIN.left + PLOT_WIDTH, xScale(0)));
              const xEnd = MARGIN.left + PLOT_WIDTH - 4;
              return (
                <g data-halflines-element="physical-k">
                  <line
                    x1={xZero}
                    y1={y0}
                    x2={xEnd}
                    y2={y0}
                    stroke="var(--ctrl-gain)"
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                  <polygon
                    points={`${xEnd + 4},${y0} ${xEnd - 4},${y0 - 4} ${xEnd - 4},${y0 + 4}`}
                    fill="var(--ctrl-gain)"
                  />
                  <circle
                    cx={xZero}
                    cy={y0}
                    r={4.5}
                    fill="var(--surface-card)"
                    stroke="var(--ctrl-gain)"
                    strokeWidth={2}
                  />
                  <text
                    x={Math.min(xEnd - 135, xZero + 10)}
                    y={y0 - 8}
                    fontSize="11"
                    fontWeight="700"
                    fill="var(--ctrl-gain)"
                    className="ctrl-chart-label-halo"
                  >
                    Dominio físico: K &gt; 0
                  </text>
                </g>
              );
            })()}

            {/* Carriles de regiones obtenidas de la tabla de Routh */}
            {halfLines.map((interval, idx) => {
              const y = MARGIN.top + 16 + (idx + 1) * LANE_HEIGHT;
              const xLeft =
                interval.from === '-inf'
                  ? MARGIN.left + 6
                  : Math.max(MARGIN.left, Math.min(MARGIN.left + PLOT_WIDTH, xScale(interval.from)));
              const xRight =
                interval.to === '+inf'
                  ? MARGIN.left + PLOT_WIDTH - 6
                  : Math.max(MARGIN.left, Math.min(MARGIN.left + PLOT_WIDTH, xScale(interval.to)));

              const changes = interval.signChangesInRegion ?? 0;
              const isStable = changes === 0;
              const isMinInstability = !isStable && isAllUnstable && changes === minSignChanges;
              const strokeColor = isStable
                ? '#059669'
                : isMinInstability
                  ? '#d97706'
                  : '#dc2626';
              const tagText = isStable
                ? 'Estable (0 cambios)'
                : isMinInstability
                  ? `Mín. inestabilidad (${changes} ${changes === 1 ? 'cambio' : 'cambios'})`
                  : `Inestable (${changes} ${changes === 1 ? 'cambio' : 'cambios'})`;

              const labelX = Math.max(
                MARGIN.left + 8,
                Math.min(MARGIN.left + PLOT_WIDTH - 210, (xLeft + xRight) / 2 - 70)
              );

              return (
                <g key={`hl-lane-${idx}`} data-halflines-element="interval">
                  <line
                    x1={xLeft}
                    y1={y}
                    x2={xRight}
                    y2={y}
                    stroke={strokeColor}
                    strokeWidth={5}
                    strokeLinecap="round"
                  />
                  {interval.from === '-inf' ? (
                    <polygon
                      points={`${xLeft - 5},${y} ${xLeft + 3},${y - 4.5} ${xLeft + 3},${y + 4.5}`}
                      fill={strokeColor}
                    />
                  ) : (
                    <circle
                      cx={xLeft}
                      cy={y}
                      r={4.5}
                      fill={interval.inclusiveFrom ? strokeColor : 'var(--surface-card)'}
                      stroke={strokeColor}
                      strokeWidth={2}
                    />
                  )}
                  {interval.to === '+inf' ? (
                    <polygon
                      points={`${xRight + 5},${y} ${xRight - 3},${y - 4.5} ${xRight - 3},${y + 4.5}`}
                      fill={strokeColor}
                    />
                  ) : (
                    <circle
                      cx={xRight}
                      cy={y}
                      r={4.5}
                      fill={interval.inclusiveTo ? strokeColor : 'var(--surface-card)'}
                      stroke={strokeColor}
                      strokeWidth={2}
                    />
                  )}
                  <text
                    x={labelX}
                    y={y - 9}
                    fontSize="10.5"
                    fontWeight="600"
                    fill={strokeColor}
                    className="ctrl-chart-label-halo"
                  >
                    {formatBoundPlain(interval.from, interval.to, decimals)} · {tagText}
                  </text>
                </g>
              );
            })}

            {/* Marcador de ganancia K actual del estado global */}
            {currentK !== undefined &&
              Number.isFinite(currentK) &&
              currentK >= domain[0] &&
              currentK <= domain[1] && (
                <g data-halflines-element="current-k">
                  <line
                    x1={xScale(currentK)}
                    y1={MARGIN.top - 4}
                    x2={xScale(currentK)}
                    y2={axisY}
                    stroke="var(--ctrl-gain)"
                    strokeWidth={1.75}
                  />
                  <circle cx={xScale(currentK)} cy={axisY} r={4} fill="var(--ctrl-gain)" />
                </g>
              )}
          </g>

          {/* Eje real principal de K */}
          <line
            x1={MARGIN.left}
            y1={axisY}
            x2={MARGIN.left + PLOT_WIDTH}
            y2={axisY}
            stroke="var(--on-surface-muted)"
            strokeWidth={1.5}
          />
          {xTicks.map((tick) => {
            const px = xScale(tick);
            return (
              <g key={`k-tick-${tick}`}>
                <line
                  x1={px}
                  y1={axisY}
                  x2={px}
                  y2={axisY + 5}
                  stroke="var(--on-surface-muted)"
                  strokeWidth={1.2}
                />
                <text
                  x={px}
                  y={axisY + 18}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="var(--on-surface-muted)"
                >
                  {formatNumberEs(tick, decimals)}
                </text>
              </g>
            );
          })}
          <text
            x={MARGIN.left + PLOT_WIDTH}
            y={axisY + 34}
            textAnchor="end"
            fontSize="11"
            fontWeight="700"
            fill="var(--ctrl-gain)"
          >
            Eje de ganancia K
            {currentK !== undefined && Number.isFinite(currentK)
              ? ` (K activo = ${formatNumberEs(currentK, decimals)})`
              : ''}
          </text>
        </svg>

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-[11px] text-[var(--on-surface-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-[var(--ctrl-gain)]" />
            Dominio físico (K &gt; 0)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-emerald-600" />
            Estable (0 cambios)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-amber-600" />
            Mínima inestabilidad analítica
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-red-600" />
            Región inestable
          </span>
        </div>
      </div>

      {/* Resumen tabular de regiones en KaTeX */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {halfLines.map((h, idx) => (
          <div
            key={`region-card-${idx}`}
            className="rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-xs"
          >
            <div className="overflow-x-auto">
              <KatexFormula expression={h.conditionLatex} />
            </div>
            <p className="mt-1 text-[11px] text-[var(--on-surface-muted)]">
              {h.signChangesInRegion === 0
                ? '0 cambios · Estable'
                : h.signChangesInRegion === 1
                  ? '1 cambio de signo (1 polo SPD)'
                  : `${h.signChangesInRegion} cambios de signo (${h.signChangesInRegion} polos SPD)`}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
