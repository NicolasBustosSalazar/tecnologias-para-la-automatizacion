import '@testing-library/jest-dom/vitest';

/**
 * Polyfills mínimos de entorno DOM para @xyflow/react en jsdom (RF-06).
 * Solo se registran cuando el entorno de pruebas no los provee de forma nativa.
 */
if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverPolyfill {
    observe(): void {
      // No-op en jsdom
    }
    unobserve(): void {
      // No-op en jsdom
    }
    disconnect(): void {
      // No-op en jsdom
    }
  }
  globalThis.ResizeObserver = ResizeObserverPolyfill as unknown as typeof ResizeObserver;
}

if (typeof globalThis.DOMMatrixReadOnly === 'undefined') {
  class DOMMatrixReadOnlyPolyfill {
    m11 = 1;
    m12 = 0;
    m21 = 0;
    m22 = 1;
    m41 = 0;
    m42 = 0;
    a = 1;
    b = 0;
    c = 0;
    d = 1;
    e = 0;
    f = 0;

    constructor(init?: string | number[]) {
      if (Array.isArray(init) && init.length >= 6) {
        this.a = this.m11 = init[0] ?? 1;
        this.b = this.m12 = init[1] ?? 0;
        this.c = this.m21 = init[2] ?? 0;
        this.d = this.m22 = init[3] ?? 1;
        this.e = this.m41 = init[4] ?? 0;
        this.f = this.m42 = init[5] ?? 0;
      }
    }
  }
  globalThis.DOMMatrixReadOnly = DOMMatrixReadOnlyPolyfill as unknown as typeof DOMMatrixReadOnly;
}
