import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../src/App';
import { findAllChartSvgs, serializeSvgElement } from '../../../src/core/export/chartExport';
import * as routhModule from '../../../src/core/math/routh';
import { clearPersistedState } from '../../../src/core/persistence/storage';
import { useControlStore } from '../../../src/store/useControlStore';

vi.mock('../../../src/core/math/routh', { spy: true });

async function openEstabilidadRouth(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
  const nav = screen.getByRole('complementary', { name: /Módulos del Modo Académico/i });
  await user.click(within(nav).getByRole('button', { name: /Estabilidad \(Routh-Hurwitz\)/i }));
  await screen.findByRole(
    'region',
    { name: /Resumen de estabilidad de Routh-Hurwitz/i },
    { timeout: 5000 }
  );
}

async function selectPreset(user: ReturnType<typeof userEvent.setup>, nameRegex: RegExp) {
  await user.click(screen.getByRole('button', { name: /Ejemplos/i }));
  await user.click(screen.getByRole('menuitem', { name: nameRegex }));
}

describe('Estabilidad Routh-Hurwitz UI (RF-12..RF-15, RF-03, RF-05, CU-08) — TC-MA07-01..TC-MA07-03', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-MA07-01 (RF-14, CT-07 8c, SRS Sec. 7, RF-03): muestra 2 carteles obligatorios de fila completa de ceros en TP6-Ej8c tanto paso a paso como en "Ver todo desarrollado"', async () => {
    const user = userEvent.setup();
    await openEstabilidadRouth(user);
    await selectPreset(user, /TP6-Ej8c/i);

    const summaryRegion = screen.getByRole('region', {
      name: /Resumen de estabilidad de Routh-Hurwitz/i,
    });
    expect(summaryRegion).toHaveTextContent(/Inestable/i);
    expect(summaryRegion.querySelectorAll('.katex-error')).toHaveLength(0);

    const assertTwoAllZeroBanners = () => {
      const bannersContainer = screen.getByRole('region', {
        name: /Alertas de casos especiales de Routh/i,
      });
      const banners = bannersContainer.querySelectorAll('[data-routh-banner="all-zero-row"]');
      expect(banners).toHaveLength(2);
      expect(bannersContainer.querySelectorAll('.katex-error')).toHaveLength(0);

      // Fila s^3 y fila s^1 con A(s), dA(s)/ds, polos dobles ±j y explicación obligatoria
      expect(banners[0]).toHaveAttribute('data-row-power', '3');
      expect(banners[1]).toHaveAttribute('data-row-power', '1');
      expect(banners[0]).toHaveTextContent(/Caso especial: fila completa de ceros/i);
      expect(banners[1]).toHaveTextContent(/Caso especial: fila completa de ceros/i);
      expect(banners[0]).toHaveTextContent(/r\s*=\s*2|multiplicidad\s*2/i);
      expect(banners[0]).toHaveTextContent(/inestable/i);
      expect(banners[0]).toHaveTextContent(/no garantiza estabilidad/i);
      expect(banners[1]).toHaveTextContent(/no garantiza estabilidad/i);
    };

    // 1) Vista paso a paso (sin abrir tooltips ni ayuda contextual)
    assertTwoAllZeroBanners();
    expect(screen.queryByRole('dialog', { name: /Centro de ayuda/i })).not.toBeInTheDocument();

    // 2) Vista "Ver todo desarrollado"
    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Routh-Hurwitz/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));
    assertTwoAllZeroBanners();

    // Verifica que la tabla muestra las potencias s^6..s^0 con marcas dA/ds y sin .katex-error
    const tableRegion = within(stepsRegion).getByRole('region', {
      name: /Tabla de Routh-Hurwitz/i,
    });
    expect(tableRegion.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(tableRegion).toHaveTextContent(/dA\/ds/i);
    expect(stepsRegion).toHaveTextContent(/0 cambios de signo/i);
    expect(stepsRegion).toHaveTextContent(/polos repetidos|multiplicidad ≥ 2/i);
  });

  it('TC-MA07-02 (RF-12, RF-13, RF-14, CT-04, CT-06, CT-07 8a): renderiza tabla interactiva, fórmulas cruzadas, semirrectas SVG en TP6-Ej2a y TP6-Ej6 y caso ε en TP6-Ej8a', async () => {
    const user = userEvent.setup();
    await openEstabilidadRouth(user);

    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Routh-Hurwitz/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    // 1) TP6-Ej2a (CT-04: s^3 + 6s^2 + 12s + K = 0 -> 0 < K < 72, K_crit = 72)
    await selectPreset(user, /TP6-Ej2a/i);

    const tableRegion2a = within(stepsRegion).getByRole('region', {
      name: /Tabla de Routh-Hurwitz/i,
    });
    expect(tableRegion2a.querySelectorAll('.katex-error')).toHaveLength(0);
    // Inspección de fórmula cruzada en una celda calculada
    const cellButtons = within(tableRegion2a).getAllByRole('button', {
      name: /Inspeccionar operación cruzada/i,
    });
    expect(cellButtons.length).toBeGreaterThan(0);
    await user.click(cellButtons[0]!);
    expect(cellButtons[0]).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(tableRegion2a).getByRole('region', { name: /Detalle de operación cruzada/i })
    ).toBeInTheDocument();

    const halfLines2a = within(stepsRegion).getByRole('region', {
      name: /Intervalos de K y gráfico de semirrectas/i,
    });
    expect(halfLines2a).toHaveTextContent(/0\s*<\s*K\s*<\s*72/);
    expect(halfLines2a).toHaveTextContent(/72/);
    expect(halfLines2a.querySelector('svg[data-export-chart="true"]')).not.toBeNull();
    expect(halfLines2a.querySelectorAll('.katex-error')).toHaveLength(0);

    // 2) TP6-Ej6 (CT-06: 3s^4 + s^3 + 5s^2 + 12s + 1 + 15K = 0 -> inestable ∀K, mín. inestab. K < -24,87 vs físico K > 0 mín. 2 polos SPD)
    await selectPreset(user, /TP6-Ej6/i);

    const halfLines6 = within(stepsRegion).getByRole('region', {
      name: /Intervalos de K y gráfico de semirrectas/i,
    });
    expect(halfLines6).toHaveTextContent(/Inestable para todo K/i);
    expect(halfLines6).toHaveTextContent(/K\s*<\s*-24,87|-24,867/);
    expect(halfLines6).toHaveTextContent(/K\s*>\s*0/);
    expect(halfLines6).toHaveTextContent(/2 polos en SPD/i);

    const halfLinesSvg = halfLines6.querySelector<SVGSVGElement>('svg[data-export-chart="true"]');
    expect(halfLinesSvg).not.toBeNull();
    expect(
      halfLinesSvg!.querySelectorAll('[data-halflines-element="interval"]').length
    ).toBeGreaterThanOrEqual(3);
    const serialized = serializeSvgElement(halfLinesSvg!);
    expect(serialized.ok).toBe(true);
    if (serialized.ok) {
      expect(serialized.svgMarkup).toContain('<svg');
    }
    expect(findAllChartSvgs().length).toBeGreaterThanOrEqual(2);

    // Verificar exportación SVG directa desde el gráfico de semirrectas
    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:routh-halflines-test');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    try {
      await user.click(
        within(halfLines6).getByRole('button', { name: /Descargar .*semirrectas.* en SVG/i })
      );
      expect(within(halfLines6).getByRole('status')).toHaveTextContent(/Exportado:/i);
    } finally {
      createObjectUrlSpy.mockRestore();
      revokeObjectUrlSpy.mockRestore();
      anchorClickSpy.mockRestore();
    }

    // 3) TP6-Ej8a (CT-07 8a: s^4 + s^3 + 3s^2 + 3s + 10 = 0 -> Caso Especial 1 ε, 2 cambios, inestable)
    await selectPreset(user, /TP6-Ej8a/i);
    const banners8a = screen.getByRole('region', {
      name: /Alertas de casos especiales de Routh/i,
    });
    expect(banners8a.querySelectorAll('[data-routh-banner="first-col-zero"]')).toHaveLength(1);
    expect(screen.getByRole('region', { name: /Resumen de estabilidad de Routh-Hurwitz/i })).toHaveTextContent(
      /Inestable/i
    );
    expect(stepsRegion).toHaveTextContent(/2 cambios de signo|Cambios de signo.*2/i);
    expect(stepsRegion.querySelectorAll('.katex-error')).toHaveLength(0);
  });

  it('TC-MA07-03 (RF-15, RF-12, CT-05, SEC-04): aplica desplazamiento -1 en TP6-Ej4, rechaza entradas inválidas 0/+2/texto sin romper la vista y valida condiciones necesarias', async () => {
    const user = userEvent.setup();
    await openEstabilidadRouth(user);
    await selectPreset(user, /TP6-Ej4/i);

    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Routh-Hurwitz/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    // Verificar condiciones necesarias en verde y veredicto estable para TP6-Ej4 (5s^3 + 4s^2 + 5s + 1 = 0)
    expect(
      screen.getByRole('region', { name: /Resumen de estabilidad de Routh-Hurwitz/i })
    ).toHaveTextContent(/Estable/i);

    const shiftRegion = within(stepsRegion).getByRole('region', {
      name: /Desplazamiento de eje/i,
    });
    const shiftInput = within(shiftRegion).getByLabelText(/Posición del eje desplazado/i);
    await user.clear(shiftInput);
    await user.type(shiftInput, '-1');
    await user.click(within(shiftRegion).getByRole('button', { name: /Aplicar desplazamiento/i }));

    // CT-05: 5r^3 - 11r^2 + 12r - 5 = 0, 3 polos en (-1, 0), 0 en (-∞, -1) y eje desplazado en SPlaneChart
    expect(shiftRegion.querySelectorAll('.katex-error')).toHaveLength(0);
    expect(shiftRegion.textContent).toMatch(/5r\^?3|11r\^?2/);
    expect(shiftRegion).toHaveTextContent(/Polos en \(-1,\s*0\)/i);
    expect(within(shiftRegion).getByTestId('axis-shift-between-count')).toHaveTextContent('3');
    expect(within(shiftRegion).getByTestId('axis-shift-left-count')).toHaveTextContent('0');
    expect(shiftRegion.querySelector('[data-splane-element="shifted-axis"]')).not.toBeNull();

    // Casos negativos: texto inválido, 0 y +2 deben avisar sin romper ni borrar el cálculo previo
    for (const invalidValue of ['abc', '0', '+2']) {
      await user.clear(shiftInput);
      await user.type(shiftInput, invalidValue);
      await user.click(within(shiftRegion).getByRole('button', { name: /Aplicar desplazamiento/i }));
      expect(within(shiftRegion).getByRole('alert')).toHaveTextContent(
        /negativo|semiplano izquierdo|inválido/i
      );
      // El gráfico con eje desplazado previo sigue intacto
      expect(shiftRegion.querySelector('[data-splane-element="shifted-axis"]')).not.toBeNull();
    }

    // Condiciones necesarias negativas vía Ingreso Directo en modo q(s): coeficiente negativo y término faltante
    const directPanel = screen.getByRole('region', { name: /Ingreso directo de expresiones/i });
    await user.click(
      within(directPanel).getByRole('radio', { name: /\(d\) Polinomio característico/i })
    );
    const qInput = within(directPanel).getByLabelText(/Polinomio o ecuación característica q\(s\)/i);
    await user.clear(qInput);
    await user.type(qInput, 's^3 - 2s^2 + 4s + 1 = 0');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));

    expect(
      screen.getByRole('region', { name: /Resumen de estabilidad de Routh-Hurwitz/i })
    ).toHaveTextContent(/Inestable/i);
    expect(stepsRegion).toHaveTextContent(/signos opuestos|mismo signo/i);

    await user.clear(qInput);
    await user.type(qInput, 's^3 + 4s + 2 = 0');
    await user.click(within(directPanel).getByRole('button', { name: /Aplicar sistema/i }));
    expect(stepsRegion).toHaveTextContent(/faltan uno o más términos|polinomio completo/i);
  });

  it('regresión AUD-MA-02 / AUD-MA-05 (RF-14, RF-15): muestra signo negativo y 2 badges "Cambio" en TP6-Ej8a y conserva desplazamiento de eje al variar K', async () => {
    const user = userEvent.setup();
    await openEstabilidadRouth(user);

    // 1) AUD-MA-02: TP6-Ej8a (s^4 + s^3 + 3s^2 + 3s + 10 = 0, Caso 1 ε → 0⁺)
    await selectPreset(user, /TP6-Ej8a/i);
    const stepsRegion = screen.getByRole('region', {
      name: /Desarrollo paso a paso de Routh-Hurwitz/i,
    });
    await user.click(within(stepsRegion).getByRole('button', { name: /Ver todo desarrollado/i }));

    const tableRegion = within(stepsRegion).getByRole('region', {
      name: /Tabla de Routh-Hurwitz/i,
    });
    expect(tableRegion).toHaveTextContent(/2 cambios de signo en 1\.ª columna/i);
    const rowS1 = tableRegion.querySelector('tr[data-routh-power="1"]');
    expect(rowS1).not.toBeNull();
    expect(within(rowS1 as HTMLElement).getByLabelText(/Signo negativo/i)).toHaveTextContent('−');
    expect(within(rowS1 as HTMLElement).getByText(/^Cambio$/i)).toBeInTheDocument();
    expect(within(tableRegion).getAllByText(/^Cambio$/i)).toHaveLength(2);
    expect(tableRegion.querySelectorAll('.katex-error')).toHaveLength(0);

    // 2) AUD-MA-01 + AUD-MA-05: en TP6-Ej2a (paramétrico en K), variar K NO recomputa Routh y conserva desplazamiento -1
    await selectPreset(user, /TP6-Ej2a/i);
    vi.mocked(routhModule.evaluateRouth).mockClear();
    act(() => {
      useControlStore.getState().setGainK(10);
    });
    expect(routhModule.evaluateRouth).toHaveBeenCalledTimes(0);

    const shiftRegion = within(stepsRegion).getByRole('region', {
      name: /Desplazamiento de eje/i,
    });
    await user.click(within(shiftRegion).getByRole('button', { name: /Aplicar desplazamiento/i }));
    expect(within(shiftRegion).getByTestId('axis-shift-between-count')).toBeInTheDocument();
    expect(shiftRegion.querySelector('[data-splane-element="shifted-axis"]')).not.toBeNull();

    // Cambiar K en el store: el desplazamiento aplicado NO se descarta sino que se recalcula
    act(() => {
      useControlStore.getState().setGainK(12);
    });
    expect(within(shiftRegion).getByTestId('axis-shift-between-count')).toBeInTheDocument();
    expect(shiftRegion.querySelector('[data-splane-element="shifted-axis"]')).not.toBeNull();
  });
});
