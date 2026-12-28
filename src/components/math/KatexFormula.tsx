import { memo, useEffect, useRef } from 'react';
import katex from 'katex';

export interface KatexFormulaProps {
  /** Expresión LaTeX a renderizar (con colores semánticos vía \textcolor{#hex}{...}) */
  expression: string;
  /** true para bloque centrado (displayMode), false para inline */
  displayMode?: boolean;
  /** Clases CSS opcionales para el contenedor */
  className?: string;
  /** Etiqueta accesible opcional */
  ariaLabel?: string;
}

const LATEX_ESCAPE_MAP: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  '$': '\\$',
  '&': '\\&',
  '#': '\\#',
  '_': '\\_',
  '%': '\\%',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
};

const LATEX_ESCAPE_REGEX = /[\\{}$&#_%~^]/g;

/**
 * Escapa texto libre ingresado por el usuario (ej. projectName) antes de interpolarlo
 * dentro de \text{...} en KaTeX (SEC-02).
 */
export function escapeLatexText(text: string): string {
  return text.replace(LATEX_ESCAPE_REGEX, (ch) => LATEX_ESCAPE_MAP[ch] ?? ch);
}

/**
 * Envoltorio seguro de KaTeX conforme a ADR-002 y SEC-02:
 * - trust: false bloquea \href, \url, \htmlClass, \htmlData
 * - strict: "warn" reporta uso no estándar
 * - Renderiza vía katex.render sin usar dangerouslySetInnerHTML
 */
export const KatexFormula = memo(function KatexFormula({
  expression,
  displayMode = false,
  className,
  ariaLabel,
}: KatexFormulaProps) {
  const containerRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    katex.render(expression, element, {
      displayMode,
      throwOnError: false,
      trust: false,
      strict: 'warn',
      output: 'htmlAndMathml',
    });
  }, [expression, displayMode]);

  return (
    <span
      ref={containerRef}
      className={className}
      aria-label={ariaLabel}
      role={ariaLabel ? 'math' : undefined}
    />
  );
});
