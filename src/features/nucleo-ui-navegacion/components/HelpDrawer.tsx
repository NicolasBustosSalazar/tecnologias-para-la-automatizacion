import { Suspense, lazy, useEffect, useState } from 'react';
import { subscribeHelpOpenRequest } from '../../../data/helpTopics';
import { useControlStore } from '../../../store/useControlStore';
import type { PendingHelpOpenRequest } from './HelpDrawerPanel';

const loadHelpDrawerPanel = () => import('./HelpDrawerPanel');
const LazyHelpDrawerPanel = lazy(loadHelpDrawerPanel);

/**
 * Botón flotante persistente en esquina inferior derecha + cargador diferido del panel
 * de ayuda contextual (RF-05, CU-04, RNF-03, RNF-04, AUD-F1-05, AUD-F1-08).
 * Abrir, navegar o cerrar el panel nunca modifica el estado del cálculo en curso.
 */
export function HelpDrawer() {
  const helpDrawerOpen = useControlStore((state) => state.ui.helpDrawerOpen);
  const setHelpDrawerOpen = useControlStore((state) => state.setHelpDrawerOpen);

  const [openRequest, setOpenRequest] = useState<PendingHelpOpenRequest | null>(null);

  useEffect(() => {
    return subscribeHelpOpenRequest((request) => {
      void loadHelpDrawerPanel();
      setOpenRequest((prev) => ({
        ...request,
        seq: (prev?.seq ?? 0) + 1,
      }));
    });
  }, []);

  const handlePrefetch = () => {
    void loadHelpDrawerPanel();
  };

  return (
    <>
      {/* Botón flotante persistente en la esquina inferior derecha (RF-05, AUD-F1-08) */}
      <button
        type="button"
        onClick={() => setHelpDrawerOpen(!helpDrawerOpen)}
        onMouseEnter={handlePrefetch}
        onFocus={handlePrefetch}
        aria-label={helpDrawerOpen ? 'Cerrar ayuda contextual' : 'Abrir ayuda contextual'}
        aria-expanded={helpDrawerOpen}
        aria-controls="contextual-help-drawer"
        className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-brand-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-lg transition-all hover:bg-[var(--color-brand-primary-hover)] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] sm:text-sm print:hidden"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-4 w-4 shrink-0"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span>Ayuda</span>
      </button>

      {helpDrawerOpen && (
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="fixed right-4 bottom-16 z-50 rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-3 py-2 text-xs font-medium text-[var(--on-surface-muted)] shadow-md print:hidden"
            >
              Cargando ayuda contextual…
            </div>
          }
        >
          <LazyHelpDrawerPanel
            openRequest={openRequest}
            onClose={() => setHelpDrawerOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
}
