import { AppHeader } from './features/nucleo-ui-navegacion/components/AppHeader';
import { LandingPage } from './features/nucleo-ui-navegacion/components/LandingPage';
import { ModeWorkspaceShell } from './features/nucleo-ui-navegacion/components/ModeWorkspaceShell';
import { useControlStore } from './store/useControlStore';

/**
 * Raíz de la aplicación SPA (RF-01, CU-01).
 * Conmuta entre Landing Page, Modo Académico y Modo Simulación sin recargar página.
 */
export function App() {
  const mode = useControlStore((state) => state.ui.mode);

  if (mode === 'landing') {
    return <LandingPage />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] text-[var(--on-surface)]">
      <AppHeader />
      <ModeWorkspaceShell />
    </div>
  );
}
