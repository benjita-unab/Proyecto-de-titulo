# ADR-03: Estrategia de Respaldo Local ante Fallas (Catálogo Precalculado + JSON vs. SQLite Relacional)

- **Estado:** Aceptada (con continuidad evolutiva en `DT-07`)
- **Fecha:** 29 de noviembre – 2 de diciembre de 2026
- **Requerimientos relacionados:** `RF-11`, `RF-14`, `RNF-03` (tolerancia a fallos 100 %)

## Contexto

Originalmente se proyectó mantener una réplica local completa en motor SQLite (`DatabaseManagerService`). Sin embargo, durante el Sprint 3 la prioridad crítica fue migrar el esquema real de Supabase, importar los 539 paraderos oficiales DTPR (1,74 millones de filas en `stop_times.txt`) y garantizar continuidad inmediata en Telegram si Supabase o la red fallan al compartir ubicación.

## Alternativas Evaluadas

1. **Alternativa A (Elegida para MVP Hito 3):** Catálogo determinista precalculado en memoria (`hitos-precalculados-quilpue.ts` con coordenadas verificadas DTPR de los 8 hitos principales de Quilpué) + snapshot JSON local (`movitech_backup.sqlite.json`), difiriendo el motor SQLite relacional completo a Trabajo Futuro.
2. **Alternativa B (Diferida):** Implementar sincronización bidireccional completa hacia un motor SQLite relacional (`better-sqlite3` / `sqlite3`) dentro del plazo del Sprint 3.

## Matriz de Decisión Ponderada (escala 1 a 5)

| Criterio (derivado de requerimientos) | Peso | Alt. A: Precalculado + JSON (Elegida) | Alt. B: SQLite relacional completo | Evidencia que sustenta el puntaje |
|---|---:|---:|---:|---|
| Continuidad ante caída de Supabase en el MVP (`RNF-03`) | 35 % | **4** | 5 | Verificado en `telegram.service.spec.ts`: 5/5 hitos responden con paradero y bajada real si Supabase falla. |
| Viabilidad en plazo y menor riesgo de despliegue (`R-02`) | 35 % | **5** | 2 | Cero compilación nativa C++ en contenedores Railway/Render; 0 fallos de despliegue. |
| Cobertura de consultas offline complejas | 30 % | **3** | 5 | Cubre hitos clave de Quilpué, pero no consultas arbitrarias de toda la región sin red. |
| **Puntaje ponderado** | **100 %** | **4,05** | **3,95** | — |

## Decisión y Consecuencias

- **Decisión:** Adoptar el respaldo determinista precalculado (`hitos-precalculados-quilpue.ts`) para garantizar respuesta inmediata en el MVP y registrar explícitamente la integración de motor SQLite + sincronización periódica como deuda técnica de prioridad baja (`DT-07`).
- **Consecuencias positivas:** Despliegue liviano en Railway/Render, 100 % de pruebas de contingencia aprobadas y cero dependencias binarias nativas.
- **Consecuencias / compromisos:** El snapshot legacy `movitech_backup.sqlite.json` requiere limpieza y sincronización automática en una iteración futura (`DT-07`).
