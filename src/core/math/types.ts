/**
 * Tipos matemáticos fundamentales y contratos del motor puro (src/core/math/).
 * Alineado con docs/diseno/modelo-de-datos-y-contratos-internos.md (v1.0.0),
 * ADR-001, docs/SRS.md (v1.0.0) y docs/diseno/seguridad-y-amenazas.md (SEC-01, SEC-04).
 */

/** Límites duros de seguridad (SEC-04 y docs/SRS.md Sección 1.4) */
export const MAX_EXPRESSION_LENGTH = 256;
export const MAX_PAREN_DEPTH = 16;
export const MAX_POLYNOMIAL_DEGREE = 8;
export const MAX_BLOCK_NODES = 50;
export const MAX_BLOCK_EDGES = 100;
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
  | 'NON_FINITE_NUMBER'
  | 'IMPROPER_RATIONAL'
  | 'INVALID_PARAMETER';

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

/* ==========================================================================
 * Contratos de Factorización, Geometría y Servicios de modo-academico
 * (docs/diseno/modelo-de-datos-y-contratos-internos.md v1.0.0 Sec. 4.1–4.5)
 * ========================================================================== */

export interface VectorGeometry {
  from: Complex;
  to: Complex;
  dx: number;
  dy: number;
  length: number;
  /** Ángulo antihorario desde el semieje real positivo en [0, 360) grados (RF-10, RF-18) */
  angleDeg: number;
}

export interface RealLinearFactor {
  root: number;
  multiplicity: number;
  latex: string;
}

export interface CompletedSquareFactor {
  /** Parte real con signo invertido en (s + sigma)^2 + omega^2 (raíz en -sigma +- j*omega) */
  sigma: number;
  /** Frecuencia imaginaria positiva omega > 0 */
  omega: number;
  multiplicity: number;
  /** Forma canónica de cátedra: [(s + sigma)^2 + omega^2] (RF-09, SRS Sec. 2.1) */
  completedSquareLatex: string;
  /** Pares ordenados de cátedra: (-sigma; +- j*omega) */
  pairLatex: string;
}

export interface PolynomialFactorization {
  leadingCoeff: number;
  roots: PoleOrZero[];
  realFactors: RealLinearFactor[];
  complexFactors: CompletedSquareFactor[];
  factoredLatex: string;
}

export type BlockNodeKind =
  | 'input-r'
  | 'output-y'
  | 'disturbance-n'
  | 'gain-k'
  | 'transfer-block'
  | 'sum-point'
  | 'branch-point';

export interface BlockNodeData {
  kind: BlockNodeKind;
  label: string;
  expression?: string;
  portSigns?: Record<string, '+' | '-'>;
}

export interface BlockDiagramNode {
  id: string;
  type: BlockNodeKind;
  position: { x: number; y: number };
  data: BlockNodeData;
}

export interface BlockDiagramEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  sign?: '+' | '-';
}

export interface BlockDiagramState {
  nodes: BlockDiagramNode[];
  edges: BlockDiagramEdge[];
  hasDisturbanceN: boolean;
}

export interface TopologyValidationIssue {
  code:
    | 'disconnected-node'
    | 'open-loop-unclosed'
    | 'zero-denominator'
    | 'missing-input-or-output'
    | 'degree-exceeded'
    | 'invalid-expression';
  nodeIds: string[];
  message: string;
}

export interface BlockReductionStepData<TBlockDiagram = BlockDiagramState> {
  ruleApplied: 'series' | 'parallel' | 'feedback-canonical' | 'sum-transpose' | 'superposition-n';
  snapshot: TBlockDiagram;
  reducedExprLatex: string;
}

export interface BlockReductionResult<TBlockDiagram = BlockDiagramState> {
  valid: boolean;
  issues: TopologyValidationIssue[];
  equivalentG?: RationalFunction;
  equivalentH?: RationalFunction;
  openLoopGH?: RationalFunction;
  pr?: ParametricRationalFunction;
  pn?: ParametricRationalFunction;
  totalOutputLatex?: string;
  steps: CalculationStep<BlockReductionStepData<TBlockDiagram>>[];
}

export interface EdoTransformResult {
  originalEdoLatex: string;
  laplaceTermsLatex: string;
  factoredLatex: string;
  transferFunction: NumericRationalFunction;
  steps: CalculationStep[];
}

export interface ResidueTerm {
  kind: 'constant' | 'real-simple' | 'real-multiple' | 'complex-conjugate';
  pole?: Complex;
  multiplicity?: number;
  magnitude: number;
  phaseDeg?: number;
  vectors?: Array<{ from: Complex; to: Complex; length: number; angleDeg: number; isZero: boolean }>;
  timeDomainLatex: string;
}

export interface ResiduesResult {
  Y: NumericRationalFunction;
  completedSquaresLatex: string[];
  poles: PoleOrZero[];
  zeros: PoleOrZero[];
  terms: ResidueTerm[];
  finalValueTheorem: { applicable: boolean; value?: number; warning?: string };
  yOfTLatex: string;
  evaluateY: (t: number) => number;
  steps: CalculationStep[];
}

export interface RouthCell {
  latex: string;
  numericValue?: number;
  formulaLatex?: string;
  crossRefs?: {
    topLeft: string;
    bottomLeft: string;
    topRight: string;
    bottomRight: string;
  };
}

export interface RouthRow {
  power: number;
  cells: RouthCell[];
  numericFirstCol?: number;
  /** Signo exacto de la 1.ª columna en el límite ε → 0⁺ para tablas numéricas (RF-14, CT-07 8a) */
  firstColLimitSign?: -1 | 0 | 1;
  replacedWithEpsilon?: boolean;
  replacedWithAuxDerivative?: boolean;
}

export interface RouthSpecialCaseBanner {
  type: 'first-col-zero' | 'all-zero-row';
  rowPower: number;
  auxiliaryPolyLatex?: string;
  auxiliaryDerivLatex?: string;
  auxiliaryRoots?: PoleOrZero[];
  conclusion: string;
}

export interface HalfLineInterval {
  conditionLatex: string;
  from: number | '-inf';
  to: number | '+inf';
  inclusiveFrom: boolean;
  inclusiveTo: boolean;
  signChangesInRegion?: number;
}

export interface AxisShiftResult {
  sigma: number;
  shiftedPoly: RealPolynomial;
  shiftedPolyLatex: string;
  shiftedTable: RouthResult;
  polesBetweenMinusSigmaAndZero: number;
  polesLeftOfMinusSigma: number;
}

export interface RouthResult {
  necessaryConditions: { allReal: boolean; sameSign: boolean; complete: boolean; summary: string };
  rows: RouthRow[];
  specialCaseBanners: RouthSpecialCaseBanner[];
  signChanges?: number;
  stabilityVerdict: 'stable' | 'marginally-stable' | 'unstable' | 'parametric';
  kStabilityRange?: { analytical: string; physicalPositiveK: string; kCritical?: number };
  /** Semirrectas de K ordenadas por regiones para evitar recomputar la tabla paramétrica en UI (RF-13, RNF-01) */
  regionHalfLines?: HalfLineInterval[];
  minInstabilityRange?: {
    analytical: string;
    physicalMinRhpPoles: number;
    halfLines: HalfLineInterval[];
  };
  axisShift?: AxisShiftResult;
  steps: CalculationStep[];
}

export interface RootLocusLayerState {
  visibleRules: Array<1 | 2 | 3 | 4 | 5 | 6 | 7>;
  highlightTestPoint?: Complex;
}

export interface TestPointEvaluation {
  s1: Complex;
  mode: 'free-test' | 'suggested';
  angleSumDeg: number;
  belongsToLocus: boolean;
  kByMagnitude?: number;
  kByDistances?: number;
  /** Factor de ganancia mónica k_mónico = kMultiplier * n_m / d_n (RF-19) */
  monicGainFactor?: number;
  vectors: Array<{
    from: Complex;
    to: Complex;
    length: number;
    angleDeg: number;
    isZero: boolean;
    multiplicity?: number;
  }>;
}

export interface RootLocusResult {
  openLoopPoles: PoleOrZero[];
  openLoopZeros: PoleOrZero[];
  branchCount: number;
  realAxisSegments: Array<{ from: number; to: number; belongs: boolean }>;
  asymptotes: { count: number; centroid: number; anglesDeg: number[] };
  breakawayPoints: Array<{ s: number; k: number; valid: boolean }>;
  jwCrossings: { applicable: boolean; reason?: string; points: Array<{ omega: number; kCrit: number }> };
  testPointEvaluation?: TestPointEvaluation;
  branches: Array<Array<{ k: number; s: Complex }>>;
  kIntervalsTable: Array<{ rangeLabel: string; polesType: string; zetaRange: string; regime: string }>;
  steps: CalculationStep<RootLocusLayerState>[];
}

export interface TransientAnalysisResult {
  order: number;
  yFinal: number;
  mode: 'exact-2nd-order' | 'dominant-poles-approx' | 'numerical-higher-order';
  dominanceRatio?: number;
  alerts: Array<'displaced-poles' | 'ts5-not-viable' | 'ts2-not-viable' | 'ts1-not-viable' | 'non-dominant'>;
  systemParams?: { wn: number; zeta: number; phiRad: number; phiDeg: number; wd: number; regime: string };
  metrics: {
    tr: number;
    tc: number;
    tp?: number;
    spPercent: number;
    T?: number;
    ts5?: number;
    ts2?: number;
    ts1?: number;
    tsCustom?: { bandPercent: number; value: number };
  };
  samples: Array<{ t: number; y: number }>;
  steps: CalculationStep[];
}

export type InverseDesignRequest =
  | {
      kind: 'by-overshoot-range';
      minSpPercent: number;
      maxSpPercent: number;
      characteristicPoly: ParametricPolynomial;
    }
  | {
      kind: 'by-gain-range';
      kMin: number;
      kMax: number;
      characteristicPoly: ParametricPolynomial;
    }
  | {
      kind: 'by-target-zeta-wn';
      targetZeta: number;
      targetWn: number;
      unknowns: Array<'K' | 'K1' | 'K2' | 'a'>;
      baseCoeffs: Record<string, number>;
    }
  | {
      kind: 'by-zero-steady-error';
      solveFor: 'K' | 'H';
      G?: RationalFunction;
      H?: RationalFunction;
      P?: ParametricRationalFunction;
    };

export interface InverseDesignResult {
  kind: InverseDesignRequest['kind'];
  isStable: boolean;
  zetaRange?: { min: number; max: number };
  kRange?: { min: number; max: number };
  poleSegment?: Array<{ k: number; poles: Complex[] }>;
  solvedParams?: Record<string, number>;
  warnings: string[];
  steps: CalculationStep[];
}
