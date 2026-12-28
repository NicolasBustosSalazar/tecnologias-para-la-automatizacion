/**
 * Tipos matemáticos fundamentales y contratos del motor puro (src/core/math/).
 * Alineado con docs/diseno/modelo-de-datos-y-contratos-internos.md (v1.0.0),
 * ADR-001, docs/SRS.md (v1.0.0) y docs/diseno/seguridad-y-amenazas.md (SEC-01, SEC-04).
 */

/** Límites duros de seguridad (SEC-04 y docs/SRS.md Sección 1.4) */
export const MAX_EXPRESSION_LENGTH = 256;
export const MAX_PAREN_DEPTH = 16;
export const MAX_POLYNOMIAL_DEGREE = 8;
export const DEFAULT_TOLERANCE = 1e-12;

export interface Complex {
  re: number; // float64 (RNF-02)
  im: number;
}

/** Coeficientes reales en orden descendente: [a_n, ..., a_1, a_0] */
export type RealPolynomial = readonly number[];

/** Coeficiente lineal en K: constant + kCoeff * K (para Routh, LGR y lazo cerrado paramétrico) */
export interface LinearInK {
  constant: number;
  kCoeff: number;
}

export type ParametricPolynomial = readonly LinearInK[];

/** Función racional estrictamente numérica (float64) para evaluación con K fijo */
export interface NumericRationalFunction {
  num: RealPolynomial;
  den: RealPolynomial;
}

/**
 * Función racional de lazo abierto G(s), H(s) o G(s)H(s) donde K actúa como factor
 * multiplicativo global en el numerador (requerido por LGR RF-16..RF-20).
 */
export interface RationalFunction {
  num: RealPolynomial;
  den: RealPolynomial;
  /** true si el numerador contiene el factor simbólico K */
  hasSymbolicK: boolean;
  /** Multiplicador numérico de K (ej. 3 en 3K, 1 en K) */
  kMultiplier: number;
}

/**
 * Función racional con coeficientes afines en K en numerador y/o denominador (AUD-02).
 * Necesaria para lazo cerrado simbólico P(s) (ej. CT-01: K / [(1+K)s + 1 + 0.1K],
 * CT-10: 3K / [s^2 + 8s + (2 + K)]), perturbaciones P_N(s) (RF-06) y pasos de RF-07.
 */
export interface ParametricRationalFunction {
  num: ParametricPolynomial;
  den: ParametricPolynomial;
  /** true si algún coeficiente del numerador o denominador tiene kCoeff !== 0 */
  hasSymbolicK: boolean;
}

/** Conversión determinista de función racional paramétrica a numérica para un valor K */
export type EvaluateParametricRational = (
  fn: ParametricRationalFunction,
  gainK: number
) => NumericRationalFunction;

export interface PoleOrZero {
  value: Complex;
  multiplicity: number;
  kind: 'pole' | 'zero' | 'input-pole';
}

/**
 * Paso pedagógico normalizado (AUD-03, RF-03, RF-05, RF-16).
 * Permite renderizar el mismo resultado en modo paso a paso o "Ver todo desarrollado".
 */
export interface CalculationStep<TVisualState = unknown> {
  id: string;
  index: number;
  title: string;
  summary: string;
  latexBlocks: string[];
  helpTopicId?: string;
  alertIds?: string[];
  visualLayerState?: TVisualState;
}

export type AppMode = 'landing' | 'academic' | 'simulation';

export type AcademicModuleId =
  | 'algebra-bloques'
  | 'residuos-til'
  | 'estabilidad-routh'
  | 'lugar-raices'
  | 'respuesta-transitoria'
  | 'modo-integrador';

export type DirectInputMode = 'G_and_H' | 'GH_open_loop' | 'P_closed_loop' | 'q_characteristic';

export type InputSignalType = 'step' | 'impulse';

export interface ModuleAvailability {
  enabled: boolean;
  reason?: string;
}

export interface SystemRadiography {
  openLoopGH?: RationalFunction;
  closedLoopP?: ParametricRationalFunction;
  closedLoopPEvaluated?: NumericRationalFunction;
  perturbationPN?: ParametricRationalFunction;
  characteristicPoly?: ParametricPolynomial;
  characteristicEqLatex?: string;
  availableModules: Record<AcademicModuleId, ModuleAvailability>;
}

/** Parámetros simbólicos adicionales permitidos solo en contexto de bloques o diseño inverso (SEC-01) */
export type ExtraParamName = 'a' | 'K1' | 'K2';

export interface ParserContextOptions {
  /** Permite '=' únicamente en modo ecuación característica q(s) = 0 (SEC-01) */
  allowEquals?: boolean;
  /** Permite a, K1 y K2 únicamente cuando el contexto de bloque o diseño inverso los habilita (SEC-01) */
  allowExtraParams?: boolean;
  /** Valores numéricos para sustituir parámetros adicionales al construir polinomios/racionales */
  extraParams?: Partial<Record<ExtraParamName, number>>;
  /** Orden mínimo requerido del sistema (0 para bloques constantes como H=1/3, 1 para sistemas) */
  minOrder?: number;
  /** Grado polinómico máximo permitido (por defecto 8 según SRS Sec. 1.4 y SEC-04) */
  maxDegree?: number;
}

export type MathErrorCode =
  | 'EMPTY_EXPRESSION'
  | 'MAX_LENGTH_EXCEEDED'
  | 'MAX_DEPTH_EXCEEDED'
  | 'INVALID_CHARACTER'
  | 'INVALID_NUMBER'
  | 'INVALID_IDENTIFIER'
  | 'DISALLOWED_EQUALS'
  | 'DISALLOWED_EXTRA_PARAM'
  | 'UNBOUND_PARAMETER'
  | 'SYNTAX_ERROR'
  | 'UNBALANCED_PARENTHESES'
  | 'INVALID_EXPONENT'
  | 'NONLINEAR_IN_K'
  | 'NON_POLYNOMIAL_EXPRESSION'
  | 'NON_MULTIPLICATIVE_K'
  | 'K_IN_OPEN_LOOP_DENOMINATOR'
  | 'DIVISION_BY_ZERO'
  | 'ZERO_DENOMINATOR'
  | 'DEGREE_EXCEEDED'
  | 'MIN_ORDER_NOT_MET'
  | 'NON_FINITE_NUMBER';

/**
 * Error tipado del motor matemático y parser seguro (RNF-05, SEC-01, SEC-04).
 */
export class MathParserError extends Error {
  readonly code: MathErrorCode;
  readonly position?: number;
  readonly token?: string;

  constructor(
    code: MathErrorCode,
    message: string,
    details?: { position?: number; token?: string }
  ) {
    super(message);
    this.name = 'MathParserError';
    this.code = code;
    this.position = details?.position;
    this.token = details?.token;
  }
}
