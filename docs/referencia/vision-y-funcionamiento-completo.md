# **Visión y Funcionamiento Completo (Versión Final) — Plataforma Web Interactiva de Tecnologías para la Automatización (ex Teoría de Control)**

Documento maestro de visión, experiencia de usuario, rigor de cátedra y hoja de ruta por etapas para implementación asistida con Google Antigravity

# **SECCIÓN 1: VISIÓN GENERAL Y PROPÓSITO DEL PROYECTO**

El propósito central de este proyecto es el diseño, especificación y desarrollo de una plataforma web educativa y de simulación dinámica de última generación que condense, integre y dinamice la totalidad de los contenidos teórico-prácticos de la asignatura universitaria Tecnologías para la Automatización (ex Teoría de Control).

Respecto a la denominación oficial de la asignatura: debido al proceso formal de transición curricular entre planes de estudio (Plan 2008 a Plan 2023), conviven actualmente ambas designaciones en el cursado institucional y en el acervo bibliográfico de la cátedra. Corresponde con estricto rigor académico adoptar la denominación curricular vigente "Tecnologías para la Automatización", conservando explícitamente "(ex Teoría de Control)" como referencia de continuidad identitaria y pedagógica en la portada principal, el encabezado permanente del sistema y toda la documentación técnica asociada.

La plataforma asume un compromiso irrenunciable con la metodología gráfica, las transformaciones algebraicas canónicas, la notación estricta y la secuencia exacta de resolución dictada por la cátedra, respondiendo de manera simultánea a dos necesidades formativas complementarias:

* **Calculadora interactiva y guiada paso a paso:** Constituye una herramienta de cálculo analítico y verificación visual para la resolución rigurosa de Trabajos Prácticos (álgebra y reducción de diagramas de bloques, Transformada Inversa de Laplace por residuos gráficos en el plano s, análisis de estabilidad absoluta y relativa mediante Criterio de Routh-Hurwitz, trazado asistido del Lugar Geométrico de las Raíces según las 7 reglas oficiales y determinación precisa de la Respuesta Transitoria), permitiendo que el estudiante comprenda visual y matemáticamente qué ocurre en cada paso de transformación.  
* **Cierre sistemático de la brecha físico-matemática:** Proporciona un entorno de simulación donde el alumno comprueba de inmediato cómo el desplazamiento de los polos, la variación continua de la ganancia K o la selección de una estrategia de control (ON/OFF, P, PI, PD, PID) impactan físicamente sobre sistemas reales del ámbito industrial y cotidiano, tales como la termodinámica comparada de un aire acondicionado convencional frente a un sistema inverter, el posicionamiento de un brazo robótico de precisión o la dinámica de una cadena de producción.

## **Subsección 1.1: Pilares de la Visión (Aportes del Equipo y Enfoque Pedagógico)**

* **Enfoque Dual (Modo Académico \+ Modo Aplicación/Simulación):** Existencia de dos entornos interconectados pero metodológicamente diferenciados. El Modo Académico resuelve ejercicios paso a paso con rigor formal de examen; el Modo Simulación experimenta sobre procesos físicos e industriales interactivos. El usuario puede alternar instantáneamente entre ambos modos preservando intacta la planta matemática cargada.  
* **Resolución progresiva y flexible:** En el Modo Académico los desarrollos se presentan por defecto bajo un paradigma paso a paso (un único paso activo a la vez) para reducir la carga cognitiva del estudiante. Se complementa con un botón global denominado "Ver todo desarrollado" que expande la resolución completa de forma simultánea, y cuenta con la base estructural lista para la Fase 2 ("Modo Práctica") destinada al ingreso de respuestas por parte del alumno y su corrección automática.  
* **Ingreso progresivo en el Lugar de las Raíces:** Asistente interactivo que solicita o calcula gradualmente los parámetros geométricos del sistema: ramas, asíntotas, ángulos directores, centroide, punto de ruptura, puntos de prueba y ganancias resultantes.  
* **Cobertura total de 2.º orden y extensión rigurosa a grados superiores (n \> 2):** Resolución analítica completa y exacta de sistemas de 2.º orden (tanto con polo en el origen como con polos desplazados) y soporte robusto para sistemas de orden cúbico o mayor (n ≥ 3\) mediante el Criterio de Routh, la Regla 5 del LGR y la aplicación estricta del Criterio de Polos Dominantes.  
* **Conexión conceptual explícita entre unidades:** Trazado de puentes pedagógicos visibles e interactivos que demuestran cómo la reducción de bloques deriva en la Radiografía del Sistema, cómo la tabla de Routh nutre el cálculo de cruce imaginario de la Regla 5 del LGR y cómo la configuración del plano s gobierna directamente las métricas de respuesta temporal.  
* **Ecosistema de ayuda contextual y teoría integrada:** Disponibilidad de un botón flotante persistente en la esquina inferior derecha, manual interactivo de instrucciones, leyendas fijas al pie de cada lienzo vectorial y disparadores teóricos distribuidos junto a cada parámetro, fórmula o alerta.  
* **Simulación aplicada a escenarios reales e industriales:** Sinergia directa entre la teoría de control clásica y la física simulada en tiempo real de plantas representativas del cursado y de la práctica ingenieril.

# **SECCIÓN 2: IDENTIDAD VISUAL, EXPERIENCIA DE USUARIO (UI/UX) Y ANIMACIONES**

## **Subsección 2.1: Lenguaje de Diseño (Estilo Google Universitario)**

La interfaz adopta una estética minimalista, sobria e ingenieril basada en las directrices de Material Design 3 y los estándares de Google Workspace, adaptada conceptualmente a un entorno de educación superior técnica:

* **Tipografía y estructura visual:** Empleo prioritario de la familia tipográfica Inter para garantizar máxima legibilidad en jerarquías textuales, índices matemáticos y variables complejas. Tarjetas de contenido con esquinas suavemente redondeadas (8 a 12 px), elevación plana o con sombras tonales tenues, amplios márgenes de respiración y alto contraste cromático para fórmulas y gráficos vectoriales SVG/Canvas.  
* **Adaptabilidad y responsividad técnica:** Arquitectura pensada para estaciones de trabajo de escritorio y tablets de alta resolución, implementando paneles colapsables, redimensionamiento dinámico y sincronización visual entre paneles divididos sin pérdida de estado.

## **Subsección 2.2: Página Principal (Landing Page), Navegación Global y Niveles de Interacción**

La pantalla inicial da la bienvenida con el título institucional oficial "Tecnologías para la Automatización (ex Teoría de Control)" y presenta dos tarjetas de acceso de gran formato:

* **Tarjeta 1 — "Modo Académico / Aprendizaje":** Acceso a la resolución analítica y guiada de trabajos prácticos, visualización interactiva del plano s, respuesta temporal acoplada y cálculo estructurado según las 7 reglas oficiales de la cátedra.  
* **Tarjeta 2 — "Modo Aplicación / Simulación":** Acceso al laboratorio de experimentación física e industrial animada en tiempo real, liderado por el caso insignia de Aire Acondicionado Convencional vs. Inverter, brazo robótico, cabezal de soldadura y cadena de transporte continuo.

Comportamiento de visualización en el Modo Académico:

* **Nivel Base (MVP):** La plataforma guía al estudiante mostrando una tarjeta a la vez. Al completar o validar un paso mediante cálculo o inspección, se habilita el paso siguiente mediante transiciones fluidas. Un botón superior prominente "Ver todo desarrollado" permite en cualquier instante colapsar el flujo guiado y desplegar todas las deducciones, fórmulas intermedias y gráficos en una única vista vertical continua.  
* **Extensión Prevista (Fase 2 — Modo Práctica / Autoevaluación):** Cada tarjeta de paso dispondrá de un interruptor opcional que ocultará los valores resultantes clave (como centroide σₐ, ganancia de ruptura K\_pr, factor de amortiguamiento ζ o tiempos característicos), presentando campos numéricos de entrada para que el alumno introduzca sus resultados y obtenga validación inmediata según tolerancias configurables (ej. ±2%).

Barra de Navegación Superior (Header Persistente):

* **Selector segmentado central:** Alterna instantáneamente entre "Modo Académico" y "Modo Simulación" sin recargar la página ni perder la función de transferencia activa.  
* **Identificador de ejercicio:** Título editable del caso de estudio o problema en curso.  
* **Selector de Ejemplos de Cátedra:** Menú desplegable con ejercicios tipo precargados y representativos de las guías de trabajos prácticos (TP4, TP5, TP6, TP7 y TP8).  
* **Herramientas globales:** Accesos directos al Manual de Instrucciones interactivo y al generador de reportes de Exportación/Resumen del sistema.

## **Subsección 2.3: Código de Colores Semántico (Alineado con las Diapositivas), Leyendas y Gráfica Dual**

Para garantizar continuidad pedagógica con las clases teóricas y el material bibliográfico de la cátedra, todos los componentes algebraicos, fórmulas y elementos gráficos adoptan un código cromático estricto y unificado.

Al pie de cada gráfico se incorpora de forma fija una barra de referencias compacta con símbolos normalizados (△ Polo, ○ Cero, × Entrada, \--- Asíntota, líneas punteadas de distancia) y etiquetas interactivas al pasar el cursor (tooltips) sobre cada término coloreado en las ecuaciones.

| Elemento / Concepto | Color Semántico y Símbolo | Dónde se aplica |
| :---- | :---- | :---- |
| Polos reales simples, múltiples y de lazo abierto/cerrado | Rojo (△ triángulo rojo) | Factores del denominador de P(s), ecuación característica y marcas en el plano s. |
| Polos complejos conjugados (-σ ± jω\_d) | Rojo (△) con etiqueta Púrpura para parte imaginaria ±jω | Completado de cuadrados \[(s+σ)² \+ ω²\], pares ordenados (-σ; ±jω) y marcas en plano s. |
| Ceros del sistema | Naranja / Marrón-naranja (○ círculo) | Factores del numerador de G(s) o Y(s) y marcas en el plano s. |
| Polo(s) de la entrada en el origen (ej. 1/s) | Negro / Gris pizarra oscuro (× cruz en el origen) | Expresión Y(s) \= P(s)·R(s) y marca fija de entrada en la coordenada (0, 0). |
| Vectores de distancia y líneas auxiliares | Celeste punteado | Distancias geométricas a polos/ceros en residuos, Reglas 6 y 7, y proyecciones. |
| Asíntotas del Lugar de las Raíces | Rojo punteado (o gris oscuro en contraste) | Rectas guía desde el centroide σₐ con ángulos ±180°(2k+1)/(n−m). |
| Ganancia del sistema (K, K₁, K₂) | Azul eléctrico / Índigo | Bloques de ganancia en diagramas, numeradores, expresiones de K y controles. |
| Polinomio y Ecuación Característica (q(s) \= 0\) | Naranja ámbar | Denominador de P(s), Radiografía del Sistema, cabecera de Routh y LGR. |
| Parámetros geométricos del sistema (ωₙ, ζ, φ, σₐ) | Cian / Azul petróleo | Hipotenusa radial ωₙ, arcos del ángulo φ y tarjetas métricas de la planta. |
| Parámetros temporales y bandas (tᵣ, t\_c, tₚ, Sₚ, tₛ) | Verde azulado / Teal | Marcadores sobre la curva y(t) y bandas de tolerancia porcentual (±5%, ±2%, ±1%). |

**Gráfica Dual Sincronizada:** El entorno no limita la representación gráfica al plano s de polos y ceros. La interfaz presenta en vista dividida (o alternancia fluida de alta velocidad) el plano complejo sincronizado en tiempo real con la gráfica de respuesta temporal y(t) frente a t. Dicha gráfica temporal traza de manera fija la consigna de entrada r(t) \= 1, permitiendo visualizar simultáneamente cómo el desplazamiento de los polos modifica el sobreimpulso, las oscilaciones, la convergencia al valor de régimen o la inestabilidad divergente ante cambios del valor de K.

## **Subsección 2.4: Gráficos Animados, Regla 6 Interactiva y Navegación Paso a Paso Reversible**

* **Cálculo analítico como motor de animación:** Toda curva temporal, trazo asintótico o movimiento vectorial en pantalla está alimentado directamente por las ecuaciones matemáticas evaluadas en memoria, recalculándose en milisegundos ante el movimiento de deslizadores o la modificación de coeficientes.  
* **Disposición ergonómica a dos columnas:** El área de trabajo distribuye a la izquierda los controles de entrada, parámetros algebraicos y deducciones paso a paso; a la derecha se ubica el lienzo gráfico animado. En el Lugar Geométrico de las Raíces, el lienzo inicia exclusivamente con los ejes ortogonales σ y jω, incorporando capas gráficas animadas a medida que se ejecutan las Reglas 1 a 7\.  
* **Navegación reversible y no destructiva:** El usuario dispone de controles para retroceder o avanzar libremente ("Paso Anterior", "Paso Siguiente"), además de una barra de saltos numéricos directos que permite, por ejemplo, regresar de la Regla 6 a la Regla 4; el motor gráfico desvanece de forma limpia las capas posteriores sin reiniciar el ejercicio.  
* **Comportamiento específico en la Regla 6 (Punto de Prueba Complejo s₁):**  
  * *Distinción teórica de orden:* En sistemas de 2.º orden sin ceros finitos, las ramas complejas son estrictamente verticales e idénticas a la recta de la asíntota (σ \= σₐ); por ello, en clase se selecciona un punto con parte real fija sobre esa recta (ej. −2 \+ j o −4 \+ 3j). En sistemas de grado n ≥ 3, las ramas complejas son curvas hiperbólicas o parabólicas que convergen a las asíntotas recién en el infinito; consecuentemente, un punto arbitrario sobre la recta asíntota no pertenece, en general, al LGR.  
  * *Doble modalidad interactiva implementada:*  
    1. *Modo Prueba Libre:* Permite el ingreso manual de coordenadas o un clic directo sobre el plano complejo. Si la suma de ángulos de ceros menos polos no satisface la Condición de Ángulo ∑φ\_z − ∑φ\_p \= ±180°(2k+1), el sistema grafica los vectores en celeste, computa los ángulos individuales, notifica formalmente que el punto no pertenece al Lugar de las Raíces e inhabilita el cálculo de K.  
    2. *Botón "Sugerir punto válido sobre el L.R.":* Mediante ajuste magnético a la rama calculada, propone en grado 2 un punto de coordenadas limpias sobre la vertical σₐ (idéntico a las guías de TP), y en grado n ≥ 3 calcula las coordenadas numéricas exactas sobre la rama para posibilitar el cálculo inmediato de K por condición de módulo y por la Regla 7\.

## **Subsección 2.5: Convenciones de Cátedra, Manejo de Entradas y Alertas Pedagógicas**

* **Notaciones obligatorias de la cátedra:**  
  * Función de transferencia a lazo cerrado: denotada indefectiblemente como P(s) \= Y(s)/R(s) \= G(s) / \[1 \+ G(s)·H(s)\].  
  * Excitación escalón unitario: rotulada como 1(t), explicitando que representa el valor escalar 1 para todo t ≥ 0\.  
  * Factorización de polos complejos conjugados: expresados bajo el formato de completado de cuadrados \[(s+σ)² \+ ω²\] y parametrizados como pares ordenados (−σ; ±jω).  
  * Tiempos característicos: tᵣ representa estrictamente el Tiempo de Retardo (50% del valor final de régimen, formulado como tᵣ \= t\_c / 2), mientras que t\_c representa el Tiempo de Crecimiento (instante de primer cruce por el valor final 1, formulado como t\_c \= \[π − φ\] / ω\_d).  
* **Manejo sistemático de excitaciones:**  
  * En los módulos de Routh, Lugar Geométrico de las Raíces y Respuesta Transitoria (Módulos 3, 4 y 5), la entrada por defecto es el escalón unitario 1(t). La plataforma exhibe la justificación pedagógica de cátedra: representa la perturbación de consigna más exigente y agresiva; si el sistema diseñado amortigua y estabiliza adecuadamente la respuesta al escalón, garantiza solvencia frente a entradas más suaves. Asimismo, las expresiones cerradas de tᵣ, t\_c, tₚ, Sₚ y tₛ derivan formalmente de dicha respuesta.  
  * En Residuos Gráficos y Transformada Inversa (Módulo 2), se provee un selector con Escalón 1/s, Impulso unitario 1 (sin polos de entrada en el plano) y Rampa unitaria 1/s² (habilitada en Fase 2 junto a polos de orden superior). Ante la presencia de un polo doble en el origen (ej. 1/s²), el plano s grafica dos cruces (×) con un leve desfase visual vertical simétrico, acompañadas de la leyenda permanente: "×2 en (0,0) — Desplazamiento solo visual para indicar multiplicidad; ambos polos se encuentran estrictamente en el origen s \= 0 y no sobre el eje imaginario".  
* **Alertas pedagógicas contextuales automáticas:**  
  * *Polos desplazados del origen (p₁ ≠ 0):* Si la planta posee polos en −p₁ y −p₂, el término independiente del polinomio de lazo cerrado es c \= K \+ p₁·p₂. La plataforma genera un aviso visual destacado advirtiendo que ωₙ² \= c ≠ K, y por ende ωₙ \= √c ≠ √K, previniendo el error clásico de igualar la frecuencia natural directamente a la raíz de la ganancia.  
  * *Inviabilidad de bandas de establecimiento:* Si el sobreimpulso Sₚ calculado resulta inferior al ancho de la banda considerada (por ejemplo en regímenes con ζ \> 0,69 donde Sₚ \< 5%, o si Sₚ \< 1%), el sistema advierte que el cálculo analítico tradicional de tₛ para esa banda pierde sentido físico estricto, dado que la curva jamás sale de los límites de tolerancia tras el primer sobrepico.  
  * *Rango analítico vs. rango conceptual en Routh:* La aplicación desglosa y distingue con claridad el intervalo matemático resultante de la inecuación de Routh (ejemplo: K \> −4) frente al rango de validez física e ingenieril del sistema en lazo cerrado (K \> 0).

# **SECCIÓN 3: FUNCIONAMIENTO DETALLADO DEL MODO ACADÉMICO / APRENDIZAJE**

El Modo Académico se estructura en 6 módulos especializados e interconectados mediante una arquitectura de estado centralizado, integrados mediante una hoja de trabajo continua orientada a problemas globales tipo TP8.

## **Componente Transversal — "Radiografía del Sistema"**

Ubicado al pie del Módulo 1 y disponible como panel superior colapsable en los Módulos 3, 4 y 5, exhibe de forma comparativa y permanente las cuatro expresiones nodales del sistema de control con sus respectivos colores normalizados:

1. **Función de Transferencia de Lazo Abierto:** G(s)·H(s). Establece la ubicación de los polos y ceros de partida y define las asíntotas del Lugar Geométrico de las Raíces.  
2. **Función de Transferencia de Lazo Cerrado:** P(s) \= Y(s)/R(s) \= G(s) / \[1 \+ G(s)·H(s)\]. Determina la dinámica física real, la estabilidad y la respuesta temporal global del sistema realimentado.  
3. **Polinomio Característico:** q(s) \= aₙsⁿ \+ aₙ₋₁sⁿ⁻¹ \+ ... \+ a₁s \+ a₀. Corresponde al polinomio del denominador expandido de P(s).  
4. **Ecuación Característica:** 1 \+ G(s)·H(s) \= 0, equivalente a q(s) \= 0\. Constituye la raíz matemática para el armado de la tabla de Routh y la condición de cierre de lazos en el LGR.

## **Módulo 1: Constructor de Diagramas de Bloques, Álgebra Canónica y Entrada por EDO**

* **Editor visual canónico:** Lienzo interactivo que permite incorporar y conectar bloques de trayectoria directa en cascada o paralelo (G₁(s), G₂(s), K, aK), lazos de realimentación simple o anidada (H₁(s), unitaria o no unitaria como 1/2, 1/3, s, 0,1), puntos de suma algebraicos (+/−) e inyecciones de perturbación N(s).  
* **Reducción algebraica paso a paso:** Aplica las reglas del álgebra de bloques en secuencia pedagógica (asociación serie, paralelo, transposición de sumadores y colapso de lazo cerrado mediante la forma canónica G/(1+GH)) hasta obtener la expresión irreductible P(s), construyendo automáticamente la Radiografía del Sistema.  
* **Entrada alternativa por Ecuación Diferencial:** Pestaña complementaria donde el estudiante introduce una EDO lineal con coeficientes constantes asumiendo condiciones iniciales nulas. El sistema ejecuta y muestra la Transformada de Laplace término a término, extrae los factores comunes algebraicos y despeja la relación P(s) \= Y(s)/R(s).

## **Módulo 2: Respuesta en el Tiempo y Método Gráfico de Residuos (TIL)**

* **Selector de función de excitación:** Escalón unitario 1/s (predeterminado), impulso Dirac δ(t) y extensión a rampa unitaria 1/s² (con doble marca visual en el origen). Incluye tabla integrada de pares transformados de Laplace elementales.  
* **Factorización y completado de cuadrados:** Descomposición analítica del denominador de Y(s) identificando polos reales simples, polos múltiples y pares conjugados \[(s+σ)² \+ ω²\].  
* **Cálculo geométrico de residuos en el plano s:**  
  * *Polos simples:* Evaluación del residuo R mediante la relación geométrica entre magnitudes vectoriales: producto de distancias desde los ceros al polo analizado, dividido por el producto de distancias desde los restantes polos a dicho polo, ponderado por la ganancia K.  
  * *Polos complejos conjugados:* Determinación del residuo complejo R\_PC incorporando el factor multiplicativo 2 exigido por la cátedra (2·K·∏ distancias de ceros / ∏ distancias de polos) y asignación del signo algebraico según el semiplano correspondiente.  
  * *Fase resultante:* Cómputo del ángulo de fase φ sumando los ángulos de los vectores provenientes de ceros y restando los provenientes de polos (convención: antihorario positivo \+, horario negativo −).  
* **Construcción de y(t) y validación:** Aplicación sistemática de la Tabla de Transformadas Inversas de Laplace (admitiendo tanto el factor 1 como 1(t) para la componente escalón), comprobación analítica del valor asintótico mediante el Teorema del Valor Final (límite cuando s tiende a 0 de s·Y(s)) y renderizado de la curva y(t).

## **Módulo 3: Estabilidad y Criterio de Routh-Hurwitz**

* **Inspección de polos en el plano s:** Mapeo de raíces con código de regiones: semiplano izquierdo (verde, estable), eje imaginario (amarillo, marginalmente estable u oscilatorio) y semiplano derecho (rojo, inestable), vinculando cada región a su forma de onda temporal característica.  
* **Verificación de condiciones necesarias de q(s):** Chequeo algorítmico de los tres requisitos previos: coeficientes reales, ausencia de cambios de signo en los coeficientes y polinomio característico completo sin potencias faltantes.  
* **Matriz de Routh animada:** Construcción paso a paso de las filas desde sⁿ hasta s⁰, explicitando las operaciones cruzadas determinantes mediante flechas auxiliares superpuestas.  
* **Intervalos de ganancia y análisis de inestabilidad:** Despeje de desigualdades para la ganancia K, delimitación de la Ganancia Crítica (K\_crit) distinguiendo el rango formal algebraico frente a la cota física K \> 0, y representación gráfica de semirrectas superpuestas sobre una recta numérica para identificar la zona de Mínima Inestabilidad.  
* **Casos especiales de la cátedra:**  
  * *Caso 1 (Cero en primera columna con fila no nula):* Sustitución formal del cero por un infinitésimo positivo ε \> 0, evaluación analítica de signos en los límites y conteo de cambios de polaridad.  
  * *Caso 2 (Fila completa de ceros):* Construcción del polinomio auxiliar A(s) a partir de la fila inmediatamente superior, derivación analítica dA(s)/ds, reinserción de coeficientes en la tabla y deducción de raíces simétricas sobre el eje jω.  
* **Estabilidad relativa por desplazamiento de eje:** Sustitución de variable s \= r − σ (donde σ define el margen de decaimiento exigido, ej. σ \= 1), desarrollo algebraico riguroso de las potencias binomiales, generación de la nueva tabla de Routh evaluada en la variable r y conteo de polos situados entre (−σ, 0\) y hacia la izquierda de (−∞, −σ).

## **Módulo 4: Lugar Geométrico de las Raíces (Las 7 Reglas de la Cátedra)**

Motor gráfico e interactivo para trazar el LGR tanto en sistemas canónicos de 2.º orden como en sistemas de orden cúbico o mayor (n ≥ 3), incorporando la evaluación de Polos Dominantes:

* **Regla 1 (Puntos iniciales, finales y número de ramas):** Identificación de polos de lazo abierto como puntos de partida (K \= 0\) y ceros como puntos de llegada (K → ∞). El número de ramas activas es igual al número de polos n.  
* **Regla 2 (Existencia de ramas sobre el eje real):** Trazo de vectores de prueba hacia la derecha sobre el eje σ. El segmento pertenece al LGR si la suma de polos y ceros situados a la derecha del punto de prueba es un número impar; si es par, el tramo no pertenece.  
* **Regla 3 (Asíntotas y Centroide):** Determinación del número de asíntotas lineales n − m, cálculo del centroide de convergencia σₐ \= −(∑polos − ∑ceros) / (n − m) y trazado de las rectas con ángulos directores θ \= ±180°(2k \+ 1\) / (n − m).  
* **Regla 4 (Punto de ruptura o dispersión):** Despeje de la ganancia a partir de 1 \+ G(s)·H(s) \= 0 obteniendo la función K(s), derivación formal dK/ds \= 0, cálculo de raíces reales candidatas y validación mediante verificación de K(s\_ruptura) \> 0 (descartando raíces asociadas a ganancias negativas).  
* **Regla 5 (Cruce con el eje imaginario jω):** Interconexión directa con el Caso 2 de la tabla de Routh (determinando el valor de ganancia crítica K\_crit que anula una fila completa y calculando la frecuencia de oscilación ω\_crit con el polinomio auxiliar A(s)), contrastado mediante el método de sustitución s \= jω. En sistemas de 2.º orden sin ceros, el módulo advierte explícitamente que las ramas jamás cortan el eje jω y que la regla no aplica.  
* **Regla 6 (Punto de prueba complejo s₁):** Comprobación de la Condición de Ángulo ∑φ\_z − ∑φ\_p \= ±180°(2k \+ 1\) mediante ingreso de coordenadas libres o mediante el botón de sugerencia magnética sobre la rama. Si el punto satisface el ángulo, se determina K mediante la Condición de Módulo \|G(s₁)·H(s₁)\| \= 1/K.  
* **Regla 7 (Verificación por Distancias):** Corroboración gráfica del valor de ganancia K calculando el cociente entre el producto de las longitudes de los vectores que van desde los polos hasta el punto s₁ y el producto de las longitudes desde los ceros hasta s₁.

Clasificación de regímenes según el valor de ganancia K:

La plataforma tabula el comportamiento dinámico dividiendo los tramos de ganancia en K \< K\_pr, K \= K\_pr y K \> K\_pr. Se añade una nota teórica fundamental para el punto K \= 0: los polos de lazo cerrado coinciden con los polos de lazo abierto; si la planta posee un polo en el origen, la cátedra asigna convencionalmente un factor de amortiguamiento ζ \= ∞ debido a la ausencia de término independiente restaurador.

## **Módulo 5: Parámetros del Sistema, Respuesta Transitoria, Diseño Inverso y Regla para Grado \> 2**

* **Bloque 1 — Parámetros intrínsecos de la planta:** Cálculo simultáneo de polos en lazo cerrado, identificación del régimen dinámico, frecuencia natural no amortiguada ωₙ (evaluada por geometría pitagórica y por comparación con la forma normalizada s² \+ 2ζωₙs \+ ωₙ² \= 0), ángulo característico φ \= arccos(ζ) expresado en grados y radianes, factor de amortiguamiento ζ y frecuencia amortiguada de oscilación ω\_d \= ωₙ·√(1 − ζ²).  
* **Verificación de zonas óptimas de amortiguamiento:**  
  * *Rango óptimo teórico:* 0,4 \< ζ \< 0,8. Factores por debajo de 0,4 inducen sobreimpulsos excesivos incompatibles con la integridad de actuadores; factores por encima de 0,8 ralentizan sustancialmente el tiempo de establecimiento.  
  * *Umbral práctico de diseño ζ \= 0,69 (y ≈ 0,707):* Corresponde analíticamente a un sobreimpulso máximo porcentual Sₚ \= 5%. Para amortiguamientos ζ \> 0,69, el pico no alcanza a superar el 5%, por lo que la curva transitoria oscila contenida dentro de la banda de tolerancia ±5% y la métrica analítica clásica de tₛ(5%) se vuelve inviable (debiendo medirse con la banda del 2%). En aplicaciones prácticas, la sintonía en torno a 0,69–0,707 maximiza la velocidad de respuesta minimizando las oscilaciones residuales.

| Condición de ζ | Polos de P(s) | Régimen de Respuesta | Fórmula de polos / Observación |
| :---- | :---- | :---- | :---- |
| ζ \> 1 | Reales negativos y distintos | Sobreamortiguado | s₁,₂ \= −ζωₙ ± ωₙ√(ζ² − 1). Raíces puramente reales; respuesta lenta y monótona sin oscilación. |
| ζ \= 1 | Reales negativos e iguales (múltiples) | Críticamente amortiguado | s₁,₂ \= −ζωₙ. Respuesta más veloz posible sin presentar sobreimpulso; coincide con el punto de ruptura del LGR en 2.º orden. |
| 0 \< ζ \< 1 | Complejos conjugados con parte real negativa | Subamortiguado | s₁,₂ \= −ζωₙ ± jωₙ√(1 − ζ²). Rango óptimo teórico: 0,4 \< ζ \< 0,8. Umbral práctico de diseño para Sₚ \= 5%: ζ ≈ 0,69. |
| ζ \= 0 | Imaginarios puros conjugados | Oscilatorio permanente (Marginalmente estable) | s₁,₂ \= ±jωₙ. Oscilación senoidal pura de amplitud constante a frecuencia ωₙ; la transitoria no se extingue. |
| ζ \< 0 | Complejos conjugados con parte real positiva | Amortiguamiento negativo (Inestable) | s₁,₂ \= −ζωₙ ± jωₙ√(1 − ζ²) con ζωₙ \< 0\. Amplitud de oscilación divergente en el tiempo; salida fuera de control. |

* **Bloque 2 — Métricas de la respuesta temporal al escalón:**  
  * Tiempo de retardo: tᵣ \= t\_c / 2 (instante de alcanzar el 50% de la consigna).  
  * Tiempo de crecimiento: t\_c \= (π − φ) / ω\_d (instante del primer cruce por el valor 1).  
  * Tiempo de pico: tₚ \= π / ω\_d (instante de ocurrencia del sobreimpulso máximo).  
  * Sobreimpulso máximo absoluto y porcentual: Sₚ \= exp(−ζπ / √(1 − ζ²)), con Sₚ% \= Sₚ · 100%.  
  * Constante de tiempo del envolvente: T \= 1 / (ζωₙ).  
  * Tiempos de establecimiento según bandas de tolerancia: tₛ(5%) \= 3T, tₛ(2%) \= 4T, tₛ(1%) \= 4,6T, y criterio logarítmico general t\_sx% \= ln(x%) / (−ζωₙ), con x% expresado en forma decimal (ej. 0,02 para 2%).  
* **Política rigurosa para sistemas de orden superior (n \> 2):**  
  * La plataforma evalúa automáticamente el Criterio de Polos Dominantes de la cátedra, calculando la relación de magnitudes entre la parte real del polo no dominante más cercano y la parte real de los polos dominantes (cociente \|Re(p\_lejano)\| / \|Re(p\_dominante)\|).  
  * *Si existe dominancia estricta (cociente ≥ 5):* El sistema simplifica la planta a un modelo equivalente cuadrático de 2.º orden, expone la justificación teórica del descarte y habilita los campos algebraicos con la indicación explícita "Aproximación válida por Polos Dominantes".  
  * *Si no existe dominancia (cociente \< 5\) o existen ceros próximos:* El sistema bloquea las expresiones analíticas cerradas de 2.º orden, emite una advertencia teórica y calcula numéricamente tᵣ, t\_c, tₚ, Sₚ y tₛ realizando un escaneo directo sobre el vector de simulación temporal y(t).  
* **Módulo de Diseño Inverso (Problemas de Examen):**  
  * Cálculo de rangos admisibles de factor de amortiguamiento a partir de cotas de sobreimpulso (min% ≤ Sₚ ≤ max%) aplicando el cambio de variable a \= π² / \[ln(Sₚ)\]² y resolviendo ζ \= √(1 / (a \+ 1)).  
  * Determinación de intervalos válidos de ganancia K mediante igualación de la frecuencia natural ωₙ \= b / (2ζ) con ωₙ \= √c.  
  * Mapeo de zonas admisibles de polos sobre el plano s para el intervalo K\_min ≤ K ≤ K\_max, sombreando el sector correspondiente sobre las ramas del LGR y despejando coeficientes de bloques (K, K₁, K₂, a).

## **Módulo 6: Estrategias de Control Industrial (Puente entre el Cursado y la Simulación)**

Este módulo establece el nexo formal entre los conceptos analíticos del cursado y su ejecución en plantas industriales (cuyo modelado físico profundo y validación se consolidarán en la Etapa 7):

* **Control ON/OFF con Banda Muerta (Control Todo o Nada):** Estructura no lineal que prescinde de una función de transferencia lineal P(s). Explica la naturaleza del comportamiento oscilatorio y con ciclos límite del aire acondicionado tradicional. Incorpora calculadora de Rango, Span (Alcance) y Banda Diferencial porcentual, graficando la oscilación de la Variable de Proceso (PV) alrededor del Setpoint (SP) y los estados discretos del contacto de accionamiento.  
* **Control Proporcional (P):** Corresponde analíticamente al bloque de ganancia directa C(s) \= K empleado en los trabajos prácticos, con Banda Proporcional P% \= (1/K)·100%. Permite evidenciar cómo el incremento de K reduce el error en régimen permanente (offset), pero desplaza los polos sobre el LGR reduciendo el amortiguamiento (ζ ↓) y generando mayor sobreimpulso. Incluye curvas de porcentaje de apertura de válvula frente a la variable de proceso para diversas ganancias.  
* **Control Proporcional \+ Integral (PI):** Incorpora un polo en el origen (término 1/s) para suprimir de forma definitiva el error de régimen permanente o apartamiento de consigna. Dispone de selectores normalizados de tiempo de acción integral (minutos por repetición o repeticiones por minuto) y genera comparativas temporales de curvas de respuesta.  
* **Control Proporcional \+ Derivativo (PD):** Añade una componente anticipativa gobernada por la derivada del error (tiempo derivativo t\_d en minutos), introduciendo un cero en el semiplano izquierdo que deflecta las ramas del LGR hacia zonas de mayor estabilidad relativa. Exhibe gráficas temporales sincronizadas del error en rampa y la respuesta dinámica del actuador.  
* **Control PID Completo:** Vista interactiva global que descompone en tiempo real las contribuciones proporcional, integral y derivativa frente a perturbaciones de carga o modificaciones de consigna.

## **Modo Integrador (Flujo Estilo Trabajo Práctico Integrador — TP8)**

Ofrece una hoja de trabajo continua que encadena sistemáticamente sobre un único sistema bajo estudio la totalidad del recorrido temático de la materia: Reducción de Bloques y Radiografía del Sistema → Evaluación de Routh y Desplazamiento de Eje r → Construcción completa del Lugar Geométrico de las Raíces según las 7 Reglas → Cálculo de Parámetros Dinámicos y Transitorios → Diseño Inverso de Ganancias → Validación final en la Gráfica Temporal Sincronizada.

# **SECCIÓN 4: FUNCIONAMIENTO DETALLADO DEL MODO APLICACIÓN / SIMULACIÓN**

La interfaz del Modo Simulación organiza el entorno de experimentación mediante una distribución ergonómica en tres paneles de alta densidad informativa:

* **Panel Izquierdo (Configuración y Consignas):** Selección de la estrategia de control (ON/OFF, P, PI, PD, PID), ajuste del Setpoint (SP), inyección controlada de perturbaciones N(s) y manipulación de parámetros físicos de la planta.  
* **Panel Central (Lienzo Físico Animado):** Renderizado animado del proceso físico en tiempo real (movimiento cinemático de actuadores, gradientes térmicos, deformaciones mecánicas o conmutación electromecánica).  
* **Panel Derecho (Espejo Matemático Sincronizado):** Visualización paralela de un mini plano s con la posición instantánea de las raíces de lazo cerrado, gráfica temporal superpuesta de PV vs. SP, y lectura directa de indicadores clave de rendimiento (KPIs: error en régimen, consumo energético acumulado y sobreimpulso).

**Comportamiento del botón "Abrir en Modo Académico":** Cualquier planta física modelada en el Modo Simulación puede transferirse instantáneamente al entorno analítico mediante este control superior. Al transferir un caso de orden superior (por ejemplo, el cabezal de soldadura de 3.º orden), los Módulos 1, 2, 3 (Routh) y 4 (LGR) se ejecutan con rigor formal exacto, mientras que el Módulo 5 activa la política de evaluación de Polos Dominantes (si el cociente entre raíces reales es ≥ 5 habilita la simplificación teórica; si es \< 5, computa las métricas de respuesta por medición numérica sobre la simulación).

## **Catálogo de Escenarios Físicos e Industriales**

1. **Escenario \#1 (Caso Insignia del Cursado) — Aire Acondicionado Convencional vs. Inverter:** Entorno comparativo lado a lado. El sistema convencional modela un control ON/OFF con banda muerta (SP de 24 °C con banda de ±2 °C: desconexión a 22 °C y reanudación a 26 °C), evidenciando la oscilación permanente de temperatura, los ciclos de esfuerzo mecánico 0%/100% y los picos de consumo de corriente. En contraste, el sistema Inverter implementa un control modulado continuo (PI/PID) que regula suavemente la potencia del compresor de 0 a 100% en función del error e(t) \= PV − SP, estabilizando la temperatura sobre la consigna y exhibiendo la notable curva de ahorro energético. Configurado con los parámetros térmicos del TP4.  
2. **Brazo robótico articulado con posicionamiento angular:** Planta de segundo orden gobernada por G(s) \= K / \[s(s+6)\]. Permite sintonizar la ganancia K para observar el régimen sobreamortiguado (movimiento lento), críticamente amortiguado (K \= 9, aproximación veloz y suave sin colisión con la pieza de trabajo) y subamortiguado (oscilación del cabezal).  
3. **Estación robotizada de soldadura automotriz con perturbaciones:** Sistema de tercer orden (TP6) expuesto a fuerzas de contacto externas N(s). Permite comprobar en vivo cómo un exceso de ganancia que supere la ganancia crítica K\_crit desestabiliza el brazo, provocando oscilaciones destructivas.  
4. **Vehículo explorador de guiado autónomo:** Basado en la planta G(s) \= K / (s² \+ 8s \+ 10). Diseñado para ejercicios de ajuste donde el estudiante calibra K para cumplir especificaciones combinadas de sobreimpulso máximo y tiempos límite de respuesta.  
5. **Control de temperatura en intercambiador de calor industrial:** Proceso continuo de calentamiento (0 a 100 °C) accionado por una válvula de vapor modulante (0 a 100%). Permite contrastar de forma directa las estrategias ON/OFF, Proporcional puro (demostrando la persistencia del offset), PI (eliminación de error estacionario), PD y PID.  
6. **Cadena de transporte y producción regulada:** Planta de tracción electromecánica para control simultáneo de velocidad de cinta y posicionado de piezas frente a variaciones de carga mecánica.  
7. **Laboratorio de analogías físicas de amortiguamiento:** Comparador visual interactivo que asocia los regímenes de amortiguamiento a mecanismos conocidos: cabina de ascensor hidráulico (sobreamortiguado), compensador de vuelo en alerón de caza (críticamente amortiguado), movimiento pendular de un columpio (subamortiguado) y termostato ON/OFF (oscilación permanente).

# **SECCIÓN 5: SISTEMA DE AYUDA CONTEXTUAL, MANUAL Y CONEXIÓN TEÓRICA**

* **Widget flotante de asistencia interactiva:** Ubicado en la esquina inferior derecha de la interfaz, despliega un panel lateral estructurado en cuatro secciones:  
  * *Guía contextual de pantalla:* Descripción funcional de la vista actual y lineamientos de interacción.  
  * *Glosario y formulario de cátedra:* Compendio de definiciones teóricas, convenciones de notación y catálogo de fórmulas oficiales.  
  * *Mapa pedagógico de conexiones:* Diagrama conceptual navegable que traza el recorrido lógico de la asignatura: Álgebra de Bloques → Radiografía del Sistema → Residuos Gráficos y TIL → Criterio de Routh → Regla 5 y LGR → Parámetros de Respuesta Transitoria → Sintonía de Controladores y Simulación Física.  
  * *Asistente de consultas guiadas:* Resolución de dudas conceptuales y errores frecuentes de resolución analítica.  
* **Disparadores teóricos contextuales:** Iconos sutiles de información ubicados junto a cada variable, paso algebraico o regla del LGR que despliegan ventanas modales con la justificación matemática y referencias al material de cátedra.  
* **Leyendas normalizadas y Manual interactivo:** Barras de referencias fijas integradas en todos los visores gráficos y acceso permanente al Manual del Usuario desde el encabezado general y la página inicial.

# **SECCIÓN 6: PLAN DE DEFINICIÓN Y ESPECIFICACIÓN POR ETAPAS (HOJA DE RUTA PARA GOOGLE ANTIGRAVITY)**

La siguiente tabla resume el cronograma técnico estructurado en 8 etapas modulares para el desarrollo sistemático del proyecto:

| Etapa | Foco / Módulo | Qué se especifica y valida | Referencia de Cátedra |
| :---- | :---- | :---- | :---- |
| Etapa 1 | Arquitectura, Modelo de Datos, UI/UX y Código de Colores | Definición del stack técnico (React/TypeScript, motor simbólico/numérico, renderizado gráfico interactivo), diseño del estado global compartido, desarrollo de la Landing Page de Tecnologías para la Automatización (ex Teoría de Control), Header permanente con conmutación de modo, paleta de colores oficial, leyendas fijas y panel de Radiografía del Sistema. | Transversal a toda la materia. |
| Etapa 2 | Módulo 1: Álgebra de Bloques y Entrada por EDO | Motor visual de diagramas de bloques (G, H, K, perturbación N(s), sumadores), algoritmo de reducción canónica paso a paso, generación reactiva de la Radiografía del Sistema y resolución analítica de EDO mediante Transformada de Laplace con condiciones nulas. | 4ta Clase (Ej. 8\) y problemas representativos de TP5, TP6, TP7 y TP8. |
| Etapa 3 | Módulo 2: Residuos Gráficos, TIL y Respuesta y(t) | Algoritmos de factorización de denominadores, completado de cuadrados, cálculo vectorial de distancias y ángulos para polos simples, complejos y múltiples, selector de entradas (escalón, impulso y rampa con marca doble en el origen), tabla TIL, Teorema del Valor Final y gráfica dinámica de y(t). | 4ta Clase (Ej. 5 y 9\) y 6ta Clase (Ej. 4). |
| Etapa 4 | Módulo 3: Estabilidad y Criterio de Routh-Hurwitz | Verificación de las 3 condiciones de polinomios, construcción animada de la tabla de Routh, determinación de rangos admisibles de K (analítico vs. conceptual K \> 0), mínima inestabilidad con semirrectas superpuestas, Casos Especiales 1 (ε) y 2 (A(s)) y desplazamiento de eje de amortiguamiento relativo s \= r − σ. | Estabilidad Criterio de Routh, 7ta Clase (TP6) y 9na Clase (Ej. 1). |
| Etapa 5 | Módulo 4: Lugar Geométrico de las Raíces (Reglas 1 a 7\) | Motor paso a paso reversible para las 7 reglas en sistemas de grado 2 y grado n ≥ 3, Regla 6 interactiva (prueba libre y sugerencia magnética sobre la rama), evaluación de polos dominantes, tabla de regímenes según tramos de K (con nota teórica para K \= 0), acoplamiento a Routh (Regla 5\) y sincronización con respuesta temporal. | Lugar Geométrico Ampliada V1.5, 8va Clase (TP7) y TP MIX. |
| Etapa 6 | Módulo 5: Parámetros, Respuesta Transitoria y Diseño Inverso | Cálculo comparativo de parámetros (Pitágoras vs. forma estándar), tabla de regímenes de amortiguamiento, validación del rango óptimo de ζ (0,4–0,8 teórico vs. umbral 0,69 práctico/5%), formulación de tiempos característicos (tᵣ, t\_c, tₚ, Sₚ, tₛ, T), política rigurosa para orden superior n \> 2 y resolución de problemas inversos de examen. | 6ta Clase (TP5), TP MIX y 9na Clase (TP8 Ej. 2). |
| Etapa 7 | Módulo 6 y Modo Aplicación / Simulación (Investigación y Modelado) | Modelado matemático profundo y validación técnica de estrategias industriales (ON/OFF con banda muerta, P, PI, PD, PID); implementación del caso insignia Aire Acondicionado Convencional vs. Inverter (TP4), brazo robótico, soldadura, explorador, caldera y cinta continua; desarrollo del widget de ayuda contextual. | Estrategias de Control, TP4 y aplicaciones prácticas de TP6, TP7 y TP8. |
| Etapa 8 | Modo Integrador (TP8), Modo Práctica (Fase 2), Batería de Pruebas y Paquete Final | Integración del flujo continuo estilo TP8, especificación de la infraestructura para validación de respuestas de estudiantes (Modo Práctica Fase 2), batería de pruebas numéricas automatizadas contra ejercicios resueltos de los PDFs de cátedra y generación del paquete consolidado para Google Antigravity. | 9na Clase (TP8) y ejercicios testigo de todos los TPs. |

# **Próximo Paso**

Iniciar de inmediato la ejecución de la **Etapa 1**, formalizando la arquitectura técnica integral, el modelo de datos compartido y la especificación detallada de los componentes estructurales: Landing Page institucional, Header persistente con conmutación de modo, barra superior colapsable de la Radiografía del Sistema y el motor base para animaciones matemáticas y vectoriales.