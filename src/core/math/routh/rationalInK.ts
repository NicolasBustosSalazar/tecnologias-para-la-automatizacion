import { DEFAULT_TOLERANCE, MathParserError } from '../types';
import type { LinearInK, RealPolynomial } from '../types';
import {
  cleanFloat,
  computeIntegerScalarGcd,
  dividePolynomials,
  evaluatePolynomial,
  isZeroPolynomial,
  multiplyPolynomials,
  normalizePolynomial,
  scalePolynomial,
  subtractPolynomials,
} from '../polynomial/operations';
import { findPolynomialRoots, polynomialGcd } from '../polynomial/roots';
import { SEMANTIC_LATEX_COLORS, formatLatexNumber } from '../polynomial/latex';

/** Cota interna de grado en variable escalar (K o ε) durante productos cruzados de Routh (grado s <= 8) */
export const INTERNAL_ROUTH_VAR_MAX_DEGREE = 32;
const REAL_ROOT_IM_TOL = 1e-6;
const CRIT_DEDUP_TOL = 1e-7;

/**
 * Función racional exacta N(x) / D(x) en una variable escalar (ganancia K o épsilon ε)
 * usada para las celdas cruzadas de la tabla de Routh-Hurwitz (RF-13, RF-14, RNF-02).
 */
export interface RationalInVar {
  num: RealPolynomial;
  den: RealPolynomial;
}

export interface RationalVarFormatOptions {
  variable?: string;
  decimals?: 2 | 3;
  semanticColors?: boolean;
}

export function constantRational(value: number): RationalInVar {
  return { num: [cleanFloat(value)], den: [1] };
}

export function varRational(): RationalInVar {
  return { num: [1, 0], den: [1] };
}

export function linearInKToRational(coeff: LinearInK): RationalInVar {
  const k = cleanFloat(coeff.kCoeff);
  const c = cleanFloat(coeff.constant);
  if (k === 0) {
    return { num: [c], den: [1] };
  }
  return { num: [k, c], den: [1] };
}

export function isZeroRational(r: RationalInVar): boolean {
  return isZeroPolynomial(r.num);
}

export function isConstantRational(r: RationalInVar): boolean {
  return normalizePolynomial(r.num).length === 1 && normalizePolynomial(r.den).length === 1;
}

export function getConstantValue(r: RationalInVar): number | undefined {
  if (!isConstantRational(r)) {
    return undefined;
  }
  return cleanFloat(r.num[0]! / r.den[0]!);
}

/**
 * Simplifica N(x)/D(x) cancelando factores comunes polinómicos vía GCD y escalares enteros exactos,
 * garantizando coeficiente principal positivo en el denominador.
 */
export function simplifyRationalInVar(
  rawNum: RealPolynomial,
  rawDen: RealPolynomial
): RationalInVar {
  let num = normalizePolynomial(rawNum);
  let den = normalizePolynomial(rawDen);

  if (isZeroPolynomial(den)) {
    throw new MathParserError(
      'ZERO_DENOMINATOR',
      'División por cero detectada en una celda de la tabla de Routh.'
    );
  }
  if (isZeroPolynomial(num)) {
    return { num: [0], den: [1] };
  }

  if (num.length > 1 && den.length > 1) {
    const common = polynomialGcd(num, den);
    if (common.length > 1) {
      num = dividePolynomials(num, common).quotient;
      den = dividePolynomials(den, common).quotient;
    }
  }

  if (den[0]! < 0) {
    num = scalePolynomial(num, -1);
    den = scalePolynomial(den, -1);
  }

  const allIntegers = [...num, ...den].every(
    (v) => Math.abs(v - Math.round(v)) <= DEFAULT_TOLERANCE
  );
  if (allIntegers) {
    const gcd = computeIntegerScalarGcd([...num, ...den]);
    if (gcd > 1) {
      num = scalePolynomial(num, 1 / gcd);
      den = scalePolynomial(den, 1 / gcd);
    }
    return { num, den };
  }

  const leadDen = den[0]!;
  return {
    num: scalePolynomial(num, 1 / leadDen),
    den: scalePolynomial(den, 1 / leadDen),
  };
}

/**
 * Ejecuta la operación cruzada exacta de Routh:
 * (bottomLeft * topRight - topLeft * bottomRight) / bottomLeft.
 */
export function routhCrossRational(
  topLeft: RationalInVar,
  bottomLeft: RationalInVar,
  topRight: RationalInVar,
  bottomRight: RationalInVar
): RationalInVar {
  if (isZeroRational(bottomLeft)) {
    throw new MathParserError(
      'DIVISION_BY_ZERO',
      'Pivote nulo en la operación cruzada de la tabla de Routh.'
    );
  }

  // (blN/blD)*(trN/trD) - (tlN/tlD)*(brN/brD) dividido por (blN/blD)
  // = trN/trD - (tlN * brN * blD) / (tlD * brD * blN)
  const leftNum = multiplyPolynomials(
    multiplyPolynomials(
      multiplyPolynomials(bottomLeft.num, topRight.num, INTERNAL_ROUTH_VAR_MAX_DEGREE),
      topLeft.den,
      INTERNAL_ROUTH_VAR_MAX_DEGREE
    ),
    bottomRight.den,
    INTERNAL_ROUTH_VAR_MAX_DEGREE
  );
  const rightNum = multiplyPolynomials(
    multiplyPolynomials(
      multiplyPolynomials(topLeft.num, bottomRight.num, INTERNAL_ROUTH_VAR_MAX_DEGREE),
      bottomLeft.den,
      INTERNAL_ROUTH_VAR_MAX_DEGREE
    ),
    topRight.den,
    INTERNAL_ROUTH_VAR_MAX_DEGREE
  );
  const diffNum = subtractPolynomials(leftNum, rightNum);
  const fullDen = multiplyPolynomials(
    multiplyPolynomials(
      multiplyPolynomials(bottomLeft.num, topRight.den, INTERNAL_ROUTH_VAR_MAX_DEGREE),
      topLeft.den,
      INTERNAL_ROUTH_VAR_MAX_DEGREE
    ),
    bottomRight.den,
    INTERNAL_ROUTH_VAR_MAX_DEGREE
  );

  return simplifyRationalInVar(diffNum, fullDen);
}

/**
 * Evalúa N(x) / D(x) en un valor escalar real x en float64.
 */
export function evaluateRationalAt(r: RationalInVar, x: number): number {
  const denVal = evaluatePolynomial(r.den, x);
  if (Math.abs(denVal) <= DEFAULT_TOLERANCE) {
    throw new MathParserError(
      'DIVISION_BY_ZERO',
      `Denominador nulo al evaluar la expresión racional en ${x}.`
    );
  }
  return cleanFloat(evaluatePolynomial(r.num, x) / denVal);
}

function lowestNonZeroCoeff(poly: RealPolynomial): number {
  for (let i = poly.length - 1; i > 0; i -= 1) {
    const coeff = poly[i]!;
    if (Math.abs(coeff) > DEFAULT_TOLERANCE) {
      return coeff;
    }
  }
  return poly[0]!;
}

/**
 * Determina el signo exacto del límite x -> 0+ de N(x)/D(x) para el Caso Especial 1 (ε -> 0+)
 * sin aproximación numérica frágil (RF-14, CT-07 8a).
 */
export function signNearZeroPositive(r: RationalInVar): -1 | 0 | 1 {
  if (isZeroRational(r)) {
    return 0;
  }
  const lowNum = lowestNonZeroCoeff(r.num);
  const lowDen = lowestNonZeroCoeff(r.den);
  return lowNum * lowDen > 0 ? 1 : -1;
}

/**
 * Obtiene los puntos críticos reales distintos (ceros del numerador y polos del denominador)
 * de una función racional en K ordenados crecientemente (RF-13, CT-04, CT-06).
 */
export function findRationalCriticalPoints(r: RationalInVar): number[] {
  const rawPoints: number[] = [];

  for (const poly of [r.num, r.den]) {
    if (poly.length <= 1) {
      continue;
    }
    const roots = findPolynomialRoots(poly, {
      allowConstant: true,
      maxDegree: INTERNAL_ROUTH_VAR_MAX_DEGREE,
    });
    for (const root of roots) {
      if (Math.abs(root.value.im) <= REAL_ROOT_IM_TOL) {
        rawPoints.push(cleanFloat(root.value.re, 1e-10));
      }
    }
  }

  rawPoints.sort((a, b) => a - b);
  const unique: number[] = [];
  for (const pt of rawPoints) {
    if (unique.length === 0 || Math.abs(pt - unique[unique.length - 1]!) > CRIT_DEDUP_TOL) {
      unique.push(pt);
    }
  }
  return unique;
}

function formatVarPolyLatex(
  poly: RealPolynomial,
  variable: string,
  decimals: 2 | 3,
  semanticColors: boolean
): string {
  const norm = normalizePolynomial(poly);
  const deg = norm.length - 1;
  const terms: Array<{ sign: '+' | '-'; body: string }> = [];

  for (let i = 0; i < norm.length; i += 1) {
    const coeff = norm[i]!;
    if (coeff === 0) {
      continue;
    }
    const power = deg - i;
    const absCoeff = Math.abs(coeff);
    const varRaw = power === 0 ? '' : power === 1 ? variable : `${variable}^${power}`;
    const varStyled =
      power > 0 && semanticColors && variable === 'K'
        ? `\\textcolor{${SEMANTIC_LATEX_COLORS.gain}}{${varRaw}}`
        : varRaw;
    const coeffStr =
      power > 0 && Math.abs(absCoeff - 1) <= DEFAULT_TOLERANCE
        ? ''
        : formatLatexNumber(absCoeff, decimals);

    terms.push({
      sign: coeff < 0 ? '-' : '+',
      body: `${coeffStr}${varStyled}`,
    });
  }

  return terms
    .map((term, idx) => {
      if (idx === 0) {
        return term.sign === '-' ? `-${term.body}` : term.body;
      }
      return term.sign === '-' ? ` - ${term.body}` : ` + ${term.body}`;
    })
    .join('');
}

/**
 * Formatea una expresión racional en K o ε a LaTeX compatible con KaTeX trust:false
 * y coma decimal española `{,}` (RNF-02, SEC-02).
 */
export function formatRationalInVarLatex(
  r: RationalInVar,
  options: RationalVarFormatOptions = {}
): string {
  const variable = options.variable ?? 'K';
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;

  if (isZeroRational(r)) {
    return '0';
  }

  const constVal = getConstantValue(r);
  if (constVal !== undefined) {
    return formatLatexNumber(constVal, decimals);
  }

  const numLatex = formatVarPolyLatex(r.num, variable, decimals, semanticColors);
  const denIsOne = r.den.length === 1 && Math.abs(r.den[0]! - 1) <= DEFAULT_TOLERANCE;
  if (denIsOne) {
    return numLatex;
  }

  const denLatex = formatVarPolyLatex(r.den, variable, decimals, semanticColors);
  return `\\frac{${numLatex}}{${denLatex}}`;
}
