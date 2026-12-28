# Reporte de Auditoría y Adopción de Proyecto (`/adoptar-proyecto`)

- **Fecha:** 2026-12-27
- **Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)
- **Alcance de esta auditoría:** Inventario del repositorio actual, verificación de build/lint/tests, auditoría técnica y matemática de la documentación existente, creación de estructura `docs/` y plantillas faltantes sin modificar código de producto ni los archivos originales de la raíz.

---

## 1. Inventario del Estado Real (Pre-Adopción)

### 1.1 Estructura y artefactos hallados en la raíz
Al iniciar la auditoría no existía código fuente, repositorio Git, estructura `docs/`, `README.md`, `CHANGELOG.md`, `.gitignore`, `.env.example` ni reglas de proyecto (`.agents/rules/` o `GEMINI.md`). Únicamente se encontraron 7 documentos Markdown sueltos en la raíz:

| Archivo original en raíz | Tamaño | Rol detectado | Estado al auditar |
| :--- | :---: | :--- | :--- |
| `Visión y Funcionamiento Completo (Versión Final).md` | 44 870 B | Documento maestro de visión | Referencia contextual (supeditado al SRS) |
| `srs-final-v0-5-0-tecnologías-para-la-automatización.md` | 44 217 B | Borrador de SRS (`v0.5.0-draft`) | Borrador no aprobado; 5 encabezados perdidos |
| `casos-de-uso-plataforma-web-de-tecnologías-para-la-automatización-V1.md` | 20 514 B | Casos de uso (`v0.1.0-draft`) | Borrador no aprobado; 4 encabezados perdidos |
| `adr-001-arquitectura-y-motor-matemático.md` | 4 800 B | ADR de arquitectura y motor matemático | Propuesto; falta sección Fuentes consultadas |
| `adr-002-gráficos-animados-editor-de-bloques-y-ui.md` | 3 894 B | ADR de gráficos, editor nodal y UI | Propuesto; falta sección Fuentes y tabla pros/contras |
| `modelo-de-datos-y-contratos-internos.md` | 8 510 B | Modelo de datos y contratos TS (`v0.1.0-draft`) | Borrador; 4 brechas de contratos detectadas |
| `seguridad-validación-y-modelo-de-amenazas.md` | 3 726 B | Modelo de amenazas OWASP frontend (`v0.1.0-draft`) | Borrador; detalle menor en whitelist `SEC-01` |

> Los 7 archivos originales de la raíz se conservaron intactos (no modificados ni borrados) conforme a la regla no destructiva de `/adoptar-proyecto`. Su versión consolidada y normalizada vive ahora en `docs/`.

### 1.2 Stack, código, base de datos, integraciones y CI
- **Código fuente:** Inexistente (0 archivos `.ts`/`.tsx`/`.js`/`.css`).
- **Dependencias / `package.json`:** Inexistente.
- **Variables de entorno / secretos:** No existen archivos `.env*` ni credenciales en el directorio.
- **Base de datos y migraciones:** No aplica (arquitectura 100% frontend con `localStorage` y archivos `.ctrlproj`, según `docs/SRS.md` Sección 1.4 y `ADR-001`).
- **Integraciones externas:** Ninguna (sin APIs externas, sin telemetría, sin pagos, sin autenticación).
- **Tests y CI:** Inexistentes (0 tests, sin `.github/workflows/`).
- **Control de versiones (Git):** El directorio **no es un repositorio Git** (`git status` falló con `fatal: not a git repository`).

### 1.3 Herramientas verificadas en la estación de trabajo
Comandos ejecutados el `2026-12-27`:
- `git --version`: `git version 2.56.1.windows.2`
- `node --version`: `v26.15.0`
- `npm --version`: **Error de PowerShell** (`UnauthorizedAccess` — `npm.ps1` bloqueado por `ExecutionPolicy`).
- `npm.cmd --version`: `11.21.3` (operativo invocando `npm.cmd`).
- `pnpm --version`: No instalado (`CommandNotFoundException`).

---

## 2. Resultado de Build, Lint y Tests Actuales

| Verificación | Comando | Resultado registrado |
| :--- | :--- | :--- |
| Git status | `git status` | **Fallo (exit 1):** `fatal: not a git repository (or any of the parent directories): .git` |
| Lint | *(Sin script)* | **No ejecutable:** no existe `package.json` ni código fuente |
| Typecheck | *(Sin script)* | **No ejecutable:** no existe `tsconfig.json` ni código fuente |
| Tests | *(Sin script)* | **No ejecutable:** no existe framework de tests ni código fuente (cobertura 0%) |
| Build | *(Sin script)* | **No ejecutable:** no existe configuración de Vite ni código fuente |

---

## 3. Hallazgos de Auditoría sobre la Documentación Existente

### 3.1 Defectos estructurales corregidos al consolidar en `docs/`
1. **5 encabezados de requisitos faltantes en el SRS raíz (`srs-final-v0-5-0`):**
   - Líneas 223–224: faltaba `#### RF-11` (TIL, TVF y gráfica animada $y(t)$).
   - Líneas 237–238: faltaba `#### RF-13` (Tabla de Routh, intervalos de $K$ y mínima inestabilidad).
   - Líneas 289–290: faltaba `#### RF-18` (Regla 6 del LGR: punto de prueba $s_1$, ángulo y módulo).
   - Líneas 305–306: faltaba `#### RF-20` (Tabla por tramos de $K$ y deslizador sincronizado).
   - Líneas 373–374: faltaba `#### RF-27` (Vinculación de estrategias lineales al mini plano $s$).
   - **Acción:** Restaurados en `docs/SRS.md` (`v0.5.1-draft`) y marcados como `Inferido` para confirmación.
2. **4 encabezados faltantes en Casos de Uso raíz (`casos-de-uso-...-V1.md`):**
   - Línea 119: faltaba `### CU-07`.
   - Línea 155: faltaba `### CU-09`.
   - Línea 220: faltaba `### CU-13`.
   - Línea 260: faltaba el encabezado de sección de la matriz de trazabilidad (`## 5. Matriz de Trazabilidad RF -> Casos de Uso`).
   - **Acción:** Restaurados en `docs/casos-de-uso/casos-de-uso-v1.md` (`v0.1.1-draft`) y marcados como `Inferido` para confirmación.
3. **Referencias internas rotas y nombres no normalizados:**
   - Todos los documentos citaban `docs/SRS.md`, `ADR-001`, `ADR-002`, `seguridad-y-amenazas.md` y `GEMINI.md`, rutas que no existían.
   - **Acción:** Creadas las rutas canónicas bajo `docs/` y `.agents/rules/proyecto.md`.
4. **Secciones incompletas en ADRs respecto de `/nuevo-adr`:**
   - Faltaba la sección explícita **Fuentes consultadas** y la evaluación estructurada de pros/contras de las alternativas.
   - **Acción:** Completadas en `docs/adr/ADR-001-arquitectura-y-motor-matematico.md` y `docs/adr/ADR-002-graficos-animados-editor-bloques-ui.md`, declarando explícitamente las versiones de librerías como **No verificado** hasta el Módulo 0.

### 3.2 Verificación matemática de consistencia interna del SRS
Se verificaron analíticamente los valores testigo y modelos del SRS (`docs/SRS.md` Secciones 3 y 5):
- **`CT-01` a `CT-14`:** Todos matemáticamente consistentes con los resultados declarados (incluyendo signos y exclusión de $s_1,s_2$ en `CT-03` con $y(0)=0$; cambios de signo de mínima inestabilidad en `CT-06` con $K < -373/15$; multiplicidad doble en $\pm j$ en `CT-07` `8c`; métricas de `CT-09` y `CT-10`; y rampa `CT-14`).
- **`RF-28` (Aire Acondicionado Convencional vs. Inverter):** En régimen a $24\,^\circ\text{C}$ ($u_{ss} = 5/9 \approx 0{,}5556$), la potencia relativa media del Convencional es $\approx 5/9$ y la del Inverter es $0{,}4(5/9)+0{,}6(5/9)^2 = 11/27 \approx 0{,}4074$, arrojando un ahorro teórico de $\approx 26{,}67\% \ge 20\%$. Modelo consistente con el criterio de aceptación.
- **`RF-29` (Estación de soldadura, TP6 Ej. 10):** Con $a=5$, $q(s)=s^3+5s^2+9s+20+5K$ da $K_{\text{crit}}=5$ en la fila $s^1$. Consistente.

### 3.3 Discrepancias Visión vs. SRS (ya resueltas por precedencia)
El archivo `Visión y Funcionamiento Completo (Versión Final).md` quedó desactualizado en tres puntos respecto de `docs/SRS.md`:
1. Menciona $t_c$ respecto de "valor final 1" (el SRS exige respecto de $y(\infty) = P(0)$).
2. Expresa el centroide como $\sigma_a = -(\sum\text{polos} - \sum\text{ceros})/(n-m)$ (el SRS formaliza la fórmula en coordenadas reales $\sigma_a = (\sum\text{Re}(p_i) - \sum\text{Re}(z_j))/(n-m)$).
3. Propone una hoja de ruta en "Etapas 1 a 8" diferente de la taxonomía de 3 Features / 10 Módulos de `docs/SRS.md` Sección 1.2 y de las 7 etapas del ciclo de vida de las Reglas Globales.

Prevalece `docs/SRS.md` en todos los casos.

---

## 4. Deuda Técnica, Brechas de Diseño y Riesgos de Seguridad

| ID | Categoría | Hallazgo | Severidad | Acción recomendada |
| :--- | :--- | :--- | :---: | :--- |
| `AUD-01` | Control de versiones | No existe repositorio Git (`.git`) ni rama `main`. | Alta | Confirmar inicialización con `git init` y definir proveedor remoto (ej. GitHub) antes del Módulo 0. |
| `AUD-02` | Diseño / Modelo de datos | `RationalFunction` en `modelo-de-datos-y-contratos-internos.md` no representa $K$ simbólico en el denominador de $P(s)$ (necesario para `CT-01` y `CT-10`). | Alta | Agregar tipo `ParametricRationalFunction` antes de `APROBADO: diseño`. |
| `AUD-03` | Diseño / Contratos | Faltan las interfaces de `steps` (`RF-03`), `algebra-bloques` (`RF-06`–`RF-08`), `diseño inverso` (`RF-24`), `estrategias-control` (`RF-26`–`RF-27`) y operaciones cruzadas de Routh (`RF-13`). | Media | Completar contratos en `docs/diseno/modelo-de-datos-y-contratos-internos.md` durante el cierre de Etapa 2. |
| `AUD-04` | Diseño / Persistencia | El esquema `.ctrlproj` de ejemplo no incluye `mode`, `blockDiagram` ni estado de simulación, aunque `CU-02` exige restaurar "planta, parámetros y modo". | Media | Ampliar esquema JSON `schemaVersion: "1.0.0"` antes de `APROBADO: diseño`. |
| `AUD-05` | Seguridad (`SEC-01`) | La whitelist de caracteres del parser en `seguridad-y-amenazas.md` omite espacios, `=` (requerido por EDO en `RF-08`) y parámetros simbólicos `a`, `K1`, `K2` (`RF-06`, `RF-24`). | Media | Precisar gramática léxica de `SEC-01` antes de implementar `src/core/math/parser/`. |
| `AUD-06` | Requisitos | `RF-01`..`RF-31` y `RNF-01`..`RNF-06` no tenían prioridad declarada (se propusieron prioridades tentativas `Inferido` en `docs/SRS.md` Sección 8). | Baja | Revisar y confirmar prioridades al aprobar el SRS. |
| `AUD-07` | Requisitos (`VACÍO-04`) | Falta la tabla completa de Laplace (entradas 12 y 13 citadas por TP4) para el formulario de `RF-05`. | Baja | Conseguir tabla completa antes de implementar `RF-05` (no bloquea el motor matemático). |
| `AUD-08` | Higiene de repositorio | Los 7 archivos originales siguen duplicados en la raíz para no borrar sin autorización. | Baja | Tras revisar `docs/`, autorizar su retiro o archivo para evitar fuentes duplicadas contradictorias. |
| `AUD-09` | Entorno local | `npm.ps1` está bloqueado por `ExecutionPolicy` en PowerShell Windows. | Baja | Usar `npm.cmd` en comandos locales o habilitar política `RemoteSigned` para usuario actual. |

**Revisión de secretos:** No se detectaron claves, contraseñas, tokens ni archivos `.env` en el workspace. Se creó `.gitignore` excluyendo `.env*` (salvo `.env.example`) y certificados/llaves locales (`Reglas Globales` Sección 11).

---

## 5. Ítems `Inferido` y Decisiones Abiertas a Confirmar por el Usuario

Antes de pasar a planificación (`/planificar-feature`) o escribir código, el usuario debe revisar y decidir sobre:

1. **Supuestos del SRS (`docs/SRS.md` Sección 6.2):** `SUP-01` a `SUP-07` (`Inferido`).
2. **Encabezados restaurados (`Inferido`):**
   - En `docs/SRS.md`: `RF-11`, `RF-13`, `RF-18`, `RF-20`, `RF-27`.
   - En `docs/casos-de-uso/casos-de-uso-v1.md`: `CU-07`, `CU-09`, `CU-13` y Sección 5.
3. **Prioridades tentativas (`Inferido`):** Clasificación `Alta (P0)` / `Media (P1)` en `docs/SRS.md` Sección 8.
4. **Convenciones del proyecto en `.agents/rules/proyecto.md` (`Inferido`):**
   - Idioma de identificadores de código (inglés técnico en código + español en UI, documentación y slugs de features/módulos).
   - Proveedor remoto de Git / CI (ej. GitHub + GitHub Actions).
5. **Inicialización de Git y limpieza de raíz:**
   - Autorizar `git init` en el directorio raíz (`/iniciar-proyecto` paso 2).
   - Indicar si se archivan/eliminan los 7 `.md` duplicados de la raíz una vez validada la carpeta `docs/` (conservando la Visión en `docs/referencia/` si se desea).
6. **Puertas de aprobación pendientes:**
   - Etapa 1: `APROBADO: SRS vigente` (o `APROBADO: requisitos` cubriendo `docs/SRS.md` + `docs/casos-de-uso/casos-de-uso-v1.md`).
   - Etapa 2: Resolver `AUD-02`..`AUD-05` en diseño y emitir `APROBADO: diseño` (incluyendo `ADR-001` que resuelve `PEND-01` y `ADR-002`).
