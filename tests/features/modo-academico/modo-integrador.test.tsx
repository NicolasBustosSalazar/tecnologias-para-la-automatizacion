import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../src/App';
import { findAllChartSvgs, serializeSvgElement } from '../../../src/core/export/chartExport';
import * as residuesTilModule from '../../../src/core/math/residues/til';
import * as rootLocusModule from '../../../src/core/math/root-locus';
import * as routhModule from '../../../src/core/math/routh';
import { parseCtrlProjJson } from '../../../src/core/persistence/ctrlprojSchema';
import { clearPersistedState } from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

vi.mock('../../../src/core/math/routh', { spy: true });
vi.mock('../../../src/core/math/root-locus', { spy: true });
vi.mock('../../../src/core/math/residues/til', { spy: true });

async function openModoIntegrador(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
  const nav = screen.getByRole('complementary', { name: /Módulos del Modo Académico/i });
  await user.click(within(nav).getByRole('button', { name: /Modo Integrador/i }));
  await screen.findByRole(
    'region',
    { name: /Resumen ejecutivo del Modo Integrador/i },
    { timeout: 5000 }
  );
}

async function selectPreset(user: ReturnType<typeof userEvent.setup>, nameRegex: RegExp) {
  await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
  await user.click(screen.getByRole('menuitem', { name: nameRegex }));
}

describe('Modo Integrador estilo TP8 (RF-25, RF-02, RF-03, RF-31, SUP-03, CU-12, CT-10) — TC-MA12-01..TC-MA12-03', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-MA12-01 (RF-25, CT-10, CU-12, RF-03, RF-05): en TP8-Ej2 recorre las 6 etapas encadenadas y en "Ver todo desarrollado" muestra Bloques, Radiografía, Routh (+ desplazamiento), LGR (ruptura s=-4, K=14), Transitoria (K=20), Diseño Inverso (7%..9% -> 36,33..41,23) y curva y(t) sin cambiar de módulo', async () => {
    const user = userEvent.setup();
    await openModoIntegrador(user);
    await selectPreset(user, /TP8-Ej2/i);

    const flowRegion = screen.getByRole('region', {
      name: /Desarrollo encadenado del Modo Integrador/i,
    });

    // Modo paso a paso por defecto: 6 etapas encadenadas
    expect(flowRegion).toHaveTextContent(/Paso 1 de 6/i);
    expect(flowRegion.querySelector('[data-integrator-stage="blocks"]')).not.toBeNull();
    expect(flowRegion.querySelector('[data-integrator-stage="blocks"]')).toHaveTextContent(
      /Reducción canónica|Forma canónica/i
    );

    // Etapa 2: Radiografía del Sistema (4 tarjetas nodales)
    await user.click(within(flowRegion).getByRole('button', { name: /Paso siguiente/i }));
    expect(flowRegion).toHaveTextContent(/Paso 2 de 6/i);
    const radioStage = flowRegion.querySelector('[data-integrator-stage="radiography"]');
    expect(radioStage).not.toBeNull();
    expect(radioStage!.querySelectorAll('[data-radiography-card]')).toHaveLength(4);

    // Etapa 3: Estabilidad Routh-Hurwitz y Desplazamiento de Eje
    await user.click(within(flowRegion).getByRole('button', { name: /Paso siguiente/i }));
    expect(flowRegion).toHaveTextContent(/Paso 3 de 6/i);
    const routhStage = flowRegion.querySelector<HTMLElement>('[data-integrator-stage="routh"]');
    expect(routhStage).not.toBeNull();
    expect(routhStage).toHaveTextContent(/Tabla de Routh-Hurwitz/i);
    expect(routhStage).toHaveTextContent(/K > 0/i);
    expect(
      within(routhStage!).getByRole('region', { name: /Desplazamiento de eje/i })
    ).toBeInTheDocument();

    // Aplicar desplazamiento de eje en -1 dentro de la Etapa 3 del integrador (RF-15 en RF-25)
    const shiftRegion = within(routhStage!).getByRole('region', { name: /Desplazamiento de eje/i });
    await user.click(within(shiftRegion).getByRole('button', { name: /Aplicar desplazamiento/i }));
    expect(shiftRegion).toHaveTextContent(/Polos en \(−1, 0\)|Polos en \(-1, 0\)/i);

    // Etapa 4: Lugar Geométrico de las Raíces (7 Reglas, ruptura s=-4, K=14)
    await user.click(within(flowRegion).getByRole('button', { name: /Paso siguiente/i }));
    expect(flowRegion).toHaveTextContent(/Paso 4 de 6/i);
    const lgrStage = flowRegion.querySelector<HTMLElement>('[data-integrator-stage="root-locus"]');
    expect(lgrStage).not.toBeNull();
    expect(lgrStage).toHaveTextContent(/-4|−4/);
    expect(lgrStage).toHaveTextContent(/14/);
    expect(lgrStage!.querySelector('[data-splane-element="breakaway-point"]')).not.toBeNull();

    // Etapa 5: Parámetros Transitorios (doble método) y Diseño Inverso
    await user.click(within(flowRegion).getByRole('button', { name: /Paso siguiente/i }));
    expect(flowRegion).toHaveTextContent(/Paso 5 de 6/i);
    const transInverseStage = flowRegion.querySelector<HTMLElement>(
      '[data-integrator-stage="transient-inverse"]'
    );
    expect(transInverseStage).not.toBeNull();
    expect(transInverseStage).toHaveTextContent(/4,69/);
    expect(transInverseStage).toHaveTextContent(/0,85|0,853/);
    expect(
      transInverseStage!.querySelector('[data-transient-alert="displaced-poles"]')
    ).not.toBeNull();

    // Etapa 6: Métricas temporales, TIL y Curva y(t)
    await user.click(within(flowRegion).getByRole('button', { name: /Paso siguiente/i }));
    expect(flowRegion).toHaveTextContent(/Paso 6 de 6/i);
    const timeStage = flowRegion.querySelector<HTMLElement>(
      '[data-integrator-stage="time-response"]'
    );
    expect(timeStage).not.toBeNull();
    expect(timeStage).toHaveTextContent(/2,73|2,727/);
    expect(timeStage).toHaveTextContent(/1,06|1,058/);
    expect(timeStage).toHaveTextContent(/0,59|0,592/);
    expect(timeStage!.querySelector('[data-transient-alert="ts1-not-viable"]')).not.toBeNull();
    expect(timeStage!.querySelector('[data-time-element="curve-y"]')).not.toBeNull();

    // Activar "Ver todo desarrollado": las 6 etapas conviven en pantalla simultáneamente
    await user.click(within(flowRegion).getByRole('button', { name: /Ver todo desarrollado/i }));
    expect(flowRegion.querySelectorAll('[data-integrator-stage]')).toHaveLength(6);

    // Resolver Diseño Inverso 7% <= S_p <= 9% en TP8-Ej2 (CT-10: 36,33 <= K <= 41,23) sin salir del integrador
    const inverseRegion = within(flowRegion).getByRole('region', { name: /Diseño Inverso/i });
    const minSpInput = within(inverseRegion).getByLabelText(/Sobrepico mínimo/i);
    const maxSpInput = within(inverseRegion).getByLabelText(/Sobrepico máximo/i);
    await user.clear(minSpInput);
    await user.type(minSpInput, '7');
    await user.clear(maxSpInput);
    await user.type(maxSpInput, '9');
    await user.click(within(inverseRegion).getByRole('button', { name: /Calcular diseño inverso/i }));

    expect(inverseRegion).toHaveTextContent(/0,61|0,608/);
    expect(inverseRegion).toHaveTextContent(/0,65|0,646/);
    expect(inverseRegion).toHaveTextContent(/36,33/);
    expect(inverseRegion).toHaveTextContent(/41,23|41,235/);

    // Aplicar K al sistema activo y comprobar sincronización inmediata en Etapa 6
    await user.click(
      within(inverseRegion).getByRole('button', { name: /Aplicar al sistema activo/i })
    );
    const appliedK = useControlStore.getState().activeSystem.gainK;
    expect(appliedK).toBeGreaterThanOrEqual(36.33);
    expect(appliedK).toBeLessThanOrEqual(41.24);
    expect(
      flowRegion.querySelector('[data-integrator-stage="time-response"] [data-transient-alert="ts1-not-viable"]')
    ).toBeNull();

    // Sin cambiar de módulo, 0 errores KaTeX, leyendas visibles y SVGs exportables
    expect(useControlStore.getState().ui.activeModule).toBe('modo-integrador');
    expect(document.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(
      screen.getAllByRole('region', {
        name: /Leyenda de (símbolos del plano s|referencias de la respuesta temporal)/i,
      }).length
    ).toBeGreaterThanOrEqual(2);
    const svgs = findAllChartSvgs();
    expect(svgs.length).toBeGreaterThanOrEqual(3);
    for (const svg of svgs) {
      expect(serializeSvgElement(svg).ok).toBe(true);
    }
  });

  it('TC-MA12-02 (RF-25, RF-02, CU-12, SEC-03): exporta .ctrlproj válido reimportable e invoca window.print() con cabecera imprimible y resultados en el DOM', async () => {
    const user = userEvent.setup();
    await openModoIntegrador(user);
    await selectPreset(user, /TP8-Ej2/i);

    const summaryHeader = screen.getByRole('region', {
      name: /Resumen ejecutivo del Modo Integrador/i,
    });
    expect(summaryHeader).toHaveAttribute('data-integrator-print-header', 'true');
    expect(summaryHeader).toHaveTextContent(
      /Tecnologías para la Automatización \(ex Teoría de Control\)/i
    );
    expect(summaryHeader).toHaveTextContent(/TP8 - Ej\. 2/i);
    expect(summaryHeader).toHaveTextContent(/2,73|2,727/);
    expect(summaryHeader).toHaveTextContent(/0,59|0,592/);
    expect(summaryHeader).toHaveTextContent(/14/);

    // Activar vista completa para impresión integral
    const flowRegion = screen.getByRole('region', {
      name: /Desarrollo encadenado del Modo Integrador/i,
    });
    await user.click(within(flowRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    // 1) Invocar "Imprimir resumen PDF" desde el Modo Integrador
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    await user.click(
      within(summaryHeader).getByRole('button', { name: /Imprimir resumen PDF/i })
    );
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();

    // 2) Exportar .ctrlproj desde el Modo Integrador y verificar esquema + reimportación íntegra
    let capturedBlob: Blob | null = null;
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockImplementation((obj) => {
      capturedBlob = obj as Blob;
      return 'blob:mock-integrador-ctrlproj';
    });
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await user.click(
      within(summaryHeader).getByRole('button', { name: /Exportar proyecto \(\.ctrlproj\)/i })
    );

    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:mock-integrador-ctrlproj');
    expect(within(summaryHeader).getByRole('status')).toHaveTextContent(/\.ctrlproj/i);
    expect(capturedBlob).not.toBeNull();

    const exportedJson = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('No se pudo leer el Blob exportado.'));
      reader.readAsText(capturedBlob!);
    });

    createUrlSpy.mockRestore();
    revokeUrlSpy.mockRestore();
    clickSpy.mockRestore();

    // Validar estrictamente contra CtrlProjFileV1 (SEC-03) y reimportar tras cambiar de preset
    const validated = parseCtrlProjJson(exportedJson);
    expect(validated.schemaVersion).toBe('1.0.0');
    expect(validated.ui.activeModule).toBe('modo-integrador');
    expect(validated.project.sourcePresetId).toBe('TP8-Ej2');
    expect(validated.project.gainK).toBe(20);

    act(() => {
      useControlStore.getState().loadPreset('TP6-Ej4');
    });
    expect(useControlStore.getState().activeSystem.sourcePresetId).toBe('TP6-Ej4');

    let reimportOk = false;
    act(() => {
      reimportOk = useControlStore.getState().importProjectJson(exportedJson).ok;
    });
    expect(reimportOk).toBe(true);
    expect(useControlStore.getState().ui.activeModule).toBe('modo-integrador');
    expect(useControlStore.getState().activeSystem.sourcePresetId).toBe('TP8-Ej2');
    expect(useControlStore.getState().activeSystem.gainK).toBe(20);
  });

  it('TC-MA12-03 (SUP-03, RF-31, RF-25): bloquea modo-integrador con sistema solo P(s), solo q(s) o solo G(s)H(s) mostrando aviso explicativo y accesos a los módulos habilitados', async () => {
    const user = userEvent.setup();
    await openModoIntegrador(user);

    const directPanel = screen.getByRole('region', { name: /Ingreso directo de expresiones/i });
    const sidebar = screen.getByRole('complementary', { name: /Módulos del Modo Académico/i });

    // 1) Ingresar solo G(s)H(s) (modo b) -> Modo Integrador bloqueado por SUP-03
    await user.click(
      within(directPanel).getByRole('radio', { name: /\(b\) Lazo abierto G\(s\)H\(s\)/i })
    );
    const ghInput = within(directPanel).getByLabelText(/Expresión de G\(s\)H\(s\)/i);
    await user.clear(ghInput);
    await user.type(ghInput, 'K/(s(s+4))');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    expect(within(sidebar).getByRole('button', { name: /Modo Integrador/i })).toBeDisabled();
    const blockedBannerGH = screen.getByRole('region', {
      name: /Módulo no disponible para el modo actual/i,
    });
    expect(blockedBannerGH).toHaveTextContent(/SUP-03/i);
    expect(
      within(blockedBannerGH).getByRole('button', { name: /Ir a Estabilidad \(Routh-Hurwitz\)/i })
    ).toBeInTheDocument();
    expect(
      within(blockedBannerGH).getByRole('button', { name: /Ir a Lugar de las Raíces/i })
    ).toBeInTheDocument();

    // 2) Ingresar solo P(s) (modo c) -> Modo Integrador bloqueado por SUP-03
    await user.click(
      within(directPanel).getByRole('radio', { name: /\(c\) Lazo cerrado P\(s\)/i })
    );
    const pInput = within(directPanel).getByLabelText(/Expresión de P\(s\)/i);
    await user.clear(pInput);
    await user.type(pInput, '15(s+2)/((s+3)(s+10))');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    expect(within(sidebar).getByRole('button', { name: /Modo Integrador/i })).toBeDisabled();
    const blockedBannerP = screen.getByRole('region', {
      name: /Módulo no disponible para el modo actual/i,
    });
    expect(blockedBannerP).toHaveTextContent(/SUP-03/i);
    expect(blockedBannerP).toHaveTextContent(/G\(s\)H\(s\)/i);
    expect(
      within(blockedBannerP).getByRole('button', { name: /Ir a Residuos Gráficos y TIL/i })
    ).toBeInTheDocument();
    expect(
      within(blockedBannerP).getByRole('button', { name: /Ir a Estabilidad \(Routh-Hurwitz\)/i })
    ).toBeInTheDocument();
    expect(
      within(blockedBannerP).getByRole('button', { name: /Ir a Respuesta Transitoria/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: /Resumen ejecutivo del Modo Integrador/i })
    ).toBeNull();

    // 3) Ingresar solo q(s) (modo d) -> Modo Integrador bloqueado, solo Routh habilitado
    await user.click(
      within(directPanel).getByRole('radio', { name: /\(d\) Polinomio característico q\(s\)/i })
    );
    const qInput = within(directPanel).getByLabelText(/Polinomio o ecuación característica q\(s\)/i);
    await user.clear(qInput);
    await user.type(qInput, 's^3 + 6s^2 + 12s + K = 0');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    expect(within(sidebar).getByRole('button', { name: /Modo Integrador/i })).toBeDisabled();
    const blockedBannerQ = screen.getByRole('region', {
      name: /Módulo no disponible para el modo actual/i,
    });
    expect(blockedBannerQ).toHaveTextContent(/Routh-Hurwitz/i);
    const goRouthBtn = within(blockedBannerQ).getByRole('button', {
      name: /Ir a Estabilidad \(Routh-Hurwitz\)/i,
    });
    expect(within(blockedBannerQ).getAllByRole('button')).toHaveLength(1);

    await user.click(goRouthBtn);
    expect(useControlStore.getState().ui.activeModule).toBe('estabilidad-routh');
  });

  it('regresión AUD-MA-01 / AUD-MA-03 / AUD-MA-05 (RF-25, RF-24, RF-15, RNF-01): conserva desplazamiento de eje al variar K en TP8-Ej2 y sincroniza Etapa 1 tras aplicar H en TP3-Ej8', async () => {
    const user = userEvent.setup();
    await openModoIntegrador(user);
    await selectPreset(user, /TP8-Ej2/i);

    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo encadenado del Modo Integrador/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    // 1) AUD-MA-01: al variar K en TP8-Ej2 no se recomputan Routh ni LGR y TIL se calcula una sola vez (sin duplicación)
    const routhStage = stepsRegion.querySelector('[data-integrator-stage="routh"]') as HTMLElement;
    const routhTableElBefore = within(routhStage).getByRole('region', {
      name: /Tabla de Routh-Hurwitz/i,
    });

    vi.mocked(routhModule.evaluateRouth).mockClear();
    vi.mocked(rootLocusModule.computeRootLocus).mockClear();
    vi.mocked(residuesTilModule.computeResiduesAndTil).mockClear();

    act(() => {
      useControlStore.getState().setGainK(25);
    });

    expect(routhModule.evaluateRouth).toHaveBeenCalledTimes(0);
    expect(rootLocusModule.computeRootLocus).toHaveBeenCalledTimes(0);
    // 1 en analyzeTransientResponse + 1 en tilData (0 duplicadas en GainSliderSyncPanel gracias a precomputedTil)
    expect(residuesTilModule.computeResiduesAndTil).toHaveBeenCalledTimes(2);
    expect(
      within(routhStage).getByRole('region', { name: /Tabla de Routh-Hurwitz/i })
    ).toBe(routhTableElBefore);

    // 2) AUD-MA-05: aplicar desplazamiento -1 en Etapa 3 y variar K conserva y recalcula el desplazamiento
    const shiftRegion = within(routhStage).getByRole('region', { name: /Desplazamiento de eje/i });
    await user.click(within(shiftRegion).getByRole('button', { name: /Aplicar desplazamiento/i }));
    expect(within(shiftRegion).getByTestId('axis-shift-between-count')).toBeInTheDocument();

    act(() => {
      useControlStore.getState().setGainK(30);
    });
    expect(within(shiftRegion).getByTestId('axis-shift-between-count')).toBeInTheDocument();
    expect(shiftRegion.querySelector('[data-splane-element="shifted-axis"]')).not.toBeNull();

    // 3) AUD-MA-03: cargar TP3-Ej8 (diagrama de 7 nodos), aplicar H = 0,9 en Etapa 5 y confirmar Etapa 1 sincronizada
    act(() => {
      useControlStore.getState().loadPreset('TP3-Ej8');
    });
    const blocksStageBefore = stepsRegion.querySelector(
      '[data-integrator-stage="blocks"]'
    ) as HTMLElement;
    expect(blocksStageBefore).toHaveTextContent(/7 nodos/i);

    const transientStage = stepsRegion.querySelector(
      '[data-integrator-stage="transient-inverse"]'
    ) as HTMLElement;
    const inverseRegion = within(transientStage).getByRole('region', { name: /Diseño Inverso/i });
    await user.click(
      within(inverseRegion).getByRole('tab', { name: /Error estacionario nulo/i })
    );
    await user.click(
      within(inverseRegion).getByRole('button', { name: /Despejar realimentación H/i })
    );
    await user.click(within(inverseRegion).getByRole('button', { name: /Calcular diseño inverso/i }));
    await user.click(
      within(inverseRegion).getByRole('button', { name: /Aplicar al sistema activo/i })
    );

    expect(useControlStore.getState().activeSystem.blockDiagram).toBeUndefined();
    expect(useControlStore.getState().activeSystem.sourcePresetId).toBeUndefined();
    const blocksStageAfter = stepsRegion.querySelector(
      '[data-integrator-stage="blocks"]'
    ) as HTMLElement;
    expect(blocksStageAfter).not.toHaveTextContent(/7 nodos/i);
    expect(blocksStageAfter).toHaveTextContent(/0,9/);
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);
  });
});
