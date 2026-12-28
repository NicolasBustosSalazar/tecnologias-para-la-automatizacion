# Seguridad, Validación y Modelo de Amenazas

**Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)\
**Versión:** 1.0.0\
**Fecha:** 2026-12-27\
**Estado:** Aprobado (`APROBADO: diseño` — Etapa 2 cerrada)\
**Referencias:** Reglas Globales (Sección 11), `.agents/rules/proyecto.md`, `docs/SRS.md` (`v1.0.0`), `RNF-05`, `RF-02`, `RF-06`, `RF-08`, `RF-24`, `RF-31`, `ADR-001` (`Aceptado`), `ADR-002` (`Aceptado`), `docs/diseno/modelo-de-datos-y-contratos-internos.md` (`v1.0.0`)

## Historial de revisiones

| Versión | Fecha | Descripción del cambio |
| :--- | :--- | :--- |
| 0.1.0-draft | 2026-12-27 | Matriz inicial OWASP frontend (`SEC-01`..`SEC-05`). |
| 0.1.1-draft | 2026-12-27 | Migración a `docs/diseno/seguridad-y-amenazas.md` y registro de observación `AUD-05`. |
| 0.2.0-draft | 2026-12-27 | Cierre de `AUD-05` (gramática léxica explícita por contexto en `SEC-01`) y alineación de `SEC-03`/`SEC-04` con el esquema completo `CtrlProjFileV1` (límites de nodos/aristas en `blockDiagram`). |
| 1.0.0 | 2026-12-27 | Aprobación formal de Etapa 2 (`APROBADO: diseño`). |

---

## 1. Superficie de Ataque y Alcance

Dado que la aplicación es 100% frontend sin autenticación, sin base de datos remota y sin backend (`ADR-001`, Sección 1.4 de `docs/SRS.md`), la superficie de ataque se concentra en:

1. **Entradas de texto matemático del usuario** (`RF-06`, `RF-08`, `RF-24`, `RF-31`).
2. **Importación de archivos locales `.ctrlproj` (JSON)** y datos leídos desde `localStorage` (`RF-02`, `CtrlProjFileV1`).
3. **Renderizado de fórmulas en LaTeX (`KaTeX`) y exportación de gráficos SVG** (`ADR-002`).
4. **Cadena de suministro de dependencias npm** (Reglas Globales Sección 11).

---

## 2. Gramática Léxica Permitida del Parser Seguro (`SEC-01`, `AUD-05`)

El analizador léxico en `src/core/math/parser/` rechaza cualquier carácter o token fuera de la lista blanca cerrada antes de construir el AST (`RNF-05`), diferenciando dos contextos explícitos:

1. **Contexto algebraico (`RF-06`, `RF-31`, `RF-24`):**
   - **Dígitos y decimales:** `0`–`9`, `.`, `,` (normalizado a `.`).
   - **Separadores:** espacios en blanco (` `, `\t`).
   - **Operadores y agrupación:** `+`, `-`, `*`, `/`, `^`, `(`, `)`, y `=` (permitido únicamente en el modo de ecuación característica `q(s) = 0`).
   - **Identificadores permitidos:** variable compleja `s` (normalizando `S` a `s`), ganancia `K` (normalizando `k` a `K`), y únicamente cuando el modo de bloque o diseño inverso los habilita explícitamente: `K1`, `K2`, `a`.
2. **Contexto de ecuación diferencial (`RF-08`):**
   - **Dígitos, decimales, separadores y operadores:** `0`–`9`, `.`, `,`, espacios en blanco, `+`, `-`, `*`, `(`, `)`, `=`.
   - **Señales y derivadas:** `y`, `r`, comilla simple `'` para derivadas (`y'`, `y''`, ..., hasta orden 8) y notación explícita `d/dt`, `d^n/dt^n` con `1 <= n <= 8` reconocida como token léxico reservado (sin ejecutar expresiones arbitrarias).
3. **Rechazo estricto:** Cualquier otro identificador, palabra reservada o símbolo (`eval`, `Function`, `window`, `globalThis`, `process`, `__proto__`, `constructor`, `prototype`, `;`, `{`, `}`, `[`, `]`, `"`, `` ` ``, `$`, `<`, `>`, `\`) produce un error estructurado de tokenización antes del parsing sintáctico.

---

## 3. Matriz de Amenazas y Mitigaciones (OWASP Frontend)

| ID | Amenaza | Vector de entrada | Mitigación obligatoria | Verificación |
| :--- | :--- | :--- | :--- | :--- |
| `SEC-01` | **Inyección de código (XSS / RCE en navegador)** | Expresiones matemáticas en `RF-06`, `RF-08`, `RF-24`, `RF-31`. | Prohibición absoluta de `eval`, `new Function` o `setTimeout(string)`. Tokenizador con lista blanca cerrada de la Sección 2 (`RNF-05`). | Tests unitarios negativos con payloads (`alert(1)`, `process`, `window`, `__proto__`, `;`, `<script>`) + reglas ESLint `no-eval` y `no-implied-eval`. |
| `SEC-02` | **XSS vía renderizado LaTeX (`KaTeX`)** | Nombres de proyecto o fórmulas generadas dinámicamente. | Configurar `KaTeX` con `trust: false` y `strict: "warn"` (bloquea `\url`, `\href`, `\htmlClass`, `\htmlData`). Ningún texto libre del usuario (ej. `projectName`) se interpola en cadenas LaTeX sin escape previo. | Test unitario de renderizado verificando rechazo/escape de comandos HTML/URL en KaTeX. |
| `SEC-03` | **Prototype Pollution / JSON malicioso** | Importación de `.ctrlproj` (`RF-02`, `CtrlProjFileV1`) o manipulación de `localStorage`. | Validar todo JSON importado con esquema estricto de lista blanca (`schemaVersion === "1.0.0"`, `ui`, `project`, `simulation`), números finitos (`Number.isFinite`), grado $n \le 8$, tamaño máximo $\le 256\text{ KB}$, y rechazo explícito de claves `__proto__`, `constructor`, `prototype` en cualquier nivel del árbol JSON. | Tests unitarios negativos con JSON corrupto, `schemaVersion` desconocida, grado $> 8$, `NaN`/`Infinity` y claves prohibidas (`CU-02` FE-01). |
| `SEC-04` | **Denegación de servicio en cliente (DoS / congelamiento de pestaña)** | Polinomios de grado extremo, expresiones anidadas profundas, diagramas masivos o bucles en simulación. | Límites duros: longitud máxima de expresión $256$ caracteres, profundidad máxima de paréntesis $16$, grado polinómico máximo $n = 8$ (SRS Sección 1.4), `blockDiagram.nodes <= 50` y `blockDiagram.edges <= 100`, integrador RK4 con máximo $50\,000$ pasos por ejecución. | Tests unitarios de límites en parser, importador `.ctrlproj` y simulador verificando rechazo inmediato sin bloqueo. |
| `SEC-05` | **Exposición de secretos y dependencias vulnerables** | Repositorio Git y `package.json`. | `.gitignore` excluye `.env*` (salvo `.env.example`) y llaves locales; sin secretos en el código. Versiones fijadas en `package.json`; CI en GitHub Actions ejecuta `npm audit` y escaneo de secretos en cada push y PR (Reglas Globales Secciones 9 y 11). | Pipeline de CI en GitHub Actions en verde en cada push y PR. |

---

## 4. Permisos y Privacidad

* **Permisos:** No existen roles ni control de acceso en la versión `v1.0.0` (`docs/SRS.md` Sección 1.4). Todos los datos viven localmente en el navegador del usuario.
* **Privacidad:** La aplicación no recolecta datos personales, no envía telemetría ni realiza llamadas a servidores externos en tiempo de ejecución. Si una fase futura incorporara datos personales, aplicará la Ley 25.326.
