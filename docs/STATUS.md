# Estado del Proyecto (`STATUS.md`)

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Última actualización:** 2026-12-28
- **Clasificación del trabajo:** Nivel 3 (Sistema completo desde cero)
- **Etapa actual del ciclo de vida:** **Etapa 4 (Implementación por módulo) — Módulo 0 (`andamiaje-ci`) en pausa esperando verificación manual y `APROBADO: andamiaje-ci`**
- **Repositorio Git:** Rama activa `feature/nucleo-ui-navegacion-andamiaje-ci` (`main` aún sin merge hasta aprobación del Módulo 0; remoto/CI: GitHub + GitHub Actions)
- **Código de producto:** Módulo 0 implementado (`5/5` tests pasando, `lint`/`typecheck`/`build`/`audit` en verde)

---

## 1. Estado de Documentación y Puertas de Aprobación

| Artefacto | Ruta | Versión | Estado | Puerta |
| :--- | :--- | :---: | :--- | :--- |
| SRS | `docs/SRS.md` | `1.0.0` | **Aprobado** (`SUP-01`..`SUP-07`, títulos y prioridades `P0`/`P1` confirmados) | `APROBADO: requisitos` (Cerrada) |
| Casos de Uso | `docs/casos-de-uso/casos-de-uso-v1.md` | `1.0.0` | **Aprobado** (`CU-01`..`CU-15` y matriz confirmados) | `APROBADO: requisitos` (Cerrada) |
| Reglas del proyecto | `.agents/rules/proyecto.md` | — | **Vigente** (idioma, GitHub/Actions, `npm.cmd`, stack aprobado) | Confirmado |
| ADR-001 | `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` | — | **Aceptado** (Opción A: SPA 100% frontend + TS puro; cierra `PEND-01`) | `APROBADO: diseño` (Cerrada) |
| ADR-002 | `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md` | — | **Aceptado** (Opción A: SVG + `d3-scale`, `@xyflow/react`, `KaTeX`, Tailwind) | `APROBADO: diseño` (Cerrada) |
| Modelo de datos | `docs/diseno/modelo-de-datos-y-contratos-internos.md` | `1.0.0` | **Aprobado** (`AUD-02`, `AUD-03` y `AUD-04` cerrados) | `APROBADO: diseño` (Cerrada) |
| Seguridad y amenazas | `docs/diseno/seguridad-y-amenazas.md` | `1.0.0` | **Aprobado** (`AUD-05` cerrado; `SEC-01`..`SEC-05` alineados) | `APROBADO: diseño` (Cerrada) |
| Referencia contextual | `docs/referencia/vision-y-funcionamiento-completo.md` | — | Archivado (`AUD-08` cerrado; prevalece `docs/SRS.md`) | — |
| Matriz de pruebas | `docs/pruebas/matriz-trazabilidad.md` | — | Actualizada (`TC-00-01`..`TC-00-04` pasando; `SEC-02` cubierto; 0/31 RF implementados) | Actualizar por módulo |
| Plan `nucleo-ui-navegacion` | `docs/planes/2026-12-28-plan-nucleo-ui-navegacion.md` | `1.0.0` | **Aprobado** (`APROBADO: plan nucleo-ui-navegacion` + `@fontsource/inter`) | Etapa 3 cerrada |
| Reporte pausa Módulo 0 | `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md` | — | **Emitido — esperando verificación manual** | Pendiente `APROBADO: andamiaje-ci` |
| Reporte de auditoría | `docs/reportes/2026-12-27-auditoria-adopcion.md` | — | Emitido y trazado (`AUD-01`..`AUD-09` atendidos) | Cerrado |
| Plantillas y base | `docs/templates/`, `.gitignore`, `.env.example`, `README.md`, `CHANGELOG.md` | — | Completos | — |

---

## 2. Módulos Realizados

Ninguno todavía. Inventario de módulos definidos en `docs/SRS.md` Sección 1.2 (todos en estado `Pendiente`):

1. **Feature `nucleo-ui-navegacion` (Plan `v1.0.0` aprobado):**
   - Módulo 0 `andamiaje-ci` (`feature/nucleo-ui-navegacion-andamiaje-ci`) — **Implementado, esperando `APROBADO: andamiaje-ci`**.
   - Módulo 1 `landing-shell` (Landing Page `RF-01`, Header, `StepViewContainer` `RF-03`) — `Pendiente`.
   - Módulo 2 `nucleo-matematico-base` (`types`, `polynomial`, `parser`, `radiography`) — `Pendiente`.
   - Módulo 3 `estado-catalogo-persistencia` (`RF-02`, `.ctrlproj`, 12 presets) — `Pendiente`.
   - Módulo 4 `ingreso-directo-radiografia` (`RF-31`, `RF-04`) — `Pendiente`.
   - Módulo 5 `ayuda-contextual-leyendas` (`RF-05`, `ChartLegendBar`) — `Pendiente`.
2. **Feature `modo-academico`:** `algebra-bloques`, `residuos-til`, `estabilidad-routh`, `lugar-raices`, `respuesta-transitoria`, `modo-integrador` — `Pendiente de planificar`.
3. **Feature `modo-simulacion-control`:** `estrategias-control`, `escenarios-fisicos` — `Pendiente de planificar`.

---

## 3. Cierre de Brechas de Auditoría (`AUD-01`..`AUD-09`)

- `AUD-01` (Git): **Cerrado** (`git init -b main`).
- `AUD-02` (`ParametricRationalFunction` para $P(s)$ con $K$ simbólico en denominador): **Cerrado** en `docs/diseno/modelo-de-datos-y-contratos-internos.md` `v0.2.0-draft`.
- `AUD-03` (`CalculationStep` transversal y contratos de `algebra-bloques`/EDO, Routh cruzado/semirrectas, LGR punto de prueba, diseño inverso y estrategias/escenarios): **Cerrado** en `v0.2.0-draft`.
- `AUD-04` (Esquema `.ctrlproj` `CtrlProjFileV1` con `ui`, `blockDiagram` y `simulation`): **Cerrado** en `v0.2.0-draft`.
- `AUD-05` (Gramática léxica explícita en `SEC-01` por contexto algebraico y EDO): **Cerrado** en `docs/diseno/seguridad-y-amenazas.md` `v0.2.0-draft`.
- `AUD-06` (Prioridades `P0`/`P1` y encabezados restaurados): **Cerrado** (`APROBADO: requisitos`, `docs/SRS.md` `v1.0.0`).
- `AUD-07` (`VACÍO-04` tabla completa de Laplace entradas 12 y 13 para `RF-05`): **Abierto (no bloqueante)** — pendiente antes de implementar `RF-05`.
- `AUD-08` (Duplicados de raíz): **Cerrado** (Visión archivada en `docs/referencia/vision-y-funcionamiento-completo.md`; 6 duplicados eliminados de la raíz).
- `AUD-09` (`npm.cmd` en Windows/PowerShell): **Cerrado** (documentado en `.agents/rules/proyecto.md` Sección 6 y `README.md`).

---

## 4. Decisiones Abiertas y Bloqueos

- **Puerta actual (Etapa 4 — Módulo 0):** Verificación manual del usuario y aprobación explícita **`APROBADO: andamiaje-ci`** para habilitar el merge a `main` (o continuación hacia el Módulo 1 `landing-shell` — Landing Page).
- **No verificado en remoto:** El workflow `.github/workflows/ci.yml` (incluyendo `gitleaks/gitleaks-action@v2`) no se ejecutó en GitHub Actions todavía porque no hay remoto GitHub configurado ni push realizado.
- **Pendiente no bloqueante (`VACÍO-04`):** Tabla completa de Laplace (entradas 12 y 13 citadas por TP4) para el formulario de ayuda de `RF-05`; no bloquea Módulos 0 a 4.

---

## 5. Próximo Paso Exacto

1. El usuario ejecuta la verificación manual del reporte `docs/reportes/2026-12-28-nucleo-ui-navegacion-andamiaje-ci.md` (`npm.cmd run dev` + inspección de red y renderizado KaTeX).
2. Al recibir **`APROBADO: andamiaje-ci`**, integrar a `main` según instrucción del usuario e iniciar exclusivamente el **Módulo 1 (`landing-shell` — Landing Page)** en la rama `feature/nucleo-ui-navegacion-landing-shell`.
