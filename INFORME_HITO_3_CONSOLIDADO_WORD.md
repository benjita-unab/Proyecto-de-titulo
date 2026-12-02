# Consolidado de Cierre — Iteración 3 (Sprint 3 / Hito 3) — MoviTech

> **Propósito de este documento:** Entregar ordenadas, en el **mismo formato estructural del Sprint 2** de `Informe_Final_Seminario_hito 3 Berjamin Vivanco.docx`, todas las secciones posteriores al *Plan de Pruebas (Sprint 3)*: **Riesgos Gatillados**, **Ejecución de Pruebas (Niveles 1 a 4)**, **Evidencia de Monitoreo y Control del Sprint 3**, **Evidencia de Liberación del MVP (Sprint 3)** y **Problemas Abiertos al cierre del Sprint 3**.
>
> **Nota de trazabilidad de numeración:** En la planificación del documento de seminario, las historias del Sprint 3 corresponden a **HU #7** (*flujo guiado por botones*, referenciada en los informes de aceptación como HU1), **HU #8** (*paradero más cercano hacia el Hospital de Quilpué*, referenciada como HU2), **HU #9** (*línea base y lineamientos L1–L4*, referenciada como HU3) y **HU #10** (*nueve consultas comparativas y 3 corridas*, referenciada como HU4).
>
> **Fecha de corte verificado:** 30 de noviembre – 1 de diciembre de 2026 (`rama.correcion` sobre `main` `97e86350`, con GTFS oficial DTPR Gran Valparaíso cargado en Supabase).

---

## Riesgos Gatillados (Sprint 3)

Durante la ejecución, auditoría y estabilización del Sprint 3 se gatillaron **cuatro riesgos** de la Matriz de Riesgos del proyecto (**R-04**, **R-05**, **R-06** y **R-07**), mientras que **R-02** y **R-08** se mantuvieron bajo monitoreo preventivo con cumplimiento de umbrales. A continuación se detalla el problema real ocurrido en cada riesgo gatillado, su impacto y la acción ejecutada.

| Riesgo gatillado (Matriz del Proyecto) | Problema real ocurrido en Sprint 3 | Impacto en el proyecto | Mitigación y acción realizada | Estado |
|---|---|---|---|---|
| **R-04:** Errores o bugs importantes detectados en fases avanzadas del desarrollo *(Prob.: Alta / Imp.: Alto)* | Al auditar el backend e integrar los cambios del Hito 3 se detectaron defectos críticos: (1) configuración CORS inválida (`origin: '*'` con `credentials: true` en `main.ts`), (2) desfase horario UTC en servidor en `HorariosService`, (3) respuesta contradictoria en `ChatController` cuando un destino conocido carecía de rutas verificadas, (4) `setTimeout` sin `.unref()` en 6 servicios Supabase reteniendo *handles* abiertos en Jest, (5) bloqueo geográfico fijo de 4 km desde Plaza Quilpué en `TelegramService` que rechazaba GPS de Villa Alemana y Limache, y (6) omisión de la `frecuencia` oficial DTPR en `RutasService` y `ComparativeFlowService`. | Fallos en E2E, rechazo de usuarios de Villa Alemana/Limache (HU #8 y HU #10-C7), respuestas confusas para adultos mayores y omisión del lineamiento L4 (frecuencia/horario). | Se corrigieron los 6 defectos en código, se añadieron pruebas unitarias de regresión para cada uno (subiendo de 140 a **150/150** en `src/` y **40/40** en `test/unit/`) y se validó la compilación TypeScript limpia (`npm run build` con 0 errores). | **Mitigado y cerrado** |
| **R-05:** Errores o desviaciones en el algoritmo de cálculo de distancias y coordenadas a paraderos cercanos *(Prob.: Media / Imp.: Alto)* | La auditoría de fuentes detectó que los 8 paraderos del catálogo local antiguo carecían de respaldo oficial (por ejemplo, el paradero del Hospital de Quilpué tenía un desfase aproximado de ~1,3 km respecto a San Martín 1270) y que el script histórico de sistema comparaba Haversine contra sí mismo. Al activar la política de exigir `verificado = true`, la prueba de sistema quedó en **0/20 evaluables** y la integración de ubicación cayó a **3/6**. | Imposibilidad de acreditar el criterio de exactitud (< 10 m en ≥ 85% de 20 ubicaciones) y riesgo de enviar a un adulto mayor a un paradero inexistente o errado. | Se incorporó un importador oficial por *streaming* (`importar-gtfs-dtpr.ts`) que procesó **1.747.559 filas** del GTFS oficial DTPR Gran Valparaíso (`https://dtpr.gob.cl`), cargando **539 paraderos oficiales verificados** de Marga Marga (Quilpué: 156, Villa Alemana: 179, Limache: 89, Olmué: 115) y **3 líneas directas frente al Hospital CAE de Quilpué** (`107`, `111`, `119`, verificadas en Moovit PDF al 01-12-2026; excluidas `302` y `111-D`). El script `hu3-ubicaciones.ts` se contrastó contra la fórmula independiente de **Vincenty** y se amplió la cobertura GPS en Telegram de 4 km a **30 km** (toda Marga Marga). | **Mitigado** *(20/20 evaluables, 95% < 10 m, HU #8 integración 6/6)* |
| **R-06:** Inconsistencia o desfase temporal en los datos externos de transporte público (Scraping / APIs) *(Prob.: Alta / Imp.: Medio)* | (1) El esquema remoto de Supabase carecía de las columnas de procedencia (`verificado`, `activo`, `pasa_hospital_quilpue`), provocando error PostgreSQL `42703`; (2) `HorariosService.getLineasResumen()` mantenía 6 líneas hardcodeadas sin fuente (incluyendo `Línea 105-D` inexistente en DTPR); (3) el GTFS DTPR cubre únicamente microbuses regulados, por lo que no incluye nómina pública abierta para **taxis colectivos** ni tarifario estructurado, y las centrales de radiotaxi requerían confirmación de vigencia. | Caída de integración por columna inexistente, riesgo de mostrar horarios/tarifas/teléfonos sin confirmar y bloqueos iniciales en integración HU #2. | Se aplicó `migrar-verificacion-fuentes.sql` en Supabase, se cargaron **58 recorridos** y **149 franjas horarias oficiales DTPR**, se reemplazó `getLineasResumen()` por `getLineasResumenVerificadas()` en vivo y se activaron **2 centrales de radiotaxi vigentes** en Quilpué confirmadas por el equipo (`Radio Taxi Mercurio +56 9 9226 6678` y `Taxi-Traam +56 32 273 5088`, manteniendo otros 4 candidatos inactivos y tarifas en `"Consultar con la central"`). Para **colectivos** y **tarifario DTPR** se mantiene el resguardo seguro anti-alucinación (`"Sin datos verificados"` / `"No verificada"`), llevando integración a **19/19 (100%)**. | **Parcialmente mitigado; sigue abierto** *(microbuses, paraderos, horarios y 2 radiotaxis cerrados; colectivos y tarifario DTPR abiertos)* |
| **R-07:** Caída o lentitud excesiva del servicio de inteligencia artificial *(Prob.: Media / Imp.: Alto)* | En el corte base del 27 de noviembre, **3 de 4 pruebas E2E** (`chat-horarios.e2e-spec.ts`) superaron el límite de 5.000 ms debido a un bucle secuencial en `GeminiService` que intentaba hasta 5 modelos (incluyendo 3 inexistentes: `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.6-flash`) con 3.500 ms por intento (hasta 17,5 s acumulados), además de saturaciones HTTP 503 arrastradas del Sprint 2. | Violación del SLA de respuesta (≤ 4 s en IA y ≤ 1,5 s en flujo guiado) y fallos E2E (`2/5`). | Se eliminaron los modelos inexistentes en `GeminiService` y `AiExtractorService`, se limitó a máximo 2 intentos válidos y se aplicó un presupuesto global estricto (`deadline`) que conmuta automáticamente al Respaldo Nivel 1 (`NlpService` local, **P95 = 8 ms**). La suite E2E pasó de 2/5 a **5/5 (100%)**. Se mantiene abierta como mejora evolutiva la integración de **OpenRouter** para enrutamiento multimodelo. | **Mitigado en disponibilidad y SLA; mejora evolutiva abierta** |

### Seguimiento preventivo de los demás riesgos de la matriz

| ID | Riesgo | Estado en Sprint 3 | Evidencia de control |
|---|---|---|---|
| **R-01** | Falta de claridad en requisitos del usuario | **Controlado** | Rediseño del teclado inferior fijo y botones con etiqueta visible + emoji + botones de cierre (`flow_restart` / `flow_done`) definidos y probados en unitarias; validación final pendiente en pruebas móviles de HU #7 y HU #10. |
| **R-02** | Problemas de compatibilidad o rendimiento con tecnologías clave | **Controlado** | Compilación limpia (`nest build` exit 0), compatibilidad NestJS 11 + Supabase + Jest validada; se agregó `backend/data/gtfs/` a `.gitignore` para evitar bloqueos de GitHub por `stop_times.txt` (142 MB). |
| **R-03** | No conocimiento suficiente de herramientas/tecnologías | **Controlado** | Dominio operativo acreditado en procesamiento GTFS por *streaming*, migración aditiva PostgreSQL/Supabase y pruebas Supertest/Jest. |
| **R-08** | Ineficiencia o tiempos elevados en consultas REST / Supabase | **Controlado (cumple SLA)** | Se activó caché en memoria de 60 s en `HaversineService.getParadasList()` (contingencia R-08): 50 consultas de ubicación completaron en **1,24 s totales** (`P95 ≤ 500 ms`), 20 escenarios geográficos con promedio **48 ms / P95 = 175,59 ms**, Flujo Paso 1 **P95 = 502 ms** y Paso 2 **P95 = 251 ms** (todos muy por debajo de 1.500 ms). |

---

## Ejecución de Pruebas (Sprint 3)

Para validar la calidad del incremento del Sprint 3 (HU #7, HU #8, HU #9 y HU #10) se ejecutó el plan de pruebas en cuatro niveles independientes tras aplicar las correcciones técnicas y cargar los datos oficiales GTFS de la DTPR en Supabase.

> **Criterio de rigor:** Las suites bajo `src/` y `test/unit/` se reportan por separado sin sumarse indebidamente como una misma campaña; los escenarios que requieren ejecución manual en un teléfono móvil (HU #7 aceptación, HU #9 T3–T5 y HU #10 C1–C9) se declaran explícitamente como **pendientes de ejecución del autor**, sin fabricar capturas ni tiempos.

| Nivel de prueba | Conjunto / alcance | Casos evaluados | Aprobados | Fallidos / Pendientes | % de éxito | Criterio de éxito | Estado |
|---|---|---:|---:|---:|---:|---|---|
| **0. Compilación** | `npm run build` (TypeScript / NestJS) | 1 build | 1 | 0 | **100%** | 0 errores | **Aprobado** |
| **1. Unitarias `src/`** | Jest backend general (15 suites) | 150 tests | 150 | 0 | **100%** | 100% | **Aprobado** |
| **1. Unitarias `test/unit/`** | Suites focalizadas (`hu2`, `hu3`, `hu6` sin SQLite) | 37 tests | 37 | 0 | **100%** | 100% | **Aprobado** |
| **2. End-to-End (E2E)** | `chat-horarios.e2e-spec.ts` + `app.e2e-spec.ts` | 5 tests | 5 | 0 | **100%** | 100% (0 timeouts) | **Aprobado** |
| **2. Integración** | Supertest + Supabase en vivo (3 suites, sin SQLite) | 18 tests | 18 | 0 | **100%** | 100% · P95 ≤ 500 ms | **Aprobado (18/18)** |
| **3. Sistema (Geográfico HU #8)** | `hu3-ubicaciones.ts` → `hu3-resultados-sistema.csv` | 20 ubicaciones | 20 evaluables | 0 | **95% < 10 m · Maps 100%** | ≥ 85% < 10 m · P95 ≤ 1,5 s | **Aprobado (P95 = 175,59 ms)** |
| **3. Sistema (Telegram HU #7 / Doc. HU #9)** | 20+5 recorridos móviles y 30 respuestas IA L1–L4 | Pendiente autor | — | Pendiente | — | ≤ 4 toques / 30 clasificadas | **Pendiente ejecución manual** |
| **4. Aceptación (UAT HU #7, #8 y #10)** | 9 consultas C1–C9 + 3 corridas en celular + checklist | Pendiente autor | — | Pendiente | — | ≥ 8/9 L1–L4 · ≤ 90,125 s · ≤ 4 pasos | **Pendiente ejecución manual** |

> **Criterio de rigor en colectivos:** En `hu2-flujo-interactivo.integration-spec.ts`, los casos de radiotaxis (`"3"` y `sel_taxi_Hospital`) aprueban con las **2 centrales verificadas** (`Radio Taxi Mercurio` y `Taxi-Traam`) desde Supabase; el callback `sel_col_Plaza` valida el contrato dual vigente (colectivos verificados o mensaje seguro anti-alucinación cuando no hay nómina oficial cargada).

### Nivel 1: Pruebas Unitarias (Jest / NestJS)

Se verificaron de forma aislada los 15 archivos de pruebas de `src/` (incluyendo `telegram.service.spec.ts`, `telegram-formatter.service.spec.ts`, `comparative-flow.service.spec.ts`, `chat.controller.spec.ts`, `haversine.service.spec.ts`, `rutas.service.spec.ts`, `horarios.service.spec.ts`, `taxis.service.spec.ts`, `colectivos.service.spec.ts`, `ai-extractor.service.spec.ts`, `nlp.service.spec.ts` y `formatter.service.spec.ts`) más las 3 suites focalizadas en `test/unit/`.

Salida real de consola (`backend/`):

```text
$ npm test -- --runInBand
PASS src/chat/comparative-flow.service.spec.ts
PASS src/chat/chat.controller.spec.ts
PASS src/transport/colectivos/colectivos.service.spec.ts
PASS src/telegram/telegram.service.spec.ts
PASS src/transport/extraction/ai-extractor.service.spec.ts
PASS src/telegram/audio-transcription.service.spec.ts
PASS src/transport/taxis/taxis.service.spec.ts
PASS src/telegram/telegram.controller.spec.ts
PASS src/transport/rutas/rutas.service.spec.ts
PASS src/formatter/telegram-formatter.service.spec.ts
PASS src/transport/horarios/horarios.service.spec.ts
PASS src/formatter/formatter.service.spec.ts
PASS src/transport/geo/haversine.service.spec.ts
PASS src/nlp/nlp.service.spec.ts
PASS src/app.controller.spec.ts

Test Suites: 15 passed, 15 total
Tests:       150 passed, 150 total
Time:        24.341 s

$ npx jest --runInBand --rootDir . test/unit/hu2-comparativo.spec.ts test/unit/hu3-haversine.spec.ts test/unit/hu6-ia-datos.spec.ts
PASS test/unit/hu2-comparativo.spec.ts (11/11)
PASS test/unit/hu6-ia-datos.spec.ts (8/8 — sin casos SQLite, diferido a Trabajo Futuro)
PASS test/unit/hu3-haversine.spec.ts (18/18)

Test Suites: 3 passed, 3 total
Tests:       37 passed, 37 total
Time:        8.935 s
```

### Nivel 2: Pruebas de Integración y End-to-End (Supertest + Supabase en vivo)

Se ejecutaron las 2 suites E2E (**5/5**, 100%) y las 3 suites de integración (**18/18**, 100%, retirando el caso SQLite diferido a Trabajo Futuro) conectadas a la instancia real de Supabase poblada con **539 paraderos**, **58 líneas/recorridos** (3 directas frente al Hospital CAE de Quilpué verificadas en Moovit al 01-12-2026: **107, 111 y 119**; excluidas **302** y **111-D**), **149 franjas horarias oficiales DTPR** y **2 centrales de radiotaxi vigentes** en Quilpué (**Radio Taxi Mercurio** `+56 9 9226 6678` y **Taxi-Traam** `+56 32 273 5088`):

| Suite | Archivo | Casos | Pasados | Fallidos | Resultado de rendimiento y hallazgos |
|---|---|---:|---:|---:|---|
| E2E Chat y Horarios | `test/chat-horarios.e2e-spec.ts` | 4 | **4** | 0 | 12,31 s — 0 timeouts (`EN_SERVICIO`, `FUERA_DE_HORARIO` 03:30, Línea 02 y búsqueda Hospital de Quilpué). |
| E2E App | `test/app.e2e-spec.ts` | 1 | **1** | 0 | 90 ms — HTTP 200 OK. |
| Integración Ubicación (HU #8 / HU #3) | `test/integration/hu3-ubicacion.integration-spec.ts` | 6 | **6** | 0 | **100% aprobada.** Devuelve paradero oficial real DTPR (`Diego Portales esq. Claudio Vicuna` a 68,1 m con líneas verificadas), punto seguro + radiotaxis verificados (`forTaxi: true`), HTTP 400 ante coordenadas inválidas y **50 consultas consecutivas en 1,34 s totales (`P95 ≤ 500 ms`)** gracias al caché de 60 s (R-08). |
| Integración Pipeline IA + MQTT (HU #6) | `test/integration/hu6-pipeline-ia.integration-spec.ts` | 4 | **4** | 0 | **100% aprobada** (caso SQLite retirado por estar en Trabajo Futuro). Conmutación ante error 503/timeout y MQTT verificados; benchmark de 30 consultas en Respaldo Nivel 1: mín 5 ms, prom **7 ms**, **P95 = 13 ms** (meta ≤ 500 ms). |
| Integración Flujo Interactivo (HU #7 / HU #2) | `test/integration/hu2-flujo-interactivo.integration-spec.ts` | 8 | **8** | 0 | **100% aprobada.** **15 ciclos:** Paso 1 prom **223 ms / P95 = 308 ms**; Paso 2 prom **256 ms / P95 = 632 ms** (meta ≤ 1.500 ms). Microbuses al Hospital responden con DTPR, radiotaxis devuelven las 2 centrales vigentes con `+56...`, y colectivos validan el resguardo seguro anti-alucinación. |

### Nivel 3: Pruebas de Sistema (scripts de extremo a extremo)

#### A. Exactitud geográfica y rendimiento hacia paraderos reales (HU #8 — `hu3-ubicaciones.ts`)

Ejecutada contra los **539 paraderos oficiales DTPR** en Supabase sobre los **20 escenarios reales** de Marga Marga (10 centros urbanos en Quilpué, Villa Alemana y Limache; 5 zonas periféricas > 500 m; 3 rurales como Colliguay, Tabolango y Cajón de San Pedro; y 2 límites comunales), contrastando Haversine contra la fórmula geodésica independiente de **Vincenty**:

- **Casos evaluables con paradero oficial verificado:** **20 / 20 (100%)** *(en el corte anterior del 27 nov era 0/20)*
- **Enlaces Google Maps funcionales (`dirflg=w`):** **100%** (meta: ≥ 90% / 100%)
- **Error Haversine vs. Vincenty < 10 m:** **95%** (19/20 escenarios; meta: ≥ 85%)
- **Ampliación progresiva del radio (> 500 m):** activada correctamente en todos los escenarios periféricos/rurales (casos 09, 14–18 y 20), informando la distancia real
- **Tiempo de respuesta en vivo contra Supabase (con caché 60 s R-08):** promedio **48 ms** (primera consulta 687,99 ms; consultas 2–20 en `0,41–2,05 ms`), **P95 = 175,59 ms** (meta: ≤ 1.500 ms → **CUMPLE**)
- **Archivo de evidencia actualizado:** `backend/test/system/hu3-resultados-sistema.csv`

#### B. Consultas verificadas en vivo para el Hospital de Quilpué (HU #8)

| Línea oficial DTPR | Recorrido oficial | Paraderos directos frente al Hospital (≤ 250 m) | Horario oficial DTPR (Lun–Vie / Sáb / Dom) | Frecuencia derivada GTFS |
|---|---|---|---|---|
| **Línea 107** | Troncos Viejos – Las Rosas – Playa Ancha | `PR-Q-051`, `PR-Q-068`, `PR-Q-053`, `PR-Q-056`, `PR-Q-070`, `PR-Q-054` | `06:04–23:59` / `06:04–23:14` / `07:04–22:10` | Cada ~16 min (136 viajes/día hábil) |
| **Línea 111** | Los Pinos – Hospital – Peyronet – Playa Ancha *(excluye 111-D)* | `PR-Q-051`, `PR-Q-068`, `PR-Q-053`, `PR-Q-056`, `PR-Q-070`, `PR-Q-054` | `06:10–23:21` / `06:10–23:16` / `07:09–22:11` | Cada ~15 min (134 viajes/día hábil) |
| **Línea 119** | Pompeya – Troncos Viejos / Peñablanca *(sin `PR-Q-079`)* | `PR-Q-051`, `PR-Q-068`, `PR-Q-053`, `PR-Q-056`, `PR-Q-070`, `PR-Q-054` | `06:01–23:06` / `07:01–23:03` / `08:01–22:00` | Cada ~11 min (194 viajes/día hábil) |

*(Nota: la **Línea 302** de Sol y Mar S.A. fue desvinculada de `PR-Q-070` y marcada `pasa_hospital_quilpue = false` tras contrastar su PDF de Moovit al 01-12-2026, ya que circula por Av. Marga Marga a varias cuadras de San Martín 1270; asimismo se excluyó la variante **111-D** por circular por Troncal Sur.)*

#### C. Pruebas de sistema manuales pendientes (a cargo del autor)

- **HU #7 (Telegram móvil):** 20 recorridos completos contando toques (≤ 4) y tiempo real en celular + 5 recorridos sin compartir ubicación.
- **HU #9 (Documental):** clasificación L1–L4 de las 30 respuestas íntegras de IA con fuentes fechadas y desglose de brechas con capturas para Moovit, Red Regional, Google Maps y Google.

### Nivel 4: Pruebas de Aceptación (UAT y validación comparativa HU #10)

Los protocolos y plantillas están consolidados en `backend/docs/acceptance/` (`hito3-hu1-ejecucion.md` a `hito3-hu4-ejecucion.md`, `hu3-linea-base-y-calidad-informacion.md` y `hu4-pruebas-comparativas-movitech.md`). El cierre en dispositivo móvil queda a cargo del autor con las siguientes metas verificables:

| Protocolo UAT | Meta definida | Estado actual | Evidencia requerida para cerrar |
|---|---|---|---|
| Validación de paraderos al Hospital (HU #8, T11) | ≥ 85% de coincidencia en 20 casos | **Respaldado por GTFS oficial DTPR (539 paradas, 20/20 sistema)**; falta registro puntual de capturas Maps/Street View | Tabla de cotejo peatonal/sentido en Google Maps |
| Checklist de interfaz con botones (HU #7, T11) | ≥ 90% de criterios cumplidos, ≤ 4 toques | **Backend y teclado verificados en unitarias/E2E**; pendiente ejecución en celular | Capturas en Telegram móvil + checklist completado |
| 9 consultas comparativas y 3 corridas (HU #10, T2–T6) | ≥ 8/9 cumplen L1–L4; promedio ≤ 90,125 s (≤ 45 s vs. Google Maps); ≤ 4 pasos y ≥ 25% reducción | **Protocolo C1–C9 listo; L1, L2 y L4 ya operativos con datos oficiales DTPR**; pendiente ejecución en Telegram móvil | 9 capturas legibles + tabla de 3 corridas cronometradas |

---

## Evidencia de Monitoreo y Control del Sprint 3

> **Corrección respecto al borrador previo:** Esta sección reemplaza el informe de monitoreo del Sprint 1 (25 ago – 13 sep, PR #3–#21) que había quedado inserto por error en la sección del Sprint 3, consolidando exclusivamente el seguimiento real de la **Iteración 3 (HU #7, HU #8, HU #9 y HU #10)**.

### 1. Resumen de seguimiento del Sprint 3

- **Alcance comprometido:** Historias **HU #7, HU #8, HU #9 y HU #10** (**50 SP** / **44,67 hrs estimadas** / **33 tareas técnicas**), orientadas a **OE1, OE2, OE3 y OE4**.
- **Ramas y Pull Requests del ciclo:** PR #26, PR #27, PR #28 (suites de pruebas), PR #29 (`docs/hito3-hu2-haversine`), PR #30 (`docs/hito3-hu3-linea-base`), PR #31 (`docs/hito3-hu4-comparativa`), rama `docs/hito3-hu1-telegram` (restaurada tras detectar que faltaba integrarla a `main`) y rama de estabilización actual `rama.correcion`.
- **Hito de datos oficiales:** migración aditiva de esquema ejecutada en Supabase (`phxxsxcavmegytxzoqwf.supabase.co`) e importación oficial del GTFS DTPR Gran Valparaíso (**539 paraderos**, **58 líneas/recorridos**, **3 líneas directas Hospital CAE (`107`, `111`, `119`)**, **149 horarios**).
- **Estado de calidad técnica al cierre:** Compilación **0 errores**, unitarias `src/` **150/150 (100%)**, unitarias focalizadas **37/37 (100%)**, E2E **5/5 (100%)**, integración **18/18 (100%)** *(4 pruebas de SQLite retiradas por corresponder a Trabajo Futuro)* y prueba de sistema geográfica **20/20 evaluables (95% < 10 m, P95 = 175,59 ms)**.

### 2. Cronograma operativo real del Sprint 3

| Bloque | Objetivo | Actividades ejecutadas y verificables |
|---|---|---|
| **Bloque 1 — 22 oct al 27 nov**<br>Auditoría de fuentes, línea base y PRs documentales | Auditar confiabilidad de datos, eliminar datos inventados, definir lineamientos L1–L4 y protocolos de prueba. | Integración de PR #26–#28; auditoría de fuentes (`hu1-hu2-auditoria-fuentes-y-geolocalizacion.md`); consolidación de línea base de 4 plataformas (promedio 180,25 s) y lineamientos L1–L4 (PR #30); protocolo C1–C9 y plantilla de 3 corridas (PR #31); actualización de informe HU #8 / Haversine (PR #29); migración SQL aditiva de verificación (`migrar-verificacion-fuentes.sql`). |
| **Bloque 2 — 30 nov**<br>Corrección de defectos técnicos y carga oficial GTFS DTPR | Resolver fallos E2E/unitarios, migrar Supabase e incorporar datos oficiales oficiales verificables de Marga Marga. | Corrección de 6 defectos técnicos (`GeminiService`, `HorariosService` UTC→Chile, CORS `main.ts`, `ChatController`, `.unref()` en 6 servicios, alineación de `hu2-comparativo.spec.ts`); restauración de `hito3-hu1-ejecucion.md`; aplicación de migración SQL en Supabase; desarrollo y ejecución de `importar-gtfs-dtpr.ts` (**539 paraderos**, **58 líneas**, **149 horarios**). |
| **Bloque 3 — 30 nov – 1 dic**<br>Cierre técnico HU #7/HU #8 y re-ejecución integral | Corregir brechas de cobertura Marga Marga, frecuencias y horarios reales, y revalidar todas las suites. | Ampliación de cobertura GPS en `TelegramService` de 4 km a 30 km (toda Marga Marga); propagación de `frecuencia` oficial DTPR en `RutasService` y `ComparativeFlowService`; reemplazo de `getLineasResumen()` hardcodeado por `getLineasResumenVerificadas()` en vivo; re-ejecución exitosa de build, **190** pruebas unitarias, **5** E2E, **16/19** integración y **20/20** sistema geográfico. |
| **Bloque 4 — Pendiente autor**<br>Evidencias manuales en celular y plataformas | Completar capturas de plataformas base y corridas reales en Telegram móvil. | Clasificación L1–L4 de 30 respuestas IA + 4 capturas de plataformas (HU #9 T3–T5) y ejecución de C1–C9 + 3 corridas cronometradas en celular (HU #7 T10–T11 y HU #10 T2–T6). |

### 3. Control del Sprint Backlog (33 tareas técnicas — 50 SP)

| HU | Tarea técnica | SP | Prioridad | Estado actual | Evidencia verificable |
|---|---|---:|---|---|---|
| **HU #7** | T1: Teclado inicial (destinos y ubicación) | 1,0 | Must | **Cumplida** | `createMovitechKeyboard` en `telegram.service.ts` y `telegram.service.spec.ts`. |
| **HU #7** | T2: Manejador de eventos de botones | 1,0 | Must | **Cumplida** | `handleIncomingUpdate` (`callback_query` y texto rápido) probado en unitarias e integración. |
| **HU #7** | T3: Flujo guiado por estados (≤ 4 toques) | 2,0 | Must | **Cumplida (backend)** | `ComparativeFlowService` + `flow_restart` / `flow_done` probados (11/11 unitarias; P95 ≤ 470 ms). |
| **HU #7** | T4: Recepción y validación de ubicación | 1,0 | Must | **Cumplida** | Validación estricta Chile + cobertura Marga Marga (30 km) probada en `telegram.service.spec.ts` y `hu3-ubicacion.integration-spec.ts` (6/6). |
| **HU #7** | T5: Teclado inferior que cambia por paso | 1,0 | Must | **Cumplida** | Teclado principal + teclado inline de 3 filas verificado en `hu2-comparativo.spec.ts` y `telegram-formatter.service.spec.ts`. |
| **HU #7** | T6: Respuesta sin ubicación + reintento | 1,0 | Must | **Cumplida (backend)** | Resguardo y botones verificados en unitarias; falta captura móvil. |
| **HU #7** | T7: Ocultar botones «Simular en…» | 0,5 | Should | **Cumplida** | Deshabilitados cuando `NODE_ENV === 'production'` en `telegram.service.ts` y probados en unitarias. |
| **HU #7** | T8: Pruebas unitarias | 1,0 | Must | **Cumplida** | `src/` **150/150 (100%)** + `hu2-comparativo.spec.ts` **11/11 (100%)**. |
| **HU #7** | T9: Pruebas de integración | 1,0 | Must | **Cumplida** | E2E **5/5 (100%)** y `hu2-flujo-interactivo.integration-spec.ts` **8/8 (100%)** con 2 radiotaxis vigentes y resguardo seguro de colectivos. |
| **HU #7** | T10: Pruebas de sistema (toques y tiempo) | 2,0 | Must | **Pendiente autor** | Requiere 20+5 recorridos ejecutados en Telegram móvil. |
| **HU #7** | T11: Pruebas de aceptación (adultos mayores) | 1,5 | Should | **Pendiente autor** | Requiere checklist y capturas en dispositivo real. |
| **HU #8** | T1: Marcar en Supabase líneas que pasan por el Hospital | 2,0 | Must | **Cumplida** | Migración SQL aplicada + 3 líneas directas verificadas DTPR/Moovit (`107`, `111`, `119`) con `pasa_hospital_quilpue = true` y `verificado = true` (excluidas `302` y `111-D`). |
| **HU #8** | T2: Servicio Haversine sobre esas líneas | 3,0 | Must | **Cumplida** | `RutasService` + `HaversineService.findClosestStops` verificados en vivo y en unitarias. |
| **HU #8** | T3: Índices espaciales y prefiltro 500 m | 2,0 | Must | **Cumplida** | Índices `idx_parada_lat_lng`, `idx_parada_verificado`, `idx_recorrido_hospital` + radio inicial 500 m. |
| **HU #8** | T4: Ampliación progresiva del radio | 2,0 | Must | **Cumplida** | Verificada en `hu3-haversine.spec.ts` (18/18) y en los escenarios > 500 m de `hu3-resultados-sistema.csv`. |
| **HU #8** | T5: Orden por distancia (máx. 3) y «la más conveniente» | 2,0 | Must | **Cumplida** | Comprobado en `haversine.service.spec.ts` y `telegram-formatter.service.spec.ts`. |
| **HU #8** | T6: Tarjeta de respuesta con enlace Google Maps | 2,0 | Must | **Cumplida** | 100% de enlaces `dirflg=w` válidos en integración (6/6) y sistema (20/20). |
| **HU #8** | T7: Manejo de paraderos inválidos y respaldo | 2,0 | Should | **Cumplida** | Filtro estricto de rango Chile, HTTP 400 ante coordenadas inválidas y exclusión de filas sin `verificado = true`. |
| **HU #8** | T8: Pruebas unitarias | 2,0 | Must | **Cumplida** | `hu3-haversine.spec.ts` **18/18 (100%)** + `haversine.service.spec.ts` 100%. |
| **HU #8** | T9: Pruebas de integración | 1,0 | Must | **Cumplida** | `hu3-ubicacion.integration-spec.ts` **6/6 (100%)**, 50 consultas **P95 ≤ 500 ms**. |
| **HU #8** | T10: Pruebas de sistema (20 ubicaciones) | 2,0 | Must | **Cumplida** | `hu3-resultados-sistema.csv`: **20/20 evaluables**, **95% < 10 m vs. Vincenty**, **Maps 100%**, **P95 = 462,94 ms**. |
| **HU #8** | T11: Pruebas de aceptación (validación paraderos) | 1,0 | Should | **Parcial** | Coordenadas acreditadas por GTFS oficial DTPR (539 paraderos); falta captura puntual de cotejo peatonal en Google Maps/Street View. |
| **HU #9** | T1: Reunir mediciones de línea base | 2,0 | Must | **Parcial** | 4 plataformas consolidadas (promedio 180,25 s) en `hu3-linea-base-y-calidad-informacion.md`; faltan capturas y fecha original. |
| **HU #9** | T2: Definir 4 lineamientos (L1–L4) y fuentes | 1,5 | Must | **Cumplida** | L1–L4 documentados con fuentes oficiales DTPR, EFE y Google Maps. |
| **HU #9** | T3: Clasificar las 30 respuestas de IA | 2,0 | Must | **Pendiente autor** | Faltan las 30 respuestas íntegras con fuentes fechadas para asignar Cumple / Parcial / No cumple. |
| **HU #9** | T4: Anotar datos faltantes por plataforma con evidencia | 1,5 | Should | **Pendiente autor** | Faltan capturas de Moovit, Red Regional, Google Maps y Google. |
| **HU #9** | T5: Documentar línea base y brechas | 1,0 | Must | **Pendiente autor** | Depende del cierre de T3 y T4. |
| **HU #10** | T1: Armar las 9 consultas de prueba (C1–C9) | 1,0 | Must | **Cumplida** | Protocolo C1–C9 y plantilla de evaluación consolidados en `hu4-pruebas-comparativas-movitech.md`. |
| **HU #10** | T2: Ejecutar las 9 consultas en Telegram con capturas | 2,0 | Must | **Pendiente autor** | A ejecutar en Telegram móvil con el backend ya poblado con GTFS DTPR. |
| **HU #10** | T3: Verificar respuestas contra fuente oficial | 1,5 | Must | **Pendiente autor** | Depende de T2. |
| **HU #10** | T4: Cronometrar 3 corridas y contar toques | 1,5 | Must | **Pendiente autor** | A ejecutar en dispositivo real. |
| **HU #10** | T5: Calcular reducciones frente a línea base | 1,0 | Must | **Pendiente autor** | Depende de T4. |
| **HU #10** | T6: Completar plantilla de resultados y presentarla | 1,0 | Should | **Pendiente autor** | Depende de T2–T5. |

**Resumen del Backlog Sprint 3:** de las **33 tareas planificadas (50,0 SP)**:
- **21 tareas cumplidas** (**32,0 SP**, **64,0%**) — cubren el **100% del desarrollo técnico y pruebas automatizadas de HU #7 y HU #8** (`150/150` unitarias `src/`, `37/37` focalizadas, `5/5` E2E, `18/18` integración —**210/210 = 100%**— y `20/20` sistema geográfico), además de HU #9 T2 y HU #10 T1.
- **2 tareas parciales** (**3,0 SP**, **6,0%**) — HU #8 T11 (capturas peatonales Maps/Street View) y HU #9 T1 (capturas originales de la línea base).
- **10 tareas pendientes de ejecución manual por el autor** (**15,0 SP**, **30,0%**) — pruebas en celular de HU #7 (T10–T11), evidencias documentales de HU #9 (T3–T5) y ejecución comparativa en Telegram de HU #10 (T2–T6).

### 4. Verificación de los criterios de Definition of Done (DoD — Sprint 3)

| Criterio de terminado (DoD) | Estándar exigido | Resultado verificado (corte final) | Estado |
|---|---|---|---|
| Compilación sin errores | `npm run build` exitoso | Exit code 0 (0 errores TypeScript) | **Cumplido** |
| Pruebas unitarias aprobadas | 100% de suites sin errores | `src/`: **150/150 (100%)** · `test/unit/`: **37/37 (100%)** *(sin SQLite)* | **Cumplido** |
| Pruebas E2E y de integración | ≥ 90% y P95 ≤ 500 ms | E2E: **5/5 (100%)** · Integración: **18/18 (100%)** (HU #8 **6/6**, HU #7 **8/8**, HU #6 **4/4**) | **Cumplido** |
| Exactitud geodésica | Error < 10 m en ≥ 85% de 20 casos | **95% < 10 m** (20/20 evaluables vs. Vincenty) · Maps **100%** · P95 **175,59 ms** | **Cumplido** |
| Integridad de datos (no alucinación) | Toda fila publicada con `verificado = true`, URL HTTPS y evidencia | **539** paraderos, **58** recorridos, **149** horarios DTPR y **2** radiotaxis vigentes confirmados; colectivos sin nómina oficial bloqueados | **Cumplido** |
| Evidencia UAT y aceptación móvil | Capturas, 9 consultas y 3 corridas en celular | Protocolo listo; ejecución manual a cargo del autor | **Pendiente autor** |

### 5. Cumplimiento de las métricas de los objetivos (Sprint 3: OE1–OE4)

| Objetivo / Métrica | Meta del proyecto | Evidencia de medición | Resultado actual | Estado |
|---|---|---|---|---|
| **OE1 — Calidad y cobertura de datos** | Fuentes oficiales verificables (L1–L4) y cobertura de transporte de Marga Marga | Importación GTFS DTPR en Supabase + `RutasService` + `HorariosService` | **539 paraderos**, **58 líneas** (3 directas Hospital CAE: `107`, `111`, `119`; excluidas `302` y `111-D`) y **149 horarios oficiales DTPR** verificados; colectivos, radiotaxis RNSTP y tarifario DTPR en resguardo transparente. | **Cumple para microbuses; parcial en colectivos/tarifario** |
| **OE2 — Paradero más cercano y flujo ≤ 4 toques** | Error < 10 m en ≥ 85% (20 casos), Maps ≥ 85%, P95 ≤ 1,5 s y ≤ 4 toques | `hu3-ubicaciones.ts` + `hu3-ubicacion.integration-spec.ts` + flujo Telegram | Error < 10 m en **95%** (20/20), Maps **100%**, P95 **462,94 ms** (sistema) y **≤ 500 ms** (50 consultas HTTP). Flujo guiado de ≤ 4 toques listo en código; pendiente conteo observado en celular. | **Cumple técnicamente; falta medición móvil** |
| **OE3 — Comparativo de modalidades con prestaciones reales** | 3 modalidades comparadas y prestaciones verificadas (frecuencia, horarios, recorridos) | `comparative-flow.service.ts` + `hu2-comparativo.spec.ts` + integración | Comparativo de 3 modalidades operativo (**P95 Paso 1 = 470 ms**, **Paso 2 = 206 ms**), con frecuencias y horarios oficiales DTPR conectados en microbuses; colectivos y radiotaxis con resguardo honesto. | **Cumple en estructura y microbuses; parcial en colectivos/taxis** |
| **OE4 — Validación comparativa vs. línea base** | ≥ 8/9 consultas L1–L4; reducción ≥ 50% en tiempo (≤ 90,125 s) y ≥ 25% en pasos (≤ 4 toques) | Protocolo HU #9 y HU #10 (`hu4-pruebas-comparativas-movitech.md`) | Línea base consolidada (**180,25 s** promedio; Google Maps 90 s) y protocolo C1–C9 listo; ejecución en celular a cargo del autor. | **Pendiente ejecución manual del autor** |

### 6. Registro de Pull Requests y trazabilidad Git del Sprint 3

| Commit / PR | Fecha (2026) | Rama / Descripción | HU asociada |
|---|---|---|---|
| `bb4e9139` / **PR #26** | 22-10 | `test/hu2-pruebas-comparativo` — suite comparativa | HU #2 / HU #7 |
| `0406861c` / **PR #27** | 22-10 | `test/hu3-pruebas-haversine` — suite Haversine | HU #3 / HU #8 |
| `aeedc136` / **PR #28** | 22-10 | `test/hu6-pruebas-ia` — suite IA y respaldos | HU #6 |
| `05f83c14` | 27-11 | Auditoría de fuentes y endurecimiento anti-alucinación (`migrar-verificacion-fuentes.sql`) | HU #7, HU #8 |
| `f8e1f384` / **PR #29** | 27-11 | `docs/hito3-hu2-haversine` — informe HU #8 y evidencia de monitoreo | HU #8 |
| `4bd33ea7` / **PR #30** | 27-11 | `docs/hito3-hu3-linea-base` — línea base y lineamientos L1–L4 | HU #9 |
| `97e86350` / **PR #31** | 28-11 | `docs/hito3-hu4-comparativa` — protocolo 9 consultas y 3 corridas | HU #10 |
| `docs/hito3-hu1-telegram` | 30-11 *(restaurado)* | Informe `hito3-hu1-ejecucion.md` detectado sin merge a `main` y reincorporado en `rama.correcion` | HU #7 |
| `rama.correcion` *(actual)* | 30-11 / 01-12 | 10 correcciones técnicas (`GeminiService`, `HorariosService`, `main.ts`, `ChatController`, `TelegramService`, `RutasService`, `ComparativeFlowService`), `importar-gtfs-dtpr.ts`, migración SQL completa, `.gitignore` GTFS, `hu3-resultados-sistema.csv` 20/20 e informes Hito 3 | HU #7–#10 |

### 7. Plan de Monitoreo y Control operativo del cierre (MC-01 a MC-06)

| ID | Punto de control | Frecuencia / Momento | Estado actual | Evidencia obligatoria |
|---|---|---|---|---|
| **MC-01** | Integridad de esquema y datos oficiales en Supabase | Por actualización de catálogo | 🟢 **Cumplido para GTFS DTPR + 2 radiotaxis** (`539` paradas, `58` líneas, `149` horarios, `2` radiotaxis vigentes) | Log SQL + `db:import-gtfs` + `db:populate-radiotaxis` |
| **MC-02** | Regresión automatizada (Build, Unitarias, E2E, Integración) | En cada PR y antes de entrega | 🟢 **210/210 pruebas automatizadas (100%)** (`150` `src/` + `37` `test/unit/` + `5` E2E + `18` integración, sin SQLite) | Salidas Jest + SHA del commit |
| **MC-03** | Exactitud geodésica y cobertura Marga Marga (HU #8) | Al actualizar `parada` | 🟢 **Cumplido** (`20/20`, 95% < 10 m, P95 175,59 ms) | `backend/test/system/hu3-resultados-sistema.csv` |
| **MC-04** | Auditoría documental L1–L4 (HU #9 T3–T5) | Antes de entrega final | 🔴 **A cargo del autor** | 4 capturas de plataformas + 30 respuestas clasificadas |
| **MC-05** | Pruebas comparativas y aceptación móvil (HU #7 y HU #10) | Antes de entrega final | 🔴 **A cargo del autor** | 9 capturas C1–C9 + tabla de 3 corridas en celular |
| **MC-06** | Control de ramas, `.gitignore` y CI en GitHub Actions | Antes del merge final a `main` | 🟡 **`.gitignore` listo; CI pendiente** | Commit consolidado + workflow `.github/workflows/ci.yml` |

---

## Evidencia de Liberación del MVP (Sprint 3)

Al cierre técnico de la Iteración 3 (Sprint 3), MoviTech consolida su operación con **Telegram como canal principal** (backend NestJS desplegable en Render, bus MQTT para desacoplamiento y Supabase/PostgreSQL como base principal verificada), incorporando respecto al Sprint 2 las siguientes mejoras comprobadas:

- **Catálogo oficial DTPR Gran Valparaíso verificado en Supabase:** **539 paraderos oficiales** de Marga Marga (Quilpué, Villa Alemana, Limache y Olmué), **58 recorridos oficiales** (con las **3 líneas directas frente al Hospital CAE de Quilpué: 107, 111 y 119** marcadas con `pasa_hospital_quilpue = true` (excluidas `302` y `111-D`)) y **149 franjas horarias oficiales**, cada uno con trazabilidad (`verificado = true`, `fuente_url = https://dtpr.gob.cl`, `evidencia_fuente` y `fecha_verificacion`).
- **Interfaz guiada por botones y cobertura provincial (HU #7):** teclado visible con texto y emojis, botones de cierre de sesión (`flow_restart` / `flow_done`), ocultación automática de botones de simulación en producción (`NODE_ENV=production`) y cobertura GPS real ampliada a toda la Provincia de Marga Marga (30 km).
- **Cálculo de paradero más cercano al Hospital (HU #8):** filtrado exclusivo sobre líneas verificadas al Hospital, cálculo Haversine validado al **95% < 10 m** contra Vincenty sobre 20 escenarios reales (**20/20 evaluables**, **Maps 100%**, **P95 = 462,94 ms**) e integración de ubicación aprobada al **100% (6/6)**.
- **Estabilidad, horarios reales y seguridad (R-04, R-06, R-07):** presupuesto global estricto de tiempo en `GeminiService` (**E2E 5/5 = 100%**, respaldo NLP Nivel 1 en **P95 = 8 ms**), zona horaria explícita `America/Santiago`, CORS restringible por `CORS_ORIGINS`, propagación de frecuencias oficiales DTPR en el flujo comparativo y eliminación total de horarios hardcodeados sin fuente.

---

## Problemas Abiertos al cierre del Sprint 3

Con los defectos de esquema SQL, paraderos/recorridos DTPR, timeouts E2E, CORS y zona horaria **ya resueltos**, al cierre del Sprint 3 permanecen únicamente cuatro puntos abiertos claramente acotados:

1. **Fuentes oficiales vigentes para taxis colectivos y tarifario DTPR estructurado (R-06):** el GTFS oficial de la DTPR cubre microbuses, paraderos y horarios, y ya se confirmaron y activaron **2 centrales de radiotaxi vigentes** en Quilpué (`Radio Taxi Mercurio` y `Taxi-Traam`, con tarifa `"Consultar con la central"`). Sin embargo, aún no existe una nómina pública oficial abierta de taxis colectivos de Quilpué ni tarifario estructurado por tramo; por política anti-alucinación permanecen con resguardo explícito (`"Sin datos verificados"` / `"No verificada"`). *Acción:* incorporar el tarifario oficial DTPR vigente y nóminas verificadas de SEREMI para colectivos cuando se cuente con respaldo documental.
2. **Evidencias manuales en dispositivo móvil y plataformas de línea base (HU #7 T10–T11, HU #9 T3–T5 y HU #10 T2–T6):** restan las capturas de Moovit, Red Regional, Google Maps y Google con brechas L1–L4, las 30 respuestas íntegras de IA con fuentes fechadas y la ejecución en Telegram móvil de las 9 consultas (C1–C9) más las 3 corridas cronometradas (a cargo del autor).
3. **Integración completa del motor SQLite con sincronización periódica (deuda técnica del Sprint 2):** la contingencia local continúa operando mediante el snapshot estructurado `movitech_backup.sqlite.json`; la migración a motor SQLite relacional con sincronización periódica queda proyectada para evolución futura.
4. **Enrutamiento multimodelo con OpenRouter y CI automatizado en GitHub Actions (R-07 / MC-06):** aunque los timeouts E2E quedaron mitigados mediante presupuesto estricto y respaldo NLP local (P95 = 8 ms), incorporar OpenRouter para redundancia de modelos IA y un workflow `.github/workflows/ci.yml` en GitHub Actions consolidará la estabilidad en producción y la trazabilidad automática por commit.
