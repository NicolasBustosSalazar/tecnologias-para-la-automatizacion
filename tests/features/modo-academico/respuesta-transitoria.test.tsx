import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../../src/App';
import { findAllChartSvgs, serializeSvgElement } from '../../../src/core/export/chartExport';
import { clearPersistedState } from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

async function openRespuestaTransitoria(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
  const nav = screen.getByRole('complementary', { name: /Módulos del Modo Académico/i });
  await user.click(within(nav).getByRole('button', { name: /Respuesta Transitoria/i }));
  await screen.findByRole(
    'region',
    { name: /Resumen de Respuesta Transitoria/i },
    { timeout: 5000 }
  );
}

async function selectPreset(user: ReturnType<typeof userEvent.setup>, nameRegex: RegExp) {
  await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
  await user.click(screen.getByRole('menuitem', { name: nameRegex }));
}

async function applyDirectClosedLoopP(
  user: ReturnType<typeof userEvent.setup>,
  expr: string,
  gainK = '1'
) {
  const directPanel = screen.getByRole('region', { name: /Ingreso directo de expresiones/i });
  await user.click(within(directPanel).getByRole('radio', { name: /Lazo cerrado P\(s\)/i }));
  const pInput = within(directPanel).getByLabelText(/Expresión de P\(s\)/i);
  const kInput = within(directPanel).getByLabelText(/Ganancia inicial K/i);
  await user.clear(pInput);
  await user.type(pInput, expr);
  await user.clear(kInput);
  await user.type(kInput, gainK);
  await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));
}

describe('Respuesta Transitoria y Diseño Inverso UI (RF-21..RF-24, CU-10, CU-11, CT-09..CT-11) — TC-MA11-01..TC-MA11-03', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-MA11-01 (RF-21, RF-22, CT-09, CT-10, SRS 2.1/2.2/2.3): en TP5-Ej7 y TP8-Ej2 muestra doble método paralelo, alerta de polos desplazados, alertas de inviabilidad de banda, tabla de regímenes, banda configurable t_{sx%} y TimeResponseChart', async () => {
    const user = userEvent.setup();
    await openRespuestaTransitoria(user);

    // 1) Cargar TP5-Ej7 (K = 22, CT-09) y desplegar "Ver todo desarrollado"
    await selectPreset(user, /TP5-Ej7/i);

    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Respuesta Transitoria/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    // Verificar doble método paralelo (Pitágoras + Igualación a forma estándar)
    const dualRegion = within(stepsRegion).getByRole('region', {
      name: /Parámetros del sistema por doble método/i,
    });
    expect(dualRegion).toHaveTextContent(/Método Gráfico \(Pitágoras/i);
    expect(dualRegion).toHaveTextContent(/Igualación a la Forma Estándar/i);
    expect(dualRegion).toHaveTextContent(/5,66|5,657/);
    expect(dualRegion).toHaveTextContent(/0,71|0,707/);
    expect(dualRegion).toHaveTextContent(/0,69|0,688/);

    // Alerta obligatoria de polos desplazados del origen (SRS Sec. 2.3 #1)
    const displacedAlert = dualRegion.querySelector('[data-transient-alert="displaced-poles"]');
    expect(displacedAlert).not.toBeNull();
    expect(displacedAlert).toHaveTextContent(/polos.*desplazados/i);

    // Tabla de regímenes de ζ verificada (fórmula real sin j para ζ > 1, rango óptimo y umbral 0,69)
    expect(dualRegion).toHaveTextContent(/Sobreamortiguado/i);
    expect(dualRegion).toHaveTextContent(/Críticamente amortiguado/i);
    expect(dualRegion).toHaveTextContent(/Subamortiguado/i);
    expect(dualRegion).toHaveTextContent(/Oscilatorio permanente/i);
    expect(dualRegion).toHaveTextContent(/0,4 < ζ < 0,8/);
    expect(dualRegion).toHaveTextContent(/0,69/);
    expect(dualRegion.querySelector('[data-active-regime="underdamped"]')).not.toBeNull();

    // SPlaneChart en método gráfico con vectores celestes y arco angular φ
    expect(dualRegion.querySelectorAll('[data-splane-element="pole"]').length).toBeGreaterThanOrEqual(2);
    expect(dualRegion.querySelectorAll('[data-splane-element="vector"]').length).toBeGreaterThanOrEqual(1);
    expect(dualRegion.querySelectorAll('[data-splane-element="angle-arc"]').length).toBeGreaterThanOrEqual(1);

    // Métricas de TP5-Ej7 (S_p% = 4,32% < 5% -> alerta ts5-not-viable)
    const metricsRegion = within(stepsRegion).getByRole('region', {
      name: /Métricas temporales y bandas sobre y\(t\)/i,
    });
    expect(metricsRegion).toHaveTextContent(/4,32|4,321/);
    const ts5Alert = metricsRegion.querySelector('[data-transient-alert="ts5-not-viable"]');
    expect(ts5Alert).not.toBeNull();
    expect(ts5Alert).toHaveTextContent(/2%/);
    expect(metricsRegion.querySelector('[data-time-element="curve-y"]')).not.toBeNull();
    expect(metricsRegion.querySelector('[data-time-element="final-value"]')).not.toBeNull();
    expect(
      metricsRegion.querySelectorAll('[data-time-element="settling-band"]').length
    ).toBeGreaterThanOrEqual(1);
    expect(
      metricsRegion.querySelectorAll('[data-time-element="marker"]').length
    ).toBeGreaterThanOrEqual(3);

    // 2) Cargar TP8-Ej2 (K = 20, CT-10)
    await selectPreset(user, /TP8-Ej2/i);

    const updatedDual = within(stepsRegion).getByRole('region', {
      name: /Parámetros del sistema por doble método/i,
    });
    const updatedMetrics = within(stepsRegion).getByRole('region', {
      name: /Métricas temporales y bandas sobre y\(t\)/i,
    });

    // CT-10: y(∞)=2,73, ω_n=4,69, ζ=0,85, t_c=1,06, t_p=1,28, S_p%=0,59%, t_r=0,53, t_s5=0,75, t_s2=1, t_s1=1,15
    expect(updatedDual.querySelector('[data-transient-alert="displaced-poles"]')).not.toBeNull();
    expect(updatedDual).toHaveTextContent(/4,69/);
    expect(updatedDual).toHaveTextContent(/0,85|0,853/);
    expect(updatedMetrics).toHaveTextContent(/2,73|2,727/);
    expect(updatedMetrics).toHaveTextContent(/1,06|1,058/);
    expect(updatedMetrics).toHaveTextContent(/1,28|1,283/);
    expect(updatedMetrics).toHaveTextContent(/0,59|0,592/);
    expect(updatedMetrics).toHaveTextContent(/0,53|0,529/);
    expect(updatedMetrics).toHaveTextContent(/0,75/);
    expect(updatedMetrics).toHaveTextContent(/1,15/);

    // Alerta obligatoria S_p% < 1% en TP8-Ej2 con K = 20
    const ts1Alert = updatedMetrics.querySelector('[data-transient-alert="ts1-not-viable"]');
    expect(ts1Alert).not.toBeNull();
    expect(ts1Alert).toHaveTextContent(/1%/);

    // 3) Configurar banda t_{sx%} = 0,5% (logarítmica: ln(0,005)/(-4) ≈ 1,325 s)
    const bandInput = within(updatedMetrics).getByLabelText(/Banda de establecimiento configurable/i);
    await user.clear(bandInput);
    await user.type(bandInput, '0,5');
    await user.click(within(updatedMetrics).getByRole('button', { name: /Calcular banda/i }));

    expect(updatedMetrics).toHaveTextContent(/1,32|1,325/);
    expect(updatedMetrics).toHaveTextContent(/0,5%/);

    // Caso negativo sobre banda configurable: x% = 100 muestra error controlado sin NaN
    await user.clear(bandInput);
    await user.type(bandInput, '100');
    await user.click(within(updatedMetrics).getByRole('button', { name: /Calcular banda/i }));
    expect(updatedMetrics.querySelector('[data-custom-band-error="true"]')).toHaveTextContent(
      /entre 0 y 100/i
    );

    // Verificar 0 errores KaTeX, leyendas visibles (RF-05) y SVGs exportables
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(
      screen.getAllByRole('region', {
        name: /Leyenda de (símbolos del plano s|referencias de la respuesta temporal)/i,
      }).length
    ).toBeGreaterThanOrEqual(2);
    const svgs = findAllChartSvgs();
    expect(svgs.length).toBeGreaterThanOrEqual(2);
    for (const svg of svgs) {
      expect(serializeSvgElement(svg).ok).toBe(true);
    }
  });

  it('TC-MA11-02 (RF-23, CU-10 FA-01/FA-02, SUP-01, SUP-02): orden 3 dominante etiqueta "Aproximación por Polos Dominantes"; orden 3 no dominante y cero cercano bloquean fórmulas de 2.º orden y miden sobre y(t)', async () => {
    const user = userEvent.setup();
    await openRespuestaTransitoria(user);

    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Respuesta Transitoria/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    // 1) Orden 3 dominante: polos en -1 ± j y -10 (cociente 10 >= 5, sin ceros)
    await applyDirectClosedLoopP(user, '20/((s+10)*(s^2+2s+2))');

    expect(
      stepsRegion.querySelector('[data-transient-mode="dominant-poles-approx"]')
    ).not.toBeNull();
    expect(stepsRegion).toHaveTextContent(/Aproximación por Polos Dominantes/i);
    expect(stepsRegion).toHaveTextContent(/10/);
    // Habilita el doble método sobre el 2.º orden equivalente
    expect(
      within(stepsRegion).getByRole('region', { name: /Parámetros del sistema por doble método/i })
    ).toBeInTheDocument();
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);

    // 2) Orden 3 NO dominante: polos en -1 ± j y -2 (cociente 2 < 5)
    await applyDirectClosedLoopP(user, '4/((s+2)*(s^2+2s+2))');

    expect(
      stepsRegion.querySelector('[data-transient-mode="numerical-higher-order"]')
    ).not.toBeNull();
    expect(stepsRegion.querySelector('[data-transient-alert="non-dominant"]')).not.toBeNull();
    expect(stepsRegion).toHaveTextContent(/fórmulas cerradas de 2\.º orden.*bloqueadas|bloquean las fórmulas cerradas de 2\.º orden/i);
    expect(stepsRegion).toHaveTextContent(/medición numérica/i);
    expect(stepsRegion).toHaveTextContent(/t_r = t_c\/2|tᵣ = t_c \/ 2/i);
    // No debe renderizar la tarjeta de doble método de 2.º orden
    expect(
      within(stepsRegion).queryByRole('region', {
        name: /Parámetros del sistema por doble método/i,
      })
    ).toBeNull();

    // 3) Orden 3 con polos -1 ± j y -10 pero cero cercano en s = -3 (SUP-02: |-3| < 5*1)
    await applyDirectClosedLoopP(user, '20*(s+3)/(3*(s+10)*(s^2+2s+2))');

    expect(
      stepsRegion.querySelector('[data-transient-mode="numerical-higher-order"]')
    ).not.toBeNull();
    expect(stepsRegion.querySelector('[data-transient-alert="non-dominant"]')).not.toBeNull();
    expect(stepsRegion).toHaveTextContent(/cero cercano/i);
    expect(
      within(stepsRegion).queryByRole('region', {
        name: /Parámetros del sistema por doble método/i,
      })
    ).toBeNull();
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);
  });

  it('TC-MA11-03 (RF-24, CT-10, CT-11, CU-11, SEC-04): en Diseño Inverso sobre TP8-Ej2 resuelve 7% <= S_p <= 9% (36,33 <= K <= 41,23), sombrea tramo en plano s, aplica K al store y rechaza entradas inválidas sin alterar el estado', async () => {
    const user = userEvent.setup();
    await openRespuestaTransitoria(user);
    await selectPreset(user, /TP8-Ej2/i);

    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Respuesta Transitoria/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    const inverseRegion = within(stepsRegion).getByRole('region', {
      name: /Diseño Inverso/i,
    });

    // 1) Modalidad por sobrepico: 7% <= S_p <= 9% en TP8-Ej2 (CT-10)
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
    // Sombreado del tramo de polos en SPlaneChart
    expect(
      inverseRegion.querySelectorAll('[data-splane-element="highlighted-segment"]').length
    ).toBeGreaterThanOrEqual(1);

    // Pulsar "Aplicar al sistema activo" y confirmar actualización de activeSystem.gainK y curva
    await user.click(
      within(inverseRegion).getByRole('button', { name: /Aplicar al sistema activo/i })
    );
    const appliedK = useControlStore.getState().activeSystem.gainK;
    expect(appliedK).toBeGreaterThanOrEqual(36.33);
    expect(appliedK).toBeLessThanOrEqual(41.24);

    // Con K dentro de [36,33; 41,23], el sobrepico ahora está entre 7% y 9% (desaparece alerta ts5-not-viable)
    const metricsAfterApply = within(stepsRegion).getByRole('region', {
      name: /Métricas temporales y bandas sobre y\(t\)/i,
    });
    expect(metricsAfterApply.querySelector('[data-transient-alert="ts5-not-viable"]')).toBeNull();
    expect(metricsAfterApply.querySelector('[data-transient-alert="ts1-not-viable"]')).toBeNull();

    // 2) Caso negativo 1: S_p = 120% -> error claro sin alterar activeSystem.gainK
    const gainBeforeInvalid = useControlStore.getState().activeSystem.gainK;
    await user.clear(maxSpInput);
    await user.type(maxSpInput, '120');
    await user.click(within(inverseRegion).getByRole('button', { name: /Calcular diseño inverso/i }));
    const errSp = inverseRegion.querySelector('[data-inverse-error="true"]');
    expect(errSp).not.toBeNull();
    expect(errSp).toHaveTextContent(/entre 0 y 100/i);
    expect(useControlStore.getState().activeSystem.gainK).toBe(gainBeforeInvalid);

    // 3) Modalidad por rango de K: primero caso válido [20, 40], luego caso negativo K_min > K_max
    await user.click(within(inverseRegion).getByRole('tab', { name: /Por rango de K/i }));
    const kMinInput = within(inverseRegion).getByLabelText(/Ganancia mínima K/i);
    const kMaxInput = within(inverseRegion).getByLabelText(/Ganancia máxima K/i);
    await user.clear(kMinInput);
    await user.type(kMinInput, '20');
    await user.clear(kMaxInput);
    await user.type(kMaxInput, '40');
    await user.click(within(inverseRegion).getByRole('button', { name: /Calcular diseño inverso/i }));
    expect(
      inverseRegion.querySelectorAll('[data-splane-element="highlighted-segment"]').length
    ).toBeGreaterThanOrEqual(1);

    await user.clear(kMinInput);
    await user.type(kMinInput, '50');
    await user.clear(kMaxInput);
    await user.type(kMaxInput, '20');
    await user.click(within(inverseRegion).getByRole('button', { name: /Calcular diseño inverso/i }));
    expect(inverseRegion.querySelector('[data-inverse-error="true"]')).toHaveTextContent(
      /no puede superar/i
    );
    expect(useControlStore.getState().activeSystem.gainK).toBe(gainBeforeInvalid);

    // 4) Modalidad por ζ y ω_n objetivo
    await user.click(within(inverseRegion).getByRole('tab', { name: /Por ζ y ωₙ objetivo/i }));
    const zetaTargetInput = within(inverseRegion).getByLabelText(/Amortiguamiento objetivo/i);
    const wnTargetInput = within(inverseRegion).getByLabelText(/Frecuencia natural objetivo/i);
    await user.clear(zetaTargetInput);
    await user.type(zetaTargetInput, '0,7');
    await user.clear(wnTargetInput);
    await user.type(wnTargetInput, '6');
    await user.click(within(inverseRegion).getByRole('button', { name: /Calcular diseño inverso/i }));
    expect(inverseRegion.querySelector('[data-inverse-error="true"]')).toBeNull();
    expect(inverseRegion).toHaveTextContent(/34/);

    // 5) Modalidad por error estacionario nulo (CT-11: TP4-Ej5 P(s) = K/(s+3)^2 => K = 9; y CT-12: G = 750 => H = 749/750)
    await selectPreset(user, /TP4-Ej5/i);
    await user.click(
      within(inverseRegion).getByRole('tab', { name: /Error estacionario nulo/i })
    );
    await user.click(within(inverseRegion).getByRole('button', { name: /Calcular diseño inverso/i }));
    expect(inverseRegion).toHaveTextContent(/K = 9/);

    await user.click(
      within(inverseRegion).getByRole('button', { name: /Despejar realimentación H/i })
    );
    await user.click(
      within(inverseRegion).getByRole('button', { name: /Cargar CT-12/i })
    );
    await user.click(within(inverseRegion).getByRole('button', { name: /Calcular diseño inverso/i }));
    expect(inverseRegion).toHaveTextContent(/H = 1|0,999/);
    expect(inverseRegion.querySelectorAll('.katex-error')).toHaveLength(0);
  });

  it('regresión AUD-MA-03 (RF-24, RF-02): aplicar realimentación H desde Diseño Inverso sobre TP3-Ej8 limpia blockDiagram y sourcePresetId obsoletos', async () => {
    const user = userEvent.setup();
    await openRespuestaTransitoria(user);
    await selectPreset(user, /TP3-Ej8/i);

    expect(useControlStore.getState().activeSystem.blockDiagram).toBeDefined();
    expect(useControlStore.getState().activeSystem.sourcePresetId).toBe('TP3-Ej8');

    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Respuesta Transitoria/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    const inverseRegion = within(stepsRegion).getByRole('region', {
      name: /Diseño Inverso/i,
    });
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

    const updated = useControlStore.getState().activeSystem;
    expect(updated.blockDiagram).toBeUndefined();
    expect(updated.sourcePresetId).toBeUndefined();
    expect(updated.H?.num[0]).toBeCloseTo(0.9, 6);
  });
});
