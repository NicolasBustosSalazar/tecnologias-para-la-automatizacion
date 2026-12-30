import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../../src/App';
import { useControlStore } from '../../../src/store/useControlStore';

describe('Landing Page, Header persistente y conmutación de modos (TC-01-01..TC-01-03)', () => {
  beforeEach(() => {
    useControlStore.getState().resetUI();
  });

  it('TC-01-01: muestra el título oficial, las 2 tarjetas y navega a Modo Académico sin recargar la página', async () => {
    const user = userEvent.setup();
    const initialHref = window.location.href;

    render(<App />);

    expect(
      screen.getByRole('heading', {
        name: /Tecnologías para la Automatización \(ex Teoría de Control\)/i,
      })
    ).toBeInTheDocument();

    const academicCard = screen.getByRole('button', {
      name: /Modo Académico \/ Aprendizaje/i,
    });
    const simulationCard = screen.getByRole('button', {
      name: /Modo Aplicación \/ Simulación/i,
    });

    expect(academicCard).toBeInTheDocument();
    expect(simulationCard).toBeInTheDocument();

    await user.click(academicCard);

    expect(window.location.href).toBe(initialHref);
    expect(useControlStore.getState().ui.mode).toBe('academic');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^Modo Académico$/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('TC-01-02: desde la Landing navega a Modo Aplicación / Simulación activando el selector del Header', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole('button', { name: /Modo Aplicación \/ Simulación/i })
    );

    expect(useControlStore.getState().ui.mode).toBe('simulation');
    expect(
      screen.getByRole('button', { name: /^Modo Simulación$/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('TC-01-03: preserva módulo activo y estado de UI al conmutar entre Modo Académico y Simulación desde el Header', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i })
    );

    // Seleccionar módulo "Lugar de las Raíces" y cambiar preferencias UI desde controles reales
    await user.click(screen.getByRole('button', { name: /Lugar de las Raíces/i }));
    const showAllButton = await screen.findByRole(
      'button',
      { name: /Ver todo desarrollado/i },
      { timeout: 5000 }
    );
    await user.click(showAllButton);
    await user.click(screen.getByRole('button', { name: /^3$/ }));

    expect(useControlStore.getState().ui.activeModule).toBe('lugar-raices');

    // Conmutar a Simulación desde el Header y regresar a Académico
    await user.click(screen.getByRole('button', { name: /^Modo Simulación$/i }));
    expect(useControlStore.getState().ui.mode).toBe('simulation');

    await user.click(screen.getByRole('button', { name: /^Modo Académico$/i }));

    const uiState = useControlStore.getState().ui;
    expect(uiState.mode).toBe('academic');
    expect(uiState.activeModule).toBe('lugar-raices');
    expect(uiState.showAllSteps).toBe(true);
    expect(uiState.displayDecimals).toBe(3);

    // Regreso a Landing desde marca institucional en Header
    await user.click(
      screen.getByRole('button', { name: /Volver a la pantalla de inicio/i })
    );
    expect(useControlStore.getState().ui.mode).toBe('landing');
  });

  it('AUD-F1-07 (regresión RF-02 impresión PDF): aplica print:hidden a Header, sidebar, ingreso directo y controles interactivos', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));

    expect(screen.getByRole('banner')).toHaveClass('print:hidden');
    expect(screen.getByRole('complementary', { name: /Módulos del Modo Académico/i })).toHaveClass(
      'print:hidden'
    );
    expect(
      screen.getByRole('region', { name: /Ingreso directo de expresiones/i })
    ).toHaveClass('print:hidden');
    expect(screen.getByRole('button', { name: /Abrir ayuda contextual/i })).toHaveClass(
      'print:hidden'
    );
    const nextStepButton = await screen.findByRole(
      'button',
      { name: /Paso siguiente/i },
      { timeout: 5000 }
    );
    expect(nextStepButton.parentElement).toHaveClass('print:hidden');
  });

  it('AUD-F1-08 (regresión RNF-04 tablet): colapsa sidebar en < 1024 px, permite abrirlo/cerrarlo y mantiene accesible Decimales UI', async () => {
    const user = userEvent.setup();
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 768 });

    try {
      useControlStore.getState().resetUI();
      const { unmount } = render(<App />);

      await user.click(screen.getByRole('button', { name: /Modo Académico \/ Aprendizaje/i }));

      // En tablet (768 px) el sidebar inicia colapsado para no desperdiciar columna
      expect(
        screen.queryByRole('complementary', { name: /Módulos del Modo Académico/i })
      ).toBeNull();

      // Decimales UI permanece visible sin clase hidden lg:flex
      const decimalsGroup = screen.getByRole('group', { name: /Precisión visual en interfaz/i });
      expect(decimalsGroup.parentElement?.className).not.toContain('hidden');

      // Abrir sidebar desde Header, elegir módulo y comprobar cierre automático en tablet
      await user.click(screen.getByRole('button', { name: /Alternar panel de módulos/i }));
      expect(
        screen.getByRole('complementary', { name: /Módulos del Modo Académico/i })
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Lugar de las Raíces/i }));
      expect(useControlStore.getState().ui.activeModule).toBe('lugar-raices');
      expect(
        screen.queryByRole('complementary', { name: /Módulos del Modo Académico/i })
      ).toBeNull();
      unmount();
    } finally {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      });
      act(() => {
        useControlStore.getState().resetUI();
      });
    }
  });
});
