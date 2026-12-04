# A6 · Reportes de Seguridad y Eficiencia (Calidad No Funcional)

> **Artefacto:** A6 (Criterio 4 de la rúbrica — Hito 3, INSW422)  
> **Fecha de verificación:** 3–4 de diciembre de 2026 · **Escenarios de referencia:** [`docs/requerimientos.md`](../requerimientos.md) (`RNF-01` a `RNF-04`)

---

## Comparación Cara a Cara: Escenarios Pedidos (A2) vs. Resultados Medidos (A6)

| Escenario (A2) | Medida pedida | Resultado medido (03–04 dic 2026) | Estado | Evidencia |
|---|---|---|---|---|
| **RNF-01 · Eficiencia** | `P95 ≤ 500 ms` en integración y `≤ 1,5 s` en sistema (≥ 95 % de consultas) | Sistema 20 escenarios: **`P95 = 175,59 ms`** (prom `48,47 ms`); Integración ubicación 50 req: **`~14 ms/req`**; Flujo comparativo 15 ciclos: **Paso 1 `P95 = 312–337 ms`**, **Paso 2 `P95 = 193–432 ms`**; Fallback IA 30 req: **`P95 = 10–13 ms`**. *(Limitación declarada: sin prueba de carga concurrente multi-usuario con k6/JMeter, `DT-02`)* | **Cumple en pruebas actuales; carga concurrente en `DT-02`** | [`reporte-eficiencia.md`](reporte-eficiencia.md) |
| **RNF-02 · Seguridad** | 100 % entradas inválidas denegadas (`HTTP 400`), webhook protegido por token, CORS restringible, 0 secretos en Git y vulnerabilidades gestionadas | `100 %` coordenadas inválidas/fuera de Chile rechazadas con `HTTP 400`; `validateSecretToken` validado (`5/5` casos); `0` secretos en Git (`.env` en `.gitignore`); **`npm audit --omit=dev`** reportó **7 vulnerabilidades transitivas** (`1` crítica `proxy-addr`, `5` altas `body-parser`/`follow-redirects`/`multer`/`undici`, `1` moderada `qs`), todas corregibles con `npm audit fix` sin breaking changes. | **Parcial (hallazgos `npm audit` documentados con plan `DT-02`)** | [`reporte-seguridad.md`](reporte-seguridad.md) |
| **RNF-03 · Fiabilidad** | Conmutación automática en `< 1 s` ante `503`/timeout de IA o fallo de Supabase, 0 trazas técnicas visibles | **100 %** fallas simuladas conmutadas (`503` → NLP local en **`197 ms`**; fallback GPS precalculado verificado en 5 hitos); **0 %** de códigos `503`/`Error:` visibles al usuario. | **Cumple** | [`hu6-pipeline-ia.integration-spec.ts`](../../backend/test/integration/hu6-pipeline-ia.integration-spec.ts), `telegram.service.spec.ts` |
| **RNF-04 · Usabilidad** | Flujo en `≤ 4` toques sin escribir, mensajes breves y sin vistas previas ruidosas | Diseño en **2–3 toques**, opción más conveniente económico/físico, botón `🚌 Ver otras líneas` / `📖 Ver más detalles` y `link_preview_options: { is_disabled: true }`. Pendiente cronometraje real en celular (`DT-01`). | **Parcial (pendiente medición celular)** | [`telegram-formatter.service.spec.ts`](../../backend/src/formatter/telegram-formatter.service.spec.ts) |
