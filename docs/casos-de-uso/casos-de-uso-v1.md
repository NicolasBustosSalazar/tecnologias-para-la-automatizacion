# Especificación de Casos de Uso

**Proyecto:** Plataforma Web Interactiva — Tecnologías para la Automatización (ex Teoría de Control)\
**Versión:** 1.0.0\
**Fecha:** 2026-12-27\
**Estado:** Aprobado (`APROBADO: requisitos` — Etapa 1 cerrada)\
**Referencia normativa:** `docs/SRS.md` (`v1.0.0`) y `.agents/rules/proyecto.md`

> Nota de aprobación (`2026-12-27`): Consolidado desde el borrador inicial y promovido a `v1.0.0` con confirmación explícita de los encabezados restaurados (`CU-07`, `CU-09`, `CU-13` y Sección 5).

---

## 1. Actores del Sistema

* **Estudiante (Actor Principal):** Utiliza el Modo Académico para resolver y verificar ejercicios paso a paso y el Modo Simulación para observar el comportamiento físico de plantas reales.
* **Docente (Actor Secundario):** Utiliza el catálogo precargado, el Modo Integrador y la vista "Ver todo desarrollado" para exponer ejemplos en clase y contrastar resultados.

*(En el MVP no existen cuentas ni roles diferenciados; ambos actores operan sobre la misma interfaz local).*

---

## 2. Casos de Uso — Feature `nucleo-ui-navegacion`

### `CU-01` Seleccionar Modo desde Landing Page y Conmutar desde Header

* **Requisitos cubiertos:** `RF-01`, `RNF-03`, `RNF-04`
* **Actor:** Estudiante / Docente
* **Precondiciones:** La aplicación está cargada en un navegador moderno ($\ge 768\text{ px}$).
* **Flujo principal:**
  1. El usuario accede a la Landing Page con el título **Tecnologías para la Automatización (ex Teoría de Control)** y visualiza dos tarjetas: "Modo Académico / Aprendizaje" y "Modo Aplicación / Simulación".
  2. El usuario selecciona una de las tarjetas.
  3. El sistema navega al modo elegido sin recargar la página y muestra el Header persistente con el selector segmentado de modo.
  4. El usuario hace clic en el otro modo desde el selector del Header.
  5. El sistema cambia de entorno preservando el estado matemático activo (`RF-02`).
* **Postcondiciones:** El usuario opera en el modo seleccionado con el sistema activo intacto.

---

### `CU-02` Cargar Ejemplo del Catálogo, Exportar/Importar Proyecto y Descargar Gráficos

* **Requisitos cubiertos:** `RF-02`, `RF-04`
* **Actor:** Estudiante / Docente
* **Precondiciones:** El usuario se encuentra en cualquier vista con Header persistente.
* **Flujo principal:**
  1. El usuario abre el menú de ejemplos precargados en el Header y selecciona un ejercicio (ej. `TP8-Ej2`).
  2. El sistema carga $G(s)$, $H(s)$, $K$ y la entrada asociada en el estado global, persiste en `localStorage` y actualiza la Radiografía del Sistema (`RF-04`).
  3. El usuario selecciona "Exportar proyecto" y descarga el archivo `.ctrlproj` (JSON).
  4. El usuario selecciona "Descargar gráfico" (SVG/PNG) o "Imprimir resumen" (PDF vía navegador).
* **Flujos alternativos / de error:**
  * **FA-01 (Importar `.ctrlproj`):** El usuario carga un archivo `.ctrlproj` válido; el sistema restaura exactamente la planta, parámetros y modo.
  * **FE-01 (Archivo corrupto o esquema inválido):** El sistema rechaza la importación, muestra un mensaje de error descriptivo y mantiene sin cambios el estado actual.
* **Postcondiciones:** El estado global refleja el ejercicio cargado o importado.

---

### `CU-03` Ingresar Sistema Directamente por Expresión Algebraica

* **Requisitos cubiertos:** `RF-31`, `RF-04`, `RF-02`, `RNF-05`
* **Actor:** Estudiante / Docente
* **Precondiciones:** El usuario accede al panel de ingreso directo.
* **Flujo principal:**
  1. El usuario elige uno de los cuatro modos de entrada: (a) par $G(s)$ y $H(s)$, (b) lazo abierto $G(s)H(s)$, (c) lazo cerrado $P(s)$, o (d) polinomio característico $q(s)$.
  2. El usuario escribe las expresiones algebraicas por teclado.
  3. El sistema valida la sintaxis con el parser seguro (`RNF-05`, sin `eval`/`Function`) y verifica grado $1 \le n \le 8$ y coeficientes reales.
  4. El sistema actualiza el estado global y renderiza en la Radiografía (`RF-04`) las expresiones disponibles.
* **Flujos alternativos / de error:**
  * **FA-01 (Modo `c` — solo $P(s)$):** El sistema deshabilita el módulo `lugar-raices` mostrando un aviso de que se requiere $G(s)H(s)$.
  * **FA-02 (Modo `d` — solo $q(s)$):** El sistema habilita únicamente `estabilidad-routh` y muestra solo $q(s)$ en la Radiografía (`SUP-03`).
  * **FE-01 (Sintaxis inválida o grado $n > 8$):** El sistema bloquea la carga y muestra el motivo específico del error.
* **Postcondiciones:** El sistema queda disponible en los módulos compatibles.

---

### `CU-04` Controlar Visualización Paso a Paso y Consultar Ayuda Contextual

* **Requisitos cubiertos:** `RF-03`, `RF-05`, `RNF-03`
* **Actor:** Estudiante / Docente
* **Precondiciones:** Existe un ejercicio activo en el Modo Académico.
* **Flujo principal:**
  1. El módulo muestra expandido únicamente el paso actual; el usuario avanza, retrocede o salta a un paso anterior.
  2. El usuario presiona "Ver todo desarrollado" y visualiza todas las tarjetas en orden continuo; luego vuelve al modo paso a paso sin perder datos.
  3. El usuario hace clic en el botón flotante de ayuda (esquina inferior derecha) para consultar las 4 pestañas (*Guía de pantalla actual*, *Formulario oficial*, *Mapa de conexiones* y *Errores frecuentes*) o presiona un ícono `?` junto a una regla.
* **Postcondiciones:** La navegación y consulta de ayuda no alteran los parámetros ni resultados del cálculo en curso.

---

## 3. Casos de Uso — Feature `modo-academico`

### `CU-05` Construir Diagrama de Bloques con Perturbaciones y Reducir en Forma Canónica

* **Requisitos cubiertos:** `RF-06`, `RF-07`, `RF-04`, `CT-01`
* **Actor:** Estudiante / Docente
* **Precondiciones:** El usuario está en el módulo `algebra-bloques`.
* **Flujo principal:**
  1. El usuario arrastra y conecta bloques $G_i(s)$, $H_i(s)$, ganancia $K$ (o $2K, 3K, aK$), puntos de suma ($+/-$) y opcionalmente una perturbación $N(s)$.
  2. El usuario edita la expresión racional de cada bloque verificando la vista previa en LaTeX.
  3. El usuario presiona "Reducir diagrama".
  4. El sistema valida la topología del grafo y ejecuta la reducción paso a paso (serie, paralelo y forma canónica $G/(1+GH)$), mostrando cada diagrama intermedio hasta obtener $P_R(s) = Y(s)/R(s)$.
  5. Si existe $N(s)$, el sistema calcula también $P_N(s) = Y(s)/N(s)$ por superposición y muestra $Y(s) = P_R(s)R(s) + P_N(s)N(s)$.
  6. El sistema actualiza la Radiografía del Sistema (`RF-04`).
* **Flujos alternativos / de error:**
  * **FE-01 (Error topológico):** Bloques desconectados, lazos sin cierre o denominador nulo. El sistema resalta los nodos conflictivos e impide la reducción.
* **Postcondiciones:** $P(s)$, $G(s)H(s)$ y la ecuación característica quedan disponibles para los módulos siguientes.

---

### `CU-06` Obtener Función de Transferencia desde una Ecuación Diferencial (EDO)

* **Requisitos cubiertos:** `RF-08`, `RF-04`, `RNF-05`
* **Actor:** Estudiante
* **Precondiciones:** El usuario selecciona la pestaña de entrada por EDO en `algebra-bloques`.
* **Flujo principal:**
  1. El usuario ingresa una EDO lineal con coeficientes constantes (ej. $\ddot{y} + 2\dot{y} + 5y = 5r$).
  2. El sistema aplica la Transformada de Laplace con condiciones iniciales nulas ($d^n/dt^n \to s^n$), agrupa factores comunes de $Y(s)$ y $R(s)$ y despeja $P(s) = Y(s)/R(s)$.
  3. El sistema actualiza el estado global y la Radiografía (`RF-04`).
* **Flujos alternativos / de error:**
  * **FE-01 (EDO no lineal o grado $> 8$):** El sistema rechaza la expresión y explica la restricción.
* **Postcondiciones:** $P(s)$ queda cargada para análisis en `residuos-til`, `estabilidad-routh` o `respuesta-transitoria`.

---

### `CU-07` Calcular Residuos, Transformada Inversa de Laplace (TIL) y Respuesta Temporal $y(t)$

* **Requisitos cubiertos:** `RF-09`, `RF-10`, `RF-11`, `CT-02`, `CT-03`, `CT-11`, `RNF-02`
* **Actor:** Estudiante / Docente
* **Precondiciones:** Existe una función $P(s)$ válida en el estado global.
* **Flujo principal:**
  1. El usuario selecciona la entrada ($1/s$ escalón por defecto, o $1$ impulso) en `residuos-til`.
  2. El sistema forma $Y(s) = P(s)R(s)$, factoriza el denominador y completa cuadrados para polos complejos ($[(s+\sigma)^2 + \omega^2]$).
  3. El sistema dibuja el diagrama de polos y ceros con símbolos de la Sección 2.2 ($\triangle$ rojo, $\circ$ naranja, $\times$ negro) y vectores celestes punteados.
  4. El sistema calcula los residuos según el tipo de polo:
     * Polos reales simples: método gráfico de distancias con signo $(-1)^r$.
     * Polos complejos conjugados: $R_{PC}$ (factor $2$, incluyendo distancia $2\omega_d$ al conjugado) y fase $\varphi = \sum\varphi_z - \sum_{k \neq 1,2}\varphi_{p_k}$ excluyendo $s_1$ y $s_2$.
     * Polos reales múltiples: método analítico $A_{ir}$ (TP4 Ej. 5).
     * Igual grado numerador/denominador: incluye término constante $b$.
  5. El sistema aplica la tabla TIL para construir $y(t)$, evalúa el Teorema del Valor Final y anima el trazado de $y(t)$ junto a $r(t)$ y $y(\infty)$ con controles reproducir/pausar.
* **Flujos alternativos / de error:**
  * **FA-01 (Teorema del Valor Final no aplicable):** Si hay polos en el semiplano derecho o sobre el eje imaginario (distintos del $1/s$ del escalón), el sistema emite alerta explícita y no informa un $y(\infty)$ finito.
* **Postcondiciones:** El usuario obtiene la expresión analítica de $y(t)$ y su gráfica animada verificada.

---

### `CU-08` Analizar Estabilidad con Criterio de Routh-Hurwitz y Desplazamiento de Eje

* **Requisitos cubiertos:** `RF-12`, `RF-13`, `RF-14`, `RF-15`, `CT-04`, `CT-05`, `CT-06`, `CT-07`
* **Actor:** Estudiante / Docente
* **Precondiciones:** Existe un polinomio característico $q(s)$ (numérico o con parámetro $K$) en el estado global.
* **Flujo principal:**
  1. El sistema verifica las 3 condiciones necesarias de $q(s)$ (reales, mismo signo, completo) y clasifica el estado preliminar.
  2. El sistema construye paso a paso la tabla de Routh ($s^n \dots s^0$) mostrando las operaciones cruzadas y cuenta los cambios de signo en la primera columna.
  3. Si $q(s)$ contiene $K$, el sistema despeja el intervalo de estabilidad, la ganancia crítica $K_{\text{crit}}$ y, si corresponde, el rango de mínima inestabilidad con gráfico de semirrectas, diferenciando rango analítico vs. físico ($K > 0$).
  4. Opcionalmente, el usuario ingresa un desplazamiento de eje $-\sigma$ (ej. $-1$); el sistema sustituye $s = r - \sigma$, expande en $r$, arma la tabla de Routh en $r$, anima el eje desplazado en el plano $s$ e informa la cantidad de polos en $(-\sigma, 0)$ y $(-\infty, -\sigma)$.
* **Flujos alternativos / de error:**
  * **FA-01 (Caso Especial 1 — cero en primera columna):** El sistema sustituye por $\varepsilon > 0$ y evalúa los signos en $\varepsilon \to 0^+$.
  * **FA-02 (Caso Especial 2 — fila completa de ceros):** El sistema muestra el **cartel obligatorio "Caso especial: fila completa de ceros"** (con potencia de $s$, $A(s)$, $dA(s)/ds$, raíces de $A(s)$ con su multiplicidad y conclusión de estabilidad), continúa la tabla y reporta marginalmente estable (raíces simples en $j\omega$) o **inestable** (raíces repetidas en $j\omega$, como en `CT-07` 8c).
* **Postcondiciones:** Se determina la estabilidad absoluta, rangos de $K$ y estabilidad relativa del sistema.

---

### `CU-09` Trazar el Lugar Geométrico de las Raíces (7 Reglas de Cátedra) y Variar $K$

* **Requisitos cubiertos:** `RF-16`, `RF-17`, `RF-18`, `RF-19`, `RF-20`, `CT-08`, `RNF-01`
* **Actor:** Estudiante / Docente
* **Precondiciones:** Existe una función de lazo abierto $G(s)H(s)$ en el estado global.
* **Flujo principal:**
  1. En vista de dos columnas (desarrollo a la izquierda, plano $s$ animado a la derecha), el usuario recorre secuencialmente las Reglas 1 a 4: polos/ceros y ramas, puntos de prueba en eje real, asíntotas y centroide $\sigma_a$ en coordenadas reales, y punto de ruptura ($dK/ds = 0$, validando $K > 0$).
  2. En la Regla 5, si el orden es $n \ge 3$, el sistema calcula cruces con $j\omega$ y $K_{\text{crit}}$ vía Routh y $s = j\omega$; en 2.º orden sin cruce, informa que no corresponde.
  3. En la Regla 6, el usuario ingresa/clica un punto de prueba $s_1$ o presiona "Sugerir punto válido sobre el L.R."; el sistema valida la condición de ángulo y calcula $K$ por condición de módulo.
  4. En la Regla 7, el sistema traza los vectores de distancia en celeste y corrobora $K = \prod d_{\text{polos}} / \prod d_{\text{ceros}}$.
  5. El sistema muestra la tabla por tramos de $K$ (incluyendo nota teórica para $K=0$) y habilita el deslizador de $K$ sincronizado con los polos en el plano $s$ y la curva temporal $y(t)$ ($< 150\text{ ms}$).
* **Flujos alternativos / de error:**
  * **FA-01 (Navegación reversible):** El usuario retrocede (ej. de Regla 6 a Regla 4); el gráfico remueve limpiamente las capas posteriores.
  * **FE-01 (Punto $s_1$ fuera del L.R. en prueba libre):** El sistema muestra la suma angular $\neq \pm 180^\circ(2k+1)$, indica que el punto no pertenece al L.R. y bloquea el cálculo de $K$.
* **Postcondiciones:** El usuario dispone del LGR completo y un punto de operación $K$ listo para análisis transitorio.

---

### `CU-10` Analizar Parámetros del Sistema, Respuesta Transitoria y Orden Mayor que 2

* **Requisitos cubiertos:** `RF-21`, `RF-22`, `RF-23`, `CT-09`, `CT-10`, `RNF-02`
* **Actor:** Estudiante / Docente
* **Precondiciones:** Existe un sistema en lazo cerrado $P(s)$ con valor numérico de $K$ definido.
* **Flujo principal:**
  1. El sistema verifica el orden de $P(s)$ y calcula $y(\infty) = P(0)$.
  2. Para 2.º orden, calcula $\omega_n, \zeta, \varphi, \omega_d$ por método gráfico (Pitágoras) y por igualación a la forma estándar, clasificando el régimen y evaluando el rango óptimo ($0{,}4 < \zeta < 0{,}8$) y el umbral práctico ($\zeta = 0{,}69$).
  3. Si ningún polo de lazo abierto está en el origen, muestra la alerta de polos desplazados ($\omega_n^2 = c \neq K$).
  4. Calcula $t_r = t_c/2$, $t_c, t_p, S_p, S_{p\%}, T, t_{s5\%}=3T, t_{s2\%}=4T, t_{s1\%}=4{,}6T$ y el campo configurable $t_{sx\%}$ referidos a $y(\infty)$, marcándolos sobre la curva animada $y(t)$.
  5. Si $S_p$ es menor que la banda evaluada, muestra la alerta de inviabilidad de banda.
* **Flujos alternativos / de error:**
  * **FA-01 (Orden $n > 2$ con polos dominantes):** Si $|\text{Re}(p_{\text{lejano}})| / |\text{Re}(p_{\text{dominante}})| \ge 5$ y no hay ceros cercanos (`SUP-02`), reduce a 2.º orden equivalente y etiqueta "Aproximación por Polos Dominantes".
  * **FA-02 (Orden $n > 2$ sin dominancia o con ceros cercanos):** Bloquea fórmulas cerradas de 2.º orden, muestra aviso teórico y mide $t_c, t_p, S_p, t_s$ numéricamente sobre $y(t)$ respecto de $y(\infty)$ (con $t_r = t_c/2$).
* **Postcondiciones:** El usuario obtiene el diagnóstico completo del régimen y métricas temporales.

---

### `CU-11` Resolver Problemas de Diseño Inverso

* **Requisitos cubiertos:** `RF-24`, `CT-10`, `CT-12`
* **Actor:** Estudiante
* **Precondiciones:** El usuario accede a la sección de Diseño Inverso en `respuesta-transitoria`.
* **Flujo principal:**
  1. El usuario selecciona el tipo de problema inverso:
     * *Por sobrepico:* ingresa $\min\% \le S_p \le \max\%$; el sistema calcula el rango de $\zeta$ ($a = \pi^2/[\ln(S_p)]^2$, $\zeta = \sqrt{1/(a+1)}$) y despeja el rango de $K$ igualando $\omega_n = b/(2\zeta) = \sqrt{c}$.
     * *Por rango de $K$:* ingresa $K_{\min} \le K \le K_{\max}$; el sistema calcula y sombrea el tramo de polos $s_{1,2}$ en el plano $s$.
     * *Por parámetros objetivo:* ingresa $\zeta$ y $\omega_n$ deseados para despejar $K, K_1, K_2, a$.
     * *Por error estacionario nulo:* impone $P(0) = 1$ (en sistema estable) para despejar $K$ o $H$.
  2. El sistema presenta el desarrollo paso a paso y el intervalo o valor resultante.
* **Postcondiciones:** Los valores diseñados pueden aplicarse directamente al estado global para verificación.

---

### `CU-12` Ejecutar Flujo Completo en Modo Integrador (Estilo TP8)

* **Requisitos cubiertos:** `RF-25`, `RF-02`, `CT-10`
* **Actor:** Estudiante / Docente
* **Precondiciones:** El usuario carga un ejercicio integrador (ej. `TP8-Ej2`).
* **Flujo principal:**
  1. El usuario abre el módulo `modo-integrador`.
  2. El sistema encadena en una vista continua: Bloques $\to$ Radiografía $\to$ Routh (y desplazamiento de eje) $\to$ LGR (7 Reglas) $\to$ Parámetros Transitorios y Diseño Inverso $\to$ Curva $y(t)$.
  3. El usuario exporta el desarrollo completo en PDF imprimible o `.ctrlproj`.
* **Postcondiciones:** El ejercicio queda resuelto y exportable de principio a fin sin cambiar de pantalla.

---

## 4. Casos de Uso — Feature `modo-simulacion-control`

### `CU-13` Simular Estrategias de Control Industrial y Observar su Efecto en el Plano $s$

* **Requisitos cubiertos:** `RF-26`, `RF-27`, `RNF-01`
* **Actor:** Estudiante / Docente
* **Precondiciones:** El usuario ingresa al módulo `estrategias-control` (planta térmica estándar $G_p(s) = \frac{0{,}8}{20s+1}$, $T_{\text{amb}} = 20\,^\circ\text{C}$, $u \in [0\%, 100\%]$).
* **Flujo principal:**
  1. El usuario selecciona una estrategia: ON/OFF, P, PI, PD o PID.
  2. El usuario ajusta parámetros ($K_p$ o $P\%$, $T_i$ en min/rep o rep/min, $T_d$, banda diferencial, SP).
  3. El sistema actualiza en $< 150\text{ ms}$ las curvas temporales (PV, SP, válvula $u(t)$, aportes P/I/D o anticipo ante rampa) y, para controladores lineales, actualiza $C(s)G_p(s)$ y el desplazamiento de polos en el mini plano $s$.
* **Flujos alternativos / de error:**
  * **FA-01 (Estrategia ON/OFF):** El sistema deshabilita el mini plano $s$ lineal y muestra el aviso explícito de que el control ON/OFF es no lineal y carece de $P(s)$ lineal.
* **Postcondiciones:** El usuario verifica el efecto de cada acción de control en tiempo y frecuencia.

---

### `CU-14` Simular Escenario Insignia: Aire Acondicionado Convencional vs. Inverter

* **Requisitos cubiertos:** `RF-28`, `RNF-01`
* **Actor:** Estudiante / Docente
* **Precondiciones:** El usuario abre el Escenario #1 en `escenarios-fisicos`.
* **Flujo principal:**
  1. El sistema carga lado a lado el modelo térmico de 1.er orden ($T_{\text{amb}} = 34\,^\circ\text{C}$, $\tau = 120\text{ s}$, $K_q = 18\,^\circ\text{C}$, $\text{SP} = 24\,^\circ\text{C}$) para el equipo Convencional (ON/OFF, banda $\pm 2\,^\circ\text{C}$) y el Inverter (PID con derivada positiva sobre $T_f$ y anti-windup condicional).
  2. El usuario inicia la simulación y puede modificar SP, $T_{\text{amb}}$ o la banda diferencial.
  3. El sistema muestra la oscilación permanente entre $22$ y $26\,^\circ\text{C}$ con ciclos $0\%/100\%$ en el Convencional, la estabilización en $24 \pm 0{,}1\,^\circ\text{C}$ en el Inverter, y el ahorro energético acumulado ($\ge 20\%$ en régimen según $\frac{P_{el}}{P_{nom}} = 0{,}4u + 0{,}6u^2$).
* **Postcondiciones:** Queda demostrada visual y numéricamente la diferencia operativa y energética entre ambos lazos.

---

### `CU-15` Simular Escenarios Físicos/Industriales y Transferir al Modo Académico

* **Requisitos cubiertos:** `RF-29`, `RF-30`, `RF-23`, `RF-02`
* **Actor:** Estudiante / Docente
* **Precondiciones:** El usuario selecciona uno de los escenarios del catálogo (Brazo robótico, Estación de soldadura, Vehículo explorador, Intercambiador de calor, Cinta transportadora o Analogías físicas).
* **Flujo principal:**
  1. El sistema despliega la vista de 3 paneles (configuración, animación física y espejo matemático con mini plano $s$ y $y(t)$).
  2. El usuario ajusta $K$, SP o inyecta una perturbación $N(s)$ y observa el impacto físico y matemático en tiempo real.
  3. Para cualquier planta lineal, el usuario presiona "Abrir en Modo Académico".
  4. El sistema carga $G(s)$, $H(s)$ y $K$ en el estado global y navega al Modo Académico (aplicando automáticamente `RF-23` si el orden es $> 2$, como en la estación de soldadura).
* **Postcondiciones:** La planta simulada queda lista para su resolución formal paso a paso.

---

## 5. Matriz de Trazabilidad RF -> Casos de Uso

| Requisito | Casos de Uso | Requisito | Casos de Uso |
| :--- | :--- | :--- | :--- |
| `RF-01` | `CU-01` | `RF-17` | `CU-09` |
| `RF-02` | `CU-02`, `CU-03`, `CU-12`, `CU-15` | `RF-18` | `CU-09` |
| `RF-03` | `CU-04` | `RF-19` | `CU-09` |
| `RF-04` | `CU-02`, `CU-03`, `CU-05`, `CU-06` | `RF-20` | `CU-09` |
| `RF-05` | `CU-04` | `RF-21` | `CU-10` |
| `RF-06` | `CU-05` | `RF-22` | `CU-10` |
| `RF-07` | `CU-05` | `RF-23` | `CU-10`, `CU-15` |
| `RF-08` | `CU-06` | `RF-24` | `CU-11` |
| `RF-09` | `CU-07` | `RF-25` | `CU-12` |
| `RF-10` | `CU-07` | `RF-26` | `CU-13` |
| `RF-11` | `CU-07` | `RF-27` | `CU-13` |
| `RF-12` | `CU-08` | `RF-28` | `CU-14` |
| `RF-13` | `CU-08` | `RF-29` | `CU-15` |
| `RF-14` | `CU-08` | `RF-30` | `CU-15` |
| `RF-15` | `CU-08` | `RF-31` | `CU-03` |
| `RF-16` | `CU-09` |  |  |
