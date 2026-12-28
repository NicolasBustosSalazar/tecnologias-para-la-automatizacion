# ADR-002: Motor Gráfico en SVG Reactivo, Editor Nodal y Renderizado Matemático

- **Estado:** Aceptado (`APROBADO: diseño` — 2026-12-27; inmutable conforme a `/nuevo-adr`)
- **Fecha:** 2026-12-27
- **Requisitos relacionados:** `RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RF-06`, `RF-11`, `RF-16`–`RF-20`, `RF-28`, `RF-29`, `RNF-01`, `RNF-03`, `RNF-04`, Sección 2.2 de `docs/SRS.md`

---

## 1. Contexto

La plataforma exige:

1. Fidelidad visual estricta con las diapositivas de cátedra (`docs/SRS.md` Sección 2.2): polos como triángulos rojos ($\triangle$), ceros como círculos naranja ($\circ$), entrada escalón como cruz negra ($\times$), vectores celestes punteados, asíntotas rojas punteadas, arcos angulares $\varphi$ y leyendas fijas.
2. Construcción animada y reversible capa por capa en el Lugar de las Raíces (`RF-16`), trazado animado de $y(t)$ (`RF-11`) y desplazamiento continuo de polos al mover $K$ en $< 150\text{ ms}$ (`RF-20`, `RNF-01`).
3. Editor visual de diagramas de bloques (`RF-06`) y animaciones físicas de plantas industriales (`RF-28`, `RF-29`).
4. Exportación directa de gráficos a SVG/PNG (`RF-02`) y estética sobria estilo Material Design 3 / Google Workspace (`RNF-03`).

---

## 2. Alternativas consideradas

### Opción A: SVG reactivo en React + `d3-scale`, `@xyflow/react`, `KaTeX` y Tailwind CSS (Recomendada)
- **Pros:** Control exacto sobre símbolos, colores y arcos angulares de la cátedra (`2.2`); capas reversibles declarativas por paso (`stepIndex`); exportación vectorial SVG nativa sin librerías adicionales; unificación visual con animaciones físicas (`RF-28`, `RF-29`); bundle liviano con alta fluidez en sliders (`RNF-01`).
- **Contras:** Exige construir y mantener componentes base de plano cartesiano (`SPlaneChart`, `TimeResponseChart`) con ejes, grilla, zoom/pan y leyendas.

### Opción B: Librerías de gráficos de alto nivel (Plotly.js / Apache ECharts)
- **Pros:** Zoom, pan y ejes listos de fábrica.
- **Contras:** Tamaño de bundle elevado; alta fricción para dibujar elementos pedagógicos específicos (arcos $\varphi$, flechas sobre ramas del LGR, símbolos personalizados $\triangle$/$\circ$/$\times$, capas reversibles); imposibilidad de reutilizar el mismo modelo para las animaciones físicas de `RF-28` y `RF-29`.

---

## 3. Decisión

Se adopta la **Opción A** con el siguiente conjunto de tecnologías de presentación:

1. **Gráficos científicos y animaciones físicas:** **SVG reactivo en React + `d3-scale`** (únicamente utilidades de escalas lineales y *ticks* de D3, sin manipulación imperativa del DOM).
   * Los gráficos del plano $s$, respuesta temporal $y(t)$ y plantas físicas (`RF-28`, `RF-29`) se construyen como componentes React declarativos sobre `<svg>` con capas conmutables por paso (`stepIndex`), garantizando reversibilidad limpia (`RF-16`).
   * Las animaciones de trazado de $y(t)$ y simulaciones en tiempo real usan `requestAnimationFrame` sobre estado numérico precomputado o paso RK4.
   * La exportación a SVG (`RF-02`) serializa directamente el nodo `<svg>` con estilos embebidos; la exportación a PNG rasteriza ese SVG en un `<canvas>` temporal en memoria.
2. **Editor de diagramas de bloques (`RF-06`):** **`@xyflow/react`** con nodos personalizados (Bloque $G_i/H_i/K$, Punto de Suma, Bifurcación, Entrada $R(s)$, Salida $Y(s)$, Perturbación $N(s)$).
3. **Renderizado matemático (`2.2`, `RNF-03`):** **`KaTeX`** en modo seguro (`trust: false`, `strict: "warn"`) utilizando `\textcolor{#hex}{...}` para aplicar el código de colores semántico unificado de la Sección 2.2 y envoltorios interactivos para tooltips (`SEC-02`).
4. **Estilos y UI (`RNF-03`, `RNF-04`):** CSS modular / Tailwind CSS con tokens de diseño propios basados en Material Design 3 (superficies neutras, tipografía *Inter*, alto contraste y grilla responsiva $\ge 768\text{ px}$).

---

## 4. Consecuencias

- **Positivas:** Control absoluto sobre cada píxel y color de la cátedra; exportación vectorial nativa sin dependencias externas; bundle liviano y excelente rendimiento en sliders (`RNF-01`).
- **Negativas:** Requiere diseñar, implementar y testear componentes gráficos reutilizables de plano complejo y temporal.
- **Deuda asumida y mitigación:** Centralizar `SPlaneChart` y `TimeResponseChart` en `src/components/charts/` para evitar duplicación (DRY) y reutilizarlos de manera consistente en todos los módulos (`RF-10`, `RF-16`, `RF-20`, `RF-22`, `RF-27`, `RF-29`).

---

## 5. Fuentes consultadas

- **Estado actual: No verificado.** Las versiones exactas, licencias y documentación oficial de `d3-scale`, `@xyflow/react`, `katex` y `tailwindcss` se verificarán contra la documentación oficial y se fijarán en `package.json` durante el Módulo 0 (andamiaje).
- Referencia de dominio: `docs/SRS.md` (`v1.0.0`, Sección 2.2, aprobado el 2026-12-27) y `docs/diseno/seguridad-y-amenazas.md` (`v1.0.0`, `SEC-02`).
