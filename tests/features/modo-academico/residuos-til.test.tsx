import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../src/App';
import {
  findActiveChartSvg,
  findAllChartSvgs,
  serializeSvgElement,
} from '../../../src/core/export/chartExport';
import { linear } from '../../../src/core/math/polynomial/parametric';
import { clearPersistedState } from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

async function openResiduosTil(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
  const nav = screen.getByRole('complementary', { name: /Módulos del Modo Académico/i });
  await user.click(within(nav).getByRole('button', { name: /Residuos Gráficos y TIL/i }));
  await screen.findByRole(
    'region',
    { name: /Selector de señal de entrada/i },
    { timeout: 5000 }
  );
}

describe('Residuos Gráficos y TIL UI (RF-09, RF-10, RF-11, RF-05, CU-07) — TC-MA05-01..TC-MA05-03', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-MA05-01: carga TP3-Ej5, TP3-Ej9 y TP4-Ej5 y renderiza completado de cuadrados, residuos, vectores, ChartLegendBar y TimeResponseChart sin .katex-error', async () => {
    const user = userEvent.setup();
    await openResiduosTil(user);

    // 1) TP3-Ej5 (CT-02 — polos reales simples)
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP3-Ej5/i }));

    const stepsSection = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Residuos y TIL/i,
    });
    await user.click(within(stepsSection).getByRole('button', { name: /Ver todo desarrollado/i }));

    const vectorPanel = screen.getByRole('region', {
      name: /Panel de residuos y vectores en el plano s/i,
    });
    expect(vectorPanel.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(vectorPanel.querySelectorAll('[data-splane-element="pole"]').length).toBeGreaterThanOrEqual(2);
    expect(vectorPanel.querySelectorAll('[data-splane-element="zero"]').length).toBe(1);
    expect(vectorPanel.querySelectorAll('[data-splane-element="input-pole"]').length).toBe(1);
    expect(vectorPanel.querySelectorAll('[data-splane-element="vector"]').length).toBeGreaterThan(0);
    expect(
      within(vectorPanel).getByRole('region', { name: /Leyenda de símbolos del plano s/i })
    ).toBeInTheDocument();

    // Verificar valores de CT-02 (R_0 = 1, R_{-3} = 5/7 ≈ 0,71, R_{-10} = -12/7 ≈ -1,71)
    expect(vectorPanel.textContent).toMatch(/0,71/);
    expect(vectorPanel.textContent).toMatch(/1,71/);

    // Cambiar el polo inspeccionado en el selector de vectores
    const poleSelector = within(vectorPanel).getByRole('group', {
      name: /Polo inspeccionado en el plano s/i,
    });
    const poleButtons = within(poleSelector).getAllByRole('button');
    expect(poleButtons.length).toBeGreaterThanOrEqual(3);
    await user.click(poleButtons[1]!);
    expect(poleButtons[1]).toHaveAttribute('aria-pressed', 'true');
    expect(vectorPanel.querySelectorAll('[data-splane-element="vector"]').length).toBeGreaterThan(0);

    // Verificar panel TIL y gráfica temporal para TP3-Ej5
    const tilPanel = screen.getByRole('region', {
      name: /Transformada Inversa de Laplace y respuesta temporal/i,
    });
    expect(tilPanel.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(tilPanel).toHaveTextContent(/Teorema del Valor Final aplicable/i);
    expect(tilPanel.querySelector('[data-time-element="curve-y"]')).not.toBeNull();
    expect(tilPanel.querySelector('[data-time-element="final-value"]')).not.toBeNull();
    expect(
      within(tilPanel).getByRole('region', {
        name: /Leyenda de referencias de la respuesta temporal/i,
      })
    ).toBeInTheDocument();

    // 2) TP3-Ej9 (CT-03 — polos complejos conjugados con completado de cuadrados)
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP3-Ej9/i }));

    // Cambiar a 3 decimales para comprobar precisión RNF-02 en UI (-86,820°)
    const decimalsGroup = screen.getByRole('group', { name: /Precisión visual en interfaz/i });
    await user.click(within(decimalsGroup).getByRole('button', { name: '3' }));

    const complexVectorPanel = screen.getByRole('region', {
      name: /Panel de residuos y vectores en el plano s/i,
    });
    expect(complexVectorPanel.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(
      complexVectorPanel.querySelectorAll('[data-splane-element="complex-pole-label"]').length
    ).toBe(2);
    expect(
      complexVectorPanel.querySelectorAll('[data-splane-element="vector"]').length
    ).toBeGreaterThanOrEqual(4);
    expect(
      complexVectorPanel.querySelectorAll('[data-splane-element="angle-arc"]').length
    ).toBeGreaterThanOrEqual(3);
    expect(complexVectorPanel.textContent).toMatch(/86,82/);
    expect(complexVectorPanel.textContent).toMatch(/excluye|excluido/i);

    // Verificar completado de cuadrados en el desarrollo
    expect(stepsSection.textContent).toMatch(/\(s \+ 1\)\^?2|completado de cuadrados/i);
    expect(stepsSection.querySelectorAll('.katex-error')).toHaveLength(0);

    // 3) TP4-Ej5 (CT-11 — polo real múltiple K=9 en s=-3, r=2)
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP4-Ej5/i }));

    const multipleVectorPanel = screen.getByRole('region', {
      name: /Panel de residuos y vectores en el plano s/i,
    });
    expect(multipleVectorPanel).toHaveTextContent(/Método analítico.*polos múltiples/i);
    expect(multipleVectorPanel.textContent).toContain('-1');
    expect(multipleVectorPanel.textContent).toContain('-3');
    expect(multipleVectorPanel.querySelectorAll('.katex-error')).toHaveLength(0);

    const multipleTilPanel = screen.getByRole('region', {
      name: /Transformada Inversa de Laplace y respuesta temporal/i,
    });
    expect(multipleTilPanel.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(multipleTilPanel).toHaveTextContent(/Teorema del Valor Final aplicable/i);
    expect(multipleTilPanel.querySelector('[data-time-element="curve-y"]')).not.toBeNull();
  });

  it('TC-MA05-02: cambia de escalón a impulso en vivo, preserva el estado al alternar "Ver todo desarrollado", opera reproducir/pausar y soporta exportación SVG', async () => {
    const user = userEvent.setup();
    await openResiduosTil(user);

    // Cargar TP3-Ej9 y verificar nota de rampa diferida a Fase 2 (SRS Sec. 1.3)
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP3-Ej9/i }));

    const inputSelector = screen.getByRole('region', { name: /Selector de señal de entrada/i });
    expect(inputSelector).toHaveTextContent(/rampa/i);
    expect(inputSelector).toHaveTextContent(/Fase 2/i);

    // Por defecto muestra Paso 1 de 4 (RF-03)
    const stepsSection = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Residuos y TIL/i,
    });
    expect(stepsSection).toHaveTextContent(/Paso 1 de 4/i);

    // Navegar hasta el Paso 4 (TIL y gráfica animada)
    await user.click(within(stepsSection).getByRole('button', { name: /Ir al paso 4/i }));
    expect(stepsSection).toHaveTextContent(/Paso 4 de 4/i);

    const tilStepBefore = screen.getByRole('region', {
      name: /Transformada Inversa de Laplace y respuesta temporal/i,
    });
    expect(tilStepBefore.querySelector('[data-time-element="reference-r"]')).not.toBeNull();

    // Cambiar de escalón (1/s) a impulso (1) estando en el Paso 4
    const impulseBtn = within(inputSelector).getByRole('button', { name: /Impulso unitario/i });
    await user.click(impulseBtn);
    expect(impulseBtn).toHaveAttribute('aria-pressed', 'true');
    expect(useControlStore.getState().activeSystem.inputSignal).toBe('impulse');

    // Preserva el Paso 4 activo y actualiza y(t) en vivo (sin consigna r(t) = 1(t))
    expect(stepsSection).toHaveTextContent(/Paso 4 de 4/i);
    const tilStepAfter = screen.getByRole('region', {
      name: /Transformada Inversa de Laplace y respuesta temporal/i,
    });
    expect(tilStepAfter.querySelector('[data-time-element="reference-r"]')).toBeNull();
    expect(tilStepAfter.querySelectorAll('.katex-error')).toHaveLength(0);

    // Operar controles Reproducir / Pausar / Reiniciar (RF-11)
    const playBtn = within(tilStepAfter).getByRole('button', { name: /^Reproducir$/i });
    await user.click(playBtn);
    const pauseBtn = within(tilStepAfter).getByRole('button', { name: /^Pausar$/i });
    expect(pauseBtn).toBeInTheDocument();

    await user.click(pauseBtn);
    expect(within(tilStepAfter).getByRole('button', { name: /^Reproducir$/i })).toBeInTheDocument();

    await user.click(within(tilStepAfter).getByRole('button', { name: /^Reiniciar$/i }));
    expect(tilStepAfter).toHaveTextContent(/Avance:\s*100%/i);

    // Alternar "Ver todo desarrollado" y volver a paso a paso preservando señal e índice de paso (RF-03)
    await user.click(within(stepsSection).getByRole('button', { name: /Ver todo desarrollado/i }));
    expect(stepsSection).toHaveTextContent(/Vista completa \(4 pasos\)/i);
    expect(useControlStore.getState().activeSystem.inputSignal).toBe('impulse');

    // Verificar exportación SVG activa (RF-02)
    const activeSvg = findActiveChartSvg(document);
    expect(activeSvg).not.toBeNull();
    const serialized = serializeSvgElement(activeSvg);
    expect(serialized.ok).toBe(true);

    await user.click(within(stepsSection).getByRole('button', { name: /Volver a paso a paso/i }));
    expect(stepsSection).toHaveTextContent(/Paso 4 de 4/i);
    expect(useControlStore.getState().activeSystem.inputSignal).toBe('impulse');
  });

  it('TC-MA05-03: muestra alerta destacada de TVF no aplicable para P(s)=1/(s-1) y P(s)=1/(s²+4), soporta igual grado b y respeta SUP-03', async () => {
    const user = userEvent.setup();
    await openResiduosTil(user);

    const stepsSection = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Residuos y TIL/i,
    });
    await user.click(within(stepsSection).getByRole('button', { name: /Ver todo desarrollado/i }));

    // 1) Sistema inestable P(s) = 1 / (s - 1) -> polo en SPD s = +1
    act(() => {
      useControlStore.getState().setActiveSystem({
        projectId: 'test-unstable-spd',
        projectName: 'Inestable SPD',
        inputOrigin: 'direct',
        directInputMode: 'P_closed_loop',
        P: {
          num: [linear(1)],
          den: [linear(1), linear(-1)],
          hasSymbolicK: false,
        },
        gainK: 1,
        inputSignal: 'step',
      });
    });

    let tilPanel = screen.getByRole('region', {
      name: /Transformada Inversa de Laplace y respuesta temporal/i,
    });
    let tvfAlert = within(tilPanel).getByRole('alert');
    expect(tvfAlert).toHaveAttribute('data-alert-id', 'tvf-not-applicable');
    expect(tvfAlert).toHaveTextContent(/Teorema del Valor Final no aplicable/i);
    expect(tvfAlert).toHaveTextContent(/semiplano derecho|inestable/i);
    expect(tilPanel.querySelector('[data-time-element="final-value"]')).toBeNull();
    expect(tilPanel.textContent).not.toMatch(/y\(∞\)\s*=\s*-?\d/);
    expect(tilPanel.querySelectorAll('.katex-error')).toHaveLength(0);

    // 2) Sistema con polos en el eje imaginario P(s) = 1 / (s^2 + 4) -> ±j2
    act(() => {
      useControlStore.getState().setActiveSystem({
        projectId: 'test-imag-axis',
        projectName: 'Polos en eje imaginario',
        inputOrigin: 'direct',
        directInputMode: 'P_closed_loop',
        P: {
          num: [linear(1)],
          den: [linear(1), linear(0), linear(4)],
          hasSymbolicK: false,
        },
        gainK: 1,
        inputSignal: 'step',
      });
    });

    tilPanel = screen.getByRole('region', {
      name: /Transformada Inversa de Laplace y respuesta temporal/i,
    });
    tvfAlert = within(tilPanel).getByRole('alert');
    expect(tvfAlert).toHaveAttribute('data-alert-id', 'tvf-not-applicable');
    expect(tvfAlert).toHaveTextContent(/eje imaginario/i);
    expect(tilPanel.querySelector('[data-time-element="final-value"]')).toBeNull();
    expect(tilPanel.querySelectorAll('.katex-error')).toHaveLength(0);

    // 3) Igual grado con impulso: P(s) = (2s + 4) / (s + 1), R(s) = 1 -> término constante b = 2
    act(() => {
      useControlStore.getState().setActiveSystem({
        projectId: 'test-equal-degree',
        projectName: 'Igual grado b=2',
        inputOrigin: 'direct',
        directInputMode: 'P_closed_loop',
        P: {
          num: [linear(2), linear(4)],
          den: [linear(1), linear(1)],
          hasSymbolicK: false,
        },
        gainK: 1,
        inputSignal: 'impulse',
      });
    });

    const vectorPanelEq = screen.getByRole('region', {
      name: /Panel de residuos y vectores en el plano s/i,
    });
    expect(vectorPanelEq).toHaveTextContent(/Término constante/i);
    expect(vectorPanelEq.querySelectorAll('.katex-error')).toHaveLength(0);

    tilPanel = screen.getByRole('region', {
      name: /Transformada Inversa de Laplace y respuesta temporal/i,
    });
    expect(tilPanel).toHaveTextContent(/impulso en t = 0|δ\(t\)/i);
    expect(tilPanel.querySelectorAll('.katex-error')).toHaveLength(0);

    // 4) Función impropia SEC-04 -> rechazo controlado sin romper el módulo
    act(() => {
      useControlStore.getState().setActiveSystem({
        projectId: 'test-improper',
        projectName: 'Impropia',
        inputOrigin: 'direct',
        directInputMode: 'P_closed_loop',
        P: {
          num: [linear(1), linear(0), linear(1)],
          den: [linear(1), linear(1)],
          hasSymbolicK: false,
        },
        gainK: 1,
        inputSignal: 'impulse',
      });
    });

    const improperAlert = screen.getByRole('alert');
    expect(improperAlert).toHaveTextContent(/impropia/i);

    // 5) Modo solo q(s) (TP6-Ej2a) -> bloquea residuos-til respetando SUP-03
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP6-Ej2a/i }));
    expect(
      screen.getByRole('region', { name: /Módulo no disponible para el modo actual/i })
    ).toBeInTheDocument();
  });

  it('AUD-MA5-03 / AUD-MA5-04: muestra todas las filas i=1..r y fases φ en polos complejos múltiples y permite exportar cualquier gráfico en "Ver todo desarrollado"', async () => {
    const user = userEvent.setup();
    await openResiduosTil(user);

    const stepsSection = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Residuos y TIL/i,
    });
    await user.click(within(stepsSection).getByRole('button', { name: /Ver todo desarrollado/i }));

    // 1) AUD-MA5-03: P(s) = 1 / (s^2 + 1)^2 = 1 / (s^4 + 2s^2 + 1) con impulso -> polos complejos múltiples r=2 en ±j
    act(() => {
      useControlStore.getState().setActiveSystem({
        projectId: 'test-complex-multiple',
        projectName: 'Polos complejos múltiples ±j',
        inputOrigin: 'direct',
        directInputMode: 'P_closed_loop',
        P: {
          num: [linear(1)],
          den: [linear(1), linear(0), linear(2), linear(0), linear(1)],
          hasSymbolicK: false,
        },
        gainK: 1,
        inputSignal: 'impulse',
      });
    });

    const vectorPanel = screen.getByRole('region', {
      name: /Panel de residuos y vectores en el plano s/i,
    });
    expect(vectorPanel).toHaveTextContent(/Método analítico.*polos múltiples/i);
    const multTable = within(vectorPanel).getByRole('table');
    const bodyRows = within(multTable).getAllByRole('row').slice(1);
    expect(bodyRows).toHaveLength(2);
    expect(bodyRows[0]).toHaveTextContent(/i = 1/);
    expect(bodyRows[0]).toHaveTextContent(/R_PC,1/);
    expect(bodyRows[0]).toHaveTextContent(/φ =/);
    expect(bodyRows[1]).toHaveTextContent(/i = 2/);
    expect(bodyRows[1]).toHaveTextContent(/R_PC,2/);
    expect(bodyRows[1]).toHaveTextContent(/φ =/);
    expect(vectorPanel.querySelectorAll('.katex-error')).toHaveLength(0);

    // 2) AUD-MA5-04: Con TP3-Ej9 en "Ver todo desarrollado" hay 3 SVG exportables seleccionables por botón local o menú Header
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP3-Ej9/i }));
    expect(findAllChartSvgs(document)).toHaveLength(3);

    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-chart');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    // Exportación directa desde botón SVG de TimeResponseChart (gráfico 3)
    const tilExportBtn = screen.getByRole('button', {
      name: /Descargar Respuesta temporal y\(t\).*en SVG/i,
    });
    await user.click(tilExportBtn);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);

    // Exportación seleccionando el gráfico 3 desde el menú "Proyecto" del Header
    await user.click(screen.getByRole('button', { name: /Proyecto y exportación/i }));
    const chartSelect = screen.getByLabelText(/Gráfico activo \(3\)/i);
    await user.selectOptions(chartSelect, '2');
    await user.click(screen.getByRole('menuitem', { name: /Descargar gráfico SVG/i }));
    expect(anchorClickSpy).toHaveBeenCalledTimes(2);
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('status')).toHaveTextContent(/respuesta-temporal/i);

    createUrlSpy.mockRestore();
    revokeUrlSpy.mockRestore();
    anchorClickSpy.mockRestore();
  });
});
