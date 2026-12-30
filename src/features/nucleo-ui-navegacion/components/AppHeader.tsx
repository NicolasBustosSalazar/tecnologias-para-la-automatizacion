import {
  BrandControlIcon,
  SidebarToggleIcon,
} from '../../../components/icons/AppIcons';
import { useControlStore } from '../../../store/useControlStore';
import { PresetMenu } from './PresetMenu';
import { ProjectIOControls } from './ProjectIOControls';

/**
 * Encabezado persistente (RF-01, RF-02, CU-01, CU-02, RNF-03, RNF-04).
 * Fila superior: identidad, conmutación de modo sin recarga y decimales UI.
 * Fila secundaria: título editable de proyecto, catálogo de 12 ejemplos y exportación .ctrlproj/SVG/PNG/PDF.
 */
export function AppHeader() {
  const mode = useControlStore((state) => state.ui.mode);
  const displayDecimals = useControlStore((state) => state.ui.displayDecimals);
  const sidebarCollapsed = useControlStore((state) => state.ui.sidebarCollapsed);
  const setMode = useControlStore((state) => state.setMode);
  const setDisplayDecimals = useControlStore((state) => state.setDisplayDecimals);
  const toggleSidebarCollapsed = useControlStore((state) => state.toggleSidebarCollapsed);

  return (
    <header
      role="banner"
      className="sticky top-0 z-20 shrink-0 border-b border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] shadow-xs print:hidden"
    >
      <div className="flex h-14 items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label="Alternar panel de módulos"
            aria-expanded={!sidebarCollapsed}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--surface-outline-subtle)] text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--on-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
          >
            <SidebarToggleIcon className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setMode('landing')}
            aria-label="Volver a la pantalla de inicio"
            className="flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-1 text-left transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)]"
          >
            <BrandControlIcon className="h-6 w-6 shrink-0 text-[var(--color-brand-primary)]" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight text-[var(--on-surface)]">
                Tecnologías para la Automatización
              </p>
              <p className="truncate text-[11px] leading-tight text-[var(--on-surface-muted)]">
                (ex Teoría de Control)
              </p>
            </div>
          </button>
        </div>

        <div
          role="group"
          aria-label="Selector de modo"
          className="inline-flex shrink-0 items-center rounded-lg border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] p-1"
        >
          <button
            type="button"
            aria-pressed={mode === 'academic'}
            onClick={() => setMode('academic')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors md:px-4 md:text-sm ${
              mode === 'academic'
                ? 'bg-[var(--surface-card)] text-[var(--color-brand-primary)] shadow-xs'
                : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
            }`}
          >
            Modo Académico
          </button>
          <button
            type="button"
            aria-pressed={mode === 'simulation'}
            onClick={() => setMode('simulation')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors md:px-4 md:text-sm ${
              mode === 'simulation'
                ? 'bg-[var(--surface-card)] text-[var(--ctrl-temporal)] shadow-xs'
                : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
            }`}
          >
            Modo Simulación
          </button>
        </div>
      </div>

      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-t border-[var(--surface-outline-subtle)] bg-[var(--surface-canvas)] px-4 py-1.5 md:px-6">
        <ProjectIOControls />
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[var(--on-surface-muted)]">Decimales UI:</span>
            <div
              role="group"
              aria-label="Precisión visual en interfaz"
              className="inline-flex rounded-md border border-[var(--surface-outline-subtle)] bg-[var(--surface-subtle)] p-0.5 text-xs"
            >
              {([2, 3] as const).map((digits) => (
                <button
                  key={digits}
                  type="button"
                  aria-pressed={displayDecimals === digits}
                  onClick={() => setDisplayDecimals(digits)}
                  className={`rounded px-2 py-0.5 font-medium transition-colors ${
                    displayDecimals === digits
                      ? 'bg-[var(--surface-card)] text-[var(--on-surface)] shadow-xs'
                      : 'text-[var(--on-surface-muted)] hover:text-[var(--on-surface)]'
                  }`}
                >
                  {digits}
                </button>
              ))}
            </div>
          </div>
          <PresetMenu />
        </div>
      </div>
    </header>
  );
}
