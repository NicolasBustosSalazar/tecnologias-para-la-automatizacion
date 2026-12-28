import { DEFAULT_TOLERANCE } from '../types';
import type {
  NumericRationalFunction,
  ParametricPolynomial,
  ParametricRationalFunction,
  RationalFunction,
  RealPolynomial,
} from '../types';
import { cleanFloat, isZeroPolynomial, normalizePolynomial } from './operations';
import {
  hasSymbolicKInPolynomial,
  isZeroLinear,
  isZeroParametricPolynomial,
  normalizeOpenLoopRational,
  normalizeParametricPolynomial,
  simplifyParametricRational,
} from './parametric';

/**
 * Paleta semántica oficial sincronizada con docs/SRS.md Sección 2.2 y src/styles/tokens.css.
 */
export const SEMANTIC_LATEX_COLORS = {
  pole: '#dc2626',
  poleComplexLabel: '#7c3aed',
  zero: '#c2410c',
  inputPole: '#334155',
  vector: '#0284c7',
  asymptote: '#ef4444',
  gain: '#2563eb',
  characteristic: '#b45309',
  geometric: '#0e7490',
  temporal: '#0f766e',
} as const;

export interface LatexFormatOptions {
  /** Variable del polinomio (por defecto 's'; ej. 'r' en desplazamiento de eje) */
  variable?: string;
  /** Redondeo de presentación en capa UI (2 o 3 decimales según RNF-02) */
  decimals?: 2 | 3;
  /** Aplica código de colores semántico vía \textcolor{#hex}{...} compatible con KaTeX trust:false */
  semanticColors?: boolean;
}

interface FormattedTerm {
  sign: '+' | '-';
  body: string;
}

function wrapColor(latex: string, hexColor: string): string {
  return `\\textcolor{${hexColor}}{${latex}}`;
}

function formatPower(variable: string, power: number): string {
  if (power === 0) {
    return '';
  }
  if (power === 1) {
    return variable;
  }
  return `${variable}^${power}`;
}

function joinFormattedTerms(terms: readonly FormattedTerm[]): string {
  return terms
    .map((term, idx) => {
      if (idx === 0) {
        return term.sign === '-' ? `-${term.body}` : term.body;
      }
      return term.sign === '-' ? ` - ${term.body}` : ` + ${term.body}`;
    })
    .join('');
}

function formatKToken(absK: number, decimals: 2 | 3, semanticColors: boolean): string {
  const coeff = Math.abs(absK - 1) <= DEFAULT_TOLERANCE ? '' : formatLatexNumber(absK, decimals);
  const raw = `${coeff}K`;
  return semanticColors ? wrapColor(raw, SEMANTIC_LATEX_COLORS.gain) : raw;
}

/**
 * Formatea un número real para LaTeX con separador decimal español `{,}`
 * y redondeo acotado solo para presentación (RNF-02).
 */
export function formatLatexNumber(value: number, decimals: 2 | 3 = 3): string {
  const clean = cleanFloat(value);
  if (clean === 0) {
    return '0';
  }
  const rounded = Number(clean.toFixed(decimals));
  if (rounded === 0) {
    return '0';
  }
  const roundedInt = Math.round(rounded);
  if (Math.abs(rounded - roundedInt) <= 1e-9) {
    return String(roundedInt);
  }
  return rounded.toFixed(decimals).replace(/0+$/, '').replace('.', '{,}');
}

export function formatRealPolynomialLatex(
  poly: RealPolynomial,
  options: LatexFormatOptions = {}
): string {
  const variable = options.variable ?? 's';
  const decimals = options.decimals ?? 3;
  const norm = normalizePolynomial(poly);

  if (isZeroPolynomial(norm)) {
    return '0';
  }

  const degree = norm.length - 1;
  const terms: FormattedTerm[] = [];

  for (let i = 0; i < norm.length; i += 1) {
    const coeff = norm[i]!;
    if (coeff === 0) {
      continue;
    }
    const power = degree - i;
    const absCoeff = Math.abs(coeff);
    const varPart = formatPower(variable, power);
    const coeffStr =
      power > 0 && Math.abs(absCoeff - 1) <= DEFAULT_TOLERANCE
        ? ''
        : formatLatexNumber(absCoeff, decimals);

    terms.push({
      sign: coeff < 0 ? '-' : '+',
      body: `${coeffStr}${varPart}`,
    });
  }

  return joinFormattedTerms(terms);
}

export function formatParametricPolynomialLatex(
  poly: ParametricPolynomial,
  options: LatexFormatOptions = {}
): string {
  const variable = options.variable ?? 's';
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const norm = normalizeParametricPolynomial(poly);

  if (isZeroParametricPolynomial(norm)) {
    return '0';
  }

  const degree = norm.length - 1;
  const terms: FormattedTerm[] = [];

  for (let i = 0; i < norm.length; i += 1) {
    const coeff = norm[i]!;
    if (isZeroLinear(coeff)) {
      continue;
    }

    const power = degree - i;
    const varPart = formatPower(variable, power);
    const hasConst = coeff.constant !== 0;
    const hasK = coeff.kCoeff !== 0;

    if (hasConst && !hasK) {
      const absConst = Math.abs(coeff.constant);
      const constStr =
        power > 0 && Math.abs(absConst - 1) <= DEFAULT_TOLERANCE
          ? ''
          : formatLatexNumber(absConst, decimals);
      terms.push({
        sign: coeff.constant < 0 ? '-' : '+',
        body: `${constStr}${varPart}`,
      });
      continue;
    }

    if (!hasConst && hasK) {
      const kStr = formatKToken(Math.abs(coeff.kCoeff), decimals, semanticColors);
      terms.push({
        sign: coeff.kCoeff < 0 ? '-' : '+',
        body: `${kStr}${varPart}`,
      });
      continue;
    }

    // Ambos términos presentes (a + bK)
    if (power === 0) {
      terms.push({
        sign: coeff.constant < 0 ? '-' : '+',
        body: formatLatexNumber(Math.abs(coeff.constant), decimals),
      });
      terms.push({
        sign: coeff.kCoeff < 0 ? '-' : '+',
        body: formatKToken(Math.abs(coeff.kCoeff), decimals, semanticColors),
      });
      continue;
    }

    if (coeff.constant < 0 && coeff.kCoeff < 0) {
      const inner = `${formatLatexNumber(-coeff.constant, decimals)} + ${formatKToken(
        -coeff.kCoeff,
        decimals,
        semanticColors
      )}`;
      terms.push({
        sign: '-',
        body: `(${inner})${varPart}`,
      });
      continue;
    }

    const constStr = formatLatexNumber(coeff.constant, decimals);
    const kSign = coeff.kCoeff < 0 ? ' - ' : ' + ';
    const kStr = formatKToken(Math.abs(coeff.kCoeff), decimals, semanticColors);
    terms.push({
      sign: '+',
      body: `(${constStr}${kSign}${kStr})${varPart}`,
    });
  }

  return joinFormattedTerms(terms);
}

export function formatRationalFunctionLatex(
  fn: RationalFunction,
  options: LatexFormatOptions = {}
): string {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const norm = normalizeOpenLoopRational(fn);

  let numLatex: string;
  if (!norm.hasSymbolicK) {
    const rawNum = formatRealPolynomialLatex(norm.num, options);
    numLatex = semanticColors ? wrapColor(rawNum, SEMANTIC_LATEX_COLORS.zero) : rawNum;
  } else {
    const kSign = norm.kMultiplier < 0 ? '-' : '';
    const kAbs = Math.abs(norm.kMultiplier);
    const kCoeff = Math.abs(kAbs - 1) <= DEFAULT_TOLERANCE ? '' : formatLatexNumber(kAbs, decimals);
    const kRaw = `${kSign}${kCoeff}K`;
    const kFormatted = semanticColors ? wrapColor(kRaw, SEMANTIC_LATEX_COLORS.gain) : kRaw;

    const isUnitPoly = norm.num.length === 1 && Math.abs(norm.num[0]! - 1) <= DEFAULT_TOLERANCE;
    if (isUnitPoly) {
      numLatex = kFormatted;
    } else {
      const polyRaw = formatRealPolynomialLatex(norm.num, options);
      const nonZeroTerms = norm.num.filter((c) => Math.abs(c) > DEFAULT_TOLERANCE).length;
      const polyWrapped = nonZeroTerms > 1 ? `(${polyRaw})` : polyRaw;
      const polyFormatted = semanticColors
        ? wrapColor(polyWrapped, SEMANTIC_LATEX_COLORS.zero)
        : polyWrapped;
      numLatex = `${kFormatted}${polyFormatted}`;
    }
  }

  const denIsOne = norm.den.length === 1 && Math.abs(norm.den[0]! - 1) <= DEFAULT_TOLERANCE;
  if (denIsOne) {
    return numLatex;
  }

  const denRaw = formatRealPolynomialLatex(norm.den, options);
  const denLatex = semanticColors ? wrapColor(denRaw, SEMANTIC_LATEX_COLORS.pole) : denRaw;
  return `\\frac{${numLatex}}{${denLatex}}`;
}

export function formatParametricRationalLatex(
  fn: ParametricRationalFunction,
  options: LatexFormatOptions = {}
): string {
  const semanticColors = options.semanticColors ?? false;
  const norm = simplifyParametricRational(fn.num, fn.den);

  const numRaw = formatParametricPolynomialLatex(norm.num, options);
  const numLatex =
    semanticColors && !hasSymbolicKInPolynomial(norm.num)
      ? wrapColor(numRaw, SEMANTIC_LATEX_COLORS.zero)
      : numRaw;

  const denIsOne =
    norm.den.length === 1 &&
    Math.abs(norm.den[0]!.constant - 1) <= DEFAULT_TOLERANCE &&
    norm.den[0]!.kCoeff === 0;
  if (denIsOne) {
    return numLatex;
  }

  const denRaw = formatParametricPolynomialLatex(norm.den, options);
  const denLatex = semanticColors ? wrapColor(denRaw, SEMANTIC_LATEX_COLORS.pole) : denRaw;
  return `\\frac{${numLatex}}{${denLatex}}`;
}

export function formatNumericRationalLatex(
  fn: NumericRationalFunction,
  options: LatexFormatOptions = {}
): string {
  const semanticColors = options.semanticColors ?? false;
  const normNum = normalizePolynomial(fn.num);
  const normDen = normalizePolynomial(fn.den);

  const numRaw = formatRealPolynomialLatex(normNum, options);
  const numLatex = semanticColors ? wrapColor(numRaw, SEMANTIC_LATEX_COLORS.zero) : numRaw;

  const denIsOne = normDen.length === 1 && Math.abs(normDen[0]! - 1) <= DEFAULT_TOLERANCE;
  if (denIsOne) {
    return numLatex;
  }

  const denRaw = formatRealPolynomialLatex(normDen, options);
  const denLatex = semanticColors ? wrapColor(denRaw, SEMANTIC_LATEX_COLORS.pole) : denRaw;
  return `\\frac{${numLatex}}{${denLatex}}`;
}

/**
 * Formatea la ecuación característica (1 + G(s)H(s) = 0 o q(s) = 0) para la Radiografía (RF-04).
 */
export function formatCharacteristicEqLatex(
  openLoopGH?: RationalFunction,
  characteristicPoly?: ParametricPolynomial,
  options: LatexFormatOptions = {}
): string {
  const semanticColors = options.semanticColors ?? false;
  if (openLoopGH) {
    const ghLatex = formatRationalFunctionLatex(openLoopGH, options);
    return `1 + ${ghLatex} = 0`;
  }
  if (characteristicPoly) {
    const qRaw = formatParametricPolynomialLatex(characteristicPoly, options);
    const qLatex = semanticColors ? wrapColor(qRaw, SEMANTIC_LATEX_COLORS.characteristic) : qRaw;
    return `${qLatex} = 0`;
  }
  return '';
}
