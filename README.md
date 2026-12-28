# Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)

Aplicación web educativa y de simulación dinámica para los contenidos teórico-prácticos de la asignatura **Tecnologías para la Automatización (ex Teoría de Control)**. Combina un **Modo Académico / Aprendizaje** (resolución guiada paso a paso con rigor de cátedra: álgebra de bloques, residuos y TIL, criterio de Routh-Hurwitz, lugar geométrico de las raíces y respuesta transitoria) con un **Modo Aplicación / Simulación** (estrategias ON/OFF, P, PI, PD, PID y escenarios físicos animados, incluyendo Aire Acondicionado Convencional vs. Inverter).

## Estado actual del proyecto

- **Etapa:** Etapas 1 (Requisitos `v1.0.0`) y 2 (Diseño `v1.0.0`, `ADR-001` y `ADR-002` aceptados) aprobadas; habilitada Etapa 3 (`/planificar-feature`).
- **Código de producto:** No inicializado todavía. No se escribirá código hasta recibir `APROBADO: plan <feature>`, conforme al ciclo de vida Nivel 3.
- **Estado vivo y próximos pasos:** Consultar [docs/STATUS.md](docs/STATUS.md) y el reporte de auditoría en [docs/reportes/2026-12-27-auditoria-adopcion.md](docs/reportes/2026-12-27-auditoria-adopcion.md).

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

## Instalación y ejecución local (previsto para Módulo 0)

El andamiaje del proyecto (`package.json`, TypeScript, Vite, ESLint, Vitest y CI) se inicializará en el **Módulo 0** luego de aprobar Requisitos, Diseño y Plan.

Requisitos locales verificados en esta estación de trabajo:
- Node.js `v26.15.0`
- npm `11.21.3` (en Windows PowerShell con política restringida invocar `npm.cmd`)
- Git `2.56.1`

Comandos previstos tras el Módulo 0:

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
```

## Documentación normativa

- Reglas específicas del proyecto: [.agents/rules/proyecto.md](.agents/rules/proyecto.md)
- Requerimientos: [docs/SRS.md](docs/SRS.md)
- Registro de cambios: [CHANGELOG.md](CHANGELOG.md)
