# Plan de Implementación — Feature `<feature>`

**Fecha:** AAAA-MM-DD
**Estado:** Borrador pendiente de aprobación (`APROBADO: plan <feature>`)
**Requisitos cubiertos:** `RF-XX`..`RF-YY`, `RNF-XX`
**Referencias:** `docs/SRS.md` (`vX.Y.Z`), `docs/adr/ADR-XXX.md`

---

## 1. Descomposición (`Feature > Módulo > Funcionalidad`)

| Orden | Módulo | Rama | Funcionalidades (ID y RF) | Depende de |
| :--- | :--- | :--- | :--- | :--- |
| 0 | `<modulo-0>` | `feature/<feature>-<modulo-0>` | `F-00` (`RNF-XX`) | Ninguna |
| 1 | `<modulo-1>` | `feature/<feature>-<modulo-1>` | `F-01` (`RF-XX`) | Módulo 0 |

---

## 2. Detalle por módulo

### Módulo X: `<nombre-modulo>`
- **Rama:** `feature/<feature>-<nombre-modulo>`
- **Archivos previstos:**
  - `src/...`
  - `tests/...`
- **Alcance incluido:**
  - `F-XX` (`RF-XX`): <Descripción concreta>
- **Explícitamente NO incluido (fuera de alcance del módulo):**
  - <Lista de elementos que pertenecen a otros módulos>
- **Casos de prueba derivados de criterios de aceptación:**

| ID Caso | Funcionalidad / RF | Tipo (Unitario / Integración / E2E) | Escenario (Positivo / Negativo) | Resultado esperado |
| :--- | :--- | :--- | :--- | :--- |
| `TC-XX-01` | `F-XX` (`RF-XX`) | Unitario | Positivo: ... | ... |
| `TC-XX-02` | `F-XX` (`RF-XX`) | Unitario | Negativo: ... | ... |

- **Definition of Done (DoD):** Ver `docs/templates/dod-modulo.md` + criterios específicos y pasos de verificación manual.

---

## 3. Riesgos, dependencias externas, costos y credenciales
- **Dependencias nuevas propuestas:** <Nombre, justificación, licencia, mantenimiento>.
- **Riesgos y mitigaciones:** <Detalle>.
- **Costos / servicios externos:** <Ninguno o detalle>.
- **Credenciales necesarias:** <Si aplica, indicar qué variables debe cargar el usuario en `.env.local`; nunca pedir valores>.
