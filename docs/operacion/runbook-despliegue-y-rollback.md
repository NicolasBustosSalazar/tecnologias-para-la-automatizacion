# Runbook de Despliegue, Prueba de Humo y Rollback

- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Versión del documento:** `1.1.0` (vigente desde `v0.2.0`)
- **Última actualización:** 2026-12-30
- **Referencias normativas:** `docs/SRS.md` Sección 1.4 (`v1.0.0`), `docs/adr/ADR-001-arquitectura-y-motor-matematico.md`, `docs/diseno/seguridad-y-amenazas.md` (`SEC-01`..`SEC-05`), Reglas Globales Secciones 9, 11 y 12.

---

## 1. Arquitectura y Entornos

La aplicación es una **SPA 100% estática en el navegador** (React `19.3.1` + TypeScript `6.0.3` + Vite `8.4.6`). No posee backend productivo, base de datos remota, sesiones de usuario ni servicios pagos (`docs/SRS.md` Sección 1.4).

| Entorno | Ubicación / Comando | Base path (`VITE_BASE_PATH`) | Propósito |
| :--- | :--- | :--- | :--- |
| **Desarrollo local** | `npm.cmd run dev` (`http://localhost:5173/`) | `/` | Desarrollo interactivo con HMR (sin meta CSP de producción). |
| **Staging local (equivalente Pages)** | `$env:VITE_BASE_PATH='/tecnologias-para-la-automatizacion/'; npm.cmd run build; npm.cmd run preview` | `/tecnologias-para-la-automatizacion/` | Validación previa a producción del bundle exacto, meta CSP, chunks divididos y rutas relativas bajo subpath. |
| **Producción (GitHub Pages)** | `https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/` | Resuelto por `actions/configure-pages` (`steps.pages.outputs.base_path`) | Sitio público servido desde artefacto estático compilado por `.github/workflows/deploy-pages.yml` al integrarse en `main`. |

### 1.1 Variables de entorno y secretos

- **Secretos productivos:** Ninguno. La aplicación no consume APIs privadas ni almacena credenciales (`SEC-05`).
- **Variables de compilación:**
  - `VITE_BASE_PATH`: única variable consumida por `vite.config.ts`. En producción la resuelve automáticamente `actions/configure-pages` (`45bfe0192ca1faeb007ade9deae92b16b8254a0d # v6.0.0`) dentro de `.github/workflows/deploy-pages.yml`.
- **Seguridad inyectada en build de producción (`vite.config.ts`):**
  - `<meta name="referrer" content="no-referrer" />` en `index.html`.
  - `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" />` inyectada solo cuando `apply: 'build'`.

---

## 2. Migraciones, Persistencia y Respaldo

- **Base de datos remota:** No aplica (`docs/SRS.md` Sección 1.4).
- **Esquema de persistencia cliente (`CtrlProjFileV1`):**
  - Versión actual: `schemaVersion: "1.0.0"` (`src/core/persistence/ctrlprojSchema.ts`, `SEC-03`, `SEC-04`).
  - Almacenamiento automático en `localStorage` bajo clave versionada (`src/core/persistence/storage.ts`) con recuperación automática al estado por defecto ante JSON corrupto o esquema incompatible.
  - Política de evolución: todo cambio futuro en `CtrlProjFileV1` debe ser aditivo o incluir migrador explícito desde `1.0.0` probado con tests unitarios antes de desplegar.
- **Respaldo:**
  - **Código y configuración:** Historial Git completo en `origin/main` y tags anotados `vX.Y.Z`.
  - **Datos del usuario:** Exportación local en formato `.ctrlproj` (JSON <= 256 KB) desde el menú **Proyecto -> Exportar proyecto (.ctrlproj)** (`RF-02`).

---

## 3. Checklist Previo al Release

Antes de integrar a `main` y desplegar en producción, verificar todos los ítems:

1. **Auditoría y puerta previa:** Feature auditada en Etapa 5 (`/auditar-feature`) con `0` hallazgos bloqueantes abiertos y aprobación explícita registrada.
2. **Versión SemVer y registro:** `package.json` con versión `X.Y.Z` acordada y `CHANGELOG.md` actualizado bajo `## [X.Y.Z] - YYYY-MM-DD`.
3. **Verificación local completa (Windows PowerShell con `npm.cmd`):**
   ```powershell
   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd run test:coverage
   npm.cmd run build
   npm.cmd audit --audit-level=moderate
   ```
   Criterios obligatorios:
   - `0` errores/warnings de ESLint y `0` llamadas `console.*` en `src/`.
   - `100%` de cobertura por archivo en `src/core/math/**/*.ts` (`RNF-06`).
   - `0` advertencias de chunk `> 500 kB` en `vite build`.
   - `0` vulnerabilidades moderadas/altas/críticas en `npm audit`.
4. **Verificación de staging local (subpath de GitHub Pages):**
   ```powershell
   $env:VITE_BASE_PATH='/tecnologias-para-la-automatizacion/'
   npm.cmd run build
   Remove-Item Env:VITE_BASE_PATH
   ```
   Confirmar que `dist/index.html` contiene `<meta http-equiv="Content-Security-Policy" ...>` y rutas prefijadas con `/tecnologias-para-la-automatizacion/assets/`, y verificar visualmente sobre `npm.cmd run preview`.
5. **CI en GitHub Actions en verde:** Los dos jobs de `.github/workflows/ci.yml` (`Lint, Typecheck, Tests, Build y Audit` y `Escaneo de secretos (SEC-05)` con Gitleaks `v8.30.1`) deben concluir en `success` sobre la rama de release.
6. **Confirmación explícita del usuario:** Obtener aprobación explícita (`APROBADO: release vX.Y.Z`) antes de ejecutar merge a `main`, despliegue en producción o push del tag.

---

## 4. Procedimiento de Despliegue en Producción

1. Integrar la rama de release en `main` mediante fast-forward o merge aprobado (nunca commitear directo en `main`):
   ```powershell
   git checkout main
   git pull --ff-only origin main
   git merge --ff-only chore/release-vX.Y.Z
   git push origin main
   ```
2. Supervisar la ejecución automática de los workflows sobre `main`:
   - `CI` (`.github/workflows/ci.yml`) -> estado `success`.
   - `Deploy GitHub Pages` (`.github/workflows/deploy-pages.yml`) -> estado `success` y URL publicada `https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/`.
3. Ejecutar la **Prueba de Humo** de la Sección 5 sobre la URL productiva.
4. Solo si la prueba de humo resulta **100% PASS**:
   - Crear y publicar el tag anotado SemVer sobre el commit verificado:
     ```powershell
     git tag -a vX.Y.Z -m "Release vX.Y.Z - <resumen>"
     git push origin vX.Y.Z
     ```
   - Registrar la evidencia del humo y el tag en `docs/reportes/YYYY-MM-DD-release-vX.Y.Z.md` y actualizar `docs/STATUS.md`.

---

## 5. Prueba de Humo en Producción (Obligatoria)

Ejecutar sobre `https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/` en un navegador real (escritorio `1280×720` y tablet `768×1024`):

| # | Verificación | Criterio de aceptación |
| :--- | :--- | :--- |
| 1 | **Carga inicial y seguridad (Health Check)** | HTTP 200; título oficial visible; `<meta name="referrer" content="no-referrer">` y `<meta http-equiv="Content-Security-Policy">` presentes en el DOM; `xyflow-vendor` y `d3-vendor` **no** cargados en Landing (`AUD-MA5-05`); `0` errores de consola; `0` violaciones CSP; `0` peticiones a orígenes externos (`RNF-05`, `AUD-F1-03`). |
| 2 | **Renderizado KaTeX y Landing (`RF-01`)** | Fórmula institucional $P(s)=\frac{G(s)}{1+G(s)H(s)}$ renderizada con `0` elementos `.katex-error` (`SEC-02`); navegación a Modo Académico y conmutación a Modo Simulación sin recarga de página. |
| 3 | **Catálogo de 12 presets y Radiografía (`RF-02`, `RF-04`)** | Carga de al menos un ejercicio oficial (ej. `TP3-Ej8` o `TP8-Ej2`), actualización reactiva de `G(s)H(s)`, `q(s)` y `P(s)` al variar `K`, tooltips técnicos visibles. |
| 4 | **Ingreso directo y política `SUP-03` (`RF-31`)** | Selección de modo de ingreso (ej. `q_characteristic`), aplicación sin error y bloqueo informativo de módulos no aplicables (incluido `Modo Integrador`). |
| 5 | **Ayuda contextual diferida (`RF-05`, `AUD-F1-05`)** | Apertura de `HelpDrawer` cargando el chunk lazy sin errores ni violación CSP; cierre con `Escape`; barra `ChartLegendBar` visible. |
| 6 | **Módulos académicos diferidos (`RF-06`..`RF-24`)** | Carga lazy de `Álgebra de Bloques` (`@xyflow/react`), `Estabilidad (Routh-Hurwitz)` (`TP6-Ej8a` con signo `−` y `2` badges `"Cambio"`, `TP6-Ej8c` con `2` carteles permanentes de fila nula) y `Lugar de las Raíces` (`TP7-Ej1b` con bloqueo de `K` en `s₁ = -1+j` y `K = 5` sugerido), con `0` `.katex-error`. |
| 7 | **Modo Integrador TP8 (`RF-25`)** | Carga de `TP8-Ej2` en `06 Modo Integrador (TP8)` con `"Ver todo desarrollado"` desplegando las 6 etapas encadenadas (Bloques, Radiografía, Routh, LGR, Parámetros/Diseño Inverso y Respuesta temporal `y(∞) = 2,73`) sin `.katex-error` ni errores de consola. |
| 8 | **Exportación `.ctrlproj` y responsividad (`RF-02`, `RNF-04`)** | Disparo de exportación `.ctrlproj` sin violación CSP ni error en consola; `0` desborde horizontal (`scrollWidth <= clientWidth`) en `1280×720` y `768×1024`; acceso visible a `Decimales UI` y sin solapamiento entre `Ayuda` y `Paso siguiente`. |

---

## 6. Procedimiento de Rollback Inmediato

Si la prueba de humo falla o se detecta un incidente en producción, **restaurar el servicio primero y diagnosticar después** (Reglas Globales Sección 12).

### Opción A — Rollback seguro sin reescritura de historial (Recomendada)

Revierte los commits del release fallido creando un commit de reversión auditado que dispara automáticamente el re-despliegue de GitHub Pages:

```powershell
# 1. Identificar el rango de commits del release defectuoso o el último commit sano
git log -n 10 --oneline

# 2. Crear rama de rollback a partir de main (o aplicar revert en rama hotfix/rollback-vX.Y.Z)
git checkout main
git pull --ff-only origin main
git checkout -b hotfix/rollback-vX.Y.Z

# 3. Revertir los commits defectuosos (del más nuevo al más antiguo)
git revert --no-commit <SHA_MALO_MAS_NUEVO>^..<SHA_ULTIMO_SANO>
# Para un único commit:
# git revert --no-edit <SHA_DEFECTUOSO>

# 4. Verificar build y tests locales antes de subir
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test:coverage
npm.cmd run build

# 5. Commitear, subir y esperar CI en verde
git commit -m "revert(release): revertir despliegue vX.Y.Z por fallo en prueba de humo"
git push -u origin hotfix/rollback-vX.Y.Z
```

Tras CI en verde y confirmación explícita del usuario:
1. Mergear `hotfix/rollback-vX.Y.Z` a `main` y hacer `git push origin main`.
2. Verificar que `Deploy GitHub Pages` complete en `success` y confirmar que la prueba de humo pase en producción.
3. Si el tag `vX.Y.Z` aún no se publicó, no crearlo. Si ya se hubiera publicado y requiere anulación, pedir confirmación explícita del usuario antes de eliminar tags remotos (nunca usar `git push --force` sobre `main`).

### Opción B — Mitigación de emergencia cuando `main` ya estaba en un estado previo estable

Si el despliegue fallido provino únicamente de un error transitorio del runner de GitHub Pages sin defectos en `main`, relanzar manualmente el workflow estable mediante `workflow_dispatch`:

```powershell
gh workflow run deploy-pages.yml --ref main
```

---

## 7. Procedimiento de Hotfix ante Incidente en Producción

1. **Restaurar el servicio primero:** Ejecutar Sección 6 (Rollback) si el incidente degrada disponibilidad, cálculos matemáticos o seguridad.
2. **Reproducir fuera de producción:** Reproducir determinísticamente en local (`vite dev` / `vite preview` / Vitest).
3. **Corregir en rama `hotfix/<desc>`:**
   - Escribir test de regresión que falle antes de la corrección y pase después (manteniendo `100%` por archivo en `src/core/math/**/*.ts`).
   - Aplicar la corrección mínima necesaria.
   - Ejecutar `lint`, `typecheck`, `test:coverage`, `build` y `npm audit`.
4. **Aprobar y publicar:** Seguir Secciones 3, 4 y 5 con incremento `PATCH` (`vX.Y.(Z+1)`).
5. **Postmortem:** Redactar `docs/reportes/YYYY-MM-DD-postmortem-<incidente>.md` detallando causa raíz, impacto, línea de tiempo y acciones preventivas.
