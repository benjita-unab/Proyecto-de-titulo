# A5 · Plan de Pruebas y Evidencia de Ejecución

> **Artefacto:** A5 (Criterios 3a y 3b de la rúbrica — Hito 3, INSW422)  
> **Fecha de re-ejecución:** 3–4 de diciembre de 2026 · **Rama:** `main` · **Commit:** `bf6d0f38` (+ 2 regresiones UX del 04-12-2026)

---

## 1. Plan de Pruebas (Alcance, Herramientas y Criterios de Entrada / Salida)

- **Alcance:** Verificación del MVP de MoviTech (Backend NestJS, Bot de Telegram, Motor geoespacial Haversine, Catálogo oficial DTPR/Moovit en Supabase, Respaldo local y Bus MQTT) cubriendo **HU #7, HU #8, HU #9 y HU #10** más regresión de Sprints 1 y 2.
- **Herramientas:** `Jest` (unitarias y cobertura de código), `Supertest` (integración HTTP y E2E), `ts-node` (scripts de sistema con exportación CSV y contraste Vincenty WGS-84), `npm audit` (seguridad de dependencias) y protocolos manuales UAT en `backend/docs/acceptance/`.
- **Criterios de entrada:** `npm run build` con 0 errores TypeScript; esquema de Supabase migrado (`migrar-verificacion-fuentes.sql`) y cargado con datos oficiales DTPR/Moovit (`importar-gtfs-dtpr.ts`, `corregir-lineas-moovit.ts`).
- **Criterios de salida:** 100 % de pruebas unitarias aprobadas; ≥ 90 % de pruebas de integración y E2E con **P95 ≤ 500 ms** y 0 timeouts; error geodésico < 10 m en ≥ 85 % de 20 escenarios de sistema con **P95 ≤ 1,5 s**; 0 defectos críticos abiertos; toda prueba no ejecutada justificada en `docs/riesgos.md`.

### Cumplimiento del Plan (Casos Planificados vs. Ejecutados)

| Nivel | Planificados | Ejecutados | Aprobados | No ejecutados y motivo (Deuda técnica) |
|---|---:|---:|---:|---|
| Unitaria (`src/` + `test/unit/`) | 205 | **205** | **205 (100 %)** | — *(166 en `src/` + 39 en `test/unit/`)* |
| Integración (Supertest + Supabase) | 18 | **18** | **18 (100 %)** | — |
| End-to-End (E2E HTTP) | 5 | **5** | **5 (100 %)** | — |
| Sistema automatizado (geográfico + scripts) | 65 | **65** | **65 (100 % técnico)** | — *(20 geográficos + 15 comparativo + 30 prompts IA)* |
| Sistema manual móvil / documental (HU #7, HU #9) | 55 | 0 | 0 | 25 recorridos en Telegram móvil + 30 respuestas IA con fuente fechada (`DT-01`) |
| Aceptación UAT (HU #7, #8, #10) | 12 | 0 | 0 | 9 consultas `C1–C9`, 3 corridas cronometradas y terreno peatonal (`DT-01`, `DT-03`) |
| **Total automatizado** | **293** | **293** | **293 (100 %)** | **Automatizado 100 % cumplido; manuales declarados en `DT-01`** |

---

## 2. Casos Negativos y de Borde Documentados

| Campo | Caso Negativo 1 (`CP-08-02`) | Caso Negativo 2 (`CP-06-02`) | Caso Negativo 3 (`CP-07-02`) |
|---|---|---|---|
| **ID** | `CP-08-02` | `CP-06-02` | `CP-07-02` |
| **Requerimiento y HU** | `RF-15`, `RNF-02` · HU #8 | `RF-11`, `RNF-03` · HU #6 | `RF-14`, `RNF-04` · HU #7 |
| **Tipo** | Negativo (seguridad / validación) | Negativo (tolerancia a fallos) | Borde (ausencia de GPS) |
| **Precondición** | Servidor NestJS en ejecución conectado a Supabase | Mock de Axios forzado a error `HTTP 503 Service Unavailable` | Usuario en paso 2 sin compartir ubicación GPS |
| **Pasos** | 1) Enviar `POST /api/chat/location` con `{ latitude: 999, longitude: -71.4425 }` y con Nueva York (`40.71, -74.00`). | 1) Enviar `POST /api/chat` con `"quiero ir al Hospital de Quilpué"` mientras Gemini retorna `503`. | 1) Seleccionar destino → `Microbús` → tocar `📋 Ver sin ubicación`. |
| **Resultado esperado** | Rechazo inmediato con `HTTP 400` y mensaje `"Coordenadas geográficas inválidas"`. | Conmutación en `< 1 s` a Respaldo Nivel 1 (`NlpService`), respuesta útil sin exponer `"503"` ni `"Error:"`. | Entrega líneas verificadas generales + invitación con botón `📍 Compartir mi ubicación`. |
| **Resultado obtenido** | **Aprobado** (`12 ms` y `7 ms`) el 03-12-2026 | **Aprobado** (`197 ms`; 30 consultas `P95 = 13 ms`) el 03-12-2026 | **Aprobado** en `telegram.service.spec.ts` el 04-12-2026 |
| **Evidencia** | [`hu3-ubicacion.integration-spec.ts`](../../backend/test/integration/hu3-ubicacion.integration-spec.ts) | [`hu6-pipeline-ia.integration-spec.ts`](../../backend/test/integration/hu6-pipeline-ia.integration-spec.ts) | [`telegram.service.spec.ts`](../../backend/src/telegram/telegram.service.spec.ts) |

---

## 3. Registro de Defectos Encontrados y Corregidos

| ID | Defecto detectado durante las pruebas | Severidad | Corrección (PR / Commit) | Verificación |
|---|---|---|---|---|
| **D-01** | 3 de 4 pruebas E2E (`chat-horarios.e2e-spec.ts`) fallaron por timeout de 5 s al iterar modelos Gemini inexistentes (`gemini-3.5-*`, `3.6-*`). | Crítica | PR #32 (`866313a9` / `a0674446`) | E2E `5/5 PASS` (0 timeouts) el 03-12-2026 |
| **D-02** | `hu3-resultados-sistema.csv` marcaba `0/20 evaluables` por ausencia de paraderos verificados y columna `verificado` en `servicio_radiotaxi`. | Crítica | `05f83c14` + PR #32 (`a0674446`) | `20/20 evaluables`, `95 % < 10 m`, `P95 = 175,59 ms` |
| **D-03** | Haversine recomendaba 32 paraderos de Quilpué en sentido contrario (hacia Viña del Mar) y confundía `107`/`111` con `107D`/`111D` por `includes()`. | Alta | PR #32 (`866313a9`) | 39 paraderos sentido único Hospital CAE + `exactLineRegex` en `haversine.service.spec.ts` (18/18) |
| **D-04** | CORS inválido (`origin: '*'` con `credentials: true`), desfase horario UTC y límite fijo de 4 km en GPS. | Alta | PR #32 (`866313a9`) | CORS por `CORS_ORIGINS`, zona `America/Santiago` y radio 30 km Marga Marga |
| **D-05** | Coordenadas inexactas de hitos (Mall Plaza del Sol, Estación Quilpué, confusión Estación El Belloto vs. Belloto Sur) y re-solicitud de GPS. | Alta | `a6768c52` | Coordenadas DTPR auditadas + flujo de 3 modalidades sin volver a pedir GPS |
| **D-06** | En respuestas de Microbús el paradero de subida se imprimía dos veces seguidas, faltaba tarifa adulto mayor, el mensaje era extenso y Google Maps mostraba vista previa en inglés. | Media | Ajuste 04-12-2026 (`telegram-formatter.service.ts`, `telegram.service.ts`) | `formatUniqueStopLocation`, `Tarifa Adulto Mayor 50 %`, botón `🚌 Ver otras líneas`, `link_preview_options: { is_disabled: true }` (`166/166 PASS`) |
| **D-07** | Snapshot JSON local legacy (`movitech_backup.sqlite.json`) genera traza de parseo al iniciar `DatabaseManagerService`. | Baja | Documentado en `DT-07` | Sin impacto en producción (opera sobre Supabase + `hitos-precalculados-quilpue.ts`) |

---

## 4. Informe Interpretativo de Resultados (Qué se probó, Resultado y Qué significa)

| Tipo | Qué se probó | Resultado (03–04 dic 2026) | Qué significa y decisión tomada |
|---|---|---|---|
| **Unitaria** | Lógica de negocio en NestJS (`telegram`, `geo`, `rutas`, `colectivos`, `nlp`, `comparative-flow`, `formatter`, `horarios`, `taxis`, `gemini`, `mqtt`) con Jest. | **205 / 205 aprobadas (100 %)**; cobertura promedio de **~80 % de líneas en lógica central** (`colectivos 93,2 %`, `nlp 89,9 %`, `rutas 87,8 %`, `telegram 80,9 %`, `comparative-flow 80,2 %`, `geo 77,6 %`) y `51,03 %` global al incluir scripts CLI de carga única (`src/scripts/`). | La lógica central cumple el umbral ≥ 70 %. La porción sin cubrir corresponde a scripts puntuales de importación y a `cron-sync` / `database-manager` (SQLite diferido), registrados como `DT-07`. |
| **Integración** | Endpoints reales `/api/chat`, `/api/chat/comparative`, `/api/chat/location`, Supabase en vivo, fallbacks de IA y MQTT con Supertest. | **18 / 18 aprobadas (100 %)**; Paso 1 `P95 = 312 ms`, Paso 2 `P95 = 432 ms`, Ubicación `50 req / 698 ms`, Fallback IA `P95 = 13 ms` (conmutación `503` en `197 ms`). | Todos los contratos HTTP y la persistencia real en Supabase cumplen holgadamente `P95 ≤ 500 ms` y tolerancia a fallos `< 1 s`. |
| **End-to-End** | Flujo completo HTTP de horarios (`EN_SERVICIO` / `FUERA_DE_HORARIO` 03:30), línea específica y rutas al Hospital contra Supabase. | **5 / 5 aprobadas (100 %)** en `12,7–19,1 s`, **0 timeouts**. | Confirma resolución definitiva de `D-01` (`R-07`) y funcionamiento correcto de horarios oficiales DTPR en `America/Santiago`. |
| **Sistema** | 20 coordenadas reales de Marga Marga contrastadas contra fórmula elipsoidal Vincenty (WGS-84) + 7 hitos urbanos auditados en vivo. | **20 / 20 evaluables**, **95 % < 10 m** (19/20), **Maps 100 %**, **`P95 = 175,59 ms`**. | Supera las metas (`≥ 85 %`, `≥ 90 %`, `≤ 1.500 ms`). El único caso > 10 m (Colliguay rural a 9,2 km, error `20,08 m`) se explica por el modelo esférico vs. elipsoidal y no altera la parada elegida. |
| **Aceptación** | Protocolos individuales en celular y terreno (`HU #7`, `HU #8`, `HU #9`, `HU #10`). | **Pendiente ejecución manual** (`0/9` consultas `C1–C9`, `0/3` corridas en celular). | Impide declarar cerrados OE1/OE3/OE4 empíricamente; queda priorizado como deuda crítica **`DT-01`** y **`DT-03`**. |

---

## 5. Enlaces a Reportes Generados por Herramientas

- [Reporte detallado de cobertura Jest y consolas fechadas](reporte-cobertura-y-ejecucion.md)
- [Informe Formal de Ejecución de Pruebas (Hito 3)](../../INFORME_EJECUCION_PRUEBAS_HITO_3.md)
- [CSV Sistema Geográfico — 20 escenarios reales](../../backend/test/system/hu3-resultados-sistema.csv)
- [Evidencias visuales HTML/PNG (6 reportes)](../evidencias-pruebas/) y [Capturas de diapositivas 4 niveles](../evidencias-pruebas/diapositivas-hito3/)
