# ADR-01: Rol de la Inteligencia Artificial (Gemini) vs. Respuesta Determinista desde Supabase

- **Estado:** Aceptada
- **Fecha:** 18 de octubre – 1 de diciembre de 2026
- **Requerimientos relacionados:** `RF-11`, `RF-13`, `RNF-01` (`P95 ≤ 1,5 s`), `RNF-03` (conmutación `< 1 s`)

## Contexto

En las pruebas de estrés del Sprint 2 y el corte inicial del 27 de noviembre de 2026, depender de Gemini para interpretar y redactar cada consulta del chat provocó errores `HTTP 503` por saturación de cuota externa y demoras superiores a `5.000–10.000 ms` (3 de 4 pruebas E2E fallaron por timeout, riesgo `R-07`). Además, los modelos generativos mostraron baja exactitud sin respaldo de datos oficiales (solo `1/10` completas en Gemini en la línea base).

## Alternativas Evaluadas

1. **Alternativa A (Elegida):** IA restringida a extracción/apoyo con presupuesto estricto de tiempo + flujo guiado determinista respaldado por Supabase y `NlpService` (Respaldo Nivel 1).
2. **Alternativa B (Descartada):** IA (Gemini) como intérprete obligatorio en tiempo real para todas las consultas del usuario.

## Matriz de Decisión Ponderada (escala 1 a 5)

| Criterio (derivado de requerimientos) | Peso | Alt. A: Extracción + Determinista (Elegida) | Alt. B: IA en tiempo real | Evidencia que sustenta el puntaje |
|---|---:|---:|---:|---|
| Cumplimiento de latencia `P95 ≤ 1,5 s` (`RNF-01`) | 35 % | **5** | 2 | Integración en vivo: `P95 = 312–432 ms`; Respaldo Nivel 1 `P95 = 13 ms` vs. `> 10 s` bajo saturación Gemini. |
| Fiabilidad ante cuotas/caídas `503` (`RNF-03`) | 30 % | **5** | 1 | Conmutación automática en `197 ms` y 0 trazas técnicas en `hu6-pipeline-ia.integration-spec.ts`. |
| Cero alucinaciones en líneas/paraderos (`RF-15`, L1–L4) | 25 % | **5** | 3 | Solo entrega datos con `verificado = true` y `fuente_url` desde Supabase (539 paraderos DTPR). |
| Flexibilidad ante texto libre coloquial (`RF-01`) | 10 % | **3** | 5 | `NlpService` cubre modismos chilenos principales y los botones eliminan la necesidad de redactar. |
| **Puntaje ponderado** | **100 %** | **4,80** | **2,25** | — |

## Decisión y Consecuencias

- **Decisión:** El flujo principal de Telegram opera de manera determinista mediante botones, `ComparativeFlowService`, `HaversineService` y Supabase; Gemini opera con presupuesto acotado solo para texto libre/extracción y conmuta en `< 1 s` a `NlpService` ante fallos.
- **Consecuencias positivas:** `5/5` E2E sin timeouts, `P95 ≤ 432 ms`, 0 alucinaciones de recorridos.
- **Consecuencias / compromisos:** Los modismos muy inusuales en texto libre dependen de ampliar reglas NLP o de la disponibilidad eventual de Gemini/OpenRouter (`DT-04`).
