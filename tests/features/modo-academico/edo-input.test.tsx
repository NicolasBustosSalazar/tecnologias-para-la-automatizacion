import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../../src/App';
import { clearPersistedState } from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

async function openEdoTab(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
  const tablist = await screen.findByRole(
    'tablist',
    { name: /Modos de entrada de Álgebra de Bloques/i },
    { timeout: 5000 }
  );
  await user.click(within(tablist).getByRole('tab', { name: /Ecuación diferencial/i }));
}

describe('Entrada alternativa por EDO (RF-08, CU-06, SUP-03, SEC-01, SEC-04) — TC-MA03-04', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-MA03-04: resuelve EDO lineal paso a paso, carga P(s) manteniendo visibles los pasos y respeta SUP-03', async () => {
    const user = userEvent.setup();
    await openEdoTab(user);

    const edoInput = screen.getByLabelText(/Ecuación diferencial lineal/i);
    await user.clear(edoInput);
    await user.type(edoInput, "y'' + 2y' + 5y = 5r");

    // Vista previa LaTeX en vivo sin errores KaTeX
    const preview = screen.getByLabelText(/Vista previa LaTeX de la EDO/i);
    expect(preview.querySelector('.katex')).not.toBeNull();
    expect(preview.querySelectorAll('.katex-error')).toHaveLength(0);

    // Aplicar Transformada de Laplace y cargar P(s)
    await user.click(
      screen.getByRole('button', { name: /Aplicar Transformada de Laplace y cargar P\(s\)/i })
    );

    // 1) Store actualizado con P(s) = 5 / (s^2 + 2s + 5) en modo P_closed_loop (inputOrigin: 'edo')
    const active = useControlStore.getState().activeSystem;
    expect(active.inputOrigin).toBe('edo');
    expect(active.directInputMode).toBe('P_closed_loop');
    expect(active.P).toEqual({
      num: [{ constant: 5, kCoeff: 0 }],
      den: [
        { constant: 1, kCoeff: 0 },
        { constant: 2, kCoeff: 0 },
        { constant: 5, kCoeff: 0 },
      ],
      hasSymbolicK: false,
    });
    expect(active.radiography.closedLoopPEvaluated).toEqual({
      num: [5],
      den: [1, 2, 5],
    });

    // 2) Los 4 pasos pedagógicos de la EDO permanecen visibles en algebra-bloques (no se ocultan tras SUP-03)
    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de la EDO/i,
    });
    expect(stepsRegion).toHaveTextContent(/Paso 1 de 4/i);

    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));
    expect(stepsRegion).toHaveTextContent(/Transformada de Laplace término a término/i);
    expect(stepsRegion).toHaveTextContent(/Factor común de Y\(s\) y R\(s\)/i);
    expect(stepsRegion).toHaveTextContent(/Despeje de la función de transferencia P\(s\)/i);
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);

    // 3) Radiografía actualizada con P(s) y q(s), sin G(s)H(s) (RF-04, SUP-03)
    const radioSection = screen.getByRole('region', { name: /Radiografía del Sistema/i });
    expect(radioSection.querySelector('[data-radiography-card="closed-loop-p"]')).not.toBeNull();
    expect(radioSection.querySelector('[data-radiography-card="characteristic-poly"]')).not.toBeNull();
    expect(radioSection.querySelector('[data-radiography-card="open-loop-gh"]')).toBeNull();

    // 4) Bloqueos SUP-03 estrictos en sidebar: residuos-til, routh y transitoria habilitados; lugar-raices bloqueado
    const sidebar = screen.getByRole('complementary', { name: /Módulos del Modo Académico/i });
    expect(within(sidebar).getByRole('button', { name: /Residuos Gráficos/i })).not.toBeDisabled();
    expect(within(sidebar).getByRole('button', { name: /Estabilidad/i })).not.toBeDisabled();
    expect(
      within(sidebar).getByRole('button', { name: /Respuesta Transitoria/i })
    ).not.toBeDisabled();
    expect(within(sidebar).getByRole('button', { name: /Lugar de las Raíces/i })).toBeDisabled();
    expect(within(sidebar).getByRole('button', { name: /Modo Integrador/i })).toBeDisabled();

    // 5) También admite notación de Leibniz y permite volver a la pestaña de bloques para iniciar un nuevo diagrama
    await user.clear(edoInput);
    await user.type(edoInput, 'd^2y/dt^2 + 2 dy/dt + 5y = 5r');
    await user.click(
      screen.getByRole('button', { name: /Aplicar Transformada de Laplace y cargar P\(s\)/i })
    );
    expect(useControlStore.getState().activeSystem.radiography.closedLoopPEvaluated).toEqual({
      num: [5],
      den: [1, 2, 5],
    });

    const tablist = screen.getByRole('tablist', {
      name: /Modos de entrada de Álgebra de Bloques/i,
    });
    await user.click(within(tablist).getByRole('tab', { name: /Diagrama de bloques/i }));
    expect(
      screen.getByRole('region', { name: /Editor visual de diagramas de bloques/i })
    ).toBeInTheDocument();
  });

  it('TC-MA03-04b: rechaza EDO no lineal (y^2 + y = r), orden > 8 y payloads maliciosos sin mutar el estado global', async () => {
    const user = userEvent.setup();
    await openEdoTab(user);

    const snapshotBefore = structuredClone(useControlStore.getState().activeSystem);
    const edoInput = screen.getByLabelText(/Ecuación diferencial lineal/i);
    const submitBtn = screen.getByRole('button', {
      name: /Aplicar Transformada de Laplace y cargar P\(s\)/i,
    });

    // 1) No linealidad: y^2 + y = r
    await user.clear(edoInput);
    await user.type(edoInput, 'y^2 + y = r');
    expect(screen.getByRole('alert')).toHaveTextContent(/no lineal|potencias/i);
    await user.click(submitBtn);
    expect(useControlStore.getState().activeSystem).toEqual(snapshotBefore);

    // 2) Orden 9 (> 8): d^9y/dt^9 + y = r
    await user.clear(edoInput);
    await user.type(edoInput, 'd^9y/dt^9 + y = r');
    expect(screen.getByRole('alert')).toHaveTextContent(/máximo permitido/i);
    await user.click(submitBtn);
    expect(useControlStore.getState().activeSystem).toEqual(snapshotBefore);

    // 3) Payload malicioso SEC-01: eval(y) = r
    await user.clear(edoInput);
    await user.type(edoInput, 'eval(y) = r');
    expect(screen.getByRole('alert')).toHaveTextContent(/no permitido|eval/i);
    await user.click(submitBtn);
    expect(useControlStore.getState().activeSystem).toEqual(snapshotBefore);
  });
});
