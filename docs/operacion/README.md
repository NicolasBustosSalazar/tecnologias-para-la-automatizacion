# Documentación de Operación (`docs/operacion/`)

Esta carpeta aloja la documentación operativa del sistema (Reglas Globales Secciones 4 y 12), vigente desde el release `v0.2.0`:

- **Manual de usuario:** [manual-de-usuario.md](manual-de-usuario.md) — Guía operativa del núcleo y del Modo Académico completo (`v0.2.0`: `RF-01`..`RF-25`, `RF-31`), catálogo de 12 presets, ingreso directo con política `SUP-03`, Radiografía del Sistema, 6 módulos académicos, ayuda contextual y exportación/importación `.ctrlproj`.
- **Runbook de despliegue, humo y rollback:** [runbook-despliegue-y-rollback.md](runbook-despliegue-y-rollback.md) — Entornos (local, staging subpath y producción GitHub Pages), checklist de release, prueba de humo obligatoria (`8` flujos), rollback seguro sin reescritura de historial y procedimiento de hotfix.
- **Respaldo y recuperación:** Al no existir base de datos remota (`docs/SRS.md` Sección 1.4), el respaldo del usuario se realiza mediante exportación de archivos `.ctrlproj` (`RF-02`) y el respaldo de código mediante `origin/main` y tags anotados `vX.Y.Z`.
