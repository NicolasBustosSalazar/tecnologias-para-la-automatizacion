# Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)

Aplicación web educativa y de simulación dinámica para los contenidos teórico-prácticos de la asignatura **Tecnologías para la Automatización (ex Teoría de Control)**. Combina un **Modo Académico / Aprendizaje** (resolución guiada paso a paso con rigor de cátedra: álgebra de bloques, residuos y TIL, criterio de Routh-Hurwitz, lugar geométrico de las raíces y respuesta transitoria) con un **Modo Aplicación / Simulación** (estrategias ON/OFF, P, PI, PD, PID y escenarios físicos animados, incluyendo Aire Acondicionado Convencional vs. Inverter).

## Estado actual del proyecto

- **Etapa:** **Etapa 5 (`modo-academico` auditada, remediada y aprobada en `main`)** sobre base estable `v0.1.0` (`nucleo-ui-navegacion`, publicada y verificada en GitHub Pages), lista para Etapa 6 (`/release v0.2.0`).
- **Sitio público (GitHub Pages):** https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/
- **Capacidades implementadas (`RF-01`..`RF-25`, `RF-31` — 26/31 RF completos):**
  - **Feature `nucleo-ui-navegacion` (`v0.1.0`):** Landing Page institucional, Header persistente sin recarga (`RF-01`), store Zustand con `localStorage`, catálogo oficial de 12 ejercicios (`TP3-Ej5` a `TP8-Ej2`), exportación/importación `.ctrlproj` validada (`SEC-03`/`SEC-04`), descarga SVG/PNG por gráfico y resumen imprimible PDF (`RF-02`), paso a paso / `"Ver todo desarrollado"` (`RF-03`), **Radiografía del Sistema** reactiva con tooltips semánticos (`RF-04`), ingreso directo algebraico en 4 modos con política `SUP-03` (`RF-31`) y ayuda contextual diferida con leyendas fijas (`RF-05`).
  - **Feature `modo-academico` — 12/12 módulos integrados (`RF-06`..`RF-25`):**
    - Motor matemático puro en `src/core/math/` con cobertura unitaria del **100% por archivo** (**32/32** archivos en `float64`, `RNF-02`/`RNF-06`, `CT-01`..`CT-13` completos): raíces hasta grado 8 con multiplicidades, completado de cuadrados, sustitución binomial, reducción canónica de diagramas con superposición de perturbaciones $N(s)$, parser seguro de EDO (prima y Leibniz), residuos gráficos/analíticos, TIL y Teorema del Valor Final, Routh-Hurwitz numérico/paramétrico con Casos Especiales 1–2 y desplazamiento de eje, 7 Reglas del Lugar Geométrico de las Raíces, respuesta transitoria de 2.º orden y orden superior (polos dominantes `SUP-01`/`SUP-02`) y diseño inverso en 4 modalidades.
    - Interfaz académica completa con carga diferida (`React.lazy`, `xyflow-vendor` y `d3-vendor` aislados fuera de Landing): editor nodal `@xyflow/react` + pestaña EDO (`RF-06`..`RF-08`), Residuos y TIL animados (`RF-09`..`RF-11`), Estabilidad Routh-Hurwitz con carteles permanentes, semirrectas de `K` y desplazamiento de eje (`RF-12`..`RF-15`), Lugar de las Raíces interactivo con capas reversibles y deslizador `K` sincronizado (`RF-16`..`RF-20`), Respuesta Transitoria + Diseño Inverso (`RF-21`..`RF-24`) y **Modo Integrador estilo TP8** de 6 etapas continuas e imprimibles (`RF-25`).
- **Próximo hito:** Cierre de Etapa 5 (`APROBADO: feature modo-academico`), release `v0.2.0` (Etapa 6 `/release`) y planificación de la feature `modo-simulacion-control` (`RF-26`..`RF-30`).
- **Estado vivo y documentación:** Consultar [docs/STATUS.md](docs/STATUS.md), [docs/pruebas/matriz-trazabilidad.md](docs/pruebas/matriz-trazabilidad.md), [docs/operacion/manual-de-usuario.md](docs/operacion/manual-de-usuario.md), [docs/operacion/runbook-despliegue-y-rollback.md](docs/operacion/runbook-despliegue-y-rollback.md) y los reportes en [docs/reportes/](docs/reportes/).

## Stack aprobado (`ADR-001`, `ADR-002` — Aceptados)

- **Aplicación:** SPA 100% frontend en React `19.3.1` + TypeScript `6.0.3` (`strict`) + Vite `8.4.6` (sin backend productivo, sin telemetría ni CDN externos, según `docs/SRS.md` Sección 1.4).
- **Motor matemático (`src/core/math/`):** TypeScript puro, desacoplado del DOM, precisión `float64` (`RNF-02`), parser seguro sin `eval`/`Function` (`RNF-05`), integrador RK4 (planificado en `modo-simulacion-control`).
- **Gráficos y UI:** SVG reactivo en React + `d3-scale` `4.0.3` y editor nodal `@xyflow/react` `13.1.0` (cargado de forma diferida), renderizado matemático `KaTeX` `0.19.4` (`trust: false`, `strict: "warn"`), tipografía local `@fontsource/inter` `6.0.1` (`latin`/`latin-ext`), Tailwind CSS `4.3.5` con tokens Material Design 3 (`RNF-03`).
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
