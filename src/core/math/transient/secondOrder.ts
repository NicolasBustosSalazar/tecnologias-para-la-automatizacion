import { DEFAULT_TOLERANCE, MathParserError } from '../types';
import type {
  CalculationStep,
  Complex,
  NumericRationalFunction,
  ParametricPolynomial,
  PoleOrZero,
  RationalFunction,
  TransientAnalysisResult,
} from '../types';
import { cleanFloat, evaluatePolynomial, normalizePolynomial } from '../polynomial/operations';
import { hasSymbolicKInPolynomial, normalizeParametricPolynomial } from '../polynomial/parametric';
import { findPolynomialRoots } from '../polynomial/roots';
import {
  formatLatexNumber,
  formatNumericRationalLatex,
  formatRealPolynomialLatex,
  SEMANTIC_LATEX_COLORS,
} from '../polynomial/latex';
import { computeResiduesAndTil } from '../residues/til';
import { formatNumberPlainEs } from '../routh/tableBuilder';

export const TRANSIENT_AXIS_TOL = 1e-7;
export const OPTIMAL_ZETA_MIN = 0.4;
export const OPTIMAL_ZETA_MAX = 0.8;
export const PRACTICAL_ZETA_THRESHOLD = 0.69;

export type TransientAlert = TransientAnalysisResult['alerts'][number];

export type DampingRegimeKey =
  | 'overdamped'
  | 'critically-damped'
  | 'underdamped'
  | 'undamped'
  | 'unstable-negative-damping'
  | 'unstable-nonpositive-c';

export interface DampingRegimeEntry {
  key: Exclude<DampingRegimeKey, 'unstable-nonpositive-c'>;
  conditionLatex: string;
  polesDescription: string;
  regime: string;
  formulaLatex: string;
  observation: string;
}

/**
 * Tabla oficial verificada de regímenes de amortiguamiento según ζ (RF-21, SRS Sec. 2.1).
 * Incluye explícitamente la fórmula real sin j para ζ > 1, el rango óptimo 0,4 < ζ < 0,8
 * y el umbral práctico ζ = 0,69 (S_p = 5%).
 */
export const DAMPING_REGIME_TABLE: readonly DampingRegimeEntry[] = [
  {
    key: 'overdamped',
    conditionLatex: '\\zeta > 1',
    polesDescription: 'Reales negativos y distintos',
    regime: 'Sobreamortiguado',
    formulaLatex: 's_{1,2} = -\\zeta\\omega_n \\pm \\omega_n\\sqrt{\\zeta^2 - 1}',
    observation: 'Respuesta lenta y monótona sin oscilaciones (fórmula real sin j).',
  },
  {
    key: 'critically-damped',
    conditionLatex: '\\zeta = 1',
    polesDescription: 'Reales negativos iguales (polo doble)',
    regime: 'Críticamente amortiguado',
    formulaLatex: 's_{1,2} = -\\omega_n',
    observation: 'Respuesta más rápida sin sobrepico; coincide con el punto de ruptura en 2.º orden.',
  },
  {
    key: 'underdamped',
    conditionLatex: '0 < \\zeta < 1',
    polesDescription: 'Complejos conjugados en semiplano izquierdo (SPI)',
    regime: 'Subamortiguado',
    formulaLatex: 's_{1,2} = -\\zeta\\omega_n \\pm j\\omega_n\\sqrt{1 - \\zeta^2}',
    observation: 'Rango óptimo teórico 0,4 < ζ < 0,8; umbral práctico ζ = 0,69 (S_p = 5%).',
  },
  {
    key: 'undamped',
    conditionLatex: '\\zeta = 0',
    polesDescription: 'Imaginarios puros conjugados sobre jω',
    regime: 'Oscilatorio permanente',
    formulaLatex: 's_{1,2} = \\pm j\\omega_n',
    observation: 'Marginalmente estable; oscilación sostenida de amplitud constante.',
  },
  {
    key: 'unstable-negative-damping',
    conditionLatex: '\\zeta < 0',
    polesDescription: 'Polos en el semiplano derecho (SPD)',
    regime: 'Inestable (amortiguamiento negativo)',
    formulaLatex: 's_{1,2} = -\\zeta\\omega_n \\pm j\\omega_n\\sqrt{1 - \\zeta^2}\\;(\\zeta\\omega_n < 0)',
    observation: 'Respuesta divergente en el tiempo; el Teorema del Valor Final no aplica.',
  },
] as const;

export interface SecondOrderMethodValues {
  wn: number;
  zeta: number;
  phiRad: number;
  phiDeg: number;
  wd: number;
  latexBlocks: string[];
}

export interface SecondOrderDualMethod {
  b: number;
  c: number;
  graphical: SecondOrderMethodValues;
  standardForm: SecondOrderMethodValues;
  maxDiff: number;
}

export interface DampingEvaluation {
  regimeKey: DampingRegimeKey;
  regime: string;
  poleFormulaLatex: string;
  inOptimalRange: boolean;
  abovePracticalThreshold: boolean;
  optimalRangeNote: string;
  regimeTable: readonly DampingRegimeEntry[];
}

export interface UnderdampedMetricsOutput {
  metrics: TransientAnalysisResult['metrics'];
  spRatio: number;
  bandAlerts: Array<'ts5-not-viable' | 'ts2-not-viable' | 'ts1-not-viable'>;
}

export interface NumericalStepMetricsOutput {
  metrics: TransientAnalysisResult['metrics'];
  samples: Array<{ t: number; y: number }>;
  horizon: number;
}

export interface SecondOrderAnalysisOptions {
  openLoopGH?: RationalFunction;
  characteristicPoly?: ParametricPolynomial;
  gainK?: number;
  customBandPercent?: number;
  decimals?: 2 | 3;
  semanticColors?: boolean;
  sampleCount?: number;
  /** Etiqueta de prefijo para aproximación por polos dominantes (RF-23) */
  approximationLabel?: string;
  /** Evaluador temporal real para graficar la curva exacta del sistema original */
  externalEvaluateY?: (t: number) => number;
}

export interface SecondOrderAnalysisOutput {
  isStable: boolean;
  stabilityKind: 'stable' | 'marginally-stable' | 'unstable';
  yFinal: number;
  b: number;
  c: number;
  poles: PoleOrZero[];
  systemParams?: NonNullable<TransientAnalysisResult['systemParams']>;
  dualMethod?: SecondOrderDualMethod;
  dampingEvaluation: DampingEvaluation;
  hasDisplacedPoles: boolean;
  alerts: TransientAlert[];
  metrics: TransientAnalysisResult['metrics'];
  samples: Array<{ t: number; y: number }>;
  steps: CalculationStep[];
}

const NUMERICAL_GRID_POINTS = 1600;
const BISECTION_ITERATIONS = 38;
const GOLDEN_RATIO_INV = (Math.sqrt(5) - 1) / 2;

function expandPolesWithMultiplicity(poles: readonly PoleOrZero[]): Complex[] {
  const expanded: Complex[] = [];
  for (const pole of poles) {
    for (let i = 0; i < pole.multiplicity; i += 1) {
      expanded.push({ re: pole.value.re, im: pole.value.im });
    }
  }
  return expanded;
}

/**
 * Valida la banda configurable x% para t_{sx%} (RF-22, TC-MA10-05, SEC-04):
 * debe ser un número finito estrictamente dentro del intervalo abierto (0, 100).
 */
export function validateCustomBandPercent(customBandPercent?: number): number | undefined {
  if (customBandPercent === undefined) {
    return undefined;
  }
  if (!Number.isFinite(customBandPercent) || customBandPercent <= 0 || customBandPercent >= 100) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'La banda de establecimiento configurable x% debe ser un número finito estrictamente entre 0 y 100.'
    );
  }
  return customBandPercent;
}

/**
 * Valida la cantidad de muestras temporales para graficación (SEC-04).
 */
export function validateSampleCount(sampleCount?: number): number {
  if (sampleCount === undefined) {
    return 200;
  }
  if (!Number.isInteger(sampleCount) || sampleCount < 10 || sampleCount > 5000) {
    throw new MathParserError(
      'INVALID_PARAMETER',
      'La cantidad de muestras temporales debe ser un entero entre 10 y 5000.'
    );
  }
  return sampleCount;
}

/**
 * Detecta la condición de polos desplazados del origen (SRS Sec. 2.3 #1, RF-21):
 * ningún polo de lazo abierto está en s = 0, de modo que c = K + a_1 a_2 => ω_n^2 = c ≠ K.
 */
export function detectDisplacedPoles(input: {
  openLoopGH?: RationalFunction;
  characteristicPoly?: ParametricPolynomial;
}): boolean {
  if (input.openLoopGH) {
    const den = normalizePolynomial(input.openLoopGH.den);
    return Math.abs(den[den.length - 1]!) > DEFAULT_TOLERANCE;
  }
  if (input.characteristicPoly && hasSymbolicKInPolynomial(input.characteristicPoly)) {
    const norm = normalizeParametricPolynomial(input.characteristicPoly);
    const constCoeff = norm[norm.length - 1]!;
    return Math.abs(constCoeff.constant) > DEFAULT_TOLERANCE;
  }
  return false;
}

/**
 * Clasifica el régimen de amortiguamiento según la tabla verificada de cátedra (RF-21),
 * evaluando rango óptimo teórico (0,4 < ζ < 0,8) y umbral práctico (ζ = 0,69 para S_p = 5%).
 */
export function classifyDampingRegime(zeta: number, cPositive = true): DampingEvaluation {
  if (!cPositive) {
    return {
      regimeKey: 'unstable-nonpositive-c',
      regime: 'Inestable (término independiente c ≤ 0)',
      poleFormulaLatex: 's_{1,2} = \\frac{-b \\pm \\sqrt{b^2 - 4c}}{2}',
      inOptimalRange: false,
      abovePracticalThreshold: false,
      optimalRangeNote:
        'Al resultar c ≤ 0 existe al menos un polo real en el semiplano derecho o en el origen; no corresponde la forma estándar subamortiguada.',
      regimeTable: DAMPING_REGIME_TABLE,
    };
  }

  if (zeta > 1 + TRANSIENT_AXIS_TOL) {
    return {
      regimeKey: 'overdamped',
      regime: 'Sobreamortiguado',
      poleFormulaLatex: 's_{1,2} = -\\zeta\\omega_n \\pm \\omega_n\\sqrt{\\zeta^2 - 1}',
      inOptimalRange: false,
      abovePracticalThreshold: true,
      optimalRangeNote:
        'Con ζ > 1 los polos son reales negativos distintos (fórmula real sin j) y la respuesta es lenta y monótona, fuera del rango óptimo 0,4 < ζ < 0,8.',
      regimeTable: DAMPING_REGIME_TABLE,
    };
  }

  if (Math.abs(zeta - 1) <= TRANSIENT_AXIS_TOL) {
    return {
      regimeKey: 'critically-damped',
      regime: 'Críticamente amortiguado',
      poleFormulaLatex: 's_{1,2} = -\\omega_n',
      inOptimalRange: false,
      abovePracticalThreshold: true,
      optimalRangeNote:
        'Con ζ = 1 existe un polo real doble en s = -ω_n: es la respuesta más rápida sin sobrepico, por encima del rango óptimo subamortiguado 0,4 < ζ < 0,8.',
      regimeTable: DAMPING_REGIME_TABLE,
    };
  }

  if (zeta > TRANSIENT_AXIS_TOL) {
    const inOptimalRange = zeta > OPTIMAL_ZETA_MIN && zeta < OPTIMAL_ZETA_MAX;
    const abovePracticalThreshold = zeta > PRACTICAL_ZETA_THRESHOLD;
    let optimalRangeNote: string;
    if (zeta <= OPTIMAL_ZETA_MIN) {
      optimalRangeNote =
        'Subamortiguado por debajo del rango óptimo (ζ ≤ 0,4): respuesta rápida pero con sobrepico elevado (> 25%).';
    } else if (inOptimalRange && abovePracticalThreshold) {
      optimalRangeNote =
        'Dentro del rango óptimo teórico (0,4 < ζ < 0,8), pero supera el umbral práctico ζ = 0,69 (S_p < 5% ⇒ banda t_{s5%} no viable; se recomienda banda del 2%).';
    } else if (inOptimalRange) {
      optimalRangeNote =
        'Dentro del rango óptimo teórico (0,4 < ζ < 0,8) y por debajo del umbral práctico ζ = 0,69 (S_p ≥ 5%).';
    } else {
      optimalRangeNote =
        'Por encima del rango óptimo teórico (ζ ≥ 0,8) y del umbral práctico ζ = 0,69: sobrepico muy reducido (< 1,52%) y banda t_{s5%} no viable.';
    }

    return {
      regimeKey: 'underdamped',
      regime: 'Subamortiguado',
      poleFormulaLatex: 's_{1,2} = -\\zeta\\omega_n \\pm j\\omega_n\\sqrt{1 - \\zeta^2}',
      inOptimalRange,
      abovePracticalThreshold,
      optimalRangeNote,
      regimeTable: DAMPING_REGIME_TABLE,
    };
  }

  if (Math.abs(zeta) <= TRANSIENT_AXIS_TOL) {
    return {
      regimeKey: 'undamped',
      regime: 'Oscilatorio permanente',
      poleFormulaLatex: 's_{1,2} = \\pm j\\omega_n',
      inOptimalRange: false,
      abovePracticalThreshold: false,
      optimalRangeNote:
        'Con ζ = 0 los polos son imaginarios puros ±jω_n: el sistema es marginalmente estable y oscila indefinidamente sin amortiguamiento.',
      regimeTable: DAMPING_REGIME_TABLE,
    };
  }

  const unstableFormula =
    zeta <= -1 + TRANSIENT_AXIS_TOL
      ? 's_{1,2} = -\\zeta\\omega_n \\pm \\omega_n\\sqrt{\\zeta^2 - 1}'
      : 's_{1,2} = -\\zeta\\omega_n \\pm j\\omega_n\\sqrt{1 - \\zeta^2}';

  return {
    regimeKey: 'unstable-negative-damping',
    regime: 'Inestable (amortiguamiento negativo)',
    poleFormulaLatex: unstableFormula,
    inOptimalRange: false,
    abovePracticalThreshold: false,
    optimalRangeNote:
      'Con ζ < 0 existen polos en el semiplano derecho (SPD): la respuesta diverge con el tiempo.',
    regimeTable: DAMPING_REGIME_TABLE,
  };
}

/**
 * Calcula ω_n, ζ, φ y ω_d en paralelo por el método gráfico (Pitágoras en el plano s)
 * y por igualación a la forma estándar s^2 + 2ζω_n s + ω_n^2 = 0 (RF-21, CT-09, RNF-02).
 */
export function computeDualMethodSecondOrder(
  b: number,
  c: number,
  poles: readonly PoleOrZero[],
  decimals: 2 | 3 = 3
): SecondOrderDualMethod {
  const wnStd = Math.sqrt(c);
  const zetaStd = cleanFloat(b / (2 * wnStd));
  let wdStd: number;
  let phiRadStd: number;
  if (Math.abs(zetaStd) < 1 - TRANSIENT_AXIS_TOL) {
    wdStd = wnStd * Math.sqrt(1 - zetaStd * zetaStd);
    phiRadStd = Math.acos(Math.max(-1, Math.min(1, zetaStd)));
  } else {
    wdStd = 0;
    phiRadStd = zetaStd >= 0 ? 0 : Math.PI;
  }
  const phiDegStd = (phiRadStd * 180) / Math.PI;

  const standardPolyLatex = formatRealPolynomialLatex([1, b, c], { decimals });
  const standardLatexBlocks: string[] = [
    `${standardPolyLatex} = s^2 + 2\\zeta\\omega_n s + \\omega_n^2`,
    `\\omega_n = \\sqrt{${formatLatexNumber(c, decimals)}} = ${formatLatexNumber(wnStd, decimals)}\\text{ rad/s}, \\quad \\zeta = \\frac{${formatLatexNumber(b, decimals)}}{2\\omega_n} = ${formatLatexNumber(zetaStd, decimals)}`,
  ];
  if (wdStd > 0) {
    standardLatexBlocks.push(
      `\\omega_d = \\omega_n\\sqrt{1 - \\zeta^2} = ${formatLatexNumber(wdStd, decimals)}\\text{ rad/s}, \\quad \\varphi = \\arccos(\\zeta) = ${formatLatexNumber(phiDegStd, decimals)}^\\circ`
    );
  } else {
    standardLatexBlocks.push(
      `\\omega_d = 0\\text{ rad/s}, \\quad \\varphi = ${formatLatexNumber(phiDegStd, decimals)}^\\circ`
    );
  }

  const expanded = expandPolesWithMultiplicity(poles);
  const p1 = expanded[0]!;
  const p2 = expanded[1]!;

  let wnGraph: number;
  let zetaGraph: number;
  let wdGraph: number;
  let phiRadGraph: number;
  let graphicalLatexBlocks: string[];

  if (Math.abs(p1.im) > TRANSIENT_AXIS_TOL) {
    const sigma = -p1.re;
    wdGraph = Math.abs(p1.im);
    wnGraph = Math.hypot(sigma, wdGraph);
    zetaGraph = cleanFloat(sigma / wnGraph);
    phiRadGraph = Math.atan2(wdGraph, sigma);
    const phiDegGraph = (phiRadGraph * 180) / Math.PI;
    graphicalLatexBlocks = [
      `s_{1,2} = ${formatLatexNumber(p1.re, decimals)} \\pm j${formatLatexNumber(wdGraph, decimals)}`,
      `\\omega_n = \\sqrt{\\sigma^2 + \\omega_d^2} = \\sqrt{(${formatLatexNumber(sigma, decimals)})^2 + (${formatLatexNumber(wdGraph, decimals)})^2} = ${formatLatexNumber(wnGraph, decimals)}\\text{ rad/s}`,
      `\\varphi = \\operatorname{atan2}(\\omega_d, \\sigma) = ${formatLatexNumber(phiDegGraph, decimals)}^\\circ, \\quad \\zeta = \\cos(\\varphi) = \\frac{\\sigma}{\\omega_n} = ${formatLatexNumber(zetaGraph, decimals)}`,
    ];
  } else {
    wnGraph = Math.sqrt(p1.re * p2.re);
    const sigmaAvg = -(p1.re + p2.re) / 2;
    zetaGraph = cleanFloat(sigmaAvg / wnGraph);
    wdGraph = 0;
    phiRadGraph = zetaGraph >= 0 ? 0 : Math.PI;
    const phiDegGraph = (phiRadGraph * 180) / Math.PI;
    graphicalLatexBlocks = [
      `p_1 = ${formatLatexNumber(p1.re, decimals)}, \\quad p_2 = ${formatLatexNumber(p2.re, decimals)}`,
      `\\omega_n = \\sqrt{p_1 \\cdot p_2} = ${formatLatexNumber(wnGraph, decimals)}\\text{ rad/s}, \\quad \\zeta = \\frac{-(p_1 + p_2)}{2\\omega_n} = ${formatLatexNumber(zetaGraph, decimals)}`,
      `\\omega_d = 0\\text{ rad/s}, \\quad \\varphi = ${formatLatexNumber(phiDegGraph, decimals)}^\\circ`,
    ];
  }

  const phiDegGraph = (phiRadGraph * 180) / Math.PI;
  const maxDiff = Math.max(
    Math.abs(wnGraph - wnStd),
    Math.abs(zetaGraph - zetaStd),
    Math.abs(phiRadGraph - phiRadStd),
    Math.abs(wdGraph - wdStd)
  );

  return {
    b,
    c,
    graphical: {
      wn: wnGraph,
      zeta: zetaGraph,
      phiRad: phiRadGraph,
      phiDeg: phiDegGraph,
      wd: wdGraph,
      latexBlocks: graphicalLatexBlocks,
    },
    standardForm: {
      wn: wnStd,
      zeta: zetaStd,
      phiRad: phiRadStd,
      phiDeg: phiDegStd,
      wd: wdStd,
      latexBlocks: standardLatexBlocks,
    },
    maxDiff,
  };
}

/**
 * Calcula las métricas cerradas de 2.º orden subamortiguado (0 < ζ < 1)
 * estrictamente referidas a y(∞) = P(0) con las fórmulas oficiales de cátedra
 * (SRS Sec. 2.1, RF-22, SUP-01, CT-09, CT-10).
 */
export function computeUnderdampedClosedFormMetrics(
  wn: number,
  zeta: number,
  phiRad: number,
  wd: number,
  customBandPercent?: number
): UnderdampedMetricsOutput {
  const validatedBand = validateCustomBandPercent(customBandPercent);
  const tc = (Math.PI - phiRad) / wd;
  const tr = tc / 2; // SUP-01: convención obligatoria de cátedra
  const tp = Math.PI / wd;
  const spRatio = Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta));
  const spPercent = spRatio * 100;
  const T = 1 / (zeta * wn);
  const ts5 = 3 * T;
  const ts2 = 4 * T;
  const ts1 = 4.6 * T;

  const tsCustom =
    validatedBand !== undefined
      ? {
          bandPercent: validatedBand,
          value: Math.log(validatedBand / 100) / (-zeta * wn),
        }
      : undefined;

  const bandAlerts: Array<'ts5-not-viable' | 'ts2-not-viable' | 'ts1-not-viable'> = [];
  if (spPercent < 5) {
    bandAlerts.push('ts5-not-viable');
  }
  if (spPercent < 2) {
    bandAlerts.push('ts2-not-viable');
  }
  if (spPercent < 1) {
    bandAlerts.push('ts1-not-viable');
  }

  return {
    metrics: {
      tr,
      tc,
      tp,
      spPercent,
      T,
      ts5,
      ts2,
      ts1,
      ...(tsCustom ? { tsCustom } : {}),
    },
    spRatio,
    bandAlerts,
  };
}

/**
 * Genera muestras uniformes { t, y } garantizando valores finitos (SEC-04).
 */
export function sampleStepResponse(
  evaluateY: (t: number) => number,
  horizon: number,
  sampleCount: number
): Array<{ t: number; y: number }> {
  const samples: Array<{ t: number; y: number }> = [];
  const step = horizon / (sampleCount - 1);
  for (let i = 0; i < sampleCount; i += 1) {
    const t = i === sampleCount - 1 ? horizon : i * step;
    const y = evaluateY(t);
    samples.push({ t, y });
  }
  return samples;
}

function bisectCrossing(
  fn: (t: number) => number,
  tLow: number,
  tHigh: number,
  fnLowNegative: boolean
): number {
  let lo = tLow;
  let hi = tHigh;
  for (let iter = 0; iter < BISECTION_ITERATIONS; iter += 1) {
    const mid = 0.5 * (lo + hi);
    const val = fn(mid);
    if ((val < 0) === fnLowNegative) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

function goldenSectionMaximize(
  fn: (t: number) => number,
  left: number,
  right: number
): { t: number; value: number } {
  let a = left;
  let b = right;
  let c = b - GOLDEN_RATIO_INV * (b - a);
  let d = a + GOLDEN_RATIO_INV * (b - a);
  let fc = fn(c);
  let fd = fn(d);

  for (let iter = 0; iter < BISECTION_ITERATIONS; iter += 1) {
    if (fc < fd) {
      a = c;
      c = d;
      fc = fd;
      d = a + GOLDEN_RATIO_INV * (b - a);
      fd = fn(d);
    } else {
      b = d;
      d = c;
      fd = fc;
      c = b - GOLDEN_RATIO_INV * (b - a);
      fc = fn(c);
    }
  }

  const tPeak = 0.5 * (a + b);
  return { t: tPeak, value: fn(tPeak) };
}

function findLastBandExit(
  times: readonly number[],
  uValues: readonly number[],
  evalU: (t: number) => number,
  bandDecimal: number
): number {
  let lastOutside = -1;
  for (let i = uValues.length - 1; i >= 0; i -= 1) {
    if (Math.abs(uValues[i]! - 1) > bandDecimal) {
      lastOutside = i;
      break;
    }
  }
  if (lastOutside === -1) {
    return 0;
  }
  if (lastOutside === uValues.length - 1) {
    return times[lastOutside]!;
  }
  return bisectCrossing(
    (t) => Math.abs(evalU(t) - 1) - bandDecimal,
    times[lastOutside]!,
    times[lastOutside + 1]!,
    false
  );
}

/**
 * Mide numéricamente t_c, t_r = t_c/2 (SUP-01), t_p, S_{p%} y tiempos de establecimiento
 * t_{s5%}, t_{s2%}, t_{s1%} y t_{sx%} sobre la curva exacta y(t) respecto de y(∞) = P(0)
 * para sistemas estables (usado en ζ ≥ 1, 2.º orden con ceros finitos y orden n ≠ 2 en RF-23).
 */
export function measureNumericalStepMetrics(
  evaluateY: (t: number) => number,
  yFinal: number,
  poles: readonly PoleOrZero[],
  options: {
    customBandPercent?: number;
    sampleCount?: number;
    timeConstantT?: number;
  } = {}
): NumericalStepMetricsOutput {
  const validatedBand = validateCustomBandPercent(options.customBandPercent);
  const sampleCount = validateSampleCount(options.sampleCount);

  const minAbsRe = poles.reduce((min, p) => Math.min(min, Math.abs(p.value.re)), Number.POSITIVE_INFINITY);
  const maxMult = poles.reduce((max, p) => Math.max(max, p.multiplicity), 1);
  const tightestBand = Math.min(0.01, validatedBand !== undefined ? validatedBand / 100 : 0.01);

  if (Math.abs(yFinal) <= TRANSIENT_AXIS_TOL) {
    const zeroHorizon = Math.max(10 / minAbsRe, 1);
    return {
      metrics: {
        tr: 0,
        tc: 0,
        spPercent: 0,
        ...(options.timeConstantT !== undefined ? { T: options.timeConstantT } : {}),
      },
      samples: sampleStepResponse(evaluateY, zeroHorizon, sampleCount),
      horizon: zeroHorizon,
    };
  }

  const evalU = (t: number): number => evaluateY(t) / yFinal;
  const searchHorizon = Math.max(
    14 / minAbsRe,
    ((Math.abs(Math.log(tightestBand)) + maxMult * 2 + 8) / minAbsRe) * 1.5
  );

  const times = new Array<number>(NUMERICAL_GRID_POINTS + 1);
  const uValues = new Array<number>(NUMERICAL_GRID_POINTS + 1);
  const dt = searchHorizon / NUMERICAL_GRID_POINTS;
  for (let i = 0; i <= NUMERICAL_GRID_POINTS; i += 1) {
    const t = i === NUMERICAL_GRID_POINTS ? searchHorizon : i * dt;
    times[i] = t;
    uValues[i] = evalU(t);
  }

  // 1) t_c: primer cruce por y(∞) (u = 1); si es monótona sin cruce, tiempo 10% -> 90%
  let tc: number;
  let firstCrossIdx = -1;
  for (let i = 1; i <= NUMERICAL_GRID_POINTS; i += 1) {
    if (uValues[i - 1]! < 1 && uValues[i]! >= 1) {
      firstCrossIdx = i;
      break;
    }
  }

  if (firstCrossIdx !== -1) {
    tc = bisectCrossing((t) => evalU(t) - 1, times[firstCrossIdx - 1]!, times[firstCrossIdx]!, true);
  } else {
    let t10 = 0;
    let t90 = searchHorizon;
    for (let i = 1; i <= NUMERICAL_GRID_POINTS; i += 1) {
      if (uValues[i - 1]! < 0.1 && uValues[i]! >= 0.1) {
        t10 = bisectCrossing((t) => evalU(t) - 0.1, times[i - 1]!, times[i]!, true);
        break;
      }
    }
    for (let i = 1; i <= NUMERICAL_GRID_POINTS; i += 1) {
      if (uValues[i - 1]! < 0.9 && uValues[i]! >= 0.9) {
        t90 = bisectCrossing((t) => evalU(t) - 0.9, times[i - 1]!, times[i]!, true);
        break;
      }
    }
    tc = Math.max(0, t90 - t10);
  }
  const tr = tc / 2; // SUP-01: convención obligatoria de cátedra

  // 2) t_p y S_p% (pico máximo relativo a y(∞))
  let maxIdx = 0;
  for (let i = 1; i <= NUMERICAL_GRID_POINTS; i += 1) {
    if (uValues[i]! > uValues[maxIdx]!) {
      maxIdx = i;
    }
  }
  const leftBracket = times[Math.max(0, maxIdx - 1)]!;
  const rightBracket = times[Math.min(NUMERICAL_GRID_POINTS, maxIdx + 1)]!;
  const peak = goldenSectionMaximize(evalU, leftBracket, rightBracket);
  const hasOvershoot = peak.value > 1 + 1e-6;
  const tp = hasOvershoot ? peak.t : undefined;
  const spPercent = hasOvershoot ? (peak.value - 1) * 100 : 0;

  // 3) Bandas de establecimiento t_{s5%}, t_{s2%}, t_{s1%} y t_{sx%}
  const ts5 = findLastBandExit(times, uValues, evalU, 0.05);
  const ts2 = findLastBandExit(times, uValues, evalU, 0.02);
  const ts1 = findLastBandExit(times, uValues, evalU, 0.01);
  const tsCustom =
    validatedBand !== undefined
      ? {
          bandPercent: validatedBand,
          value: findLastBandExit(times, uValues, evalU, validatedBand / 100),
        }
      : undefined;

  const targetPlotEnd = Math.max(
    1.35 * Math.max(ts1, tsCustom?.value ?? 0),
    1.5 * Math.max(tp ?? 0, tc),
    5 / minAbsRe
  );
  const plotHorizon = Math.min(searchHorizon, Math.max(targetPlotEnd, 0.5));

  return {
    metrics: {
      tr,
      tc,
      ...(tp !== undefined ? { tp } : {}),
      spPercent,
      ...(options.timeConstantT !== undefined ? { T: options.timeConstantT } : {}),
      ts5,
      ts2,
      ts1,
      ...(tsCustom ? { tsCustom } : {}),
    },
    samples: sampleStepResponse(evaluateY, plotHorizon, sampleCount),
    horizon: plotHorizon,
  };
}

function buildDisplacedPolesStepBlock(
  b: number,
  c: number,
  wn: number,
  decimals: 2 | 3,
  gainK?: number
): string {
  const cStr = formatLatexNumber(c, decimals);
  const wnStr = formatLatexNumber(wn, decimals);
  if (gainK !== undefined) {
    const kStr = formatLatexNumber(gainK, decimals);
    return `\\omega_n^2 = c = ${cStr} \\neq K = ${kStr} \\;\\Longrightarrow\\; \\omega_n = \\sqrt{${cStr}} = ${wnStr} \\neq \\sqrt{${kStr}}`;
  }
  const bStr = formatLatexNumber(b, decimals);
  return `q(s) = s^2 + ${bStr}s + ${cStr}: \\quad \\omega_n^2 = c = ${cStr} \\neq K \\;\\Longrightarrow\\; \\omega_n = \\sqrt{${cStr}} = ${wnStr}`;
}

/**
 * Ejecuta el análisis completo de un sistema de 2.º orden (exacto o reducido por polos dominantes):
 * doble método paralelo (Pitágoras + igualación a forma estándar), alerta de polos desplazados,
 * tabla de regímenes de ζ, métricas temporales referidas a y(∞) = P(0), t_{sx%} configurable
 * y alertas de inviabilidad de banda (RF-21, RF-22, SRS Sec. 2.1/2.3, SUP-01, CT-09, CT-10).
 */
export function analyzeSecondOrderSystem(
  P: NumericRationalFunction,
  options: SecondOrderAnalysisOptions = {}
): SecondOrderAnalysisOutput {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const validatedBand = validateCustomBandPercent(options.customBandPercent);
  const sampleCount = validateSampleCount(options.sampleCount);

  const normNum = normalizePolynomial(P.num);
  const normDen = normalizePolynomial(P.den);
  const leadDen = normDen[0]!;
  const monicDen = [1, normDen[1]! / leadDen, normDen[2]! / leadDen];
  const b = cleanFloat(monicDen[1]!);
  const c = cleanFloat(monicDen[2]!);
  const poles = findPolynomialRoots(monicDen, { kind: 'pole' });

  const hasDisplacedPoles = detectDisplacedPoles({
    openLoopGH: options.openLoopGH,
    characteristicPoly: options.characteristicPoly,
  });

  const til = computeResiduesAndTil(P, 'step', { decimals, semanticColors });
  const evaluateY = options.externalEvaluateY ?? til.evaluateY;
  const pLatex = formatNumericRationalLatex(P, { decimals, semanticColors });
  const prefix = options.approximationLabel ? `${options.approximationLabel} — ` : '';

  // Caso degenerado/inestable con c <= 0
  if (c <= TRANSIENT_AXIS_TOL) {
    const dampingEvaluation = classifyDampingRegime(0, false);
    const yFinal = Math.abs(c) > TRANSIENT_AXIS_TOL ? cleanFloat(evaluatePolynomial(normNum, 0) / evaluatePolynomial(normDen, 0)) : 0;
    const maxRe = poles.reduce((max, p) => Math.max(max, Math.abs(p.value.re)), 1);
    const safeHorizon = Math.min(3 / Math.max(maxRe, 0.5), 4);
    const samples = sampleStepResponse(evaluateY, safeHorizon, sampleCount);

    return {
      isStable: false,
      stabilityKind: 'unstable',
      yFinal,
      b,
      c,
      poles,
      dampingEvaluation,
      hasDisplacedPoles: false,
      alerts: [],
      metrics: { tr: 0, tc: 0, spPercent: 0 },
      samples,
      steps: [
        {
          id: 'transient-step-unstable-c',
          index: 0,
          title: `${prefix}Diagnóstico de estabilidad y régimen`,
          summary:
            'El término independiente c ≤ 0 impide formar ω_n² = c > 0: el sistema no es asintóticamente estable y no admite métricas de respuesta transitoria de 2.º orden estable.',
          latexBlocks: [`P(s) = ${pLatex}`, dampingEvaluation.poleFormulaLatex],
          helpTopicId: 'tiempos-transitorios',
        },
      ],
    };
  }

  // c > 0: doble método paralelo (Pitágoras + igualación a forma estándar)
  const dualMethod = computeDualMethodSecondOrder(b, c, poles, decimals);
  const { wn, zeta, phiRad, phiDeg, wd } = dualMethod.standardForm;
  const dampingEvaluation = classifyDampingRegime(zeta, true);
  const systemParams: NonNullable<TransientAnalysisResult['systemParams']> = {
    wn,
    zeta,
    phiRad,
    phiDeg,
    wd,
    regime: dampingEvaluation.regime,
  };

  const yFinal = cleanFloat(evaluatePolynomial(normNum, 0) / evaluatePolynomial(normDen, 0));
  const alerts: TransientAlert[] = [];
  if (hasDisplacedPoles) {
    alerts.push('displaced-poles');
  }

  const wnToken = semanticColors
    ? `\\textcolor{${SEMANTIC_LATEX_COLORS.geometric}}{\\omega_n}`
    : '\\omega_n';
  const zetaToken = semanticColors
    ? `\\textcolor{${SEMANTIC_LATEX_COLORS.geometric}}{\\zeta}`
    : '\\zeta';

  const paramsLatexBlocks: string[] = [
    `P(s) = ${pLatex}, \\qquad y(\\infty) = P(0) = ${formatLatexNumber(yFinal, decimals)}`,
    ...dualMethod.standardForm.latexBlocks,
    ...dualMethod.graphical.latexBlocks,
    dampingEvaluation.poleFormulaLatex,
  ];
  if (hasDisplacedPoles) {
    paramsLatexBlocks.push(buildDisplacedPolesStepBlock(b, c, wn, decimals, options.gainK));
  }

  const paramsStep: CalculationStep = {
    id: 'transient-step-params',
    index: 0,
    title: `${prefix}Parámetros del sistema (doble método) y régimen`,
    summary:
      `Por Pitágoras y por igualación a la forma estándar se obtiene ω_n = ${formatNumberPlainEs(wn, decimals)} rad/s, ` +
      `ζ = ${formatNumberPlainEs(zeta, decimals)}, φ = ${formatNumberPlainEs(phiDeg, decimals)}°, ω_d = ${formatNumberPlainEs(wd, decimals)} rad/s ` +
      `y régimen ${dampingEvaluation.regime}. ${dampingEvaluation.optimalRangeNote}` +
      (hasDisplacedPoles
        ? ' Alerta: polos de lazo abierto desplazados del origen (ω_n² = c ≠ K).'
        : ''),
    latexBlocks: paramsLatexBlocks,
    helpTopicId: hasDisplacedPoles ? 'polos-desplazados' : 'tiempos-transitorios',
    ...(hasDisplacedPoles ? { alertIds: ['displaced-poles'] } : {}),
  };

  // Sub-caso inestable con ζ < 0
  if (dampingEvaluation.regimeKey === 'unstable-negative-damping') {
    const safeHorizon = Math.min(3 / Math.max(Math.abs(zeta * wn), 0.5), 4);
    const samples = sampleStepResponse(evaluateY, safeHorizon, sampleCount);
    return {
      isStable: false,
      stabilityKind: 'unstable',
      yFinal,
      b,
      c,
      poles,
      systemParams,
      dualMethod,
      dampingEvaluation,
      hasDisplacedPoles,
      alerts,
      metrics: { tr: 0, tc: 0, spPercent: 0 },
      samples,
      steps: [
        paramsStep,
        {
          id: 'transient-step-metrics',
          index: 1,
          title: `${prefix}Métricas temporales no aplicables (sistema inestable)`,
          summary:
            'Con ζ < 0 los polos se ubican en el semiplano derecho y la salida diverge; el Teorema del Valor Final y las métricas de establecimiento no aplican.',
          latexBlocks: [`${zetaToken} = ${formatLatexNumber(zeta, decimals)} < 0 \\;\\Rightarrow\\; \\text{Sistema inestable}`],
          helpTopicId: 'respuesta-transitoria-estacionaria',
        },
      ],
    };
  }

  // Sub-caso marginalmente estable ζ = 0 (oscilatorio permanente)
  if (dampingEvaluation.regimeKey === 'undamped') {
    const tc = (Math.PI / 2) / wn;
    const tr = tc / 2;
    const tp = Math.PI / wn;
    const spPercent = 100;
    const horizon = (6 * Math.PI) / wn;
    const samples = sampleStepResponse(evaluateY, horizon, sampleCount);

    return {
      isStable: false,
      stabilityKind: 'marginally-stable',
      yFinal,
      b,
      c,
      poles,
      systemParams,
      dualMethod,
      dampingEvaluation,
      hasDisplacedPoles,
      alerts,
      metrics: { tr, tc, tp, spPercent },
      samples,
      steps: [
        paramsStep,
        {
          id: 'transient-step-metrics',
          index: 1,
          title: `${prefix}Oscilación permanente (ζ = 0)`,
          summary:
            'El sistema es marginalmente estable: oscila indefinidamente alrededor de P(0) con S_p% = 100% y sin tiempo de establecimiento finito (el Teorema del Valor Final no aplica).',
          latexBlocks: [
            `t_c = \\frac{\\pi}{2${wnToken}} = ${formatLatexNumber(tc, decimals)}\\text{ s}, \\quad t_r = \\frac{t_c}{2} = ${formatLatexNumber(tr, decimals)}\\text{ s}, \\quad t_p = \\frac{\\pi}{${wnToken}} = ${formatLatexNumber(tp, decimals)}\\text{ s}`,
            `S_{p\\%} = 100\\%, \\quad t_s \\to \\infty`,
          ],
          helpTopicId: 'metricas-escalon',
        },
      ],
    };
  }

  // Sub-caso estable subamortiguado (0 < ζ < 1) sin ceros finitos -> fórmulas cerradas exactas (RF-22)
  const hasFiniteZeros = normNum.length > 1;
  if (dampingEvaluation.regimeKey === 'underdamped' && !hasFiniteZeros && Math.abs(yFinal) > TRANSIENT_AXIS_TOL) {
    const closed = computeUnderdampedClosedFormMetrics(wn, zeta, phiRad, wd, validatedBand);
    alerts.push(...closed.bandAlerts);

    const { metrics } = closed;
    const plotHorizon = Math.max(
      1.35 * Math.max(metrics.ts1!, metrics.tsCustom?.value ?? 0),
      1.6 * metrics.tp!,
      6 * metrics.T!
    );
    const samples = sampleStepResponse(evaluateY, plotHorizon, sampleCount);

    const metricsLatexBlocks: string[] = [
      `y(\\infty) = P(0) = ${formatLatexNumber(yFinal, decimals)}`,
      `t_c = \\frac{\\pi - \\varphi}{\\omega_d} = ${formatLatexNumber(metrics.tc, decimals)}\\text{ s}, \\quad t_r = \\frac{t_c}{2} = ${formatLatexNumber(metrics.tr, decimals)}\\text{ s}, \\quad t_p = \\frac{\\pi}{\\omega_d} = ${formatLatexNumber(metrics.tp!, decimals)}\\text{ s}`,
      `S_p = e^{-\\frac{\\zeta\\pi}{\\sqrt{1-\\zeta^2}}} = ${formatLatexNumber(closed.spRatio, decimals)}, \\quad S_{p\\%} = ${formatLatexNumber(metrics.spPercent, decimals)}\\%`,
    ];

    const bandsLatexBlocks: string[] = [
      `T = \\frac{1}{\\zeta\\omega_n} = ${formatLatexNumber(metrics.T!, decimals)}\\text{ s}`,
      `t_{s5\\%} = 3T = ${formatLatexNumber(metrics.ts5!, decimals)}\\text{ s}, \\quad t_{s2\\%} = 4T = ${formatLatexNumber(metrics.ts2!, decimals)}\\text{ s}, \\quad t_{s1\\%} = 4{,}6T = ${formatLatexNumber(metrics.ts1!, decimals)}\\text{ s}`,
    ];
    if (metrics.tsCustom) {
      bandsLatexBlocks.push(
        `t_{s${formatLatexNumber(metrics.tsCustom.bandPercent, decimals)}\\%} = \\frac{\\ln(${formatLatexNumber(metrics.tsCustom.bandPercent / 100, decimals)})}{-\\zeta\\omega_n} = ${formatLatexNumber(metrics.tsCustom.value, decimals)}\\text{ s}`
      );
    }

    let bandSummary =
      `Con T = ${formatNumberPlainEs(metrics.T!, decimals)} s, las bandas centradas en y(∞) = ${formatNumberPlainEs(yFinal, decimals)} son ` +
      `t_{s5%} = ${formatNumberPlainEs(metrics.ts5!, decimals)} s, t_{s2%} = ${formatNumberPlainEs(metrics.ts2!, decimals)} s y t_{s1%} = ${formatNumberPlainEs(metrics.ts1!, decimals)} s.`;
    if (closed.bandAlerts.includes('ts1-not-viable')) {
      bandSummary +=
        ' Alerta: S_{p%} < 1%, por lo que las bandas del 5%, 2% y 1% no son viables respecto del sobrepico (se sugiere una banda configurable más estrecha).';
    } else if (closed.bandAlerts.includes('ts2-not-viable')) {
      bandSummary +=
        ' Alerta: S_{p%} < 2%, por lo que las bandas del 5% y 2% no son viables; se recomienda evaluar la banda del 1%.';
    } else if (closed.bandAlerts.includes('ts5-not-viable')) {
      bandSummary +=
        ' Alerta: S_{p%} < 5% (ζ > 0,69), por lo que t_{s5%} no es viable; se recomienda utilizar la banda del 2%.';
    }

    const metricsStep: CalculationStep = {
      id: 'transient-step-metrics',
      index: 1,
      title: `${prefix}Métricas temporales referidas a y(∞) = P(0)`,
      summary: `Métricas evaluadas respecto de y(∞) = ${formatNumberPlainEs(yFinal, decimals)} (convención t_r = t_c/2): t_c = ${formatNumberPlainEs(metrics.tc, decimals)} s, t_r = ${formatNumberPlainEs(metrics.tr, decimals)} s, t_p = ${formatNumberPlainEs(metrics.tp!, decimals)} s y S_{p%} = ${formatNumberPlainEs(metrics.spPercent, decimals)}%.`,
      latexBlocks: metricsLatexBlocks,
      helpTopicId: 'metricas-escalon',
    };

    const bandsStep: CalculationStep = {
      id: 'transient-step-bands',
      index: 2,
      title: `${prefix}Constante de tiempo T y bandas de establecimiento`,
      summary: bandSummary,
      latexBlocks: bandsLatexBlocks,
      helpTopicId: closed.bandAlerts.length > 0 ? 'banda-inviable' : 'bandas-establecimiento',
      ...(closed.bandAlerts.length > 0 ? { alertIds: [...closed.bandAlerts] } : {}),
    };

    return {
      isStable: true,
      stabilityKind: 'stable',
      yFinal,
      b,
      c,
      poles,
      systemParams,
      dualMethod,
      dampingEvaluation,
      hasDisplacedPoles,
      alerts,
      metrics,
      samples,
      steps: [paramsStep, metricsStep, bandsStep],
    };
  }

  // Sub-caso estable ζ >= 1 (críticamente amortiguado / sobreamortiguado) o 2.º orden con ceros finitos
  const timeConstantT = 1 / (zeta * wn);
  const measured = measureNumericalStepMetrics(evaluateY, yFinal, poles, {
    customBandPercent: validatedBand,
    sampleCount,
    timeConstantT,
  });

  const numMetrics = measured.metrics;
  const numericLatexBlocks: string[] = [
    `y(\\infty) = P(0) = ${formatLatexNumber(yFinal, decimals)}, \\quad T = \\frac{1}{\\zeta\\omega_n} = ${formatLatexNumber(timeConstantT, decimals)}\\text{ s}`,
    `t_c = ${formatLatexNumber(numMetrics.tc, decimals)}\\text{ s}, \\quad t_r = \\frac{t_c}{2} = ${formatLatexNumber(numMetrics.tr, decimals)}\\text{ s}, \\quad S_{p\\%} = ${formatLatexNumber(numMetrics.spPercent, decimals)}\\%`,
  ];
  if (numMetrics.ts5 !== undefined) {
    numericLatexBlocks.push(
      `t_{s5\\%} = ${formatLatexNumber(numMetrics.ts5, decimals)}\\text{ s}, \\quad t_{s2\\%} = ${formatLatexNumber(numMetrics.ts2!, decimals)}\\text{ s}, \\quad t_{s1\\%} = ${formatLatexNumber(numMetrics.ts1!, decimals)}\\text{ s}`
    );
  }
  if (numMetrics.tsCustom) {
    numericLatexBlocks.push(
      `t_{s${formatLatexNumber(numMetrics.tsCustom.bandPercent, decimals)}\\%} = ${formatLatexNumber(numMetrics.tsCustom.value, decimals)}\\text{ s}`
    );
  }

  const numericMetricsStep: CalculationStep = {
    id: 'transient-step-metrics',
    index: 1,
    title: `${prefix}Métricas temporales medidas sobre y(t)`,
    summary:
      Math.abs(yFinal) <= TRANSIENT_AXIS_TOL
        ? 'Como y(∞) = P(0) = 0, las métricas relativas a y(∞) no están definidas.'
        : hasFiniteZeros
          ? `Por la presencia de ceros finitos en P(s), las métricas se miden directamente sobre la respuesta exacta y(t) respecto de y(∞) = ${formatNumberPlainEs(yFinal, decimals)} con t_r = t_c/2.`
          : `En régimen ${dampingEvaluation.regime.toLowerCase()} (ζ ≥ 1) la respuesta carece de sobrepico; t_c (10%–90%), t_r = t_c/2 y las bandas de establecimiento se miden directamente sobre y(t) respecto de y(∞) = ${formatNumberPlainEs(yFinal, decimals)}.`,
    latexBlocks: numericLatexBlocks,
    helpTopicId: 'metricas-escalon',
  };

  return {
    isStable: true,
    stabilityKind: 'stable',
    yFinal,
    b,
    c,
    poles,
    systemParams,
    dualMethod,
    dampingEvaluation,
    hasDisplacedPoles,
    alerts,
    metrics: numMetrics,
    samples: measured.samples,
    steps: [paramsStep, numericMetricsStep],
  };
}
