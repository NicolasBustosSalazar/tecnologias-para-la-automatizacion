import { defineConfig } from 'vitest/config';
import { loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Política CSP inyectada exclusivamente en compilación de producción (AUD-F1-03, OWASP A05).
 * Compatible con KaTeX (estilos inline de maquetación y colores semánticos SRS Sec. 2.2),
 * fuentes locales (@fontsource/inter + katex), carga lazy de chunks y exportaciones SVG/PNG blob:.
 * No se aplica en vite dev para no interferir con HMR ni en vitest.
 */
const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function productionCspPlugin(): Plugin {
  return {
    name: 'inject-production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const cspTag = `    <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`;
      const referrerMeta = '<meta name="referrer" content="no-referrer" />';
      if (html.includes(referrerMeta)) {
        return html.replace(referrerMeta, `${referrerMeta}\n${cspTag}`);
      }
      return html.replace('</head>', `${cspTag}\n  </head>`);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');

  return {
    plugins: [react(), tailwindcss(), productionCspPlugin()],
    base: env['VITE_BASE_PATH'] || '/',
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /node_modules[\\/](react|react-dom|scheduler|zustand|use-sync-external-store)[\\/]/,
                priority: 25,
              },
              {
                name: 'katex-vendor',
                test: /node_modules[\\/]katex[\\/]/,
                priority: 20,
              },
              {
                name: 'd3-vendor',
                test: /node_modules[\\/]d3-[^\\/]+[\\/]/,
                priority: 18,
              },
              {
                name: 'xyflow-vendor',
                test: /node_modules[\\/]@xyflow[\\/]/,
                priority: 15,
              },
            ],
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      // Margen frente a contención CPU de 25+ workers jsdom con cobertura V8 y carga React.lazy
      testTimeout: 15_000,
      setupFiles: ['./tests/setup.ts'],
      include: ['tests/**/*.{test,spec}.{ts,tsx}'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html', 'lcov'],
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/main.tsx', 'src/**/*.d.ts'],
        thresholds: {
          'src/core/math/**/*.ts': {
            lines: 100,
            functions: 100,
            branches: 100,
            statements: 100,
            perFile: true,
          },
        },
      },
    },
  };
});
