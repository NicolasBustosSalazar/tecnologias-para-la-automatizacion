import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { exportChartAsPng, exportChartAsSvg } from '../../core/export/chartExport';
import { ChartLegendBar, type TimeResponseLegendKey } from './ChartLegendBar';

export interface TimeSample {
  t: number;
  y: number;
}

export interface SettlingBandSpec {
  percent: number;
  label?: string;
}

export interface TimeMarkerSpec {
  id: string;
  t: number;
  y: number;
  label: string;
}

export interface TimeResponseChartProps {
  title?: string;
  samples: readonly TimeSample[];
  referenceValue?: number;
  yFinal?: number;
  settlingBands?: readonly SettlingBandSpec[];
  markers?: readonly TimeMarkerSpec[];
  animatable?: boolean;
  animationDurationMs?: number;
  decimals?: 2 | 3;
  legendItems?: readonly TimeResponseLegendKey[];
  legendNote?: string;
  className?: string;
}

const VIEW_WIDTH = 640;
const VIEW_HEIGHT = 340;
const MARGIN = { top: 24, right: 28, bottom: 44, left: 56 } as const;
const PLOT_WIDTH = VIEW_WIDTH - MARGIN.left - MARGIN.right;
const PLOT_HEIGHT = VIEW_HEIGHT - MARGIN.top - MARGIN.bottom;

function formatTickEs(value: number, decimals: 2 | 3): string {
  if (!Number.isFinite(value) || Math.abs(value) <= 1e-10) {
    return '0';
  }
  const rounded = Number(value.toFixed(decimals));
  if (Math.abs(rounded - Math.round(rounded)) <= 1e-9) {
    return String(Math.round(rounded));
  }
  return rounded.toFixed(decimals).replace(/0+$/, '').replace('.', ',');
}

function buildCurvePath(
  samples: readonly TimeSample[],
  xScale: (t: number) => number,
  yScale: (y: number) => number
): string {
  if (samples.length === 0) {
    return '';
  }
  return samples
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(pt.t).toFixed(2)} ${yScale(pt.y).toFixed(2)}`)
    .join(' ');
}

/**
 * Gráfico SVG reactivo reutilizable de respuesta temporal y(t) (ADR-002, SRS Sec. 2.1 y 2.2,
 * RF-02, RF-05, RF-11, RF-20, RF-22). Soporta animación con requestAnimationFrame y bandas referidas a y(∞).
 */
export function TimeResponseChart({
  title = 'Respuesta temporal y(t)',
  samples,
  referenceValue,
  yFinal,
  settlingBands = [],
  markers = [],
  animatable = false,
  animationDurationMs = 2200,
  decimals = 2,
  legendItems,
  legendNote,
  className,
}: TimeResponseChartProps) {
  const rawId = useId();
  const clipId = `timeresp-clip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [exportStatus, setExportStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  const validSamples = useMemo(
    () => samples.filter((pt) => Number.isFinite(pt.t) && Number.isFinite(pt.y)),
    [samples]
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(1);
  const progressRef = useRef(1);

  useEffect(() => {
    if (!isPlaying || validSamples.length < 2) {
      return;
    }

    let rafId = 0;
    const duration = Math.max(200, animationDurationMs);
    const startProgress = progressRef.current >= 1 ? 0 : progressRef.current;
    const startTime = performance.now() - startProgress * duration;

    const tick = (now: number) => {
      const next = Math.min(1, (now - startTime) / duration);
      progressRef.current = next;
      setProgress(next);
      if (next < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setIsPlaying(false);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, animationDurationMs, validSamples.length]);

  const finiteYFinal = yFinal !== undefined && Number.isFinite(yFinal) ? yFinal : undefined;
  const finiteReference =
    referenceValue !== undefined && Number.isFinite(referenceValue) ? referenceValue : undefined;

  const { tDomain, yDomain } = useMemo(() => {
    if (validSamples.length === 0) {
      return {
        tDomain: [0, 10] as [number, number],
        yDomain: [0, 1.5] as [number, number],
      };
    }

    const tMin = Math.min(...validSamples.map((pt) => pt.t));
    const tMax = Math.max(...validSamples.map((pt) => pt.t));
    const ys = validSamples.map((pt) => pt.y);
    if (finiteYFinal !== undefined) {
      ys.push(finiteYFinal);
      for (const band of settlingBands) {
        if (Number.isFinite(band.percent) && band.percent > 0) {
          ys.push(finiteYFinal * (1 + band.percent / 100));
          ys.push(finiteYFinal * (1 - band.percent / 100));
        }
      }
    }
    if (finiteReference !== undefined) {
      ys.push(finiteReference);
    }

    const rawYMin = Math.min(0, ...ys);
    const rawYMax = Math.max(...ys);
    const ySpan = Math.max(0.5, rawYMax - rawYMin);
    const yPad = ySpan * 0.14;

    return {
      tDomain: [tMin, tMax > tMin ? tMax : tMin + 1] as [number, number],
      yDomain: [rawYMin - yPad * 0.5, rawYMax + yPad] as [number, number],
    };
  }, [validSamples, finiteYFinal, finiteReference, settlingBands]);

  const xScale = useMemo(
    () => scaleLinear().domain(tDomain).range([MARGIN.left, MARGIN.left + PLOT_WIDTH]),
    [tDomain]
  );
  const yScale = useMemo(
    () => scaleLinear().domain(yDomain).range([MARGIN.top + PLOT_HEIGHT, MARGIN.top]),
    [yDomain]
  );

  const xTicks = useMemo(() => xScale.ticks(6), [xScale]);
  const yTicks = useMemo(() => yScale.ticks(6), [yScale]);

  const visibleSamples = useMemo(() => {
    if (!animatable || progress >= 1) {
      return validSamples;
    }
    const count = Math.max(1, Math.round(validSamples.length * progress));
    return validSamples.slice(0, count);
  }, [animatable, progress, validSamples]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (progressRef.current >= 1) {
      progressRef.current = 0;
      setProgress(0);
    }
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    progressRef.current = 1;
    setProgress(1);
  };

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

  if (validSamples.length === 0) {
    return (
      <div className={`space-y-2.5 ${className ?? ''}`}>
        <div className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/70 p-6 text-center text-sm text-[var(--on-surface-muted)]">
          No hay datos válidos para graficar la respuesta temporal y(t).
        </div>
        <ChartLegendBar variant="time-response" timeItems={legendItems} note={legendNote} />
      </div>
    );
  }

  const curvePath = buildCurvePath(visibleSamples, xScale, yScale);
  const zeroYPixel = yScale(0);

  return (
    <div className={`space-y-2.5 ${className ?? ''}`}>
      {animatable && (
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="rounded-lg bg-[var(--color-brand-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
            >
              {isPlaying ? 'Pausar' : 'Reproducir'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              Reiniciar
            </button>
          </div>
          <span className="font-mono text-xs text-[var(--on-surface-muted)]">
            Avance: {Math.round(progress * 100)}%
          </span>
        </div>
      )}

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
          role="img"
          aria-label={title}
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          width={VIEW_WIDTH}
          height={VIEW_HEIGHT}
          className="block h-auto w-full select-none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={MARGIN.left} y={MARGIN.top} width={PLOT_WIDTH} height={PLOT_HEIGHT} />
            </clipPath>
          </defs>

          <rect x={0} y={0} width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="var(--surface-card)" />

          {/* Grilla */}
          <g stroke="var(--surface-outline-subtle)" strokeWidth={1}>
            {xTicks.map((tick) => {
              const px = xScale(tick);
              return (
                <line
                  key={`tgx-${tick}`}
                  x1={px}
                  y1={MARGIN.top}
                  x2={px}
                  y2={MARGIN.top + PLOT_HEIGHT}
                />
              );
            })}
            {yTicks.map((tick) => {
              const py = yScale(tick);
              return (
                <line
                  key={`tgy-${tick}`}
                  x1={MARGIN.left}
                  y1={py}
                  x2={MARGIN.left + PLOT_WIDTH}
                  y2={py}
                />
              );
            })}
          </g>

          <rect
            x={MARGIN.left}
            y={MARGIN.top}
            width={PLOT_WIDTH}
            height={PLOT_HEIGHT}
            fill="none"
            stroke="var(--surface-outline)"
            strokeWidth={1.2}
          />

          <g clipPath={`url(#${clipId})`}>
            {/* Eje y = 0 */}
            {zeroYPixel >= MARGIN.top && zeroYPixel <= MARGIN.top + PLOT_HEIGHT && (
              <line
                x1={MARGIN.left}
                y1={zeroYPixel}
                x2={MARGIN.left + PLOT_WIDTH}
                y2={zeroYPixel}
                stroke="var(--on-surface-muted)"
                strokeWidth={1.3}
              />
            )}

            {/* Bandas de establecimiento centradas en y(∞) (SRS Sec. 2.1 y 2.2) */}
            {finiteYFinal !== undefined &&
              settlingBands.map((band, idx) => {
                if (!Number.isFinite(band.percent) || band.percent <= 0) {
                  return null;
                }
                const delta = Math.abs(finiteYFinal) * (band.percent / 100);
                const topVal = finiteYFinal + delta;
                const botVal = finiteYFinal - delta;
                const yTop = yScale(topVal);
                const yBot = yScale(botVal);
                return (
                  <g key={`band-${band.percent}-${idx}`} data-time-element="settling-band">
                    <rect
                      x={MARGIN.left}
                      y={Math.min(yTop, yBot)}
                      width={PLOT_WIDTH}
                      height={Math.abs(yBot - yTop)}
                      fill="var(--ctrl-temporal)"
                      opacity={0.09}
                    />
                    <line
                      x1={MARGIN.left}
                      y1={yTop}
                      x2={MARGIN.left + PLOT_WIDTH}
                      y2={yTop}
                      stroke="var(--ctrl-temporal)"
                      strokeWidth={1}
                      strokeDasharray="3 3"
                      opacity={0.75}
                    />
                    <line
                      x1={MARGIN.left}
                      y1={yBot}
                      x2={MARGIN.left + PLOT_WIDTH}
                      y2={yBot}
                      stroke="var(--ctrl-temporal)"
                      strokeWidth={1}
                      strokeDasharray="3 3"
                      opacity={0.75}
                    />
                  </g>
                );
              })}

            {/* Referencia r(t) */}
            {finiteReference !== undefined && (
              <line
                data-time-element="reference-r"
                x1={MARGIN.left}
                y1={yScale(finiteReference)}
                x2={MARGIN.left + PLOT_WIDTH}
                y2={yScale(finiteReference)}
                stroke="var(--ctrl-input-pole)"
                strokeWidth={1.6}
                strokeDasharray="4 3"
              />
            )}

            {/* Valor final y(∞) = P(0) */}
            {finiteYFinal !== undefined && (
              <g data-time-element="final-value">
                <line
                  x1={MARGIN.left}
                  y1={yScale(finiteYFinal)}
                  x2={MARGIN.left + PLOT_WIDTH}
                  y2={yScale(finiteYFinal)}
                  stroke="var(--ctrl-gain)"
                  strokeWidth={1.8}
                  strokeDasharray="6 3 1.5 3"
                />
                <text
                  x={MARGIN.left + PLOT_WIDTH - 6}
                  y={yScale(finiteYFinal) - 6}
                  fill="var(--ctrl-gain)"
                  fontSize="10.5"
                  fontWeight="700"
                  textAnchor="end"
                >
                  y(∞) = {formatTickEs(finiteYFinal, decimals)}
                </text>
              </g>
            )}

            {/* Curva principal y(t) */}
            {curvePath && (
              <path
                data-time-element="curve-y"
                d={curvePath}
                fill="none"
                stroke="var(--ctrl-temporal)"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Marcadores temporales (t_r, t_c, t_p, S_p, t_s) con anti-solapamiento de etiquetas */}
            {(() => {
              const placed: Array<{ x: number; y: number }> = [];
              const positioned = markers
                .filter((marker) => Number.isFinite(marker.t) && Number.isFinite(marker.y))
                .map((marker) => ({
                  marker,
                  mx: xScale(marker.t),
                  my: yScale(marker.y),
                }))
                .sort((a, b) => a.mx - b.mx);

              return positioned.map(({ marker, mx, my }) => {
                const nearRight = mx > MARGIN.left + PLOT_WIDTH - 68;
                const labelX = nearRight ? mx - 6 : mx + 5;
                let labelY = Math.max(MARGIN.top + 14, my - 8);
                for (let attempt = 0; attempt < 5; attempt += 1) {
                  const collides = placed.some(
                    (prev) => Math.abs(prev.x - labelX) < 58 && Math.abs(prev.y - labelY) < 15
                  );
                  if (!collides) {
                    break;
                  }
                  const raised = labelY - 16;
                  labelY =
                    raised >= MARGIN.top + 14
                      ? raised
                      : Math.min(MARGIN.top + PLOT_HEIGHT - 8, my + 18 + attempt * 15);
                }
                placed.push({ x: labelX, y: labelY });

                return (
                  <g key={marker.id} data-time-element="marker">
                    <line
                      x1={mx}
                      y1={my}
                      x2={mx}
                      y2={MARGIN.top + PLOT_HEIGHT}
                      stroke="var(--ctrl-geometric)"
                      strokeWidth={1.4}
                      strokeDasharray="3 2.5"
                    />
                    <circle
                      cx={mx}
                      cy={my}
                      r={4}
                      fill="var(--ctrl-temporal)"
                      stroke="#ffffff"
                      strokeWidth={1.4}
                    />
                    <text
                      className="ctrl-chart-label-halo"
                      x={labelX}
                      y={labelY}
                      textAnchor={nearRight ? 'end' : 'start'}
                      fill="var(--ctrl-geometric)"
                      stroke="var(--surface-card)"
                      strokeWidth={3.5}
                      strokeLinejoin="round"
                      style={{ paintOrder: 'stroke fill' }}
                      fontSize="10.5"
                      fontWeight="700"
                    >
                      {marker.label}
                    </text>
                  </g>
                );
              });
            })()}
          </g>

          {/* Ticks eje t */}
          <g fill="var(--on-surface-muted)" fontSize="11" textAnchor="middle">
            {xTicks.map((tick) => (
              <text key={`ttx-${tick}`} x={xScale(tick)} y={MARGIN.top + PLOT_HEIGHT + 18}>
                {formatTickEs(tick, decimals)}
              </text>
            ))}
            <text
              x={MARGIN.left + PLOT_WIDTH / 2}
              y={VIEW_HEIGHT - 8}
              fill="var(--on-surface)"
              fontSize="12"
              fontWeight="600"
            >
              Tiempo t [s]
            </text>
          </g>

          {/* Ticks eje y(t) */}
          <g fill="var(--on-surface-muted)" fontSize="11" textAnchor="end">
            {yTicks.map((tick) => (
              <text key={`tty-${tick}`} x={MARGIN.left - 8} y={yScale(tick) + 4}>
                {formatTickEs(tick, decimals)}
              </text>
            ))}
            <text
              x={16}
              y={MARGIN.top + PLOT_HEIGHT / 2}
              fill="var(--on-surface)"
              fontSize="12"
              fontWeight="600"
              textAnchor="middle"
              transform={`rotate(-90 16 ${MARGIN.top + PLOT_HEIGHT / 2})`}
            >
              Salida y(t)
            </text>
          </g>
        </svg>
      </div>

      <ChartLegendBar variant="time-response" timeItems={legendItems} note={legendNote} />
    </div>
  );
}
