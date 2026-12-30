import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../../src/App';
import { clearPersistedState, loadPersistedState } from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

async function openAlgebraBloques(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
  // Esperar resolución del módulo cargado vía React.lazy (timeout ampliado para carga inicial bajo cobertura)
  await screen.findByRole(
    'tablist',
    { name: /Modos de entrada de Álgebra de Bloques/i },
    { timeout: 5000 }
  );
}

describe('Álgebra de Bloques UI (RF-06, RF-07, RF-03, RF-04, CU-05) — TC-MA03-01..TC-MA03-03', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-MA03-01: carga preset TP3-Ej8, reduce paso a paso reproduciendo CT-01 y actualiza SystemRadiographyPanel', async () => {
    const user = userEvent.setup();
    await openAlgebraBloques(user);

    // Cargar preset TP3-Ej8 desde el catálogo del Header
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP3-Ej8/i }));

    const canvasRegion = screen.getByRole('region', {
      name: /Editor visual de diagramas de bloques/i,
    });
    expect(canvasRegion).toBeInTheDocument();
    const flowCanvas = within(canvasRegion).getByTestId('rf__wrapper');
    expect(within(flowCanvas).getByText('H1(s)')).toBeInTheDocument();
    expect(within(flowCanvas).getByText('H2(s)')).toBeInTheDocument();
    expect(canvasRegion.querySelectorAll('.katex-error')).toHaveLength(0);

    // Ejecutar reducción canónica
    await user.click(screen.getByRole('button', { name: /Reducir diagrama/i }));

    const stepsRegion = screen.getByRole('region', {
      name: /Pasos de reducción canónica/i,
    });
    expect(stepsRegion).toHaveTextContent(/Paso 1 de/i);
    expect(stepsRegion).toHaveTextContent(/Reducción canónica/i);

    // Alternar "Ver todo desarrollado" (RF-03) y verificar todos los pasos intermedios sin .katex-error
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));
    expect(stepsRegion).toHaveTextContent(/Vista completa/i);
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);

    // Verificar resultado CT-01 exacto en el estado global y en SystemRadiographyPanel
    const active = useControlStore.getState().activeSystem;
    expect(active.inputOrigin).toBe('blocks');
    expect(active.radiography.closedLoopP?.num).toEqual([{ constant: 0, kCoeff: 1 }]);
    expect(active.radiography.closedLoopP?.den).toEqual([
      { constant: 1, kCoeff: 1 },
      { constant: 1, kCoeff: 0.1 },
    ]);

    const radioSection = screen.getByRole('region', { name: /Radiografía del Sistema/i });
    const pCard = radioSection.querySelector('[data-radiography-card="closed-loop-p"]');
    expect(pCard).not.toBeNull();
    expect(pCard?.textContent).toContain('0,1');
    expect(radioSection.querySelectorAll('.katex-error')).toHaveLength(0);
  });

  it('TC-MA03-02: edita la expresión de un bloque con vista previa KaTeX, añade perturbación N(s) y obtiene superposición', async () => {
    const user = userEvent.setup();
    await openAlgebraBloques(user);

    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP3-Ej8/i }));

    // Seleccionar bloque H2(s) desde el selector accesible del inspector y editar su expresión
    const blockSelector = screen.getByLabelText(/Seleccionar elemento del diagrama/i);
    await user.selectOptions(blockSelector, 'blk-h2');

    const exprInput = screen.getByLabelText(/Expresión algebraica del bloque/i);
    await user.clear(exprInput);
    await user.type(exprInput, '0,2');

    const blockPreview = screen.getByLabelText(/Vista previa KaTeX del bloque/i);
    expect(blockPreview.querySelector('.katex')).not.toBeNull();
    expect(blockPreview.querySelectorAll('.katex-error')).toHaveLength(0);

    // Añadir perturbación externa N(s) (RF-06)
    await user.click(screen.getByRole('button', { name: /Añadir perturbación N\(s\)/i }));

    // Reducir diagrama con perturbación
    await user.click(screen.getByRole('button', { name: /Reducir diagrama/i }));

    const stepsRegion = screen.getByRole('region', {
      name: /Pasos de reducción canónica/i,
    });
    expect(stepsRegion).toHaveTextContent(/P_R\(s\)|Y\(s\)\/R\(s\)/i);
    expect(stepsRegion).toHaveTextContent(/P_N\(s\)|perturbación N\(s\)/i);

    // Ver tarjeta de salida total Y(s) = P_R(s)R(s) + P_N(s)N(s) sin errores KaTeX
    const summaryCard = screen.getByRole('region', { name: /Resultado reducido del diagrama/i });
    expect(summaryCard.textContent).toContain('N(s)');
    expect(summaryCard.textContent).toContain('R(s)');
    expect(summaryCard.querySelectorAll('.katex-error')).toHaveLength(0);

    // Comprobar que el denominador refleja H2 = 0,2 -> 1 + 0,2K
    const active = useControlStore.getState().activeSystem;
    expect(active.radiography.closedLoopP?.den).toEqual([
      { constant: 1, kCoeff: 1 },
      { constant: 1, kCoeff: 0.2 },
    ]);

    // Compatibilidad estricta con exportación/importación .ctrlproj (SEC-03)
    const exported = useControlStore.getState().exportProjectJson();
    act(() => {
      expect(useControlStore.getState().importProjectJson(exported).ok).toBe(true);
    });
  });

  it('TC-MA03-03: impide reducir diagrama con bloque desconectado o denominador nulo, resalta nodos y preserva estado previo (CU-05 FE-01)', async () => {
    const user = userEvent.setup();
    await openAlgebraBloques(user);

    // Cargar TP3-Ej8 como estado global inicial conocido
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP3-Ej8/i }));
    const snapshotBefore = structuredClone(useControlStore.getState().activeSystem);

    // 1) Añadir un bloque suelto sin conectar e intentar reducir
    await user.click(screen.getByRole('button', { name: /\+ Bloque G\/H/i }));
    await user.click(screen.getByRole('button', { name: /Reducir diagrama/i }));

    const issuesBanner = screen.getByRole('alert');
    expect(issuesBanner).toHaveTextContent(/desconectado/i);

    const canvasRegion = screen.getByRole('region', {
      name: /Editor visual de diagramas de bloques/i,
    });
    expect(canvasRegion.querySelectorAll('[data-node-issue="true"]').length).toBeGreaterThanOrEqual(
      1
    );
    expect(useControlStore.getState().activeSystem).toEqual(snapshotBefore);

    // Eliminar el bloque desconectado recién añadido (queda seleccionado)
    await user.click(screen.getByRole('button', { name: /Eliminar elemento seleccionado/i }));

    // 2) Ingresar denominador nulo 1/(s-s) en G(s) e intentar reducir
    const blockSelector = screen.getByLabelText(/Seleccionar elemento del diagrama/i);
    await user.selectOptions(blockSelector, 'blk-g');
    const exprInput = screen.getByLabelText(/Expresión algebraica del bloque/i);
    await user.clear(exprInput);
    await user.type(exprInput, '1/(s-s)');

    await user.click(screen.getByRole('button', { name: /Reducir diagrama/i }));
    const alerts = screen.getAllByRole('alert');
    expect(alerts.some((el) => /denominador.*nulo|división por cero/i.test(el.textContent ?? ''))).toBe(
      true
    );
    expect(canvasRegion.querySelectorAll('[data-node-issue="true"]').length).toBeGreaterThanOrEqual(
      1
    );
    expect(canvasRegion.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(useControlStore.getState().activeSystem).toEqual(snapshotBefore);

    // 3) Payload malicioso alert(1) rechazado por SEC-01 sin mutar el estado global
    await user.clear(exprInput);
    await user.type(exprInput, 'alert(1)');
    await user.click(screen.getByRole('button', { name: /Reducir diagrama/i }));
    const alertsSec = screen.getAllByRole('alert');
    expect(
      alertsSec.some((el) => /no permitido|alert/i.test(el.textContent ?? ''))
    ).toBe(true);
    expect(useControlStore.getState().activeSystem).toEqual(snapshotBefore);
  });

  it('TC-MA03-03b (CT-12 / TC-02-06f): reduce ganancia estática de orden 0 mostrando resultado exacto y aviso de Radiografía dinámica', async () => {
    const user = userEvent.setup();
    await openAlgebraBloques(user);

    const dynamicSnapshotBefore = structuredClone(useControlStore.getState().activeSystem);

    // Cargar plantilla estática CT-12 (G1 = 30, G2 = 25, H = 0,05 -> P = 750/38,5 = 1500/77)
    await user.click(screen.getByRole('button', { name: /Plantilla CT-12 \(estática\)/i }));
    await user.click(screen.getByRole('button', { name: /Reducir diagrama/i }));

    const summaryCard = screen.getByRole('region', { name: /Resultado reducido del diagrama/i });
    expect(summaryCard).toHaveTextContent(/1500|750/);
    expect(summaryCard).toHaveTextContent(/77|38,5/);
    expect(summaryCard).toHaveTextContent(/orden\s*(?:>=|≥)\s*1/i);
    expect(summaryCard.querySelectorAll('.katex-error')).toHaveLength(0);

    // El sistema dinámico previo del store se preserva intacto (TC-02-06f)
    expect(useControlStore.getState().activeSystem).toEqual(dynamicSnapshotBefore);
  });

  it('TC-MA03-02b: soporta parámetros extra (aK), cambio de signo en punto de suma, quitar N(s) y reabrir desde modo solo q(s) sin debilitar SUP-03', async () => {
    const user = userEvent.setup();
    await openAlgebraBloques(user);

    // Usar plantilla lazo simple G/H y editar G(s) a a*K/(s+2) con parámetro extra a = 3
    await user.click(screen.getByRole('button', { name: /Lazo simple G\/H/i }));
    const blockSelector = screen.getByLabelText(/Seleccionar elemento del diagrama/i);
    await user.selectOptions(blockSelector, 'blk-g');

    const exprInput = screen.getByLabelText(/Expresión algebraica del bloque/i);
    await user.clear(exprInput);
    await user.type(exprInput, 'a*K/(s+2)');

    const paramAInput = screen.getByLabelText(/Valor del parámetro a/i);
    await user.clear(paramAInput);
    await user.type(paramAInput, '3');

    // Añadir y luego quitar perturbación N(s)
    await user.click(screen.getByRole('button', { name: /Añadir perturbación N\(s\)/i }));
    expect(
      screen.getByRole('button', { name: /Quitar perturbación N\(s\)/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Quitar perturbación N\(s\)/i }));

    // Cambiar signo en el punto de suma Σ1 y volver a '-' (realimentación negativa)
    await user.selectOptions(blockSelector, 'sum-1');
    const negToggle = screen.getByRole('button', { name: /Signo: -/i });
    await user.click(negToggle);
    expect(screen.getAllByRole('button', { name: /Signo: \+/i }).length).toBeGreaterThanOrEqual(2);
    await user.click(screen.getByRole('button', { name: /Cambiar signo de H\(s\) hacia Σ1/i }));

    // Reducir y verificar G = 3K/(s+2), H = 1 -> P(s) = 3K / (s + 2 + 3K)
    await user.click(screen.getByRole('button', { name: /Reducir diagrama/i }));
    expect(useControlStore.getState().activeSystem.radiography.closedLoopP?.num).toEqual([
      { constant: 0, kCoeff: 3 },
    ]);
    expect(useControlStore.getState().activeSystem.radiography.closedLoopP?.den).toEqual([
      { constant: 1, kCoeff: 0 },
      { constant: 2, kCoeff: 3 },
    ]);

    // Cargar preset solo q(s) (TP6-Ej2a): ModeWorkspaceShell muestra banner SUP-03 y permite "Iniciar nuevo diagrama o EDO"
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP6-Ej2a/i }));

    const unavailableBanner = screen.getByRole('region', {
      name: /Módulo no disponible para el modo actual/i,
    });
    expect(unavailableBanner).toBeInTheDocument();
    await user.click(
      within(unavailableBanner).getByRole('button', { name: /Iniciar nuevo diagrama o EDO/i })
    );
    expect(
      await screen.findByRole(
        'region',
        { name: /Editor visual de diagramas de bloques/i },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
  });

  it('AUD-MA5-02 (regresión RF-02, RF-06, SEC-03): persiste extraParams por defecto en store/localStorage y exporta/importa .ctrlproj sin error', async () => {
    const user = userEvent.setup();
    await openAlgebraBloques(user);

    await user.click(screen.getByRole('button', { name: /Lazo simple G\/H/i }));
    const blockSelector = screen.getByLabelText(/Seleccionar elemento del diagrama/i);
    await user.selectOptions(blockSelector, 'blk-g');

    // Escribir a*K/(s+4) SIN editar manualmente el input numérico de "a" (valor por defecto = 1)
    const exprInput = screen.getByLabelText(/Expresión algebraica del bloque/i);
    await user.clear(exprInput);
    await user.type(exprInput, 'a*K/(s+4)');

    await user.click(screen.getByRole('button', { name: /Reducir diagrama/i }));

    // 1) Store y localStorage deben persistir extraParams: { a: 1 }
    expect(useControlStore.getState().activeSystem.extraParams).toEqual({ a: 1 });
    const persisted = loadPersistedState();
    expect(persisted.data?.project.extraParams).toEqual({ a: 1 });

    // 2) Exportación e importación .ctrlproj válidas sin CtrlProjValidationError
    const exported = useControlStore.getState().exportProjectJson();
    act(() => {
      expect(useControlStore.getState().importProjectJson(exported)).toEqual({ ok: true });
    });
  });
});
