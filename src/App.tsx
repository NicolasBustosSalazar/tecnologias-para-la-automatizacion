import { KatexFormula } from './components/math/KatexFormula';

/**
 * Placeholder mínimo de arranque del Módulo 0 (andamiaje-ci).
 * La Landing Page y el Header persistente se implementan en el Módulo 1 (landing-shell).
 */
export function App() {
  return (
    <main className="min-h-screen bg-[var(--surface-canvas)] p-8 text-[var(--on-surface)]">
      <section className="mx-auto max-w-3xl rounded-xl border border-[var(--surface-outline-subtle)] bg-[var(--surface-card)] p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ctrl-gain)]">
          Módulo 0 — Andamiaje verificado
        </p>
        <h1 className="mt-2 text-2xl font-semibold">
          Tecnologías para la Automatización (ex Teoría de Control)
        </h1>
        <p className="mt-2 text-sm text-[var(--on-surface-muted)]">
          Entorno React + TypeScript + Tailwind CSS + KaTeX (modo seguro) operativo.
        </p>
        <div className="mt-4 rounded-lg bg-[var(--surface-subtle)] p-4">
          <KatexFormula
            displayMode
            expression={String.raw`P(s) = \frac{Y(s)}{R(s)} = \frac{\textcolor{#2563eb}{G(s)}}{1 + \textcolor{#2563eb}{G(s)}H(s)}`}
          />
        </div>
      </section>
    </main>
  );
}
