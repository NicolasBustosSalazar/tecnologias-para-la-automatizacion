# Especificación de Requerimientos de Software (SRS) — Plantilla IEEE 830

**Proyecto:** <Nombre del proyecto>
**Versión:** 0.1.0-draft
**Fecha:** AAAA-MM-DD
**Estado:** Borrador | Aprobado

## Historial de revisiones

| Versión | Fecha | Autor | Descripción del cambio |
| :--- | :--- | :--- | :--- |
| 0.1.0-draft | AAAA-MM-DD | <Autor> | Creación inicial. |

---

## 1. Introducción
### 1.1 Propósito
<Objetivo del documento y audiencia.>

### 1.2 Alcance
<Features y módulos incluidos en el alcance actual (`Feature > Módulo > Funcionalidad`).>

### 1.3 Definiciones, acrónimos y convenciones de dominio
<Términos técnicos, notación matemática o reglas de negocio obligatorias.>

### 1.4 Fuera de alcance y exclusiones explícitas
<Qué NO se construye en esta versión.>

### 1.5 Referencias
<Documentos normativos, ADRs, normativa legal, bibliografía.>

---

## 2. Descripción general
### 2.1 Perspectiva del producto y usuarios
<Actores, roles, contexto operativo.>

### 2.2 Restricciones, supuestos y dependencias
| ID | Tipo (Restricción / Supuesto / Dependencia) | Descripción | Impacto | Estado (Confirmado / Inferido) |
| :--- | :--- | :--- | :--- | :--- |
| `SUP-01` | Supuesto | <Descripción> | `RF-XX` | Inferido |

---

## 3. Requisitos específicos
### 3.1 Requisitos Funcionales (RF)

#### `RF-01` <Título>
- **Feature / Módulo:** `<feature>` / `<modulo>`
- **Prioridad:** Alta | Media | Baja
- **Estado:** Confirmado | Inferido
- **Descripción:** <Comportamiento verificable del sistema.>
- **Criterios de aceptación:**
  - <Criterio medible 1>
  - <Criterio medible 2>

### 3.2 Requisitos No Funcionales (RNF)

#### `RNF-01` <Título>
- **Categoría:** Rendimiento | Precisión | Seguridad | Usabilidad | Mantenibilidad | Disponibilidad
- **Prioridad:** Alta | Media | Baja
- **Criterio medible:** <Métrica objetiva y método de verificación.>

---

## 4. Modelo de datos y contratos
<Referencia a `docs/diseno/modelo-de-datos-y-contratos-internos.md` o resumen de entidades, invariantes y contratos de entrada/salida.>

---

## 5. Apéndices y casos testigo
<Tablas de referencia, casos de prueba de dominio, fórmulas o glosario.>

---

## 6. Matriz de trazabilidad
<Referencia a `docs/pruebas/matriz-trazabilidad.md` mapeando `RF/RNF -> Caso de Uso -> Caso de Prueba -> Test automatizado`.>
