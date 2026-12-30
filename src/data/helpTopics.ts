export type HelpTabId = 'guide' | 'formula' | 'map' | 'alerts';

export interface HelpTopic {
  id: string;
  title: string;
  summary: string;
  latex?: string;
  sourceRef: string;
  drawerTab: HelpTabId;
  sectionId?: string;
}

export interface HelpOpenRequest {
  tab?: HelpTabId;
  topicId?: string;
}

type HelpOpenListener = (request: HelpOpenRequest) => void;

const helpOpenListeners = new Set<HelpOpenListener>();

/**
 * Suscribe el panel de ayuda (HelpDrawer) a solicitudes de apertura directa
 * emitidas desde disparadores contextuales '?' (HelpTrigger) sin alterar el estado matemático.
 */
export function subscribeHelpOpenRequest(listener: HelpOpenListener): () => void {
  helpOpenListeners.add(listener);
  return () => {
    helpOpenListeners.delete(listener);
  };
}

export function dispatchHelpOpenRequest(request: HelpOpenRequest): void {
  for (const listener of helpOpenListeners) {
    listener(request);
  }
}

/**
 * Índice cerrado y liviano de temas contextuales consumidos por HelpTrigger ('?')
 * y CalculationStep.helpTopicId. Se separa del formulario extenso (helpContent.ts)
 * para permitir code splitting diferido del panel HelpDrawerPanel (AUD-F1-05).
 */
export const HELP_TOPICS: Readonly<Record<string, HelpTopic>> = {
  'lazo-cerrado': {
    id: 'lazo-cerrado',
    title: 'Función de transferencia de lazo cerrado P(s)',
    summary:
      'En la cátedra el lazo cerrado se denota siempre P(s) = Y(s)/R(s) = G(s)/(1 + G(s)H(s)). Sus polos coinciden con las raíces del polinomio característico q(s).',
    latex: String.raw`P(s) = \frac{Y(s)}{R(s)} = \frac{\textcolor{#2563eb}{G(s)}}{1 + \textcolor{#2563eb}{G(s)}H(s)}`,
    sourceRef: 'SRS Sec. 2.1 · RF-07',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'radiografia-sistema': {
    id: 'radiografia-sistema',
    title: 'Radiografía del Sistema',
    summary:
      'Reúne de forma sincronizada las 4 expresiones nodales del sistema activo: G(s)H(s), P(s), q(s) y 1 + G(s)H(s) = 0, coloreadas según la Sección 2.2 del SRS.',
    sourceRef: 'RF-04 · SRS Sec. 2.2',
    drawerTab: 'map',
  },
  'ingreso-directo': {
    id: 'ingreso-directo',
    title: 'Ingreso directo de expresiones (4 modos y SUP-03)',
    summary:
      'Permite ingresar (a) G(s) y H(s), (b) G(s)H(s), (c) solo P(s) o (d) solo q(s) validando sintaxis segura (grado ≤ 8). En modo (c) se deshabilita LGR y en modo (d) solo queda habilitado Routh.',
    sourceRef: 'RF-31 · SUP-03 · RNF-05',
    drawerTab: 'alerts',
  },
  'respuesta-transitoria-estacionaria': {
    id: 'respuesta-transitoria-estacionaria',
    title: 'Respuesta transitoria vs. estacionaria',
    summary:
      'La respuesta transitoria tiende a cero cuando t → ∞; la estacionaria permanece en régimen permanente (y(∞) = P(0) ante escalón en sistemas estables). Corrige el intercambio de la diapositiva 8 de Laplace.',
    latex: String.raw`\lim_{t \to \infty} y_{\text{tr}}(t) = 0, \qquad y(\infty) = P(0)`,
    sourceRef: 'RF-05 · SRS Sec. 7',
    drawerTab: 'formula',
    sectionId: 'definiciones',
  },
  'residuos-til': {
    id: 'residuos-til',
    title: 'Residuos gráficos, polos múltiples y TIL',
    summary:
      'A partir de Y(s) = P(s)R(s), factoriza polos reales simples, complejos conjugados [(s+σ)² + ω²] y polos múltiples (s+p)^r para construir y(t) y verificar el Teorema del Valor Final.',
    latex: String.raw`Y(s) = P(s)R(s) \;\xrightarrow{\;\mathcal{L}^{-1}\;}\; y(t)`,
    sourceRef: 'RF-09 · RF-10 · RF-11',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'residuos-simples': {
    id: 'residuos-simples',
    title: 'Residuo gráfico para polos reales simples',
    summary:
      'Magnitud dada por el producto de distancias desde ceros dividido por distancias desde los demás polos (por K), con signo (−1)^r según r polos y ceros reales estrictamente a la derecha.',
    latex: String.raw`|R_i| = \frac{K \prod |p_i - z_j|}{\prod_{k \neq i} |p_i - p_k|}`,
    sourceRef: 'RF-10 · CT-02',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'residuos-complejos': {
    id: 'residuos-complejos',
    title: 'Residuos y fase para polos complejos conjugados',
    summary:
      'R_{PC} lleva factor 2 en el numerador y la distancia 2ω_d a s_2 en el denominador. La fase φ = ∑φ_z − ∑_{k≠1,2} φ_{p_k} excluye explícitamente a s_1 y s_2.',
    latex: String.raw`R_{PC} = \frac{2K\prod |s_1 - z_j|}{\prod_{k \neq 1} |s_1 - p_k|}, \quad \varphi = \sum\varphi_z - \sum_{k \neq 1,2}\varphi_{p_k}`,
    sourceRef: 'RF-10 · RF-11 · CT-03',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'residuos-multiples': {
    id: 'residuos-multiples',
    title: 'Polos reales múltiples (método analítico TP4)',
    summary:
      'Para un polo de multiplicidad r ≥ 2 se derivan los coeficientes A_{ir} mediante la fórmula de derivación de orden r − i y se antitransforman con t^{i-1}/(i-1)! · e^{-p_k t}.',
    latex: String.raw`A_{ir} = \frac{1}{(r-i)!}\left[\frac{d^{r-i}}{ds^{r-i}}(s+p_k)^r Y(s)\right]_{s=-p_k}`,
    sourceRef: 'RF-10 · CT-11',
    drawerTab: 'formula',
    sectionId: 'laplace-residuos',
  },
  'routh-hurwitz': {
    id: 'routh-hurwitz',
    title: 'Criterio de Estabilidad de Routh-Hurwitz',
    summary:
      'Evalúa condiciones necesarias de q(s) y construye la tabla desde s^n hasta s^0. La cantidad de cambios de signo en la 1.ª columna indica cuántos polos se ubican en el semiplano derecho.',
    latex: String.raw`\textcolor{#b45309}{q(s) = a_n s^n + a_{n-1}s^{n-1} + \dots + a_0 = 0}`,
    sourceRef: 'RF-12 · RF-13',
    drawerTab: 'formula',
    sectionId: 'routh-hurwitz',
  },
  'routh-caso-1': {
    id: 'routh-caso-1',
    title: 'Caso Especial 1 de Routh (cero inicial ε)',
    summary:
      'Si el primer elemento de una fila no nula es cero, se sustituye por ε > 0 y se evalúan los signos de la primera columna tomando el límite ε → 0⁺.',
    sourceRef: 'RF-14 · CT-07 (8a)',
    drawerTab: 'formula',
    sectionId: 'routh-hurwitz',
  },
  'routh-caso-2': {
    id: 'routh-caso-2',
    title: 'Caso Especial 2 de Routh (fila completa de ceros)',
    summary:
      'Se construye el polinomio auxiliar A(s) con la fila anterior y se deriva dA(s)/ds. Sin cambios de signo, raíces simples en ±jω dan marginalmente estable y raíces repetidas en ±jω son inestables (Ej. 8c).',
    latex: String.raw`A(s) = 0 \;\Longrightarrow\; \frac{dA(s)}{ds}`,
    sourceRef: 'RF-14 · SRS Sec. 2.3 · Sec. 7',
    drawerTab: 'alerts',
  },
  'rango-routh': {
    id: 'rango-routh',
    title: 'Rango analítico vs. conceptual (K > 0)',
    summary:
      'Distinguí siempre las cotas algebraicas obtenidas de la tabla frente a la condición física K > 0. Si ninguna K estabiliza el sistema, se informa la zona de mínima inestabilidad.',
    sourceRef: 'SRS Sec. 2.3 · RF-13 · CT-06',
    drawerTab: 'alerts',
  },
  'routh-desplazamiento': {
    id: 'routh-desplazamiento',
    title: 'Desplazamiento de eje (estabilidad relativa)',
    summary:
      'Al sustituir s = r − σ en q(s), los cambios de signo de la nueva tabla en r cuentan los polos ubicados entre −σ y 0; el resto queda a la izquierda de −σ.',
    latex: String.raw`s = r - \sigma`,
    sourceRef: 'RF-15 · CT-05',
    drawerTab: 'formula',
    sectionId: 'routh-hurwitz',
  },
  'lgr-7-reglas': {
    id: 'lgr-7-reglas',
    title: 'Las 7 Reglas del Lugar Geométrico de las Raíces',
    summary:
      'Describen el recorrido de los polos de lazo cerrado al variar K desde 0 a ∞: ramas, eje real, asíntotas/centroide, punto de ruptura, cruce jω, condición de ángulo/módulo y verificación por distancias.',
    latex: String.raw`\textcolor{#0e7490}{\sigma_a} = \frac{\sum \operatorname{Re}(p_i) - \sum \operatorname{Re}(z_j)}{n - m}`,
    sourceRef: 'RF-16 · RF-17 · RF-18 · RF-19 · RF-20',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'lgr-centroide': {
    id: 'lgr-centroide',
    title: 'Centroide σ_a y asíntotas del LGR (Regla 3)',
    summary:
      'Se calcula con coordenadas reales del plano s: (∑Re(p_i) − ∑Re(z_j))/(n − m). Los ángulos de las n − m asíntotas son ±180°(2k+1)/(n − m).',
    latex: String.raw`\sigma_a = \frac{\sum \operatorname{Re}(p_i) - \sum \operatorname{Re}(z_j)}{n - m}`,
    sourceRef: 'RF-16 · CT-08',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'lgr-ruptura': {
    id: 'lgr-ruptura',
    title: 'Punto de ruptura (Regla 4)',
    summary:
      'Se despeja K(s) desde 1 + G(s)H(s) = 0, se resuelve dK/ds = 0 y se aceptan únicamente raíces reales con K > 0.',
    latex: String.raw`\frac{dK}{ds} = 0, \qquad K(s_r) > 0`,
    sourceRef: 'RF-16 · CT-08',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'lgr-regla-5': {
    id: 'lgr-regla-5',
    title: 'Regla 5 del LGR: cruce con jω y puente con Routh',
    summary:
      'Para grado n ≥ 3 determina K_crit y los cruces ±jω_crit usando la tabla de Routh (Caso 2) y sustitución s = jω. En 2.º orden sin cruce se informa que no corresponde.',
    sourceRef: 'RF-17 · RF-14',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'lgr-regla-6-7': {
    id: 'lgr-regla-6-7',
    title: 'Reglas 6 y 7: punto de prueba s_1 y distancias',
    summary:
      'Un punto s_1 pertenece al LGR solo si ∑φ_z − ∑φ_p = ±180°(2k+1); entonces K se calcula por condición de módulo y se corrobora como ∏d_polos / ∏d_ceros.',
    sourceRef: 'RF-18 · RF-19 · CT-08',
    drawerTab: 'formula',
    sectionId: 'lgr-7-reglas',
  },
  'polos-desplazados': {
    id: 'polos-desplazados',
    title: 'Alerta: polos desplazados del origen',
    summary:
      'Cuando ningún polo de lazo abierto está en el origen, c = K + a_1 a_2 y por lo tanto ω_n² = c ≠ K (ω_n ≠ √K).',
    latex: String.raw`\omega_n^2 = c = K + a_1 a_2 \neq K`,
    sourceRef: 'SRS Sec. 2.3 · RF-21',
    drawerTab: 'alerts',
  },
  'tiempos-transitorios': {
    id: 'tiempos-transitorios',
    title: 'Parámetros dinámicos y respuesta transitoria',
    summary:
      'Determina ω_n, ζ, φ, ω_d y las métricas t_r, t_c, t_p, S_p y t_s referidas siempre al valor final real y(∞) = P(0), junto con el rango óptimo 0,4 < ζ < 0,8.',
    latex: String.raw`t_r = \frac{t_c}{2}, \qquad S_p = e^{-\frac{\zeta\pi}{\sqrt{1-\zeta^2}}}`,
    sourceRef: 'RF-21 · RF-22 · SRS Sec. 2.1',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'metricas-escalon': {
    id: 'metricas-escalon',
    title: 'Métricas temporales referidas a y(∞) = P(0)',
    summary:
      'Nunca se asume y(∞) = 1: t_c es el primer cruce por y(∞), t_r = t_c/2 (convención de cátedra SUP-01) y las bandas se centran en y(∞)·(1 ± x%).',
    latex: String.raw`y(\infty) = P(0), \qquad t_r = \frac{t_c}{2}`,
    sourceRef: 'SRS Sec. 2.1 · RF-22 · SUP-01',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'bandas-establecimiento': {
    id: 'bandas-establecimiento',
    title: 'Bandas de establecimiento (3T, 4T, 4,6T)',
    summary:
      'Con T = 1/(ζω_n), las bandas oficiales son t_{s5%}=3T, t_{s2%}=4T y t_{s1%}=4,6T. El campo configurable usa la fórmula logarítmica ln(x%)/(−ζω_n).',
    latex: String.raw`t_{s5\%}=3T, \quad t_{s2\%}=4T, \quad t_{s1\%}=4{,}6T`,
    sourceRef: 'SRS Sec. 2.1 · RF-22',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'banda-inviable': {
    id: 'banda-inviable',
    title: 'Alerta: inviabilidad de banda de establecimiento',
    summary:
      'Si S_p es menor que la banda evaluada (ej. ζ > 0,69 ⇒ S_p < 5%), la banda del 5% no es viable y se recomienda evaluar la banda del 2%.',
    sourceRef: 'SRS Sec. 2.3 · RF-21 · RF-22',
    drawerTab: 'alerts',
  },
  'polos-dominantes': {
    id: 'polos-dominantes',
    title: 'Criterio de Polos Dominantes (orden n > 2)',
    summary:
      'Se habilita la aproximación a 2.º orden solo si |Re(p_lejano)| / |Re(p_dominante)| ≥ 5 y no hay ceros cercanos (SUP-02). Sin dominancia se miden métricas numéricamente sobre y(t).',
    sourceRef: 'RF-23 · SUP-02',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'diseno-inverso': {
    id: 'diseno-inverso',
    title: 'Diseño inverso de ganancia K o realimentación H',
    summary:
      'Despeja rangos de ζ y K desde cotas de sobrepico S_p, mapea tramos de polos en el plano s o impone P(0) = 1 para error estacionario nulo.',
    latex: String.raw`a = \frac{\pi^2}{[\ln(S_p)]^2}, \qquad \zeta = \sqrt{\frac{1}{a+1}}`,
    sourceRef: 'RF-24 · CT-10 · CT-12',
    drawerTab: 'formula',
    sectionId: 'respuesta-transitoria',
  },
  'modo-integrador': {
    id: 'modo-integrador',
    title: 'Modo Integrador (flujo continuo TP8)',
    summary:
      'Conecta en una sola pantalla Bloques, Radiografía, Routh, las 7 Reglas del LGR, Respuesta Transitoria y Diseño Inverso sobre un mismo ejercicio.',
    sourceRef: 'RF-25 · CT-10',
    drawerTab: 'map',
  },
  'estrategias-control': {
    id: 'estrategias-control',
    title: 'Estrategias de control ON/OFF, P, PI, PD y PID',
    summary:
      'Relaciona P% = 100/K_p, tiempo integral T_i y anticipo derivativo T_d sobre la planta térmica estándar, mostrando su efecto lineal en el mini plano s (excepto ON/OFF no lineal).',
    latex: String.raw`C(s) = \textcolor{#2563eb}{K_p}\left(1 + \frac{1}{T_i s} + T_d s\right)`,
    sourceRef: 'RF-26 · RF-27',
    drawerTab: 'formula',
    sectionId: 'estrategias-control',
  },
  'escenarios-fisicos': {
    id: 'escenarios-fisicos',
    title: 'Escenarios físicos e industriales y transferencia',
    summary:
      'Simula plantas físicas animadas (AC Convencional vs. Inverter, brazo robótico, soldadura, explorador, intercambiador, cinta) y permite abrir cualquier planta lineal en el Modo Académico.',
    sourceRef: 'RF-28 · RF-29 · RF-30',
    drawerTab: 'map',
  },
  'convencion-colores': {
    id: 'convencion-colores',
    title: 'Código de colores y símbolos semánticos',
    summary:
      'Triángulo rojo (△) para polos, etiqueta púrpura para ±jω, círculo naranja (○) para ceros, cruz negra (×) para 1/s en origen, celeste punteado para vectores y rojo punteado para asíntotas.',
    sourceRef: 'SRS Sec. 2.2 · RF-05',
    drawerTab: 'formula',
    sectionId: 'convenciones-visuales',
  },
};

export function getHelpTopic(topicId: string): HelpTopic | undefined {
  if (!topicId || !Object.prototype.hasOwnProperty.call(HELP_TOPICS, topicId)) {
    return undefined;
  }
  return HELP_TOPICS[topicId];
}
