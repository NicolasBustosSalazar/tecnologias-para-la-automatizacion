import type { AcademicModuleId } from '../core/math/types';
import { linear } from '../core/math/polynomial/parametric';
import type {
  ActiveSystemProject,
  BlockDiagramState,
  SimulationState,
} from '../core/persistence/ctrlprojSchema';

export type PresetId =
  | 'TP3-Ej5'
  | 'TP3-Ej8'
  | 'TP3-Ej9'
  | 'TP4-Ej5'
  | 'TP5-Ej7'
  | 'TP6-Ej2a'
  | 'TP6-Ej4'
  | 'TP6-Ej6'
  | 'TP6-Ej8a'
  | 'TP6-Ej8c'
  | 'TP7-Ej1b'
  | 'TP8-Ej2';

export interface PresetDefinition {
  id: PresetId;
  title: string;
  subtitle: string;
  category: 'Residuos' | 'Bloques' | 'Routh' | 'LGR' | 'Transitoria' | 'Integrador';
  recommendedModule: AcademicModuleId;
  formulaSummary: string;
  project: ActiveSystemProject;
}

/**
 * Diagrama inicial de bloques anidados de TP3-Ej8 (CT-01):
 * G(s) = K / (s + 1), realimentación interna H1 = s y externa H2 = 0,1.
 */
const TP3_EJ8_INITIAL_DIAGRAM: BlockDiagramState = {
  nodes: [
    {
      id: 'r-in',
      type: 'input-r',
      position: { x: 40, y: 120 },
      data: { kind: 'input-r', label: 'R(s)' },
    },
    {
      id: 'sum-outer',
      type: 'sum-point',
      position: { x: 160, y: 120 },
      data: { kind: 'sum-point', label: 'Σ1', portSigns: { in: '+', fb2: '-' } },
    },
    {
      id: 'sum-inner',
      type: 'sum-point',
      position: { x: 280, y: 120 },
      data: { kind: 'sum-point', label: 'Σ2', portSigns: { in: '+', fb1: '-' } },
    },
    {
      id: 'blk-g',
      type: 'transfer-block',
      position: { x: 410, y: 120 },
      data: { kind: 'transfer-block', label: 'G(s)', expression: 'K/(s+1)' },
    },
    {
      id: 'y-out',
      type: 'output-y',
      position: { x: 600, y: 120 },
      data: { kind: 'output-y', label: 'Y(s)' },
    },
    {
      id: 'blk-h1',
      type: 'transfer-block',
      position: { x: 410, y: 230 },
      data: { kind: 'transfer-block', label: 'H1(s)', expression: 's' },
    },
    {
      id: 'blk-h2',
      type: 'transfer-block',
      position: { x: 410, y: 320 },
      data: { kind: 'transfer-block', label: 'H2(s)', expression: '0,1' },
    },
  ],
  edges: [
    { id: 'e1', source: 'r-in', target: 'sum-outer', sign: '+' },
    { id: 'e2', source: 'sum-outer', target: 'sum-inner', sign: '+' },
    { id: 'e3', source: 'sum-inner', target: 'blk-g', sign: '+' },
    { id: 'e4', source: 'blk-g', target: 'y-out', sign: '+' },
    { id: 'e5', source: 'blk-g', target: 'blk-h1' },
    { id: 'e6', source: 'blk-h1', target: 'sum-inner', sign: '-' },
    { id: 'e7', source: 'blk-g', target: 'blk-h2' },
    { id: 'e8', source: 'blk-h2', target: 'sum-outer', sign: '-' },
  ],
  hasDisturbanceN: false,
};

/**
 * Configuración por defecto de simulación conforme a SRS Sec. 3.3 (SUP-04, SUP-05, SUP-06).
 */
export const DEFAULT_SIMULATION_STATE: SimulationState = {
  activeScenarioId: 'ac-inverter',
  disturbanceMagnitude: 0,
  strategyConfig: {
    strategy: 'pid',
    plantGain: 0.8,
    plantTau: 20,
    tAmb: 20,
    setpoint: 60,
    inputMode: 'step',
    rangeMin: 20,
    rangeMax: 100,
    deadbandPercent: 5,
    kp: 2,
    tiValue: 2,
    tiUnit: 'min/rep',
    tdMinutes: 0.2,
    useDerivativeFilter: true,
    u0: 0,
    dt: 0.1,
    duration: 200,
  },
  thermalACConfig: {
    tAmb: 34,
    tau: 120,
    kq: 18,
    setpoint: 24,
    deadbandHalf: 2,
    pid: { kp: 0.25, ti: 120, td: 10, tauFilter: 1 },
    dt: 0.2,
    duration: 3600,
  },
};

/**
 * Catálogo oficial precargado de los 12 ejercicios obligatorios de RF-02
 * verificados contra CT-01..CT-11 (docs/SRS.md).
 */
export const PRESETS_CATALOG: readonly PresetDefinition[] = [
  {
    id: 'TP3-Ej5',
    title: 'TP3 - Ej. 5',
    subtitle: 'Residuos con polos reales simples (CT-02)',
    category: 'Residuos',
    recommendedModule: 'residuos-til',
    formulaSummary: 'P(s) = 15(s+2) / [(s+3)(s+10)]',
    project: {
      projectId: 'preset-tp3-ej5',
      projectName: 'TP3 - Ej. 5 (Polos reales simples)',
      sourcePresetId: 'TP3-Ej5',
      inputOrigin: 'preset',
      directInputMode: 'P_closed_loop',
      P: {
        num: [linear(15), linear(30)],
        den: [linear(1), linear(13), linear(30)],
        hasSymbolicK: false,
      },
      gainK: 1,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP3-Ej8',
    title: 'TP3 - Ej. 8',
    subtitle: 'Álgebra de bloques anidados (CT-01)',
    category: 'Bloques',
    recommendedModule: 'algebra-bloques',
    formulaSummary: 'G = K/(s+1), H1 = s, H2 = 0,1',
    project: {
      projectId: 'preset-tp3-ej8',
      projectName: 'TP3 - Ej. 8 (Bloques anidados)',
      sourcePresetId: 'TP3-Ej8',
      inputOrigin: 'preset',
      directInputMode: 'G_and_H',
      G: { num: [1], den: [1, 1], hasSymbolicK: true, kMultiplier: 1 },
      H: { num: [1, 0.1], den: [1], hasSymbolicK: false, kMultiplier: 1 },
      gainK: 10,
      inputSignal: 'step',
      blockDiagram: TP3_EJ8_INITIAL_DIAGRAM,
    },
  },
  {
    id: 'TP3-Ej9',
    title: 'TP3 - Ej. 9',
    subtitle: 'Residuos con polos complejos conjugados (CT-03)',
    category: 'Residuos',
    recommendedModule: 'residuos-til',
    formulaSummary: 'P(s) = 10(s+2) / [(s+4)(s²+2s+5)]',
    project: {
      projectId: 'preset-tp3-ej9',
      projectName: 'TP3 - Ej. 9 (Polos complejos)',
      sourcePresetId: 'TP3-Ej9',
      inputOrigin: 'preset',
      directInputMode: 'P_closed_loop',
      P: {
        num: [linear(10), linear(20)],
        den: [linear(1), linear(6), linear(13), linear(20)],
        hasSymbolicK: false,
      },
      gainK: 1,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP4-Ej5',
    title: 'TP4 - Ej. 5',
    subtitle: 'Brazo robot con polo real múltiple K = 9 (CT-11)',
    category: 'Residuos',
    recommendedModule: 'residuos-til',
    formulaSummary: 'P(s) = K / (s+3)², K = 9',
    project: {
      projectId: 'preset-tp4-ej5',
      projectName: 'TP4 - Ej. 5 (Brazo robot, polo múltiple)',
      sourcePresetId: 'TP4-Ej5',
      inputOrigin: 'preset',
      directInputMode: 'P_closed_loop',
      P: {
        num: [linear(0, 1)],
        den: [linear(1), linear(6), linear(9)],
        hasSymbolicK: true,
      },
      gainK: 9,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP5-Ej7',
    title: 'TP5 - Ej. 7',
    subtitle: 'Vehículo explorador K = 22 (CT-09)',
    category: 'Transitoria',
    recommendedModule: 'respuesta-transitoria',
    formulaSummary: 'G(s) = K/(s²+8s+10), H = 1, K = 22',
    project: {
      projectId: 'preset-tp5-ej7',
      projectName: 'TP5 - Ej. 7 (Vehículo explorador)',
      sourcePresetId: 'TP5-Ej7',
      inputOrigin: 'preset',
      directInputMode: 'G_and_H',
      G: { num: [1], den: [1, 8, 10], hasSymbolicK: true, kMultiplier: 1 },
      H: { num: [1], den: [1], hasSymbolicK: false, kMultiplier: 1 },
      gainK: 22,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP6-Ej2a',
    title: 'TP6 - Ej. 2a',
    subtitle: 'Routh: intervalo de estabilidad de K (CT-04)',
    category: 'Routh',
    recommendedModule: 'estabilidad-routh',
    formulaSummary: 's³ + 6s² + 12s + K = 0',
    project: {
      projectId: 'preset-tp6-ej2a',
      projectName: 'TP6 - Ej. 2a (Routh rango de K)',
      sourcePresetId: 'TP6-Ej2a',
      inputOrigin: 'preset',
      directInputMode: 'q_characteristic',
      q: [linear(1), linear(6), linear(12), linear(0, 1)],
      gainK: 10,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP6-Ej4',
    title: 'TP6 - Ej. 4',
    subtitle: 'Routh: desplazamiento de eje en -1 (CT-05)',
    category: 'Routh',
    recommendedModule: 'estabilidad-routh',
    formulaSummary: '5s³ + 4s² + 5s + 1 = 0',
    project: {
      projectId: 'preset-tp6-ej4',
      projectName: 'TP6 - Ej. 4 (Desplazamiento de eje)',
      sourcePresetId: 'TP6-Ej4',
      inputOrigin: 'preset',
      directInputMode: 'q_characteristic',
      q: [linear(5), linear(4), linear(5), linear(1)],
      gainK: 1,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP6-Ej6',
    title: 'TP6 - Ej. 6',
    subtitle: 'Routh: mínima inestabilidad (CT-06)',
    category: 'Routh',
    recommendedModule: 'estabilidad-routh',
    formulaSummary: '3s⁴ + s³ + 5s² + 12s + 1 + 15K = 0',
    project: {
      projectId: 'preset-tp6-ej6',
      projectName: 'TP6 - Ej. 6 (Mínima inestabilidad)',
      sourcePresetId: 'TP6-Ej6',
      inputOrigin: 'preset',
      directInputMode: 'q_characteristic',
      q: [linear(3), linear(1), linear(5), linear(12), linear(1, 15)],
      gainK: 1,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP6-Ej8a',
    title: 'TP6 - Ej. 8a',
    subtitle: 'Routh Caso Especial 1: cero en 1.ª col. ε (CT-07)',
    category: 'Routh',
    recommendedModule: 'estabilidad-routh',
    formulaSummary: 's⁴ + s³ + 3s² + 3s + 10 = 0',
    project: {
      projectId: 'preset-tp6-ej8a',
      projectName: 'TP6 - Ej. 8a (Caso especial ε)',
      sourcePresetId: 'TP6-Ej8a',
      inputOrigin: 'preset',
      directInputMode: 'q_characteristic',
      q: [linear(1), linear(1), linear(3), linear(3), linear(10)],
      gainK: 1,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP6-Ej8c',
    title: 'TP6 - Ej. 8c',
    subtitle: 'Routh Caso Especial 2: doble fila de ceros (CT-07)',
    category: 'Routh',
    recommendedModule: 'estabilidad-routh',
    formulaSummary: 's⁶ + s⁵ + 3s⁴ + 2s³ + 3s² + s + 1 = 0',
    project: {
      projectId: 'preset-tp6-ej8c',
      projectName: 'TP6 - Ej. 8c (Fila completa de ceros)',
      sourcePresetId: 'TP6-Ej8c',
      inputOrigin: 'preset',
      directInputMode: 'q_characteristic',
      q: [
        linear(1),
        linear(1),
        linear(3),
        linear(2),
        linear(3),
        linear(1),
        linear(1),
      ],
      gainK: 1,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP7-Ej1b',
    title: 'TP7 - Ej. 1b',
    subtitle: 'LGR 2.º orden con polo en el origen (CT-08)',
    category: 'LGR',
    recommendedModule: 'lugar-raices',
    formulaSummary: 'G(s) = K / [s(s+4)], H = 1',
    project: {
      projectId: 'preset-tp7-ej1b',
      projectName: 'TP7 - Ej. 1b (LGR polo en el origen)',
      sourcePresetId: 'TP7-Ej1b',
      inputOrigin: 'preset',
      directInputMode: 'G_and_H',
      G: { num: [1], den: [1, 4, 0], hasSymbolicK: true, kMultiplier: 1 },
      H: { num: [1], den: [1], hasSymbolicK: false, kMultiplier: 1 },
      gainK: 5,
      inputSignal: 'step',
    },
  },
  {
    id: 'TP8-Ej2',
    title: 'TP8 - Ej. 2',
    subtitle: 'Ejercicio integrador completo K = 20 (CT-10)',
    category: 'Integrador',
    recommendedModule: 'modo-integrador',
    formulaSummary: 'G(s) = 3K/(s²+8s+2), H = 1/3',
    project: {
      projectId: 'preset-tp8-ej2',
      projectName: 'TP8 - Ej. 2 (Integrador)',
      sourcePresetId: 'TP8-Ej2',
      inputOrigin: 'preset',
      directInputMode: 'G_and_H',
      G: { num: [1], den: [1, 8, 2], hasSymbolicK: true, kMultiplier: 3 },
      H: { num: [1], den: [3], hasSymbolicK: false, kMultiplier: 1 },
      gainK: 20,
      inputSignal: 'step',
    },
  },
];

export function getPresetById(id: PresetId): PresetDefinition {
  const found = PRESETS_CATALOG.find((preset) => preset.id === id);
  if (!found) {
    throw new Error(`Preset desconocido: ${id}`);
  }
  return found;
}

export function createProjectFromPreset(id: PresetId): ActiveSystemProject {
  const preset = getPresetById(id);
  return structuredClone(preset.project);
}

export function createDefaultSimulationState(): SimulationState {
  return structuredClone(DEFAULT_SIMULATION_STATE);
}
