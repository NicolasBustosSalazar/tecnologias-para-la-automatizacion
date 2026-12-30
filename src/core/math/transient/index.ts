import { MAX_POLYNOMIAL_DEGREE, MathParserError } from '../types';
import type {
  NumericRationalFunction,
  ParametricPolynomial,
  PoleOrZero,
  RationalFunction,
  TransientAnalysisResult,
} from '../types';
import {
  cleanFloat,
  isZeroPolynomial,
  normalizePolynomial,
  scalePolynomial,
} from '../polynomial/operations';
import { findPolynomialRoots } from '../polynomial/roots';
import {
  analyzeSecondOrderSystem,
  validateCustomBandPercent,
  validateSampleCount,
  type DampingEvaluation,
  type SecondOrderDualMethod,
} from './secondOrder';
import {
  analyzeNonSecondOrderSystem,
  type DominantPolesEvaluation,
} from './higherOrder';

export interface TransientAnalysisInput {
  /** Función de transferencia de lazo cerrado evaluada en K (float64) */
  closedLoopP: NumericRationalFunction;
  /** Función de lazo abierto G(s)H(s) opcional para detectar polos desplazados (RF-21, SRS Sec. 2.3) */
  openLoopGH?: RationalFunction;
  /** Polinomio característico paramétrico q(s; K) opcional (alternativa para detectar polos desplazados) */
  characteristicPoly?: ParametricPolynomial;
  /** Valor numérico de K activo (para contexto pedagógico en pasos y alerta de polos desplazados) */
  gainK?: number;
}

export interface TransientAnalysisOptions {
  /** Banda configurable x% ∈ (0, 100) para t_{sx%} (RF-22, SRS Sec. 2.1) */
  customBandPercent?: number;
  /** Decimales de presentación en fórmulas KaTeX (2 o 3 según RNF-02) */
  decimals?: 2 | 3;
  /** Activa colores semánticos SRS Sec. 2.2 */
  semanticColors?: boolean;
  /** Cantidad de muestras temporales para graficación (10..5000, default 200) */
  sampleCount?: number;
}

/**
 * Resultado completo del análisis de respuesta transitoria, estrictamente compatible con
 * `TransientAnalysisResult` (src/core/math/types.ts) y enriquecido con los metadatos
 * pedagógicos del doble método, tabla de regímenes y detalle de orden superior para UI.
 */
export interface TransientAnalysisOutput extends TransientAnalysisResult {
  isStable: boolean;
  stabilityKind: 'stable' | 'marginally-stable' | 'unstable';
  closedLoopPoles: PoleOrZero[];
  closedLoopZeros: PoleOrZero[];
  dualMethod?: SecondOrderDualMethod;
  dampingEvaluation?: DampingEvaluation;
  higherOrderDetail?: DominantPolesEvaluation;
}

function validateClosedLoopForTransient(P: NumericRationalFunction): NumericRationalFunction {
  const rawNum = normalizePolynomial(P.num);
  const rawDen = normalizePolynomial(P.den);

  if (isZeroPolynomial(rawDen)) {
    throw new MathParserError(
      'ZERO_DENOMINATOR',
      'El denominador de P(s) no puede ser nulo en el análisis de respuesta transitoria.'
    );
  }

  const num = rawDen[0]! < 0 ? scalePolynomial(rawNum, -1) : rawNum;
  const den = rawDen[0]! < 0 ? scalePolynomial(rawDen, -1) : rawDen;

  const degNum = num.length - 1;
  const degDen = den.length - 1;

  if (degDen < 1) {
    throw new MathParserError(
      'MIN_ORDER_NOT_MET',
      'El análisis de respuesta transitoria requiere un sistema dinámico de orden al menos 1.'
    );
  }
  if (degDen > MAX_POLYNOMIAL_DEGREE) {
    throw new MathParserError(
      'DEGREE_EXCEEDED',
      `El denominador de P(s) excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
    );
  }
  if (!isZeroPolynomial(num) && degNum > degDen) {
    throw new MathParserError(
      'IMPROPER_RATIONAL',
      'La función de transferencia P(s) es impropia: el grado del numerador supera al del denominador.'
    );
  }

  return { num, den };
}

/**
 * Orquestador principal del motor puro de Respuesta Transitoria (RF-21, RF-22, RF-23,
 * SUP-01, SUP-02, SRS Sec. 2.1/2.3, CT-09, CT-10, RNF-02, SEC-04):
 * - Orden 2: doble método paralelo (Pitágoras + igualación), alerta de polos desplazados,
 *   tabla verificada de regímenes de ζ, métricas referidas a y(∞) = P(0), t_{sx%} y viabilidad de bandas.
 * - Orden > 2: política de polos dominantes (cociente >= 5) y ausencia de cero cercano (SUP-02),
 *   reduciendo a 2.º orden equivalente o midiendo numéricamente sobre y(t) con t_r = t_c/2.
 * - Orden 1: medición exacta sobre y(t) respecto de y(∞) = P(0).
 */
export function analyzeTransientResponse(
  input: TransientAnalysisInput,
  options: TransientAnalysisOptions = {}
): TransientAnalysisOutput {
  const validatedP = validateClosedLoopForTransient(input.closedLoopP);
  const customBandPercent = validateCustomBandPercent(options.customBandPercent);
  const sampleCount = validateSampleCount(options.sampleCount);
  const gainK = input.gainK !== undefined ? cleanFloat(input.gainK, 0) : undefined;
  const decimals = options.decimals ?? 3;
  const semanticColors = options.semanticColors ?? false;

  const order = validatedP.den.length - 1;

  if (order === 2) {
    const res2 = analyzeSecondOrderSystem(validatedP, {
      openLoopGH: input.openLoopGH,
      characteristicPoly: input.characteristicPoly,
      gainK,
      customBandPercent,
      decimals,
      semanticColors,
      sampleCount,
    });
    const closedLoopZeros = findPolynomialRoots(validatedP.num, {
      allowConstant: true,
      kind: 'zero',
    });

    return {
      order: 2,
      yFinal: res2.yFinal,
      mode: 'exact-2nd-order',
      alerts: res2.alerts,
      ...(res2.systemParams ? { systemParams: res2.systemParams } : {}),
      metrics: res2.metrics,
      samples: res2.samples,
      steps: res2.steps,
      isStable: res2.isStable,
      stabilityKind: res2.stabilityKind,
      closedLoopPoles: res2.poles,
      closedLoopZeros,
      ...(res2.dualMethod ? { dualMethod: res2.dualMethod } : {}),
      dampingEvaluation: res2.dampingEvaluation,
    };
  }

  const resHigher = analyzeNonSecondOrderSystem(validatedP, {
    openLoopGH: input.openLoopGH,
    characteristicPoly: input.characteristicPoly,
    gainK,
    customBandPercent,
    decimals,
    semanticColors,
    sampleCount,
  });

  return {
    order: resHigher.order,
    yFinal: resHigher.yFinal,
    mode: resHigher.mode,
    ...(resHigher.dominanceRatio !== undefined ? { dominanceRatio: resHigher.dominanceRatio } : {}),
    alerts: resHigher.alerts,
    ...(resHigher.systemParams ? { systemParams: resHigher.systemParams } : {}),
    metrics: resHigher.metrics,
    samples: resHigher.samples,
    steps: resHigher.steps,
    isStable: resHigher.isStable,
    stabilityKind: resHigher.stabilityKind,
    closedLoopPoles: resHigher.poles,
    closedLoopZeros: resHigher.zeros,
    ...(resHigher.dualMethod ? { dualMethod: resHigher.dualMethod } : {}),
    ...(resHigher.dampingEvaluation ? { dampingEvaluation: resHigher.dampingEvaluation } : {}),
    ...(resHigher.higherOrderDetail ? { higherOrderDetail: resHigher.higherOrderDetail } : {}),
  };
}

export * from './secondOrder';
export * from './higherOrder';
export * from './inverseDesign';
