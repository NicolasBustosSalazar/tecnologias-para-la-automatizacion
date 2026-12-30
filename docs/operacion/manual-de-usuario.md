# Manual de Usuario — Tecnologías para la Automatización (ex Teoría de Control)

- **Versión cubierta:** `v0.2.0` (Features `nucleo-ui-navegacion` + `modo-academico`: `RF-01`..`RF-25`, `RF-31`)
- **Última actualización:** 2026-12-30
- **URL pública:** `https://nicolasbustossalazar.github.io/tecnologias-para-la-automatizacion/`

---

## 1. Alcance Actual de la Plataforma

Esta versión integra el núcleo interactivo (`nucleo-ui-navegacion`, `v0.1.0`) y los **6 módulos completos del Modo Académico** (`modo-academico`, `RF-06`..`RF-25`):

- **Disponible actualmente (`RF-01`..`RF-25`, `RF-31`):**
  - Pantalla de inicio institucional y conmutación entre **Modo Académico** y **Modo Simulación** sin recargar la página ni perder el sistema cargado (`RF-01`).
  - Catálogo precargado de los **12 ejercicios oficiales de cátedra** (`TP3-Ej5` a `TP8-Ej2`), edición del nombre de proyecto, guardado automático en navegador (`localStorage`), exportación/importación `.ctrlproj` y utilidades de exportación SVG/PNG multi-gráfico e impresión PDF (`RF-02`).
  - Control de vista **Paso a paso** vs. **Ver todo desarrollado** (`RF-03`).
  - **Ingreso directo** de expresiones algebraicas en 4 modos (`G(s)` y `H(s)`, `G(s)H(s)`, `P(s)` y `q(s) = 0`) con señal de entrada seleccionable (`1(t)` o `δ(t)`) y bloqueo informativo de módulos no aplicables (`RF-31`, `SUP-03`).
  - Panel transversal **Radiografía del Sistema** con ganancia `K` reactiva, código de colores semántico oficial y tooltips técnicos (`RF-04`).
  - **Ayuda contextual** (`HelpDrawer` con guía del módulo, formulario oficial de cátedra, mapa conceptual y alertas obligatorias), disparadores `?` y **Leyenda de símbolos** (`ChartLegendBar`) (`RF-05`).
  - **01 Álgebra de Bloques y EDO (`RF-06`..`RF-08`):** Editor visual nodal (`@xyflow/react`), perturbación `N(s)` con superposición, reducción canónica paso a paso y entrada por EDO lineal (prima y Leibniz) con Transformada de Laplace paso a paso.
  - **02 Residuos y TIL (`RF-09`..`RF-11`):** Factorización con completado de cuadrados, residuos por método gráfico y analítico `A_ir` para polos múltiples, expresión `y(t)`, verificación del Teorema del Valor Final y curva animada.
  - **03 Estabilidad Routh-Hurwitz (`RF-12`..`RF-15`):** Checklist de 3 condiciones necesarias, tabla numérica y paramétrica interactiva, Casos Especiales 1 (`ε → 0⁺`) y 2 (carteles permanentes de fila nula y `dA(s)/ds`), semirrectas de `K` analítico vs. físico (`K > 0`) y desplazamiento de eje `s = r - σ`.
  - **04 Lugar de las Raíces (`RF-16`..`RF-20`):** Las 7 Reglas en layout de 2 columnas con capas reversibles, prueba libre o sugerida de `s₁` con bloqueo de `K` fuera del LGR, verificación geométrica por distancias y deslizador `K` sincronizado con `y(t)`.
  - **05 Respuesta Transitoria y Diseño Inverso (`RF-21`..`RF-24`):** Doble método paralelo (gráfico y forma estándar), alerta de polos desplazados, tabla de 5 regímenes de `ζ`, métricas referidas a `y(∞)` con banda configurable `t_sx%` y alertas de inviabilidad, política de orden superior (`SUP-01`/`SUP-02`) y 4 modalidades de Diseño Inverso con aplicación al sistema activo.
  - **06 Modo Integrador TP8 (`RF-25`):** Flujo continuo de 6 etapas (Bloques, Radiografía, Routh + desplazamiento, LGR, Parámetros/Diseño Inverso y Respuesta temporal + TIL) con cabecera ejecutiva imprimible PDF y exportación `.ctrlproj`.
- **Previsto en próximas versiones (placeholder informativo):**
  - Simuladores dinámicos del **Modo Simulación** (`estrategias-control` y `escenarios-fisicos`, `RF-26`..`RF-30`).

---

## 2. Requisitos del Navegador

- Navegador moderno actualizado (Chrome, Edge, Firefox o Safari).
- Resolución recomendada: escritorio (`>= 1024 px`) o tablet (`>= 768 px`, `RNF-04`).
- Funciona completamente en el cliente sin cuentas, inicio de sesión ni envío de datos a servidores externos (`docs/SRS.md` Sección 1.4).

---

## 3. Navegación Principal

1. **Pantalla de Inicio (Landing):**
   - Presenta la identidad de la cátedra, la ecuación general de lazo cerrado $P(s) = \frac{G(s)}{1 + G(s)H(s)}$ y dos tarjetas principales: **Modo Académico / Aprendizaje** y **Modo Aplicación / Simulación**.
2. **Encabezado Persistente (Header):**
   - **Botón lateral izquierdo:** Colapsa o despliega la barra de módulos (en pantallas `< 1024 px` la barra inicia colapsada como panel superpuesto para priorizar el área de trabajo; se cierra con `Escape` o al seleccionar un módulo).
   - **Identidad de la asignatura:** Regresa a la pantalla de inicio conservando el estado.
   - **Selector de modo:** Permite alternar entre **Modo Académico** y **Modo Simulación** conservando el sistema activo.
   - **Barra secundaria:**
     - **Nombre del proyecto:** Editable en línea (si queda vacío se restablece a `Proyecto sin título`).
     - **Proyecto:** Menú para exportar/importar `.ctrlproj`, descargar gráficos SVG/PNG e imprimir un resumen en PDF.
     - **Decimales UI (`2` / `3`):** Ajusta únicamente la cantidad de decimales mostrados en pantalla; los cálculos internos siempre operan en precisión completa `IEEE-754` (`float64`, `RNF-02`).
     - **Ejemplos de cátedra:** Despliega los 12 ejercicios precargados organizados por TP.

---

## 4. Carga e Ingreso del Sistema (`RF-02`, `RF-31`)

### 4.1 Desde el catálogo oficial
Abra **Ejemplos de cátedra** en la barra superior y seleccione cualquiera de los 12 ejercicios (`TP3-Ej5`, `TP3-Ej8`, `TP3-Ej9`, `TP4-Ej5`, `TP5-Ej7`, `TP6-Ej2a`, `TP6-Ej4`, `TP6-Ej6`, `TP6-Ej8a`, `TP6-Ej8c`, `TP7-Ej1b`, `TP8-Ej2`). El sistema, el diagrama inicial cuando corresponde (`TP3-Ej8`) y la Radiografía se actualizan de inmediato.

### 4.2 Por ingreso directo de expresiones algebraicas
En **Ingreso directo**, elija el modo según los datos de partida (`RF-31`, `SUP-03`):
- **Modo a — `G(s)` y `H(s)`:** Habilita los 6 módulos del flujo académico, incluido **Modo Integrador (TP8)**.
- **Modo b — Lazo abierto `G(s)H(s)`:** Habilita **Estabilidad (Routh-Hurwitz)** y **Lugar de las Raíces**; bloquea con explicación los módulos que requieren `G(s)` y `H(s)` por separado o `P(s)` (`Álgebra de Bloques`, `Residuos y TIL`, `Respuesta Transitoria` y `Modo Integrador`).
- **Modo c — Lazo cerrado `P(s)`:** Habilita **Residuos y TIL**, **Estabilidad (Routh-Hurwitz)** y **Respuesta Transitoria**; bloquea con explicación los módulos que requieren bloques `G(s)`/`H(s)` o `G(s)H(s)` (`Álgebra de Bloques`, `Lugar de las Raíces` y `Modo Integrador`).
- **Modo d — Ecuación característica `q(s) = 0`:** Habilita exclusivamente **Estabilidad (Routh-Hurwitz)** (admite el signo `=`, ej. `s^3 + 6s^2 + 11s + 6 + K = 0`); bloquea con explicación el resto de los módulos, incluido `Modo Integrador`.

**Sintaxis y límites de seguridad (`SEC-01`, `SEC-04`):**
- Admite coma `,` o punto `.` decimal, multiplicación implícita (`2s`, `K(s+1)`), potencias (`s^2`, `(s+1)^2`) y constantes (`H = 1`, `H = 1/3`, `0,1`).
- Longitud máxima de expresión: `256` caracteres; profundidad máxima de paréntesis: `16`; grado polinómico máximo: `8`.
- Ante una expresión inválida se muestra un mensaje explicativo y se conserva intacto el último sistema válido.

---

## 5. Radiografía del Sistema y Vista Paso a Paso (`RF-03`, `RF-04`)

- **Radiografía del Sistema:** Muestra las funciones simbólicas y evaluadas en el valor actual de `K` (`G(s)`, `H(s)`, `G(s)H(s)`, `q(s)`, `P(s)` según disponibilidad). Puede mover el control deslizante o ingresar un número finito para `K`.
- **Tooltips semánticos:** Al pasar el puntero sobre términos coloreados de una ecuación (o mediante los botones accesibles de glosario debajo de cada fórmula) se muestra el rol físico-matemático del término respetando el código de colores oficial de cátedra (`SRS Sec. 2.2`).
- **Paso a paso vs. Ver todo desarrollado:** Use **Paso anterior**, **Paso siguiente**, el selector directo de pasos o el conmutador **Ver todo desarrollado** sin perder el paso activo.

---

## 6. Ayuda Contextual y Leyenda Oficial (`RF-05`)

- **Botón flotante `Ayuda`** (esquina inferior derecha): Abre el panel lateral con 4 pestañas navegables por clic o teclado (`ArrowLeft` / `ArrowRight`, `Escape` para cerrar):
  1. **Guía del módulo:** Propósito, entradas, salidas y criterios de la pantalla actual.
  2. **Formulario oficial:** Definiciones, tabla de Transformadas de Laplace (entradas 1 a 11; entradas 12 y 13 marcadas como `VACÍO-04` pendientes de anexo), Routh-Hurwitz, 7 Reglas del LGR, Respuesta Transitoria y Estrategias de Control.
  3. **Mapa conceptual:** Relación entre los módulos de la asignatura.
  4. **Alertas de cátedra:** Las 4 alertas pedagógicas obligatorias y correcciones documentadas al material de clase (`SRS Sec. 2.3 y 7`).
- **Disparadores `?`:** Muestran una definición puntual en popover con enlace directo a la sección correspondiente del panel de ayuda.
- **Leyenda oficial:** Presenta la correspondencia fija entre símbolos/colores de ecuaciones y gráficos.

---

## 7. Respaldo, Exportación, Impresión y Recuperación (`RF-02`, `SEC-03`)

- **Guardado automático:** Cada cambio se guarda en `localStorage` del navegador actual.
- **Exportar proyecto (`.ctrlproj`):** Descarga un archivo JSON portable (`schemaVersion: "1.0.0"`) con el estado completo del sistema y la simulación. Úselo como respaldo manual antes de cambiar de equipo o borrar datos del navegador.
- **Importar proyecto (`.ctrlproj`):** Valida tamaño máximo (`256 KB`), estructura estricta y seguridad de expresiones antes de cargar. Si el archivo es inválido, se rechaza sin alterar el trabajo actual.
- **Descargar SVG / PNG:** Exporta el gráfico activo (cuando el módulo visible contiene un gráfico SVG interactivo) preservando los colores semánticos.
- **Imprimir resumen (PDF):** Abre el diálogo de impresión del navegador ocultando automáticamente menús, barra lateral, controles de edición y botón flotante de ayuda (`@media print`).
- **Recuperación ante fallos inesperados:** Si ocurre un error de renderizado o se detecta un estado corrupto en `localStorage`, la interfaz ofrece un botón de restablecimiento seguro al ejercicio por defecto sin requerir recarga manual compleja.
