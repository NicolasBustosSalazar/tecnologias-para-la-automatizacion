import { create } from 'zustand';
import type {
  AcademicModuleId,
  AppMode,
  InputSignalType,
} from '../core/math/types';
import {
  CTRLPROJ_SCHEMA_VERSION,
  buildRadiographyForProject,
  parseCtrlProjJson,
  serializeCtrlProj,
  type ActiveSystemProject,
  type ActiveSystemState,
  type CtrlProjFileV1,
  type SimulationState,
} from '../core/persistence/ctrlprojSchema';
import {
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
} from '../core/persistence/storage';
import {
  createDefaultSimulationState,
  createProjectFromPreset,
  type PresetId,
} from '../data/presetsCatalog';

export type { AcademicModuleId, AppMode };
export type SimulationModuleId = 'estrategias-control' | 'escenarios-fisicos';

export interface UIState {
  mode: AppMode;
  activeModule: AcademicModuleId;
  activeSimulationModule: SimulationModuleId;
  showAllSteps: boolean;
  helpDrawerOpen: boolean;
  displayDecimals: 2 | 3;
  sidebarCollapsed: boolean;
}

export interface ImportProjectResult {
  ok: boolean;
  error?: string;
}

export interface ControlStoreState {
  ui: UIState;
  activeSystem: ActiveSystemState;
  simulation: SimulationState;
  recoveredFromStorageCorruption: boolean;
  setMode: (mode: AppMode) => void;
  setActiveModule: (moduleId: AcademicModuleId) => void;
  setActiveSimulationModule: (moduleId: SimulationModuleId) => void;
  setShowAllSteps: (showAll: boolean) => void;
  toggleShowAllSteps: () => void;
  setHelpDrawerOpen: (open: boolean) => void;
  setDisplayDecimals: (decimals: 2 | 3) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  loadPreset: (presetId: PresetId) => void;
  setProjectName: (name: string) => void;
  setGainK: (gainK: number) => void;
  setInputSignal: (signal: InputSignalType) => void;
  setActiveSystem: (project: ActiveSystemProject) => void;
  setSimulationState: (partial: Partial<SimulationState>) => void;
  exportProjectJson: () => string;
  importProjectJson: (rawJson: string) => ImportProjectResult;
  hydrateFromStorage: (storage?: Storage) => boolean;
  resetUI: () => void;
  resetAll: () => void;
}

const DEFAULT_PRESET_ID: PresetId = 'TP8-Ej2';

function isCompactViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 1024;
}

function createInitialUiState(): UIState {
  return {
    mode: 'landing',
    activeModule: 'algebra-bloques',
    activeSimulationModule: 'escenarios-fisicos',
    showAllSteps: false,
    helpDrawerOpen: false,
    displayDecimals: 2,
    sidebarCollapsed: isCompactViewport(),
  };
}

function stripRadiography(system: ActiveSystemState): ActiveSystemProject {
  const { radiography: _omitted, ...project } = system;
  void _omitted;
  return {
    ...project,
    projectName:
      project.projectName.trim().length > 0 ? project.projectName : 'Proyecto sin título',
  };
}

function hydrateSystemState(
  project: ActiveSystemProject,
  decimals: 2 | 3
): ActiveSystemState {
  const radiography = buildRadiographyForProject(project, {
    decimals,
    semanticColors: true,
  });
  return {
    ...project,
    radiography,
  };
}

function buildCtrlProjPayload(
  ui: UIState,
  activeSystem: ActiveSystemState,
  simulation: SimulationState
): CtrlProjFileV1 {
  return {
    schemaVersion: CTRLPROJ_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    ui: {
      mode: ui.mode,
      activeModule: ui.activeModule,
      showAllSteps: ui.showAllSteps,
      displayDecimals: ui.displayDecimals,
    },
    project: stripRadiography(activeSystem),
    simulation,
  };
}

function persistSnapshot(
  ui: UIState,
  activeSystem: ActiveSystemState,
  simulation: SimulationState
): void {
  if (activeSystem.projectName.trim().length === 0) {
    return;
  }
  savePersistedState(buildCtrlProjPayload(ui, activeSystem, simulation));
}

function createInitialState(): {
  ui: UIState;
  activeSystem: ActiveSystemState;
  simulation: SimulationState;
  recoveredFromStorageCorruption: boolean;
} {
  const persisted = loadPersistedState();
  const baseUi = createInitialUiState();
  if (persisted.data) {
    const ui: UIState = {
      ...baseUi,
      mode: persisted.data.ui.mode,
      activeModule: persisted.data.ui.activeModule,
      showAllSteps: persisted.data.ui.showAllSteps,
      displayDecimals: persisted.data.ui.displayDecimals,
    };
    return {
      ui,
      activeSystem: hydrateSystemState(persisted.data.project, ui.displayDecimals),
      simulation: persisted.data.simulation ?? createDefaultSimulationState(),
      recoveredFromStorageCorruption: false,
    };
  }

  const defaultProject = createProjectFromPreset(DEFAULT_PRESET_ID);
  return {
    ui: baseUi,
    activeSystem: hydrateSystemState(defaultProject, baseUi.displayDecimals),
    simulation: createDefaultSimulationState(),
    recoveredFromStorageCorruption: persisted.recoveredFromCorruption,
  };
}

const BOOTSTRAP_STATE = createInitialState();

/**
 * Único store global Zustand conforme a docs/diseno/modelo-de-datos-y-contratos-internos.md (v1.0.0).
 * Sincroniza ui, activeSystem (con recálculo determinista de radiography) y simulation en localStorage (RF-02).
 */
export const useControlStore = create<ControlStoreState>()((set, get) => ({
  ui: BOOTSTRAP_STATE.ui,
  activeSystem: BOOTSTRAP_STATE.activeSystem,
  simulation: BOOTSTRAP_STATE.simulation,
  recoveredFromStorageCorruption: BOOTSTRAP_STATE.recoveredFromStorageCorruption,

  setMode: (mode) =>
    set((state) => {
      const sidebarCollapsed =
        state.ui.mode === 'landing' && mode !== 'landing'
          ? isCompactViewport()
          : state.ui.sidebarCollapsed;
      const ui = { ...state.ui, mode, sidebarCollapsed };
      persistSnapshot(ui, state.activeSystem, state.simulation);
      return { ui };
    }),

  setActiveModule: (activeModule) =>
    set((state) => {
      const ui = { ...state.ui, activeModule };
      persistSnapshot(ui, state.activeSystem, state.simulation);
      return { ui };
    }),

  setActiveSimulationModule: (activeSimulationModule) =>
    set((state) => ({
      ui: { ...state.ui, activeSimulationModule },
    })),

  setShowAllSteps: (showAllSteps) =>
    set((state) => {
      const ui = { ...state.ui, showAllSteps };
      persistSnapshot(ui, state.activeSystem, state.simulation);
      return { ui };
    }),

  toggleShowAllSteps: () =>
    set((state) => {
      const ui = { ...state.ui, showAllSteps: !state.ui.showAllSteps };
      persistSnapshot(ui, state.activeSystem, state.simulation);
      return { ui };
    }),

  setHelpDrawerOpen: (helpDrawerOpen) =>
    set((state) => ({
      ui: { ...state.ui, helpDrawerOpen },
    })),

  setDisplayDecimals: (displayDecimals) =>
    set((state) => {
      const ui = { ...state.ui, displayDecimals };
      const project = stripRadiography(state.activeSystem);
      const activeSystem = hydrateSystemState(project, displayDecimals);
      persistSnapshot(ui, activeSystem, state.simulation);
      return { ui, activeSystem };
    }),

  setSidebarCollapsed: (sidebarCollapsed) =>
    set((state) => ({
      ui: { ...state.ui, sidebarCollapsed },
    })),

  toggleSidebarCollapsed: () =>
    set((state) => ({
      ui: { ...state.ui, sidebarCollapsed: !state.ui.sidebarCollapsed },
    })),

  loadPreset: (presetId) =>
    set((state) => {
      const project = createProjectFromPreset(presetId);
      const activeSystem = hydrateSystemState(project, state.ui.displayDecimals);
      persistSnapshot(state.ui, activeSystem, state.simulation);
      return { activeSystem };
    }),

  setProjectName: (name) =>
    set((state) => {
      const bounded = name.slice(0, 120);
      const activeSystem: ActiveSystemState = {
        ...state.activeSystem,
        projectName: bounded,
      };
      persistSnapshot(state.ui, activeSystem, state.simulation);
      return { activeSystem };
    }),

  setGainK: (gainK) => {
    if (!Number.isFinite(gainK)) {
      return;
    }
    set((state) => {
      const baseProject = stripRadiography(state.activeSystem);
      const updatedProject: ActiveSystemProject = { ...baseProject, gainK };
      const activeSystem = hydrateSystemState(updatedProject, state.ui.displayDecimals);
      persistSnapshot(state.ui, activeSystem, state.simulation);
      return { activeSystem };
    });
  },

  setInputSignal: (inputSignal) =>
    set((state) => {
      const activeSystem: ActiveSystemState = {
        ...state.activeSystem,
        inputSignal,
      };
      persistSnapshot(state.ui, activeSystem, state.simulation);
      return { activeSystem };
    }),

  setActiveSystem: (project) =>
    set((state) => {
      const activeSystem = hydrateSystemState(project, state.ui.displayDecimals);
      persistSnapshot(state.ui, activeSystem, state.simulation);
      return { activeSystem };
    }),

  setSimulationState: (partial) =>
    set((state) => {
      const simulation: SimulationState = {
        ...state.simulation,
        ...partial,
      };
      persistSnapshot(state.ui, state.activeSystem, simulation);
      return { simulation };
    }),

  exportProjectJson: () => {
    const state = get();
    return serializeCtrlProj(
      buildCtrlProjPayload(state.ui, state.activeSystem, state.simulation)
    );
  },

  importProjectJson: (rawJson) => {
    try {
      const parsed = parseCtrlProjJson(rawJson);
      const current = get();
      const nextUi: UIState = {
        ...current.ui,
        mode: parsed.ui.mode,
        activeModule: parsed.ui.activeModule,
        showAllSteps: parsed.ui.showAllSteps,
        displayDecimals: parsed.ui.displayDecimals,
      };
      const nextSystem = hydrateSystemState(parsed.project, nextUi.displayDecimals);
      const nextSimulation = parsed.simulation ?? current.simulation;

      set({
        ui: nextUi,
        activeSystem: nextSystem,
        simulation: nextSimulation,
      });
      persistSnapshot(nextUi, nextSystem, nextSimulation);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No se pudo importar el archivo .ctrlproj por un error de formato.',
      };
    }
  },

  hydrateFromStorage: (storage) => {
    const loaded = loadPersistedState(storage);
    if (!loaded.data) {
      if (loaded.recoveredFromCorruption) {
        set({ recoveredFromStorageCorruption: true });
      }
      return false;
    }

    const current = get();
    const nextUi: UIState = {
      ...current.ui,
      mode: loaded.data.ui.mode,
      activeModule: loaded.data.ui.activeModule,
      showAllSteps: loaded.data.ui.showAllSteps,
      displayDecimals: loaded.data.ui.displayDecimals,
    };
    const nextSystem = hydrateSystemState(loaded.data.project, nextUi.displayDecimals);
    const nextSimulation = loaded.data.simulation ?? current.simulation;

    set({
      ui: nextUi,
      activeSystem: nextSystem,
      simulation: nextSimulation,
      recoveredFromStorageCorruption: false,
    });
    return true;
  },

  resetUI: () =>
    set((state) => {
      const ui = createInitialUiState();
      persistSnapshot(ui, state.activeSystem, state.simulation);
      return { ui };
    }),

  resetAll: () => {
    clearPersistedState();
    const defaultProject = createProjectFromPreset(DEFAULT_PRESET_ID);
    const ui = createInitialUiState();
    const activeSystem = hydrateSystemState(defaultProject, ui.displayDecimals);
    const simulation = createDefaultSimulationState();
    set({
      ui,
      activeSystem,
      simulation,
      recoveredFromStorageCorruption: false,
    });
  },
}));
