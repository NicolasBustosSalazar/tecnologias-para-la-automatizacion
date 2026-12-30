import { Suspense, lazy, useEffect, useState } from 'react';
import {
  ChartLegendBar,
  type ChartLegendVariant,
} from '../../../components/charts/ChartLegendBar';
import { HelpTrigger } from '../../../components/help/HelpTrigger';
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
import { DirectInputPanel } from './DirectInputPanel';
import { SystemRadiographyPanel } from './SystemRadiographyPanel';

const LazyAlgebraBloquesModule = lazy(
  () => import('../../modo-academico/algebra-bloques/AlgebraBloquesModule')
);
const LazyResiduosTilModule = lazy(
  () => import('../../modo-academico/residuos-til/ResiduosTilModule')
);
const LazyEstabilidadRouthModule = lazy(
  () => import('../../modo-academico/estabilidad-routh/EstabilidadRouthModule')
);
const LazyLugarRaicesModule = lazy(
  () => import('../../modo-academico/lugar-raices/LugarRaicesModule')
);
const LazyRespuestaTransitoriaModule = lazy(
  () => import('../../modo-academico/respuesta-transitoria/RespuestaTransitoriaModule')
);

interface AcademicModuleMeta {
  id: AcademicModuleId;
  order: string;
  label: string;
  rfRef: string;
  description: string;
  sampleLatex: string;
  helpTopicId: string;
  legendVariant?: ChartLegendVariant;
}

interface SimulationModuleMeta {
  id: SimulationModuleId;
  order: string;
  label: string;
  rfRef: string;
  description: string;
  sampleLatex: string;
  helpTopicId: string;
  legendVariant: ChartLegendVariant;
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
    helpTopicId: 'lazo-cerrado',
  },
  {
    id: 'residuos-til',
    order: '02',
    label: 'Residuos Gráficos y TIL',
    rfRef: 'RF-09 · RF-10 · RF-11',
    description:
      'Factorización, completado de cuadrados, residuos geométricos, polos reales múltiples (TP4) y respuesta temporal y(t).',
    sampleLatex: String.raw`Y(s) = P(s) \cdot \frac{1}{s} \;\Rightarrow\; y(t)`,
    helpTopicId: 'residuos-til',
    legendVariant: 'both',
  },
  {
    id: 'estabilidad-routh',
    order: '03',
    label: 'Estabilidad (Routh-Hurwitz)',
    rfRef: 'RF-12 · RF-13 · RF-14 · RF-15',
    description:
      'Condiciones necesarias, tabla de Routh paramétrica en K, casos especiales (ε y fila de ceros) y desplazamiento de eje.',
    sampleLatex: String.raw`\textcolor{#b45309}{q(s) = a_n s^n + \dots + a_0 = 0}`,
    helpTopicId: 'routh-hurwitz',
    legendVariant: 's-plane',
  },
  {
    id: 'lugar-raices',
    order: '04',
    label: 'Lugar de las Raíces',
    rfRef: 'RF-16 · RF-17 · RF-18 · RF-19 · RF-20',
    description:
      'Trazado interactivo y reversible de las 7 reglas de cátedra para grado 2 y grado n ≥ 3 con deslizador sincronizado de K.',
    sampleLatex: String.raw`\textcolor{#0e7490}{\sigma_a} = \frac{\sum \operatorname{Re}(p_i) - \sum \operatorname{Re}(z_j)}{n - m}`,
    helpTopicId: 'lgr-7-reglas',
    legendVariant: 'both',
  },
  {
    id: 'respuesta-transitoria',
    order: '05',
    label: 'Respuesta Transitoria',
    rfRef: 'RF-21 · RF-22 · RF-23 · RF-24',
    description:
      'Parámetros de 2.º orden (Pitágoras e igualación), métricas referidas a y(∞), política de polos dominantes y diseño inverso.',
    sampleLatex: String.raw`\textcolor{#0f766e}{S_p} = e^{-\frac{\zeta \pi}{\sqrt{1-\zeta^2}}}, \quad \textcolor{#0f766e}{t_r} = \frac{t_c}{2}`,
    helpTopicId: 'tiempos-transitorios',
    legendVariant: 'time-response',
  },
  {
    id: 'modo-integrador',
    order: '06',
    label: 'Modo Integrador (TP8)',
    rfRef: 'RF-25',
    description:
      'Flujo continuo sobre un mismo ejercicio encadenando Bloques, Radiografía, Routh, LGR, Transitoria y Diseño Inverso.',
    sampleLatex: String.raw`G(s) = \frac{\textcolor{#2563eb}{3K}}{s^2 + 8s + 2}, \quad H(s) = \frac{1}{3}`,
    helpTopicId: 'modo-integrador',
    legendVariant: 'both',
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
    helpTopicId: 'estrategias-control',
    legendVariant: 'both',
  },
  {
    id: 'escenarios-fisicos',
    order: '02',
    label: 'Escenarios Físicos e Industriales',
    rfRef: 'RF-28 · RF-29 · RF-30',
    description:
      'Aire Acondicionado Convencional vs. Inverter, brazo robótico, estación de soldadura, explorador, intercambiador y cinta.',
    sampleLatex: String.raw`\tau \frac{dT}{dt} + (T - T_{\text{amb}}) = -K_q \cdot u(t)`,
    helpTopicId: 'escenarios-fisicos',
    legendVariant: 'both',
  },
];

function buildPreviewSteps(mod: AcademicModuleMeta): StepViewItem[] {
  return [
    {
      id: `${mod.id}-step-1`,
      title: 'Ingreso o carga de modelo del sistema',
      summary:
        'Utilizá el catálogo de 12 ejercicios en el encabezado o el panel de ingreso directo (RF-31) para definir el sistema activo.',
      content: (
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2 rounded-lg bg-[var(--surface-subtle)] p-4">
            <div className="min-w-0 flex-1 overflow-x-auto">
              <KatexFormula displayMode expression={mod.sampleLatex} />
            </div>
            <HelpTrigger topicId={mod.helpTopicId} align="right" />
          </div>
          {mod.legendVariant && <ChartLegendBar variant={mod.legendVariant} />}
        </div>
      ),
    },
    {
      id: `${mod.id}-step-2`,
      title: 'Resolución paso a paso según reglas de cátedra',
      summary: `Alcance normativo asignado: ${mod.rfRef}.`,
      content: (
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-[var(--on-surface-muted)]">
            Este módulo renderizará cada transformación algebraica y gráfica de manera progresiva y
            reversible respetando las convenciones de la Sección 2 del SRS.
          </p>
          <HelpTrigger topicId="ingreso-directo" align="right" />
        </div>
      ),
    },
  ];
}

/**
 * Contenedor principal de los modos Académico y Simulación (RF-01, RF-03, RF-04, RF-31, SUP-03, RNF-03, RNF-04).
 * En Modo Académico integra el ingreso directo, la Radiografía del Sistema (fija al cierre de
 * algebra-bloques y colapsable en la cabecera de los demás módulos) y el bloqueo informativo de módulos incompatibles.
 */
export function ModeWorkspaceShell() {
  const mode = useControlStore((state) => state.ui.mode);
  const activeModule = useControlStore((state) => state.ui.activeModule);
  const activeSimulationModule = useControlStore((state) => state.ui.activeSimulationModule);
  const showAllSteps = useControlStore((state) => state.ui.showAllSteps);
  const sidebarCollapsed = useControlStore((state) => state.ui.sidebarCollapsed);
  const projectId = useControlStore((state) => state.activeSystem.projectId);
  const projectName = useControlStore((state) => state.activeSystem.projectName);
  const inputOrigin = useControlStore((state) => state.activeSystem.inputOrigin);
  const availableModules = useControlStore(
    (state) => state.activeSystem.radiography.availableModules
  );
  const setActiveModule = useControlStore((state) => state.setActiveModule);
  const setActiveSimulationModule = useControlStore((state) => state.setActiveSimulationModule);
  const setSidebarCollapsed = useControlStore((state) => state.setSidebarCollapsed);
  const toggleShowAllSteps = useControlStore((state) => state.toggleShowAllSteps);
  const [allowBlocksOverrideKey, setAllowBlocksOverrideKey] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(max-width: 1023px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      setSidebarCollapsed(event.matches);
    };
    mediaQuery.addEventListener('change', handleViewportChange);
    return () => {
      mediaQuery.removeEventListener('change', handleViewportChange);
    };
  }, [setSidebarCollapsed]);

  useEffect(() => {
    if (sidebarCollapsed || typeof window === 'undefined' || window.innerWidth >= 1024) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarCollapsed(true);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarCollapsed, setSidebarCollapsed]);

  const handleSelectAcademicModule = (moduleId: AcademicModuleId) => {
    setActiveModule(moduleId);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarCollapsed(true);
    }
  };

  const handleSelectSimulationModule = (moduleId: SimulationModuleId) => {
    setActiveSimulationModule(moduleId);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarCollapsed(true);
    }
  };

  const isAcademic = mode === 'academic';
  const currentAcademic =
    ACADEMIC_MODULES.find((m) => m.id === activeModule) ?? ACADEMIC_MODULES[0]!;
  const currentSimulation =
    SIMULATION_MODULES.find((m) => m.id === activeSimulationModule) ?? SIMULATION_MODULES[0]!;
  const currentAvailability = availableModules[currentAcademic.id];
  const isBlocksModule = currentAcademic.id === 'algebra-bloques';
  const isResiduosModule = currentAcademic.id === 'residuos-til';
  const isRouthModule = currentAcademic.id === 'estabilidad-routh';
  const isLugarRaicesModule = currentAcademic.id === 'lugar-raices';
  const isTransitoriaModule = currentAcademic.id === 'respuesta-transitoria';
  const blocksWorkspaceKey = `${projectId}:${inputOrigin}`;
  const shouldRenderBlocksWorkspace =
    isBlocksModule &&
    (currentAvailability.enabled ||
      inputOrigin === 'edo' ||
      inputOrigin === 'blocks' ||
      allowBlocksOverrideKey === blocksWorkspaceKey);
  const enabledAcademicModules = ACADEMIC_MODULES.filter(
    (mod) => availableModules[mod.id].enabled
  );
  const disabledReasons = ACADEMIC_MODULES.filter((mod) => !availableModules[mod.id].enabled)
    .map((mod) => availableModules[mod.id].reason)
    .filter((reason): reason is string => Boolean(reason));
  const sharedDisabledReason =
    disabledReasons.length > 1 && new Set(disabledReasons).size === 1 ? disabledReasons[0] : null;

  return (
    <div className="flex flex-1 bg-[var(--surface-canvas)]">
      {!sidebarCollapsed && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setSidebarCollapsed(true)}
            className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px] lg:hidden print:hidden"
          />
          <aside
            aria-label={isAcademic ? 'Módulos del Modo Académico' : 'Módulos del Modo Simulación'}
            className="fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] overflow-y-auto border-r border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-4 shadow-2xl lg:sticky lg:top-[6.5rem] lg:z-10 lg:max-h-[calc(100vh-6.5rem)] lg:w-64 lg:shrink-0 lg:self-start lg:shadow-none print:hidden"
          >
            <div className="flex items-center justify-between gap-2 px-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-muted)]">
                {isAcademic ? 'Modo Académico' : 'Modo Simulación'}
              </p>
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                aria-label="Cerrar panel de módulos"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--surface-outline-subtle)] text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)] lg:hidden"
              >
                ×
              </button>
            </div>

            <nav className="mt-3 space-y-1">
              {isAcademic
                ? ACADEMIC_MODULES.map((mod) => {
                    const isActive = mod.id === activeModule;
                    const availability = availableModules[mod.id];
                    const isEnabled = availability.enabled;
                    return (
                      <div key={mod.id} className="space-y-0.5">
                        <button
                          type="button"
                          disabled={!isEnabled}
                          onClick={() => handleSelectAcademicModule(mod.id)}
                          aria-current={isActive && isEnabled ? 'page' : undefined}
                          title={!isEnabled ? availability.reason : undefined}
                          className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                            !isEnabled
                              ? 'cursor-not-allowed bg-[var(--surface-canvas)] text-[var(--on-surface-muted)] opacity-60'
                              : isActive
                                ? 'bg-blue-50 font-semibold text-[var(--color-brand-primary)]'
                                : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)]'
                          }`}
                        >
                          <span className="mt-0.5 font-mono text-xs opacity-75">{mod.order}</span>
                          <span className="flex-1 leading-snug">{mod.label}</span>
                          {!isEnabled && (
                            <span className="mt-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
                              No disp.
                            </span>
                          )}
                        </button>
                        {!isEnabled && availability.reason && !sharedDisabledReason && (
                          <p className="px-2.5 pb-1 text-[11px] leading-snug text-amber-900/80">
                            {availability.reason}
                          </p>
                        )}
                      </div>
                    );
                  })
                : SIMULATION_MODULES.map((mod) => {
                    const isActive = mod.id === activeSimulationModule;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => handleSelectSimulationModule(mod.id)}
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

            {isAcademic && sharedDisabledReason && (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] leading-snug text-amber-900">
                {sharedDisabledReason}
              </p>
            )}
          </aside>
        </>
      )}

      <main className="min-w-0 flex-1 px-4 pt-4 pb-24 sm:px-6 sm:pt-6 sm:pb-24 md:pr-28 lg:pl-8 lg:pr-32 lg:pt-8 print:p-0">
        <div
          className={`mx-auto ${
            isAcademic &&
            (isLugarRaicesModule || isTransitoriaModule) &&
            currentAvailability.enabled
              ? 'max-w-6xl'
              : 'max-w-4xl'
          } space-y-6`}
        >
          <div className="hidden border-b border-slate-300 pb-3 print:block">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Tecnologías para la Automatización (ex Teoría de Control)
            </p>
            <p className="mt-0.5 text-base font-bold text-black">{projectName}</p>
          </div>
          {isAcademic ? (
            <>
              {/* RF-04: barra colapsable en cabecera de Routh, LGR, Transitoria y demás módulos */}
              {!isBlocksModule && (
                <SystemRadiographyPanel
                  key={`radio-header-${currentAcademic.id}`}
                  collapsible
                  defaultCollapsed={false}
                />
              )}

              <section
                aria-label={currentAcademic.label}
                className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[var(--color-brand-primary)]">
                    {currentAcademic.rfRef}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[var(--on-surface-muted)]">
                      modulo/{currentAcademic.id}
                    </span>
                    <HelpTrigger topicId={currentAcademic.helpTopicId} align="right" />
                  </div>
                </div>
                <h1 className="mt-3 text-2xl font-bold text-[var(--on-surface)]">
                  {currentAcademic.label}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[var(--on-surface-muted)]">
                  {currentAcademic.description}
                </p>
              </section>

              {/* RF-31: panel de ingreso directo accesible en todo el Modo Académico */}
              <DirectInputPanel />

              {shouldRenderBlocksWorkspace ? (
                <Suspense
                  fallback={
                    <section
                      role="status"
                      aria-live="polite"
                      className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 text-sm text-[var(--on-surface-muted)]"
                    >
                      Cargando módulo de Álgebra de Bloques y EDO…
                    </section>
                  }
                >
                  <LazyAlgebraBloquesModule />
                </Suspense>
              ) : isResiduosModule && currentAvailability.enabled ? (
                <Suspense
                  fallback={
                    <section
                      role="status"
                      aria-live="polite"
                      className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 text-sm text-[var(--on-surface-muted)]"
                    >
                      Cargando módulo de Residuos Gráficos y TIL…
                    </section>
                  }
                >
                  <LazyResiduosTilModule />
                </Suspense>
              ) : isRouthModule && currentAvailability.enabled ? (
                <Suspense
                  fallback={
                    <section
                      role="status"
                      aria-live="polite"
                      className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 text-sm text-[var(--on-surface-muted)]"
                    >
                      Cargando módulo de Estabilidad (Routh-Hurwitz)…
                    </section>
                  }
                >
                  <LazyEstabilidadRouthModule />
                </Suspense>
              ) : isLugarRaicesModule && currentAvailability.enabled ? (
                <Suspense
                  fallback={
                    <section
                      role="status"
                      aria-live="polite"
                      className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 text-sm text-[var(--on-surface-muted)]"
                    >
                      Cargando módulo de Lugar Geométrico de las Raíces…
                    </section>
                  }
                >
                  <LazyLugarRaicesModule />
                </Suspense>
              ) : isTransitoriaModule && currentAvailability.enabled ? (
                <Suspense
                  fallback={
                    <section
                      role="status"
                      aria-live="polite"
                      className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 text-sm text-[var(--on-surface-muted)]"
                    >
                      Cargando módulo de Respuesta Transitoria y Diseño Inverso…
                    </section>
                  }
                >
                  <LazyRespuestaTransitoriaModule />
                </Suspense>
              ) : currentAvailability.enabled ? (
                <StepViewContainer
                  key={currentAcademic.id}
                  steps={buildPreviewSteps(currentAcademic)}
                  showAllSteps={showAllSteps}
                  onToggleShowAllSteps={toggleShowAllSteps}
                />
              ) : (
                <section
                  aria-label="Módulo no disponible para el modo actual"
                  className="rounded-xl border border-amber-300 bg-amber-50/70 p-5 shadow-xs"
                >
                  <p className="text-sm font-semibold text-amber-950">
                    Módulo deshabilitado para el sistema ingresado (SUP-03)
                  </p>
                  <p className="mt-1 text-sm text-amber-900">
                    {currentAvailability.reason ??
                      'Este módulo requiere datos no provistos en el modo de ingreso actual.'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {enabledAcademicModules.map((mod) => (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => setActiveModule(mod.id)}
                        className="rounded-lg border border-amber-400 bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100"
                      >
                        Ir a {mod.label}
                      </button>
                    ))}
                    {isBlocksModule && (
                      <button
                        type="button"
                        onClick={() => setAllowBlocksOverrideKey(blocksWorkspaceKey)}
                        className="rounded-lg border border-[var(--color-brand-primary)] bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[var(--color-brand-primary)] transition-colors hover:bg-blue-100"
                      >
                        Iniciar nuevo diagrama o EDO
                      </button>
                    )}
                  </div>
                </section>
              )}

              {/* RF-04: panel fijo al cierre de algebra-bloques */}
              {isBlocksModule && (
                <SystemRadiographyPanel key="radio-fixed-algebra-bloques" collapsible={false} />
              )}
            </>
          ) : (
            <section className="rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-[var(--ctrl-temporal)]">
                  {currentSimulation.rfRef}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[var(--on-surface-muted)]">
                    modulo/{currentSimulation.id}
                  </span>
                  <HelpTrigger topicId={currentSimulation.helpTopicId} align="right" />
                </div>
              </div>
              <h1 className="mt-3 text-2xl font-bold text-[var(--on-surface)]">
                {currentSimulation.label}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--on-surface-muted)]">
                {currentSimulation.description}
              </p>
              <div className="mt-5 space-y-3">
                <div className="overflow-x-auto rounded-lg bg-[var(--surface-subtle)] p-4">
                  <KatexFormula displayMode expression={currentSimulation.sampleLatex} />
                </div>
                <ChartLegendBar variant={currentSimulation.legendVariant} />
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
