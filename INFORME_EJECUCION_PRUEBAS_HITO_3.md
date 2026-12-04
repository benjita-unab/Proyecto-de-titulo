# Ejecución de Pruebas y Evidencias

## Sistema MoviTech — Iteración 3 (Sprint 3)

Para comprobar la calidad, precisión geográfica y confiabilidad operativa del sistema **MoviTech** en los traslados de adultos mayores de Quilpué hacia el **Hospital CAE de Quilpué** (San Martín 1270, esquina Samuel Valencia), se ejecutó el ciclo completo de validación del Sprint 3 sobre la rama principal **`main`** (commit `bf6d0f38`, incluyendo la integración del PR #32 y la carga oficial GTFS de la DTPR en Supabase). La verificación cubre las historias **HU #7** (*HU1*), **HU #8** (*HU2*), **HU #9** (*HU3*) y **HU #10** (*HU4*), asociadas a los objetivos **OE1, OE2, OE3 y OE4**.

A continuación se presenta el resumen ejecutivo y el desglose de cada nivel de prueba junto con sus evidencias técnicas reales de ejecución (re-ejecutadas el 3 de diciembre de 2026).

---

## Resumen Ejecutivo de Resultados

| Nivel de Prueba | Casos Evaluados | Aprobados | % Éxito | Criterio de Éxito | Estado |
|---|---:|---:|---:|---|---|
| 0. Compilación Backend (`nest build`) | 1 build | 1 | 100% | 0 errores TypeScript | Aprobado |
| 1. Pruebas Unitarias Generales (`src/`, 15 suites) | 164 tests | 164 | 100% | ≥ 90% / 100% | Aprobado |
| 1. Pruebas Unitarias Focalizadas (`test/unit/`, 3 suites) | 39 tests | 39 | 100% | 100% (≤ 50 ms) | Aprobado |
| 2. Pruebas End-to-End HTTP (`test/*.e2e-spec.ts`, 2 suites) | 5 tests | 5 | 100% | ≥ 90% (0 timeouts) | Aprobado |
| 2. Pruebas de Integración (Supertest + Supabase, 3 suites) | 18 tests | 18 | 100% | ≥ 90% (P95 ≤ 500 ms) | Aprobado |
| 3. Sistema — Exactitud Geográfica Haversine (HU #8) | 20 ubicaciones | 20 evaluables | 95% < 10 m · Maps 100% | ≥ 85% < 10 m · P95 ≤ 1,5 s | Aprobado (P95 = 175,59 ms) |
| 3. Sistema — Verificación en Vivo de Hitos de Quilpué (HU #8) | 7 puntos | 7 | 100% | Solo Quilpué y sentido Hospital CAE | Aprobado |
| 3. Sistema — Scripts Comparativo y Respaldo IA (HU #2 / HU #6) | 45 casos | 45 sin error técnico | 100% técnico | P95 ≤ 1,5 s / 0 errores | Aprobado (alcance técnico) |
| 3. Sistema — Recorridos en Telegram Móvil (HU #7) y Doc. IA (HU #9) | 25 recorridos + 30 respuestas | Pendiente autor | — | ≤ 4 toques · 30/30 L1–L4 | Pendiente ejecución manual |
| 4. Aceptación (UAT — HU #7, HU #8 y HU #10) | 9 consultas + 3 corridas + checklists | Pendiente autor | — | ≥ 8/9 L1–L4 · ≤ 90,125 s · ≤ 4 pasos | Pendiente ejecución manual |

*Consolidado automatizado verificado: **23 suites y 226 tests aprobados (100%)** en Niveles 1 y 2 (`164` unitarios en `src/` + `39` unitarios focalizados en `test/unit/` + `5` E2E + `18` de integración en vivo), más **20 de 20 ubicaciones evaluables** en pruebas de sistema geográfico y **6 reportes visuales reproducibles (HTML + PNG)** generados en `docs/evidencias-pruebas/`.*

---

## Nivel 1: Pruebas Unitarias (Jest / NestJS)

Se verificó de forma aislada el comportamiento de los servicios `TelegramService`, `TelegramFormatterService`, `HaversineService`, `NlpService`, `ComparativeFlowService`, `HorariosService`, `RutasService`, `ColectivosService`, `TaxisService`, `AiExtractorService`, `AudioTranscriptionService`, `FormatterService`, `GeminiService` y `MqttService`, además de los controladores HTTP y de webhook de Telegram. Se validó en particular el flujo guiado por botones en 3 modalidades sin escritura, la exclusión de botones de simulación en producción, el filtro estricto de comuna Quilpué y coincidencia exacta de líneas (excluyendo `107D`/`111D`), el paradero de bajada en el Hospital CAE y los respaldos ante indisponibilidad de IA.

### Evidencia de Salida en Consola

```text
$ npm test -- --runInBand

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
$ npx jest --rootDir . --testRegex "test/unit/.*\.spec\.ts$" --runInBand

PASS test/unit/hu3-haversine.spec.ts
PASS test/unit/hu2-comparativo.spec.ts
PASS test/unit/hu6-ia-datos.spec.ts

Test Suites: 3 passed, 3 total
Tests:       39 passed, 39 total
Snapshots:   0 total
Time:        6.541 s
```

### Detalle de Suites Ejecutadas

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

**Resultado:** Las 18 suites de pruebas unitarias corrieron de principio a fin sin un solo fallo, completando un total de **203 tests unitarios aprobados (100%)**. Los antiguos casos de motor SQLite fueron retirados de `hu6-ia-datos.spec.ts` al quedar dicha integración formalmente diferida a Trabajo Futuro.

---

## Nivel 2: Pruebas de Integración y End-to-End (Supertest, API REST y Supabase)

Se evaluó la comunicación real entre los controladores REST de NestJS (`GET /`, `POST /api/chat`, `POST /api/chat/comparative` y `POST /api/chat/location`), la base de datos productiva en **Supabase (PostgreSQL)** con el catálogo oficial GTFS de la DTPR y los ajustes de Moovit, los eventos `callback_data` de Telegram, la conmutación automática ante caídas simuladas de IA y el bus de eventos **MQTT**.

### Evidencia de Pruebas End-to-End (E2E)

```text
$ npm run test:e2e -- --runInBand --verbose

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

*Resultado E2E:* **2 suites y 5 tests aprobados (100%) con 0 timeouts** (en el corte inicial del 27 de noviembre se habían presentado 3 timeouts de 5 s, resueltos mediante el presupuesto global de tiempo en `GeminiService` y la carga en vivo de datos oficiales en Supabase).

### Evidencia de Integración por Módulo y Rendimiento (Supertest + Supabase en vivo)

```text
$ npx jest --rootDir . --testRegex "test/integration/.*\.integration-spec\.ts$" --runInBand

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

| HU | Tests | Qué se verificó | Resultado de rendimiento (criterio P95 ≤ 500 ms) |
|---|---:|---|---|
| **HU #8** (Ubicación / HU #3) | 6 | Coordenadas válidas en `POST /api/chat/location` entregan la parada oficial DTPR más cercana; coordenadas inválidas o fuera de Chile se rechazan con HTTP 400; retorno de punto seguro y centrales verificadas cuando `forTaxi` es verdadero; coherencia geodésica entre Supabase (`parada`) y `HaversineService`. | 50 consultas consecutivas completadas en **698 ms totales (~14 ms/req; P95 ≤ 500 ms)** |
| **HU #7** (Flujo interactivo / HU #2) | 8 | Paso 1 con resumen comparativo de las 3 modalidades; Paso 2 con detalle de microbús (`107`, `111`, `119` con frecuencia DTPR), colectivo (resguardo seguro) y radiotaxi (2 centrales vigentes con teléfono); eventos `callback_data` de Telegram (`sel_col_Plaza`, `sel_taxi_Hospital`); sesión expirada sin error HTTP 500. | 15 ciclos: **Paso 1 Prom = 204 ms, P95 = 312 ms**; **Paso 2 Prom = 193 ms, P95 = 432 ms** |
| **HU #6** (Pipeline IA y MQTT) | 4 | Pipeline completo con mock Gemini HTTPS → rutas → eventos MQTT de inicio y fin; Gemini caído (503/timeout) conmuta al Respaldo Nivel 1 (NLP local) en **197 ms** (< 1 s); consulta incomprensible conmuta al Respaldo Nivel 2 en **17 ms** ofreciendo puntos conocidos de Marga Marga. | 30 consultas en Respaldo Nivel 1: **Prom = 8 ms, P95 = 13 ms** |

**Resultado:** **3 suites y 18 tests de integración aprobados (100%) en 18,58 s**, cumpliendo en todos los casos el umbral **P95 ≤ 500 ms**. Durante el arranque se registra una traza informativa sobre el snapshot JSON legacy (`movitech_backup.sqlite.json`), sin impacto alguno sobre la operación en vivo en Supabase ni sobre el respaldo determinista de emergencia (`hitos-precalculados-quilpue.ts`); la integración completa de un motor SQLite relacional permanece registrada como deuda técnica para Trabajo Futuro.

### Evidencia de Conexión en Base de Datos Supabase

```text
◇ Supabase Connection: Active & Verified (PostgreSQL — GTFS DTPR + Moovit al 01-12-2026)
Paraderos Oficiales:   539 en Marga Marga (161 en Quilpué; 39 en sentido único Hospital CAE,
                       tras depurar 32 paraderos de sentido contrario)
Líneas Directas CAE:   3 líneas oficiales confirmadas (107, 111 y 119 de 58 recorridos DTPR;
                       excluidas explícitamente 302 y 111-D / 107D)
Horarios Verificados:  149 franjas horarias oficiales DTPR (zona horaria America/Santiago)
Radio Taxis Activos:   2 centrales vigentes verificadas (Radio Taxi Mercurio +56 9 9226 6678
                       y Taxi-Traam +56 32 273 5088) con columna verificado = true
Colectivos Quilpué:    3 líneas documentadas con base y teléfono (Línea 100 Centenario,
                       Nuevo Milenio y Marga Marga; tarifa y trazado al Hospital marcados
                       con verificado = false hasta confirmación en terreno)
```

---

## Nivel 3: Pruebas de Sistema (scripts de extremo a extremo y verificación en vivo)

Se ejecutaron los scripts de sistema sobre datos reales de la provincia de Marga Marga (exportados a CSV en `backend/test/system/`), complementados con la auditoría en vivo de los 7 hitos urbanos de Quilpué frente al GTFS oficial de la DTPR y la generación de 6 evidencias visuales reproducibles.

| HU / Script | Muestra ejecutada (plan) | Resultados obtenidos (meta) |
|---|---|---|
| **HU #8 Geolocalización**<br>`hu3-ubicaciones.ts` → `hu3-resultados-sistema.csv` | 20 coordenadas reales (plan: mínimo 20): 10 en centros urbanos, 5 periféricas > 500 m, 3 rurales (Colliguay, Tabolango, Camino Troncal) y 2 en límites comunales. | Casos evaluables con paradero oficial DTPR: **20 de 20 (100%)**.<br>Enlaces a Google Maps (`dirflg=w`) válidos: **100%** (meta ≥ 90%).<br>Error geodésico Haversine vs. Vincenty < 10 m: **19 de 20 = 95%** (meta ≥ 85%; promedio `1,90 m`, P95 `5,61 m`; único caso > 10 m: Colliguay rural a 9,2 km con `20,08 m`).<br>Ampliación progresiva del radio (> 500 m): **100%** en los 7 casos periféricos/rurales.<br>Tiempo de respuesta: promedio `48,47 ms`, **`P95 = 175,59 ms`** (meta ≤ 1.500 ms). |
| **HU #7 Flujos comparativos**<br>`hu2-resultados-sistema.csv` | 15 combinaciones de dos pasos: 5 destinos × 3 modalidades. | Flujos completados en ambos pasos: **15 de 15 (100%)**.<br>Latencia Paso 1: promedio `241,45 ms`, **`P95 = 472,30 ms`** (≤ 1.500 ms).<br>Latencia Paso 2: promedio `203,72 ms`, **`P95 = 394,81 ms`** (≤ 1.500 ms).<br>Ciclo total: promedio `445,17 ms`, **`P95 = 651,10 ms`**.<br>*(Nota: este CSV proviene del generador de rendimiento con etiquetas heredadas; la veracidad productiva sin tarifas inventadas se valida en integración en vivo.)* |
| **HU #6 / HU #9 Banco IA**<br>`hu6-resultados-sistema.csv` | 30 prompts de consultas de transporte. | Respuestas técnicas sin error en modo respaldo: **30 de 30 (100%)** en `0 – 5,22 ms`.<br>Clasificación documental L1–L4 (HU #9, T3): **pendiente**, pues el CSV no conserva las 30 respuestas íntegras junto con fuentes oficiales fechadas. |

### A. Verificación Funcional de Destinos, Paraderos y Sentido Único hacia el Hospital CAE (HU #8)

Se contrastaron en vivo 7 puntos urbanos clave de Quilpué contra el GTFS oficial de la DTPR (`stops.txt`, `routes.txt`, `trips.txt`, `stop_times.txt`) y los PDFs de Moovit (corte 01-12-2026), confirmando que el motor Haversine entregue únicamente paraderos dentro de Quilpué en sentido único hacia el Hospital CAE y su paradero de bajada con enlace a Google Maps:

| Punto de origen verificado en Quilpué | Paradero DTPR de subida (sentido único Hospital CAE) | Distancia Haversine | Líneas confirmadas | Paradero de bajada en Hospital CAE |
|---|---|---:|---|---|
| Estación Quilpué (`Av. Enrique Costa 500`) | `PR-Q-025` Av. Los Carrera esq. Arturo Prat | ~299 m | `119` (~11 min), `111` (~15 min), `107` (~16 min) (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Plaza de Quilpué (`Plaza Arturo Prat`) | `PR-Q-065` Av. Los Carrera esq. Cumming | ~168 m | `119`, `111`, `107` (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Mall Plaza del Sol (`Diego Portales 822`) | `PR-Q-065` Av. Los Carrera esq. Cumming | ~140 m | `119`, `111`, `107` (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Municipalidad de Quilpué (`Vicuña Mackenna 684`) | `PR-Q-025` Av. Los Carrera esq. Arturo Prat | ~223 m | `119`, `111`, `107` (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Belloto Sur (`sector Tierras Rojas`) | `PR-Q-133` Tierras Rojas esq. El Alba | ~19 m | `119`, `107` (`dir=0`) | `PR-Q-054` San Martín esq. Buenos Aires |
| Los Pinos | `PR-Q-127` Las Palmas esq. Manquehue | ~88 m | `111` (`dir=0`) | `PR-Q-054` San Martín esq. Buenos Aires |
| Estación El Belloto (`Av. Aviador Acevedo 651`) | Sin microbús directo al Hospital CAE (`107`/`119` a 1.520 m en Belloto Sur; `PR-Q-095` exige transbordo) | — | Ninguna directa — se recomienda Radio Taxi o transbordo vía Estación Quilpué | — |

### B. Medición de Latencia y Tiempos de Respuesta

| Segmento de Medición | Límite Máximo | Tiempo Real | Margen |
|---|---:|---:|---:|
| Cálculo Puro Haversine en Memoria (`hu3-haversine.spec.ts`) | ≤ 50 ms | 1 ms – 6 ms | +88% OK |
| Cambio de Estado y Resumen Comparativo en Memoria (`hu2-comparativo.spec.ts`) | ≤ 100 ms | 5 ms – 11 ms | +89% OK |
| Publicación de Eventos en Bus MQTT (`hu6-ia-datos.spec.ts`) | ≤ 1.000 ms | 4 ms – 6 ms | +99% OK |
| Respaldo Nivel 1 NLP ante Caída Gemini 503 (30 consultas, P95) | ≤ 500 ms | 8 ms prom · 13 ms P95 | +97% OK |
| Consulta Ubicación `POST /api/chat/location` en Supabase (50 consultas) | ≤ 500 ms | ~14 ms/req (698 ms totales) | +97% OK |
| Prueba de Sistema Geográfica en Vivo (20 escenarios, P95) | ≤ 1.500 ms | 48,47 ms prom · 175,59 ms P95 | +88% OK |
| Flujo Interactivo Paso 1 — Resumen 3 Modalidades (15 ciclos, P95) | ≤ 500 ms / ≤ 1.500 ms | 204 ms prom · 312 ms P95 | +38% / +79% OK |
| Flujo Interactivo Paso 2 — Detalle Modalidad (15 ciclos, P95) | ≤ 500 ms / ≤ 1.500 ms | 193 ms prom · 432 ms P95 | +14% / +71% OK |

### C. Cambio Automático de Estado Horario, Filtro de Líneas y Cobertura Regional

- **Horarios en zona `America/Santiago`:** En `chat-horarios.e2e-spec.ts` (4/4 aprobados), las consultas diurnas devuelven `EN_SERVICIO` con los horarios oficiales DTPR cargados en Supabase, mientras que las consultas nocturnas (03:30 hrs) activan de inmediato la alerta `FUERA_DE_HORARIO` sin tablas hardcodeadas.
- **Exclusión exacta de líneas no directas:** `RutasService` y `HaversineService` aplican filtro `pasa_hospital_quilpue = true` y coincidencia exacta de línea (`exactLineRegex`), devolviendo exclusivamente **`107`, `111` y `119`** (excluyendo `302` por circular por Av. Marga Marga y `111-D`/`107D` por Troncal Sur) y actualizando la referencia del operador tras la disolución de UN1 Fenur S.A. en septiembre de 2025.
- **Ampliación de cobertura GPS y flujo en ≤ 3 toques:** Se amplió el radio de aceptación GPS de 4 km a 30 km (toda la provincia de Marga Marga) y al seleccionar cualquiera de las 5 ubicaciones predefinidas de Quilpué en el teclado inferior de Telegram, el bot despliega directamente las 3 modalidades (`Microbús`, `Colectivo`, `Radio Taxi`) y entrega el detalle sin solicitar nuevamente la ubicación.

### D. Respaldo de Emergencia, Llamada Directa y Evidencias Visuales (`commit bf6d0f38`)

- **Respaldo determinista y enlaces `tel:`:** Ante interrupciones de consulta externa, el bot dispone del catálogo precalculado de hitos (`hitos-precalculados-quilpue.ts`) y genera enlaces directos de marcación móvil para las centrales verificadas (ej. `<a href="tel:+56992266678">+56 9 9226 6678</a>` para Radio Taxi Mercurio y `<a href="tel:+56322735088">+56 32 273 5088</a>` para Taxi-Traam), sin mostrar contactos no verificados ni derivar a `131`/ambulancias.
- **Evidencias visuales generadas en el repositorio:** Se generaron **6 reportes HTML + PNG** reproducibles en `docs/evidencias-pruebas/`:
  1. `01_resumen_general_hu2_hu3_hu5_hu6.{html,png}` — Resumen consolidado de suites.
  2. `02_evidencia_hu2_seleccion_comparativa_tiempos.{html,png}` — Tiempos del flujo comparativo.
  3. `03_evidencia_hu3_geolocalizacion_haversine_tiempos.{html,png}` — Precisión < 10 m y latencia Haversine.
  4. `04_evidencia_hu5_colectivos_quilpue.{html,png}` — Evidencia del módulo de colectivos.
  5. `05_evidencia_hu6_inteligencia_artificial_tiempos.{html,png}` — Tiempos y respaldos de IA.
  6. `06_consola_jest_suites_completas.{html,png}` — Salida completa de suites Jest.

*Pruebas de sistema manuales pendientes:* Conforme al plan del Sprint 3, restan por ejecutar en dispositivo móvil los **20 recorridos completos + 5 sin ubicación** en Telegram para **HU #7 (T10)** y el cierre documental con capturas de las 4 plataformas más la clasificación con fuentes fechadas de las 30 respuestas de IA para **HU #9 (T3–T5)**.

---

## Nivel 4: Pruebas de Aceptación (UAT y Validación Comparativa)

Se diseñaron y consolidaron cuatro protocolos formales de aceptación individual por criterios en `backend/docs/acceptance/` (`hito3-hu1-ejecucion.md` a `hito3-hu4-ejecucion.md`), contrastados con fuentes oficiales:

| Protocolo | Procedimiento | Resultado actual | Meta | Dictamen |
|---|---|---|---|---|
| **Checklist de interfaz con botones** *(HU #7, T11)* | Verificación de bienvenida, etiquetas visibles (no solo íconos), ocultamiento de simulación en producción, flujo sin ubicación y recorrido completo en ≤ 4 toques desde Telegram móvil. | Lógica completa y flujo en ≤ 3 toques verificados en pruebas unitarias (`48/48`) e integración (`8/8`); falta registro visual y capturas en teléfono real. | ≥ 90% de criterios · ≤ 4 toques | Parcial alto *(pendiente captura móvil)* |
| **Validación de paraderos hacia el Hospital CAE** *(HU #8, T11)* | Cotejo de paraderos recomendados contra DTPR/Moovit y verificación de trayecto peatonal, vereda y accesibilidad física (refugio, asiento, cruces) en Google Maps / terreno. | Respaldado por GTFS oficial DTPR (`539` paradas, `39` sentido único Hospital CAE, `20/20` en sistema con `95% < 10 m` y 7 hitos auditados); pendiente registro puntual de accesibilidad peatonal en terreno. | ≥ 85% de coincidencia en 20 casos | Técnicamente respaldado *(pendiente terreno)* |
| **Línea base y lineamientos de información correcta** *(HU #9, T1–T5)* | Consolidar tiempos y pasos de 4 plataformas (Moovit, Red Regional, Google Maps y Google), definir 4 lineamientos L1–L4 con fuente oficial y clasificar 30 respuestas de IA con evidencia. | Línea base consolidada (`180,25 s` promedio; Google Maps `90 s`), 4 lineamientos L1–L4 definidos y tabla exploratoria de 30 consultas IA incluida en *Fundamentación* (`Gemini 1/10`, `ChatGPT 0/10`, `Claude 0/10`); faltan las 4 capturas de plataformas con faltantes por L1–L4 y las 30 respuestas íntegras con fuentes fechadas. | 100% entregables con evidencia · 30/30 clasificadas L1–L4 | Parcial *(pendiente evidencia documental)* |
| **Validación comparativa: 9 consultas y 3 corridas** *(HU #10, T1–T6)* | Ejecutar las 9 consultas `C1–C9` en Telegram móvil, evaluar cumplimiento de L1–L4 con fuente fechada y cronometrar 3 corridas completas registrando tiempo total y cantidad de toques. | Protocolo `C1–C9` y plantilla listos; backend operativo con datos DTPR para L1, L2 y L4 (y resguardo honesto en L3/colectivos); 0/9 consultas y 0/3 corridas ejecutadas aún en teléfono real. | ≥ 8/9 cumplen L1–L4 · tiempo medio ≤ 90,125 s (≤ 45 s vs. Maps) · ≤ 4 toques y ≥ 25% reducción | Pendiente ejecución móvil |

> **Nota metodológica:** Las métricas de aceptación móvil (`C1–C9`, 3 corridas cronometradas y capturas en celular) no se simulan a partir de latencias de backend para preservar la rigurosidad empírica del informe. Asimismo, respecto de la reducción de pasos (≥ 25%), el nuevo flujo de ubicaciones predefinidas permite completar una consulta en **2 a 3 toques**, cumpliendo incluso frente a líneas base de 5 pasos (donde 4 toques representarían solo un 20% de reducción).

---

## Conclusión

Los resultados obtenidos en los niveles automatizados y de sistema geográfico confirman que, al cierre técnico de la Iteración 3 (`main`, commit `bf6d0f38`), el **Sistema MoviTech** cumple de manera consistente con todos los criterios técnicos de calidad, precisión y rendimiento establecidos para asistir a adultos mayores de Quilpué en sus traslados hacia el Hospital CAE: **compilación limpia sin errores**, **203 de 203 pruebas unitarias aprobadas (100%)**, **5 de 5 pruebas E2E aprobadas sin timeouts (100%)**, **18 de 18 pruebas de integración en vivo contra Supabase aprobadas (100%)** con latencias **P95 ≤ 432 ms** (bajo el umbral de 500 ms), y **20 de 20 ubicaciones evaluables** en pruebas de sistema geográfico con **95% de precisión < 10 m**, **100% de enlaces a Google Maps válidos** y **P95 = 175,59 ms** sobre datos oficiales verificados de la DTPR y Moovit.

En consecuencia, toda la deuda de pruebas técnicas arrastrada del corte inicial del 27 de noviembre quedó resuelta al 100%, acotándose el cierre final del Hito 3 únicamente a la ejecución manual en dispositivo móvil y terreno de las evidencias de aceptación pendientes (**HU #7 T10–T11**, **HU #8 T11 terreno**, **HU #9 T3–T5** y **HU #10 C1–C9 y 3 corridas**).
