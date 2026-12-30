import {
  DEFAULT_TOLERANCE,
  MAX_POLYNOMIAL_DEGREE,
  MathParserError,
} from '../types';
import type {
  CalculationStep,
  CompletedSquareFactor,
  InputSignalType,
  NumericRationalFunction,
  PoleOrZero,
  PolynomialFactorization,
  RealLinearFactor,
  RealPolynomial,
} from '../types';
import {
  cleanFloat,
  computeIntegerScalarGcd,
  dividePolynomials,
  isZeroPolynomial,
  multiplyPolynomials,
  normalizePolynomial,
  scalePolynomial,
} from '../polynomial/operations';
import { factorizePolynomial, polynomialGcd } from '../polynomial/roots';
import { formatLatexNumber, formatNumericRationalLatex } from '../polynomial/latex';

/** Grado máximo del denominador de Y(s) = P(s)·R(s) al multiplicar un P(s) de grado <= 8 por 1/s (SEC-04) */
export const MAX_RESIDUES_Y_DEGREE = MAX_POLYNOMIAL_DEGREE + 1;
export const AXIS_TOLERANCE = 1e-7;

export interface ResiduesOptions {
  /** Decimales de presentación en fórmulas LaTeX (2 o 3 según RNF-02) */
  decimals?: 2 | 3;
  /** Aplica código de colores semántico SRS Sec. 2.2 */
  semanticColors?: boolean;
}

export interface FactorizedOutputSystem {
  /** Función de transferencia de entrada normalizada P(s) */
  P: NumericRationalFunction;
  /** Señal de entrada aplicada ('step' -> 1/s, 'impulse' -> 1) */
  inputSignal: InputSignalType;
  /** Salida simplificada Y(s) = P(s)R(s) */
  Y: NumericRationalFunction;
  /** Término constante b cuando deg(N_Y) = deg(D_Y) (RF-10); 0 si Y(s) es estrictamente propia */
  constantTerm: number;
  /** Ganancia efectiva K = lead(N_Y) / lead(D_Y) para el método gráfico de residuos */
  effectiveGainK: number;
  /** Factorización completa del denominador de Y(s) */
  denominatorFactorization: PolynomialFactorization;
  /** Polos de Y(s) (incluyendo polo de entrada 1/s con kind: 'input-pole' cuando corresponde) */
  poles: PoleOrZero[];
  /** Ceros de Y(s) */
  zeros: PoleOrZero[];
  /** Expresiones de completado de cuadrados [(s + sigma)^2 + omega^2] (RF-09) */
  completedSquaresLatex: string[];
  /** Pares ordenados de polos complejos (-sigma; +- j*omega) (RF-09) */
  complexPairsLatex: string[];
  /** true si la entrada escalón 1/s aportó un polo en el origen no cancelado */
  hasInputOriginPole: boolean;
  /** true si Y(s) es idénticamente nula */
  isZeroOutput: boolean;
  /** Pasos pedagógicos de formación de Y(s), factorización y completado de cuadrados */
  steps: CalculationStep[];
}

function sortPolesDeterministic(poles: readonly PoleOrZero[]): PoleOrZero[] {
  return [...poles].sort((a, b) => {
    const diffRe = b.value.re - a.value.re;
    if (Math.abs(diffRe) > 1e-5) {
      return diffRe;
    }
    return b.value.im - a.value.im;
  });
}

function buildFactoredDenLatex(
  leadingCoeff: number,
  realFactors: readonly RealLinearFactor[],
  complexFactors: readonly CompletedSquareFactor[],
  decimals: 2 | 3
): string {
  if (realFactors.length === 0 && complexFactors.length === 0) {
    return formatLatexNumber(leadingCoeff, decimals);
  }
  const parts: string[] = [];
  if (Math.abs(leadingCoeff - 1) > DEFAULT_TOLERANCE) {
    parts.push(formatLatexNumber(leadingCoeff, decimals));
  }
  for (const rf of realFactors) {
    parts.push(rf.latex);
  }
  for (const cf of complexFactors) {
    parts.push(cf.completedSquareLatex);
  }
  return parts.join('');
}

function formatExplicitComplexPairBlock(cf: CompletedSquareFactor, decimals: 2 | 3): string {
  const reStr = formatLatexNumber(-cf.sigma, decimals);
  const omStr = formatLatexNumber(cf.omega, decimals);
  return `${cf.completedSquareLatex} \\implies (${reStr}; j${omStr}),\\; (${reStr}; -j${omStr}) \\equiv ${cf.pairLatex}`;
}

/**
 * Forma Y(s) = P(s)·R(s) para entrada escalón (1/s) o impulso (1), valida límites
 * de seguridad (SEC-04), extrae el término constante b si deg(N) = deg(D) (RF-10),
 * factoriza el denominador e identifica polos reales simples, múltiples (s+p)^r y
 * polos complejos conjugados mediante completado de cuadrados [(s+σ)^2 + ω^2] (RF-09).
 */
export function factorizeForResidues(
  P: NumericRationalFunction,
  inputSignal: InputSignalType = 'step',
  options: ResiduesOptions = {}
): FactorizedOutputSystem {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;

  const rawNumP = normalizePolynomial(P.num);
  const rawDenP = normalizePolynomial(P.den);

  if (isZeroPolynomial(rawDenP)) {
    throw new MathParserError('ZERO_DENOMINATOR', 'El denominador de P(s) no puede ser nulo.');
  }

  let numP = rawDenP[0]! < 0 ? scalePolynomial(rawNumP, -1) : rawNumP;
  let denP = rawDenP[0]! < 0 ? scalePolynomial(rawDenP, -1) : rawDenP;

  const degNumP = numP.length - 1;
  const degDenP = denP.length - 1;

  if (!isZeroPolynomial(numP) && degNumP > degDenP) {
    throw new MathParserError(
      'IMPROPER_RATIONAL',
      'La función de transferencia P(s) es impropia: el grado del numerador supera al del denominador.'
    );
  }

  if (degDenP > MAX_POLYNOMIAL_DEGREE) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El denominador excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE} para P(s), ${MAX_RESIDUES_Y_DEGREE} para Y(s) tras multiplicar por 1/s).`
    );
  }

  const normalizedP: NumericRationalFunction = { num: numP, den: denP };

  if (isZeroPolynomial(numP)) {
    const rLatex = inputSignal === 'step' ? '\\frac{1}{s}' : '1';
    return {
      P: normalizedP,
      inputSignal,
      Y: { num: [0], den: [1] },
      constantTerm: 0,
      effectiveGainK: 0,
      denominatorFactorization: {
        leadingCoeff: 1,
        roots: [],
        realFactors: [],
        complexFactors: [],
        factoredLatex: '1',
      },
      poles: [],
      zeros: [],
      completedSquaresLatex: [],
      complexPairsLatex: [],
      hasInputOriginPole: false,
      isZeroOutput: true,
      steps: [
        {
          id: 'residues-step-setup',
          index: 0,
          title: 'Formación de Y(s) = P(s)R(s)',
          summary: 'Como P(s) = 0, la salida Y(s) resulta idénticamente nula para cualquier entrada.',
          latexBlocks: [`R(s) = ${rLatex}`, 'Y(s) = P(s)R(s) = 0'],
          helpTopicId: 'residuos-til',
        },
      ],
    };
  }

  // Cancelación de factores polinómicos comunes entre N(s) y D(s) antes de aplicar R(s)
  if (numP.length > 1 && denP.length > 1) {
    const common = polynomialGcd(numP, denP);
    if (common.length > 1) {
      numP = dividePolynomials(numP, common).quotient;
      denP = dividePolynomials(denP, common).quotient;
    }
  }

  let numY: RealPolynomial = numP;
  let denY: RealPolynomial = denP;
  let hasInputOriginPole = false;

  if (inputSignal === 'step') {
    const numDivisibleByS =
      numP.length > 1 && Math.abs(numP[numP.length - 1]!) <= DEFAULT_TOLERANCE;
    if (numDivisibleByS) {
      numY = numP.slice(0, -1);
    } else {
      denY = multiplyPolynomials(denP, [1, 0], MAX_RESIDUES_Y_DEGREE);
      hasInputOriginPole = true;
    }
  }

  const scalarGcd = computeIntegerScalarGcd([...numY, ...denY]);
  if (scalarGcd > 1) {
    numY = scalePolynomial(numY, 1 / scalarGcd);
    denY = scalePolynomial(denY, 1 / scalarGcd);
  }

  const Y: NumericRationalFunction = { num: numY, den: denY };

  // Extracción de término constante b cuando deg(N_Y) = deg(D_Y) (RF-10)
  let constantTerm = 0;
  let properRemainder: RealPolynomial = numY;
  if (numY.length === denY.length) {
    const division = dividePolynomials(numY, denY);
    constantTerm = cleanFloat(division.quotient[0]!);
    properRemainder = division.remainder;
  }

  // Factorización de denP (grado <= 8) y numY (grado <= 8)
  const denPFact = factorizePolynomial(denP, {
    allowConstant: true,
    kind: 'pole',
    decimals,
  });
  const numYFact = factorizePolynomial(numY, {
    allowConstant: true,
    kind: 'zero',
    decimals,
  });

  const mergedPoles: PoleOrZero[] = denPFact.roots.map((root) => ({
    value: { re: root.value.re, im: root.value.im },
    multiplicity: root.multiplicity,
    kind: root.kind,
  }));
  const realFactors: RealLinearFactor[] = denPFact.realFactors.map((rf) => ({ ...rf }));
  const complexFactors: CompletedSquareFactor[] = denPFact.complexFactors.map((cf) => ({ ...cf }));

  if (hasInputOriginPole) {
    const existingOrigin = mergedPoles.find(
      (pole) =>
        Math.abs(pole.value.re) <= AXIS_TOLERANCE && Math.abs(pole.value.im) <= AXIS_TOLERANCE
    );
    if (existingOrigin) {
      existingOrigin.multiplicity += 1;
      const originFactor = realFactors.find((rf) => Math.abs(rf.root) <= AXIS_TOLERANCE)!;
      originFactor.multiplicity += 1;
      originFactor.latex = `s^${originFactor.multiplicity}`;
    } else {
      mergedPoles.push({
        value: { re: 0, im: 0 },
        multiplicity: 1,
        kind: 'input-pole',
      });
      realFactors.unshift({
        root: 0,
        multiplicity: 1,
        latex: 's',
      });
    }
  }

  const poles = sortPolesDeterministic(mergedPoles);
  const leadingCoeffY = denY[0]!;
  const factoredDenLatex = buildFactoredDenLatex(
    leadingCoeffY,
    realFactors,
    complexFactors,
    decimals
  );

  const denominatorFactorization: PolynomialFactorization = {
    leadingCoeff: leadingCoeffY,
    roots: poles,
    realFactors,
    complexFactors,
    factoredLatex: factoredDenLatex,
  };

  const completedSquaresLatex = complexFactors.map((cf) => cf.completedSquareLatex);
  const complexPairsLatex = complexFactors.map((cf) => cf.pairLatex);
  const effectiveGainK = cleanFloat(numY[0]! / denY[0]!);

  const rLatex = inputSignal === 'step' ? '\\frac{1}{s}' : '1';
  const yLatex = formatNumericRationalLatex(Y, { decimals, semanticColors });
  const setupLatexBlocks = [`R(s) = ${rLatex}`, `Y(s) = P(s)R(s) = ${yLatex}`];

  if (constantTerm !== 0) {
    const bLatex = formatLatexNumber(constantTerm, decimals);
    if (isZeroPolynomial(properRemainder)) {
      setupLatexBlocks.push(`Y(s) = ${bLatex}`);
    } else {
      const remLatex = formatNumericRationalLatex(
        { num: properRemainder, den: denY },
        { decimals, semanticColors }
      );
      setupLatexBlocks.push(`Y(s) = ${bLatex} + ${remLatex}`);
    }
  }

  const factLatexBlocks: string[] = [];
  if (poles.length > 0) {
    factLatexBlocks.push(`Y(s) = \\frac{${numYFact.factoredLatex}}{${factoredDenLatex}}`);
  }
  for (const cf of complexFactors) {
    factLatexBlocks.push(formatExplicitComplexPairBlock(cf, decimals));
  }

  const hasMultiplePoles = poles.some((pole) => pole.multiplicity > 1);
  const factSummaryParts: string[] = ['Se factoriza el denominador de Y(s) para clasificar sus polos'];
  if (complexFactors.length > 0) {
    factSummaryParts.push('aplicando completado de cuadrados [(s + σ)² + ω²]');
  }
  if (hasMultiplePoles) {
    factSummaryParts.push('e identificando polos múltiples (s + p)^r');
  }

  const steps: CalculationStep[] = [
    {
      id: 'residues-step-setup',
      index: 0,
      title: 'Formación de Y(s) = P(s)R(s)',
      summary:
        inputSignal === 'step'
          ? 'Se multiplica P(s) por la entrada escalón unitario R(s) = 1/s.'
          : 'Se evalúa Y(s) = P(s) ante entrada impulso unitario R(s) = 1.',
      latexBlocks: setupLatexBlocks,
      helpTopicId: 'residuos-til',
    },
    {
      id: 'residues-step-factorization',
      index: 1,
      title: 'Factorización y completado de cuadrados',
      summary: `${factSummaryParts.join(', ')}.`,
      latexBlocks: factLatexBlocks.length > 0 ? factLatexBlocks : [yLatex],
      helpTopicId: 'residuos-til',
    },
  ];

  return {
    P: normalizedP,
    inputSignal,
    Y,
    constantTerm,
    effectiveGainK,
    denominatorFactorization,
    poles,
    zeros: numYFact.roots,
    completedSquaresLatex,
    complexPairsLatex,
    hasInputOriginPole,
    isZeroOutput: false,
    steps,
  };
}
