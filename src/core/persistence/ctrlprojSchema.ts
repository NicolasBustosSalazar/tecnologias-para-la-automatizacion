import {
  MAX_POLYNOMIAL_DEGREE,
  type AcademicModuleId,
  type AppMode,
  type DirectInputMode,
  type ExtraParamName,
  type InputSignalType,
  type LinearInK,
  type ParametricPolynomial,
  type ParametricRationalFunction,
  type RationalFunction,
  type RealPolynomial,
  type SystemRadiography,
} from '../math/types';
import { parseOpenLoopRational } from '../math/parser/toRational';
import { computeSystemRadiography } from '../math/radiography';

export const CTRLPROJ_SCHEMA_VERSION = '1.0.0' as const;
export const MAX_CTRLPROJ_BYTES = 256 * 1024; // 256 KB (SEC-03, SEC-04)
export const MAX_BLOCK_NODES = 50; // SEC-04
export const MAX_BLOCK_EDGES = 100; // SEC-04
export const MAX_RK4_STEPS = 50_000; // SEC-04

export type PhysicalScenarioId =
  | 'ac-inverter'
  | 'robot-arm'
  | 'welding-station'
  | 'rover'
  | 'heat-exchanger'
  | 'conveyor-belt'
  | 'damping-analogies';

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

export type ControlStrategyType = 'on-off' | 'p' | 'pi' | 'pd' | 'pid';

export interface ControlStrategyConfig {
  strategy: ControlStrategyType;
  plantGain: number;
  plantTau: number;
  tAmb: number;
  setpoint: number;
  inputMode: 'step' | 'ramp';
  rangeMin: number;
  rangeMax: number;
  deadbandPercent: number;
  kp: number;
  tiValue: number;
  tiUnit: 'min/rep' | 'rep/min';
  tdMinutes: number;
  useDerivativeFilter: boolean;
  u0: number;
  dt: number;
  duration: number;
}

export interface ThermalACConfig {
  tAmb: number;
  tau: number;
  kq: number;
  setpoint: number;
  deadbandHalf: number;
  pid: { kp: number; ti: number; td: number; tauFilter: number };
  dt: number;
  duration: number;
}

export interface SimulationState {
  activeScenarioId: PhysicalScenarioId;
  strategyConfig: ControlStrategyConfig;
  thermalACConfig: ThermalACConfig;
  disturbanceMagnitude: number;
}

export type SystemInputOrigin = 'blocks' | 'edo' | 'direct' | 'preset' | 'simulation';

export interface ActiveSystemState {
  projectId: string;
  projectName: string;
  sourcePresetId?: string;
  inputOrigin: SystemInputOrigin;
  directInputMode?: DirectInputMode;
  G?: RationalFunction;
  H?: RationalFunction;
  P?: ParametricRationalFunction;
  q?: ParametricPolynomial;
  extraParams?: Partial<Record<ExtraParamName, number>>;
  gainK: number;
  inputSignal: InputSignalType;
  blockDiagram?: BlockDiagramState;
  radiography: SystemRadiography;
}

export type ActiveSystemProject = Omit<ActiveSystemState, 'radiography'>;

export interface CtrlProjFileV1 {
  schemaVersion: typeof CTRLPROJ_SCHEMA_VERSION;
  exportedAt: string;
  ui: {
    mode: AppMode;
    activeModule: AcademicModuleId;
    showAllSteps: boolean;
    displayDecimals: 2 | 3;
  };
  project: ActiveSystemProject;
  simulation?: SimulationState;
}

export class CtrlProjValidationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'CtrlProjValidationError';
    this.code = code;
  }
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const VALID_APP_MODES = new Set<AppMode>(['landing', 'academic', 'simulation']);
const VALID_ACADEMIC_MODULES = new Set<AcademicModuleId>([
  'algebra-bloques',
  'residuos-til',
  'estabilidad-routh',
  'lugar-raices',
  'respuesta-transitoria',
  'modo-integrador',
]);
const VALID_INPUT_ORIGINS = new Set<SystemInputOrigin>([
  'blocks',
  'edo',
  'direct',
  'preset',
  'simulation',
]);
const VALID_DIRECT_MODES = new Set<DirectInputMode>([
  'G_and_H',
  'GH_open_loop',
  'P_closed_loop',
  'q_characteristic',
]);
const VALID_INPUT_SIGNALS = new Set<InputSignalType>(['step', 'impulse']);
const VALID_BLOCK_NODE_KINDS = new Set<BlockNodeKind>([
  'input-r',
  'output-y',
  'disturbance-n',
  'gain-k',
  'transfer-block',
  'sum-point',
  'branch-point',
]);
const VALID_SCENARIOS = new Set<PhysicalScenarioId>([
  'ac-inverter',
  'robot-arm',
  'welding-station',
  'rover',
  'heat-exchanger',
  'conveyor-belt',
  'damping-analogies',
]);
const VALID_STRATEGIES = new Set<ControlStrategyType>(['on-off', 'p', 'pi', 'pd', 'pid']);
const VALID_EXTRA_PARAMS = new Set<ExtraParamName>(['a', 'K1', 'K2']);

const ROOT_ALLOWED_KEYS = new Set(['schemaVersion', 'exportedAt', 'ui', 'project', 'simulation']);
const UI_ALLOWED_KEYS = new Set(['mode', 'activeModule', 'showAllSteps', 'displayDecimals']);
const PROJECT_ALLOWED_KEYS = new Set([
  'projectId',
  'projectName',
  'sourcePresetId',
  'inputOrigin',
  'directInputMode',
  'G',
  'H',
  'P',
  'q',
  'extraParams',
  'gainK',
  'inputSignal',
  'blockDiagram',
]);
const RATIONAL_ALLOWED_KEYS = new Set(['num', 'den', 'hasSymbolicK', 'kMultiplier']);
const PARAMETRIC_RATIONAL_ALLOWED_KEYS = new Set(['num', 'den', 'hasSymbolicK']);
const LINEAR_ALLOWED_KEYS = new Set(['constant', 'kCoeff']);
const BLOCK_DIAGRAM_ALLOWED_KEYS = new Set(['nodes', 'edges', 'hasDisturbanceN']);
const BLOCK_NODE_ALLOWED_KEYS = new Set(['id', 'type', 'position', 'data']);
const POSITION_ALLOWED_KEYS = new Set(['x', 'y']);
const BLOCK_NODE_DATA_ALLOWED_KEYS = new Set(['kind', 'label', 'expression', 'portSigns']);
const BLOCK_EDGE_ALLOWED_KEYS = new Set([
  'id',
  'source',
  'target',
  'sourceHandle',
  'targetHandle',
  'sign',
]);
const SIMULATION_ALLOWED_KEYS = new Set([
  'activeScenarioId',
  'strategyConfig',
  'thermalACConfig',
  'disturbanceMagnitude',
]);
const STRATEGY_CONFIG_ALLOWED_KEYS = new Set([
  'strategy',
  'plantGain',
  'plantTau',
  'tAmb',
  'setpoint',
  'inputMode',
  'rangeMin',
  'rangeMax',
  'deadbandPercent',
  'kp',
  'tiValue',
  'tiUnit',
  'tdMinutes',
  'useDerivativeFilter',
  'u0',
  'dt',
  'duration',
]);
const THERMAL_AC_ALLOWED_KEYS = new Set([
  'tAmb',
  'tau',
  'kq',
  'setpoint',
  'deadbandHalf',
  'pid',
  'dt',
  'duration',
]);
const THERMAL_PID_ALLOWED_KEYS = new Set(['kp', 'ti', 'td', 'tauFilter']);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNoForbiddenKeys(value: unknown, depth = 0): void {
  if (depth > 20) {
    throw new CtrlProjValidationError(
      'MAX_DEPTH_EXCEEDED',
      'El archivo .ctrlproj excede la profundidad estructural máxima permitida.'
    );
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      assertNoForbiddenKeys(item, depth + 1);
    }
    return;
  }
  if (isPlainRecord(value)) {
    for (const key of Object.getOwnPropertyNames(value)) {
      if (FORBIDDEN_KEYS.has(key)) {
        throw new CtrlProjValidationError(
          'FORBIDDEN_KEY',
          `Clave prohibida "${key}" detectada en el archivo .ctrlproj (SEC-03).`
        );
      }
      assertNoForbiddenKeys(value[key], depth + 1);
    }
  }
}

function assertAllowedKeys(
  obj: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  context: string
): void {
  for (const key of Object.getOwnPropertyNames(obj)) {
    if (FORBIDDEN_KEYS.has(key)) {
      throw new CtrlProjValidationError(
        'FORBIDDEN_KEY',
        `Clave prohibida "${key}" en ${context} (SEC-03).`
      );
    }
    if (!allowed.has(key)) {
      throw new CtrlProjValidationError(
        'UNKNOWN_PROPERTY',
        `Propiedad no permitida "${key}" en ${context} (fuera de lista blanca SEC-03).`
      );
    }
  }
}

function assertFiniteNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new CtrlProjValidationError(
      'NON_FINITE_NUMBER',
      `${label} debe ser un número finito válido.`
    );
  }
  return value;
}

function assertBoolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') {
    throw new CtrlProjValidationError('INVALID_TYPE', `${label} debe ser booleano.`);
  }
  return value;
}

function assertBoundedString(
  value: unknown,
  label: string,
  maxLength: number,
  allowEmpty = false
): string {
  if (typeof value !== 'string') {
    throw new CtrlProjValidationError('INVALID_TYPE', `${label} debe ser una cadena de texto.`);
  }
  if (!allowEmpty && value.trim().length === 0) {
    throw new CtrlProjValidationError('EMPTY_STRING', `${label} no puede estar vacío.`);
  }
  if (value.length > maxLength) {
    throw new CtrlProjValidationError(
      'STRING_TOO_LONG',
      `${label} excede el límite de ${maxLength} caracteres.`
    );
  }
  return value;
}

function validateRealPolynomial(value: unknown, label: string): RealPolynomial {
  if (!Array.isArray(value) || value.length === 0) {
    throw new CtrlProjValidationError(
      'INVALID_POLYNOMIAL',
      `${label} debe ser un arreglo no vacío de coeficientes reales.`
    );
  }
  if (value.length > MAX_POLYNOMIAL_DEGREE + 1) {
    throw new CtrlProjValidationError(
      'DEGREE_EXCEEDED',
      `${label} excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
    );
  }
  return value.map((c, idx) => assertFiniteNumber(c, `${label}[${idx}]`));
}

function validateLinearInK(value: unknown, label: string): LinearInK {
  if (!isPlainRecord(value)) {
    throw new CtrlProjValidationError('INVALID_LINEAR_K', `${label} debe ser un objeto LinearInK.`);
  }
  assertAllowedKeys(value, LINEAR_ALLOWED_KEYS, label);
  return {
    constant: assertFiniteNumber(value['constant'], `${label}.constant`),
    kCoeff: assertFiniteNumber(value['kCoeff'], `${label}.kCoeff`),
  };
}

function validateParametricPolynomial(value: unknown, label: string): ParametricPolynomial {
  if (!Array.isArray(value) || value.length === 0) {
    throw new CtrlProjValidationError(
      'INVALID_POLYNOMIAL',
      `${label} debe ser un polinomio paramétrico no vacío.`
    );
  }
  if (value.length > MAX_POLYNOMIAL_DEGREE + 1) {
    throw new CtrlProjValidationError(
      'DEGREE_EXCEEDED',
      `${label} excede el grado máximo permitido (${MAX_POLYNOMIAL_DEGREE}).`
    );
  }
  return value.map((item, idx) => validateLinearInK(item, `${label}[${idx}]`));
}

function validateRationalFunction(value: unknown, label: string): RationalFunction {
  if (!isPlainRecord(value)) {
    throw new CtrlProjValidationError('INVALID_RATIONAL', `${label} debe ser un objeto racional.`);
  }
  assertAllowedKeys(value, RATIONAL_ALLOWED_KEYS, label);
  return {
    num: validateRealPolynomial(value['num'], `${label}.num`),
    den: validateRealPolynomial(value['den'], `${label}.den`),
    hasSymbolicK: assertBoolean(value['hasSymbolicK'], `${label}.hasSymbolicK`),
    kMultiplier: assertFiniteNumber(value['kMultiplier'], `${label}.kMultiplier`),
  };
}

function validateParametricRational(value: unknown, label: string): ParametricRationalFunction {
  if (!isPlainRecord(value)) {
    throw new CtrlProjValidationError(
      'INVALID_RATIONAL',
      `${label} debe ser una función racional paramétrica.`
    );
  }
  assertAllowedKeys(value, PARAMETRIC_RATIONAL_ALLOWED_KEYS, label);
  return {
    num: validateParametricPolynomial(value['num'], `${label}.num`),
    den: validateParametricPolynomial(value['den'], `${label}.den`),
    hasSymbolicK: assertBoolean(value['hasSymbolicK'], `${label}.hasSymbolicK`),
  };
}

function validateBlockDiagram(
  value: unknown,
  extraParams?: Partial<Record<ExtraParamName, number>>
): BlockDiagramState {
  if (!isPlainRecord(value)) {
    throw new CtrlProjValidationError(
      'INVALID_BLOCK_DIAGRAM',
      'blockDiagram debe ser un objeto válido.'
    );
  }
  assertAllowedKeys(value, BLOCK_DIAGRAM_ALLOWED_KEYS, 'project.blockDiagram');

  const rawNodes = value['nodes'];
  const rawEdges = value['edges'];
  if (!Array.isArray(rawNodes)) {
    throw new CtrlProjValidationError('INVALID_BLOCK_DIAGRAM', 'blockDiagram.nodes debe ser arreglo.');
  }
  if (rawNodes.length > MAX_BLOCK_NODES) {
    throw new CtrlProjValidationError(
      'BLOCK_NODES_EXCEEDED',
      `blockDiagram.nodes excede el máximo de ${MAX_BLOCK_NODES} nodos (SEC-04).`
    );
  }
  if (!Array.isArray(rawEdges)) {
    throw new CtrlProjValidationError('INVALID_BLOCK_DIAGRAM', 'blockDiagram.edges debe ser arreglo.');
  }
  if (rawEdges.length > MAX_BLOCK_EDGES) {
    throw new CtrlProjValidationError(
      'BLOCK_EDGES_EXCEEDED',
      `blockDiagram.edges excede el máximo de ${MAX_BLOCK_EDGES} aristas (SEC-04).`
    );
  }

  const nodes: BlockDiagramNode[] = rawNodes.map((rawNode, idx) => {
    const ctx = `blockDiagram.nodes[${idx}]`;
    if (!isPlainRecord(rawNode)) {
      throw new CtrlProjValidationError('INVALID_BLOCK_NODE', `${ctx} debe ser un objeto.`);
    }
    assertAllowedKeys(rawNode, BLOCK_NODE_ALLOWED_KEYS, ctx);
    const id = assertBoundedString(rawNode['id'], `${ctx}.id`, 64);
    const type = rawNode['type'] as BlockNodeKind;
    if (!VALID_BLOCK_NODE_KINDS.has(type)) {
      throw new CtrlProjValidationError('INVALID_BLOCK_NODE', `${ctx}.type inválido.`);
    }
    const rawPos = rawNode['position'];
    if (!isPlainRecord(rawPos)) {
      throw new CtrlProjValidationError('INVALID_BLOCK_NODE', `${ctx}.position inválido.`);
    }
    assertAllowedKeys(rawPos, POSITION_ALLOWED_KEYS, `${ctx}.position`);
    const position = {
      x: assertFiniteNumber(rawPos['x'], `${ctx}.position.x`),
      y: assertFiniteNumber(rawPos['y'], `${ctx}.position.y`),
    };
    const rawData = rawNode['data'];
    if (!isPlainRecord(rawData)) {
      throw new CtrlProjValidationError('INVALID_BLOCK_NODE', `${ctx}.data inválido.`);
    }
    assertAllowedKeys(rawData, BLOCK_NODE_DATA_ALLOWED_KEYS, `${ctx}.data`);
    const kind = rawData['kind'] as BlockNodeKind;
    if (!VALID_BLOCK_NODE_KINDS.has(kind)) {
      throw new CtrlProjValidationError('INVALID_BLOCK_NODE', `${ctx}.data.kind inválido.`);
    }
    const data: BlockNodeData = {
      kind,
      label: assertBoundedString(rawData['label'], `${ctx}.data.label`, 120),
    };
    if (rawData['expression'] !== undefined) {
      const expression = assertBoundedString(
        rawData['expression'],
        `${ctx}.data.expression`,
        256,
        true
      );
      if (expression.trim().length > 0) {
        try {
          parseOpenLoopRational(expression, {
            minOrder: 0,
            allowExtraParams: Boolean(extraParams && Object.keys(extraParams).length > 0),
            extraParams,
          });
        } catch (err) {
          throw new CtrlProjValidationError(
            'INVALID_BLOCK_EXPRESSION',
            `${ctx}.data.expression inválida (SEC-01): ${
              err instanceof Error ? err.message : 'expresión algebraica no permitida.'
            }`
          );
        }
      }
      data.expression = expression;
    }
    if (rawData['portSigns'] !== undefined) {
      if (!isPlainRecord(rawData['portSigns'])) {
        throw new CtrlProjValidationError('INVALID_BLOCK_NODE', `${ctx}.data.portSigns inválido.`);
      }
      const signs: Record<string, '+' | '-'> = {};
      const entries = Object.entries(rawData['portSigns']);
      if (entries.length > 16) {
        throw new CtrlProjValidationError(
          'INVALID_BLOCK_NODE',
          `${ctx}.data.portSigns supera el límite de puertos.`
        );
      }
      for (const [k, v] of entries) {
        if (v !== '+' && v !== '-') {
          throw new CtrlProjValidationError(
            'INVALID_BLOCK_NODE',
            `${ctx}.data.portSigns["${k}"] debe ser "+" o "-".`
          );
        }
        signs[k] = v;
      }
      data.portSigns = signs;
    }

    return { id, type, position, data };
  });

  const edges: BlockDiagramEdge[] = rawEdges.map((rawEdge, idx) => {
    const ctx = `blockDiagram.edges[${idx}]`;
    if (!isPlainRecord(rawEdge)) {
      throw new CtrlProjValidationError('INVALID_BLOCK_EDGE', `${ctx} debe ser un objeto.`);
    }
    assertAllowedKeys(rawEdge, BLOCK_EDGE_ALLOWED_KEYS, ctx);
    const edge: BlockDiagramEdge = {
      id: assertBoundedString(rawEdge['id'], `${ctx}.id`, 64),
      source: assertBoundedString(rawEdge['source'], `${ctx}.source`, 64),
      target: assertBoundedString(rawEdge['target'], `${ctx}.target`, 64),
    };
    if (rawEdge['sourceHandle'] !== undefined) {
      edge.sourceHandle = assertBoundedString(rawEdge['sourceHandle'], `${ctx}.sourceHandle`, 64);
    }
    if (rawEdge['targetHandle'] !== undefined) {
      edge.targetHandle = assertBoundedString(rawEdge['targetHandle'], `${ctx}.targetHandle`, 64);
    }
    if (rawEdge['sign'] !== undefined) {
      if (rawEdge['sign'] !== '+' && rawEdge['sign'] !== '-') {
        throw new CtrlProjValidationError('INVALID_BLOCK_EDGE', `${ctx}.sign debe ser "+" o "-".`);
      }
      edge.sign = rawEdge['sign'];
    }
    return edge;
  });

  return {
    nodes,
    edges,
    hasDisturbanceN: assertBoolean(value['hasDisturbanceN'], 'blockDiagram.hasDisturbanceN'),
  };
}

function assertRk4Budget(dt: number, duration: number, label: string): void {
  if (dt <= 0 || duration <= 0) {
    throw new CtrlProjValidationError(
      'INVALID_SIMULATION_BOUNDS',
      `${label}: dt y duration deben ser estrictamente positivos.`
    );
  }
  const steps = Math.ceil(duration / dt);
  if (steps > MAX_RK4_STEPS) {
    throw new CtrlProjValidationError(
      'RK4_STEPS_EXCEEDED',
      `${label} excede el máximo de ${MAX_RK4_STEPS} pasos de integración RK4 (SEC-04).`
    );
  }
}

function validateSimulation(value: unknown): SimulationState {
  if (!isPlainRecord(value)) {
    throw new CtrlProjValidationError('INVALID_SIMULATION', 'simulation debe ser un objeto válido.');
  }
  assertAllowedKeys(value, SIMULATION_ALLOWED_KEYS, 'simulation');

  const activeScenarioId = value['activeScenarioId'] as PhysicalScenarioId;
  if (!VALID_SCENARIOS.has(activeScenarioId)) {
    throw new CtrlProjValidationError('INVALID_SIMULATION', 'simulation.activeScenarioId inválido.');
  }

  const rawStrategy = value['strategyConfig'];
  if (!isPlainRecord(rawStrategy)) {
    throw new CtrlProjValidationError('INVALID_SIMULATION', 'simulation.strategyConfig inválido.');
  }
  assertAllowedKeys(rawStrategy, STRATEGY_CONFIG_ALLOWED_KEYS, 'simulation.strategyConfig');
  const strategy = rawStrategy['strategy'] as ControlStrategyType;
  if (!VALID_STRATEGIES.has(strategy)) {
    throw new CtrlProjValidationError('INVALID_SIMULATION', 'strategyConfig.strategy inválido.');
  }
  const inputMode = rawStrategy['inputMode'];
  if (inputMode !== 'step' && inputMode !== 'ramp') {
    throw new CtrlProjValidationError('INVALID_SIMULATION', 'strategyConfig.inputMode inválido.');
  }
  const tiUnit = rawStrategy['tiUnit'];
  if (tiUnit !== 'min/rep' && tiUnit !== 'rep/min') {
    throw new CtrlProjValidationError('INVALID_SIMULATION', 'strategyConfig.tiUnit inválido.');
  }
  const strategyDt = assertFiniteNumber(rawStrategy['dt'], 'strategyConfig.dt');
  const strategyDuration = assertFiniteNumber(rawStrategy['duration'], 'strategyConfig.duration');
  assertRk4Budget(strategyDt, strategyDuration, 'strategyConfig');

  const strategyConfig: ControlStrategyConfig = {
    strategy,
    plantGain: assertFiniteNumber(rawStrategy['plantGain'], 'strategyConfig.plantGain'),
    plantTau: assertFiniteNumber(rawStrategy['plantTau'], 'strategyConfig.plantTau'),
    tAmb: assertFiniteNumber(rawStrategy['tAmb'], 'strategyConfig.tAmb'),
    setpoint: assertFiniteNumber(rawStrategy['setpoint'], 'strategyConfig.setpoint'),
    inputMode,
    rangeMin: assertFiniteNumber(rawStrategy['rangeMin'], 'strategyConfig.rangeMin'),
    rangeMax: assertFiniteNumber(rawStrategy['rangeMax'], 'strategyConfig.rangeMax'),
    deadbandPercent: assertFiniteNumber(
      rawStrategy['deadbandPercent'],
      'strategyConfig.deadbandPercent'
    ),
    kp: assertFiniteNumber(rawStrategy['kp'], 'strategyConfig.kp'),
    tiValue: assertFiniteNumber(rawStrategy['tiValue'], 'strategyConfig.tiValue'),
    tiUnit,
    tdMinutes: assertFiniteNumber(rawStrategy['tdMinutes'], 'strategyConfig.tdMinutes'),
    useDerivativeFilter: assertBoolean(
      rawStrategy['useDerivativeFilter'],
      'strategyConfig.useDerivativeFilter'
    ),
    u0: assertFiniteNumber(rawStrategy['u0'], 'strategyConfig.u0'),
    dt: strategyDt,
    duration: strategyDuration,
  };

  const rawAC = value['thermalACConfig'];
  if (!isPlainRecord(rawAC)) {
    throw new CtrlProjValidationError('INVALID_SIMULATION', 'simulation.thermalACConfig inválido.');
  }
  assertAllowedKeys(rawAC, THERMAL_AC_ALLOWED_KEYS, 'simulation.thermalACConfig');
  const rawPid = rawAC['pid'];
  if (!isPlainRecord(rawPid)) {
    throw new CtrlProjValidationError('INVALID_SIMULATION', 'thermalACConfig.pid inválido.');
  }
  assertAllowedKeys(rawPid, THERMAL_PID_ALLOWED_KEYS, 'simulation.thermalACConfig.pid');

  const acDt = assertFiniteNumber(rawAC['dt'], 'thermalACConfig.dt');
  const acDuration = assertFiniteNumber(rawAC['duration'], 'thermalACConfig.duration');
  assertRk4Budget(acDt, acDuration, 'thermalACConfig');

  const thermalACConfig: ThermalACConfig = {
    tAmb: assertFiniteNumber(rawAC['tAmb'], 'thermalACConfig.tAmb'),
    tau: assertFiniteNumber(rawAC['tau'], 'thermalACConfig.tau'),
    kq: assertFiniteNumber(rawAC['kq'], 'thermalACConfig.kq'),
    setpoint: assertFiniteNumber(rawAC['setpoint'], 'thermalACConfig.setpoint'),
    deadbandHalf: assertFiniteNumber(rawAC['deadbandHalf'], 'thermalACConfig.deadbandHalf'),
    pid: {
      kp: assertFiniteNumber(rawPid['kp'], 'thermalACConfig.pid.kp'),
      ti: assertFiniteNumber(rawPid['ti'], 'thermalACConfig.pid.ti'),
      td: assertFiniteNumber(rawPid['td'], 'thermalACConfig.pid.td'),
      tauFilter: assertFiniteNumber(rawPid['tauFilter'], 'thermalACConfig.pid.tauFilter'),
    },
    dt: acDt,
    duration: acDuration,
  };

  return {
    activeScenarioId,
    disturbanceMagnitude: assertFiniteNumber(
      value['disturbanceMagnitude'],
      'simulation.disturbanceMagnitude'
    ),
    strategyConfig,
    thermalACConfig,
  };
}

/**
 * Recalcula de forma determinista SystemRadiography a partir de un proyecto validado (RF-04, SUP-03).
 */
export function buildRadiographyForProject(
  project: ActiveSystemProject,
  options: { decimals?: 2 | 3; semanticColors?: boolean } = {}
): SystemRadiography {
  const mode: DirectInputMode | undefined =
    project.directInputMode ??
    (project.G && project.H
      ? 'G_and_H'
      : project.P
        ? 'P_closed_loop'
        : project.q
          ? 'q_characteristic'
          : project.G
            ? 'GH_open_loop'
            : undefined);

  if (mode === 'G_and_H' && project.G && project.H) {
    return computeSystemRadiography({
      mode: 'G_and_H',
      G: project.G,
      H: project.H,
      gainK: project.gainK,
      decimals: options.decimals,
      semanticColors: options.semanticColors,
    });
  }
  if (mode === 'GH_open_loop' && project.G) {
    return computeSystemRadiography({
      mode: 'GH_open_loop',
      GH: project.G,
      gainK: project.gainK,
      decimals: options.decimals,
      semanticColors: options.semanticColors,
    });
  }
  if (mode === 'P_closed_loop' && project.P) {
    return computeSystemRadiography({
      mode: 'P_closed_loop',
      P: project.P,
      gainK: project.gainK,
      decimals: options.decimals,
      semanticColors: options.semanticColors,
    });
  }
  if (mode === 'q_characteristic' && project.q) {
    return computeSystemRadiography({
      mode: 'q_characteristic',
      q: project.q,
      gainK: project.gainK,
      decimals: options.decimals,
      semanticColors: options.semanticColors,
    });
  }

  throw new CtrlProjValidationError(
    'INCOMPLETE_SYSTEM',
    'El proyecto no contiene una definición matemática completa compatible con su modo de entrada.'
  );
}

/**
 * Valida estrictamente un objeto contra el esquema CtrlProjFileV1 (SEC-03, SEC-04).
 * Retorna una copia limpia construida desde lista blanca sin referencias a la entrada.
 */
export function validateCtrlProjObject(raw: unknown): CtrlProjFileV1 {
  assertNoForbiddenKeys(raw);

  if (!isPlainRecord(raw)) {
    throw new CtrlProjValidationError(
      'INVALID_ROOT',
      'El archivo .ctrlproj debe contener un objeto JSON raíz.'
    );
  }
  assertAllowedKeys(raw, ROOT_ALLOWED_KEYS, 'raíz');

  if (raw['schemaVersion'] !== CTRLPROJ_SCHEMA_VERSION) {
    throw new CtrlProjValidationError(
      'UNSUPPORTED_SCHEMA_VERSION',
      `Versión de esquema no soportada ("${String(raw['schemaVersion'])}"); se esperaba "${CTRLPROJ_SCHEMA_VERSION}".`
    );
  }

  const exportedAt = assertBoundedString(raw['exportedAt'], 'exportedAt', 64);
  if (Number.isNaN(Date.parse(exportedAt))) {
    throw new CtrlProjValidationError(
      'INVALID_DATE',
      'exportedAt debe ser una fecha ISO-8601 válida.'
    );
  }

  const rawUi = raw['ui'];
  if (!isPlainRecord(rawUi)) {
    throw new CtrlProjValidationError('INVALID_UI', 'El bloque ui debe ser un objeto válido.');
  }
  assertAllowedKeys(rawUi, UI_ALLOWED_KEYS, 'ui');
  const mode = rawUi['mode'] as AppMode;
  if (!VALID_APP_MODES.has(mode)) {
    throw new CtrlProjValidationError('INVALID_UI', 'ui.mode inválido.');
  }
  const activeModule = rawUi['activeModule'] as AcademicModuleId;
  if (!VALID_ACADEMIC_MODULES.has(activeModule)) {
    throw new CtrlProjValidationError('INVALID_UI', 'ui.activeModule inválido.');
  }
  const showAllSteps = assertBoolean(rawUi['showAllSteps'], 'ui.showAllSteps');
  const displayDecimals = rawUi['displayDecimals'];
  if (displayDecimals !== 2 && displayDecimals !== 3) {
    throw new CtrlProjValidationError('INVALID_UI', 'ui.displayDecimals debe ser 2 o 3.');
  }

  const rawProject = raw['project'];
  if (!isPlainRecord(rawProject)) {
    throw new CtrlProjValidationError(
      'INVALID_PROJECT',
      'El bloque project debe ser un objeto válido.'
    );
  }
  assertAllowedKeys(rawProject, PROJECT_ALLOWED_KEYS, 'project');

  const inputOrigin = rawProject['inputOrigin'] as SystemInputOrigin;
  if (!VALID_INPUT_ORIGINS.has(inputOrigin)) {
    throw new CtrlProjValidationError('INVALID_PROJECT', 'project.inputOrigin inválido.');
  }
  const inputSignal = rawProject['inputSignal'] as InputSignalType;
  if (!VALID_INPUT_SIGNALS.has(inputSignal)) {
    throw new CtrlProjValidationError('INVALID_PROJECT', 'project.inputSignal inválido.');
  }

  const project: ActiveSystemProject = {
    projectId: assertBoundedString(rawProject['projectId'], 'project.projectId', 128),
    projectName: assertBoundedString(rawProject['projectName'], 'project.projectName', 120),
    inputOrigin,
    gainK: assertFiniteNumber(rawProject['gainK'], 'project.gainK'),
    inputSignal,
  };

  if (rawProject['sourcePresetId'] !== undefined) {
    project.sourcePresetId = assertBoundedString(
      rawProject['sourcePresetId'],
      'project.sourcePresetId',
      64
    );
  }
  if (rawProject['directInputMode'] !== undefined) {
    const directMode = rawProject['directInputMode'] as DirectInputMode;
    if (!VALID_DIRECT_MODES.has(directMode)) {
      throw new CtrlProjValidationError('INVALID_PROJECT', 'project.directInputMode inválido.');
    }
    project.directInputMode = directMode;
  }
  if (rawProject['G'] !== undefined) {
    project.G = validateRationalFunction(rawProject['G'], 'project.G');
  }
  if (rawProject['H'] !== undefined) {
    project.H = validateRationalFunction(rawProject['H'], 'project.H');
  }
  if (rawProject['P'] !== undefined) {
    project.P = validateParametricRational(rawProject['P'], 'project.P');
  }
  if (rawProject['q'] !== undefined) {
    project.q = validateParametricPolynomial(rawProject['q'], 'project.q');
  }
  if (rawProject['extraParams'] !== undefined) {
    if (!isPlainRecord(rawProject['extraParams'])) {
      throw new CtrlProjValidationError('INVALID_PROJECT', 'project.extraParams inválido.');
    }
    const cleanParams: Partial<Record<ExtraParamName, number>> = {};
    for (const key of Object.getOwnPropertyNames(rawProject['extraParams'])) {
      if (!VALID_EXTRA_PARAMS.has(key as ExtraParamName)) {
        throw new CtrlProjValidationError(
          'UNKNOWN_PROPERTY',
          `Parámetro "${key}" fuera de lista blanca en project.extraParams.`
        );
      }
      cleanParams[key as ExtraParamName] = assertFiniteNumber(
        rawProject['extraParams'][key],
        `project.extraParams.${key}`
      );
    }
    project.extraParams = cleanParams;
  }
  if (rawProject['blockDiagram'] !== undefined) {
    project.blockDiagram = validateBlockDiagram(rawProject['blockDiagram'], project.extraParams);
  }

  // Validación cruzada matemática (orden 1..8, denominador no nulo, linealidad en K)
  try {
    buildRadiographyForProject(project, { decimals: displayDecimals });
  } catch (err) {
    if (err instanceof CtrlProjValidationError) {
      throw err;
    }
    throw new CtrlProjValidationError(
      'INVALID_MATH_MODEL',
      err instanceof Error ? err.message : 'Modelo matemático inválido en el archivo .ctrlproj.'
    );
  }

  const result: CtrlProjFileV1 = {
    schemaVersion: CTRLPROJ_SCHEMA_VERSION,
    exportedAt,
    ui: {
      mode,
      activeModule,
      showAllSteps,
      displayDecimals,
    },
    project,
  };

  if (raw['simulation'] !== undefined) {
    result.simulation = validateSimulation(raw['simulation']);
  }

  return result;
}

/**
 * Parsea y valida una cadena JSON .ctrlproj aplicando el límite duro de 256 KB (SEC-03, SEC-04).
 */
export function parseCtrlProjJson(rawJson: string): CtrlProjFileV1 {
  const byteSize = new TextEncoder().encode(rawJson).length;
  if (byteSize > MAX_CTRLPROJ_BYTES) {
    throw new CtrlProjValidationError(
      'FILE_TOO_LARGE',
      `El archivo supera el tamaño máximo permitido de 256 KB (${Math.ceil(byteSize / 1024)} KB).`
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new CtrlProjValidationError(
      'MALFORMED_JSON',
      'El archivo no contiene JSON válido y no pudo importarse.'
    );
  }

  return validateCtrlProjObject(parsed);
}

/**
 * Valida y serializa un payload CtrlProjFileV1 a JSON formateado respetando 256 KB.
 */
export function serializeCtrlProj(payload: CtrlProjFileV1): string {
  const validated = validateCtrlProjObject(payload);
  const serialized = JSON.stringify(validated, null, 2);
  const byteSize = new TextEncoder().encode(serialized).length;
  if (byteSize > MAX_CTRLPROJ_BYTES) {
    throw new CtrlProjValidationError(
      'FILE_TOO_LARGE',
      'El proyecto serializado excede el límite máximo de 256 KB.'
    );
  }
  return serialized;
}
