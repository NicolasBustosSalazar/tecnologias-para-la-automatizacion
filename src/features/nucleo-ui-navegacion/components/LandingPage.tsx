import {
  AcademicModeIcon,
  ArrowRightIcon,
  BrandControlIcon,
  SimulationModeIcon,
} from '../../../components/icons/AppIcons';
import { KatexFormula } from '../../../components/math/KatexFormula';
import { useControlStore } from '../../../store/useControlStore';

/**
 * Pantalla inicial institucional (RF-01, RNF-03, RNF-04, CU-01).
 * Presenta el título oficial de la asignatura y las dos tarjetas interactivas principales.
 */
export function LandingPage() {
  const setMode = useControlStore((state) => state.setMode);

  return (
    <main className="flex min-h-screen flex-col justify-between bg-[var(--surface-canvas)] px-6 py-10 text-[var(--on-surface)] md:px-10 lg:px-16">
      <div className="mx-auto w-full max-w-5xl">
        <header className="text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--on-surface-muted)] shadow-xs">
            <BrandControlIcon className="h-4 w-4 text-[var(--color-brand-primary)]" />
            <span>Plataforma Web Interactiva · Entorno Universitario</span>
          </div>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[var(--on-surface)] md:text-4xl">
            Tecnologías para la Automatización (ex Teoría de Control)
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-[var(--on-surface-muted)]">
            Resolución analítica paso a paso con rigor de cátedra y simulación dinámica en tiempo
            real sobre sistemas físicos e industriales, conectados bajo un mismo modelo matemático.
          </p>

          <div className="mx-auto mt-6 inline-flex flex-wrap items-center justify-center gap-4 rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] px-5 py-3 shadow-xs">
            <KatexFormula
              ariaLabel="Función de transferencia de lazo cerrado P de s igual a G de s sobre uno más G de s por H de s"
              expression={String.raw`P(s) = \frac{Y(s)}{R(s)} = \frac{\textcolor{#2563eb}{G(s)}}{1 + \textcolor{#2563eb}{G(s)}H(s)}`}
            />
            <span className="hidden h-5 w-px bg-[var(--surface-outline-subtle)] sm:inline-block" aria-hidden="true" />
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-[var(--on-surface-muted)]">
              <span className="inline-flex items-center gap-1">
                <span className="font-bold text-[var(--ctrl-pole)]" aria-hidden="true">△</span>
                Polos
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="font-bold text-[var(--ctrl-zero)]" aria-hidden="true">○</span>
                Ceros
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="font-bold text-[var(--ctrl-input-pole)]" aria-hidden="true">×</span>
                Entrada 1/s
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-[var(--ctrl-gain)]" aria-hidden="true" />
                Ganancia K
              </span>
            </div>
          </div>
        </header>

        <section
          aria-label="Selección de modo de trabajo"
          className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2"
        >
          <button
            type="button"
            onClick={() => setMode('academic')}
            className="group flex flex-col justify-between rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-7 text-left shadow-xs transition-all hover:border-[var(--color-brand-primary)] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[var(--color-brand-primary)]">
                  <AcademicModeIcon className="h-7 w-7" />
                </div>
                <span className="rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-xs font-semibold text-[var(--on-surface-muted)]">
                  6 módulos guiados
                </span>
              </div>

              <h2 className="mt-5 text-xl font-semibold text-[var(--on-surface)] group-hover:text-[var(--color-brand-primary)]">
                Modo Académico / Aprendizaje
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--on-surface-muted)]">
                Resolución paso a paso y vista completa para Trabajos Prácticos siguiendo la
                notación y criterios exactos de la cátedra.
              </p>

              <ul className="mt-4 space-y-1.5 text-xs text-[var(--on-surface-muted)]">
                <li>• Álgebra de bloques, perturbaciones N(s) y entrada por EDO</li>
                <li>• Residuos gráficos, polos múltiples y Transformada Inversa (TIL)</li>
                <li>• Estabilidad Routh-Hurwitz, casos especiales y desplazamiento de eje</li>
                <li>• Lugar Geométrico de las Raíces (7 reglas), transitoria y diseño inverso</li>
              </ul>
            </div>

            <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-brand-primary)]">
              <span>Ingresar al Modo Académico</span>
              <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('simulation')}
            className="group flex flex-col justify-between rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-7 text-left shadow-xs transition-all hover:border-[var(--ctrl-temporal)] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ctrl-temporal)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-[var(--ctrl-temporal)]">
                  <SimulationModeIcon className="h-7 w-7" />
                </div>
                <span className="rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-xs font-semibold text-[var(--on-surface-muted)]">
                  Tiempo real + plano s
                </span>
              </div>

              <h2 className="mt-5 text-xl font-semibold text-[var(--on-surface)] group-hover:text-[var(--ctrl-temporal)]">
                Modo Aplicación / Simulación
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--on-surface-muted)]">
                Experimentación interactiva sobre controladores industriales y plantas físicas
                acopladas al plano complejo y a la curva temporal.
              </p>

              <ul className="mt-4 space-y-1.5 text-xs text-[var(--on-surface-muted)]">
                <li>• Estrategias ON/OFF, P, PI, PD y PID con efecto en el mini plano s</li>
                <li>• Escenario insignia: Aire Acondicionado Convencional vs. Inverter</li>
                <li>• Brazo robótico, estación de soldadura, explorador e intercambiador</li>
                <li>• Transferencia directa de plantas lineales al Modo Académico</li>
              </ul>
            </div>

            <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--ctrl-temporal)]">
              <span>Ingresar al Modo Simulación</span>
              <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        </section>
      </div>

      <footer className="mx-auto mt-10 w-full max-w-5xl border-t border-[var(--surface-outline-subtle)] pt-5 text-center text-xs text-[var(--on-surface-muted)]">
        Cálculo 100% local en navegador en doble precisión IEEE-754 · Sin registro ni envío de datos
        a servidores externos · Optimizado para escritorio y tablet (≥ 768 px).
      </footer>
    </main>
  );
}
