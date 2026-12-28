# Definition of Done (DoD) — Módulo `<modulo>`

**Feature:** `<feature>`
**Rama:** `feature/<feature>-<modulo>`
**Requisitos:** `RF-XX`, `RNF-XX`

## DoD Base (obligatorio en todo módulo — Reglas Globales Sección 10)
- [ ] Todos los casos de prueba definidos (positivos y negativos) implementados y pasando.
- [ ] `lint` en verde (evidencia pegada en reporte de pausa).
- [ ] `typecheck` en verde (evidencia pegada en reporte de pausa).
- [ ] Suite de `tests` en verde (incluyendo 100% de cobertura en `src/core/math/` cuando aplique, `RNF-06`).
- [ ] `build` de producción en verde.
- [ ] Sin secretos, claves ni credenciales en código ni en historial.
- [ ] Todos los criterios de aceptación de los RF asignados cubiertos.
- [ ] `docs/STATUS.md`, `docs/pruebas/matriz-trazabilidad.md` y `CHANGELOG.md` actualizados.
- [ ] Diff completo autorrevisado (sin cambios fuera de alcance, código muerto ni casos borde sin cubrir).

## Criterios específicos del módulo
- [ ] <Criterio específico 1 vinculado a RF/RNF>
- [ ] <Criterio específico 2 vinculado a RF/RNF>

## Pasos de verificación manual
1. <Paso reproducible 1 y resultado visual/numérico esperado.>
2. <Paso reproducible 2 y resultado visual/numérico esperado.>
