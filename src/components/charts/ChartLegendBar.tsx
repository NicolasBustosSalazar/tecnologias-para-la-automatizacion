import type { ReactNode } from 'react';

export type ChartLegendVariant = 's-plane' | 'time-response' | 'both';

export type SPlaneLegendKey =
  | 'pole'
  | 'complex-pole'
  | 'zero'
  | 'input-pole'
  | 'vector'
  | 'asymptote';

export type TimeResponseLegendKey =
  | 'output-y'
  | 'reference-r'
  | 'final-value'
  | 'settling-bands'
  | 'time-metrics';

export interface ChartLegendBarProps {
  /** Plano complejo s, respuesta temporal y(t), o vista combinada */
  variant: ChartLegendVariant;
  /** Subconjunto opcional de símbolos del plano s a mostrar */
  sPlaneItems?: readonly SPlaneLegendKey[];
  /** Subconjunto opcional de símbolos temporales a mostrar */
  timeItems?: readonly TimeResponseLegendKey[];
  /** Nota compacta opcional al pie de la leyenda */
  note?: string;
  /** Clases CSS opcionales para el contenedor */
  className?: string;
}

interface LegendItemSpec<TKey extends string> {
  key: TKey;
  label: string;
  title: string;
  glyph: ReactNode;
}

const S_PLANE_LEGEND_ITEMS: readonly LegendItemSpec<SPlaneLegendKey>[] = [
  {
    key: 'pole',
    label: 'Polo (△)',
    title: 'Polos reales y de lazo abierto/cerrado — triángulo rojo (SRS Sec. 2.2)',
    glyph: (
      <svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0" aria-hidden="true">
        <polygon
          points="9,2.5 15.5,14.5 2.5,14.5"
          fill="var(--ctrl-pole)"
          stroke="var(--ctrl-pole)"
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    key: 'complex-pole',
    label: 'Polo complejo (±jω)',
    title: 'Polos complejos conjugados — triángulo rojo con etiqueta púrpura ±jω (SRS Sec. 2.2)',
    glyph: (
      <svg viewBox="0 0 32 18" className="h-4 w-7 shrink-0" aria-hidden="true">
        <polygon
          points="7,3 12.5,14 1.5,14"
          fill="var(--ctrl-pole)"
          stroke="var(--ctrl-pole)"
          strokeWidth={1}
          strokeLinejoin="round"
        />
        <text
          x="14"
          y="13"
          fill="var(--ctrl-pole-complex-label)"
          fontSize="9"
          fontWeight="700"
          fontFamily="var(--font-sans)"
        >
          ±jω
        </text>
      </svg>
    ),
  },
  {
    key: 'zero',
    label: 'Cero (○)',
    title: 'Ceros del sistema — círculo naranja (SRS Sec. 2.2)',
    glyph: (
      <svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0" aria-hidden="true">
        <circle
          cx="9"
          cy="9"
          r="5"
          fill="none"
          stroke="var(--ctrl-zero)"
          strokeWidth={2.2}
        />
      </svg>
    ),
  },
  {
    key: 'input-pole',
    label: 'Entrada 1/s (×)',
    title: 'Polo(s) de entrada en el origen (0,0) — cruz negra/pizarra (SRS Sec. 2.2)',
    glyph: (
      <svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0" aria-hidden="true">
        <path
          d="M4 4l10 10M14 4L4 14"
          stroke="var(--ctrl-input-pole)"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    key: 'vector',
    label: 'Vectores / auxiliares',
    title: 'Vectores de distancia y líneas auxiliares — celeste punteado (SRS Sec. 2.2)',
    glyph: (
      <svg viewBox="0 0 22 18" className="h-4 w-5 shrink-0" aria-hidden="true">
        <line
          x1="2"
          y1="9"
          x2="20"
          y2="9"
          stroke="var(--ctrl-vector)"
          strokeWidth={2}
          strokeDasharray="3 2.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    key: 'asymptote',
    label: 'Asíntotas LGR',
    title: 'Asíntotas del Lugar Geométrico de las Raíces — rojo punteado (SRS Sec. 2.2)',
    glyph: (
      <svg viewBox="0 0 22 18" className="h-4 w-5 shrink-0" aria-hidden="true">
        <line
          x1="2"
          y1="9"
          x2="20"
          y2="9"
          stroke="var(--ctrl-asymptote)"
          strokeWidth={2}
          strokeDasharray="4 2.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
];

const TIME_RESPONSE_LEGEND_ITEMS: readonly LegendItemSpec<TimeResponseLegendKey>[] = [
  {
    key: 'output-y',
    label: 'Respuesta y(t)',
    title: 'Curva de respuesta temporal y(t) — verde azulado / teal (SRS Sec. 2.2)',
    glyph: (
      <svg viewBox="0 0 22 18" className="h-4 w-5 shrink-0" aria-hidden="true">
        <path
          d="M2 15 C 5 15, 6 4, 9.5 4 C 12.5 4, 13.5 11, 16.5 9.5 C 18.2 8.7, 19.2 8.5, 20.5 8.5"
          fill="none"
          stroke="var(--ctrl-temporal)"
          strokeWidth={2.1}
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    key: 'reference-r',
    label: 'Consigna r(t) = 1(t)',
    title: 'Entrada escalón unitario r(t) = 1(t) — línea punteada pizarra',
    glyph: (
      <svg viewBox="0 0 22 18" className="h-4 w-5 shrink-0" aria-hidden="true">
        <line
          x1="2"
          y1="9"
          x2="20"
          y2="9"
          stroke="var(--ctrl-input-pole)"
          strokeWidth={1.9}
          strokeDasharray="3 2.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    key: 'final-value',
    label: 'Valor final y(∞) = P(0)',
    title: 'Valor asintótico de régimen estacionario y(∞) = P(0) (SRS Sec. 2.1)',
    glyph: (
      <svg viewBox="0 0 22 18" className="h-4 w-5 shrink-0" aria-hidden="true">
        <line
          x1="2"
          y1="9"
          x2="20"
          y2="9"
          stroke="var(--ctrl-gain)"
          strokeWidth={2}
          strokeDasharray="5 2 1.5 2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    key: 'settling-bands',
    label: 'Bandas ±5% / ±2% / ±1%',
    title: 'Bandas de establecimiento centradas en y(∞)·(1 ± x%) (SRS Sec. 2.1 y 2.2)',
    glyph: (
      <svg viewBox="0 0 22 18" className="h-4 w-5 shrink-0" aria-hidden="true">
        <rect x="2" y="4" width="18" height="10" rx="1.5" fill="var(--ctrl-temporal)" opacity={0.18} />
        <line
          x1="2"
          y1="4"
          x2="20"
          y2="4"
          stroke="var(--ctrl-temporal)"
          strokeWidth={1.3}
          strokeDasharray="2.5 2"
        />
        <line
          x1="2"
          y1="14"
          x2="20"
          y2="14"
          stroke="var(--ctrl-temporal)"
          strokeWidth={1.3}
          strokeDasharray="2.5 2"
        />
      </svg>
    ),
  },
  {
    key: 'time-metrics',
    label: 'Métricas (tᵣ, t_c, tₚ, Sₚ, tₛ)',
    title: 'Marcadores temporales y geométricos sobre y(t) (SRS Sec. 2.2)',
    glyph: (
      <svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0" aria-hidden="true">
        <line
          x1="9"
          y1="4"
          x2="9"
          y2="15"
          stroke="var(--ctrl-geometric)"
          strokeWidth={1.6}
          strokeDasharray="2.5 2"
        />
        <circle cx="9" cy="5" r="2.6" fill="var(--ctrl-temporal)" />
      </svg>
    ),
  },
];

function renderLegendList<TKey extends string>(
  items: readonly LegendItemSpec<TKey>[],
  filterKeys?: readonly TKey[]
) {
  const visible = filterKeys
    ? items.filter((item) => filterKeys.includes(item.key))
    : items;

  return (
    <ul role="list" className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {visible.map((item) => (
        <li
          key={item.key}
          data-legend-item={item.key}
          title={item.title}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--on-surface)]"
        >
          {item.glyph}
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Barra de leyenda fija reutilizable al pie de gráficos del plano s y del plano temporal
 * (RF-05, SRS Sección 2.2, ADR-002, RNF-03).
 * Todos los símbolos son SVG propios sin marcar data-export-chart para no interferir con RF-02.
 */
export function ChartLegendBar({
  variant,
  sPlaneItems,
  timeItems,
  note,
  className,
}: ChartLegendBarProps) {
  const regionLabel =
    variant === 's-plane'
      ? 'Leyenda de símbolos del plano s'
      : variant === 'time-response'
        ? 'Leyenda de referencias de la respuesta temporal'
        : 'Leyenda de símbolos del plano s y respuesta temporal';

  return (
    <div
      role="region"
      aria-label={regionLabel}
      className={`rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)]/75 px-3.5 py-2.5 ${className ?? ''}`}
    >
      {variant === 's-plane' && renderLegendList(S_PLANE_LEGEND_ITEMS, sPlaneItems)}

      {variant === 'time-response' && renderLegendList(TIME_RESPONSE_LEGEND_ITEMS, timeItems)}

      {variant === 'both' && (
        <div className="space-y-2">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
              Plano complejo s
            </p>
            {renderLegendList(S_PLANE_LEGEND_ITEMS, sPlaneItems)}
          </div>
          <div className="border-t border-[var(--surface-outline-subtle)] pt-2 space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
              Respuesta temporal y(t)
            </p>
            {renderLegendList(TIME_RESPONSE_LEGEND_ITEMS, timeItems)}
          </div>
        </div>
      )}

      {note && (
        <p className="mt-2 border-t border-[var(--surface-outline-subtle)] pt-1.5 text-[11px] leading-snug text-[var(--on-surface-muted)]">
          {note}
        </p>
      )}
    </div>
  );
}
