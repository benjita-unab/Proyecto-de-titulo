# Riesgos Gatillados

Durante la ejecución, auditoría de fuentes, corrección técnica y validación del Sprint 3 (**22 de octubre al 3 de diciembre de 2026**, Semanas 13 a 17) se gatillaron **seis riesgos** contemplados en la Matriz de Riesgos del proyecto (**R-01**, **R-02**, **R-04**, **R-05**, **R-06** y **R-07**), mientras que **R-03** y **R-08** se mantuvieron bajo control preventivo cumpliendo todos los umbrales. A continuación se detalla cada incidente con su fecha de detección y mitigación, impacto real y estado al corte del **3 de diciembre de 2026**.

| Riesgo gatillado | Fecha (2026) | Problema real ocurrido | Impacto en el proyecto | Mitigación y acción realizada | Estado |
|---|---|---|---|---|---|
| **R-01:** Falta de claridad en los requisitos del usuario | 30 nov – 02 dic | En las pruebas del flujo en Telegram surgieron tres brechas de usabilidad: (1) los botones `inline_keyboard` quedaban repetidos dentro del historial del chat; (2) al compartir GPS primero (o tras reiniciarse la sesión), el bot devolvía el menú inicial ocultando los botones de `Microbús`, `Colectivo` y `Radio Taxi`; y (3) usuarios sin GPS activo requerían elegir hitos céntricos con un toque y ver primero las 3 modalidades antes del detalle. | Aumento innecesario de pasos (> 4 toques), confusión visual para adultos mayores y riesgo de abandono al no visualizar las 3 modalidades tras compartir ubicación. | Se eliminaron los botones inline repetidos, se consolidó el teclado inferior dinámico por estados (`TECLADO_MOVITECH_TELEGRAM` → `TECLADO_MODO_CON_UBICACION_TELEGRAM`), se definió `Hospital de Quilpué` como destino por defecto al compartir GPS, se incorporaron 5 botones de ubicación predefinida verificada (que muestran primero el comparativo de 3 modalidades y ocultan «Compartir mi ubicación») y se afinó el NLP para dolores físicos en el lugar (priorizando radiotaxi/colectivo, sin mencionar `131`/SAMU/ambulancias) y consultas de beneficios adulto mayor. | Mitigado en backend/UI; pendiente validación móvil |
| **R-02:** Problemas de compatibilidad o rendimiento con tecnologías clave | 30 nov – 02 dic | Se presentaron tres incidentes técnicos: (1) el archivo `stop_times.txt` del GTFS oficial DTPR pesa **142,8 MB**, superando el límite de 100 MB de GitHub; (2) el túnel temporal gratuito **Cloudflare Quick Tunnel (`trycloudflare.com`)** devolvió error **HTTP `429 Too Many Requests`** al reiniciar el entorno local, interrumpiendo los webhooks de Telegram; y (3) temporizadores `setTimeout` sin `.unref()` en 6 servicios Supabase dejaban *handles* abiertos al finalizar Jest. | Imposibilidad de versionar datos crudos en GitHub, pérdida intermitente del canal Telegram en demostraciones y alertas de procesos abiertos en pruebas automatizadas. | Se excluyó `backend/data/gtfs/` en `.gitignore` versionando únicamente el catálogo verificado consolidado (`movitech_datos_quilpue_verificados.json`); se configuró el despliegue persistente en **Railway** (`backend/railway.json` + enlace `0.0.0.0` en `main.ts`) el 02-12-2026 para contar con URL HTTPS estable sin túneles temporales; y se añadió `.unref()` en los 6 servicios de acceso a Supabase. | Mitigado y cerrado en código *(activación final en Railway a cargo del autor)* |
| **R-04:** Errores o bugs importantes detectados en fases avanzadas del desarrollo | 27 nov – 01 dic | La auditoría del backend detectó 7 defectos avanzados: (1) CORS inválido (`origin: '*'` con `credentials: true`); (2) desfase horario UTC en servidor en `HorariosService`; (3) radio geográfico fijo de 4 km en `TelegramService` que rechazaba GPS de Villa Alemana y Limache; (4) omisión de la `frecuencia` oficial DTPR en `RutasService` y `ComparativeFlowService`; (5) coincidencia por subcadena (`includes`) en `HaversineService.findClosestStops` que confundía `Línea 107` con `107D` y `Línea 111` con `111D` (variantes Troncal Sur que no llegan al Hospital); (6) regex codiciosa `/ir .*(?:a\|al)/` en `NlpService` que truncaba `"hospital de quilpue"` a `"de quilpue"`; y (7) sobreescritura de `detectedIntent` a `'unknown'` en ubicaciones predefinidas. | Fallos en E2E, falsos positivos hacia variantes de autopista (`107D`/`111D`), omisión del lineamiento L4 (frecuencia), rechazo de usuarios provinciales y respuestas inconsistentes. | Se corrigieron los 7 defectos en código (PR #32 del 01-12-2026) y se agregaron pruebas unitarias de regresión por cada caso, alcanzando al 03-12-2026 **164/164 tests en `src/`**, **39/39 en `test/unit/`**, **5/5 E2E** y **18/18 integración** (**226/226 = 100%**) con compilación limpia (`npm run build` sin errores). | Mitigado y cerrado |
| **R-05:** Errores o desviaciones en el algoritmo de cálculo de distancias y coordenadas a paraderos cercanos | 27 nov – 02 dic | Ocurrieron dos incidentes de georreferenciación: (a) al 27-11-2026 los 8 paraderos del catálogo inicial carecían de fuente oficial (desfase de ~1,3 km en el Hospital) y al exigir `verificado = true` la prueba de sistema cayó a **0/20 evaluables**; (b) tras cargar el GTFS DTPR (30 nov – 01 dic), Haversine sugería paraderos en **sentido contrario hacia Viña del Mar/Playa Ancha** (`PR-Q-062` Freire, `PR-Q-078` Diego Portales, `PR-Q-024` vereda norte) o de otra comuna, y las coordenadas preliminares tenían desfases respecto de direcciones reales (Mall Plaza del Sol en `Diego Portales 822`, Estación Quilpué en `Av. Enrique Costa 500`, y confusión entre **Estación El Belloto** —sin microbús directo al Hospital— y **Belloto Sur / Tierras Rojas**). | Riesgo grave de enviar a un adulto mayor a la vereda contraria, a otra comuna o a caminar 1,52 km desde Estación El Belloto; imposibilidad inicial de acreditar error < 10 m. | Se desarrolló el importador oficial por *streaming* (`importar-gtfs-dtpr.ts`), procesando **1.747.559 filas** del GTFS DTPR y cargando **539 paraderos oficiales** de Marga Marga. El 01-12-2026 se depuraron **32 paraderos de Quilpué en sentido contrario**, dejando exactamente **39 paraderos de Quilpué en sentido único hacia el Hospital CAE**; se restringió Telegram a `comuna = 'Quilpué'`, se añadió el paradero exacto de bajada con enlace a Google Maps (`PR-Q-070` / `PR-Q-054`), el 02-12-2026 se corrigieron las coordenadas de los hitos en `hitos-precalculados-quilpue.ts` y se contrastó Haversine contra **Vincenty** (**20/20 evaluables, 95% < 10 m, Maps 100%, P95 = 175,59 ms**). | Mitigado y cerrado técnicamente |
| **R-06:** Inconsistencia o desfase temporal en los datos externos de transporte público | 27 nov – 01 dic | Se detectaron cuatro brechas en datos externos: (1) faltaban columnas de verificación en Supabase (`verificado`, `activo`, `pasa_hospital_quilpue`, `fuente_url`); (2) `HorariosService` tenía 6 líneas hardcodeadas sin fuente (`105-D` inexistente en DTPR); (3) discrepancias entre GTFS (`20240526`–`20251231`) y Moovit PDFs al `01-12-2026`: la **Línea 302** (`Sol y Mar S.A.`) circula por Av. Marga Marga y no baja frente al hospital, **111-D** va por Troncal Sur, **119** no pasa por `PR-Q-079` hacia el hospital, y la ex **UN1 Fenur S.A.** fue disuelta en septiembre de 2025; y (4) el GTFS DTPR contiene **139/139 buses y 0 taxis colectivos**, sin tarifario estructurado abierto, y la rebaja legal del 50 % rige solo para buses regulados, no automáticamente para colectivos. | Caídas de integración por esquema incompleto y riesgo de recomendar líneas que no llegan al hospital (`302`, `111-D`), operadores disueltos o rebajas inexactas en colectivos. | Se ejecutó `migrar-verificacion-fuentes.sql`, cargando **58 recorridos** y **149 franjas horarias DTPR**; mediante `corregir-lineas-moovit.ts` (01-12-2026) se habilitaron únicamente las **3 líneas directas verificadas (`107`, `111`, `119`)** con operador actualizado; se activaron **2 centrales de radiotaxi vigentes** (`Radio Taxi Mercurio` y `Taxi-Traam`); y se documentaron **3 líneas de colectivos de Quilpué** con base y teléfono verificados (`Línea 100 Centenario`, `Nuevo Milenio`, `Marga Marga`) mantenidas con `verificado = false` y sin rebaja automática del 50 % hasta validación en terreno. | Parcialmente mitigado; sigue abierto *(colectivos en terreno y tarifario estructurado abiertos)* |
| **R-07:** Caída o lentitud excesiva del servicio de IA | 27 nov – 01 dic | En el corte del 27-11-2026, **3 de 4 pruebas E2E** (`chat-horarios.e2e-spec.ts`) superaron el timeout de 5.000 ms porque `GeminiService` iteraba hasta 5 modelos (3 inexistentes: `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.6-flash`) acumulando hasta 17,5 s, además de errores HTTP `503` por saturación de cuota arrastrados del Sprint 2. | Violación del SLA de respuesta (≤ 1,5 s) y fallos E2E (`2/5`). | Se eliminaron los modelos inexistentes en `GeminiService` y `AiExtractorService`, se limitó a máximo 2 intentos válidos con presupuesto global estricto (`deadline`) y conmutación automática al Respaldo Nivel 1 (`NlpService`, **Prom = 8 ms · P95 = 13 ms** verificado el 03-12-2026), llevando E2E de `2/5` a **5/5 (100%)**. Se proyecta **OpenRouter** como mejora evolutiva en Trabajo Futuro. | Mitigado en disponibilidad y SLA; mejora evolutiva abierta |

### Seguimiento preventivo de los demás riesgos de la Matriz del Proyecto

| ID | Riesgo | Fecha de verificación | Estado en Sprint 3 | Evidencia de control |
|---|---|---|---|---|
| **R-03** | No conocimiento suficiente de herramientas y tecnologías | 03-12-2026 | Controlado | Procesamiento *streaming* de 1,74 millones de filas GTFS, DDL aditivo PostgreSQL/Supabase, NestJS 11, Jest/Supertest y configuración Nixpacks/Railway. |
| **R-08** | Ineficiencia o tiempos elevados en consultas REST / Supabase | 03-12-2026 | Controlado (cumple SLA) | Caché de 60 s en `HaversineService.getParadasList()` + índices en Supabase: 50 consultas de ubicación en `698 ms` (`~14 ms/req`), 20 escenarios geográficos con **P95 = 175,59 ms**, flujo interactivo **Paso 1 P95 = 312 ms** y **Paso 2 P95 = 432 ms**. |

---

# Ejecución de Pruebas

Para comprobar la calidad, precisión geográfica y confiabilidad operativa del sistema **MoviTech** en los traslados de adultos mayores de Quilpué hacia el **Hospital CAE de Quilpué** (San Martín 1270, esquina Samuel Valencia), se ejecutó el plan de pruebas definido para el Sprint 3 en cuatro niveles independientes (unitarias, de integración/E2E, de sistema y de aceptación) sobre la rama principal **`main`** (commit `bf6d0f38`). La validación evolucionó desde el corte base inicial del **27 de noviembre de 2026**, pasando por la carga oficial DTPR y corrección Moovit del **30 de noviembre – 1 de diciembre de 2026** (PR #32), la generación de evidencias visuales del **2 de diciembre de 2026**, hasta la re-ejecución íntegra de cierre del **3 de diciembre de 2026**, cubriendo las historias **HU #7** (*HU1*), **HU #8** (*HU2*), **HU #9** (*HU3*) y **HU #10** (*HU4*), asociadas a **OE1, OE2, OE3 y OE4**.

## Resumen Ejecutivo de Resultados

| Nivel de Prueba | Fecha (2026) | Casos Evaluados | Aprobados | % Éxito | Criterio de Éxito | Estado |
|---|---|---:|---:|---:|---|---|
| 0. Compilación Backend (`nest build`) | 03-12 | 1 build | 1 | 100% | 0 errores TypeScript | Aprobado |
| 1. Pruebas Unitarias Generales (`src/`, 15 suites) | 03-12 | 164 tests | 164 | 100% | ≥ 90% / 100% | Aprobado |
| 1. Pruebas Unitarias Focalizadas (`test/unit/`, 3 suites) | 03-12 | 39 tests | 39 | 100% | 100% (≤ 50 ms) | Aprobado |
| 2. Pruebas End-to-End HTTP (`test/*.e2e-spec.ts`, 2 suites) | 03-12 | 5 tests | 5 | 100% | ≥ 90% (0 timeouts) | Aprobado |
| 2. Pruebas de Integración (Supertest + Supabase, 3 suites) | 03-12 | 18 tests | 18 | 100% | ≥ 90% (P95 ≤ 500 ms) | Aprobado |
| 3. Sistema — Exactitud Geográfica Haversine (HU #8) | 02-12 | 20 ubicaciones | 20 evaluables | 95% < 10 m · Maps 100% | ≥ 85% < 10 m · P95 ≤ 1,5 s | Aprobado (P95 = 175,59 ms) |
| 3. Sistema — Verificación en Vivo de Hitos de Quilpué (HU #8) | 01–02 dic | 7 puntos | 7 | 100% | Solo Quilpué y sentido Hospital CAE | Aprobado |
| 3. Sistema — Scripts Comparativo y Respaldo IA (HU #2 / HU #6) | 02-12 | 45 casos | 45 sin error técnico | 100% técnico | P95 ≤ 1,5 s / 0 errores | Aprobado (alcance técnico) |
| 3. Sistema — Recorridos en Telegram Móvil (HU #7) y Doc. IA (HU #9) | Pendiente | 25 recorridos + 30 respuestas | Pendiente autor | — | ≤ 4 toques · 30/30 L1–L4 | Pendiente ejecución manual |
| 4. Aceptación (UAT — HU #7, HU #8 y HU #10) | Pendiente | 9 consultas + 3 corridas + checklists | Pendiente autor | — | ≥ 8/9 L1–L4 · ≤ 90,125 s · ≤ 4 pasos | Pendiente ejecución manual |

*Consolidado automatizado verificado al 3 de diciembre de 2026: **23 suites y 226 tests aprobados (100%)** en Niveles 1 y 2 (`164` en `src/` + `39` en `test/unit/` + `5` E2E + `18` de integración en vivo), más **20 de 20 ubicaciones evaluables** en pruebas de sistema geográfico y **6 reportes visuales reproducibles (HTML + PNG)** generados el 2 de diciembre de 2026 en `docs/evidencias-pruebas/`.*

## Nivel 1: Pruebas Unitarias (Jest / NestJS)

Ejecutadas el **3 de diciembre de 2026** sobre `main` (`bf6d0f38`). Se verificó de forma aislada el comportamiento de los servicios `TelegramService`, `TelegramFormatterService`, `HaversineService`, `NlpService`, `ComparativeFlowService`, `HorariosService`, `RutasService`, `ColectivosService`, `TaxisService`, `AiExtractorService`, `AudioTranscriptionService`, `FormatterService`, `GeminiService` y `MqttService`, además de los controladores HTTP y de webhook de Telegram.

### Evidencia de Salida en Consola (03-12-2026)

```text
$ npm test -- --runInBand   # Ejecución verificada: 03-12-2026

PASS src/chat/comparative-flow.service.spec.ts (9.33 s)
PASS src/chat/chat.controller.spec.ts
PASS src/telegram/telegram.service.spec.ts
PASS src/transport/colectivos/colectivos.service.spec.ts
PASS src/transport/geo/haversine.service.spec.ts
PASS src/telegram/telegram.controller.spec.ts
PASS src/telegram/audio-transcription.service.spec.ts
PASS src/transport/taxis/taxis.service.spec.ts
PASS src/transport/extraction/ai-extractor.service.spec.ts
PASS src/transport/horarios/horarios.service.spec.ts
PASS src/transport/rutas/rutas.service.spec.ts
PASS src/formatter/formatter.service.spec.ts
PASS src/formatter/telegram-formatter.service.spec.ts
PASS src/nlp/nlp.service.spec.ts
PASS src/app.controller.spec.ts

Test Suites: 15 passed, 15 total
Tests:       164 passed, 164 total
Snapshots:   0 total
Time:        25.878 s
```

```text
$ npx jest --rootDir . --testRegex "test/unit/.*\.spec\.ts$" --runInBand   # Ejecución: 03-12-2026

PASS test/unit/hu3-haversine.spec.ts
PASS test/unit/hu2-comparativo.spec.ts
PASS test/unit/hu6-ia-datos.spec.ts

Test Suites: 3 passed, 3 total
Tests:       39 passed, 39 total
Snapshots:   0 total
Time:        6.541 s
```

### Detalle de Suites Ejecutadas (03-12-2026)

| # | Suite de prueba | Módulo / HU | Tests | Estado |
|---:|---|---|---:|---|
| 1 | `src/telegram/telegram.service.spec.ts` | Bot Telegram, botones, hitos predefinidos y GPS (HU #7, HU #8) | 48 | PASS |
| 2 | `src/formatter/telegram-formatter.service.spec.ts` | Plantillas HTML accesibles y bajada Hospital CAE (HU #7, HU #8) | 19 | PASS |
| 3 | `src/transport/geo/haversine.service.spec.ts` | Motor Haversine, radio progresivo y filtro Quilpué (HU #8) | 18 | PASS |
| 4 | `src/nlp/nlp.service.spec.ts` | Limpieza NLP, beneficios, horarios y movilidad (HU #7, HU #9) | 15 | PASS |
| 5 | `src/chat/comparative-flow.service.spec.ts` | Flujo comparativo de 3 modalidades y sesiones TTL (HU #7) | 10 | PASS |
| 6 | `src/transport/horarios/horarios.service.spec.ts` | Horarios DTPR en vivo con zona `America/Santiago` (HU #7) | 9 | PASS |
| 7 | `src/chat/chat.controller.spec.ts` | Controlador REST `/api/chat` y resguardo honesto (HU #7) | 7 | PASS |
| 8 | `src/telegram/audio-transcription.service.spec.ts` | Transcripción de notas de voz OGG (HU #7) | 7 | PASS |
| 9 | `src/transport/rutas/rutas.service.spec.ts` | Filtro `pasa_hospital_quilpue` (`107`, `111`, `119`) y frecuencia DTPR (HU #8) | 7 | PASS |
| 10 | `src/telegram/telegram.controller.spec.ts` | Seguridad de webhook y despacho de updates (HU #7) | 6 | PASS |
| 11 | `src/transport/taxis/taxis.service.spec.ts` | Centrales de radiotaxi con `verificado = true` (HU #7) | 5 | PASS |
| 12 | `src/formatter/formatter.service.spec.ts` | Formateador Web/WhatsApp sin extrapolar rebaja a colectivos (HU #7) | 5 | PASS |
| 13 | `src/transport/colectivos/colectivos.service.spec.ts` | Colectivos de Quilpué y resguardo anti-alucinación (HU #7, HU #9) | 4 | PASS |
| 14 | `src/transport/extraction/ai-extractor.service.spec.ts` | Extracción estructurada con IA (HU #6, HU #9) | 3 | PASS |
| 15 | `src/app.controller.spec.ts` | Endpoint raíz de salud (`GET /`) | 1 | PASS |
| 16 | `test/unit/hu3-haversine.spec.ts` | Unitaria focalizada Haversine, rango Chile y Maps (HU #8 — T8) | 18 | PASS |
| 17 | `test/unit/hu2-comparativo.spec.ts` | Unitaria focalizada comparativo, teclado y TTL 15 min (HU #7 — T8) | 11 | PASS |
| 18 | `test/unit/hu6-ia-datos.spec.ts` | Unitaria focalizada GeminiService, fallbacks y MQTT (HU #6) | 10 | PASS |

**Resultado:** Las 18 suites de pruebas unitarias corrieron sin fallos el **03-12-2026**, completando **203 tests unitarios aprobados (100%)**. Los casos de motor SQLite fueron retirados al quedar dicha integración formalmente diferida a Trabajo Futuro.

## Nivel 2: Pruebas de Integración y End-to-End (Supertest, API REST y Supabase)

Ejecutadas el **3 de diciembre de 2026** en vivo contra **Supabase (PostgreSQL)**. Se evaluó la comunicación real entre los controladores REST de NestJS (`GET /`, `POST /api/chat`, `POST /api/chat/comparative` y `POST /api/chat/location`), el catálogo oficial GTFS de la DTPR y Moovit, los eventos `callback_data` de Telegram, la conmutación automática ante caídas simuladas de IA y el bus **MQTT**.

### Evidencia de Pruebas End-to-End (E2E — 03-12-2026)

```text
$ npm run test:e2e -- --runInBand --verbose   # Ejecución verificada: 03-12-2026

> backend@0.0.1 test:e2e
> jest --config ./test/jest-e2e.json --runInBand --verbose

PASS test/chat-horarios.e2e-spec.ts (16.748 s)
  Chat & Horarios Integration (e2e)
    ✓ POST /api/chat - debe responder consulta de horarios generales en servicio (4206 ms)
    ✓ POST /api/chat - debe alertar FUERA_DE_HORARIO cuando el cliente consulta tarde en la noche (2031 ms)
    ✓ POST /api/chat - debe consultar horarios para una línea específica (Línea 02) (1718 ms)
    ✓ POST /api/chat - debe buscar rutas para un destino conocido o informar resguardo si faltan datos verificados (1768 ms)

PASS test/app.e2e-spec.ts
  AppController (e2e)
    ✓ / (GET) (203 ms)

Test Suites: 2 passed, 2 total
Tests:       5 passed, 5 total
Time:        19.094 s
```

### Evidencia de Integración por Módulo y Rendimiento (03-12-2026)

```text
$ npx jest --rootDir . --testRegex "test/integration/.*\.integration-spec\.ts$" --runInBand   # 03-12-2026

--- BENCHMARK LATENCIA FLUJO INTERACTIVO (15 Ciclos) ---
Paso 1 (Resumen Comparativo): Promedio = 204 ms | P95 = 312 ms
Paso 2 (Desglose Modalidad):  Promedio = 193 ms | P95 = 432 ms

--- BENCHMARK LATENCIA PIPELINE IA / FALLBACK NIVEL 1 (30 Consultas) ---
Mínimo: 5 ms | Máximo: 13 ms | Promedio: 8 ms | P95: 13 ms

PASS test/integration/hu2-flujo-interactivo.integration-spec.ts (12.023 s)
PASS test/integration/hu3-ubicacion.integration-spec.ts
PASS test/integration/hu6-pipeline-ia.integration-spec.ts

Test Suites: 3 passed, 3 total
Tests:       18 passed, 18 total
Time:        18.578 s
```

| HU | Tests | Qué se verificó (ejecución en vivo 03-12-2026) | Resultado de rendimiento (criterio P95 ≤ 500 ms) |
|---|---:|---|---|
| **HU #8** (Ubicación / HU #3) | 6 | Coordenadas válidas en `POST /api/chat/location` entregan la parada oficial DTPR más cercana; coordenadas inválidas o fuera de Chile se rechazan con HTTP 400; retorno de punto seguro y centrales verificadas cuando `forTaxi` es verdadero; coherencia geodésica entre Supabase (`parada`) y `HaversineService`. | 50 consultas consecutivas completadas en **698 ms totales (~14 ms/req; P95 ≤ 500 ms)** |
| **HU #7** (Flujo interactivo / HU #2) | 8 | Paso 1 con resumen comparativo de las 3 modalidades; Paso 2 con detalle de microbús (`107`, `111`, `119` con frecuencia DTPR), colectivo (resguardo seguro) y radiotaxi (2 centrales vigentes con teléfono); eventos `callback_data` de Telegram (`sel_col_Plaza`, `sel_taxi_Hospital`); sesión expirada sin error HTTP 500. | 15 ciclos: **Paso 1 Prom = 204 ms, P95 = 312 ms**; **Paso 2 Prom = 193 ms, P95 = 432 ms** |
| **HU #6** (Pipeline IA y MQTT) | 4 | Pipeline completo con mock Gemini HTTPS → rutas → eventos MQTT de inicio y fin; Gemini caído (503/timeout) conmuta al Respaldo Nivel 1 (NLP local) en **197 ms** (< 1 s); consulta incomprensible conmuta al Respaldo Nivel 2 en **17 ms** ofreciendo puntos conocidos de Marga Marga. | 30 consultas en Respaldo Nivel 1: **Prom = 8 ms, P95 = 13 ms** |

**Resultado:** **3 suites y 18 tests de integración aprobados (100%) en 18,58 s**, cumpliendo todos el criterio **P95 ≤ 500 ms**, sumados a **5/5 tests E2E (100%, 0 timeouts)** al **03-12-2026**.

### Evidencia de Conexión en Base de Datos Supabase (corte verificado 01–03 dic 2026)

```text
◇ Supabase Connection: Active & Verified (PostgreSQL — GTFS DTPR + Moovit al 01-12-2026)
Paraderos Oficiales:   539 en Marga Marga (161 en Quilpué; 39 en sentido único Hospital CAE,
                       tras depurar 32 paraderos de sentido contrario el 01-12-2026)
Líneas Directas CAE:   3 líneas oficiales confirmadas (107, 111 y 119 de 58 recorridos DTPR;
                       excluidas explícitamente 302 y 111-D / 107D)
Horarios Verificados:  149 franjas horarias oficiales DTPR (zona horaria America/Santiago)
Radio Taxis Activos:   2 centrales vigentes verificadas (Radio Taxi Mercurio +56 9 9226 6678
                       y Taxi-Traam +56 32 273 5088) con columna verificado = true
Colectivos Quilpué:    3 líneas documentadas con base y teléfono (Línea 100 Centenario,
                       Nuevo Milenio y Marga Marga; tarifa y trazado al Hospital marcados
                       con verificado = false hasta confirmación en terreno)
```

## Nivel 3: Pruebas de Sistema (scripts de extremo a extremo y verificación en vivo)

Los scripts de sistema fueron re-ejecutados entre el **1 y 2 de diciembre de 2026** tras la carga oficial del GTFS DTPR en Supabase, registrando los archivos CSV en `backend/test/system/` y las 6 evidencias visuales en `docs/evidencias-pruebas/` (commit `bf6d0f38` del **02-12-2026**).

| HU / Script | Fecha (2026) | Muestra ejecutada (plan) | Resultados obtenidos (meta) |
|---|---|---|---|
| **HU #8 Geolocalización**<br>`hu3-ubicaciones.ts` → `hu3-resultados-sistema.csv` | 02-12 | 20 coordenadas reales (plan: mínimo 20): 10 urbanas, 5 periféricas > 500 m, 3 rurales (Colliguay, Tabolango, Camino Troncal) y 2 en límites comunales. | Casos evaluables con paradero oficial DTPR: **20 de 20 (100%)**.<br>Enlaces a Google Maps (`dirflg=w`) válidos: **100%** (meta ≥ 90%).<br>Error geodésico Haversine vs. Vincenty < 10 m: **19 de 20 = 95%** (meta ≥ 85%; promedio `1,90 m`, P95 `5,61 m`; único caso > 10 m: Colliguay rural a 9,2 km con `20,08 m`).<br>Ampliación progresiva del radio (> 500 m): **100%** en los 7 casos periféricos/rurales.<br>Tiempo de respuesta: promedio `48,47 ms`, **`P95 = 175,59 ms`** (meta ≤ 1.500 ms). |
| **HU #7 Flujos comparativos**<br>`hu2-resultados-sistema.csv` | 02-12 | 15 combinaciones de dos pasos: 5 destinos × 3 modalidades. | Flujos completados en ambos pasos: **15 de 15 (100%)**.<br>Latencia Paso 1: promedio `241,45 ms`, **`P95 = 472,30 ms`** (≤ 1.500 ms).<br>Latencia Paso 2: promedio `203,72 ms`, **`P95 = 394,81 ms`** (≤ 1.500 ms).<br>Ciclo total: promedio `445,17 ms`, **`P95 = 651,10 ms`**.<br>*(Nota: este CSV proviene del generador de rendimiento con etiquetas heredadas; la veracidad productiva sin tarifas inventadas se valida en integración en vivo.)* |
| **HU #6 / HU #9 Banco IA**<br>`hu6-resultados-sistema.csv` | 02-12 | 30 prompts de consultas de transporte. | Respuestas técnicas sin error en modo respaldo: **30 de 30 (100%)** en `0 – 5,22 ms`.<br>Clasificación documental L1–L4 (HU #9, T3): **pendiente**, pues el CSV no conserva las 30 respuestas íntegras junto con fuentes oficiales fechadas. |

### A. Verificación Funcional de Destinos, Paraderos y Sentido Único hacia el Hospital CAE (auditado 01–02 dic 2026)

| Punto de origen verificado en Quilpué | Paradero DTPR de subida (sentido único Hospital CAE) | Distancia Haversine | Líneas confirmadas | Paradero de bajada en Hospital CAE |
|---|---|---:|---|---|
| Estación Quilpué (`Av. Enrique Costa 500`) | `PR-Q-025` Av. Los Carrera esq. Arturo Prat | ~299 m | `119` (~11 min), `111` (~15 min), `107` (~16 min) (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Plaza de Quilpué (`Plaza Arturo Prat`) | `PR-Q-065` Av. Los Carrera esq. Cumming | ~168 m | `119`, `111`, `107` (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Mall Plaza del Sol (`Diego Portales 822`) | `PR-Q-065` Av. Los Carrera esq. Cumming | ~140 m | `119`, `111`, `107` (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Municipalidad de Quilpué (`Vicuña Mackenna 684`) | `PR-Q-025` Av. Los Carrera esq. Arturo Prat | ~223 m | `119`, `111`, `107` (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Belloto Sur (`sector Tierras Rojas`) | `PR-Q-133` Tierras Rojas esq. El Alba | ~19 m | `119`, `107` (`dir=0`) | `PR-Q-054` San Martín esq. Buenos Aires |
| Los Pinos | `PR-Q-127` Las Palmas esq. Manquehue | ~88 m | `111` (`dir=0`) | `PR-Q-054` San Martín esq. Buenos Aires |
| Estación El Belloto (`Av. Aviador Acevedo 651`) | Sin microbús directo al Hospital CAE (`107`/`119` a 1.520 m en Belloto Sur; `PR-Q-095` exige transbordo) | — | Ninguna directa — se recomienda Radio Taxi o transbordo vía Estación Quilpué | — |

### B. Medición de Latencia y Tiempos de Respuesta (corte 02–03 dic 2026)

| Segmento de Medición | Límite Máximo | Tiempo Real | Margen |
|---|---:|---:|---:|
| Cálculo Puro Haversine en Memoria (`hu3-haversine.spec.ts`, 03-12-2026) | ≤ 50 ms | 1 ms – 6 ms | +88% OK |
| Cambio de Estado y Resumen Comparativo en Memoria (`hu2-comparativo.spec.ts`, 03-12-2026) | ≤ 100 ms | 5 ms – 11 ms | +89% OK |
| Publicación de Eventos en Bus MQTT (`hu6-ia-datos.spec.ts`, 03-12-2026) | ≤ 1.000 ms | 4 ms – 6 ms | +99% OK |
| Respaldo Nivel 1 NLP ante Caída Gemini 503 (30 consultas, P95, 03-12-2026) | ≤ 500 ms | 8 ms prom · 13 ms P95 | +97% OK |
| Consulta Ubicación `POST /api/chat/location` en Supabase (50 consultas, 03-12-2026) | ≤ 500 ms | ~14 ms/req (698 ms totales) | +97% OK |
| Prueba de Sistema Geográfica en Vivo (20 escenarios, P95, 02-12-2026) | ≤ 1.500 ms | 48,47 ms prom · 175,59 ms P95 | +88% OK |
| Flujo Interactivo Paso 1 — Resumen 3 Modalidades (15 ciclos, P95, 03-12-2026) | ≤ 500 ms / ≤ 1.500 ms | 204 ms prom · 312 ms P95 | +38% / +79% OK |
| Flujo Interactivo Paso 2 — Detalle Modalidad (15 ciclos, P95, 03-12-2026) | ≤ 500 ms / ≤ 1.500 ms | 193 ms prom · 432 ms P95 | +14% / +71% OK |

### C. Horarios Oficiales, Respaldo de Emergencia y Evidencias Visuales (`commit bf6d0f38`, 02-12-2026)

- **Horarios en zona `America/Santiago` (verificados 03-12-2026):** Validados en `chat-horarios.e2e-spec.ts` (`EN_SERVICIO` diurno y alerta `FUERA_DE_HORARIO` nocturna a las 03:30 hrs sobre datos oficiales DTPR).
- **Respaldo determinista y enlaces `tel:` (actualizados 01–02 dic 2026):** Ante interrupciones de red, el bot dispone de `hitos-precalculados-quilpue.ts` y entrega enlaces directos de marcación móvil para las centrales verificadas (`Radio Taxi Mercurio +56 9 9226 6678` y `Taxi-Traam +56 32 273 5088`), sin contactos no verificados ni derivación a `131`/ambulancias.
- **Evidencias visuales generadas el 02-12-2026 en `docs/evidencias-pruebas/`:** 6 reportes HTML + PNG reproducibles (`01_resumen_general_hu2_hu3_hu5_hu6`, `02_evidencia_hu2_seleccion_comparativa_tiempos`, `03_evidencia_hu3_geolocalizacion_haversine_tiempos`, `04_evidencia_hu5_colectivos_quilpue`, `05_evidencia_hu6_inteligencia_artificial_tiempos` y `06_consola_jest_suites_completas`).

## Nivel 4: Pruebas de Aceptación (UAT y Validación Comparativa)

| Protocolo | Fecha de protocolo / actualización | Procedimiento | Resultado actual (al 03-12-2026) | Meta | Dictamen |
|---|---|---|---|---|---|
| **Checklist de interfaz con botones** *(HU #7, T11)* | 30 nov – 03 dic 2026 | Verificación de bienvenida, etiquetas visibles, ocultamiento de simulación en producción, flujo sin ubicación y recorrido en ≤ 4 toques desde Telegram móvil. | Lógica completa y flujo en ≤ 3 toques verificados en unitarias (`48/48`) e integración (`8/8`); falta registro visual y capturas en teléfono real. | ≥ 90% de criterios · ≤ 4 toques | Parcial alto *(pendiente móvil)* |
| **Validación de paraderos al Hospital CAE** *(HU #8, T11)* | 27 nov – 02 dic 2026 | Cotejo contra DTPR/Moovit y verificación de trayecto peatonal, vereda y accesibilidad física (refugio, asiento, cruces) en Google Maps / terreno. | Respaldado por GTFS DTPR (`539` paradas, `39` sentido único Hospital CAE, `20/20` sistema con `95% < 10 m` y 7 hitos auditados); pendiente registro de accesibilidad peatonal en terreno. | ≥ 85% de coincidencia en 20 casos | Técnicamente respaldado *(pendiente terreno)* |
| **Línea base y lineamientos de información** *(HU #9, T1–T5)* | 27 nov – 01 dic 2026 | Consolidar tiempos/pasos de 4 plataformas, definir L1–L4 con fuente oficial y clasificar 30 respuestas de IA con evidencia. | Línea base consolidada (`180,25 s` promedio; Google Maps `90 s`), L1–L4 definidos y tabla exploratoria de 30 consultas IA en *Fundamentación* (`Gemini 1/10`, `ChatGPT 0/10`, `Claude 0/10`); faltan 4 capturas de plataformas con faltantes L1–L4 y las 30 respuestas íntegras con fuentes fechadas. | 100% entregables con evidencia · 30/30 clasificadas | Parcial *(pendiente evidencia documental)* |
| **Validación comparativa: 9 consultas y 3 corridas** *(HU #10, T1–T6)* | 28 nov – 03 dic 2026 | Ejecutar consultas `C1–C9` en Telegram móvil evaluando L1–L4 con fuente fechada y cronometrar 3 corridas completas (tiempo y toques). | Protocolo `C1–C9` y plantilla listos; backend operativo con datos DTPR para L1, L2 y L4 (y resguardo en L3/colectivos); 0/9 consultas y 0/3 corridas ejecutadas en celular real. | ≥ 8/9 cumplen L1–L4 · ≤ 90,125 s (≤ 45 s vs. Maps) · ≤ 4 toques y ≥ 25% reducción | Pendiente ejecución móvil |

---

# Evidencia de Monitoreo y Control sprint

El Sprint 3 (Iteración 3) se controló entre el **22 de octubre y el 3 de diciembre de 2026** mediante el seguimiento del Sprint Backlog, la verificación de criterios de *Definition of Done* (DoD), las corridas de regresión automatizada en Jest/Supertest y la trazabilidad completa de Pull Requests y commits en GitHub.

## 1. Resumen de seguimiento del proyecto

- **Período de ejecución:** 22 de octubre al 3 de diciembre de 2026 (Semanas 13 a 17 del cronograma general).
- **Cortes de verificación registrados:** Corte base del **27–28 de noviembre de 2026** (auditoría inicial y PRs #29–#31), corte de corrección y carga DTPR del **30 de noviembre – 1 de diciembre de 2026** (PR #32), corte de evidencias y Railway del **2 de diciembre de 2026** (`a6768c52`, `bf6d0f38`) y cierre técnico automatizado del **3 de diciembre de 2026**.
- **Objetivos cubiertos:** OE1, OE2, OE3 y OE4, con las historias **HU #7, HU #8, HU #9 y HU #10** (**50,0 puntos de historia** / **44,67 horas estimadas** / **33 tareas técnicas**).
- **Ramas y Pull Requests integrados a `main`:** PR #26 (`test/hu2-pruebas-comparativo`, 22-10-2026), PR #27 (`test/hu3-pruebas-haversine`, 22-10-2026), PR #28 (`test/hu6-pruebas-ia`, 22-10-2026), PR #29 (`docs/hito3-hu2-haversine`, 27-11-2026), PR #30 (`docs/hito3-hu3-linea-base`, 27-11-2026), PR #31 (`docs/hito3-hu4-comparativa`, 28-11-2026) y PR #32 (`rama.correcion`, 01-12-2026), más los commits de cierre `a6768c52` y `bf6d0f38` (02-12-2026).
- **Estado de calidad al cierre técnico (03-12-2026):** Build limpio (0 errores), **203 tests unitarios**, **5 tests E2E**, **18 tests de integración en vivo** (**226/226 = 100%**), **20/20 escenarios de sistema geográfico** (`95% < 10 m`, `P95 = 175,59 ms`) y **6 evidencias visuales HTML/PNG**.
- **Repositorio GitHub:** `https://github.com/benjita-unab/Proyecto-de-titulo`
- **Tablero Taiga:** `https://tree.taiga.io/project/benjita-unab-movilidad-adultos-mayores/timeline`

## 2. Cronograma operativo del sprint

| Bloque | Objetivo | Actividades realizadas |
|---|---|---|
| 22 oct – 28 nov 2026 | Auditoría de fuentes, línea base y PRs documentales | 22-10-2026: integración de PR #26, #27 y #28 (suites focalizadas de pruebas). 27–28 nov 2026: auditoría de fuentes y geolocalización; migración SQL `migrar-verificacion-fuentes.sql` (`05f83c14`); consolidación de línea base de 4 plataformas (`180,25 s`) y lineamientos L1–L4 (PR #30); protocolo de 9 consultas `C1–C9` y 3 corridas (PR #31); informe inicial HU #8 y evidencia de monitoreo (PR #29). |
| 30 nov – 01 dic 2026 | Carga oficial GTFS DTPR, corrección Moovit y PR #32 | Importación *streaming* de **539 paraderos**, **58 recorridos** y **149 franjas horarias DTPR** (`importar-gtfs-dtpr.ts`); depuración Moovit/DTPR de líneas `107`, `111`, `119`, `302` y `111-D` (`corregir-lineas-moovit.ts`); limpieza de 32 paraderos de sentido contrario en Quilpué; activación de 2 radiotaxis vigentes y documentación de 3 colectivos de Quilpué; filtro exacto sin `107D`/`111D`; corrección de CORS, zona horaria y presupuesto Gemini; merge **PR #32** (`a0674446`, 01-12-2026 23:19). |
| 02 – 03 dic 2026 | Auditoría de hitos, UX 3 modalidades, Railway y cierre técnico | 02-12-2026 (05:26): verificación de coordenadas reales de los hitos de Quilpué (`hitos-precalculados-quilpue.ts`), ajuste del flujo guiado en ≤ 3 toques y configuración de despliegue en Railway (`backend/railway.json`, `a6768c52`). 02-12-2026 (08:09): generación de 6 reportes visuales HTML/PNG (`bf6d0f38`). 03-12-2026: re-ejecución formal y cierre de las 23 suites automatizadas (**226/226 aprobadas**). |
| Posterior al 03 dic 2026 *(Pendiente autor)* | Validación móvil y evidencias externas | Recopilación de las 4 capturas de plataformas base y clasificación L1–L4 de 30 respuestas íntegras (HU #9 T3–T5); ejecución en Telegram móvil de 20+5 recorridos (HU #7 T10–T11), consultas `C1–C9` y 3 corridas cronometradas (HU #10 T2–T6). |

## 3. Control del Sprint Backlog (corte 03-12-2026 — 33 tareas técnicas / 50,0 SP)

| HU | Tareas cumplidas | Tareas parciales | Tareas pendientes (manuales autor) | Evidencia verificable y fecha |
|---|---:|---:|---:|---|
| **HU #7** (13,0 SP · 11 tareas) | 9 tareas (9,5 SP: T1–T9) | 0 | 2 tareas (3,5 SP: T10–T11 móvil) | Desarrollo backend completo, teclado fijo dinámico, ubicaciones predefinidas en ≤ 3 toques (02-12-2026) y pruebas unitarias/integración/E2E al 100% (03-12-2026). |
| **HU #8** (21,0 SP · 11 tareas) | 10 tareas (20,0 SP: T1–T10) | 1 tarea (1,0 SP: T11 terreno) | 0 | 539 paraderos DTPR, 39 sentido único Hospital CAE, filtro exacto Quilpué sin `107D`/`111D`, bajada con Maps (01-12-2026), respaldo precalculado y sistema 20/20 con 95% < 10 m (02-12-2026). |
| **HU #9** (8,0 SP · 5 tareas) | 1 tarea (1,5 SP: T2) | 1 tarea (2,0 SP: T1) | 3 tareas (4,5 SP: T3–T5) | Lineamientos L1–L4 y tabla base (`180,25 s`) consolidados en PR #30 (27-11-2026); faltan capturas de plataformas y clasificación L1–L4 de 30 respuestas íntegras con fuentes. |
| **HU #10** (8,0 SP · 6 tareas) | 1 tarea (1,0 SP: T1) | 0 | 5 tareas (7,0 SP: T2–T6 móvil) | Protocolo `C1–C9` y plantilla de 3 corridas integrados en PR #31 (28-11-2026); falta ejecución en Telegram móvil. |
| **Total (50,0 SP · 33 tareas)** | **21 cumplidas (32,0 SP · 64%)** | **2 parciales (3,0 SP · 6%)** | **10 pendientes manuales (15,0 SP · 30%)** | **100% del desarrollo técnico y pruebas automatizadas (226/226) completado al 03-12-2026.** |

## 4. Verificación de los criterios de Definition of Done (corte 03-12-2026)

| Criterio de terminado (DoD) | Fecha verificada | Estándar exigido | Resultado obtenido | Estado |
|---|---|---|---|---|
| Compilación limpia | 03-12-2026 | `npm run build` sin errores | Exit code 0 (0 errores TypeScript) | Cumplido |
| Pruebas unitarias aprobadas | 03-12-2026 | 100% de las suites Jest sin errores | 203 de 203 tests aprobados (`164` `src/` + `39` `test/unit/`) | Cumplido |
| Pruebas de integración y E2E | 03-12-2026 | ≥ 90% aprobadas y P95 ≤ 500 ms | 5/5 E2E (0 timeouts) y 18/18 integración (`P95 = 13 ms` a `432 ms`) | Cumplido |
| Exactitud geodésica | 02-12-2026 | Error < 10 m en ≥ 85% (20 casos) y P95 ≤ 1,5 s | 95% < 10 m (19/20 vs. Vincenty), Maps 100%, `P95 = 175,59 ms` | Cumplido |
| Integridad y transparencia | 02-12-2026 | 0 alucinaciones y 0 secretos en Git | Trazabilidad `fuente_url` + `verificado`; `.env` y GTFS crudo excluidos en `.gitignore` | Cumplido |
| Trazabilidad en Git | 02-12-2026 | Commits y PRs integrados a `main` | 17 commits y 7 PRs (#26 a #32) verificables entre 22-10 y 02-12-2026 | Cumplido |
| Aceptación móvil y terreno | Pendiente | Capturas, 9 consultas `C1–C9` y 3 corridas | Protocolos y backend listos; ejecución manual en celular pendiente autor | Pendiente autor |

## 5. Cumplimiento de las métricas de los objetivos (corte 03-12-2026 — OE1, OE2, OE3 y OE4)

| Métrica | Meta del proyecto | Prueba que la mide | Resultado obtenido (al 03-12-2026) | Estado |
|---|---|---|---|---|
| **OE1 — Línea base y calidad de datos** | Evaluar plataformas actuales (tiempos, pasos, faltantes y exactitud) y contar con fuentes oficiales L1–L4 | `hito3-hu3-ejecucion.md`, GTFS DTPR y Moovit PDFs | Línea base documentada (`180,25 s`), 539 paraderos, 58 líneas (3 directas Hospital CAE: `107`, `111`, `119`) y 149 horarios DTPR verificados al 01-12-2026; faltan capturas de plataformas base y clasificación de 30 respuestas IA con fuente. | Parcial alto |
| **OE2 — Flujo guiado ≤ 4 pasos y paradero más cercano** | Flujo ≤ 4 pasos (≥ 25% reducción), error < 10 m en ≥ 85% y P95 ≤ 1,5 s | `telegram.service.spec.ts`, `hu3-ubicaciones.ts` e integración | Flujo operativo en **2 a 3 toques** sin escribir; error < 10 m en **95%** (20/20); Maps **100%**; `P95 = 175,59 ms` (sistema, 02-12) y `≤ 432 ms` (integración, 03-12). Falta cronometraje en celular. | Cumple técnicamente; falta medición móvil |
| **OE3 — Agrupación de fuentes y reducción de tiempo ≥ 50%** | Agrupar microbuses, colectivos y radiotaxis verificados reduciendo tiempos ≥ 50% (≤ 90,125 s) | Supabase, `movitech_datos_quilpue_verificados.json` y flujo comparativo | Microbuses DTPR, 2 radiotaxis vigentes y 3 colectivos de Quilpué integrados en el comparativo con latencia backend < 0,5 s. Falta cronometraje en celular y confirmación en terreno de tarifa/trazado de colectivos. | Cumple en arquitectura y microbuses/taxis; parcial en colectivos y móvil |
| **OE4 — Validación frente a lineamientos** | ≥ 8 de 9 consultas cumplen los lineamientos L1–L4 | `hito3-hu4-ejecucion.md` (protocolo `C1–C9` en Telegram) | Protocolo `C1–C9` consolidado (28-11-2026) y backend respaldado en L1, L2 y L4; ejecución móvil a cargo del autor. | Pendiente ejecución manual |

## 6. Registro de commits del Sprint 3

Commits y Pull Requests del Sprint 3, extraídos del historial real de Git del repositorio `https://github.com/benjita-unab/Proyecto-de-titulo` (**22 de octubre al 2 de diciembre de 2026**):

| Hash | Fecha y hora | Mensaje de commit / Pull Request | HU |
|---|---|---|---|
| `bf6d0f38` | 02-12-2026 08:09 | `mejoras proyecto` (generación de 6 evidencias visuales HTML/PNG en `docs/evidencias-pruebas/` y actualización de CSVs de sistema) | HU #7, HU #8 |
| `a6768c52` | 02-12-2026 05:26 | `chore: preparar migracion del backend MoviTech a Railway y coordenadas verificadas` (`backend/railway.json`, `0.0.0.0`, coordenadas auditadas de hitos y flujo de 3 modalidades) | HU #7, HU #8 |
| `a0674446` | 01-12-2026 23:19 | `Merge pull request #32 from benjita-unab/rama.correcion` | PR #32 (HU #7–#10) |
| `866313a9` | 01-12-2026 23:17 | `mejoras app` (carga GTFS DTPR en Supabase, correcciones Moovit `107/111/119/302`, depuración de 32 paraderos de sentido contrario, bajada con Maps, 2 radiotaxis vigentes, 3 colectivos y correcciones técnicas) | HU #7–#10 |
| `97e86350` | 28-11-2026 00:47 | `Merge pull request #31 from benjita-unab/docs/hito3-hu4-comparativa` | PR #31 (HU #10) |
| `4bd33ea7` | 27-11-2026 19:00 | `Merge pull request #30 from benjita-unab/docs/hito3-hu3-linea-base` | PR #30 (HU #9) |
| `f8e1f384` | 27-11-2026 11:43 | `Merge pull request #29 from benjita-unab/docs/hito3-hu2-haversine` | PR #29 (HU #8) |
| `b30b83cf` | 27-11-2026 10:19 | `eviidencia monitoreo y control` | HU #8 |
| `e0c4b86f` | 27-11-2026 10:00 | `comparativa dispositivos` | HU #10 |
| `67afe989` | 27-11-2026 09:07 | `lineamientos plataformas` | HU #9 |
| `58701378` | 27-11-2026 09:01 | `docs: record Hito 3 HU4 comparison tests` | HU #10 |
| `c6caad3f` | 27-11-2026 09:00 | `docs: record Hito 3 HU3 baseline assessment` | HU #9 |
| `f0e7245d` | 27-11-2026 08:59 | `docs: record Hito 3 HU2 test execution` | HU #8 |
| `05f83c14` | 27-11-2026 04:35 | `cambios proyecto` (auditoría de fuentes y migración `migrar-verificacion-fuentes.sql`) | HU #7, HU #8 |
| `aeedc136` | 22-10-2026 17:56 | `Merge pull request #28 from benjita-unab/test/hu6-pruebas-ia` | PR #28 (HU #6) |
| `0406861c` | 22-10-2026 17:54 | `Merge pull request #27 from benjita-unab/test/hu3-pruebas-haversine` | PR #27 (HU #8) |
| `bb4e9139` | 22-10-2026 17:51 | `Merge pull request #26 from benjita-unab/test/hu2-pruebas-comparativo` | PR #26 (HU #7) |
