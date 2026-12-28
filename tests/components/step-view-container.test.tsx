import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  StepViewContainer,
  type StepViewItem,
} from '../../src/components/layout/StepViewContainer';

function StatefulStepHarness() {
  const [showAllSteps, setShowAllSteps] = useState(false);
  const [note, setNote] = useState('');

  const steps: StepViewItem[] = [
    {
      id: 'step-1',
      title: 'Paso 1: Identificación de polos y ceros',
      summary: 'Determina n ramas iniciales.',
      content: (
        <div>
          <label htmlFor="step-1-note">Nota del paso 1</label>
          <input
            id="step-1-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      ),
    },
    {
      id: 'step-2',
      title: 'Paso 2: Segmentos en eje real',
      summary: 'Conteo impar hacia la derecha.',
      content: <p>Contenido exclusivo del paso 2</p>,
    },
    {
      id: 'step-3',
      title: 'Paso 3: Asíntotas y centroide',
      summary: 'Cálculo de centroide en coordenadas reales.',
      content: <p>Contenido exclusivo del paso 3</p>,
    },
  ];

  return (
    <StepViewContainer
      steps={steps}
      showAllSteps={showAllSteps}
      onToggleShowAllSteps={() => setShowAllSteps((prev) => !prev)}
    />
  );
}

describe('StepViewContainer (TC-01-04, TC-01-05 — RF-03)', () => {
  it('TC-01-04: muestra solo el paso activo por defecto, navega entre pasos y alterna "Ver todo desarrollado" sin perder datos', async () => {
    const user = userEvent.setup();
    render(<StatefulStepHarness />);

    // Por defecto solo paso 1 expandido
    expect(screen.getByLabelText('Nota del paso 1')).toBeInTheDocument();
    expect(screen.queryByText('Contenido exclusivo del paso 2')).not.toBeInTheDocument();
    expect(screen.queryByText('Contenido exclusivo del paso 3')).not.toBeInTheDocument();

    // Ingresar datos en paso 1
    await user.type(screen.getByLabelText('Nota del paso 1'), 'K = 20');
    expect(screen.getByLabelText('Nota del paso 1')).toHaveValue('K = 20');

    // Avanzar al paso 2 y luego al paso 3
    await user.click(screen.getByRole('button', { name: /Paso siguiente/i }));
    expect(screen.getByText('Contenido exclusivo del paso 2')).toBeInTheDocument();
    expect(screen.queryByLabelText('Nota del paso 1')).not.toBeInTheDocument();

    // Retroceder al paso 1 y verificar persistencia
    await user.click(screen.getByRole('button', { name: /Paso anterior/i }));
    expect(screen.getByLabelText('Nota del paso 1')).toHaveValue('K = 20');

    // Avanzar al paso 2 y activar "Ver todo desarrollado"
    await user.click(screen.getByRole('button', { name: /Paso siguiente/i }));
    await user.click(screen.getByRole('button', { name: /Ver todo desarrollado/i }));

    expect(screen.getByLabelText('Nota del paso 1')).toHaveValue('K = 20');
    expect(screen.getByText('Contenido exclusivo del paso 2')).toBeInTheDocument();
    expect(screen.getByText('Contenido exclusivo del paso 3')).toBeInTheDocument();

    // Volver al modo paso a paso conservando el índice activo (Paso 2) y los datos
    await user.click(screen.getByRole('button', { name: /Volver a paso a paso/i }));
    expect(screen.getByText('Contenido exclusivo del paso 2')).toBeInTheDocument();
    expect(screen.queryByText('Contenido exclusivo del paso 3')).not.toBeInTheDocument();

    // Salto directo al paso 1 desde barra de pasos
    await user.click(screen.getByRole('button', { name: /Ir al paso 1/i }));
    expect(screen.getByLabelText('Nota del paso 1')).toHaveValue('K = 20');
  });

  it('TC-01-05: deshabilita navegación en extremos, ignora índice inicial fuera de rango y tolera lista vacía', () => {
    const { rerender } = render(
      <StepViewContainer
        steps={[]}
        showAllSteps={false}
        onToggleShowAllSteps={() => undefined}
      />
    );

    expect(screen.getByText(/No hay pasos disponibles/i)).toBeInTheDocument();

    const singleStep: StepViewItem[] = [
      { id: 'only', title: 'Paso único', content: <p>Único contenido</p> },
    ];

    rerender(
      <StepViewContainer
        steps={singleStep}
        initialStepIndex={99}
        showAllSteps={false}
        onToggleShowAllSteps={() => undefined}
      />
    );

    expect(screen.getByText('Único contenido')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Paso anterior/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Paso siguiente/i })).toBeDisabled();

    rerender(
      <StepViewContainer
        steps={singleStep}
        initialStepIndex={-5}
        showAllSteps={false}
        onToggleShowAllSteps={() => undefined}
      />
    );
    expect(screen.getByText('Único contenido')).toBeInTheDocument();
  });
});
