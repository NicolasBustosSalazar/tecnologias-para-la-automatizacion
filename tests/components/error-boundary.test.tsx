import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../../src/components/layout/ErrorBoundary';

function ExplodingChild({ shouldThrow }: { shouldThrow: () => boolean }) {
  if (shouldThrow()) {
    throw new Error('Fallo de render simulado');
  }
  return <p>Contenido recuperado correctamente</p>;
}

describe('ErrorBoundary global (AUD-F1-02, SEC-03, RF-04)', () => {
  it('captura errores inesperados de render y permite recuperación segura mediante onReset', async () => {
    const user = userEvent.setup();
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();

    let broken = true;
    render(
      <ErrorBoundary
        onReset={() => {
          broken = false;
          onReset();
        }}
      >
        <ExplodingChild shouldThrow={() => broken} />
      </ErrorBoundary>
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/error inesperado/i);
    expect(alert).toHaveTextContent(/Fallo de render simulado/i);

    await user.click(screen.getByRole('button', { name: /Restablecer proyecto seguro/i }));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Contenido recuperado correctamente')).toBeInTheDocument();

    consoleErrorSpy.mockRestore();
  });

  it('permite reintentar la vista actual sin borrar el proyecto cuando el fallo fue transitorio', async () => {
    const user = userEvent.setup();
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let broken = true;

    render(
      <ErrorBoundary>
        <ExplodingChild shouldThrow={() => broken} />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();

    broken = false;
    await user.click(screen.getByRole('button', { name: /Reintentar vista/i }));

    expect(screen.getByText('Contenido recuperado correctamente')).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });
});
