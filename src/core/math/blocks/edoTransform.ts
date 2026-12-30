import { DEFAULT_TOLERANCE } from '../types';
import type {
  CalculationStep,
  EdoTransformResult,
  NumericRationalFunction,
  RealPolynomial,
} from '../types';
import { computeIntegerScalarGcd, scalePolynomial } from '../polynomial/operations';
import {
  formatLatexNumber,
  formatNumericRationalLatex,
  formatRealPolynomialLatex,
} from '../polynomial/latex';
import { parseLinearEdo } from './edoParser';
import type { EdoParseOptions, EdoSignal } from './edoParser';

export interface EdoTransformOptions extends EdoParseOptions {
  /** Decimales de presentación en fórmulas LaTeX (RNF-02) */
  decimals?: 2 | 3;
  /** Aplica código de colores semántico SRS Sec. 2.2 */
  semanticColors?: boolean;
}

interface FormattedEdoTerm {
  sign: '+' | '-';
  body: string;
}

function joinTerms(terms: readonly FormattedEdoTerm[]): string {
  if (terms.length === 0) {
    return '0';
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

function formatTimeDerivativeAtom(signal: EdoSignal, order: number): string {
  if (order === 0) {
    return `${signal}(t)`;
  }
  if (order === 1) {
    return `\\frac{d${signal}}{dt}`;
  }
  return `\\frac{d^${order}${signal}}{dt^${order}}`;
}

function formatLaplaceTermAtom(signal: EdoSignal, order: number): string {
  const upper = signal === 'y' ? 'Y(s)' : 'R(s)';
  if (order === 0) {
    return upper;
  }
  if (order === 1) {
    return `s ${upper}`;
  }
  return `s^${order} ${upper}`;
}

function formatSideMap(
  yMap: ReadonlyMap<number, number>,
  rMap: ReadonlyMap<number, number>,
  decimals: 2 | 3,
  mode: 'time' | 'laplace'
): string {
  const terms: FormattedEdoTerm[] = [];

  const appendSignalMap = (signal: EdoSignal, map: ReadonlyMap<number, number>) => {
    const orders = [...map.keys()].sort((a, b) => b - a);
    for (const order of orders) {
      const coeff = map.get(order)!;
      const absCoeff = Math.abs(coeff);
      const coeffPrefix =
        Math.abs(absCoeff - 1) <= DEFAULT_TOLERANCE
          ? ''
          : formatLatexNumber(absCoeff, decimals);
      const atom =
        mode === 'time'
          ? formatTimeDerivativeAtom(signal, order)
          : formatLaplaceTermAtom(signal, order);
      const spacer =
        coeffPrefix.length > 0 && mode === 'laplace' && order === 0 ? ' ' : '';

      terms.push({
        sign: coeff < 0 ? '-' : '+',
        body: `${coeffPrefix}${spacer}${atom}`,
      });
    }
  };

  appendSignalMap('y', yMap);
  appendSignalMap('r', rMap);
  return joinTerms(terms);
}

function formatFactoredPolyProduct(
  poly: RealPolynomial,
  signalSymbol: 'Y(s)' | 'R(s)',
  decimals: 2 | 3
): string {
  const polyLatex = formatRealPolynomialLatex(poly, { decimals });
  const nonZeroCount = poly.filter((c) => Math.abs(c) > DEFAULT_TOLERANCE).length;
  if (nonZeroCount > 1) {
    return `\\left(${polyLatex}\\right) ${signalSymbol}`;
  }
  return `${polyLatex} ${signalSymbol}`;
}

function simplifyTransferFunction(
  rPoly: RealPolynomial,
  yPoly: RealPolynomial
): NumericRationalFunction {
  const gcd = computeIntegerScalarGcd([...rPoly, ...yPoly]);
  if (gcd > 1) {
    return {
      num: scalePolynomial(rPoly, 1 / gcd),
      den: scalePolynomial(yPoly, 1 / gcd),
    };
  }
  return { num: rPoly, den: yPoly };
}

/**
 * Aplica la Transformada de Laplace término a término con condiciones iniciales nulas
 * (d^n/dt^n -> s^n), agrupa factores comunes de Y(s) y R(s) y despeja P(s) = Y(s)/R(s)
 * generando el desarrollo pedagógico paso a paso (RF-08, CU-06).
 */
export function transformEdoToTransferFunction(
  input: string,
  options: EdoTransformOptions = {}
): EdoTransformResult {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const parsed = parseLinearEdo(input, options);

  const lhsTime = formatSideMap(parsed.lhsY, parsed.lhsR, decimals, 'time');
  const rhsTime = formatSideMap(parsed.rhsY, parsed.rhsR, decimals, 'time');
  const originalEdoLatex = `${lhsTime} = ${rhsTime}`;

  const lhsLaplace = formatSideMap(parsed.lhsY, parsed.lhsR, decimals, 'laplace');
  const rhsLaplace = formatSideMap(parsed.rhsY, parsed.rhsR, decimals, 'laplace');
  const laplaceTermsLatex = `${lhsLaplace} = ${rhsLaplace}`;

  const factoredLatex = `${formatFactoredPolyProduct(parsed.yPoly, 'Y(s)', decimals)} = ${formatFactoredPolyProduct(parsed.rPoly, 'R(s)', decimals)}`;

  const transferFunction = simplifyTransferFunction(parsed.rPoly, parsed.yPoly);
  const pLatex = formatNumericRationalLatex(transferFunction, { decimals, semanticColors });

  const steps: CalculationStep[] = [
    {
      id: 'edo-step-0',
      index: 0,
      title: 'Ecuación diferencial lineal identificada',
      summary:
        'Se interpreta la EDO lineal con coeficientes constantes asumiendo condiciones iniciales nulas.',
      latexBlocks: [originalEdoLatex],
      helpTopicId: 'lazo-cerrado',
    },
    {
      id: 'edo-step-1',
      index: 1,
      title: 'Transformada de Laplace término a término',
      summary:
        'Con condiciones iniciales nulas se sustituye cada derivada d^n/dt^n por s^n en el dominio de Laplace.',
      latexBlocks: ['\\mathcal{L}\\left\\{\\frac{d^n f}{dt^n}\\right\\} = s^n F(s)', laplaceTermsLatex],
      helpTopicId: 'lazo-cerrado',
    },
    {
      id: 'edo-step-2',
      index: 2,
      title: 'Factor común de Y(s) y R(s)',
      summary:
        'Se agrupan los términos en Y(s) en el miembro izquierdo y los términos en R(s) en el miembro derecho.',
      latexBlocks: [factoredLatex],
      helpTopicId: 'lazo-cerrado',
    },
    {
      id: 'edo-step-3',
      index: 3,
      title: 'Despeje de la función de transferencia P(s)',
      summary: 'Se obtiene la relación P(s) = Y(s)/R(s) lista para cargar en la Radiografía del Sistema.',
      latexBlocks: [`P(s) = \\frac{Y(s)}{R(s)} = ${pLatex}`],
      helpTopicId: 'radiografia-sistema',
    },
  ];

  return {
    originalEdoLatex,
    laplaceTermsLatex,
    factoredLatex,
    transferFunction,
    steps,
  };
}
