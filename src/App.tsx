import { AppHeader } from './features/nucleo-ui-navegacion/components/AppHeader';
import { HelpDrawer } from './features/nucleo-ui-navegacion/components/HelpDrawer';
import { LandingPage } from './features/nucleo-ui-navegacion/components/LandingPage';
import { ModeWorkspaceShell } from './features/nucleo-ui-navegacion/components/ModeWorkspaceShell';
import { useControlStore } from './store/useControlStore';

/**
 * Raíz de la aplicación SPA (RF-01, RF-05, CU-01, CU-04).
 * Conmuta entre Landing Page, Modo Académico y Modo Simulación sin recargar página,
 * manteniendo disponible el widget flotante de ayuda contextual en todas las vistas.
 */
export function App() {
  const mode = useControlStore((state) => state.ui.mode);

  return (
    <>
      {mode === 'landing' ? (
        <LandingPage />
      ) : (
        <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] text-[var(--on-surface)]">
          <AppHeader />
          <ModeWorkspaceShell />
        </div>
      )}
      <HelpDrawer />
    </>
  );
}
