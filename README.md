# Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)

Aplicación web educativa y de simulación dinámica para los contenidos teórico-prácticos de la asignatura **Tecnologías para la Automatización (ex Teoría de Control)**. Combina un **Modo Académico / Aprendizaje** (resolución guiada paso a paso con rigor de cátedra: álgebra de bloques, residuos y TIL, criterio de Routh-Hurwitz, lugar geométrico de las raíces y respuesta transitoria) con un **Modo Aplicación / Simulación** (estrategias ON/OFF, P, PI, PD, PID y escenarios físicos animados, incluyendo Aire Acondicionado Convencional vs. Inverter).

## Estado actual del proyecto

- **Etapa:** Etapa 4 (Implementación por módulo) — Feature `nucleo-ui-navegacion`: **Módulos 0 (`andamiaje-ci`) y 1 (`landing-shell`) aprobados e integrados en `main`** con CI en verde.
- **Siguiente módulo:** Módulo 2 (`nucleo-matematico-base` — tipos, polinomios, parser seguro y cálculo puro de Radiografía).
- **Estado vivo y plan vigente:** Consultar [docs/STATUS.md](docs/STATUS.md) y [docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md](docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md).

## Stack aprobado (`ADR-001`, `ADR-002` — Aceptados)

- **Aplicación:** SPA 100% frontend en React + TypeScript + Vite (sin backend productivo ni costos recurrentes, según `docs/SRS.md` Sección 1.4).
- **Motor matemático (`src/core/math/`):** TypeScript puro, desacoplado del DOM, precisión `float64` (`RNF-02`), parser seguro sin `eval`/`Function` (`RNF-05`), integrador RK4.
- **Gráficos y UI:** SVG reactivo en React + `d3-scale`, editor nodal `@xyflow/react`, renderizado matemático `KaTeX` (`trust: false`), Tailwind CSS / tokens Material Design 3 (`RNF-03`).
- **Estado y persistencia:** Zustand + `localStorage` + exportación/importación `.ctrlproj` (JSON validado).
- **Testing:** Vitest con cobertura unitaria del 100% sobre el motor matemático (`RNF-06`) y casos testigo `CT-01`..`CT-13`.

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
```

## Documentación normativa

- Reglas específicas del proyecto: [.agents/rules/proyecto.md](.agents/rules/proyecto.md)
- Requerimientos: [docs/SRS.md](docs/SRS.md)
- Registro de cambios: [CHANGELOG.md](CHANGELOG.md)
