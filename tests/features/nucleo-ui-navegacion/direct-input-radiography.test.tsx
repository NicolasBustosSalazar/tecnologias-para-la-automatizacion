import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../../src/App';
import { SemanticTooltipFormula } from '../../../src/components/math/SemanticTooltipFormula';
import { clearPersistedState } from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

async function openAcademicWorkspace(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
}

describe('Ingreso Directo (RF-31) y Radiografía del Sistema (RF-04) — TC-04-01..TC-04-03', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-04-01: ingresa sistemas en los 4 modos (a, b, c, d), actualiza Radiografía y aplica SUP-03', async () => {
    const user = userEvent.setup();
    await openAcademicWorkspace(user);

    const directPanel = screen.getByRole('region', { name: /Ingreso directo de expresiones/i });
    const sidebar = screen.getByRole('complementary', { name: /Módulos del Modo Académico/i });

    // --- Modo (a): G(s) y H(s) -> TP8-Ej2 ---
    await user.click(within(directPanel).getByRole('radio', { name: /\(a\) G\(s\) y H\(s\)/i }));
    const gInput = within(directPanel).getByLabelText(/Expresión de G\(s\)/i);
    const hInput = within(directPanel).getByLabelText(/Expresión de H\(s\)/i);
    const kInput = within(directPanel).getByLabelText(/Ganancia inicial K/i);

    await user.clear(gInput);
    await user.type(gInput, '3K/(s^2+8s+2)');
    await user.clear(hInput);
    await user.type(hInput, '1/3');
    await user.clear(kInput);
    await user.type(kInput, '20');

    // Vista previa KaTeX renderizada antes de aplicar
    const preview = within(directPanel).getByLabelText(/Vista previa LaTeX/i);
    expect(preview.querySelector('.katex')).not.toBeNull();

    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    const stateModeA = useControlStore.getState().activeSystem;
    expect(stateModeA.inputOrigin).toBe('direct');
    expect(stateModeA.directInputMode).toBe('G_and_H');
    expect(stateModeA.gainK).toBe(20);
    expect(stateModeA.radiography.closedLoopPEvaluated).toEqual({
      num: [60],
      den: [1, 8, 22],
    });

    // Todos los 6 módulos habilitados en sidebar
    for (const label of [
      /Álgebra de Bloques/i,
      /Residuos Gráficos/i,
      /Estabilidad \(Routh-Hurwitz\)/i,
      /Lugar de las Raíces/i,
      /Respuesta Transitoria/i,
      /Modo Integrador/i,
    ]) {
      expect(within(sidebar).getByRole('button', { name: label })).not.toBeDisabled();
    }

    // Radiografía muestra las 4 expresiones nodales
    const radioSection = screen.getByRole('region', { name: /Radiografía del Sistema/i });
    expect(radioSection.querySelectorAll('[data-radiography-card]')).toHaveLength(4);

    // Compatibilidad con exportación/importación .ctrlproj (SEC-03)
    const exportedA = useControlStore.getState().exportProjectJson();
    act(() => {
      expect(useControlStore.getState().importProjectJson(exportedA).ok).toBe(true);
    });

    // --- Modo (b): Lazo abierto G(s)H(s) ---
    await user.click(
      within(directPanel).getByRole('radio', { name: /\(b\) Lazo abierto G\(s\)H\(s\)/i })
    );
    const ghInput = within(directPanel).getByLabelText(/Expresión de G\(s\)H\(s\)/i);
    await user.clear(ghInput);
    await user.type(ghInput, 'K/(s(s+4))');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    expect(useControlStore.getState().activeSystem.directInputMode).toBe('GH_open_loop');
    expect(within(sidebar).getByRole('button', { name: /Estabilidad/i })).not.toBeDisabled();
    expect(within(sidebar).getByRole('button', { name: /Lugar de las Raíces/i })).not.toBeDisabled();
    expect(within(sidebar).getByRole('button', { name: /Residuos Gráficos/i })).toBeDisabled();
    expect(radioSection.querySelectorAll('[data-radiography-card]')).toHaveLength(3);
    expect(radioSection.querySelector('[data-radiography-card="closed-loop-p"]')).toBeNull();

    // --- Modo (c): Solo P(s) -> deshabilita lugar-raices con aviso (FA-01, SUP-03) ---
    await user.click(
      within(directPanel).getByRole('radio', { name: /\(c\) Lazo cerrado P\(s\)/i })
    );
    const pInput = within(directPanel).getByLabelText(/Expresión de P\(s\)/i);
    await user.clear(pInput);
    await user.type(pInput, '15(s+2)/((s+3)(s+10))');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    expect(useControlStore.getState().activeSystem.directInputMode).toBe('P_closed_loop');
    expect(useControlStore.getState().activeSystem.projectName).toContain('(c)');
    const lgrButtonModeC = within(sidebar).getByRole('button', { name: /Lugar de las Raíces/i });
    expect(lgrButtonModeC).toBeDisabled();
    expect(sidebar).toHaveTextContent(/G\(s\)H\(s\)/i);
    expect(within(sidebar).getByRole('button', { name: /Residuos Gráficos/i })).not.toBeDisabled();
    expect(within(sidebar).getByRole('button', { name: /Estabilidad/i })).not.toBeDisabled();
    expect(
      within(sidebar).getByRole('button', { name: /Respuesta Transitoria/i })
    ).not.toBeDisabled();

    // En modo (c) Radiografía muestra P(s) y q(s), sin G(s)H(s) ni 1 + G(s)H(s) = 0
    expect(radioSection.querySelector('[data-radiography-card="open-loop-gh"]')).toBeNull();
    expect(radioSection.querySelector('[data-radiography-card="characteristic-eq"]')).toBeNull();
    expect(radioSection.querySelector('[data-radiography-card="closed-loop-p"]')).not.toBeNull();
    expect(
      radioSection.querySelector('[data-radiography-card="characteristic-poly"]')
    ).not.toBeNull();

    // --- Modo (d): Solo q(s) -> habilita únicamente estabilidad-routh y Radiografía muestra solo q(s) (FA-02, SUP-03) ---
    await user.click(
      within(directPanel).getByRole('radio', { name: /\(d\) Polinomio característico q\(s\)/i })
    );
    const qInput = within(directPanel).getByLabelText(/Polinomio o ecuación característica q\(s\)/i);
    await user.clear(qInput);
    await user.type(qInput, 's^3 + 6s^2 + 12s + K = 0');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    expect(useControlStore.getState().activeSystem.directInputMode).toBe('q_characteristic');
    expect(useControlStore.getState().activeSystem.projectName).toContain('(d)');
    expect(within(sidebar).getByRole('button', { name: /Estabilidad/i })).not.toBeDisabled();
    for (const disabledLabel of [
      /Álgebra de Bloques/i,
      /Residuos Gráficos/i,
      /Lugar de las Raíces/i,
      /Respuesta Transitoria/i,
      /Modo Integrador/i,
    ]) {
      expect(within(sidebar).getByRole('button', { name: disabledLabel })).toBeDisabled();
    }

    // Radiografía muestra únicamente q(s) (1 tarjeta)
    const cardsModeD = radioSection.querySelectorAll('[data-radiography-card]');
    expect(cardsModeD).toHaveLength(1);
    expect(cardsModeD[0]).toHaveAttribute('data-radiography-card', 'characteristic-poly');

    // Aviso visible si el módulo actual quedó incompatible, con acceso directo a Routh
    const unavailableBanner = screen.getByRole('region', {
      name: /Módulo no disponible para el modo actual/i,
    });
    expect(unavailableBanner).toHaveTextContent(/solo está habilitado.*Routh-Hurwitz/i);
    await user.click(
      within(unavailableBanner).getByRole('button', { name: /Ir a Estabilidad \(Routh-Hurwitz\)/i })
    );
    expect(useControlStore.getState().ui.activeModule).toBe('estabilidad-routh');

    // Compatibilidad .ctrlproj también en modo (d)
    const exportedD = useControlStore.getState().exportProjectJson();
    act(() => {
      expect(useControlStore.getState().importProjectJson(exportedD).ok).toBe(true);
    });
  });

  it('TC-04-02: bloquea sintaxis inválida, payloads maliciosos y grado > 8 conservando el sistema previo (RNF-05, SEC-01, SEC-04)', async () => {
    const user = userEvent.setup();
    await openAcademicWorkspace(user);

    const previousSnapshot = structuredClone(useControlStore.getState().activeSystem);
    const directPanel = screen.getByRole('region', { name: /Ingreso directo de expresiones/i });
    const gInput = within(directPanel).getByLabelText(/Expresión de G\(s\)/i);
    const applyButton = within(directPanel).getByRole('button', { name: /Aplicar sistema/i });

    // 1) Sintaxis inválida: s^^2
    await user.clear(gInput);
    await user.type(gInput, 's^^2');
    expect(within(directPanel).getByRole('alert')).toBeInTheDocument();
    fireEvent.submit(applyButton.closest('form')!);
    expect(useControlStore.getState().activeSystem).toEqual(previousSnapshot);

    // 2) Payload malicioso: alert(1) (SEC-01)
    await user.clear(gInput);
    await user.type(gInput, 'alert(1)');
    expect(within(directPanel).getByRole('alert')).toHaveTextContent(/no permitido|alert/i);
    fireEvent.submit(applyButton.closest('form')!);
    expect(useControlStore.getState().activeSystem).toEqual(previousSnapshot);

    // 3) Grado > 8: s^9+1 en modo q(s) (SEC-04)
    await user.click(
      within(directPanel).getByRole('radio', { name: /\(d\) Polinomio característico q\(s\)/i })
    );
    const qInput = within(directPanel).getByLabelText(/Polinomio o ecuación característica q\(s\)/i);
    await user.clear(qInput);
    await user.type(qInput, 's^9+1');
    expect(within(directPanel).getByRole('alert')).toHaveTextContent(/grado máximo/i);
    fireEvent.submit(applyButton.closest('form')!);
    expect(useControlStore.getState().activeSystem).toEqual(previousSnapshot);

    // 4) Símbolo '=' fuera de modo q_characteristic rechazado (SEC-01)
    await user.click(
      within(directPanel).getByRole('radio', { name: /\(c\) Lazo cerrado P\(s\)/i })
    );
    const pInput = within(directPanel).getByLabelText(/Expresión de P\(s\)/i);
    await user.clear(pInput);
    await user.type(pInput, '1/(s+1)=0');
    expect(within(directPanel).getByRole('alert')).toHaveTextContent(/=/);
    fireEvent.submit(applyButton.closest('form')!);
    expect(useControlStore.getState().activeSystem).toEqual(previousSnapshot);

    // 5) Valor de K inválido bloqueado
    await user.click(within(directPanel).getByRole('radio', { name: /\(a\) G\(s\) y H\(s\)/i }));
    const gInputReopened = within(directPanel).getByLabelText(/Expresión de G\(s\)/i);
    await user.clear(gInputReopened);
    await user.type(gInputReopened, 'K/(s+2)');
    const kInput = within(directPanel).getByLabelText(/Ganancia inicial K/i);
    await user.clear(kInput);
    await user.type(kInput, 'abc');
    expect(within(directPanel).getByRole('alert')).toHaveTextContent(/K/i);
    fireEvent.submit(applyButton.closest('form')!);
    expect(useControlStore.getState().activeSystem).toEqual(previousSnapshot);
  });

  it('TC-04-03: Radiografía reacciona a cambios de K y G(s), colapsa en módulos de cabecera y muestra tooltips técnicos sin mutar estado (RF-04, SRS 2.2, SEC-02)', async () => {
    const user = userEvent.setup();
    await openAcademicWorkspace(user);

    // En algebra-bloques (default), Radiografía es panel fijo (sin botón de colapso)
    const fixedRadio = screen.getByRole('region', { name: /Radiografía del Sistema/i });
    expect(
      within(fixedRadio).queryByRole('button', { name: /Ocultar Radiografía|Mostrar Radiografía/i })
    ).toBeNull();

    // Al navegar a lugar-raices (o estabilidad-routh / respuesta-transitoria), Radiografía es colapsable
    const sidebar = screen.getByRole('complementary', { name: /Módulos del Modo Académico/i });
    await user.click(within(sidebar).getByRole('button', { name: /Lugar de las Raíces/i }));

    const collapsibleRadio = screen.getByRole('region', { name: /Radiografía del Sistema/i });
    const toggleBtn = within(collapsibleRadio).getByRole('button', {
      name: /Ocultar Radiografía/i,
    });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(collapsibleRadio.querySelectorAll('[data-radiography-card]')).toHaveLength(4);

    // Colapsar y expandir sin mutar el estado del sistema
    const beforeCollapse = structuredClone(useControlStore.getState().activeSystem);
    await user.click(toggleBtn);
    expect(
      within(collapsibleRadio).getByRole('button', { name: /Mostrar Radiografía/i })
    ).toHaveAttribute('aria-expanded', 'false');
    expect(collapsibleRadio.querySelectorAll('[data-radiography-card]')).toHaveLength(0);

    await user.click(
      within(collapsibleRadio).getByRole('button', { name: /Mostrar Radiografía/i })
    );
    expect(collapsibleRadio.querySelectorAll('[data-radiography-card]')).toHaveLength(4);
    expect(useControlStore.getState().activeSystem).toEqual(beforeCollapse);

    // Modificar K reactivamente desde el control de Radiografía (TP8-Ej2: K=20 -> K=10)
    const gainInput = within(collapsibleRadio).getByLabelText(/Ganancia K activa/i);
    const startMs = performance.now();
    fireEvent.change(gainInput, { target: { value: '10' } });
    const elapsedMs = performance.now() - startMs;

    expect(elapsedMs).toBeLessThan(150);
    expect(useControlStore.getState().activeSystem.gainK).toBe(10);
    expect(useControlStore.getState().activeSystem.radiography.closedLoopPEvaluated).toEqual({
      num: [30],
      den: [1, 8, 12],
    });

    const pCard = collapsibleRadio.querySelector('[data-radiography-card="closed-loop-p"]')!;
    expect(pCard.textContent).toContain('30');
    expect(pCard.textContent).toContain('12');

    const qCard = collapsibleRadio.querySelector('[data-radiography-card="characteristic-poly"]')!;
    expect(qCard.textContent).toContain('12');

    // Modificar G(s) con cero y polos para verificar tooltips de ganancia, ceros, polos y polinomio característico
    const directPanel = screen.getByRole('region', { name: /Ingreso directo de expresiones/i });
    const gInput = within(directPanel).getByLabelText(/Expresión de G\(s\)/i);
    const hInput = within(directPanel).getByLabelText(/Expresión de H\(s\)/i);
    await user.clear(gInput);
    await user.type(gInput, 'K*(s+2)/(s*(s+4))');
    await user.clear(hInput);
    await user.type(hInput, '1');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    const snapshotBeforeTooltips = structuredClone(useControlStore.getState().activeSystem);

    // Inspeccionar tooltips técnicos sobre términos coloreados en las tarjetas
    const ghCard = collapsibleRadio.querySelector('[data-radiography-card="open-loop-gh"]')!;
    const gainTerm = ghCard.querySelector<HTMLElement>('[data-semantic-role="gain"]');
    const zeroTerm = ghCard.querySelector<HTMLElement>('[data-semantic-role="zero"]');
    const poleTerm = ghCard.querySelector<HTMLElement>('[data-semantic-role="pole"]');
    const charTerm = collapsibleRadio
      .querySelector('[data-radiography-card="characteristic-poly"]')!
      .querySelector<HTMLElement>('[data-semantic-role="characteristic"]');

    expect(gainTerm).not.toBeNull();
    expect(zeroTerm).not.toBeNull();
    expect(poleTerm).not.toBeNull();
    expect(charTerm).not.toBeNull();

    // Hover sobre ganancia K -> muestra tooltip técnico y al salir se oculta
    await user.hover(gainTerm!);
    expect(within(ghCard as HTMLElement).getByRole('tooltip')).toHaveTextContent(
      /Ganancia del sistema/i
    );
    await user.unhover(gainTerm!);
    expect(within(ghCard as HTMLElement).queryByRole('tooltip')).toBeNull();

    // Hover sobre ceros (naranja) y polos (rojo)
    await user.hover(zeroTerm!);
    expect(within(ghCard as HTMLElement).getByRole('tooltip')).toHaveTextContent(/Ceros/i);
    await user.hover(poleTerm!);
    expect(within(ghCard as HTMLElement).getByRole('tooltip')).toHaveTextContent(/Polos/i);
    await user.unhover(poleTerm!);

    // Hover sobre polinomio característico (naranja ámbar)
    await user.hover(charTerm!);
    expect(
      within(
        collapsibleRadio.querySelector('[data-radiography-card="characteristic-poly"]') as HTMLElement
      ).getByRole('tooltip')
    ).toHaveTextContent(/Polinomio característico/i);
    await user.unhover(charTerm!);

    // Inspeccionar tooltips no muta el estado global
    expect(useControlStore.getState().activeSystem).toEqual(snapshotBeforeTooltips);
  });

  it('TC-04-03b: SemanticTooltipFormula respeta SEC-02 (trust: false) y soporta navegación por teclado', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <SemanticTooltipFormula
        expression={String.raw`\href{javascript:alert(1)}{x} + \textcolor{#2563eb}{K}`}
      />
    );

    // trust: false impide enlaces javascript:
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();

    // Enfoque por teclado (fuera de .katex-html aria-hidden) abre tooltip y Escape lo cierra
    await user.tab();
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Ganancia del sistema/i);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('AUD-F1-08 (regresión RF-04): detecta hover sobre términos coloreados dentro de fracciones KaTeX vía fallback geométrico', () => {
    const { container } = render(
      <SemanticTooltipFormula
        displayMode
        expression={String.raw`P(s) = \frac{\textcolor{#2563eb}{3K}}{\textcolor{#dc2626}{s^2 + 8s + 2}}`}
      />
    );

    const wrapper = container.querySelector<HTMLElement>('.semantic-katex-formula')!;
    const vlist = container.querySelector<HTMLElement>('.mfrac .vlist')!;
    const gainTerm = container.querySelector<HTMLElement>('[data-semantic-role="gain"]')!;
    const poleTerm = container.querySelector<HTMLElement>('[data-semantic-role="pole"]')!;

    expect(vlist).not.toBeNull();
    expect(gainTerm).not.toBeNull();
    expect(poleTerm).not.toBeNull();

    gainTerm.getBoundingClientRect = () =>
      ({ left: 100, top: 20, right: 140, bottom: 40, width: 40, height: 20 }) as DOMRect;
    poleTerm.getBoundingClientRect = () =>
      ({ left: 90, top: 55, right: 170, bottom: 75, width: 80, height: 20 }) as DOMRect;

    // Puntero sobre .vlist dentro del bounding box del denominador (polos)
    fireEvent.mouseMove(vlist, { clientX: 120, clientY: 65 });
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Polos del sistema/i);

    // Desplazamiento hacia el numerador (ganancia K)
    fireEvent.mouseMove(vlist, { clientX: 115, clientY: 30 });
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Ganancia del sistema/i);

    // Desplazamiento fuera de cualquier término semántico cierra el tooltip
    fireEvent.mouseMove(wrapper, { clientX: 10, clientY: 10 });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
