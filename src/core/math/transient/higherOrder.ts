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
import { findPolynomialRoots } from '../polynomial/roots';
import { formatLatexNumber, formatNumericRationalLatex } from '../polynomial/latex';
import { computeResiduesAndTil } from '../residues/til';
import { formatNumberPlainEs } from '../routh/tableBuilder';
import {
  TRANSIENT_AXIS_TOL,
  analyzeSecondOrderSystem,
  measureNumericalStepMetrics,
  sampleStepResponse,
  validateCustomBandPercent,
  validateSampleCount,
  type DampingEvaluation,
  type SecondOrderDualMethod,
  type TransientAlert,
} from './secondOrder';

/** Umbral oficial de dominancia de polos y ceros cercanos (RF-23, SUP-02) */
export const DOMINANCE_RATIO_THRESHOLD = 5;

export interface DominantPolesEvaluation {
  canApproximate: boolean;
  dominanceRatio: number;
  dominantRealAbs: number;
  nearestFarRealAbs: number;
  dominantPoles: Complex[];
  farPoles: Complex[];
  closeZeros: PoleOrZero[];
  reducedSecondOrderP?: NumericRationalFunction;
  reason: string;
}

export interface NonSecondOrderAnalysisOptions {
  openLoopGH?: RationalFunction;
  characteristicPoly?: ParametricPolynomial;
  gainK?: number;
  customBandPercent?: number;
  decimals?: 2 | 3;
  semanticColors?: boolean;
  sampleCount?: number;
}

export interface NonSecondOrderAnalysisOutput {
  order: number;
  isStable: boolean;
  stabilityKind: 'stable' | 'marginally-stable' | 'unstable';
  yFinal: number;
  mode: 'dominant-poles-approx' | 'numerical-higher-order';
  dominanceRatio?: number;
  alerts: TransientAlert[];
  poles: PoleOrZero[];
  zeros: PoleOrZero[];
  systemParams?: NonNullable<TransientAnalysisResult['systemParams']>;
  dualMethod?: SecondOrderDualMethod;
  dampingEvaluation?: DampingEvaluation;
  higherOrderDetail?: DominantPolesEvaluation;
  metrics: TransientAnalysisResult['metrics'];
  samples: Array<{ t: number; y: number }>;
  steps: CalculationStep[];
}

function expandAndSortPolesByDominance(poles: readonly PoleOrZero[]): Complex[] {
  const expanded: Complex[] = [];
  for (const pole of poles) {
    for (let i = 0; i < pole.multiplicity; i += 1) {
      expanded.push({ re: pole.value.re, im: pole.value.im });
    }
  }
  return expanded.sort((a, b) => {
    const absDiff = Math.abs(a.re) - Math.abs(b.re);
    if (Math.abs(absDiff) > 1e-6) {
      return absDiff;
    }
    return b.im - a.im;
  });
}

function formsRealQuadraticPair(p1: Complex, p2: Complex): boolean {
  const p1Real = Math.abs(p1.im) <= TRANSIENT_AXIS_TOL;
  const p2Real = Math.abs(p2.im) <= TRANSIENT_AXIS_TOL;
  if (p1Real && p2Real) {
    return true;
  }
  return (
    Math.abs(p1.re - p2.re) <= 1e-5 &&
    Math.abs(p1.im + p2.im) <= 1e-5 &&
    Math.abs(p1.im) > TRANSIENT_AXIS_TOL
  );
}

/**
 * Evalúa la política oficial de polos dominantes (RF-23) y ausencia de cero cercano (SUP-02)
 * para sistemas estables de orden n > 2:
 * - |Re(p_lejano)| / |Re(p_dominante)| >= 5
 * - Sin ceros con |Re(z)| < 5 · |Re(p_dominante)|
 * Si se cumplen ambas condiciones, construye el sistema equivalente de 2.º orden P_eq(s)
 * conservando exactamente y(∞) = P(0).
 */
export function evaluateDominantPolesPolicy(
  poles: readonly PoleOrZero[],
  zeros: readonly PoleOrZero[],
  yFinal: number
): DominantPolesEvaluation {
  const sorted = expandAndSortPolesByDominance(poles);
  const p1 = sorted[0]!;
  const p2 = sorted[1]!;

  if (!formsRealQuadraticPair(p1, p2)) {
    const dominantRealAbs = Math.abs(p1.re);
    const nearestFarRealAbs = Math.abs(p2.re);
    const ratio = nearestFarRealAbs / dominantRealAbs;
    return {
      canApproximate: false,
      dominanceRatio: ratio,
      dominantRealAbs,
      nearestFarRealAbs,
      dominantPoles: [p1],
      farPoles: sorted.slice(1),
      closeZeros: zeros.filter((z) => Math.abs(z.value.re) < DOMINANCE_RATIO_THRESHOLD * dominantRealAbs - 1e-9),
      reason:
        'El polo más cercano al eje imaginario es real simple y los siguientes forman un par complejo conjugado; no existe un par dominante de 2.º orden equivalente.',
    };
  }

  const dominantPoles = [p1, p2];
  const farPoles = sorted.slice(2);
  const dominantRealAbs = Math.max(Math.abs(p1.re), Math.abs(p2.re));
  const nearestFarRealAbs = farPoles.reduce(
    (min, p) => Math.min(min, Math.abs(p.re)),
    Number.POSITIVE_INFINITY
  );
  const dominanceRatio = nearestFarRealAbs / dominantRealAbs;
  const closeZeros = zeros.filter(
    (z) => Math.abs(z.value.re) < DOMINANCE_RATIO_THRESHOLD * dominantRealAbs - 1e-9
  );

  if (dominanceRatio < DOMINANCE_RATIO_THRESHOLD - 1e-9) {
    return {
      canApproximate: false,
      dominanceRatio,
      dominantRealAbs,
      nearestFarRealAbs,
      dominantPoles,
      farPoles,
      closeZeros,
      reason: `No se cumple el Criterio de Polos Dominantes (cociente ${formatNumberPlainEs(dominanceRatio, 3)} < 5): se bloquean las fórmulas cerradas de 2.º orden y se miden métricas numéricamente sobre y(t).`,
    };
  }

  if (closeZeros.length > 0) {
    return {
      canApproximate: false,
      dominanceRatio,
      dominantRealAbs,
      nearestFarRealAbs,
      dominantPoles,
      farPoles,
      closeZeros,
      reason: `Aunque el cociente de polos es ${formatNumberPlainEs(dominanceRatio, 3)} ≥ 5, existe al menos un cero cercano (|Re(z)| < 5·|Re(p_dom)|, SUP-02): se bloquea la aproximación de 2.º orden y se aplica medición numérica sobre y(t).`,
    };
  }

  // Reducción a 2.º orden equivalente conservando exactamente y(∞) = P(0)
  const bDom = cleanFloat(-(p1.re + p2.re));
  const cDom = cleanFloat(p1.re * p2.re - p1.im * p2.im);
  const reducedSecondOrderP: NumericRationalFunction = {
    num: [cleanFloat(yFinal * cDom)],
    den: [1, bDom, cDom],
  };

  return {
    canApproximate: true,
    dominanceRatio,
    dominantRealAbs,
    nearestFarRealAbs,
    dominantPoles,
    farPoles,
    closeZeros: [],
    reducedSecondOrderP,
    reason: `Se cumple el Criterio de Polos Dominantes (cociente ${formatNumberPlainEs(dominanceRatio, 3)} ≥ 5 sin ceros cercanos): se habilita la Aproximación por Polos Dominantes conservando y(∞) = P(0).`,
  };
}

/**
 * Analiza sistemas de orden n = 1 o n > 2 aplicando la política completa de RF-23,
 * SUP-01 (t_r = t_c / 2) y SUP-02 (cero cercano |Re(z)| < 5·|Re(p_dom)|).
 */
export function analyzeNonSecondOrderSystem(
  P: NumericRationalFunction,
  options: NonSecondOrderAnalysisOptions = {}
): NonSecondOrderAnalysisOutput {
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;
  const validatedBand = validateCustomBandPercent(options.customBandPercent);
  const sampleCount = validateSampleCount(options.sampleCount);

  const normNum = normalizePolynomial(P.num);
  const normDen = normalizePolynomial(P.den);
  const order = normDen.length - 1;
  const poles = findPolynomialRoots(normDen, { kind: 'pole' });
  const zeros = findPolynomialRoots(normNum, { allowConstant: true, kind: 'zero' });

  const hasRhpPole = poles.some((p) => p.value.re > TRANSIENT_AXIS_TOL);
  const hasImagAxisPole = poles.some((p) => Math.abs(p.value.re) <= TRANSIENT_AXIS_TOL);
  const isStable = !hasRhpPole && !hasImagAxisPole;
  const stabilityKind: 'stable' | 'marginally-stable' | 'unstable' = hasRhpPole
    ? 'unstable'
    : hasImagAxisPole
      ? 'marginally-stable'
      : 'stable';

  const til = computeResiduesAndTil(P, 'step', { decimals, semanticColors });
  const pLatex = formatNumericRationalLatex(P, { decimals, semanticColors });

  // Sistemas inestables o marginalmente estables (n = 1 o n > 2)
  if (!isStable) {
    const denAtZero = evaluatePolynomial(normDen, 0);
    const yFinal = Math.abs(denAtZero) > TRANSIENT_AXIS_TOL
      ? cleanFloat(evaluatePolynomial(normNum, 0) / denAtZero)
      : 0;
    const maxAbsRe = poles.reduce((max, p) => Math.max(max, Math.abs(p.value.re)), 0);
    const safeHorizon = hasRhpPole ? Math.min(3 / Math.max(maxAbsRe, 0.5), 4) : 10;
    const samples = sampleStepResponse(til.evaluateY, safeHorizon, sampleCount);

    const summary = hasRhpPole
      ? `El sistema de orden ${order} posee polos en el semiplano derecho (inestable): el Teorema del Valor Final y las métricas transitorias no aplican.`
      : `El sistema de orden ${order} posee polos sobre el eje imaginario (marginalmente estable): la salida no converge a un valor final y(∞) finito.`;

    return {
      order,
      isStable: false,
      stabilityKind,
      yFinal,
      mode: 'numerical-higher-order',
      alerts: order > 2 ? ['non-dominant'] : [],
      poles,
      zeros,
      metrics: { tr: 0, tc: 0, spPercent: 0 },
      samples,
      steps: [
        {
          id: 'transient-step-non2-unstable',
          index: 0,
          title: `Diagnóstico de estabilidad (orden ${order})`,
          summary,
          latexBlocks: [`P(s) = ${pLatex}`],
          helpTopicId: 'respuesta-transitoria-estacionaria',
          ...(order > 2 ? { alertIds: ['non-dominant'] } : {}),
        },
      ],
    };
  }

  const yFinal = cleanFloat(evaluatePolynomial(normNum, 0) / evaluatePolynomial(normDen, 0));

  // Caso orden 1 estable: medición exacta sobre y(t) sin política de dominancia de orden > 2
  if (order === 1) {
    const timeConstantT = 1 / Math.abs(poles[0]!.value.re);
    const measured = measureNumericalStepMetrics(til.evaluateY, yFinal, poles, {
      customBandPercent: validatedBand,
      sampleCount,
      timeConstantT,
    });
    const m = measured.metrics;
    const blocks: string[] = [
      `P(s) = ${pLatex}, \\qquad y(\\infty) = P(0) = ${formatLatexNumber(yFinal, decimals)}`,
      `T = \\frac{1}{|p_1|} = ${formatLatexNumber(timeConstantT, decimals)}\\text{ s}, \\quad t_c = ${formatLatexNumber(m.tc, decimals)}\\text{ s}, \\quad t_r = \\frac{t_c}{2} = ${formatLatexNumber(m.tr, decimals)}\\text{ s}`,
    ];
    if (m.ts5 !== undefined) {
      blocks.push(
        `t_{s5\\%} = ${formatLatexNumber(m.ts5, decimals)}\\text{ s}, \\quad t_{s2\\%} = ${formatLatexNumber(m.ts2!, decimals)}\\text{ s}, \\quad t_{s1\\%} = ${formatLatexNumber(m.ts1!, decimals)}\\text{ s}`
      );
    }

    return {
      order: 1,
      isStable: true,
      stabilityKind: 'stable',
      yFinal,
      mode: 'numerical-higher-order',
      alerts: [],
      poles,
      zeros,
      metrics: m,
      samples: measured.samples,
      steps: [
        {
          id: 'transient-step-first-order',
          index: 0,
          title: 'Respuesta transitoria de 1.er orden medida sobre y(t)',
          summary: `Sistema estable de 1.er orden con constante de tiempo T = ${formatNumberPlainEs(timeConstantT, decimals)} s y valor final y(∞) = ${formatNumberPlainEs(yFinal, decimals)}. No aplican ω_n ni ζ de 2.º orden; las métricas se obtienen directamente sobre y(t) con t_r = t_c/2.`,
          latexBlocks: blocks,
          helpTopicId: 'metricas-escalon',
        },
      ],
    };
  }

  // Caso orden n > 2 estable: política RF-23 + SUP-02
  const policy = evaluateDominantPolesPolicy(poles, zeros, yFinal);
  const ratioLatex = `\\frac{|\\operatorname{Re}(p_{\\text{lejano}})|}{|\\operatorname{Re}(p_{\\text{dominante}})|} = \\frac{${formatLatexNumber(policy.nearestFarRealAbs, decimals)}}{${formatLatexNumber(policy.dominantRealAbs, decimals)}} = ${formatLatexNumber(policy.dominanceRatio, decimals)}`;

  if (policy.canApproximate) {
    const reducedP = policy.reducedSecondOrderP!;
    const secondOrder = analyzeSecondOrderSystem(reducedP, {
      openLoopGH: options.openLoopGH,
      characteristicPoly: options.characteristicPoly,
      gainK: options.gainK,
      customBandPercent: validatedBand,
      decimals,
      semanticColors,
      sampleCount,
      approximationLabel: 'Aproximación por Polos Dominantes',
      externalEvaluateY: til.evaluateY,
    });

    const reducedLatex = formatNumericRationalLatex(reducedP, { decimals, semanticColors });
    const policyStep: CalculationStep = {
      id: 'transient-step-dominance',
      index: 0,
      title: 'Aproximación por Polos Dominantes (RF-23)',
      summary: policy.reason,
      latexBlocks: [
        `P(s) = ${pLatex}`,
        `${ratioLatex} \\ge 5`,
        `P_{\\text{eq}}(s) = ${reducedLatex}, \\qquad P_{\\text{eq}}(0) = y(\\infty) = ${formatLatexNumber(yFinal, decimals)}`,
      ],
      helpTopicId: 'polos-dominantes',
    };

    const reindexedSteps: CalculationStep[] = [
      policyStep,
      ...secondOrder.steps.map((step, idx) => ({
        ...step,
        index: idx + 1,
      })),
    ];

    return {
      order,
      isStable: true,
      stabilityKind: 'stable',
      yFinal,
      mode: 'dominant-poles-approx',
      dominanceRatio: policy.dominanceRatio,
      alerts: secondOrder.alerts,
      poles,
      zeros,
      systemParams: secondOrder.systemParams,
      dualMethod: secondOrder.dualMethod,
      dampingEvaluation: secondOrder.dampingEvaluation,
      higherOrderDetail: policy,
      metrics: secondOrder.metrics,
      samples: secondOrder.samples,
      steps: reindexedSteps,
    };
  }

  // Sin dominancia o con cero cercano (SUP-02): bloquear fórmulas de 2.º orden y medir sobre y(t)
  const measured = measureNumericalStepMetrics(til.evaluateY, yFinal, poles, {
    customBandPercent: validatedBand,
    sampleCount,
  });
  const m = measured.metrics;

  const policyLatexBlocks: string[] = [`P(s) = ${pLatex}`, ratioLatex];
  if (policy.closeZeros.length > 0) {
    const thresholdStr = formatLatexNumber(DOMINANCE_RATIO_THRESHOLD * policy.dominantRealAbs, decimals);
    policyLatexBlocks.push(
      `\\exists z:\\; |\\operatorname{Re}(z)| < 5\\,|\\operatorname{Re}(p_{\\text{dominante}})| = ${thresholdStr}`
    );
  }

  const numericLatexBlocks: string[] = [
    `y(\\infty) = P(0) = ${formatLatexNumber(yFinal, decimals)}`,
    `t_c = ${formatLatexNumber(m.tc, decimals)}\\text{ s}, \\quad t_r = \\frac{t_c}{2} = ${formatLatexNumber(m.tr, decimals)}\\text{ s}, \\quad S_{p\\%} = ${formatLatexNumber(m.spPercent, decimals)}\\%`,
  ];
  if (m.tp !== undefined) {
    numericLatexBlocks.push(`t_p = ${formatLatexNumber(m.tp, decimals)}\\text{ s}`);
  }
  if (m.ts5 !== undefined) {
    numericLatexBlocks.push(
      `t_{s5\\%} = ${formatLatexNumber(m.ts5, decimals)}\\text{ s}, \\quad t_{s2\\%} = ${formatLatexNumber(m.ts2!, decimals)}\\text{ s}, \\quad t_{s1\\%} = ${formatLatexNumber(m.ts1!, decimals)}\\text{ s}`
    );
  }
  if (m.tsCustom) {
    numericLatexBlocks.push(
      `t_{s${formatLatexNumber(m.tsCustom.bandPercent, decimals)}\\%} = ${formatLatexNumber(m.tsCustom.value, decimals)}\\text{ s}`
    );
  }

  const steps: CalculationStep[] = [
    {
      id: 'transient-step-dominance',
      index: 0,
      title: `Política de orden superior (orden ${order} — fórmulas de 2.º orden bloqueadas)`,
      summary: policy.reason,
      latexBlocks: policyLatexBlocks,
      helpTopicId: 'polos-dominantes',
      alertIds: ['non-dominant'],
    },
    {
      id: 'transient-step-numerical-metrics',
      index: 1,
      title: 'Medición numérica sobre y(t) respecto de y(∞)',
      summary: `Las métricas se miden directamente sobre la curva temporal exacta y(t) referida a y(∞) = ${formatNumberPlainEs(yFinal, decimals)} aplicando t_r = t_c/2 (SUP-01).`,
      latexBlocks: numericLatexBlocks,
      helpTopicId: 'metricas-escalon',
    },
  ];

  return {
    order,
    isStable: true,
    stabilityKind: 'stable',
    yFinal,
    mode: 'numerical-higher-order',
    dominanceRatio: policy.dominanceRatio,
    alerts: ['non-dominant'],
    poles,
    zeros,
    higherOrderDetail: policy,
    metrics: m,
    samples: measured.samples,
    steps,
  };
}
