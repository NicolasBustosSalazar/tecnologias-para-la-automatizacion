import { Component, type ReactNode } from 'react';

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** Callback de recuperación segura (por ejemplo, restablecer el store a un estado válido). */
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

/**
 * Límite de errores global para la SPA (AUD-F1-02, SEC-03, RF-04).
 * Contiene fallos inesperados de renderizado y ofrece recuperación sin recargar
 * ni exponer datos sensibles en consola (OWASP A09).
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const rawMessage =
      error instanceof Error && error.message.trim().length > 0
        ? error.message.slice(0, 200)
        : 'Error inesperado al renderizar la vista actual.';
    return {
      hasError: true,
      errorMessage: rawMessage,
    };
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: null });
  };

  private handleSafeReset = (): void => {
    this.props.onReset?.();
    this.setState({ hasError: false, errorMessage: null });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--surface-canvas)] p-6 text-[var(--on-surface)]">
        <section
          role="alert"
          aria-label="Recuperación ante error de interfaz"
          className="w-full max-w-lg rounded-xl border border-red-200 bg-[var(--surface-card)] p-6 shadow-md"
        >
          <span className="inline-block rounded-md bg-red-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-700">
            Recuperación segura
          </span>
          <h1 className="mt-3 text-lg font-bold text-[var(--on-surface)]">
            Se produjo un error inesperado en la interfaz
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--on-surface-muted)]">
            La aplicación contuvo un error durante el renderizado para evitar la pérdida de acceso.
            Podés reintentar la vista actual o restablecer el proyecto al ejercicio inicial seguro.
          </p>
          {this.state.errorMessage && (
            <p className="mt-3 rounded-lg border border-red-100 bg-red-50/60 px-3 py-2 font-mono text-xs text-red-800">
              {this.state.errorMessage}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={this.handleRetry}
              className="rounded-lg border border-[var(--surface-outline)] bg-[var(--surface-card)] px-4 py-2 text-sm font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              Reintentar vista
            </button>
            <button
              type="button"
              onClick={this.handleSafeReset}
              className="rounded-lg bg-[var(--color-brand-primary)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)]"
            >
              Restablecer proyecto seguro
            </button>
          </div>
        </section>
      </main>
    );
  }
}
