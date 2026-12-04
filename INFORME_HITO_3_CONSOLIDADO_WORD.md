# Informe Consolidado — Iteración 3 (Sprint 3 / Hito 3) — MoviTech

> **Propósito:** Documento definitivo, estructurado en el **mismo formato que la Iteración 1 y la Iteración 2** del informe de seminario (`Informe_Final_Seminario_hito 3`), listo para reemplazar las secciones desactualizadas de la Iteración 3 (del corte preliminar del 27–29 de noviembre y el bloque de monitoreo del Sprint 1 que quedó duplicado en el borrador).
>
> **Fecha de corte verificado:** 3 de diciembre de 2026 (`main` en commit `bf6d0f38`, incluyendo PR #26 a PR #32, carga oficial GTFS DTPR Gran Valparaíso en Supabase, verificación Moovit/DTPR al 01-12-2026, auditoría real de coordenadas y preparación de despliegue en Railway).
>
> **Equivalencia de numeración de Historias de Usuario:**
> - **HU #7** *(Planificación Sprint 3)* = **HU1** *(Informes de aceptación Hito 3)*: Selección mediante botones en Telegram sin escribir (≤ 4 toques).
> - **HU #8** = **HU2**: Paradero más cercano de las líneas directas al Hospital CAE de Quilpué mediante Haversine.
> - **HU #9** = **HU3**: Evaluación de plataformas actuales (línea base) y definición de lineamientos L1–L4.
> - **HU #10** = **HU4**: Pruebas comparativas de MoviTech (9 consultas C1–C9 y 3 corridas cronometradas).

---

## 1. Duración, Meta y Alcance Consolidado del Sprint 3

La tercera iteración del proyecto abarca las **Semanas 13 a 17** del cronograma general (4 historias de usuario Must, **50 Puntos de Historia**, equivalentes a **44,67 horas estimadas** con el factor `0,893 h/SP` mantenido desde la Iteración 1 y 2).

**Meta del Sprint 3:** Consolidar MoviTech sobre **Telegram como canal principal**, incorporando un **flujo guiado por teclado inferior fijo** (sin botones repetidos dentro de los mensajes, con ubicaciones predefinidas de Quilpué y resolución en ≤ 4 toques), un **cálculo geoespacial Haversine estricto sobre los paraderos oficiales de Quilpué en sentido único hacia el Hospital CAE de Quilpué (San Martín 1270, esquina Samuel Valencia)** con paradero exacto de bajada y enlace a Google Maps, respaldo de **datos oficiales verificables (GTFS DTPR + Moovit PDFs + centrales vigentes)** sin alucinaciones, y la preparación de la **línea base (HU #9)** y **protocolo de validación comparativa (HU #10)** frente a las plataformas actuales.

### Actualización de Diseño Detallado y Arquitectura al Cierre del Sprint 3

Respecto al diseño preliminar del inicio del Sprint 3, se consolidaron cuatro mejoras arquitectónicas verificables en código:
1. **Teclado inferior fijo con ubicaciones predefinidas verificadas (HU #7):** El menú inicial (`TECLADO_MOVITECH_TELEGRAM`) integra `📍 Compartir mi ubicación` (GPS real) junto con 5 ubicaciones clave verificadas dentro de la comuna de Quilpué (`🚉 Estación Quilpué`, `🏛️ Plaza de Quilpué`, `🏬 Mall Plaza del Sol`, `🏢 Municipalidad de Quilpué` y `📍 Belloto Sur`). Al seleccionar una ubicación predefinida o compartir GPS, el sistema guarda las coordenadas en sesión, despliega el comparativo de las **3 modalidades disponibles** y reemplaza el teclado por `TECLADO_MODO_CON_UBICACION_TELEGRAM` (`🚌 Microbús` | `🚕 Colectivo` | `🚖 Radio Taxi` + `🔄 Otra consulta` | `✅ Finalizar`), evitando pedir nuevamente el GPS y permitiendo completar el viaje en ≤ 3 toques.
2. **Filtro geodésico por comuna, línea exacta y sentido hacia el Hospital CAE (HU #8):** `HaversineService` filtra estrictamente por `comuna = 'Quilpué'`, exige coincidencia exacta por límites de palabra para evitar falsos positivos con variantes Troncal Sur (`107D` / `111D`) y opera sobre **39 paraderos oficiales DTPR de Quilpué en sentido único hacia el Hospital CAE** (excluyendo 32 paraderos en sentido contrario hacia Viña del Mar/Playa Ancha como `PR-Q-062` Freire, `PR-Q-078` Diego Portales y `PR-Q-024` vereda norte). Cada respuesta de microbús incluye el paradero de subida caminable y el **paradero exacto de bajada frente al Hospital CAE** (`PR-Q-070` San Martín esq. Samuel Valencia desde el centro; `PR-Q-054` San Martín esq. Buenos Aires desde Belloto Sur / Los Pinos) con enlace directo a Google Maps.
3. **Plan de emergencia precalculado con coordenadas verificadas (`hitos-precalculados-quilpue.ts`):** Ante una caída temporal de Supabase/red al compartir GPS, el backend conmuta automáticamente al catálogo precalculado de hitos verificados de Quilpué (Estación Quilpué `Av. Enrique Costa 500`, Plaza Arturo Prat, Plaza Eugenio Rengifo, Mall Plaza del Sol `Diego Portales 822`, Municipalidad `Vicuña Mackenna 684`, Belloto Sur `Tierras Rojas`, Estación El Belloto `Av. Aviador Acevedo 651` —marcada sin microbús directo— y Los Pinos).
4. **Preparación de despliegue cloud persistente en Railway (`backend/railway.json`):** Ante las limitaciones de túneles temporales (`trycloudflare.com` HTTP `429`), se preparó el despliegue gestionado en Railway (Nixpacks, `npm ci && npm run build`, arranque `npm run start:prod` sobre `0.0.0.0:$PORT` y healthcheck en `/`) conectado directamente a Supabase y al webhook HTTPS de Telegram (`/telegram/webhook`).

---

## 2. Riesgos Gatillados (Sprint 3)

Durante la ejecución, auditoría de fuentes, corrección técnica y pruebas del Sprint 3 se gatillaron **seis riesgos** de la Matriz de Riesgos del proyecto (**R-01**, **R-02**, **R-04**, **R-05**, **R-06** y **R-07**), mientras que **R-03** y **R-08** se mantuvieron bajo control preventivo cumpliendo todos los umbrales.

> *Nota metodológica:* Se documenta cada incidente real ocurrido durante el sprint con su causa raíz, impacto observable, evidencia de mitigación y estado de cierre.

| Riesgo gatillado (Matriz del Proyecto) | Problema real ocurrido en Sprint 3 | Impacto en el proyecto | Mitigación y acción realizada | Estado |
|---|---|---|---|---|
| **R-01:** Falta de claridad en los requisitos del usuario *(Prob.: Media / Imp.: Alto)* | En las pruebas de flujo en Telegram surgieron tres brechas de usabilidad: (1) los botones `inline_keyboard` quedaban repetidos dentro del historial del chat, confundiendo la navegación; (2) al compartir GPS primero (o tras reiniciar sesión en memoria), el bot devolvía el menú inicial ocultando los botones de `Microbús`, `Colectivo` y `Radio Taxi`; y (3) usuarios que no podían activar GPS requerían seleccionar hitos céntricos con un toque y ver primero las 3 modalidades antes del detalle. | Aumento innecesario de pasos (> 4 toques), confusión visual para adultos mayores y riesgo de abandono al no visualizar las 3 modalidades tras compartir ubicación. | Se eliminaron los botones inline repetidos, se consolidó el teclado inferior dinámico por estados (`TECLADO_MOVITECH_TELEGRAM` → `TECLADO_MODO_CON_UBICACION_TELEGRAM`), se configuró `Hospital de Quilpué` como destino por defecto al compartir GPS, se añadieron 5 botones de ubicación predefinida verificada (que muestran primero el comparativo de 3 modalidades y ocultan `Compartir mi ubicación`) y se afinó el NLP/prompt para dolores físicos en el lugar (priorizando radiotaxi/colectivo, sin mencionar `131`/SAMU/ambulancias) y consultas de beneficios adulto mayor. | **Mitigado en backend/UI; pendiente validación móvil (HU #7 / HU #10)** |
| **R-02:** Problemas de compatibilidad o rendimiento con tecnologías clave *(Prob.: Media / Imp.: Alto)* | Se presentaron tres incidentes de infraestructura/tooling: (1) el archivo oficial `stop_times.txt` del GTFS DTPR pesa **142,8 MB**, superando el límite de 100 MB de GitHub; (2) el túnel temporal gratuito **Cloudflare Quick Tunnel (`trycloudflare.com`)** devolvió error **HTTP `429 Too Many Requests` (`[10000] Tunnelstore request failed`)** al reiniciar el entorno local, bloqueando la recepción de webhooks de Telegram; y (3) temporizadores `setTimeout` sin `.unref()` en 6 servicios Supabase retenían *handles* abiertos al finalizar Jest. | Imposibilidad de subir datos crudos a GitHub, pérdida intermitente del canal Telegram durante demostraciones y alertas de procesos abiertos en pruebas automatizadas. | Se excluyó `backend/data/gtfs/` en `.gitignore` versionando solo el JSON consolidado verificado (`movitech_datos_quilpue_verificados.json`); se configuró el despliegue persistente en **Railway** (`backend/railway.json` + enlace `0.0.0.0` en `main.ts`) para contar con dominio HTTPS estable sin túneles temporales; y se agregó `.unref()` en los 6 servicios de acceso a Supabase. | **Mitigado y cerrado en código** *(activación final en Railway a cargo del autor)* |
| **R-04:** Errores o bugs importantes detectados en fases avanzadas del desarrollo *(Prob.: Alta / Imp.: Alto)* | La auditoría del backend detectó 7 defectos técnicos avanzados: (1) CORS inválido (`origin: '*'` con `credentials: true` en `main.ts`); (2) desfase horario UTC en servidor en `HorariosService`; (3) bloqueo geográfico fijo de 4 km en `TelegramService` que rechazaba GPS de Villa Alemana y Limache; (4) omisión de la `frecuencia` oficial DTPR en `RutasService` y `ComparativeFlowService`; (5) coincidencia por subcadena (`includes`) en `HaversineService.findClosestStops` que confundía `Línea 107` con `107D` y `Línea 111` con `111D` (variantes Troncal Sur que no llegan al Hospital); (6) regex codiciosa `/ir .*(?:a\|al)/` en `NlpService` que truncaba `"hospital de quilpue"` a `"de quilpue"`; y (7) sobreescritura de `detectedIntent` a `'unknown'` en ubicaciones predefinidas. | Fallos en E2E, falsos positivos hacia variantes de autopista (`107D`/`111D`), omisión del lineamiento L4 (frecuencia), rechazo de usuarios provinciales y respuestas inconsistentes. | Se corrigieron los 7 defectos en código y se incorporaron pruebas unitarias de regresión para cada caso, pasando de 140 a **164/164 tests en `src/`**, **39/39 en `test/unit/`**, **5/5 E2E** y **18/18 integración** (**226/226 = 100% PASS**) con compilación limpia (`npm run build` 0 errores). | **Mitigado y cerrado** |
| **R-05:** Errores o desviaciones en el algoritmo de cálculo de distancias y coordenadas a paraderos cercanos *(Prob.: Media / Imp.: Alto)* | Ocurrieron dos incidentes críticos de georreferenciación: **(a)** los 8 paraderos del catálogo local antiguo carecían de fuente oficial (con desfase de ~1,3 km en el Hospital) y al activar `verificado = true` la prueba de sistema cayó a **0/20 evaluables** (`3/6` en integración); **(b)** tras cargar el GTFS DTPR, Haversine recomendaba paraderos en **sentido contrario hacia Viña del Mar/Playa Ancha** (`PR-Q-062` Freire, `PR-Q-078` Diego Portales, `PR-Q-024` vereda norte) o de otra comuna (Villa Alemana), y las coordenadas iniciales de hitos contenían desfases respecto a fuentes reales (Mall Plaza del Sol en `Diego Portales 822`, Estación Quilpué en `Av. Enrique Costa 500`, y confusión entre **Estación El Belloto** `-33.0432, -71.4064` —sin microbús directo al Hospital— y **Belloto Sur / Tierras Rojas** `-33.0578, -71.4090`). | Riesgo grave de enviar a un adulto mayor a la vereda contraria (rumbo a Viña del Mar), a otra comuna o a caminar 1,52 km desde Estación El Belloto; imposibilidad inicial de acreditar error < 10 m. | Se desarrolló el importador oficial por *streaming* (`importar-gtfs-dtpr.ts`), procesando **1.747.559 filas** del GTFS DTPR (`https://dtpr.gob.cl`) y cargando **539 paraderos oficiales** de Marga Marga. En Supabase se depuraron **32 paraderos de Quilpué en sentido contrario**, dejando exactamente **39 paraderos de Quilpué en sentido único hacia el Hospital CAE**; se restringió Telegram a `comuna = 'Quilpué'`, se añadió el paradero exacto de bajada con enlace Google Maps (`PR-Q-070` / `PR-Q-054`), se auditaron y corrigieron las coordenadas reales de los 5 hitos en `hitos-precalculados-quilpue.ts` (descartando bus directo en Estación El Belloto) y se contrastó Haversine contra **Vincenty** (**20/20 evaluables, 95% < 10 m, Maps 100%, P95 = 175,59 ms**). | **Mitigado y cerrado técnicamente** |
| **R-06:** Inconsistencia o desfase temporal en los datos externos de transporte público (Scraping / APIs) *(Prob.: Alta / Imp.: Medio)* | Se detectaron cuatro brechas de datos externos: (1) el esquema de Supabase carecía de columnas de verificación (`verificado`, `activo`, `pasa_hospital_quilpue`, `fuente_url`, error SQL `42703`); (2) `HorariosService` incluía 6 líneas hardcodeadas sin fuente (`105-D` inexistente en DTPR); (3) discrepancias entre GTFS (`20240526`–`20251231`) y Moovit PDFs al `01-12-2026`: la **Línea 302** (`Sol y Mar S.A.`) circula por Av. Marga Marga y no baja frente al hospital, **111-D** va por Troncal Sur, **119** no pasa por `PR-Q-079` hacia el hospital, y la ex **UN1 Fenur S.A.** fue disuelta y reemplazada en septiembre de 2025 por nuevas empresas reguladas DTPR; y (4) el GTFS DTPR contiene **139/139 buses y 0 taxis colectivos**, sin nómina oficial abierta ni tarifario estructurado por tramo, y la rebaja legal adulto mayor del 50 % (Ficha DTPR Valparaíso 2026) rige solo para buses regulados, no automáticamente para colectivos. | Caídas de integración por esquema incompleto, riesgo de recomendar líneas que no llegan al hospital (`302`, `111-D`), operadores disueltos o rebajas legales inexactas en colectivos. | Se aplicó `migrar-verificacion-fuentes.sql` en Supabase; se cargaron **58 recorridos** y **149 franjas horarias oficiales DTPR**; se ejecutó `corregir-lineas-moovit.ts` dejando únicamente las **3 líneas directas verificadas (`107`, `111`, `119`)** con operador actualizado post-UN1 Fenur (`dtpr.gob.cl`); se activaron **2 centrales de radiotaxi vigentes** en Quilpué (`Radio Taxi Mercurio +56 9 9226 6678` y `Taxi-Traam +56 32 273 5088`); se documentaron **3 líneas de colectivos de Quilpué** con base y teléfono verificados al 01-12-2026 (`Línea 100 Centenario`, `Nuevo Milenio`, `Marga Marga`) mantenidas con `verificado = false` y sin rebaja automática del 50 % hasta validación en terreno; y se diseñó la evolución de `CronSyncService` hacia un cron de validación periódica de fuentes en Railway. | **Parcialmente mitigado; sigue abierto** *(microbuses, paraderos, horarios y 2 radiotaxis cerrados; recorrido/tarifa en terreno de colectivos y tarifario DTPR estructurado abiertos)* |
| **R-07:** Caída o lentitud excesiva del servicio de inteligencia artificial *(Prob.: Media / Imp.: Alto)* | En el corte base del 27 de noviembre, **3 de 4 pruebas E2E** (`chat-horarios.e2e-spec.ts`) superaron el límite de 5.000 ms porque `GeminiService` iteraba secuencialmente hasta 5 modelos (3 inexistentes: `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.6-flash`) con 3.500 ms por intento (hasta 17,5 s acumulados), sumado a errores HTTP `503` por saturación de cuota arrastrados del Sprint 2. | Violación del SLA de respuesta (≤ 1,5 s en flujo guiado) y fallos E2E (`2/5`). | Se eliminaron los modelos inexistentes en `GeminiService` y `AiExtractorService`, se restringió a máximo 2 intentos válidos con presupuesto global estricto (`deadline`) y conmutación automática al Respaldo Nivel 1 (`NlpService`, **Prom = 8 ms · P95 = 13 ms** en integración), llevando E2E de `2/5` a **5/5 (100%)**. Se mantiene **OpenRouter** como mejora evolutiva de redundancia multimodelo. | **Mitigado en disponibilidad y SLA; mejora evolutiva abierta** |

### Seguimiento preventivo de los demás riesgos de la Matriz del Proyecto

| ID | Riesgo | Estado en Sprint 3 | Evidencia de control |
|---|---|---|---|
| **R-03** | No conocimiento suficiente de herramientas y tecnologías | **Controlado** | Dominio acreditado en procesamiento *streaming* de GTFS (1,74 millones de filas), DDL aditivo PostgreSQL/Supabase, NestJS 11, Jest/Supertest y empaquetado Nixpacks/Railway. |
| **R-08** | Ineficiencia o tiempos elevados en consultas REST / Supabase | **Controlado (cumple SLA)** | Caché en memoria de 60 s en `HaversineService.getParadasList()` + índices en Supabase: 50 consultas de ubicación completadas en 698 ms (`~14 ms/req`, `P95 ≤ 500 ms`), 20 escenarios geográficos con **P95 = 175,59 ms**, flujo interactivo **Paso 1 P95 = 312 ms** y **Paso 2 P95 = 432 ms** (todos por debajo de 500 ms en integración y 1.500 ms en sistema). |

---

## 3. Ejecución de Pruebas y Evidencias (Sprint 3)

Para comprobar la calidad, precisión geográfica y confiabilidad operativa del sistema **MoviTech** en los traslados de adultos mayores de Quilpué hacia el **Hospital CAE de Quilpué** (San Martín 1270, esquina Samuel Valencia), se ejecutó el ciclo completo de validación del Sprint 3 sobre la rama principal **`main`** (commit `bf6d0f38`, incluyendo la integración del PR #32 y la carga oficial GTFS de la DTPR en Supabase). La verificación cubre las historias **HU #7** (*HU1*), **HU #8** (*HU2*), **HU #9** (*HU3*) y **HU #10** (*HU4*), asociadas a los objetivos **OE1, OE2, OE3 y OE4**.

> **Criterio de rigor:** Las suites de `src/` y `test/unit/` se informan de forma independiente; las pruebas que requieren ejecución manual en teléfono físico o terreno (HU #7 aceptación móvil, HU #8 accesibilidad peatonal, HU #9 T3–T5 y HU #10 C1–C9) se declaran explícitamente como **pendientes de ejecución del autor**, sin fabricar capturas ni tiempos.

### Resumen Ejecutivo de Resultados (Corte 3 de diciembre de 2026)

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

### Nivel 1: Pruebas Unitarias (Jest / NestJS)

Se verificó de forma aislada el comportamiento de los servicios `TelegramService`, `TelegramFormatterService`, `HaversineService`, `NlpService`, `ComparativeFlowService`, `HorariosService`, `RutasService`, `ColectivosService`, `TaxisService`, `AiExtractorService`, `AudioTranscriptionService`, `FormatterService`, `GeminiService` y `MqttService`, además de los controladores HTTP y de webhook de Telegram. Se validó en particular el flujo guiado por botones en 3 modalidades sin escritura, la exclusión de botones de simulación en producción, el filtro estricto de comuna Quilpué y coincidencia exacta de líneas (excluyendo `107D`/`111D`), el paradero de bajada en el Hospital CAE y los respaldos ante indisponibilidad de IA.

#### Evidencia de Salida en Consola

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

#### Detalle de Suites Ejecutadas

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

### Nivel 2: Pruebas de Integración y End-to-End (Supertest, API REST y Supabase)

Se evaluó la comunicación real entre los controladores REST de NestJS (`GET /`, `POST /api/chat`, `POST /api/chat/comparative` y `POST /api/chat/location`), la base de datos productiva en **Supabase (PostgreSQL)** con el catálogo oficial GTFS de la DTPR y los ajustes de Moovit, los eventos `callback_data` de Telegram, la conmutación automática ante caídas simuladas de IA y el bus de eventos **MQTT**.

#### Evidencia de Pruebas End-to-End (E2E)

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

#### Evidencia de Integración por Módulo y Rendimiento (Supertest + Supabase en vivo)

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

#### Evidencia de Conexión en Base de Datos Supabase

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

### Nivel 3: Pruebas de Sistema (scripts de extremo a extremo y verificación en vivo)

Se ejecutaron los scripts de sistema sobre datos reales de la provincia de Marga Marga (exportados a CSV en `backend/test/system/`), complementados con la auditoría en vivo de los 7 hitos urbanos de Quilpué frente al GTFS oficial de la DTPR y la generación de 6 evidencias visuales reproducibles.

| HU / Script | Muestra ejecutada (plan) | Resultados obtenidos (meta) |
|---|---|---|
| **HU #8 Geolocalización**<br>`hu3-ubicaciones.ts` → `hu3-resultados-sistema.csv` | 20 coordenadas reales (plan: mínimo 20): 10 en centros urbanos, 5 periféricas > 500 m, 3 rurales (Colliguay, Tabolango, Camino Troncal) y 2 en límites comunales. | Casos evaluables con paradero oficial DTPR: **20 de 20 (100%)**.<br>Enlaces a Google Maps (`dirflg=w`) válidos: **100%** (meta ≥ 90%).<br>Error geodésico Haversine vs. Vincenty < 10 m: **19 de 20 = 95%** (meta ≥ 85%; promedio `1,90 m`, P95 `5,61 m`; único caso > 10 m: Colliguay rural a 9,2 km con `20,08 m`).<br>Ampliación progresiva del radio (> 500 m): **100%** en los 7 casos periféricos/rurales.<br>Tiempo de respuesta: promedio `48,47 ms`, **`P95 = 175,59 ms`** (meta ≤ 1.500 ms). |
| **HU #7 Flujos comparativos**<br>`hu2-resultados-sistema.csv` | 15 combinaciones de dos pasos: 5 destinos × 3 modalidades. | Flujos completados en ambos pasos: **15 de 15 (100%)**.<br>Latencia Paso 1: promedio `241,45 ms`, **`P95 = 472,30 ms`** (≤ 1.500 ms).<br>Latencia Paso 2: promedio `203,72 ms`, **`P95 = 394,81 ms`** (≤ 1.500 ms).<br>Ciclo total: promedio `445,17 ms`, **`P95 = 651,10 ms`**.<br>*(Nota: este CSV proviene del generador de rendimiento con etiquetas heredadas; la veracidad productiva sin tarifas inventadas se valida en integración en vivo.)* |
| **HU #6 / HU #9 Banco IA**<br>`hu6-resultados-sistema.csv` | 30 prompts de consultas de transporte. | Respuestas técnicas sin error en modo respaldo: **30 de 30 (100%)** en `0 – 5,22 ms`.<br>Clasificación documental L1–L4 (HU #9, T3): **pendiente**, pues el CSV no conserva las 30 respuestas íntegras junto con fuentes oficiales fechadas. |

#### A. Verificación Funcional de Destinos, Paraderos y Sentido Único hacia el Hospital CAE (HU #8)

| Punto de origen verificado en Quilpué | Paradero DTPR de subida (sentido único Hospital CAE) | Distancia Haversine | Líneas confirmadas | Paradero de bajada en Hospital CAE |
|---|---|---:|---|---|
| Estación Quilpué (`Av. Enrique Costa 500`, `-33.0453, -71.4451`) | `PR-Q-025` Av. Los Carrera esq. Arturo Prat | ~299 m | `119` (~11 min), `111` (~15 min), `107` (~16 min) (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Plaza de Quilpué (`Plaza Arturo Prat`, `-33.049704, -71.441579`) | `PR-Q-065` Av. Los Carrera esq. Cumming | ~168 m | `119`, `111`, `107` (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Mall Plaza del Sol (`Diego Portales 822`, `-33.04706, -71.44116`) | `PR-Q-065` Av. Los Carrera esq. Cumming | ~140 m | `119`, `111`, `107` (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Municipalidad de Quilpué (`Vicuña Mackenna 684`, `-33.0461, -71.4449`) | `PR-Q-025` Av. Los Carrera esq. Arturo Prat | ~223 m | `119`, `111`, `107` (`dir=1`) | `PR-Q-070` San Martín esq. Samuel Valencia |
| Belloto Sur (`sector Tierras Rojas`, `-33.0578, -71.4090`) | `PR-Q-133` Tierras Rojas esq. El Alba | ~19 m | `119`, `107` (`dir=0`) | `PR-Q-054` San Martín esq. Buenos Aires |
| Los Pinos (`-33.0660, -71.4250`) | `PR-Q-127` Las Palmas esq. Manquehue | ~88 m | `111` (`dir=0`) | `PR-Q-054` San Martín esq. Buenos Aires |
| Estación El Belloto (`Av. Aviador Acevedo 651`, `-33.0432, -71.4064`) | Sin microbús directo al Hospital CAE (`107`/`119` a 1.520 m en Belloto Sur; `PR-Q-095` exige transbordo) | — | Ninguna directa — se recomienda Radio Taxi o transbordo vía Estación Quilpué | — |

*(Líneas excluidas explícitamente frente al Hospital CAE: **Línea 302** de Sol y Mar S.A. por circular por Av. Marga Marga, y variantes **`111-D`** / **`107D`** por Troncal Sur. Operador de `107`, `111` y `119` actualizado a nuevas empresas reguladas DTPR tras disolución de UN1 Fenur S.A. en septiembre de 2025.)*

#### B. Medición de Latencia y Tiempos de Respuesta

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

#### C. Cambio Automático de Estado Horario, Respaldo de Emergencia y Evidencias Visuales (`commit bf6d0f38`)

- **Horarios en zona `America/Santiago`:** En `chat-horarios.e2e-spec.ts` (4/4 aprobados), las consultas diurnas devuelven `EN_SERVICIO` con los horarios oficiales DTPR cargados en Supabase, mientras que las consultas nocturnas (03:30 hrs) activan de inmediato la alerta `FUERA_DE_HORARIO` sin tablas hardcodeadas.
- **Respaldo determinista y enlaces `tel:`:** Ante interrupciones de consulta externa, el bot dispone del catálogo precalculado de hitos (`hitos-precalculados-quilpue.ts`) y genera enlaces directos de marcación móvil para las centrales verificadas (`Radio Taxi Mercurio +56 9 9226 6678` y `Taxi-Traam +56 32 273 5088`), sin mostrar contactos no verificados ni derivar a `131`/ambulancias.
- **Evidencias visuales reproducibles:** Se generaron **6 reportes HTML + PNG** en `docs/evidencias-pruebas/` (`01_resumen_general_hu2_hu3_hu5_hu6`, `02_evidencia_hu2_seleccion_comparativa_tiempos`, `03_evidencia_hu3_geolocalizacion_haversine_tiempos`, `04_evidencia_hu5_colectivos_quilpue`, `05_evidencia_hu6_inteligencia_artificial_tiempos` y `06_consola_jest_suites_completas`).

### Nivel 4: Pruebas de Aceptación (UAT y Validación Comparativa HU #10)

Se diseñaron y consolidaron cuatro protocolos formales de aceptación individual por criterios en `backend/docs/acceptance/` (`hito3-hu1-ejecucion.md` a `hito3-hu4-ejecucion.md`), contrastados con fuentes oficiales:

| Protocolo | Procedimiento | Resultado actual | Meta | Dictamen |
|---|---|---|---|---|
| **Checklist de interfaz con botones** *(HU #7, T11)* | Verificación de bienvenida, etiquetas visibles (no solo íconos), ocultamiento de simulación en producción, flujo sin ubicación y recorrido completo en ≤ 4 toques desde Telegram móvil. | Lógica completa y flujo en ≤ 3 toques verificados en pruebas unitarias (`48/48`) e integración (`8/8`); falta registro visual y capturas en teléfono real. | ≥ 90% de criterios · ≤ 4 toques | Parcial alto *(pendiente captura móvil)* |
| **Validación de paraderos hacia el Hospital CAE** *(HU #8, T11)* | Cotejo de paraderos recomendados contra DTPR/Moovit y verificación de trayecto peatonal, vereda y accesibilidad física (refugio, asiento, cruces) en Google Maps / terreno. | Respaldado por GTFS oficial DTPR (`539` paradas, `39` sentido único Hospital CAE, `20/20` en sistema con `95% < 10 m` y 7 hitos auditados); pendiente registro puntual de accesibilidad peatonal en terreno. | ≥ 85% de coincidencia en 20 casos | Técnicamente respaldado *(pendiente terreno)* |
| **Línea base y lineamientos de información correcta** *(HU #9, T1–T5)* | Consolidar tiempos y pasos de 4 plataformas (Moovit, Red Regional, Google Maps y Google), definir 4 lineamientos L1–L4 con fuente oficial y clasificar 30 respuestas de IA con evidencia. | Línea base consolidada (`180,25 s` promedio; Google Maps `90 s`), 4 lineamientos L1–L4 definidos y tabla exploratoria de 30 consultas IA incluida en *Fundamentación* (`Gemini 1/10`, `ChatGPT 0/10`, `Claude 0/10`); faltan las 4 capturas de plataformas con faltantes por L1–L4 y las 30 respuestas íntegras con fuentes fechadas. | 100% entregables con evidencia · 30/30 clasificadas L1–L4 | Parcial *(pendiente evidencia documental)* |
| **Validación comparativa: 9 consultas y 3 corridas** *(HU #10, T1–T6)* | Ejecutar las 9 consultas `C1–C9` en Telegram móvil, evaluar cumplimiento de L1–L4 con fuente fechada y cronometrar 3 corridas completas registrando tiempo total y cantidad de toques. | Protocolo `C1–C9` y plantilla listos; backend operativo con datos DTPR para L1, L2 y L4 (y resguardo honesto en L3/colectivos); 0/9 consultas y 0/3 corridas ejecutadas aún en teléfono real. | ≥ 8/9 cumplen L1–L4 · tiempo medio ≤ 90,125 s (≤ 45 s vs. Maps) · ≤ 4 toques y ≥ 25% reducción | Pendiente ejecución móvil |

> **Conclusión de Ejecución de Pruebas:** Toda la deuda técnica de pruebas arrastrada del corte inicial del 27 de noviembre quedó resuelta al **100%** (**226/226 pruebas automatizadas** en 23 suites con **P95 ≤ 432 ms** y **20/20 escenarios geográficos** con **95% < 10 m** y **P95 = 175,59 ms**). El cierre empírico completo queda acotado exclusivamente a la ejecución manual en dispositivo móvil y terreno a cargo del autor (**HU #7 T10–T11**, **HU #8 T11 terreno**, **HU #9 T3–T5** y **HU #10 C1–C9 y 3 corridas**).

---

## 4. Evidencia de Monitoreo y Control del Sprint 3

> **Nota editorial:** Esta sección reemplaza íntegramente el bloque del Sprint 1 (25 ago – 13 sep, PR #3–#21) que había quedado duplicado al final del documento Word.

### 1. Resumen de seguimiento del Sprint 3
- **Alcance comprometido:** Historias **HU #7, HU #8, HU #9 y HU #10** (**50 SP** / **44,67 hrs estimadas** / **33 tareas técnicas**), orientadas a **OE1, OE2, OE3 y OE4**.
- **Ramas y Pull Requests integrados a `main`:** PR #26 (`test/hu2`), PR #27 (`test/hu3`), PR #28 (`test/hu6`), PR #29 (`docs/hito3-hu2-haversine`), PR #30 (`docs/hito3-hu3-linea-base`), PR #31 (`docs/hito3-hu4-comparativa`), PR #32 (`rama.correcion`, merge `a0674446`), más commits de cierre `a6768c52` (coordenadas verificadas + flujo 3 modalidades + Railway) y `bf6d0f38` (evidencias visuales HTML/PNG).
- **Calidad automatizada al cierre:** Build **0 errores**, **226/226 pruebas automatizadas (100%)**, **20/20** casos evaluables en prueba de sistema geográfica (`95% < 10 m`, `P95 = 175,59 ms`) y **0 secretos/tokens expuestos** en el repositorio.

### 2. Cronograma operativo real del Sprint 3

| Bloque | Objetivo | Actividades ejecutadas y verificables |
|---|---|---|
| **Bloque 1 (22 oct – 28 nov)**<br>Auditoría de fuentes, línea base y PRs documentales | Auditar confiabilidad de datos, eliminar alucinaciones y consolidar lineamientos L1–L4 y protocolos. | Integración de PR #26–#28; auditoría de fuentes y geolocalización; consolidación de línea base de 4 plataformas (180,25 s) y L1–L4 (PR #30); protocolo C1–C9 y 3 corridas (PR #31); informe HU #8 (PR #29); migración SQL `migrar-verificacion-fuentes.sql`. |
| **Bloque 2 (30 nov – 1 dic)**<br>Carga GTFS DTPR, corrección Moovit y PR #32 | Cargar datos oficiales de Marga Marga en Supabase, depurar sentidos y corregir defectos técnicos. | Importación *streaming* de **539 paraderos**, **58 recorridos** y **149 horarios DTPR** (`importar-gtfs-dtpr.ts`); corrección Moovit/DTPR de `107`, `111`, `111-D`, `119` y `302` (`corregir-lineas-moovit.ts`); depuración de 32 paraderos en sentido contrario; carga estandarizada de 3 colectivos de Quilpué (base y teléfono verificados) y 2 radiotaxis vigentes; filtro exacto sin `107D`/`111D`; merge **PR #32** (`a0674446`). |
| **Bloque 3 (1 – 2 dic)**<br>Auditoría de 5 hitos, UX 3 modalidades, Railway y evidencias | Corregir coordenadas reales, perfeccionar flujo de botones y preparar despliegue cloud persistente. | Auditoría real contra GTFS de Estación Quilpué, Plaza Arturo Prat/Eugenio Rengifo, Mall Plaza del Sol (`Diego Portales 822`), Municipalidad y Estación El Belloto; actualización de `hitos-precalculados-quilpue.ts`; flujo en 2 pasos (ubicación predefinida → 3 modalidades → detalle sin pedir GPS); configuración `backend/railway.json` (`a6768c52`); generación de 6 reportes visuales HTML/PNG (`bf6d0f38`). |
| **Bloque 4 (Pendiente autor)**<br>Validación móvil y evidencias de plataformas base | Cerrar UAT en celular y clasificación documental L1–L4. | 4 capturas de plataformas de línea base + clasificación L1–L4 de 30 respuestas IA (HU #9 T3–T5) y ejecución de C1–C9 + 3 corridas cronometradas en Telegram móvil (HU #7 T10–T11 y HU #10 T2–T6). |

### 3. Control del Sprint Backlog (33 tareas técnicas — 50,0 SP)

| HU | Tareas cumplidas | Tareas parciales | Tareas pendientes (manuales autor) | Resumen verificable |
|---|---:|---:|---:|---|
| **HU #7** (13,0 SP · 11 tareas) | **9 tareas** (9,5 SP: T1–T9) | 0 | **2 tareas** (3,5 SP: T10–T11 móvil) | 100% desarrollo backend, teclado fijo dinámico, ubicaciones predefinidas, flujo ≤ 3 toques y pruebas unitarias/integración/E2E cerradas. |
| **HU #8** (21,0 SP · 11 tareas) | **10 tareas** (20,0 SP: T1–T10) | **1 tarea** (1,0 SP: T11 terreno) | 0 | 539 paraderos DTPR, 39 en sentido único Hospital CAE, filtro exacto Quilpué + sin `107D`/`111D`, bajada con Maps, plan de emergencia precalculado y sistema 20/20 (95% < 10 m). |
| **HU #9** (8,0 SP · 5 tareas) | **1 tarea** (1,5 SP: T2) | **1 tarea** (2,0 SP: T1) | **3 tareas** (4,5 SP: T3–T5) | Lineamientos L1–L4 y tabla base (180,25 s) documentados; faltan capturas de plataformas y clasificación L1–L4 de 30 respuestas íntegras. |
| **HU #10** (8,0 SP · 6 tareas) | **1 tarea** (1,0 SP: T1) | 0 | **5 tareas** (7,0 SP: T2–T6 móvil) | Protocolo C1–C9 y plantilla de 3 corridas listos; falta ejecución en Telegram móvil. |
| **TOTAL (50,0 SP · 33 tareas)** | **21 cumplidas (32,0 SP · 64%)** | **2 parciales (3,0 SP · 6%)** | **10 pendientes manuales (15,0 SP · 30%)** | **100% del desarrollo técnico y pruebas automatizadas (226/226) completado y en `main`.** |

### 4. Verificación de Definition of Done (DoD — Sprint 3)

| Criterio de terminado (DoD) | Estándar exigido | Resultado verificado | Estado |
|---|---|---|---|
| Compilación limpia | `npm run build` sin errores | Exit code 0 (0 errores TypeScript) | **Cumplido** |
| Pruebas unitarias | 100% de suites aprobadas | `src/`: **164/164 (100%)** · `test/unit/`: **39/39 (100%)** | **Cumplido** |
| Pruebas E2E e integración | ≥ 90% y P95 ≤ 500 ms | E2E: **5/5 (100%)** · Integración: **18/18 (100%)** | **Cumplido** |
| Exactitud geodésica | Error < 10 m en ≥ 85% (20 casos) | **95% < 10 m** (20/20 evaluables vs. Vincenty) · Maps **100%** · P95 **175,59 ms** | **Cumplido** |
| Integridad y seguridad | Cero alucinaciones y cero secretos en Git | Trazabilidad `fuente_url` + `verificado`; 0 secretos en PR #32; `.env` y GTFS crudo en `.gitignore` | **Cumplido** |
| Evidencia UAT y aceptación móvil | Capturas, 9 consultas y 3 corridas | Protocolos y evidencias técnicas listos; ejecución móvil a cargo del autor | **Pendiente autor** |

### 5. Cumplimiento de las métricas de los objetivos (OE1–OE4)

| Objetivo / Métrica | Meta del proyecto | Evidencia | Resultado al cierre técnico | Estado |
|---|---|---|---|---|
| **OE1 — Línea base y calidad de datos** | Evaluar plataformas actuales (tiempos, pasos, faltantes y exactitud) y contar con fuentes oficiales L1–L4 | `hu3-linea-base-y-calidad-informacion.md` + GTFS DTPR + Moovit PDFs | Línea base documentada (180,25 s); **539 paraderos**, **58 líneas** (3 directas Hospital CAE: `107`, `111`, `119`) y **149 horarios DTPR** verificados; faltan capturas de plataformas base y clasificación de 30 respuestas IA. | **Parcial alto** |
| **OE2 — Flujo ≤ 4 pasos y paradero más cercano** | Flujo ≤ 4 pasos (≥ 25% reducción), error < 10 m en ≥ 85% y P95 ≤ 1,5 s | `telegram.service.spec.ts` + `hu3-ubicaciones.ts` + integración | Flujo guiado operativo en **2 a 3 toques** sin escribir; error < 10 m en **95%** (20/20); Maps **100%**; P95 **175,59 ms** (sistema) y **≤ 432 ms** (integración). Pendiente medición en celular. | **Cumple técnicamente; falta medición móvil** |
| **OE3 — Agrupación de fuentes y reducción de tiempo ≥ 50%** | Agrupar microbuses, colectivos y radiotaxis verificados reduciendo tiempos ≥ 50% (≤ 90,125 s) | Supabase + `movitech_datos_quilpue_verificados.json` + comparativo | Microbuses DTPR, 2 radiotaxis vigentes y 3 colectivos de Quilpué (base/teléfono) integrados en el flujo de 3 modalidades con latencia backend < 1 s. Pendiente cronometraje real en celular y confirmación en terreno de tarifas/trazado de colectivos. | **Cumple en arquitectura y microbuses/taxis; parcial en colectivos y medición móvil** |
| **OE4 — Validación frente a lineamientos** | ≥ 8/9 consultas cumplen L1–L4 | `hu4-pruebas-comparativas-movitech.md` | Protocolo C1–C9 consolidado y backend respaldado en L1, L2 y L4; ejecución en Telegram móvil a cargo del autor. | **Pendiente ejecución manual** |

### 6. Registro de commits del Sprint 3

Commits y Pull Requests del Sprint 3, extraídos del historial real de Git del repositorio `https://github.com/benjita-unab/Proyecto-de-titulo` (período 22 de octubre al 2 de diciembre de 2026):

| Hash | Fecha (2026) | Mensaje de commit / Pull Request | HU |
|---|---|---|---|
| `bf6d0f38` | 02-12 08:09 | `mejoras proyecto` (6 evidencias visuales HTML/PNG en `docs/evidencias-pruebas/` y actualización de CSVs de sistema) | HU #7, HU #8 |
| `a6768c52` | 02-12 05:26 | `chore: preparar migracion del backend MoviTech a Railway y coordenadas verificadas` (`railway.json`, `0.0.0.0`, hitos verificados y flujo 3 modalidades) | HU #7, HU #8 |
| `a0674446` | 01-12 23:19 | `Merge pull request #32 from benjita-unab/rama.correcion` | PR #32 (HU #7–#10) |
| `866313a9` | 01-12 23:17 | `mejoras app` (GTFS DTPR en Supabase, correcciones Moovit `107/111/119/302`, 39 paraderos sentido único Hospital CAE, bajada con Maps, 2 radiotaxis vigentes y 3 colectivos) | HU #7–#10 |
| `97e86350` | 28-11 00:47 | `Merge pull request #31 from benjita-unab/docs/hito3-hu4-comparativa` | PR #31 (HU #10) |
| `4bd33ea7` | 27-11 19:00 | `Merge pull request #30 from benjita-unab/docs/hito3-hu3-linea-base` | PR #30 (HU #9) |
| `f8e1f384` | 27-11 11:43 | `Merge pull request #29 from benjita-unab/docs/hito3-hu2-haversine` | PR #29 (HU #8) |
| `b30b83cf` | 27-11 10:19 | `eviidencia monitoreo y control` | HU #8 |
| `e0c4b86f` | 27-11 10:00 | `comparativa dispositivos` | HU #10 |
| `67afe989` | 27-11 09:07 | `lineamientos plataformas` | HU #9 |
| `58701378` | 27-11 09:01 | `docs: record Hito 3 HU4 comparison tests` | HU #10 |
| `c6caad3f` | 27-11 09:00 | `docs: record Hito 3 HU3 baseline assessment` | HU #9 |
| `f0e7245d` | 27-11 08:59 | `docs: record Hito 3 HU2 test execution` | HU #8 |
| `05f83c14` | 27-11 04:35 | `cambios proyecto` (auditoría de fuentes y migración `migrar-verificacion-fuentes.sql`) | HU #7, HU #8 |
| `aeedc136` | 22-10 17:56 | `Merge pull request #28 from benjita-unab/test/hu6-pruebas-ia` | PR #28 (HU #6) |
| `0406861c` | 22-10 17:54 | `Merge pull request #27 from benjita-unab/test/hu3-pruebas-haversine` | PR #27 (HU #8) |
| `bb4e9139` | 22-10 17:51 | `Merge pull request #26 from benjita-unab/test/hu2-pruebas-comparativo` | PR #26 (HU #7) |

### 7. Controles de Monitoreo Operativo (MC-01 a MC-06)

| ID | Punto de control | Estado actual | Evidencia verificable |
|---|---|---|---|
| **MC-01** | Integridad de esquema y datos oficiales en Supabase | 🟢 **Cumplido** (`539` paradas, `39` sentido Hospital CAE, `58` líneas, `149` horarios, `2` radiotaxis vigentes, `3` colectivos con base/teléfono) | `migrar-verificacion-fuentes.sql`, `importar-gtfs-dtpr.ts`, `corregir-lineas-moovit.ts`, `movitech_datos_quilpue_verificados.json` |
| **MC-02** | Regresión automatizada (Build, Unitarias, E2E, Integración) | 🟢 **226/226 pruebas (100%)** | Salidas Jest + `06_consola_jest_suites_completas.png` + SHA `a6768c52`/`bf6d0f38` |
| **MC-03** | Exactitud geodésica y sentido hacia el Hospital CAE (HU #8) | 🟢 **Cumplido** (`20/20`, 95% < 10 m, P95 175,59 ms + 4 sectores en vivo) | `backend/test/system/hu3-resultados-sistema.csv` |
| **MC-04** | Auditoría documental L1–L4 (HU #9 T3–T5) | 🔴 **Pendiente autor** | 4 capturas de plataformas + 30 respuestas clasificadas |
| **MC-05** | Pruebas comparativas y aceptación móvil (HU #7 y HU #10) | 🔴 **Pendiente autor** | 9 capturas C1–C9 + 3 corridas cronometradas en celular |
| **MC-06** | Despliegue cloud persistente y CI en GitHub Actions | 🟡 **Railway configurado (`backend/railway.json`); CI pendiente** | Commit `a6768c52`; activar servicio en Railway y `.github/workflows/ci.yml` |

---

## 5. Evidencia de Liberación del MVP (Sprint 3)

Al cierre de la Iteración 3 (commit `bf6d0f38` en `main`), el MVP de **MoviTech** opera sobre **Telegram** (backend NestJS preparado para despliegue persistente en **Railway**, bus MQTT desacoplado y **Supabase/PostgreSQL** como base principal verificada), consolidando respecto del Sprint 2:

- **Catálogo oficial DTPR y Moovit verificado en Supabase:** **539 paraderos oficiales** de Marga Marga (con **39 paraderos de Quilpué en sentido único hacia el Hospital CAE**, excluidos 32 paraderos de sentido contrario), **58 recorridos** con únicamente las **3 líneas directas al frente del Hospital CAE (`107`, `111`, `119`)** activas (excluidas `302` y `111-D`, operador actualizado post-UN1 Fenur), **149 franjas horarias oficiales**, **2 centrales de radiotaxi vigentes** (`Radio Taxi Mercurio` y `Taxi-Traam`) y **3 líneas de colectivos de Quilpué** documentadas con base y teléfono verificados.
- **Interfaz guiada por teclado inferior fijo (HU #7):** 5 ubicaciones predefinidas verificadas (`Estación Quilpué`, `Plaza de Quilpué`, `Mall Plaza del Sol`, `Municipalidad de Quilpué`, `Belloto Sur`) + GPS real, despliegue inmediato del comparativo de 3 modalidades y paso directo al detalle sin re-solicitar ubicación (≤ 3 toques).
- **Cálculo geodésico exacto con paradero de bajada y plan de emergencia (HU #8):** Haversine restringido a Quilpué, coincidencia exacta de líneas (sin `107D`/`111D`), paradero de bajada en el Hospital CAE (`PR-Q-070` / `PR-Q-054`) con Google Maps y plan de emergencia precalculado (`hitos-precalculados-quilpue.ts`) ante caídas de red.
- **Resiliencia y SLA acreditados:** **226/226 pruebas automatizadas (100%)**, **0 timeouts E2E**, **95% < 10 m** contra Vincenty, respaldo NLP Nivel 1 en **P95 = 13 ms**, zona horaria explícita `America/Santiago` y CORS restringible por `CORS_ORIGINS`.

---

## 6. Problemas Abiertos al Cierre del Sprint 3

1. **Validación en terreno de taxis colectivos y tarifario DTPR estructurado (R-06):** Las 3 líneas de colectivos de Quilpué (`Línea 100 Centenario`, `Nuevo Milenio`, `Marga Marga`) ya cuentan con base, teléfono y fuentes documentadas al 01-12-2026, pero su recorrido calle por calle hacia San Martín 1270, horario exacto y tarifa vigente permanecen marcados con `verificado = false` (*"Por confirmar en terreno"*) junto con el tarifario oficial estructurado de buses, aplicando resguardo anti-alucinación y sin extrapolar automáticamente la rebaja legal del 50 % a colectivos.
2. **Evidencias manuales en dispositivo móvil y plataformas de línea base (HU #7 T10–T11, HU #9 T3–T5 y HU #10 T2–T6):** Restan las 4 capturas de plataformas base con desglose L1–L4, las 30 respuestas íntegras de IA con fuentes fechadas y la ejecución en Telegram móvil de las 9 consultas (C1–C9) más las 3 corridas cronometradas (a cargo del autor).
3. **Activación final del despliegue persistente en Railway y CI en GitHub Actions (R-02 / MC-06):** `backend/railway.json` y `main.ts` ya están versionados en `main` (`a6768c52`); resta completar el alta del servicio en Railway, migrar el webhook de Telegram a la URL fija HTTPS y añadir un workflow `.github/workflows/ci.yml` para ejecutar Jest automáticamente en cada PR.
4. **Integración completa de motor SQLite y enrutamiento multimodelo OpenRouter (deuda técnica del Sprint 2 / R-07):** La contingencia local opera con `movitech_backup.sqlite.json` y el plan de emergencia precalculado de hitos; la migración al motor SQLite relacional y el enrutamiento multimodelo vía OpenRouter quedan formalmente proyectados como continuidad evolutiva.

---

## 7. Trabajo Futuro

1. **Sistema de Cron automatizado de búsqueda y validación periódica de fuentes (Railway Cron Jobs):** Evolucionar `CronSyncService` hacia un job programado independiente en Railway (por ejemplo semanal, sin consumir memoria 24/7 en el servidor web) que: (a) verifique vigencia HTTP (`200` vs. `404`), `ETag`/`Last-Modified` y cambios de contenido sobre todas las `fuente_url` almacenadas en Supabase (DTPR, Moovit PDFs, fichas de colectivos y radiotaxis); (b) monitoree fuentes oficiales en lista blanca estricta (`dtpr.gob.cl`, `datos.gob.cl` para nuevos ZIP GTFS, `efe.cl` y RNSTP/MTT); y (c) opere bajo política *human-in-the-loop*, actualizando automáticamente solo datos deterministas oficiales y generando alertas de revisión humana ante cambios en páginas no estructuradas para preservar la garantía de cero alucinaciones.
2. **Integración operativa de SQLite y sincronización periódica:** Consolidar un motor SQLite relacional con sincronización periódica desde Supabase como respaldo local completo ante caídas de red, superando el uso transitorio del snapshot JSON y del catálogo precalculado de hitos.
3. **Enrutamiento multimodelo mediante OpenRouter:** Incorporar OpenRouter en el módulo de extracción de datos con IA para distribuir solicitudes entre modelos livianos con fallback automático ante saturación de cuota o errores HTTP 503.
4. **Expansión territorial y cobertura hacia el Hospital Biprovincial Quillota–Petorca:** Ampliar la cobertura verificada hacia otras comunas cercanas de la red regional e incorporar los recorridos, paraderos, frecuencias y alternativas de transporte hacia el Hospital Biprovincial Quillota–Petorca.
5. **Validación en terreno de accesibilidad peatonal y canal WhatsApp Business:** Levantar presencialmente pendiente de calles, cruces semaforizados y presencia de refugios/asientos en los paraderos `PR-Q-025`, `PR-Q-065`, `PR-Q-051`, `PR-Q-133` y `PR-Q-095`, y evaluar la migración comercial futura hacia la API oficial de WhatsApp Business.
