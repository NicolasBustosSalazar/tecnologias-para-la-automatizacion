import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../../src/App';
import { HelpTrigger } from '../../../src/components/help/HelpTrigger';
import { clearPersistedState } from '../../../src/core/persistence/storage';
import {
  COMMON_ERRORS_AND_ALERTS,
  CONCEPTUAL_MAP_NODES,
  HELP_TABS,
  LAPLACE_TABLE_ENTRIES,
  LAPLACE_VACIO_04_NOTE,
  RESPONSE_DEFINITIONS,
} from '../../../src/data/helpContent';
import { useControlStore } from '../../../src/store/useControlStore';

describe('Ayuda contextual (RF-05, CU-04, SRS Sec. 7) — TC-05-01, TC-05-02, TC-05-04', () => {
  beforeEach(() => {
    clearPersistedState();
    useControlStore.getState().resetAll();
  });

  it('TC-05-01: abre el drawer desde el botón flotante, recorre las 4 pestañas y cierra sin alterar el sistema activo', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Ingresar a Modo Académico con TP8-Ej2 y un valor de K modificado para validar inmutabilidad
    await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
    act(() => {
      useControlStore.getState().loadPreset('TP8-Ej2');
      useControlStore.getState().setGainK(25);
    });

    const systemBefore = structuredClone(useControlStore.getState().activeSystem);
    const simulationBefore = structuredClone(useControlStore.getState().simulation);

    // Abrir drawer desde botón flotante esquina inferior derecha
    const fab = screen.getByRole('button', { name: /Abrir ayuda contextual/i });
    expect(fab).toHaveAttribute('aria-expanded', 'false');
    await user.click(fab);

    const drawer = await screen.findByRole(
      'dialog',
      { name: /Panel de ayuda contextual/i },
      { timeout: 5000 }
    );
    expect(drawer).toBeInTheDocument();
    expect(useControlStore.getState().ui.helpDrawerOpen).toBe(true);

    // Verificar las 4 pestañas cerradas de RF-05
    expect(HELP_TABS).toHaveLength(4);
    const tabs = within(drawer).getAllByRole('tab');
    expect(tabs).toHaveLength(4);

    const guideTab = within(drawer).getByRole('tab', { name: /Guía de pantalla actual/i });
    const formulaTab = within(drawer).getByRole('tab', { name: /Formulario oficial/i });
    const mapTab = within(drawer).getByRole('tab', { name: /Mapa de conexiones/i });
    const alertsTab = within(drawer).getByRole('tab', { name: /Errores y alertas/i });

    // Pestaña 1: Guía contextual de la pantalla actual (algebra-bloques)
    expect(guideTab).toHaveAttribute('aria-selected', 'true');
    expect(within(drawer).getByRole('tabpanel')).toHaveTextContent(/Álgebra de Bloques/i);

    // Pestaña 2: Formulario oficial de cátedra
    await user.click(formulaTab);
    expect(formulaTab).toHaveAttribute('aria-selected', 'true');
    const formulaPanel = within(drawer).getByRole('tabpanel');
    expect(formulaPanel).toHaveTextContent(/Transformadas de Laplace/i);
    expect(formulaPanel).toHaveTextContent(/Routh-Hurwitz/i);
    expect(formulaPanel).toHaveTextContent(/7 Reglas del Lugar/i);
    expect(formulaPanel).toHaveTextContent(/Respuesta Transitoria/i);
    expect(formulaPanel.querySelectorAll('.katex').length).toBeGreaterThan(0);

    // Pestaña 3: Mapa conceptual de conexiones entre módulos
    await user.click(mapTab);
    expect(mapTab).toHaveAttribute('aria-selected', 'true');
    const mapPanel = within(drawer).getByRole('tabpanel');
    expect(CONCEPTUAL_MAP_NODES.length).toBeGreaterThanOrEqual(6);
    expect(mapPanel).toHaveTextContent(/Radiografía del Sistema/i);
    expect(mapPanel).toHaveTextContent(/Lugar Geométrico de las Raíces/i);
    // Expandir un nodo del mapa no debe alterar el sistema activo
    const routhNodeBtn = within(mapPanel).getByRole('button', { name: /Routh-Hurwitz/i });
    await user.click(routhNodeBtn);
    expect(routhNodeBtn).toHaveAttribute('aria-expanded', 'true');

    // Pestaña 4: Errores frecuentes y las 4 alertas pedagógicas obligatorias (SRS Sec. 2.3)
    await user.click(alertsTab);
    expect(alertsTab).toHaveAttribute('aria-selected', 'true');
    const alertsPanel = within(drawer).getByRole('tabpanel');
    expect(COMMON_ERRORS_AND_ALERTS.length).toBeGreaterThanOrEqual(7);
    expect(alertsPanel).toHaveTextContent(/Polos desplazados del origen/i);
    expect(alertsPanel).toHaveTextContent(/Inviabilidad de banda de establecimiento/i);
    expect(alertsPanel).toHaveTextContent(/Rango analítico vs\. conceptual/i);
    expect(alertsPanel).toHaveTextContent(/Fila completa de ceros/i);

    // Navegación por teclado entre pestañas (ArrowLeft vuelve a Mapa de conexiones)
    alertsTab.focus();
    await user.keyboard('{ArrowLeft}');
    expect(mapTab).toHaveAttribute('aria-selected', 'true');

    // Cerrar con botón de cierre
    await user.click(within(drawer).getByRole('button', { name: /Cerrar panel de ayuda/i }));
    expect(screen.queryByRole('dialog', { name: /Panel de ayuda contextual/i })).toBeNull();
    expect(useControlStore.getState().ui.helpDrawerOpen).toBe(false);

    // Reabrir y cerrar con tecla Escape
    await user.click(fab);
    expect(screen.getByRole('dialog', { name: /Panel de ayuda contextual/i })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: /Panel de ayuda contextual/i })).toBeNull();

    // Verificar inmutabilidad estricta del sistema matemático activo y de la simulación
    expect(useControlStore.getState().activeSystem).toEqual(systemBefore);
    expect(useControlStore.getState().simulation).toEqual(simulationBefore);
  });

  it('TC-05-01b: la guía contextual se adapta al modo Landing, Módulo Académico activo y Modo Simulación', async () => {
    const user = userEvent.setup();
    render(<App />);

    // En Landing Page
    await user.click(screen.getByRole('button', { name: /Abrir ayuda contextual/i }));
    let drawer = await screen.findByRole(
      'dialog',
      { name: /Panel de ayuda contextual/i },
      { timeout: 5000 }
    );
    expect(within(drawer).getByRole('tabpanel')).toHaveTextContent(/Pantalla de inicio/i);
    await user.click(within(drawer).getByRole('button', { name: /Cerrar panel de ayuda/i }));

    // En Modo Simulación
    await user.click(screen.getByRole('button', { name: /Modo Aplicación \/ Simulación/i }));
    await user.click(screen.getByRole('button', { name: /Abrir ayuda contextual/i }));
    drawer = await screen.findByRole(
      'dialog',
      { name: /Panel de ayuda contextual/i },
      { timeout: 5000 }
    );
    expect(within(drawer).getByRole('tabpanel')).toHaveTextContent(/Escenarios Físicos/i);
  });

  it('TC-05-02: el formulario define correctamente respuesta transitoria (tiende a cero) y estacionaria (permanece) según SRS Sec. 7 y documenta VACÍO-04', async () => {
    const user = userEvent.setup();

    // Verificación directa de datos cerrados
    expect(RESPONSE_DEFINITIONS.transient.definition).toMatch(/tiende a cero/i);
    expect(RESPONSE_DEFINITIONS.transient.definition).toMatch(/t\s*→\s*∞|t -> ∞/i);
    expect(RESPONSE_DEFINITIONS.steadyState.definition).toMatch(/permanece/i);
    expect(RESPONSE_DEFINITIONS.errataNote).toMatch(/diapositiva 8/i);

    // Tabla de Laplace: exactamente entradas 1..11 verificadas + nota VACÍO-04 para 12–13
    expect(LAPLACE_TABLE_ENTRIES).toHaveLength(11);
    expect(LAPLACE_TABLE_ENTRIES.map((e) => e.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(LAPLACE_VACIO_04_NOTE).toMatch(/VACÍO-04/);
    expect(LAPLACE_VACIO_04_NOTE).toMatch(/12/);
    expect(LAPLACE_VACIO_04_NOTE).toMatch(/13/);

    // Verificación renderizada en UI
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Abrir ayuda contextual/i }));
    const drawer = await screen.findByRole(
      'dialog',
      { name: /Panel de ayuda contextual/i },
      { timeout: 5000 }
    );
    await user.click(within(drawer).getByRole('tab', { name: /Formulario oficial/i }));

    const panel = within(drawer).getByRole('tabpanel');
    expect(panel).toHaveTextContent(/Respuesta transitoria/i);
    expect(panel).toHaveTextContent(/tiende a cero cuando t → ∞/i);
    expect(panel).toHaveTextContent(/Respuesta estacionaria/i);
    expect(panel).toHaveTextContent(/permanece/i);
    expect(panel).toHaveTextContent(/VACÍO-04/);
    expect(panel).toHaveTextContent(/12 y 13/i);

    // Seguridad SEC-02: ningún enlace javascript: en el contenido renderizado
    expect(panel.querySelector('a[href^="javascript:"]')).toBeNull();
  });

  it('TC-05-04: HelpTrigger maneja un topicId inexistente con fallback seguro y enlaza temas válidos al panel sin mutar estado', async () => {
    const user = userEvent.setup();

    // Caso negativo: topicId inexistente no lanza excepción en render ni al interactuar
    const { unmount } = render(<HelpTrigger topicId="tema-inexistente-no-registrado" />);
    const unknownBtn = screen.getByRole('button', { name: /Ayuda contextual/i });
    expect(unknownBtn).toBeInTheDocument();

    await user.click(unknownBtn);
    const fallbackPopover = screen.getByRole('dialog');
    expect(fallbackPopover).toHaveTextContent(/No se encontró un artículo específico/i);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    unmount();

    // Caso positivo integrado con App + HelpDrawer: pulsar '?' en ModeWorkspaceShell abre popover y enlaza al drawer sin mutar activeSystem
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));
    const snapshotBefore = structuredClone(useControlStore.getState().activeSystem);

    const helpTriggers = screen.getAllByRole('button', { name: /Ayuda sobre/i });
    expect(helpTriggers.length).toBeGreaterThan(0);

    await user.click(helpTriggers[0]!);
    const popover = screen.getByRole('dialog', { name: /Ayuda rápida/i });
    expect(popover).toBeInTheDocument();

    const openDrawerBtn = within(popover).getByRole('button', { name: /Ver en panel de ayuda/i });
    await user.click(openDrawerBtn);

    const drawer = await screen.findByRole(
      'dialog',
      { name: /Panel de ayuda contextual/i },
      { timeout: 5000 }
    );
    expect(drawer).toBeInTheDocument();
    expect(useControlStore.getState().activeSystem).toEqual(snapshotBefore);
  });
});
