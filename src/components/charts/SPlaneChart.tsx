import { useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import { scaleLinear } from 'd3-scale';
import { exportChartAsPng, exportChartAsSvg } from '../../core/export/chartExport';
import type { Complex, PoleOrZero } from '../../core/math/types';
import { ChartLegendBar, type SPlaneLegendKey } from './ChartLegendBar';

export interface SPlaneVector {
  from: Complex;
  to: Complex;
  label?: string;
  isZero?: boolean;
}

export interface SPlaneAsymptotes {
  centroid: number;
  anglesDeg: readonly number[];
}

export interface SPlaneRealSegment {
  from: number;
  to: number;
}

export interface SPlaneTestPoint {
  re: number;
  im: number;
  valid?: boolean;
  label?: string;
}

export interface SPlaneAngleArc {
  center: Complex;
  startAngleDeg: number;
  endAngleDeg: number;
  radiusPx?: number;
  label?: string;
}

export interface SPlaneBreakawayPoint {
  s: number;
  k: number;
  label?: string;
}

export interface SPlaneJwCrossing {
  omega: number;
  kCrit: number;
  label?: string;
}

export interface SPlaneChartProps {
  title?: string;
  poles?: readonly PoleOrZero[];
  zeros?: readonly PoleOrZero[];
  inputPoles?: readonly PoleOrZero[];
  closedLoopPoles?: readonly Complex[];
  vectors?: readonly SPlaneVector[];
  asymptotes?: SPlaneAsymptotes;
  realAxisSegments?: readonly SPlaneRealSegment[];
  breakawayPoints?: readonly SPlaneBreakawayPoint[];
  jwCrossings?: readonly SPlaneJwCrossing[];
  lociBranches?: readonly (readonly Complex[])[];
  highlightedSegment?: readonly Complex[];
  highlightedSegments?: readonly (readonly Complex[])[];
  testPoint?: SPlaneTestPoint;
  angleArcs?: readonly SPlaneAngleArc[];
  /** Desplazamiento de eje vertical en Re(s) = -shiftedAxisSigma (RF-15) */
  shiftedAxisSigma?: number;
  /** Sombreado de semiplano estable (SPI) e inestable (SPD) */
  showStabilityRegions?: boolean;
  xDomain?: readonly [number, number];
  yDomain?: readonly [number, number];
  decimals?: 2 | 3;
  legendItems?: readonly SPlaneLegendKey[];
  legendNote?: string;
  onPlaneClick?: (point: Complex) => void;
  className?: string;
}

const VIEW_WIDTH = 640;
const VIEW_HEIGHT = 400;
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

function isFiniteComplex(point: Complex): boolean {
  return Number.isFinite(point.re) && Number.isFinite(point.im);
}

function computeDomains(props: SPlaneChartProps): {
  xDomain: [number, number];
  yDomain: [number, number];
} {
  if (
    props.xDomain &&
    props.yDomain &&
    Number.isFinite(props.xDomain[0]) &&
    Number.isFinite(props.xDomain[1]) &&
    props.xDomain[1] > props.xDomain[0] &&
    Number.isFinite(props.yDomain[0]) &&
    Number.isFinite(props.yDomain[1]) &&
    props.yDomain[1] > props.yDomain[0]
  ) {
    return {
      xDomain: [props.xDomain[0], props.xDomain[1]],
      yDomain: [props.yDomain[0], props.yDomain[1]],
    };
  }

  const xs: number[] = [0];
  const ys: number[] = [0];

  const pushPoint = (p: Complex) => {
    if (isFiniteComplex(p)) {
      xs.push(p.re);
      ys.push(p.im);
    }
  };

  for (const item of props.poles ?? []) pushPoint(item.value);
  for (const item of props.zeros ?? []) pushPoint(item.value);
  for (const item of props.inputPoles ?? []) pushPoint(item.value);
  for (const item of props.closedLoopPoles ?? []) pushPoint(item);
  for (const vec of props.vectors ?? []) {
    pushPoint(vec.from);
    pushPoint(vec.to);
  }
  for (const branch of props.lociBranches ?? []) {
    for (const pt of branch) pushPoint(pt);
  }
  for (const pt of props.highlightedSegment ?? []) pushPoint(pt);
  for (const seg of props.highlightedSegments ?? []) {
    for (const pt of seg) pushPoint(pt);
  }
  if (props.testPoint) {
    pushPoint(props.testPoint);
  }
  if (props.asymptotes && Number.isFinite(props.asymptotes.centroid)) {
    xs.push(props.asymptotes.centroid);
  }
  if (props.shiftedAxisSigma !== undefined && Number.isFinite(props.shiftedAxisSigma)) {
    xs.push(-props.shiftedAxisSigma);
  }
  for (const seg of props.realAxisSegments ?? []) {
    if (Number.isFinite(seg.from)) xs.push(seg.from);
    if (Number.isFinite(seg.to)) xs.push(seg.to);
  }
  for (const bp of props.breakawayPoints ?? []) {
    if (Number.isFinite(bp.s)) xs.push(bp.s);
  }
  for (const jw of props.jwCrossings ?? []) {
    if (Number.isFinite(jw.omega)) {
      ys.push(jw.omega, -jw.omega);
    }
  }

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const maxAbsY = Math.max(...ys.map((y) => Math.abs(y)));

  const xSpan = Math.max(4, maxX - minX);
  const xPad = Math.max(1.2, xSpan * 0.22);
  const finalXMin = minX === 0 && maxX === 0 ? -6 : minX - xPad;
  const finalXMax = minX === 0 && maxX === 0 ? 2 : Math.max(maxX + xPad, 1.5);
  const yLimit = Math.max(3, maxAbsY * 1.25 + 0.8);

  return {
    xDomain: [finalXMin, finalXMax],
    yDomain: [-yLimit, yLimit],
  };
}

function buildBranchPath(
  points: readonly Complex[],
  xScale: (x: number) => number,
  yScale: (y: number) => number
): string {
  const valid = points.filter(isFiniteComplex);
  if (valid.length < 2) {
    return '';
  }
  return valid
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(pt.re).toFixed(2)} ${yScale(pt.im).toFixed(2)}`)
    .join(' ');
}

function trianglePoints(cx: number, cy: number, size = 6.5): string {
  const top = `${cx.toFixed(2)},${(cy - size).toFixed(2)}`;
  const right = `${(cx + size * 0.92).toFixed(2)},${(cy + size * 0.78).toFixed(2)}`;
  const left = `${(cx - size * 0.92).toFixed(2)},${(cy + size * 0.78).toFixed(2)}`;
  return `${top} ${right} ${left}`;
}

function buildArcPath(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number
): string {
  const startRad = (startDeg * Math.PI) / 180;
  const endRad = (endDeg * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(startRad);
  const y1 = cy - radius * Math.sin(startRad);
  const x2 = cx + radius * Math.cos(endRad);
  const y2 = cy - radius * Math.sin(endRad);
  const delta = Math.abs(endDeg - startDeg);
  const largeArc = delta > 180 ? 1 : 0;
  const sweep = endDeg >= startDeg ? 0 : 1;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${largeArc} ${sweep} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/**
 * Gráfico SVG reactivo reutilizable del plano complejo s (ADR-002, SRS Sec. 2.2, RF-02, RF-05).
 * Centraliza el trazado con d3-scale y capas declarativas reversibles para Residuos, Routh, LGR y Transitoria.
 */
export function SPlaneChart(props: SPlaneChartProps) {
  const {
    title = 'Plano complejo s',
    poles = [],
    zeros = [],
    inputPoles = [],
    closedLoopPoles = [],
    vectors = [],
    asymptotes,
    realAxisSegments = [],
    breakawayPoints = [],
    jwCrossings = [],
    lociBranches = [],
    highlightedSegment = [],
    highlightedSegments = [],
    testPoint,
    angleArcs = [],
    shiftedAxisSigma,
    showStabilityRegions = false,
    decimals = 2,
    legendItems,
    legendNote,
    onPlaneClick,
    className,
  } = props;

  const rawId = useId();
  const clipId = `splane-clip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const svgRef = useRef<SVGSVGElement | null>(null);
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

  const { xDomain, yDomain } = useMemo(
    () =>
      computeDomains({
        poles,
        zeros,
        inputPoles,
        closedLoopPoles,
        vectors,
        asymptotes,
        realAxisSegments,
        breakawayPoints,
        jwCrossings,
        lociBranches,
        highlightedSegment,
        highlightedSegments,
        testPoint,
        shiftedAxisSigma,
        xDomain: props.xDomain,
        yDomain: props.yDomain,
      }),
    [
      poles,
      zeros,
      inputPoles,
      closedLoopPoles,
      vectors,
      asymptotes,
      realAxisSegments,
      breakawayPoints,
      jwCrossings,
      lociBranches,
      highlightedSegment,
      highlightedSegments,
      testPoint,
      shiftedAxisSigma,
      props.xDomain,
      props.yDomain,
    ]
  );

  const xScale = useMemo(
    () => scaleLinear().domain(xDomain).range([MARGIN.left, MARGIN.left + PLOT_WIDTH]),
    [xDomain]
  );
  const yScale = useMemo(
    () => scaleLinear().domain(yDomain).range([MARGIN.top + PLOT_HEIGHT, MARGIN.top]),
    [yDomain]
  );

  const xTicks = useMemo(() => xScale.ticks(7), [xScale]);
  const yTicks = useMemo(() => yScale.ticks(6), [yScale]);

  const axisXPixel = xScale(0);
  const axisYPixel = yScale(0);
  const rayLength = Math.hypot(xDomain[1] - xDomain[0], yDomain[1] - yDomain[0]) * 1.4;

  const handleSvgClick = (event: MouseEvent<SVGSVGElement>) => {
    if (!onPlaneClick) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const svgX = ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH;
    const svgY = ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT;
    const clampedX = Math.max(MARGIN.left, Math.min(MARGIN.left + PLOT_WIDTH, svgX));
    const clampedY = Math.max(MARGIN.top, Math.min(MARGIN.top + PLOT_HEIGHT, svgY));
    onPlaneClick({
      re: Number(xScale.invert(clampedX).toFixed(3)),
      im: Number(yScale.invert(clampedY).toFixed(3)),
    });
  };

  return (
    <div className={`space-y-2.5 ${className ?? ''}`}>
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
          onClick={handleSvgClick}
          className={`block h-auto w-full select-none ${onPlaneClick ? 'cursor-crosshair' : ''}`}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={MARGIN.left} y={MARGIN.top} width={PLOT_WIDTH} height={PLOT_HEIGHT} />
            </clipPath>
          </defs>

          <rect x={0} y={0} width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="var(--surface-card)" />

          {/* Regiones opcionales SPI / SPD */}
          {showStabilityRegions && (
            <g data-splane-element="stability-regions" clipPath={`url(#${clipId})`}>
              <rect
                x={MARGIN.left}
                y={MARGIN.top}
                width={Math.max(0, Math.min(PLOT_WIDTH, axisXPixel - MARGIN.left))}
                height={PLOT_HEIGHT}
                fill="#ecfdf5"
                opacity={0.6}
              />
              <rect
                x={Math.max(MARGIN.left, axisXPixel)}
                y={MARGIN.top}
                width={Math.max(0, MARGIN.left + PLOT_WIDTH - Math.max(MARGIN.left, axisXPixel))}
                height={PLOT_HEIGHT}
                fill="#fef2f2"
                opacity={0.55}
              />
            </g>
          )}

          {/* Grilla cartesiana */}
          <g stroke="var(--surface-outline-subtle)" strokeWidth={1}>
            {xTicks.map((tick) => {
              const px = xScale(tick);
              return (
                <line
                  key={`gx-${tick}`}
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
                  key={`gy-${tick}`}
                  x1={MARGIN.left}
                  y1={py}
                  x2={MARGIN.left + PLOT_WIDTH}
                  y2={py}
                />
              );
            })}
          </g>

          {/* Marco del área de trazado */}
          <rect
            x={MARGIN.left}
            y={MARGIN.top}
            width={PLOT_WIDTH}
            height={PLOT_HEIGHT}
            fill="none"
            stroke="var(--surface-outline)"
            strokeWidth={1.2}
          />

          {/* Ejes reales (σ) e imaginario (jω) */}
          <g stroke="var(--on-surface-muted)" strokeWidth={1.5}>
            {axisYPixel >= MARGIN.top && axisYPixel <= MARGIN.top + PLOT_HEIGHT && (
              <line
                x1={MARGIN.left}
                y1={axisYPixel}
                x2={MARGIN.left + PLOT_WIDTH}
                y2={axisYPixel}
              />
            )}
            {axisXPixel >= MARGIN.left && axisXPixel <= MARGIN.left + PLOT_WIDTH && (
              <line
                x1={axisXPixel}
                y1={MARGIN.top}
                x2={axisXPixel}
                y2={MARGIN.top + PLOT_HEIGHT}
              />
            )}
          </g>

          {/* Capas geométricas dentro del área recortada */}
          <g clipPath={`url(#${clipId})`}>
            {/* Eje desplazado vertical (RF-15) */}
            {shiftedAxisSigma !== undefined && Number.isFinite(shiftedAxisSigma) && (
              <g data-splane-element="shifted-axis">
                <line
                  x1={xScale(-shiftedAxisSigma)}
                  y1={MARGIN.top}
                  x2={xScale(-shiftedAxisSigma)}
                  y2={MARGIN.top + PLOT_HEIGHT}
                  stroke="var(--ctrl-geometric)"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                <text
                  x={xScale(-shiftedAxisSigma) + 6}
                  y={MARGIN.top + 16}
                  fill="var(--ctrl-geometric)"
                  fontSize="11"
                  fontWeight="700"
                >
                  Re(s) = {formatTickEs(-shiftedAxisSigma, decimals)}
                </text>
              </g>
            )}

            {/* Segmentos sobre el eje real pertenecientes al LGR (Regla 2) */}
            {realAxisSegments.map((seg, idx) => (
              <line
                key={`real-seg-${idx}`}
                data-splane-element="real-axis-segment"
                x1={xScale(Math.max(xDomain[0], seg.from))}
                y1={axisYPixel}
                x2={xScale(Math.min(xDomain[1], seg.to))}
                y2={axisYPixel}
                stroke="var(--ctrl-gain)"
                strokeWidth={4.5}
                strokeLinecap="round"
                opacity={0.75}
              />
            ))}

            {/* Asíntotas del LGR — rojo punteado (SRS Sec. 2.2) */}
            {asymptotes && Number.isFinite(asymptotes.centroid) && (
              <>
                {asymptotes.anglesDeg.map((angleDeg, idx) => {
                  const rad = (angleDeg * Math.PI) / 180;
                  const endRe = asymptotes.centroid + rayLength * Math.cos(rad);
                  const endIm = rayLength * Math.sin(rad);
                  return (
                    <line
                      key={`asym-${idx}`}
                      data-splane-element="asymptote"
                      x1={xScale(asymptotes.centroid)}
                      y1={yScale(0)}
                      x2={xScale(endRe)}
                      y2={yScale(endIm)}
                      stroke="var(--ctrl-asymptote)"
                      strokeWidth={1.7}
                      strokeDasharray="5 4"
                    />
                  );
                })}
                {asymptotes.anglesDeg.length > 0 && (
                  <g data-splane-element="asymptote-centroid">
                    <circle
                      cx={xScale(asymptotes.centroid)}
                      cy={yScale(0)}
                      r={3.5}
                      fill="var(--ctrl-asymptote)"
                      stroke="#ffffff"
                      strokeWidth={1.2}
                    />
                    <text
                      className="ctrl-chart-label-halo"
                      x={xScale(asymptotes.centroid) + 6}
                      y={yScale(0) - 9}
                      fill="var(--ctrl-asymptote)"
                      stroke="var(--surface-card)"
                      strokeWidth={3.5}
                      strokeLinejoin="round"
                      style={{ paintOrder: 'stroke fill' }}
                      fontSize="10.5"
                      fontWeight="700"
                    >
                      σₐ={formatTickEs(asymptotes.centroid, decimals)}
                    </text>
                  </g>
                )}
              </>
            )}

            {/* Puntos de ruptura / dispersión sobre el eje real (Regla 4 del LGR, RF-16) */}
            {breakawayPoints.map((bp, idx) => {
              if (!Number.isFinite(bp.s) || !Number.isFinite(bp.k)) {
                return null;
              }
              const bx = xScale(bp.s);
              const by = yScale(0);
              const dSize = 5.5;
              const diamond = `${bx.toFixed(2)},${(by - dSize).toFixed(2)} ${(bx + dSize).toFixed(2)},${by.toFixed(2)} ${bx.toFixed(2)},${(by + dSize).toFixed(2)} ${(bx - dSize).toFixed(2)},${by.toFixed(2)}`;
              return (
                <g key={`bp-${idx}`} data-splane-element="breakaway-point">
                  <polygon
                    points={diamond}
                    fill="var(--ctrl-characteristic)"
                    stroke="#ffffff"
                    strokeWidth={1.3}
                  />
                  <text
                    className="ctrl-chart-label-halo"
                    x={bx}
                    y={by + 19}
                    fill="var(--ctrl-characteristic)"
                    stroke="var(--surface-card)"
                    strokeWidth={3.5}
                    strokeLinejoin="round"
                    style={{ paintOrder: 'stroke fill' }}
                    fontSize="10.5"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {bp.label ??
                      `s=${formatTickEs(bp.s, decimals)} (K=${formatTickEs(bp.k, decimals)})`}
                  </text>
                </g>
              );
            })}

            {/* Cruces con el eje imaginario ±jω (Regla 5 del LGR, RF-17) */}
            {jwCrossings.map((jw, idx) => {
              if (!Number.isFinite(jw.omega) || jw.omega <= 0) {
                return null;
              }
              const cx = xScale(0);
              const cyPos = yScale(jw.omega);
              const cyNeg = yScale(-jw.omega);
              const dSize = 5.5;
              const posDiamond = `${cx.toFixed(2)},${(cyPos - dSize).toFixed(2)} ${(cx + dSize).toFixed(2)},${cyPos.toFixed(2)} ${cx.toFixed(2)},${(cyPos + dSize).toFixed(2)} ${(cx - dSize).toFixed(2)},${cyPos.toFixed(2)}`;
              const negDiamond = `${cx.toFixed(2)},${(cyNeg - dSize).toFixed(2)} ${(cx + dSize).toFixed(2)},${cyNeg.toFixed(2)} ${cx.toFixed(2)},${(cyNeg + dSize).toFixed(2)} ${(cx - dSize).toFixed(2)},${cyNeg.toFixed(2)}`;
              const omegaTxt = formatTickEs(jw.omega, decimals);
              const kTxt = formatTickEs(jw.kCrit, decimals);
              return (
                <g key={`jw-${idx}`} data-splane-element="jw-crossing">
                  <polygon
                    points={posDiamond}
                    fill="var(--surface-card)"
                    stroke="var(--ctrl-pole-complex-label)"
                    strokeWidth={2}
                  />
                  <polygon
                    points={negDiamond}
                    fill="var(--surface-card)"
                    stroke="var(--ctrl-pole-complex-label)"
                    strokeWidth={2}
                  />
                  <text
                    className="ctrl-chart-label-halo"
                    x={cx + 9}
                    y={cyPos - 4}
                    fill="var(--ctrl-pole-complex-label)"
                    stroke="var(--surface-card)"
                    strokeWidth={3.5}
                    strokeLinejoin="round"
                    style={{ paintOrder: 'stroke fill' }}
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    {jw.label ?? `+j${omegaTxt} (K=${kTxt})`}
                  </text>
                  <text
                    className="ctrl-chart-label-halo"
                    x={cx + 9}
                    y={cyNeg + 12}
                    fill="var(--ctrl-pole-complex-label)"
                    stroke="var(--surface-card)"
                    strokeWidth={3.5}
                    strokeLinejoin="round"
                    style={{ paintOrder: 'stroke fill' }}
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    -j{omegaTxt}
                  </text>
                </g>
              );
            })}

            {/* Ramas numéricas del LGR */}
            {lociBranches.map((branch, idx) => {
              const d = buildBranchPath(branch, xScale, yScale);
              if (!d) {
                return null;
              }
              return (
                <path
                  key={`branch-${idx}`}
                  data-splane-element="loci-branch"
                  d={d}
                  fill="none"
                  stroke="var(--ctrl-gain)"
                  strokeWidth={2.3}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Tramo sombreado de diseño inverso (RF-24) */}
            {highlightedSegment.length >= 2 && (
              <path
                data-splane-element="highlighted-segment"
                d={buildBranchPath(highlightedSegment, xScale, yScale)}
                fill="none"
                stroke="var(--ctrl-characteristic)"
                strokeWidth={4.5}
                strokeLinecap="round"
                opacity={0.85}
              />
            )}
            {highlightedSegments.map((seg, idx) => {
              const d = buildBranchPath(seg, xScale, yScale);
              if (!d) {
                return null;
              }
              return (
                <path
                  key={`hl-seg-${idx}`}
                  data-splane-element="highlighted-segment"
                  d={d}
                  fill="none"
                  stroke="var(--ctrl-characteristic)"
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  opacity={0.85}
                />
              );
            })}

            {/* Vectores celestes punteados (SRS Sec. 2.2 — RF-10, RF-18, RF-19) */}
            {vectors.map((vec, idx) => {
              if (!isFiniteComplex(vec.from) || !isFiniteComplex(vec.to)) {
                return null;
              }
              const x1 = xScale(vec.from.re);
              const y1 = yScale(vec.from.im);
              const x2 = xScale(vec.to.re);
              const y2 = yScale(vec.to.im);
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;
              return (
                <g key={`vec-${idx}`} data-splane-element="vector">
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="var(--ctrl-vector)"
                    strokeWidth={1.8}
                    strokeDasharray="4 3"
                  />
                  {vec.label && (
                    <text
                      className="ctrl-chart-label-halo"
                      x={midX + 4}
                      y={midY - 4}
                      fill="var(--ctrl-vector)"
                      stroke="var(--surface-card)"
                      strokeWidth={3.5}
                      strokeLinejoin="round"
                      style={{ paintOrder: 'stroke fill' }}
                      fontSize="11"
                      fontWeight="600"
                    >
                      {vec.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Arcos angulares φ (SRS Sec. 2.2 — color geométrico cian) */}
            {angleArcs.map((arc, idx) => {
              if (!isFiniteComplex(arc.center)) {
                return null;
              }
              const cx = xScale(arc.center.re);
              const cy = yScale(arc.center.im);
              const r = arc.radiusPx ?? 24;
              const midRad = (((arc.startAngleDeg + arc.endAngleDeg) / 2) * Math.PI) / 180;
              return (
                <g key={`arc-${idx}`} data-splane-element="angle-arc">
                  <path
                    d={buildArcPath(cx, cy, r, arc.startAngleDeg, arc.endAngleDeg)}
                    fill="none"
                    stroke="var(--ctrl-geometric)"
                    strokeWidth={1.8}
                  />
                  {arc.label && (
                    <text
                      className="ctrl-chart-label-halo"
                      x={cx + (r + 10) * Math.cos(midRad)}
                      y={cy - (r + 10) * Math.sin(midRad)}
                      fill="var(--ctrl-geometric)"
                      stroke="var(--surface-card)"
                      strokeWidth={3.5}
                      strokeLinejoin="round"
                      style={{ paintOrder: 'stroke fill' }}
                      fontSize="11"
                      fontWeight="700"
                      textAnchor="middle"
                    >
                      {arc.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Polos de entrada en el origen 1/s — cruz negra/pizarra (SRS Sec. 2.2) */}
            {inputPoles.map((item, idx) => {
              if (!isFiniteComplex(item.value)) {
                return null;
              }
              const cx = xScale(item.value.re);
              const cy = yScale(item.value.im);
              return (
                <g key={`in-pole-${idx}`} data-splane-element="input-pole">
                  <path
                    d={`M ${(cx - 6).toFixed(2)} ${(cy - 6).toFixed(2)} L ${(cx + 6).toFixed(2)} ${(cy + 6).toFixed(2)} M ${(cx + 6).toFixed(2)} ${(cy - 6).toFixed(2)} L ${(cx - 6).toFixed(2)} ${(cy + 6).toFixed(2)}`}
                    stroke="var(--ctrl-input-pole)"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Ceros del sistema — círculo naranja (SRS Sec. 2.2) */}
            {zeros.map((item, idx) => {
              if (!isFiniteComplex(item.value)) {
                return null;
              }
              const cx = xScale(item.value.re);
              const cy = yScale(item.value.im);
              return (
                <g key={`zero-${idx}`} data-splane-element="zero">
                  <circle
                    cx={cx}
                    cy={cy}
                    r={6}
                    fill="var(--surface-card)"
                    stroke="var(--ctrl-zero)"
                    strokeWidth={2.4}
                  />
                  {item.multiplicity > 1 && (
                    <text
                      x={cx + 8}
                      y={cy - 6}
                      fill="var(--ctrl-zero)"
                      fontSize="10"
                      fontWeight="700"
                    >
                      ×{item.multiplicity}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Polos del sistema — triángulo rojo (+ etiqueta púrpura ±jω para complejos, SRS Sec. 2.2) */}
            {poles.map((item, idx) => {
              if (!isFiniteComplex(item.value)) {
                return null;
              }
              const cx = xScale(item.value.re);
              const cy = yScale(item.value.im);
              const isComplex = Math.abs(item.value.im) > 1e-6;
              return (
                <g key={`pole-${idx}`} data-splane-element="pole">
                  <polygon
                    points={trianglePoints(cx, cy)}
                    fill="var(--ctrl-pole)"
                    stroke="var(--ctrl-pole)"
                    strokeWidth={1.2}
                    strokeLinejoin="round"
                  />
                  {item.multiplicity > 1 && (
                    <text
                      x={cx + 8}
                      y={cy - 6}
                      fill="var(--ctrl-pole)"
                      fontSize="10"
                      fontWeight="700"
                    >
                      ×{item.multiplicity}
                    </text>
                  )}
                  {isComplex && (
                    <text
                      data-splane-element="complex-pole-label"
                      x={cx + 9}
                      y={item.value.im > 0 ? cy - 5 : cy + 12}
                      fill="var(--ctrl-pole-complex-label)"
                      fontSize="10.5"
                      fontWeight="700"
                    >
                      {item.value.im > 0 ? '+j' : '-j'}
                      {formatTickEs(Math.abs(item.value.im), decimals)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Polos de lazo cerrado dinámicos al variar K (RF-20) */}
            {closedLoopPoles.map((pt, idx) => {
              if (!isFiniteComplex(pt)) {
                return null;
              }
              const cx = xScale(pt.re);
              const cy = yScale(pt.im);
              return (
                <circle
                  key={`cl-pole-${idx}`}
                  data-splane-element="closed-loop-pole"
                  cx={cx}
                  cy={cy}
                  r={5}
                  fill="var(--ctrl-characteristic)"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              );
            })}

            {/* Punto de prueba s_1 (Reglas 6 y 7 del LGR) */}
            {testPoint && isFiniteComplex(testPoint) && (
              <g data-splane-element="test-point">
                <circle
                  cx={xScale(testPoint.re)}
                  cy={yScale(testPoint.im)}
                  r={6.5}
                  fill="none"
                  stroke={testPoint.valid === false ? 'var(--ctrl-pole)' : 'var(--ctrl-geometric)'}
                  strokeWidth={2.2}
                />
                <circle
                  cx={xScale(testPoint.re)}
                  cy={yScale(testPoint.im)}
                  r={2.5}
                  fill={testPoint.valid === false ? 'var(--ctrl-pole)' : 'var(--ctrl-geometric)'}
                />
                {testPoint.label && (
                  <text
                    x={xScale(testPoint.re) + 9}
                    y={yScale(testPoint.im) - 6}
                    fill={testPoint.valid === false ? 'var(--ctrl-pole)' : 'var(--ctrl-geometric)'}
                    fontSize="11"
                    fontWeight="700"
                  >
                    {testPoint.label}
                  </text>
                )}
              </g>
            )}
          </g>

          {/* Ticks y etiquetas del eje real σ */}
          <g fill="var(--on-surface-muted)" fontSize="11" textAnchor="middle">
            {xTicks.map((tick) => {
              const px = xScale(tick);
              return (
                <text key={`tx-${tick}`} x={px} y={MARGIN.top + PLOT_HEIGHT + 18}>
                  {formatTickEs(tick, decimals)}
                </text>
              );
            })}
            <text
              x={MARGIN.left + PLOT_WIDTH / 2}
              y={VIEW_HEIGHT - 8}
              fill="var(--on-surface)"
              fontSize="12"
              fontWeight="600"
            >
              Eje real σ
            </text>
          </g>

          {/* Ticks y etiquetas del eje imaginario jω */}
          <g fill="var(--on-surface-muted)" fontSize="11" textAnchor="end">
            {yTicks.map((tick) => {
              const py = yScale(tick);
              return (
                <text key={`ty-${tick}`} x={MARGIN.left - 8} y={py + 4}>
                  {tick === 0 ? '0' : `${formatTickEs(tick, decimals)}j`}
                </text>
              );
            })}
            <text
              x={16}
              y={MARGIN.top + PLOT_HEIGHT / 2}
              fill="var(--on-surface)"
              fontSize="12"
              fontWeight="600"
              textAnchor="middle"
              transform={`rotate(-90 16 ${MARGIN.top + PLOT_HEIGHT / 2})`}
            >
              Eje imaginario jω
            </text>
          </g>
        </svg>
      </div>

      <ChartLegendBar variant="s-plane" sPlaneItems={legendItems} note={legendNote} />
    </div>
  );
}
