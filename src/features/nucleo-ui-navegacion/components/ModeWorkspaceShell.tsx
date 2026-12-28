import {
  StepViewContainer,
  type StepViewItem,
} from '../../../components/layout/StepViewContainer';
import { KatexFormula } from '../../../components/math/KatexFormula';
import {
  useControlStore,
  type AcademicModuleId,
  type SimulationModuleId,
} from '../../../store/useControlStore';

interface AcademicModuleMeta {
  id: AcademicModuleId;
  order: string;
  label: string;
  rfRef: string;
  description: string;
  sampleLatex: string;
}

interface SimulationModuleMeta {
  id: SimulationModuleId;
  order: string;
  label: string;
  rfRef: string;
  description: string;
  sampleLatex: string;
}

const ACADEMIC_MODULES: readonly AcademicModuleMeta[] = [
  {
    id: 'algebra-bloques',
    order: '01',
    label: 'Álgebra de Bloques y EDO',
    rfRef: 'RF-06 · RF-07 · RF-08',
    description:
      'Constructor nodal de bloques, reducción canónica paso a paso, superposición de perturbaciones N(s) y entrada por EDO.',
    sampleLatex: String.raw`P(s) = \frac{\textcolor{#2563eb}{G(s)}}{1 + \textcolor{#2563eb}{G(s)}H(s)}`,
  },
  {
    id: 'residuos-til',
    order: '02',
    label: 'Residuos Gráficos y TIL',
    rfRef: 'RF-09 · RF-10 · RF-11',
    description:
      'Factorización, completado de cuadrados, residuos geométricos, polos reales múltiples (TP4) y respuesta temporal y(t).',
    sampleLatex: String.raw`Y(s) = P(s) \cdot \frac{1}{s} \;\Rightarrow\; y(t)`,
  },
  {
    id: 'estabilidad-routh',
    order: '03',
    label: 'Estabilidad (Routh-Hurwitz)',
    rfRef: 'RF-12 · RF-13 · RF-14 · RF-15',
    description:
      'Condiciones necesarias, tabla de Routh paramétrica en K, casos especiales (ε y fila de ceros) y desplazamiento de eje.',
    sampleLatex: String.raw`\textcolor{#b45309}{q(s) = a_n s^n + \dots + a_0 = 0}`,
  },
  {
    id: 'lugar-raices',
    order: '04',
    label: 'Lugar de las Raíces',
    rfRef: 'RF-16 · RF-17 · RF-18 · RF-19 · RF-20',
    description:
      'Trazado interactivo y reversible de las 7 reglas de cátedra para grado 2 y grado n ≥ 3 con deslizador sincronizado de K.',
    sampleLatex: String.raw`\textcolor{#0e7490}{\sigma_a} = \frac{\sum \operatorname{Re}(p_i) - \sum \operatorname{Re}(z_j)}{n - m}`,
  },
  {
    id: 'respuesta-transitoria',
    order: '05',
    label: 'Respuesta Transitoria',
    rfRef: 'RF-21 · RF-22 · RF-23 · RF-24',
    description:
      'Parámetros de 2.º orden (Pitágoras e igualación), métricas referidas a y(∞), política de polos dominantes y diseño inverso.',
    sampleLatex: String.raw`\textcolor{#0f766e}{S_p} = e^{-\frac{\zeta \pi}{\sqrt{1-\zeta^2}}}, \quad \textcolor{#0f766e}{t_r} = \frac{t_c}{2}`,
  },
  {
    id: 'modo-integrador',
    order: '06',
    label: 'Modo Integrador (TP8)',
    rfRef: 'RF-25',
    description:
      'Flujo continuo sobre un mismo ejercicio encadenando Bloques, Radiografía, Routh, LGR, Transitoria y Diseño Inverso.',
    sampleLatex: String.raw`G(s) = \frac{\textcolor{#2563eb}{3K}}{s^2 + 8s + 2}, \quad H(s) = \frac{1}{3}`,
  },
];

const SIMULATION_MODULES: readonly SimulationModuleMeta[] = [
  {
    id: 'estrategias-control',
    order: '01',
    label: 'Estrategias de Control',
    rfRef: 'RF-26 · RF-27',
    description:
      'Calculadoras y simuladores de control ON/OFF, P, PI, PD y PID sobre planta térmica estándar vinculados al mini plano s.',
    sampleLatex: String.raw`C(s) = \textcolor{#2563eb}{K_p}\left(1 + \frac{1}{T_i s} + T_d s\right)`,
  },
  {
    id: 'escenarios-fisicos',
    order: '02',
    label: 'Escenarios Físicos e Industriales',
    rfRef: 'RF-28 · RF-29 · RF-30',
    description:
      'Aire Acondicionado Convencional vs. Inverter, brazo robótico, estación de soldadura, explorador, intercambiador y cinta.',
    sampleLatex: String.raw`\tau \frac{dT}{dt} + (T - T_{\text{amb}}) = -K_q \cdot u(t)`,
  },
];

function buildPreviewSteps(mod: AcademicModuleMeta): StepViewItem[] {
  return [
    {
      id: `${mod.id}-step-1`,
      title: 'Ingreso o carga de modelo del sistema',
      summary: 'Módulos 2 a 4 habilitarán el catálogo de 12 ejercicios, el parser seguro y la Radiografía.',
      content: (
        <div className="rounded-lg bg-[var(--surface-subtle)] p-4">
          <KatexFormula displayMode expression={mod.sampleLatex} />
        </div>
      ),
    },
    {
      id: `${mod.id}-step-2`,
      title: 'Resolución paso a paso según reglas de cátedra',
      summary: `Alcance normativo asignado: ${mod.rfRef}.`,
      content: (
        <p className="text-sm text-[var(--on-surface-muted)]">
          Este módulo renderizará cada transformación algebraica y gráfica de manera progresiva y
          reversible respetando las convenciones de la Sección 2 del SRS.
        </p>
      ),
    },
  ];
}

/**
 * Contenedor principal de los modos Académico y Simulación (RF-01, RF-03, RNF-03, RNF-04).
 * En Módulos 3–5 se conectarán el catálogo, ingreso directo, Radiografía y panel de ayuda.
 */
export function ModeWorkspaceShell() {
  const mode = useControlStore((state) => state.ui.mode);
  const activeModule = useControlStore((state) => state.ui.activeModule);
  const activeSimulationModule = useControlStore((state) => state.ui.activeSimulationModule);
  const showAllSteps = useControlStore((state) => state.ui.showAllSteps);
  const sidebarCollapsed = useControlStore((state) => state.ui.sidebarCollapsed);
  const setActiveModule = useControlStore((state) => state.setActiveModule);
  const setActiveSimulationModule = useControlStore((state) => state.setActiveSimulationModule);
  const toggleShowAllSteps = useControlStore((state) => state.toggleShowAllSteps);

  const isAcademic = mode === 'academic';
  const currentAcademic =
    ACADEMIC_MODULES.find((m) => m.id === activeModule) ?? ACADEMIC_MODULES[0];
  const currentSimulation =
    SIMULATION_MODULES.find((m) => m.id === activeSimulationModule) ?? SIMULATION_MODULES[0];

  return (
    <div className="flex flex-1 bg-[var(--surface-canvas)]">
      {!sidebarCollapsed && (
        <aside
          aria-label={isAcademic ? 'Módulos del Modo Académico' : 'Módulos del Modo Simulación'}
          className="w-64 shrink-0 border-r border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4"
        >
          <p className="px-2 text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
            {isAcademic ? 'Modo Académico' : 'Modo Simulación'}
          </p>

          <nav className="mt-3 space-y-1">
            {isAcademic
              ? ACADEMIC_MODULES.map((mod) => {
                  const isActive = mod.id === activeModule;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setActiveModule(mod.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                        isActive
                          ? 'bg-blue-50 font-semibold text-[var(--color-brand-primary)]'
                          : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)]'
                      }`}
                    >
                      <span className="mt-0.5 font-mono text-xs opacity-75">{mod.order}</span>
                      <span className="leading-snug">{mod.label}</span>
                    </button>
                  );
                })
              : SIMULATION_MODULES.map((mod) => {
                  const isActive = mod.id === activeSimulationModule;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setActiveSimulationModule(mod.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                        isActive
                          ? 'bg-teal-50 font-semibold text-[var(--ctrl-temporal)]'
                          : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)]'
                      }`}
                    >
                      <span className="mt-0.5 font-mono text-xs opacity-75">{mod.order}</span>
                      <span className="leading-snug">{mod.label}</span>
                    </button>
                  );
                })}
          </nav>
        </aside>
      )}

      <main className="min-w-0 flex-1 p-6 md:p-8">
        <div className="mx-auto max-w-4xl space-y-6">
          {isAcademic && currentAcademic ? (
            <>
              <section
                aria-label={currentAcademic.label}
                className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[var(--color-brand-primary)]">
                    {currentAcademic.rfRef}
                  </span>
                  <span className="font-mono text-xs text-[var(--on-surface-muted)]">
                    modulo/{currentAcademic.id}
                  </span>
                </div>
                <h1 className="mt-3 text-2xl font-bold text-[var(--on-surface)]">
                  {currentAcademic.label}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[var(--on-surface-muted)]">
                  {currentAcademic.description}
                </p>
              </section>

              <StepViewContainer
                key={currentAcademic.id}
                steps={buildPreviewSteps(currentAcademic)}
                showAllSteps={showAllSteps}
                onToggleShowAllSteps={toggleShowAllSteps}
              />
            </>
          ) : (
            currentSimulation && (
              <section className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-[var(--ctrl-temporal)]">
                    {currentSimulation.rfRef}
                  </span>
                  <span className="font-mono text-xs text-[var(--on-surface-muted)]">
                    modulo/{currentSimulation.id}
                  </span>
                </div>
                <h1 className="mt-3 text-2xl font-bold text-[var(--on-surface)]">
                  {currentSimulation.label}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[var(--on-surface-muted)]">
                  {currentSimulation.description}
                </p>
                <div className="mt-5 rounded-lg bg-[var(--surface-subtle)] p-4">
                  <KatexFormula displayMode expression={currentSimulation.sampleLatex} />
                </div>
              </section>
            )
          )}
        </div>
      </main>
    </div>
  );
}
