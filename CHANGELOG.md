# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Added
- Módulo 1 (`landing-shell`, rama `feature/nucleo-ui-navegacion-landing-shell`):
  - Landing Page institucional (`RF-01`, `RNF-03`, `RNF-04`) con título oficial, fórmula KaTeX, leyenda semántica y tarjetas de acceso a Modo Académico / Aprendizaje y Modo Aplicación / Simulación (`src/features/nucleo-ui-navegacion/components/LandingPage.tsx`).
  - Header persistente con selector segmentado de modo sin recarga y control de decimales UI (`src/features/nucleo-ui-navegacion/components/AppHeader.tsx`, `CU-01`), contenedor de módulos colapsable (`ModeWorkspaceShell.tsx`) y store único `src/store/useControlStore.ts`.
  - Componente transversal `StepViewContainer` (`RF-03`, `CU-04`) con vista paso a paso, saltos directos y alternancia reversible "Ver todo desarrollado".
  - Íconos SVG propios en React (`src/components/icons/AppIcons.tsx`, `ADR-002`) y suites de prueba `TC-01-01`..`TC-01-05`.
- Andamiaje base del Módulo 0 (`andamiaje-ci`, rama `feature/nucleo-ui-navegacion-andamiaje-ci`): proyecto Vite `8.4.6` + React `19.3.1` + TypeScript `6.0.3` (`strict`) + Tailwind CSS `4.3.5` + `@fontsource/inter` `6.0.1` (tipografía local sin CDN externo) + Zustand `5.1.1` + KaTeX `0.19.4` (`ADR-001`, `ADR-002`, `RNF-03`).
- Tokens de diseño Material Design 3 y código de colores semántico oficial de cátedra (`src/styles/tokens.css`, `docs/SRS.md` Sección 2.2).
- Envoltorio seguro `KatexFormula` (`trust: false`, `strict: "warn"`) y `escapeLatexText` (`src/components/math/KatexFormula.tsx`, `SEC-02`) con suite de verificación (`tests/smoke/katex-security.test.tsx`).
- Configuración de ESLint `10.17.0` (`no-eval`, `no-implied-eval`, `no-new-func`, `SEC-01`), Vitest `5.1.2` + `@vitest/coverage-v8` (`RNF-06`) y pipeline de CI en GitHub Actions (`.github/workflows/ci.yml`: lint, typecheck, test:coverage, build, `npm audit`, Gitleaks, `SEC-05`).
- Plan aprobado `docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` (`v1.0.0`) y reporte de pausa `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md`.
- Estructura estándar de documentación `docs/` (`STATUS.md`, `SRS.md`, `casos-de-uso/`, `adr/`, `diseno/`, `planes/`, `pruebas/`, `reportes/`, `operacion/`, `templates/`).
- Plantillas del ciclo de vida en `docs/templates/` (SRS IEEE 830, caso de uso, plan de implementación, DoD por módulo, ADR y reporte de pausa).
- Reglas específicas del proyecto en `.agents/rules/proyecto.md`.
- Archivos base de repositorio: `.gitignore`, `.env.example`, `README.md` y `CHANGELOG.md`.
- Matriz de trazabilidad inicial en `docs/pruebas/matriz-trazabilidad.md` (RF-01..RF-31, RNF-01..RNF-06 y CT-01..CT-14).
- Reporte de auditoría inicial de adopción en `docs/reportes/2026-12-27-auditoria-adopcion.md`.

### Changed
- Promoción de `docs/SRS.md` y `docs/casos-de-uso/casos-de-uso-v1.md` a `v1.0.0` tras aprobación formal de Etapa 1 (`APROBADO: requisitos`).
- Confirmación de convenciones en `.agents/rules/proyecto.md` (inglés técnico en código, español en UI/docs/slugs, GitHub + GitHub Actions, uso de `npm.cmd` en Windows/PowerShell).
- Actualización de `docs/diseno/modelo-de-datos-y-contratos-internos.md` y `docs/diseno/seguridad-y-amenazas.md` a `v0.2.0-draft`, cerrando `AUD-02`..`AUD-05`.
- Aprobación formal de Etapa 2 (`APROBADO: diseño`): `ADR-001` y `ADR-002` promovidos a `Aceptado` (Opción A elegida en ambos; `PEND-01` cerrado) y documentos de `docs/diseno/` promovidos a `v1.0.0`.
- Inicialización del repositorio Git en rama `main` (`AUD-01`), archivo de la Visión en `docs/referencia/vision-y-funcionamiento-completo.md` y retiro de 6 duplicados de la raíz (`AUD-08`).

### Fixed
- Restauración de 5 encabezados perdidos (`RF-11`, `RF-13`, `RF-18`, `RF-20`, `RF-27`) al consolidar `docs/SRS.md` (`v0.5.1-draft`).
- Restauración de 4 encabezados perdidos (`CU-07`, `CU-09`, `CU-13` y sección de matriz de trazabilidad) al consolidar `docs/casos-de-uso/casos-de-uso-v1.md` (`v0.1.1-draft`).
- Normalización de rutas y secciones obligatorias en `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` y `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md`.
