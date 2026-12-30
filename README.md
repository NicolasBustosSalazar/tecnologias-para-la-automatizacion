# Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)

Aplicación web educativa y de simulación dinámica para los contenidos teórico-prácticos de la asignatura **Tecnologías para la Automatización (ex Teoría de Control)**. Combina un **Modo Académico / Aprendizaje** (resolución guiada paso a paso con rigor de cátedra: álgebra de bloques, residuos y TIL, criterio de Routh-Hurwitz, lugar geométrico de las raíces y respuesta transitoria) con un **Modo Aplicación / Simulación** (estrategias ON/OFF, P, PI, PD, PID y escenarios físicos animados, incluyendo Aire Acondicionado Convencional vs. Inverter).

## Estado actual del proyecto

- **Etapa:** **Etapa 6 (`/release`) — Preparación de release `v0.1.0`** sobre la feature `nucleo-ui-navegacion` (`APROBADO: feature nucleo-ui-navegacion`; Módulos 0 a 5 + remediación `AUD-F1-01`..`AUD-F1-08` integrados en `main` con CI en GitHub Actions y despliegue estático en GitHub Pages).
- **Sitio público (GitHub Pages):** https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/
- **Capacidades implementadas en `nucleo-ui-navegacion` (`RF-01`..`RF-05`, `RF-31`):**
  - Landing Page institucional y Header persistente con conmutación entre Modo Académico y Modo Simulación sin recarga (`RF-01`).
  - Motor matemático puro en `src/core/math/` con aritmética polinómica/paramétrica `float64`, parser seguro sin `eval`/`Function` y cobertura unitaria del 100% por archivo (`RNF-02`, `RNF-05`, `RNF-06`).
  - Estado global Zustand persistido en `localStorage`, catálogo oficial de los 12 ejercicios de cátedra (`TP3-Ej5` a `TP8-Ej2`), exportación/importación `.ctrlproj` validada por lista blanca (`SEC-03`/`SEC-04`) y utilidades SVG/PNG/PDF imprimible (`RF-02`).
  - Control transversal paso a paso vs. vista completa `"Ver todo desarrollado"` (`RF-03`), ingreso directo algebraico en 4 modos con política `SUP-03` (`RF-31`) y panel reactivo **Radiografía del Sistema** con colores semánticos y tooltips técnicos (`RF-04`).
  - Sistema de ayuda contextual diferido (`HelpDrawer`, `HelpTrigger`, `ChartLegendBar`) con formulario oficial, tabla de Laplace (entradas 1–11 + nota `VACÍO-04`), mapa conceptual y alertas obligatorias (`RF-05`).
- **Próximo hito:** Cerrar release `v0.1.0` (prueba de humo sobre GitHub Pages y tag anotado) y planificar en Etapa 3 (`/planificar-feature`) la feature `modo-academico` (`RF-06`..`RF-25`).
- **Estado vivo y documentación:** Consultar [docs/STATUS.md](docs/STATUS.md), [docs/operacion/manual-de-usuario.md](docs/operacion/manual-de-usuario.md), [docs/operacion/runbook-despliegue-y-rollback.md](docs/operacion/runbook-despliegue-y-rollback.md) y [docs/reportes/2026-12-29-auditoria-nucleo-ui-navegacion.md](docs/reportes/2026-12-29-auditoria-nucleo-ui-navegacion.md).

## Stack aprobado (`ADR-001`, `ADR-002` — Aceptados)

- **Aplicación:** SPA 100% frontend en React `19.3.1` + TypeScript `6.0.3` (`strict`) + Vite `8.4.6` (sin backend productivo, sin telemetría ni CDN externos, según `docs/SRS.md` Sección 1.4).
- **Motor matemático (`src/core/math/`):** TypeScript puro, desacoplado del DOM, precisión `float64` (`RNF-02`), parser seguro sin `eval`/`Function` (`RNF-05`), integrador RK4 (planificado en `modo-simulacion-control`).
- **Gráficos y UI:** SVG reactivo en React + `d3-scale` y editor nodal `@xyflow/react` (planificados en `modo-academico`), renderizado matemático `KaTeX` `0.19.4` (`trust: false`, `strict: "warn"`), tipografía local `@fontsource/inter` `6.0.1` (`latin`/`latin-ext`), Tailwind CSS `4.3.5` con tokens Material Design 3 (`RNF-03`).
- **Estado y persistencia:** Zustand `5.1.1` + `localStorage` + exportación/importación `.ctrlproj` (JSON validado `<= 256 KB`).
- **Testing y calidad:** ESLint `10.17.0` (`no-eval`, `no-implied-eval`, `no-new-func`), Vitest `5.1.2` con umbral del 100% por archivo en `src/core/math/**/*.ts` (`RNF-06`), `npm audit` y Gitleaks `v8.30.1` en GitHub Actions.

## Estructura documental

```text
docs/
  STATUS.md              Estado vivo y memoria entre sesiones
  SRS.md                 Especificación de requerimientos (v1.0.0 — Aprobado)
  casos-de-uso/          Especificación de casos de uso (CU-01..CU-15, v1.0.0 — Aprobado)
  adr/                   Decisiones de arquitectura (ADR-001, ADR-002 — Aceptados)
  diseno/                Modelo de datos, contratos internos y seguridad (v1.0.0 — Aprobados)
  referencia/            Documento histórico de Visión (solo referencia contextual)
  planes/                Planes de implementación y DoD por módulo (Etapa 3)
  pruebas/               Matriz de trazabilidad RF/RNF -> casos -> tests
  reportes/              Reportes de auditoría y reportes de pausa por módulo
  operacion/             Manual de usuario, runbook y procedimientos operativos
  templates/             Plantillas normalizadas del ciclo de vida
.agents/rules/           Reglas específicas del proyecto
```

## Instalación y ejecución local

Requisitos locales verificados:
- Node.js `v26.15.0` (en CI: Node `24`)
- npm `11.21.3` (en Windows PowerShell con política restringida invocar `npm.cmd`)
- Git `2.56.1`

Comandos operativos:

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run test:coverage
npm.cmd run build
npm.cmd run preview
npm.cmd audit --audit-level=moderate
```

## Documentación normativa

- Reglas específicas del proyecto: [.agents/rules/proyecto.md](.agents/rules/proyecto.md)
- Requerimientos: [docs/SRS.md](docs/SRS.md)
- Registro de cambios: [CHANGELOG.md](CHANGELOG.md)
