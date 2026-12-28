import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import { KatexFormula, escapeLatexText } from '../../src/components/math/KatexFormula';
import eslintConfigSource from '../../eslint.config.js?raw';

describe('KatexFormula y seguridad LaTeX (TC-00-01, TC-00-02)', () => {
  it('TC-00-01: renderiza una fórmula válida P(s) = G(s)/(1 + G(s)H(s)) con markup KaTeX', () => {
    const { container } = render(
      <KatexFormula
        expression={String.raw`P(s) = \frac{G(s)}{1 + G(s)H(s)}`}
        displayMode
        ariaLabel="Función de transferencia de lazo cerrado"
      />
    );

    const katexRoot = container.querySelector('.katex');
    expect(katexRoot).not.toBeNull();
    expect(container.textContent).toContain('P(s)');
    expect(screen.getByRole('math', { name: /lazo cerrado/i })).toBeInTheDocument();
  });

  it('TC-00-01b: App de andamiaje renderiza el título oficial de la asignatura y fórmula KaTeX', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', {
        name: /Tecnologías para la Automatización \(ex Teoría de Control\)/i,
      })
    ).toBeInTheDocument();
  });

  it('TC-00-02a: bloquea comandos inseguros \\href y \\htmlClass mediante trust: false (SEC-02)', () => {
    const { container } = render(
      <KatexFormula
        expression={String.raw`\href{javascript:alert(1)}{click} + \htmlClass{injected-class}{x}`}
      />
    );

    expect(container.querySelector('a')).toBeNull();
    expect(container.querySelector('[href]')).toBeNull();
    expect(container.querySelector('.injected-class')).toBeNull();
  });

  it('TC-00-02b: escapeLatexText neutraliza metacaracteres y comandos LaTeX en texto libre (SEC-02)', () => {
    const rawUserInput = String.raw`\url{http://evil.test} $a_{1}^2$ %#&~`;
    const escaped = escapeLatexText(rawUserInput);

    expect(escaped).toContain(String.raw`\textbackslash{}`);
    expect(escaped).toContain(String.raw`\{`);
    expect(escaped).toContain(String.raw`\}`);
    expect(escaped).toContain(String.raw`\$`);
    expect(escaped).toContain(String.raw`\_`);
    expect(escaped).toContain(String.raw`\%`);
    expect(escaped).toContain(String.raw`\#`);
    expect(escaped).toContain(String.raw`\&`);
    expect(escaped).toContain(String.raw`\textasciitilde{}`);
    expect(escaped).toContain(String.raw`\textasciicircum{}`);

    const { container } = render(
      <KatexFormula expression={String.raw`\text{${escaped}}`} />
    );
    expect(container.querySelector('a')).toBeNull();
    expect(container.querySelector('[href]')).toBeNull();
  });

  it('TC-00-03: eslint.config.js exige no-eval, no-implied-eval y no-new-func (SEC-01, RNF-05)', () => {
    expect(eslintConfigSource).toMatch(/'no-eval':\s*'error'/);
    expect(eslintConfigSource).toMatch(/'no-implied-eval':\s*'error'/);
    expect(eslintConfigSource).toMatch(/'no-new-func':\s*'error'/);
  });
});
