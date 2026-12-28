# Modelo de Datos y Contratos Internos

**Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)\
**Versión:** 1.0.0\
**Fecha:** 2026-12-27\
**Estado:** Aprobado (`APROBADO: diseño` — Etapa 2 cerrada)\
**Referencias:** `docs/SRS.md` (`v1.0.0`), `docs/casos-de-uso/casos-de-uso-v1.md` (`v1.0.0`), `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` (`Aceptado`), `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md` (`Aceptado`), `docs/diseno/seguridad-y-amenazas.md` (`v1.0.0`)

## Historial de revisiones

| Versión | Fecha | Descripción del cambio |
| :--- | :--- | :--- |
| 0.1.0-draft | 2026-12-27 | Borrador inicial de tipos matemáticos, estado global, `.ctrlproj` y contratos parciales. |
| 0.1.1-draft | 2026-12-27 | Migración a `docs/diseno/` con registro de brechas de auditoría (`AUD-02`..`AUD-04`). |
| 0.2.0-draft | 2026-12-27 | Cierre de `AUD-02` (`ParametricRationalFunction` y `NumericRationalFunction`), `AUD-03` (`CalculationStep` transversal, contratos de `algebra-bloques`/EDO, operaciones cruzadas y semirrectas de Routh, punto de prueba LGR, `diseño inverso` y `estrategias-control`/escenarios físicos) y `AUD-04` (esquema completo `CtrlProjFileV1` con `ui`, `blockDiagram` y `simulation`). |
| 1.0.0 | 2026-12-27 | Aprobación formal de Etapa 2 (`APROBADO: diseño`). |

---

## 1. Tipos Matemáticos Fundamentales (`src/core/math/types.ts`)

Todos los polinomios se representan en orden **descendente de potencias** $[a_n, a_{n-1}, \dots, a_1, a_0]$ con $a_n \neq 0$ (salvo el polinomio nulo $[0]$) y grado $n \le 8$ (`docs/SRS.md` Sección 1.4).

```typescript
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
  helpTopicId?: string;          // Enlaza al ícono '?' y panel lateral (RF-05)
  alertIds?: string[];           // Alertas pedagógicas obligatorias (SRS Sec. 2.3)
  visualLayerState?: TVisualState; // Estado gráfico reversible para ese paso (RF-16)
}
```

---

## 2. Estado Global Compartido (`RF-02`, `RF-04`, `RF-31`)

El store de Zustand (`src/store/useControlStore.ts`) mantiene una única fuente de verdad sincronizada entre `modo-academico` y `modo-simulacion-control`.

```typescript
export type AppMode = 'landing' | 'academic' | 'simulation';

export type AcademicModuleId =
  | 'algebra-bloques'
  | 'residuos-til'
  | 'estabilidad-routh'
  | 'lugar-raices'
  | 'respuesta-transitoria'
  | 'modo-integrador';

export type PhysicalScenarioId =
  | 'ac-inverter'
  | 'robot-arm'
  | 'welding-station'
  | 'rover'
  | 'heat-exchanger'
  | 'conveyor-belt'
  | 'damping-analogies';

export type DirectInputMode = 'G_and_H' | 'GH_open_loop' | 'P_closed_loop' | 'q_characteristic';

export type InputSignalType = 'step' | 'impulse'; // 'ramp' diferido a Fase 2 (SRS Sec. 1.3)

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
  /** Expresión algebraica validada por parser seguro (RF-06, SEC-01) */
  expression?: string;
  /** Signos de puertos entrantes para nodos 'sum-point' */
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

export interface SystemRadiography {
  openLoopGH?: RationalFunction;             // G(s)H(s)
  closedLoopP?: ParametricRationalFunction;  // P(s) = G(s) / (1 + G(s)H(s)) simbólico (AUD-02)
  closedLoopPEvaluated?: NumericRationalFunction; // P(s) evaluado en gainK
  perturbationPN?: ParametricRationalFunction;    // P_N(s) = Y(s)/N(s) cuando existe N(s) (RF-06)
  characteristicPoly?: ParametricPolynomial; // q(s)
  characteristicEqLatex?: string;            // 1 + G(s)H(s) = 0
  availableModules: Record<AcademicModuleId, { enabled: boolean; reason?: string }>;
}

export interface ActiveSystemState {
  projectId: string;
  projectName: string;
  sourcePresetId?: string; // ej. 'TP8-Ej2' (RF-02)
  inputOrigin: 'blocks' | 'edo' | 'direct' | 'preset' | 'simulation';
  directInputMode?: DirectInputMode;
  G?: RationalFunction;
  H?: RationalFunction;
  P?: ParametricRationalFunction;
  q?: ParametricPolynomial;
  /** Parámetros simbólicos adicionales con valor asignado (ej. { a: 5 } en TP6-Ej10) */
  extraParams?: Record<string, number>;
  gainK: number; // Valor numérico actual de K para sliders y evaluación
  inputSignal: InputSignalType;
  blockDiagram?: BlockDiagramState;
  radiography: SystemRadiography;
}

export interface SimulationState {
  activeScenarioId: PhysicalScenarioId;
  strategyConfig: ControlStrategyConfig;
  thermalACConfig: ThermalACConfig;
  disturbanceMagnitude: number;
}

export interface UIState {
  mode: AppMode;
  activeModule: AcademicModuleId;
  showAllSteps: boolean;   // false = paso a paso, true = "Ver todo desarrollado" (RF-03)
  helpDrawerOpen: boolean; // RF-05
  displayDecimals: 2 | 3;  // Redondeo solo en UI (RNF-02)
}
```

---

## 3. Esquema de Exportación / Importación `.ctrlproj` (`RF-02`, `CU-02`, `AUD-04`)

Formato JSON versionado para persistencia en archivo local y `localStorage`. Al importar se restaura íntegramente el modo de interfaz, el sistema matemático (incluyendo el diagrama de bloques si existe) y la configuración de simulación (`CU-02`).

Toda importación se valida contra el esquema estricto `CtrlProjFileV1` antes de hidratar el store (`docs/diseno/seguridad-y-amenazas.md` `SEC-03` y `SEC-04`):
- `schemaVersion === "1.0.0"`.
- Tamaño máximo de archivo $\le 256\text{ KB}$.
- Todos los números verificados con `Number.isFinite`, grado polinómico $\le 8$, `blockDiagram.nodes.length <= 50`, `blockDiagram.edges.length <= 100`.
- Rechazo explícito de claves prohibidas (`__proto__`, `constructor`, `prototype`) y propiedades fuera de lista blanca.

```typescript
export interface CtrlProjFileV1 {
  schemaVersion: '1.0.0';
  exportedAt: string; // ISO-8601
  ui: {
    mode: AppMode;
    activeModule: AcademicModuleId;
    showAllSteps: boolean;
    displayDecimals: 2 | 3;
  };
  project: Omit<ActiveSystemState, 'radiography'>; // radiography se recalcula de forma determinista al hidratar
  simulation?: SimulationState;
}
```

Ejemplo JSON válido (`schemaVersion: "1.0.0"`):

```json
{
  "schemaVersion": "1.0.0",
  "exportedAt": "2026-12-27T20:00:00.000Z",
  "ui": {
    "mode": "academic",
    "activeModule": "modo-integrador",
    "showAllSteps": false,
    "displayDecimals": 3
  },
  "project": {
    "projectId": "00000000-0000-4000-8000-000000000001",
    "projectName": "TP8 - Ejercicio 2",
    "sourcePresetId": "TP8-Ej2",
    "inputOrigin": "direct",
    "directInputMode": "G_and_H",
    "gainK": 20,
    "inputSignal": "step",
    "G": { "num": [1], "den": [1, 8, 2], "hasSymbolicK": true, "kMultiplier": 3 },
    "H": { "num": [1], "den": [3], "hasSymbolicK": false, "kMultiplier": 1 },
    "blockDiagram": {
      "nodes": [],
      "edges": [],
      "hasDisturbanceN": false
    }
  },
  "simulation": {
    "activeScenarioId": "ac-inverter",
    "disturbanceMagnitude": 0,
    "strategyConfig": {
      "strategy": "pid",
      "plantGain": 0.8,
      "plantTau": 20,
      "tAmb": 20,
      "setpoint": 60,
      "inputMode": "step",
      "rangeMin": 20,
      "rangeMax": 100,
      "deadbandPercent": 5,
      "kp": 2,
      "tiValue": 2,
      "tiUnit": "min/rep",
      "tdMinutes": 0.2,
      "useDerivativeFilter": true,
      "u0": 0,
      "dt": 0.1,
      "duration": 200
    },
    "thermalACConfig": {
      "tAmb": 34,
      "tau": 120,
      "kq": 18,
      "setpoint": 24,
      "deadbandHalf": 2,
      "pid": { "kp": 0.25, "ti": 120, "td": 10, "tauFilter": 1 },
      "dt": 0.2,
      "duration": 3600
    }
  }
}
```

---

## 4. Contratos de Servicios del Motor Matemático (`AUD-03`)

Cada módulo consume funciones puras y deterministas en `src/core/math/`, devolviendo valores exactos en `float64` (`RNF-02`) y el arreglo ordenado `steps: CalculationStep[]` (`RF-03`).

### 4.1 Contrato de Álgebra de Bloques, Perturbaciones y EDO (`RF-06`, `RF-07`, `RF-08`)

```typescript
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

export interface BlockReductionStepData {
  ruleApplied: 'series' | 'parallel' | 'feedback-canonical' | 'sum-transpose' | 'superposition-n';
  snapshot: BlockDiagramState;
  reducedExprLatex: string;
}

export interface BlockReductionResult {
  valid: boolean;
  issues: TopologyValidationIssue[];
  openLoopGH?: RationalFunction;
  pr?: ParametricRationalFunction; // P_R(s) = Y(s)/R(s)
  pn?: ParametricRationalFunction; // P_N(s) = Y(s)/N(s) si existe perturbación N(s)
  totalOutputLatex?: string;       // Y(s) = P_R(s)R(s) + P_N(s)N(s)
  steps: CalculationStep<BlockReductionStepData>[];
}

export interface EdoTransformResult {
  originalEdoLatex: string;
  laplaceTermsLatex: string;
  factoredLatex: string;
  transferFunction: NumericRationalFunction;
  steps: CalculationStep[];
}
```

### 4.2 Contrato de Residuos y TIL (`RF-09`, `RF-10`, `RF-11`)

```typescript
export interface ResidueTerm {
  kind: 'constant' | 'real-simple' | 'real-multiple' | 'complex-conjugate';
  pole?: Complex;
  multiplicity?: number;
  magnitude: number; // R_i, A_ir, b o R_PC (> 0)
  phaseDeg?: number; // Solo complex-conjugate (excluyendo s1 y s2)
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
```

### 4.3 Contrato de Estabilidad y Routh (`RF-12`–`RF-15`)

```typescript
export interface RouthCell {
  latex: string;
  numericValue?: number;
  /** Operación cruzada generadora (RF-13), ej. "(6*12 - 1*K)/6" */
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
  replacedWithEpsilon?: boolean;
  replacedWithAuxDerivative?: boolean;
}

export interface RouthSpecialCaseBanner {
  type: 'first-col-zero' | 'all-zero-row';
  rowPower: number;
  auxiliaryPolyLatex?: string;      // A(s)
  auxiliaryDerivLatex?: string;     // dA(s)/ds
  auxiliaryRoots?: PoleOrZero[];    // Raíces con multiplicidad
  conclusion: string;
}

/** Semirrecta para representación gráfica de intervalos de K y mínima inestabilidad (RF-13, CT-06) */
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
  specialCaseBanners: RouthSpecialCaseBanner[]; // Obligatorio para Caso 2 (RF-14)
  signChanges?: number;
  stabilityVerdict: 'stable' | 'marginally-stable' | 'unstable' | 'parametric';
  kStabilityRange?: { analytical: string; physicalPositiveK: string; kCritical?: number };
  minInstabilityRange?: {
    analytical: string;
    physicalMinRhpPoles: number;
    halfLines: HalfLineInterval[];
  };
  axisShift?: AxisShiftResult;
  steps: CalculationStep[];
}
```

### 4.4 Contrato de Lugar de las Raíces (`RF-16`–`RF-20`)

```typescript
export interface RootLocusLayerState {
  visibleRules: Array<1 | 2 | 3 | 4 | 5 | 6 | 7>;
  highlightTestPoint?: Complex;
}

export interface TestPointEvaluation {
  s1: Complex;
  mode: 'free-test' | 'suggested';
  angleSumDeg: number;
  belongsToLocus: boolean;
  kByMagnitude?: number;  // Regla 6 (RF-18)
  kByDistances?: number;  // Regla 7 (RF-19)
  vectors: Array<{ from: Complex; to: Complex; length: number; angleDeg: number; isZero: boolean }>;
}

export interface RootLocusResult {
  openLoopPoles: PoleOrZero[];
  openLoopZeros: PoleOrZero[];
  branchCount: number;                                                     // Regla 1
  realAxisSegments: Array<{ from: number; to: number; belongs: boolean }>; // Regla 2
  asymptotes: { count: number; centroid: number; anglesDeg: number[] };    // Regla 3
  breakawayPoints: Array<{ s: number; k: number; valid: boolean }>;        // Regla 4
  jwCrossings: { applicable: boolean; reason?: string; points: Array<{ omega: number; kCrit: number }> }; // Regla 5
  testPointEvaluation?: TestPointEvaluation;                               // Reglas 6 y 7
  branches: Array<Array<{ k: number; s: Complex }>>;                       // Curvas numéricas
  kIntervalsTable: Array<{ rangeLabel: string; polesType: string; zetaRange: string; regime: string }>;
  steps: CalculationStep<RootLocusLayerState>[];
}
```

### 4.5 Contrato de Respuesta Transitoria y Diseño Inverso (`RF-21`–`RF-24`)

```typescript
export interface TransientAnalysisResult {
  order: number;
  yFinal: number; // y(inf) = P(0)
  mode: 'exact-2nd-order' | 'dominant-poles-approx' | 'numerical-higher-order';
  dominanceRatio?: number;
  alerts: Array<'displaced-poles' | 'ts5-not-viable' | 'ts2-not-viable' | 'ts1-not-viable' | 'non-dominant'>;
  systemParams?: { wn: number; zeta: number; phiRad: number; phiDeg: number; wd: number; regime: string };
  metrics: {
    tr: number; // t_c / 2 (SUP-01)
    tc: number;
    tp?: number;
    spPercent: number;
    T?: number;
    ts5?: number; // 3T
    ts2?: number; // 4T
    ts1?: number; // 4.6T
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
      characteristicPoly: ParametricPolynomial; // s^2 + b*s + (c0 + c1*K)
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
```

### 4.6 Contrato de Estrategias de Control y Simulación Industrial (`RF-26`–`RF-30`)

```typescript
export type ControlStrategyType = 'on-off' | 'p' | 'pi' | 'pd' | 'pid';

export interface ControlStrategyConfig {
  strategy: ControlStrategyType;
  plantGain: number; // default 0.8 C/% (SUP-04)
  plantTau: number;  // default 20 s
  tAmb: number;      // default 20 C
  setpoint: number;  // en C dentro de [20, 100]
  inputMode: 'step' | 'ramp'; // 'ramp' habilita verificación de anticipo Td en PD (RF-26)
  rangeMin: number;  // default 20 C
  rangeMax: number;  // default 100 C
  deadbandPercent: number; // Banda diferencial ON/OFF (+/- %)
  kp: number;
  tiValue: number;
  tiUnit: 'min/rep' | 'rep/min';
  tdMinutes: number;
  useDerivativeFilter: boolean; // false permite verificar anticipo exacto Td ante rampa (RF-26)
  u0: number;        // Sesgo manual para control P (%)
  dt: number;        // Paso RK4 (total pasos <= 50_000, SEC-04)
  duration: number;
}

export interface ControlStrategyResult {
  times: number[];
  pv: number[];
  sp: number[];
  u: number[];       // Saturado en [0, 100] (%)
  uUnsaturated?: number[];
  components?: { p: number[]; i: number[]; d: number[] }; // Suma = u antes de saturación (RF-26)
  proportionalBandPercent?: number; // P% = 100 / Kp
  tiMinutesPerRep?: number;
  tiRepsPerMin?: number;
  rampLeadTime?: number;
  steadyStateOffset?: number;
  isLinear: boolean;
  nonLinearNotice?: string; // Obligatorio para ON/OFF (RF-27, CU-13 FA-01)
  controllerLatex?: string;
  openLoopCGLatex?: string;
  openLoopPoles?: PoleOrZero[];
  openLoopZeros?: PoleOrZero[];
  closedLoopPoles?: Complex[];
  steps: CalculationStep[];
}

export interface ThermalACConfig {
  tAmb: number;         // default 34 C (SUP-05)
  tau: number;          // default 120 s
  kq: number;           // default 18 C
  setpoint: number;     // default 24 C
  deadbandHalf: number; // default 2 C (corta 22, arranca 26)
  pid: { kp: number; ti: number; td: number; tauFilter: number }; // 0.25, 120, 10, 1 (SUP-06)
  dt: number;           // paso RK4 (ej. 0.2 s; pasos totales <= 50_000, SEC-04)
  duration: number;     // ventana de simulación (ej. 3600 s)
}

export interface ThermalACResult {
  times: number[];
  onOff: { temp: number[]; u: number[]; relativeEnergySteady: number };
  inverter: { temp: number[]; u: number[]; relativeEnergySteady: number };
  steadySavingsPercent: number; // Debe ser >= 20% con defaults (RF-28)
  steps: CalculationStep[];
}

export interface PhysicalScenarioDescriptor {
  id: PhysicalScenarioId;
  title: string;
  sourceRef?: string; // ej. 'TP7-Ej4', 'TP6-Ej10', 'TP5-Ej7'
  transferableToAcademic: boolean; // RF-30
  openLoopG?: RationalFunction;
  feedbackH?: RationalFunction;
  defaultK?: number;
  extraParams?: Record<string, number>;
  supportsDisturbanceN: boolean;
}
```
