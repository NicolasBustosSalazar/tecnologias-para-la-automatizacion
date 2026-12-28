import { create } from 'zustand';

export type AppMode = 'landing' | 'academic' | 'simulation';

export type AcademicModuleId =
  | 'algebra-bloques'
  | 'residuos-til'
  | 'estabilidad-routh'
  | 'lugar-raices'
  | 'respuesta-transitoria'
  | 'modo-integrador';

export type SimulationModuleId = 'estrategias-control' | 'escenarios-fisicos';

/**
 * Estado de interfaz conforme a docs/diseno/modelo-de-datos-y-contratos-internos.md (v1.0.0).
 * En el Módulo 3 se ampliará este único store con activeSystem y simulation (RF-02).
 */
export interface UIState {
  mode: AppMode;
  activeModule: AcademicModuleId;
  activeSimulationModule: SimulationModuleId;
  showAllSteps: boolean;
  helpDrawerOpen: boolean;
  displayDecimals: 2 | 3;
  sidebarCollapsed: boolean;
}

export interface ControlStoreState {
  ui: UIState;
  setMode: (mode: AppMode) => void;
  setActiveModule: (moduleId: AcademicModuleId) => void;
  setActiveSimulationModule: (moduleId: SimulationModuleId) => void;
  setShowAllSteps: (showAll: boolean) => void;
  toggleShowAllSteps: () => void;
  setHelpDrawerOpen: (open: boolean) => void;
  setDisplayDecimals: (decimals: 2 | 3) => void;
  toggleSidebarCollapsed: () => void;
  resetUI: () => void;
}

const INITIAL_UI_STATE: UIState = {
  mode: 'landing',
  activeModule: 'algebra-bloques',
  activeSimulationModule: 'escenarios-fisicos',
  showAllSteps: false,
  helpDrawerOpen: false,
  displayDecimals: 2,
  sidebarCollapsed: false,
};

export const useControlStore = create<ControlStoreState>()((set) => ({
  ui: { ...INITIAL_UI_STATE },

  setMode: (mode) =>
    set((state) => ({
      ui: { ...state.ui, mode },
    })),

  setActiveModule: (activeModule) =>
    set((state) => ({
      ui: { ...state.ui, activeModule },
    })),

  setActiveSimulationModule: (activeSimulationModule) =>
    set((state) => ({
      ui: { ...state.ui, activeSimulationModule },
    })),

  setShowAllSteps: (showAllSteps) =>
    set((state) => ({
      ui: { ...state.ui, showAllSteps },
    })),

  toggleShowAllSteps: () =>
    set((state) => ({
      ui: { ...state.ui, showAllSteps: !state.ui.showAllSteps },
    })),

  setHelpDrawerOpen: (helpDrawerOpen) =>
    set((state) => ({
      ui: { ...state.ui, helpDrawerOpen },
    })),

  setDisplayDecimals: (displayDecimals) =>
    set((state) => ({
      ui: { ...state.ui, displayDecimals },
    })),

  toggleSidebarCollapsed: () =>
    set((state) => ({
      ui: { ...state.ui, sidebarCollapsed: !state.ui.sidebarCollapsed },
    })),

  resetUI: () =>
    set(() => ({
      ui: { ...INITIAL_UI_STATE },
    })),
}));
