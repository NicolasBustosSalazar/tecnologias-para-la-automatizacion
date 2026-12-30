import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import katex from 'katex';
import { SEMANTIC_LATEX_COLORS } from '../../core/math/polynomial/latex';

export type SemanticRole = keyof typeof SEMANTIC_LATEX_COLORS;

export interface SemanticTermInfo {
  role: SemanticRole;
  color: string;
  label: string;
  description: string;
}

export type SemanticTermOverrides = Partial<
  Record<SemanticRole, { label: string; description: string }>
>;

export interface SemanticTooltipFormulaProps {
  /** Expresión LaTeX con colores semánticos vía \textcolor{#hex}{...} (SRS Sec. 2.2) */
  expression: string;
  /** true para bloque centrado (displayMode), false para inline */
  displayMode?: boolean;
  /** Clases CSS opcionales para el contenedor */
  className?: string;
  /** Etiqueta accesible opcional */
  ariaLabel?: string;
  /** Sobrescritura contextual de nombres técnicos y descripciones por rol semántico */
  termOverrides?: SemanticTermOverrides;
}

/**
 * Diccionario semántico oficial alineado 1:1 con docs/SRS.md Sección 2.2
 * y SEMANTIC_LATEX_COLORS (src/core/math/polynomial/latex.ts).
 */
export const DEFAULT_SEMANTIC_TERMS: Readonly<Record<SemanticRole, SemanticTermInfo>> = {
  pole: {
    role: 'pole',
    color: SEMANTIC_LATEX_COLORS.pole,
    label: 'Polos del sistema',
    description: 'Raíces del denominador (triángulo rojo △ en el plano s).',
  },
  poleComplexLabel: {
    role: 'poleComplexLabel',
    color: SEMANTIC_LATEX_COLORS.poleComplexLabel,
    label: 'Componente imaginaria (±jω)',
    description: 'Parte imaginaria de polos complejos conjugados.',
  },
  zero: {
    role: 'zero',
    color: SEMANTIC_LATEX_COLORS.zero,
    label: 'Ceros del sistema',
    description: 'Raíces del numerador (círculo naranja ○ en el plano s).',
  },
  inputPole: {
    role: 'inputPole',
    color: SEMANTIC_LATEX_COLORS.inputPole,
    label: 'Polo de entrada en el origen',
    description: 'Término 1/s de la entrada escalón (cruz negra × en el plano s).',
  },
  vector: {
    role: 'vector',
    color: SEMANTIC_LATEX_COLORS.vector,
    label: 'Vectores y líneas auxiliares',
    description: 'Distancias geométricas y proyecciones (celeste punteado).',
  },
  asymptote: {
    role: 'asymptote',
    color: SEMANTIC_LATEX_COLORS.asymptote,
    label: 'Asíntotas del Lugar de las Raíces',
    description: 'Rectas desde el centroide σ_a con ángulos ±180°(2k+1)/(n−m).',
  },
  gain: {
    role: 'gain',
    color: SEMANTIC_LATEX_COLORS.gain,
    label: 'Ganancia del sistema (K)',
    description: 'Parámetro de ganancia variable en bloques, numeradores y controles.',
  },
  characteristic: {
    role: 'characteristic',
    color: SEMANTIC_LATEX_COLORS.characteristic,
    label: 'Polinomio característico q(s)',
    description: 'Determina la ubicación de los polos de lazo cerrado y la estabilidad.',
  },
  geometric: {
    role: 'geometric',
    color: SEMANTIC_LATEX_COLORS.geometric,
    label: 'Parámetro geométrico',
    description: 'Frecuencia natural ω_n, amortiguamiento ζ, ángulo φ o centroide σ_a.',
  },
  temporal: {
    role: 'temporal',
    color: SEMANTIC_LATEX_COLORS.temporal,
    label: 'Parámetro temporal',
    description: 'Métricas de respuesta transitoria referidas a y(∞) = P(0).',
  },
};

const HEX_TO_ROLE: ReadonlyMap<string, SemanticRole> = new Map(
  (Object.entries(SEMANTIC_LATEX_COLORS) as Array<[SemanticRole, string]>).map(([role, hex]) => [
    hex.toLowerCase(),
    role,
  ])
);

function byteToHex(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0');
}

/**
 * Normaliza un valor CSS de color (#hex o rgb(r, g, b)) a #rrggbb en minúsculas.
 */
function normalizeColorToHex(rawColor: string): string | null {
  const trimmed = rawColor.trim().toLowerCase();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith('#')) {
    if (trimmed.length === 7) {
      return trimmed;
    }
    if (trimmed.length === 4) {
      return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
    }
    return null;
  }
  const rgbMatch = /^rgba?\(\s*(\d+)\s*[,\s]\s*(\d+)\s*[,\s]\s*(\d+)/.exec(trimmed);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    return `#${byteToHex(r)}${byteToHex(g)}${byteToHex(b)}`;
  }
  return null;
}

function isSemanticRole(value: string | null): value is SemanticRole {
  return value !== null && value in DEFAULT_SEMANTIC_TERMS;
}

function extractSemanticRolesFromLatex(expression: string): SemanticRole[] {
  const found: SemanticRole[] = [];
  const seen = new Set<SemanticRole>();
  const regex = /\\textcolor\{\s*(#[0-9a-fA-F]{3,6})\s*\}/g;
  let match: RegExpExecArray | null = regex.exec(expression);
  while (match !== null) {
    const hex = normalizeColorToHex(match[1] ?? '');
    const role = hex ? HEX_TO_ROLE.get(hex) : undefined;
    if (role && !seen.has(role)) {
      seen.add(role);
      found.push(role);
    }
    match = regex.exec(expression);
  }
  return found;
}

/**
 * Renderizador KaTeX con código de colores semántico (SRS Sec. 2.2) y tooltips
 * técnicos interactivos por hover y teclado, manteniendo estrictamente trust: false (SEC-02).
 */
export const SemanticTooltipFormula = memo(function SemanticTooltipFormula({
  expression,
  displayMode = false,
  className,
  ariaLabel,
  termOverrides,
}: SemanticTooltipFormulaProps) {
  const formulaRef = useRef<HTMLSpanElement | null>(null);
  const [tooltipState, setTooltipState] = useState<{
    role: SemanticRole;
    expression: string;
  } | null>(null);

  const detectedRoles = useMemo(() => extractSemanticRolesFromLatex(expression), [expression]);

  const resolvedTerms = useMemo<Record<SemanticRole, SemanticTermInfo>>(() => {
    const merged = { ...DEFAULT_SEMANTIC_TERMS } as Record<SemanticRole, SemanticTermInfo>;
    if (termOverrides) {
      for (const [role, override] of Object.entries(termOverrides) as Array<
        [SemanticRole, { label: string; description: string } | undefined]
      >) {
        if (override && merged[role]) {
          merged[role] = {
            ...merged[role],
            label: override.label,
            description: override.description,
          };
        }
      }
    }
    return merged;
  }, [termOverrides]);

  useEffect(() => {
    const element = formulaRef.current;
    if (!element) {
      return;
    }

    // SEC-02 / ADR-002: trust: false y strict: 'warn' bloquean \href, \url, \htmlClass y \htmlData
    katex.render(expression, element, {
      displayMode,
      throwOnError: false,
      trust: false,
      strict: 'warn',
      output: 'htmlAndMathml',
    });

    const styledNodes = element.querySelectorAll<HTMLElement>('.katex-html [style]');

    for (const node of styledNodes) {
      const hex = normalizeColorToHex(node.style.color);
      if (!hex) {
        continue;
      }
      const role = HEX_TO_ROLE.get(hex);
      if (!role) {
        continue;
      }

      const parentSemantic = node.parentElement?.closest<HTMLElement>('[data-semantic-role]');
      if (parentSemantic?.dataset.semanticRole === role) {
        continue;
      }

      const info = resolvedTerms[role];
      node.dataset.semanticRole = role;
      node.dataset.semanticLabel = info.label;
      node.title = `${info.label}: ${info.description}`;
      node.style.cursor = 'help';
      node.style.textDecoration = 'underline dotted';
      node.style.textUnderlineOffset = '3px';
    }
  }, [expression, displayMode, resolvedTerms]);

  const activeRole =
    tooltipState && tooltipState.expression === expression ? tooltipState.role : null;
  const activeTerm = activeRole ? resolvedTerms[activeRole] : null;

  const findSemanticRoleAtPoint = (clientX: number, clientY: number): SemanticRole | null => {
    const root = formulaRef.current;
    if (!root) {
      return null;
    }
    const candidates = root.querySelectorAll<HTMLElement>('[data-semantic-role]');
    const pad = 2;
    let bestRole: SemanticRole | null = null;
    let bestArea = Number.POSITIVE_INFINITY;

    for (const node of candidates) {
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        continue;
      }
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        const area = rect.width * rect.height;
        const roleAttr = node.getAttribute('data-semantic-role');
        if (area <= bestArea && isSemanticRole(roleAttr)) {
          bestArea = area;
          bestRole = roleAttr;
        }
      }
    }
    return bestRole;
  };

  const activateFromTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) {
      return false;
    }
    const match = target.closest<HTMLElement>('[data-semantic-role]');
    const roleAttr = match?.getAttribute('data-semantic-role') ?? null;
    if (isSemanticRole(roleAttr)) {
      setTooltipState((prev) =>
        prev?.role === roleAttr && prev.expression === expression
          ? prev
          : { role: roleAttr, expression }
      );
      return true;
    }
    return false;
  };

  const handleMouseOver = (event: MouseEvent<HTMLDivElement>) => {
    if (activateFromTarget(event.target)) {
      return;
    }
    if (event.clientX !== 0 || event.clientY !== 0) {
      const hitRole = findSemanticRoleAtPoint(event.clientX, event.clientY);
      if (hitRole) {
        setTooltipState((prev) =>
          prev?.role === hitRole && prev.expression === expression
            ? prev
            : { role: hitRole, expression }
        );
      }
    }
  };

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (activateFromTarget(event.target)) {
      return;
    }
    if (event.clientX === 0 && event.clientY === 0) {
      return;
    }
    const hitRole = findSemanticRoleAtPoint(event.clientX, event.clientY);
    if (hitRole) {
      setTooltipState((prev) =>
        prev?.role === hitRole && prev.expression === expression
          ? prev
          : { role: hitRole, expression }
      );
    } else if (tooltipState !== null) {
      setTooltipState(null);
    }
  };

  const handleMouseLeave = () => {
    setTooltipState(null);
  };

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    activateFromTarget(event.target);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setTooltipState(null);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setTooltipState(null);
    }
  };

  return (
    <div
      className={`semantic-katex-formula relative max-w-full ${displayMode ? 'block w-full' : 'inline-block'}`}
      onMouseOver={handleMouseOver}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      <div className={displayMode ? 'overflow-x-auto py-0.5' : 'inline'}>
        <span
          ref={formulaRef}
          className={className}
          aria-label={ariaLabel}
          role={ariaLabel ? 'math' : undefined}
        />
      </div>

      {/* Controles accesibles por teclado fuera de .katex-html (evita focusables dentro de aria-hidden) */}
      {detectedRoles.length > 0 && (
        <div className="flex flex-wrap gap-1 print:hidden">
          {detectedRoles.map((role) => {
            const term = resolvedTerms[role];
            return (
              <button
                key={role}
                type="button"
                data-semantic-role={role}
                className="sr-only rounded border border-[var(--surface-outline)] bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--on-surface)] focus:not-sr-only focus:mt-1 focus:inline-flex focus:items-center focus:gap-1.5 focus:outline-2 focus:outline-offset-1 focus:outline-[var(--color-brand-primary)]"
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: term.color }}
                />
                <span>{term.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {activeTerm && (
        <div
          role="tooltip"
          className="pointer-events-none absolute left-1/2 top-full z-20 mt-1.5 w-max max-w-xs -translate-x-1/2 rounded-lg border border-[var(--surface-outline)] bg-[var(--on-surface)] px-3 py-2 text-left text-xs text-white shadow-md print:hidden"
        >
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: activeTerm.color }}
            />
            <span className="font-semibold">{activeTerm.label}</span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-slate-200">{activeTerm.description}</p>
        </div>
      )}
    </div>
  );
});
