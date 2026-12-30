import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../src/App';
import { PRESETS_CATALOG, type PresetId } from '../../../src/data/presetsCatalog';
import { evaluatePolynomial } from '../../../src/core/math/polynomial/operations';
import { MAX_CTRLPROJ_BYTES } from '../../../src/core/persistence/ctrlprojSchema';
import { clearPersistedState, loadPersistedState } from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

const EXPECTED_PRESET_IDS: PresetId[] = [
  'TP3-Ej5',
  'TP3-Ej8',
  'TP3-Ej9',
  'TP4-Ej5',
  'TP5-Ej7',
  'TP6-Ej2a',
  'TP6-Ej4',
  'TP6-Ej6',
  'TP6-Ej8a',
  'TP6-Ej8c',
  'TP7-Ej1b',
  'TP8-Ej2',
];

describe('Catálogo de 12 presets, persistencia y controles de proyecto en Header (TC-03-01, RF-02, CU-02)', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-03-01a: incluye los 12 ejercicios obligatorios de RF-02 verificados numéricamente contra CT-01..CT-11', () => {
    expect(PRESETS_CATALOG).toHaveLength(12);
    expect(PRESETS_CATALOG.map((p) => p.id)).toEqual(EXPECTED_PRESET_IDS);

    for (const preset of PRESETS_CATALOG) {
      useControlStore.getState().loadPreset(preset.id);
      const state = useControlStore.getState().activeSystem;
      expect(state.sourcePresetId).toBe(preset.id);
      expect(state.radiography.characteristicPoly).toBeDefined();
      expect(state.radiography.characteristicEqLatex).toBeTruthy();
    }

    // Verificación puntual CT-01 (TP3-Ej8): G=K/(s+1), H=s+0.1 + diagrama de bloques inicial H1=s, H2=0.1
    useControlStore.getState().loadPreset('TP3-Ej8');
    const tp3Ej8 = useControlStore.getState().activeSystem;
    expect(tp3Ej8.radiography.closedLoopP?.den).toEqual([
      { constant: 1, kCoeff: 1 },
      { constant: 1, kCoeff: 0.1 },
    ]);
    expect(tp3Ej8.blockDiagram?.nodes.length).toBeGreaterThanOrEqual(5);
    expect(tp3Ej8.blockDiagram?.edges.length).toBeGreaterThanOrEqual(5);

    // Verificación puntual CT-02 (TP3-Ej5): solo P(s) -> LGR deshabilitado
    useControlStore.getState().loadPreset('TP3-Ej5');
    const tp3Ej5 = useControlStore.getState().activeSystem;
    expect(tp3Ej5.radiography.closedLoopPEvaluated).toEqual({
      num: [15, 30],
      den: [1, 13, 30],
    });
    expect(tp3Ej5.radiography.availableModules['lugar-raices'].enabled).toBe(false);

    // Verificación puntual CT-09 (TP5-Ej7, K=22): y(inf) = P(0) = 0.6875
    useControlStore.getState().loadPreset('TP5-Ej7');
    const tp5Eval = useControlStore.getState().activeSystem.radiography.closedLoopPEvaluated!;
    expect(
      evaluatePolynomial(tp5Eval.num, 0) / evaluatePolynomial(tp5Eval.den, 0)
    ).toBeCloseTo(0.6875, 10);

    // Verificación puntual CT-10 (TP8-Ej2, K=20): P_20 = 60/(s^2+8s+22), y(inf) = 30/11
    useControlStore.getState().loadPreset('TP8-Ej2');
    const tp8Eval = useControlStore.getState().activeSystem.radiography.closedLoopPEvaluated!;
    expect(tp8Eval).toEqual({ num: [60], den: [1, 8, 22] });
    expect(
      evaluatePolynomial(tp8Eval.num, 0) / evaluatePolynomial(tp8Eval.den, 0)
    ).toBeCloseTo(30 / 11, 10);

    // Verificación puntual CT-11 (TP4-Ej5, K=9): P_9 = 9/(s^2+6s+9)
    useControlStore.getState().loadPreset('TP4-Ej5');
    expect(useControlStore.getState().activeSystem.radiography.closedLoopPEvaluated).toEqual({
      num: [9],
      den: [1, 6, 9],
    });

    // Verificación puntual TP6-* (CT-04..CT-07): solo estabilidad-routh habilitado (SUP-03)
    for (const tp6Id of ['TP6-Ej2a', 'TP6-Ej4', 'TP6-Ej6', 'TP6-Ej8a', 'TP6-Ej8c'] as const) {
      useControlStore.getState().loadPreset(tp6Id);
      const avail = useControlStore.getState().activeSystem.radiography.availableModules;
      expect(avail['estabilidad-routh'].enabled).toBe(true);
      expect(avail['lugar-raices'].enabled).toBe(false);
      expect(avail['residuos-til'].enabled).toBe(false);
    }
  });

  it('TC-03-01b: permite seleccionar presets desde PresetMenu, editar projectName, persistir en localStorage y sobrevive cambio de modo', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));

    // Seleccionar TP7-Ej1b desde el menú de ejemplos del Header
    await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
    await user.click(screen.getByRole('menuitem', { name: /TP7-Ej1b/i }));

    expect(useControlStore.getState().activeSystem.sourcePresetId).toBe('TP7-Ej1b');

    // Editar nombre del proyecto desde el Header
    const nameInput = screen.getByLabelText(/Nombre del proyecto/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Práctica LGR 2do Orden');
    expect(useControlStore.getState().activeSystem.projectName).toBe('Práctica LGR 2do Orden');

    // Cambiar de modo y volver: el sistema activo y el nombre se preservan
    await user.click(screen.getByRole('button', { name: /^Modo Simulación$/i }));
    await user.click(screen.getByRole('button', { name: /^Modo Académico$/i }));

    expect(useControlStore.getState().activeSystem.sourcePresetId).toBe('TP7-Ej1b');
    expect(useControlStore.getState().activeSystem.projectName).toBe('Práctica LGR 2do Orden');

    // Persistencia en localStorage verificada
    const persisted = loadPersistedState();
    expect(persisted.data?.project.sourcePresetId).toBe('TP7-Ej1b');
    expect(persisted.data?.project.projectName).toBe('Práctica LGR 2do Orden');
  });

  it('TC-03-01c: controles de proyecto en Header manejan importación válida, archivo corrupto y descarga sin gráfico', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));

    // Exporta JSON válido de TP8-Ej2 y cambia a TP6-Ej4 dentro de act()
    let validJson = '';
    act(() => {
      useControlStore.getState().loadPreset('TP8-Ej2');
      useControlStore.getState().setProjectName('Backup TP8');
      validJson = useControlStore.getState().exportProjectJson();
      useControlStore.getState().loadPreset('TP6-Ej4');
    });
    expect(useControlStore.getState().activeSystem.sourcePresetId).toBe('TP6-Ej4');

    const fileInput = screen.getByLabelText(/Importar archivo \.ctrlproj/i) as HTMLInputElement;
    const validFile = new File([validJson], 'backup-tp8.ctrlproj', { type: 'application/json' });
    Object.defineProperty(validFile, 'text', { value: async () => validJson });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    expect(await screen.findByRole('status')).toHaveTextContent(/importado/i);
    expect(useControlStore.getState().activeSystem.sourcePresetId).toBe('TP8-Ej2');
    expect(useControlStore.getState().activeSystem.projectName).toBe('Backup TP8');

    // Exportar proyecto (.ctrlproj) desde el menú
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-ctrlproj');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await user.click(screen.getByRole('button', { name: /Proyecto y exportación/i }));
    await user.click(screen.getByRole('menuitem', { name: /Exportar proyecto/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/backup-tp8\.ctrlproj/i);
    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:mock-ctrlproj');
    createUrlSpy.mockRestore();
    revokeUrlSpy.mockRestore();
    clickSpy.mockRestore();

    // Intento de importar archivo corrupto muestra alerta sin perder estado actual
    const badFile = new File(['{"__proto__":{"x":1}}'], 'malicioso.ctrlproj', {
      type: 'application/json',
    });
    Object.defineProperty(badFile, 'text', { value: async () => '{"__proto__":{"x":1}}' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(useControlStore.getState().activeSystem.projectName).toBe('Backup TP8');

    // Abrir menú de exportación y pulsar Descargar gráfico SVG cuando no hay gráfico activo
    await user.click(screen.getByRole('button', { name: /Proyecto y exportación/i }));
    await user.click(screen.getByRole('menuitem', { name: /Descargar gráfico SVG/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/gráfico/i);

    // Cerrar notificación manualmente y restaurar título por defecto al vaciar y perder foco
    await user.click(screen.getByRole('button', { name: /Cerrar notificación/i }));
    expect(screen.queryByRole('alert')).toBeNull();

    const nameInput = screen.getByLabelText(/Nombre del proyecto/i);
    await user.clear(nameInput);
    fireEvent.blur(nameInput);
    expect(useControlStore.getState().activeSystem.projectName).toBe('Proyecto sin título');
  });

  it('AUD-F1-01 (regresión SEC-04, RF-02): rechaza archivos .ctrlproj > 256 KB antes de invocar file.text()', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));

    act(() => {
      useControlStore.getState().loadPreset('TP8-Ej2');
      useControlStore.getState().setProjectName('Proyecto Intacto');
    });

    const fileInput = screen.getByLabelText(/Importar archivo \.ctrlproj/i) as HTMLInputElement;
    const oversizedFile = new File(['{}'], 'gigante.ctrlproj', { type: 'application/json' });
    const textSpy = vi.fn(async () => '{}');
    Object.defineProperty(oversizedFile, 'size', { value: MAX_CTRLPROJ_BYTES + 1024 });
    Object.defineProperty(oversizedFile, 'text', { value: textSpy });

    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/256 KB/i);
    expect(textSpy).not.toHaveBeenCalled();
    expect(useControlStore.getState().activeSystem.projectName).toBe('Proyecto Intacto');
  });
});
