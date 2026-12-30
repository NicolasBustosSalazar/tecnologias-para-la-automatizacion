import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../src/App';
import { findAllChartSvgs, serializeSvgElement } from '../../../src/core/export/chartExport';
import { clearPersistedState } from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

async function openLugarRaices(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
  const nav = screen.getByRole('complementary', { name: /Módulos del Modo Académico/i });
  await user.click(within(nav).getByRole('button', { name: /Lugar de las Raíces/i }));
  await screen.findByRole(
    'region',
    { name: /Resumen del Lugar Geométrico de las Raíces/i },
    { timeout: 5000 }
  );
}

async function selectPreset(user: ReturnType<typeof userEvent.setup>, nameRegex: RegExp) {
  await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
  await user.click(screen.getByRole('menuitem', { name: nameRegex }));
}

describe('Lugar Geométrico de las Raíces UI (RF-16..RF-20, CU-09, CT-08, CT-10, RNF-01) — TC-MA09-01..TC-MA09-03', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-MA09-01 (RF-16, RF-17, CU-09 FA-01): en TP7-Ej1b avanza de Regla 1 a Regla 6, remueve limpiamente capas de Reglas 5–6 al volver a Regla 4, muestra las 7 capas en "Ver todo desarrollado" y valida Regla 5 en orden 3', async () => {
    const user = userEvent.setup();
    await openLugarRaices(user);
    await selectPreset(user, /TP7-Ej1b/i);

    const canvasRegion = screen.getByRole('region', {
      name: /Gráfico interactivo del Lugar Geométrico de las Raíces/i,
    });
    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de las 7 Reglas del LGR/i,
    });

    // Layout 2 columnas presente
    expect(document.querySelector('[data-lgr-layout="two-column"]')).not.toBeNull();
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);

    // Regla 1: solo polos de lazo abierto (p1 = 0, p2 = -4), sin capas de reglas 2..7
    expect(canvasRegion).toHaveAttribute('data-lgr-visible-rules', '1');
    expect(canvasRegion.querySelectorAll('[data-splane-element="pole"]')).toHaveLength(2);
    expect(canvasRegion.querySelectorAll('[data-splane-element="real-axis-segment"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="asymptote"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="breakaway-point"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="stability-regions"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="test-point"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="angle-arc"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="vector"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="loci-branch"]')).toHaveLength(0);

    // Avanzar secuencialmente hasta Regla 6 verificando capas progresivas
    const nextBtn = () => within(stepsRegion).getByRole('button', { name: /Paso siguiente/i });

    await user.click(nextBtn()); // Regla 2
    expect(canvasRegion).toHaveAttribute('data-lgr-visible-rules', '1,2');
    expect(canvasRegion.querySelectorAll('[data-splane-element="real-axis-segment"]')).toHaveLength(1);

    await user.click(nextBtn()); // Regla 3
    expect(canvasRegion).toHaveAttribute('data-lgr-visible-rules', '1,2,3');
    expect(canvasRegion.querySelectorAll('[data-splane-element="asymptote"]')).toHaveLength(2);
    expect(canvasRegion.querySelectorAll('[data-splane-element="asymptote-centroid"]')).toHaveLength(1);

    await user.click(nextBtn()); // Regla 4
    expect(canvasRegion).toHaveAttribute('data-lgr-visible-rules', '1,2,3,4');
    expect(canvasRegion.querySelectorAll('[data-splane-element="breakaway-point"]')).toHaveLength(1);

    await user.click(nextBtn()); // Regla 5 (2.º orden -> informa que no corresponde, muestra regiones SPI/SPD)
    expect(canvasRegion).toHaveAttribute('data-lgr-visible-rules', '1,2,3,4,5');
    expect(canvasRegion.querySelectorAll('[data-splane-element="stability-regions"]')).toHaveLength(1);
    expect(stepsRegion).toHaveTextContent(/no corresponde/i);

    await user.click(nextBtn()); // Regla 6
    expect(canvasRegion).toHaveAttribute('data-lgr-visible-rules', '1,2,3,4,5,6');
    expect(canvasRegion.querySelectorAll('[data-splane-element="test-point"]')).toHaveLength(1);
    expect(canvasRegion.querySelectorAll('[data-splane-element="angle-arc"]')).toHaveLength(2);
    expect(canvasRegion.querySelectorAll('[data-splane-element="vector"]')).toHaveLength(2);

    // Retroceder de Regla 6 a Regla 4 (CU-09 FA-01): remoción limpia de capas de Reglas 5 y 6
    const prevBtn = () => within(stepsRegion).getByRole('button', { name: /Paso anterior/i });
    await user.click(prevBtn()); // Regla 5
    await user.click(prevBtn()); // Regla 4

    expect(canvasRegion).toHaveAttribute('data-lgr-visible-rules', '1,2,3,4');
    expect(canvasRegion.querySelectorAll('[data-splane-element="pole"]')).toHaveLength(2);
    expect(canvasRegion.querySelectorAll('[data-splane-element="real-axis-segment"]')).toHaveLength(1);
    expect(canvasRegion.querySelectorAll('[data-splane-element="asymptote"]')).toHaveLength(2);
    expect(canvasRegion.querySelectorAll('[data-splane-element="breakaway-point"]')).toHaveLength(1);
    // Capas de Reglas 5, 6 y 7 removidas por completo del SVG
    expect(canvasRegion.querySelectorAll('[data-splane-element="stability-regions"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="jw-crossing"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="test-point"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="angle-arc"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="vector"]')).toHaveLength(0);
    expect(canvasRegion.querySelectorAll('[data-splane-element="loci-branch"]')).toHaveLength(0);

    // "Ver todo desarrollado": despliega las 7 tarjetas y las 7 capas completas sin errores KaTeX
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));
    expect(canvasRegion).toHaveAttribute('data-lgr-visible-rules', '1,2,3,4,5,6,7');
    expect(canvasRegion.querySelectorAll('[data-splane-element="loci-branch"]')).toHaveLength(2);
    expect(canvasRegion.querySelectorAll('[data-splane-element="test-point"]')).toHaveLength(1);
    expect(canvasRegion.querySelectorAll('[data-splane-element="vector"]')).toHaveLength(2);
    expect(canvasRegion.querySelectorAll('[data-splane-element="closed-loop-pole"]')).toHaveLength(2);
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);

    // Verificación de Regla 5 en 3.er orden (s^3 + 3s^2 + 2s + K = 0 -> K_crit = 6, ±j√2)
    const directPanel = screen.getByRole('region', { name: /Ingreso directo de expresiones/i });
    const gInput = within(directPanel).getByLabelText(/Expresión de G\(s\)/i);
    const hInput = within(directPanel).getByLabelText(/Expresión de H\(s\)/i);
    await user.clear(gInput);
    await user.type(gInput, 'K/(s*(s+1)*(s+2))');
    await user.clear(hInput);
    await user.type(hInput, '1');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    expect(canvasRegion.querySelectorAll('[data-splane-element="jw-crossing"]')).toHaveLength(1);
    const updatedStepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de las 7 Reglas del LGR/i,
    });
    expect(updatedStepsRegion).toHaveTextContent(/K_crit = 6/);
    expect(updatedStepsRegion).toHaveTextContent(/±j1,41|1,414/);
    expect(updatedStepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);
  });

  it('TC-MA09-02 (RF-18, RF-19, CT-08, CU-09 FE-01): valida s1 = -2+j y "Sugerir punto válido" (ángulo -180°, K=5, vectores celestes en Regla 7) y bloquea K fuera del LGR en s1 = -1+j', async () => {
    const user = userEvent.setup();
    await openLugarRaices(user);
    await selectPreset(user, /TP7-Ej1b/i);

    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de las 7 Reglas del LGR/i,
    });
    const canvasRegion = screen.getByRole('region', {
      name: /Gráfico interactivo del Lugar Geométrico de las Raíces/i,
    });

    // Ir directamente a Regla 6
    await user.click(within(stepsRegion).getByRole('button', { name: /Ir al paso 6/i }));
    const rule6Region = within(stepsRegion).getByRole('region', {
      name: /Controles de punto de prueba s1/i,
    });

    // 1) Probar s1 = -2 + j manualmente (prueba libre válida, CT-08)
    const reInput = within(rule6Region).getByLabelText(/Parte real de s1/i);
    const imInput = within(rule6Region).getByLabelText(/Parte imaginaria de s1/i);
    await user.clear(reInput);
    await user.type(reInput, '-2');
    await user.clear(imInput);
    await user.type(imInput, '1');
    await user.click(within(rule6Region).getByRole('button', { name: /Evaluar punto s₁/i }));

    const onLocusCard = rule6Region.querySelector('[data-testpoint-status="on-locus"]');
    expect(onLocusCard).not.toBeNull();
    expect(rule6Region.textContent).toMatch(/-180/);
    expect(onLocusCard?.textContent).toMatch(/K\s*=\s*5/);
    expect(rule6Region.querySelectorAll('.katex-error')).toHaveLength(0);

    // 2) Avanzar a Regla 7: corroborar vectores celestes y producto de distancias K = 5
    await user.click(within(stepsRegion).getByRole('button', { name: /Paso siguiente/i }));
    const rule7Region = within(stepsRegion).getByRole('region', {
      name: /Verificación geométrica de distancias/i,
    });
    expect(rule7Region).toHaveAttribute('data-rule7-status', 'verified');
    expect(rule7Region.textContent).toMatch(/K_distancias\s*=\s*5|5/);
    expect(canvasRegion.querySelectorAll('[data-splane-element="vector"]')).toHaveLength(2);
    expect(rule7Region.querySelectorAll('.katex-error')).toHaveLength(0);

    // 3) Volver a Regla 6 y probar s1 = -1 + j (fuera del LGR -> FE-01, bloquea K)
    await user.click(within(stepsRegion).getByRole('button', { name: /Paso anterior/i }));
    const reInputAgain = within(stepsRegion).getByLabelText(/Parte real de s1/i);
    const imInputAgain = within(stepsRegion).getByLabelText(/Parte imaginaria de s1/i);
    await user.clear(reInputAgain);
    await user.type(reInputAgain, '-1');
    await user.clear(imInputAgain);
    await user.type(imInputAgain, '1');
    await user.click(within(stepsRegion).getByRole('button', { name: /Evaluar punto s₁/i }));

    const outsideAlert = stepsRegion.querySelector('[data-testpoint-status="outside-locus"]');
    expect(outsideAlert).not.toBeNull();
    expect(outsideAlert).toHaveTextContent(/no pertenece al Lugar Geométrico de las Raíces/i);
    expect(outsideAlert).toHaveTextContent(/cálculo de K queda bloqueado/i);
    expect(stepsRegion.querySelector('[data-testpoint-status="on-locus"]')).toBeNull();

    // Regla 7 queda bloqueada y sin vectores de distancia mientras s1 está fuera del LGR
    await user.click(within(stepsRegion).getByRole('button', { name: /Paso siguiente/i }));
    expect(
      within(stepsRegion).getByRole('region', { name: /Verificación geométrica de distancias/i })
    ).toHaveAttribute('data-rule7-status', 'locked');
    expect(canvasRegion.querySelectorAll('[data-splane-element="vector"]')).toHaveLength(0);

    // 4) Pulsar "Sugerir punto válido sobre el L.R." restaura s1 = -2 + j y K = 5
    await user.click(
      within(stepsRegion).getByRole('button', { name: /Sugerir punto válido sobre el L\.R\./i })
    );
    expect(
      within(stepsRegion).getByRole('region', { name: /Verificación geométrica de distancias/i })
    ).toHaveAttribute('data-rule7-status', 'verified');
    expect(canvasRegion.querySelectorAll('[data-splane-element="vector"]')).toHaveLength(2);

    // 5) Entrada negativa no numérica muestra alerta controlada sin romper estado ni vista
    await user.click(within(stepsRegion).getByRole('button', { name: /Paso anterior/i }));
    const reBad = within(stepsRegion).getByLabelText(/Parte real de s1/i);
    await user.clear(reBad);
    await user.type(reBad, 'abc');
    await user.click(within(stepsRegion).getByRole('button', { name: /Evaluar punto s₁/i }));
    expect(within(stepsRegion).getByRole('alert')).toHaveTextContent(/coordenadas reales válidas/i);

    // 6) Clic sobre el plano SVG en Regla 6 actualiza s1 en modo prueba libre
    const sPlaneSvg = canvasRegion.querySelector<SVGSVGElement>('svg[data-export-chart="true"]');
    expect(sPlaneSvg).not.toBeNull();
    vi.spyOn(sPlaneSvg!, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 640,
      height: 400,
      right: 640,
      bottom: 400,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(sPlaneSvg!, { clientX: 400, clientY: 120 });
    expect(canvasRegion.querySelectorAll('[data-splane-element="test-point"]')).toHaveLength(1);
  });

  it('TC-MA09-03 (RF-20, RNF-01, CT-10): deslizador K en TP8-Ej2 sincroniza activeSystem.gainK, polos en SPlaneChart y curva y(t) en TimeResponseChart en < 150 ms', async () => {
    const user = userEvent.setup();
    await openLugarRaices(user);
    await selectPreset(user, /TP8-Ej2/i);

    const syncPanel = screen.getByRole('region', {
      name: /Clasificación por tramos de K y deslizador sincronizado/i,
    });
    const canvasRegion = screen.getByRole('region', {
      name: /Gráfico interactivo del Lugar Geométrico de las Raíces/i,
    });

    // Tabla por tramos de K incluye nota teórica K = 0 y ruptura K = 14 (CT-10)
    expect(syncPanel).toHaveTextContent(/K = 0 \(lazo abierto\)/i);
    expect(syncPanel).toHaveTextContent(/Nota teórica/i);
    expect(syncPanel).toHaveTextContent(/K = 14/);

    const slider = within(syncPanel).getByLabelText(/Deslizador de ganancia K/i);

    // 1) Llevar K = 10 (tramo sobreamortiguado 0 < K < 14)
    fireEvent.change(slider, { target: { value: '10' } });
    expect(useControlStore.getState().activeSystem.gainK).toBe(10);
    expect(syncPanel).toHaveTextContent(/Sobreamortiguado/i);

    // 2) Mover slider de K = 10 a K = 20 midiendo latencia de sincronización completa (< 150 ms, RNF-01)
    const startMs = performance.now();
    fireEvent.change(slider, { target: { value: '20' } });
    const elapsedMs = performance.now() - startMs;

    expect(elapsedMs).toBeLessThan(150);
    expect(useControlStore.getState().activeSystem.gainK).toBe(20);

    // SPlaneChart muestra ramas y los 2 polos en s = -4 ± j2,45 (√6 ≈ 2,449)
    expect(canvasRegion.querySelectorAll('[data-splane-element="loci-branch"]')).toHaveLength(2);
    expect(canvasRegion.querySelectorAll('[data-splane-element="closed-loop-pole"]')).toHaveLength(2);
    const activePolesBox = within(canvasRegion).getByTestId('lgr-active-closed-loop-poles');
    expect(activePolesBox).toHaveTextContent(/-4 \+ j2,45|-4 \+ j2,449/);
    expect(activePolesBox).toHaveTextContent(/-4 − j2,45|-4 − j2,449/);

    // TimeResponseChart muestra curva y(t) y valor final y(∞) = 3·20 / 22 = 2,73 (o 2,727)
    expect(syncPanel.querySelector('[data-time-element="curve-y"]')).not.toBeNull();
    expect(syncPanel.querySelector('[data-time-element="final-value"]')).not.toBeNull();
    expect(syncPanel).toHaveTextContent(/2,73|2,727/);
    expect(syncPanel).toHaveTextContent(/Subamortiguado/i);

    // Verificar K = 0 vía acceso rápido sin errores
    await user.click(within(syncPanel).getByRole('button', { name: /^K = 0$/i }));
    expect(useControlStore.getState().activeSystem.gainK).toBe(0);
    expect(syncPanel).toHaveTextContent(/Lazo abierto \(K = 0\)/i);

    // Verificar que ambos gráficos SVG son exportables vía chartExport
    const svgs = findAllChartSvgs();
    expect(svgs.length).toBeGreaterThanOrEqual(2);
    for (const svg of svgs) {
      const serialized = serializeSvgElement(svg);
      expect(serialized.ok).toBe(true);
    }
  });

  it('regresión AUD-MA-04 (RF-18, RF-19): despliega multiplicidad ×2 y factor k_mónico en Reglas 6 y 7 para G(s)H(s) = 2K/(s+2)^2', async () => {
    const user = userEvent.setup();
    await openLugarRaices(user);

    act(() => {
      useControlStore.getState().setActiveSystem({
        projectId: 'test-aud-ma-04',
        projectName: 'Polo doble escalado',
        inputOrigin: 'direct',
        directInputMode: 'GH_open_loop',
        G: { num: [1], den: [1, 4, 4], hasSymbolicK: true, kMultiplier: 2 },
        gainK: 1,
        inputSignal: 'step',
      });
    });

    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de las 7 Reglas del LGR/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    const rule6Controls = within(stepsRegion).getByRole('region', {
      name: /Controles de punto de prueba s1 \(Regla 6\)/i,
    });
    expect(rule6Controls).toHaveTextContent(/×2/);

    const rule7Region = within(stepsRegion).getByRole('region', {
      name: /Verificación geométrica de distancias \(Regla 7\)/i,
    });
    expect(rule7Region).toHaveTextContent(/×2/);
    expect(rule7Region).toHaveTextContent(/0,5/);
    expect(rule7Region).toHaveTextContent(/mónico/i);
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);
  });
});
