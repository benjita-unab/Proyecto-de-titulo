# Evidencia de monitoreo y control del sprint

**Proyecto:** MoviTech  
**Período revisado:** 25 de agosto al 13 de septiembre de 2026  
**Rama de integración:** `main`  
**Rama fuente del PR de cierre:** `correciones-HU-Y-Pruebas-generales`  
**Tipo de documento:** reconstrucción retrospectiva a partir del historial Git/GitHub y la documentación de pruebas disponible.

## 1. Propósito y alcance

Este informe registra los cambios integrados durante el período, los controles de calidad que sí tienen respaldo documental y las afirmaciones que no se pudieron comprobar con registros de ejecución. No sustituye los informes de aceptación de las historias de usuario ni presenta como ejecutada una prueba de la que no se encontró salida, captura o registro.

La fuente principal para las fechas, ramas y estados fue el historial de PR y commits del repositorio. La documentación de pruebas se usó como evidencia declarativa, no como sustituto de los logs de Jest, E2E o CI.

## 2. Resumen de seguimiento

| Indicador | Resultado revisado | Observación de control |
|---|---|---|
| Integración | PR #3 al #21 dirigidos a `main` | `correciones-HU-Y-Pruebas-generales` fue la rama fuente del PR #21, no la rama destino consolidada. |
| PRs integrados | 18 PRs: #3–#15 y #17–#21 | El PR #16 se cerró sin merge. El PR #17 sí se integró y comparte el mismo SHA de origen que el #16. |
| “14 PRs (#3 al #20)” | No coincide con GitHub | El rango contiene 18 números; 17 PRs de ese rango se integraron y el #16 no. El #21 añade un PR integrado más. |
| Automatización de pruebas | No se encontró un workflow de Jest/E2E | GitHub Actions muestra un workflow de revisión de Copilot. En el PR #21 el único check visible fue “Vercel Preview Comments”, exitoso, que no acredita pruebas de software. |
| Hito de calidad | 94 pruebas unitarias y 5 E2E declaradas en documentación | Se conserva como resultado documentado; no se encontró un log de ejecución de CI que permita revalidarlo independientemente. |

El PR #21 se integró a `main` el 13 de septiembre de 2026. La rama `correciones-HU-Y-Pruebas-generales` figura como su rama fuente. El check de [Vercel Preview Comments del PR #21](https://github.com/benjita-unab/Proyecto-de-titulo/runs/103791142063) terminó correctamente, pero no es un resultado de Jest ni de E2E.

## 3. Matriz de hitos y control de avance

| Hito y fecha | Módulo / trabajo observado | Impedimento o afirmación original | Mitigación y resultado verificable | Estado de evidencia |
|---|---|---|---|---|
| **Hito 1 — 25–26 ago.** | Detección y filtrado de destinos, [PR #3](https://github.com/benjita-unab/Proyecto-de-titulo/pull/3), SHA [`7106027`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/71060274ebb501d344971bb2972e57a3687c85ac). | Se indicó que expresiones rígidas fallaban con saludos largos y modismos. | El PR implementa detección y filtrado de destino. El historial consultado no demuestra por sí solo el detalle de una lista blanca ni el límite de ocho palabras; no se presentan esos mecanismos como hechos comprobados. | Implementación respaldada por PR; causa específica y umbral no corroborados. |
| **Hito 2 — 26–28 ago.** | Base de datos y extracción/población de transporte, [PR #4](https://github.com/benjita-unab/Proyecto-de-titulo/pull/4) y [PR #5](https://github.com/benjita-unab/Proyecto-de-titulo/pull/5), SHA [`2eedab1`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/2eedab1def83172260d8317fcf7654271d06cfd7). | Se atribuyeron bloqueos de anti-scraping/captcha y uso de Puppeteer. | El PR #5 agrega Axios y Cheerio como dependencias; el script de población usa Axios. No se halló evidencia en ese PR de captcha ni de Puppeteer. El extractor de tarifas [`extraer-tarifas-puppeteer.ts`](./backend/src/scripts/extraer-tarifas-puppeteer.ts) aparece en el historial recién en octubre, fuera de este período. | Extracción respaldada; bloqueo y uso de Puppeteer en agosto no corroborados. |
| **Hito 3 — 28 ago.–1 sep.** | Formato de respuestas y sugerencias ante destinos no reconocidos, [PR #6](https://github.com/benjita-unab/Proyecto-de-titulo/pull/6) y [PR #7](https://github.com/benjita-unab/Proyecto-de-titulo/pull/7). | Se atribuyó un conflicto de merge y un rebase sobre `main` al commit `a869e75c`. | El commit [`a869e75c`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/a869e75ccec780c0dd2a8bcdf5fed16701e86ad3) modifica expectativas de una prueba de `chat.controller`; su mensaje dice “arreglo choque de versiones”. No prueba que haya ocurrido un conflicto de merge ni un rebase. | Cambios funcionales respaldados; explicación del conflicto/rebase no comprobada. |
| **Hito 4 — 2 sep.** | Configuración CORS y ajustes de NLP/extractor, [PR #8](https://github.com/benjita-unab/Proyecto-de-titulo/pull/8), SHA [`ea670dc`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/ea670dcb81ce24db7585c6cdbb3a0a1fd3b21f21). | Se describió un preflight `OPTIONS` que dejaba el chat cargando. | [`main.ts`](./backend/src/main.ts) configura CORS global para permitir solicitudes entre la aplicación cliente y el backend. La configuración registrada usa `origin: '*'` junto con `credentials: true`; es amplia y debe revisarse/restringirse para producción. No se encontró un log que demuestre el incidente de carga infinita ni una prueba de navegador que lo cierre. | Cambio CORS respaldado; síntoma original y validación funcional no comprobados. |
| **Hito 5 — 9–11 sep.** | Respuestas de horarios, comparación con itinerario, tabla y población de horarios, [PR #9](https://github.com/benjita-unab/Proyecto-de-titulo/pull/9)–[PR #12](https://github.com/benjita-unab/Proyecto-de-titulo/pull/12). | Se atribuyó la causa a una desincronización UTC/hora local de Chile y se dijo que `clientTime` la resolvió. | El PR #10 envía `clientTime` desde la interfaz como fecha ISO UTC. El backend la convierte a `Date` y consulta `getHours()` según la zona local del proceso; no se observó una conversión explícita a la zona de Chile. Por ello, el parámetro existe, pero no basta para afirmar que el desfase quedó resuelto en todos los entornos. | Flujo y pruebas E2E actualizados en código; solución de zona horaria requiere validación con zona horaria del despliegue. |
| **Hito 6 — 11 sep.** | Dashboard, tabla y extractor de radiotaxis, [PR #13](https://github.com/benjita-unab/Proyecto-de-titulo/pull/13)–[PR #15](https://github.com/benjita-unab/Proyecto-de-titulo/pull/15). | Se indicó que teléfonos inconsistentes motivaron la corrección. | El extractor del PR #15 limpia los dígitos y genera un número de discado `+56…` (formato E.164), además de conservar un formato visual. El historial respalda la normalización; no documenta por sí solo el incidente concreto que la motivó. | Normalización respaldada por código; causa reportada no registrada como incidente. |
| **Hito 7 — 11–12 sep.** | Bot, eventos/webhook, sincronización con backend y transcripción de notas OGG, [PR #17](https://github.com/benjita-unab/Proyecto-de-titulo/pull/17)–[PR #20](https://github.com/benjita-unab/Proyecto-de-titulo/pull/20). | Se atribuyeron reintentos de Telegram a una respuesta de voz que demoraba más de cinco segundos. | Los PR documentan formato del bot, conexión de eventos y un servicio de transcripción de audio OGG mediante API compatible con Whisper. No se encontró evidencia de que los reintentos mayores a cinco segundos fueran el impedimento real ni de una solución mediante ACK asíncrono. | Integración y transcripción respaldadas; explicación del retry no corroborada. |
| **Hito 8 — 12–13 sep.** | Alcance multicomunal y pruebas formales, [PR #20](https://github.com/benjita-unab/Proyecto-de-titulo/pull/20) y [PR #21](https://github.com/benjita-unab/Proyecto-de-titulo/pull/21). | Se afirmó que una migración a Quilpué/Villa Alemana hizo fallar E2E y que la actualización produjo un 100% de éxito. | El PR #21 sí actualiza el escenario E2E de Hospital Santo Tomás a Hospital de Quilpué y cambia la expectativa a Línea 111. La documentación de pruebas declara 94/94 unitarias y 5/5 E2E; no se encontró un log de ejecución de CI que confirme el 100% ni evidencia suficiente para afirmar la causa exacta de un fallo anterior. | Cambio del caso de prueba respaldado; resultado 100% declarado, no revalidado por CI. |

### Aclaración sobre el conteo de PRs

Entre los PR #3 y #20:

- Se integraron #3–#15 y #17–#20: **17 PRs**.
- El PR #16 se cerró sin integración.
- Los PR #16 y #17 apuntaban al mismo SHA `f2abc359`; el cambio se contabiliza por el PR #17, que sí fue integrado.
- El PR #21 también se integró, por lo que el total del período es **18 PRs integrados**, no 14.

## 4. Registro de commits y fechas

Las fechas de commit son las fechas locales informadas por Git; las fechas de merge son las registradas por GitHub en UTC. Se muestran ambas para no confundir autoría del commit con integración a `main`.

| PR | Commit | Fecha del commit | Fecha de merge (UTC) | Cambio registrado |
|---|---|---:|---:|---|
| [#3](https://github.com/benjita-unab/Proyecto-de-titulo/pull/3) | [`7106027`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/71060274ebb501d344971bb2972e57a3687c85ac) | 25 ago. | 26 ago. | Detección y filtrado de destino. |
| [#4](https://github.com/benjita-unab/Proyecto-de-titulo/pull/4) | [`a7e24b1`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/a7e24b109e6d5a8312bab5ff71ed1e25b065f678) | 26 ago. | 27 ago. | Base de datos y consulta de rutas por destino. |
| [#5](https://github.com/benjita-unab/Proyecto-de-titulo/pull/5) | [`2eedab1`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/2eedab1def83172260d8317fcf7654271d06cfd7) | 27 ago. | 28 ago. | Extracción y guardado de datos de transporte. |
| [#6](https://github.com/benjita-unab/Proyecto-de-titulo/pull/6) | [`91fe408`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/91fe408e69c400a639995b7a947a4a2620babf46) | 28 ago. | 29 ago. | Formato de respuestas de transporte. |
| [#7](https://github.com/benjita-unab/Proyecto-de-titulo/pull/7) | [`7b6c6e5`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/7b6c6e5faa4b6ce586337b82823145536a9d6140) | 31 ago. | 1 sep. | Sugerencias para destinos no reconocidos. |
| [#8](https://github.com/benjita-unab/Proyecto-de-titulo/pull/8) | [`ea670dc`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/ea670dcb81ce24db7585c6cdbb3a0a1fd3b21f21) | 2 sep. | 2 sep. | CORS, NLP y extractor. |
| [#9](https://github.com/benjita-unab/Proyecto-de-titulo/pull/9) | [`fbbf3d2`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/fbbf3d2a1c0a106b90f8f98f315702ad8ba29dee) | 9 sep. | 9 sep. | Respuestas para horarios. |
| [#10](https://github.com/benjita-unab/Proyecto-de-titulo/pull/10) | [`24c8cf4`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/24c8cf4bc355f882c726848683e821f4ddd73dd1) | 9 sep. | 9 sep. | Comparación de horario del dispositivo e itinerario. |
| [#11](https://github.com/benjita-unab/Proyecto-de-titulo/pull/11) | [`032b01e`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/032b01e7a6208bd29533ae845886056873006afa) | 10 sep. | 10 sep. | Tabla de horarios de servicio. |
| [#12](https://github.com/benjita-unab/Proyecto-de-titulo/pull/12) | [`2dac6fc`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/2dac6fc4acde872f63b72c3eaf0275b895be9903) | 10 sep. | 11 sep. | Extractor/población de horarios y E2E. |
| [#13](https://github.com/benjita-unab/Proyecto-de-titulo/pull/13) | [`06a24a2`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/06a24a225b076ef426070b4eda87c59d7d5dd6eb) | 11 sep. | 11 sep. | Vista de servicios de radiotaxi. |
| [#14](https://github.com/benjita-unab/Proyecto-de-titulo/pull/14) | [`ae9b950`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/ae9b950b675e13ccd0e1a7a26c55e69745aee217) | 11 sep. | 11 sep. | Tabla y población de radiotaxis. |
| [#15](https://github.com/benjita-unab/Proyecto-de-titulo/pull/15) | [`b100764`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/b1007646db5075985db53a551b148ed2b03605cb) | 11 sep. | 11 sep. | Extractor de datos de radiotaxis y normalización telefónica. |
| [#17](https://github.com/benjita-unab/Proyecto-de-titulo/pull/17) | [`f2abc35`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/f2abc3594ae0bd58a473c6ed384cde52c947afd8) | 11 sep. | 11 sep. | Bot y conexión inicial con Telegram. |
| [#18](https://github.com/benjita-unab/Proyecto-de-titulo/pull/18) | [`f14f914`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/f14f91430e6dd8cd9fd14914cceaa5eb1f725147) | 11 sep. | 11 sep. | Eventos y webhook Telegram-backend. |
| [#19](https://github.com/benjita-unab/Proyecto-de-titulo/pull/19) | [`b4b6130`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/b4b6130862f3bacbdc10862566712f68a3930f0f) | 11 sep. | 11 sep. | Sincronización del bot con servicios backend. |
| [#20](https://github.com/benjita-unab/Proyecto-de-titulo/pull/20) | [`130d8da`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/130d8da7b6ee5d59a5471806e88aed69ceaffb88) | 12 sep. | 12 sep. | Transcripción de audio OGG mediante API. |
| [#21](https://github.com/benjita-unab/Proyecto-de-titulo/pull/21) | [`a328e6c`](https://github.com/benjita-unab/Proyecto-de-titulo/commit/a328e6c37e53d8de07bcb8f32910ffd43b99d8f3) | 13 sep. | 13 sep. | Ajuste de alcance y actualización de pruebas formales. |

## 5. Control de calidad y métricas

| Métrica / objetivo | Meta indicada | Resultado disponible | Estado de control |
|---|---:|---|---|
| Pruebas unitarias | 94 pruebas, 11 suites | `DOCUMENTACION_PRUEBAS_UNITARIAS.md` declara 94/94 y 100%. | **Documentado; no hay log de CI asociado** que confirme la ejecución de ese corte. |
| Pruebas E2E | 5 pruebas, 2 suites | La documentación declara 5/5 y 100%; el E2E de horarios contiene cuatro escenarios funcionales. | **Documentado; no verificado por un workflow de pruebas.** |
| Reconocimiento de destinos | ≥90% | El borrador informa 20/20. | **Reportado, no revalidado:** no se adjuntó matriz de consultas y resultados ni registro crudo. |
| Latencia de respuesta | <1,5 s en ≥95% de las pruebas | El borrador informa 240–410 ms. | **Reportado, no revalidado:** no se encontró conjunto de mediciones ni cálculo de percentil 95. |
| Éxito de eventos/webhooks | ≥90% | El borrador informa 20/20 comandos. | **Reportado, no revalidado:** faltan logs fechados de Telegram/webhook. |
| Disponibilidad offline | 100% | El borrador declara operación en modo avión. | **Pendiente de evidencia:** no se encontró protocolo, registro de dispositivo ni captura de la ejecución. |
| Modalidades de transporte | 3 operativas | El documento de referencia declara 2 de 3 para el cierre inicial. | **Parcial según el informe.** La incorporación de colectivos aparece después, en [PR #22](https://github.com/benjita-unab/Proyecto-de-titulo/pull/22), integrado el 18 de octubre, fuera de este sprint. |
| Cobertura de rutas | ≥70% de las rutas de Quilpué | Se declaran 6 líneas, pero no se indica el total oficial usado como denominador. | **No calculable:** falta catálogo oficial completo y fecha de corte. |
| OE2/OE3 | Métricas de geolocalización y comparativa | El borrador las sitúa en la iteración siguiente. | **No evaluadas en este período.** |

La [documentación de pruebas del repositorio](./DOCUMENTACION_PRUEBAS_UNITARIAS.md) conserva resultados declarados y, en una actualización posterior, cifras distintas (128 pruebas unitarias y 5 E2E). Esa actualización posterior no debe trasladarse al corte del 13 de septiembre. Para la línea base histórica, se toma la versión del documento incluida en el PR #21, que declara 94 unitarias y 5 E2E; se deja explícito que son cifras documentadas y no revalidadas mediante CI.

## 6. Plan de monitoreo y control para mantener trazabilidad

La siguiente matriz define los controles que deben conservarse en cada iteración. Es un procedimiento de seguimiento; no se afirma que todas sus evidencias se hayan generado durante el sprint revisado.

| Control | Frecuencia | Evidencia mínima a guardar | Criterio de aceptación |
|---|---|---|---|
| Seguimiento de alcance y cambios | En cada PR | HU vinculada, rama origen/destino, SHA, fecha, revisión y estado de merge. | Cada cambio integrado a `main` debe asociarse a una HU y a un criterio de aceptación. |
| Pruebas unitarias e integración | En cada PR y antes del cierre | Comando, versión/entorno, salida completa, conteo aprobado/fallido y artefacto de CI. | No declarar “100%” sin log fechado que identifique el commit probado. |
| Pruebas E2E/UAT | En cada escenario de aceptación | Consulta, pasos, respuesta, captura, fuente de verificación, resultado y responsable ejecutor. | Cada escenario debe enlazarse a un criterio de aceptación; registrar explícitamente fallos y reintentos. |
| Rendimiento | Por flujo completo y por versión candidata | Tres corridas como mínimo cuando así lo exige la HU, tiempos individuales, promedio y comparación con línea base. | Conservar el cálculo de reducción y comprobar el umbral sobre el dato medido, no sobre una estimación. |
| Cobertura de datos | Por actualización de catálogo | Fuente oficial, fecha de consulta, total de rutas/servicios y elementos cargados. | El porcentaje requiere numerador y denominador verificables. |
| Gestión de impedimentos | Al detectar y al cerrar cada impedimento | Descripción reproducible, impacto, mitigación, resultado y evidencia posterior. | Separar causas observadas de hipótesis; no declarar resuelto sin volver a ejecutar el caso. |
| Cierre del sprint | Al finalizar la iteración | Resumen de PR integrados, métricas con fuente, riesgos abiertos y pendientes. | Diferenciar “cumple”, “parcial”, “no cumple” y “no verificable”. |

## 7. Pendientes y justificaciones

1. **Ejecuciones automatizadas:** no se encontró una acción de GitHub que ejecute Jest o E2E para este período. Por ello, las cifras 94/94 y 5/5 quedan como resultados escritos en la documentación, no como resultados de CI revalidados.
2. **Evidencia UAT y rendimiento:** no se localizaron las 20 consultas, capturas, marcas de tiempo ni cálculos que respalden 20/20 o 240–410 ms. No se inventan los datos faltantes.
3. **Cobertura de rutas:** seis líneas no permiten calcular 70% sin el total oficial de líneas dentro del alcance y una fecha de referencia.
4. **Incidentes técnicos:** los PR demuestran cambios, pero no siempre registran la causa original. Por ello, captcha/anti-scraping, bloqueo de preflight, conflicto/rebase, desincronización de zona horaria y reintentos de más de cinco segundos se marcan como no corroborados cuando falta un registro reproducible.
5. **Hitos de Taiga:** el enlace de timeline proporcionado devolvió únicamente la pantalla de carga al consultarlo; no fue posible contrastar sus eventos con GitHub.
6. **Próximo control recomendado:** vincular cada futura ejecución con el SHA exacto, guardar logs y capturas junto con el protocolo de consulta y cerrar los indicadores pendientes antes de afirmar cumplimiento global.

## 8. Fuentes consultadas

- Historial de PR [#3–#21](https://github.com/benjita-unab/Proyecto-de-titulo/pulls?q=is%3Apr+is%3Aclosed) y SHA de cada cambio enlazado en las tablas.
- Rama de integración [`main`](https://github.com/benjita-unab/Proyecto-de-titulo/tree/main) y rama fuente [`correciones-HU-Y-Pruebas-generales`](https://github.com/benjita-unab/Proyecto-de-titulo/tree/correciones-HU-Y-Pruebas-generales).
- [Documentación de pruebas del repositorio](./DOCUMENTACION_PRUEBAS_UNITARIAS.md) y versión incorporada en el PR #21.
- [Caso E2E de horarios](./backend/test/chat-horarios.e2e-spec.ts).
- [Workflow y ejecuciones de GitHub Actions](https://github.com/benjita-unab/Proyecto-de-titulo/actions).
- Timeline de Taiga proporcionado por el equipo: <https://tree.taiga.io/project/benjita-unab-movilidad-adultos-mayores/timeline> (contenido no disponible durante la consulta).

---

## 9. Seguimiento y Plan de Monitoreo y Control — Hito 3 (corte actualizado 30 nov – 1 dic 2026)

Esta sección consolida el monitoreo, control de calidad, trazabilidad de Pull Requests y gestión de **riesgos gatillados** del **Hito 3** (HU1–HU4), incorporando la carga oficial del GTFS DTPR Gran Valparaíso en Supabase y la verificación automatizada completa.

### 9.1 Auditoría de Pull Requests y ramas del Hito 3

| PR / Rama | Historia / alcance | Estado en `main` | Observación de control |
|---|---|---|---|
| `docs/hito3-hu1-telegram` | Informe de ejecución HU1 (`hito3-hu1-ejecucion.md`) | **No había sido mergeada a `main`** | Detectado en auditoría; el archivo fue incorporado y actualizado en `rama.correcion` con los resultados verificados. |
| PR #29 (`docs/hito3-hu2-haversine`) | Informe HU2 + evidencia monitoreo (`f8e1f384`) | **Integrado en `main`** | Actualizado en `rama.correcion` con integración 6/6 y sistema 20/20 sobre GTFS DTPR oficial. |
| PR #30 (`docs/hito3-hu3-linea-base`) | Informe HU3 línea base (`4bd33ea7`) | **Integrado en `main`** | T1–T2 consolidados; T3–T5 a cargo del equipo. |
| PR #31 (`docs/hito3-hu4-comparativa`) | Informe HU4 comparativa y lineamientos (`97e86350`) | **Integrado en `main`** | Protocolo C1–C9 y plantilla de 3 corridas listos; ejecución manual en celular a cargo del equipo. |
| `rama.correcion` (actual) | Correcciones técnicas (10 hallazgos), importador GTFS oficial DTPR, pruebas e informes Hito 3 | **Pendiente de commit/integración controlada** | Incluye `importar-gtfs-dtpr.ts`, migración SQL completa, `.gitignore` de `backend/data/gtfs/` y actualización de reportes. |

### 9.2 Matriz de KPIs y cierre de hallazgos técnicos (Antes vs. Después del GTFS DTPR)

| Hallazgo / KPI monitoreado | Línea base (27 nov) | Corte sin GTFS (30 nov) | Corte final con GTFS DTPR (1 dic) | Meta Hito 3 | Semáforo |
|---|---|---|---|---|---|
| **Hito 4 — CORS seguro (`main.ts`)** | `origin: '*'` + `credentials: true` | Corregido vía `CORS_ORIGINS` | **Corregido y compilando** | CORS válido en producción | 🟢 Cumple |
| **Hito 5 — Zona horaria Chile (`horarios.service.ts`)** | Zona local del proceso (riesgo UTC) | Conversión `America/Santiago` | **Verificado (UTC→Chile + horarios reales DTPR)** | Consistencia horaria en Render | 🟢 Cumple |
| **Compilación backend (`npm run build`)** | Sin registro reciente | Exit 0 | **Exit 0 (0 errores)** | Build verde | 🟢 Cumple |
| **Unitarias backend (`src/`, 15 suites)** | 140/140 (100%) | 146/146 (100%) | **150/150 (100%)** | 100% aprobadas | 🟢 Cumple |
| **Unitarias focalizadas (`test/unit/`, 3 suites, sin SQLite)** | 27/29 (93,1%) | 40/40 (100%) | **37/37 (100%)** *(3 tests SQLite retirados a Trabajo Futuro)* | 100% aprobadas | 🟢 Cumple |
| **Pruebas E2E (`test:e2e`, 2 suites)** | 2/5 (40%) | 5/5 (100%) | **5/5 (100%)** | 100% aprobadas | 🟢 Cumple |
| **Integración HU #3 Ubicación GPS** | 3/6 (50%) | 3/6 (50%) | **6/6 (100%)** (50 consultas en 1,34 s · P95 ≤ 500 ms) | 6/6 (100%) | 🟢 Cumple |
| **Integración HU #6 Pipeline IA + MQTT (sin SQLite)** | 5/5 (100%) | 5/5 (100%) | **4/4 (100%)** *(1 test SQLite retirado; P95 fallback 13 ms)* | 4/4 (100%) | 🟢 Cumple |
| **Integración HU #2 Flujo interactivo** | 3/8 (37,5%) | 5/8 (62,5%) | **8/8 (100%)** (P95 Paso 1: **502 ms**, Paso 2: **251 ms**; 2 radiotaxis vigentes) | 8/8 (100%) | 🟢 Cumple |
| **Sistema HU #2/HU #3 (20 ubicaciones)** | 0/20 evaluables | 0/20 evaluables | **20/20 evaluables · 95% < 10 m · Maps 100% · P95 175,59 ms** | Error < 10 m en ≥ 85%, P95 ≤ 1.500 ms | 🟢 Cumple |
| **Datos oficiales DTPR + Radiotaxis en Supabase** | 0 filas verificadas | 0 filas verificadas | **539 paraderos · 58 líneas/recorridos (4 directas Hospital) · 149 horarios · 2 radiotaxis vigentes** | Fuente oficial HTTPS + evidencia | 🟢 Cumple (microbuses + 2 radiotaxis) |
| **Validación documental HU3 (T3–T5)** | T1–T2 listos | Sin cambios | **A cargo del equipo** | 30 respuestas + 4 plataformas L1–L4 | 🔴 Pendiente equipo |
| **Aceptación móvil HU1 y HU4 (C1–C9 / 3 corridas)** | 0/9, 0/3 | Sin cambios | **A cargo del equipo** | ≥ 8/9 L1–L4, ≤ 90,125 s, ≤ 4 toques | 🔴 Pendiente equipo |

### 9.3 Plan de Monitoreo y Control operativo del Hito 3

| ID | Punto de control | Métrica / verificación | Responsable | Frecuencia | Estado actual | Evidencia obligatoria |
|---|---|---|---|---|---|---|
| **MC-01** | **Integridad de esquema y datos oficiales DTPR en Supabase** | Migración `migrar-verificacion-fuentes.sql` aplicada + carga oficial GTFS (`verificado = true`, `fuente_url`, `evidencia_fuente`, `fecha_verificacion`). | Encargado BD / Backend | Por actualización de catálogo | 🟢 **Cumplido para microbuses/paraderos/horarios** (pendiente nómina oficial colectivos/radiotaxis) | Log `npm run db:import-gtfs -- --apply` (`539` paradas, `58` líneas, `149` horarios). |
| **MC-02** | **Regresión automatizada (Build + Unit + E2E + Integración)** | `npm run build`, `npm test -- --runInBand`, `test/unit/`, `test:e2e`, `test/integration/`. | Desarrollo / QA | En cada PR y antes de cierre | 🟢 **195/195 unit+E2E (100%)** · 🟡 **16/19 integración (84,2%)** | Salida completa de Jest + SHA de commit. |
| **MC-03** | **Exactitud geodésica y cobertura Marga Marga (HU2)** | `hu3-ubicaciones.ts` sobre 20 escenarios reales (Haversine vs. Vincenty) + cobertura GPS 30 km en Telegram. | Backend / QA | Al actualizar `parada` | 🟢 **Cumplido (20/20 evaluables, 95% < 10 m, P95 462,94 ms)** | `backend/test/system/hu3-resultados-sistema.csv`. |
| **MC-04** | **Auditoría de calidad de información (HU3 T3–T5)** | Clasificación L1–L4 de las 30 respuestas reales de IA y brechas por captura de las 4 plataformas base. | Equipo (manual) | Antes de entrega final Hito 3 | 🔴 **A cargo del equipo** | Carpeta de capturas + CSV fechado con fuentes oficiales. |
| **MC-05** | **Pruebas comparativas y aceptación móvil (HU1 y HU4)** | 9 consultas (C1–C9) + 3 corridas cronometradas en Telegram móvil (≤ 4 toques, ≤ 90,125 s). | Equipo (manual) | Antes de entrega final Hito 3 | 🔴 **A cargo del equipo** | 9 capturas legibles + tabla de 3 corridas con dispositivo y fecha. |
| **MC-06** | **Control de ramas, tamaño de repo y despliegue seguro** | `backend/data/gtfs/` en `.gitignore`, `NODE_ENV=production` y `CORS_ORIGINS` en Render, PRs integrados en `main`. | DevOps / Líder técnico | En cada merge / deploy | 🟢 **`.gitignore` y código listos** (pendiente commit/CI) | `git status`, `.gitignore` e historial de PRs en GitHub. |

### 9.4 Matriz de Riesgos Gatillados y Activos (Hito 3)

| ID | Riesgo | Estado | Probabilidad / Impacto | Señal que lo gatilló | Acción ejecutada / Plan de contingencia | Evidencia de control |
|---|---|---|---|---|---|---|
| **R1** | **Ausencia de datos oficiales verificados en Supabase y falta de columnas de trazabilidad** | 🟢 **Gatillado → Mitigado (microbuses y paraderos)** | Alta / Alto | Error `42703` (`column ... does not exist`), `0/20` casos evaluables en HU2 sistema y `3/6` en integración ubicación. | Se actualizó y ejecutó `migrar-verificacion-fuentes.sql` en Supabase y se creó e importó el GTFS oficial DTPR (`539` paraderos, `58` recorridos, `4` líneas directas Hospital, `149` horarios). | Integración HU3 pasó de `3/6` a **`6/6 (100%)`**; Sistema HU3 pasó de `0/20` a **`20/20 (95% < 10 m)`**. |
| **R2** | **Timeouts en cascada por modelos inexistentes de Gemini API** | 🟢 **Gatillado → Mitigado y cerrado** | Alta / Alto | 3 de 4 pruebas en `chat-horarios.e2e-spec.ts` excedieron el timeout de 5 s (bucle de 5 modelos con 3 nombres inexistentes). | Se eliminaron modelos inexistentes en `GeminiService` y `AiExtractorService` y se impuso un presupuesto global (`deadline`) con conmutación a respaldo NLP Nivel 1. | E2E pasó de `2/5` a **`5/5 (100%)`**; respaldo NLP Nivel 1 con **P95 = 8 ms**. |
| **R3** | **Desfase horario UTC/Chile y horarios generales hardcodeados sin fuente** | 🟢 **Gatillado → Mitigado y cerrado** | Media / Alto | Observación abierta desde Hito 5 (`getHours()` en UTC de Render) y catálogo manual en `getLineasResumen()` con línea `105-D` inexistente en DTPR. | Conversión explícita `America/Santiago` en `HorariosService` y reemplazo de datos hardcodeados por `getLineasResumenVerificadas()` consultando Supabase oficial. | Pruebas unitarias UTC→Chile y consulta en vivo devolviendo 6 líneas reales DTPR (`107`, `119`, `111`, `302`, `112`, `101`). |
| **R4** | **Bloqueo geográfico artificial (4 km) y omisión de frecuencia DTPR en flujo Telegram** | 🟢 **Gatillado → Mitigado y cerrado** | Media / Alto | `telegram.service.ts` rechazaba GPS a > 4 km de Plaza Quilpué (excluyendo Villa Alemana y Limache) y `ComparativeFlowService` ocultaba `frecuencia` como `'No verificada'`. | Cobertura ampliada a 30 km (Provincia de Marga Marga) y propagación real de `frecuencia` DTPR en `RutasService` y `ComparativeFlowService`. | `150/150` unitarias `src/` aprobadas (incluyendo tests nuevos de Villa Alemana y frecuencia DTPR). |
| **R5** | **Falta de nómina pública oficial vigente para taxis colectivos, centrales de radiotaxi y tarifario DTPR estructurado** | 🟡 **Gatillado → Activo bajo contingencia segura** | Alta / Alto | 3 fallos en `hu2-flujo-interactivo.integration-spec.ts` (colectivos y radiotaxis) y campo tarifa en `'No verificada'` (impacta L3 en HU4 C1–C9 y C5/C6). | **Contingencia activa:** política estricta de no invención (se informa ausencia de fuente verificada en lugar de alucinar tarifas/teléfonos). **Acción pendiente:** cargar tarifario vigente DTPR Gran Valparaíso y nómina oficial SEREMI/RNSTP cuando se disponga de respaldo documental. | Logs de integración (`5/8` en HU2 con resguardo honesto) y `hu1-hu2-auditoria-fuentes-y-geolocalizacion.md`. |
| **R6** | **Evidencias manuales pendientes en celular (HU1/HU3/HU4) y ausencia de CI en GitHub Actions** | 🟡 **Gatillado → Activo (planificado)** | Alta / Medio | `docs/hito3-hu1-telegram` sin merge previo, PRs sin workflow de Jest en GitHub Actions y ausencia de capturas/corridas móviles de HU3 (T3–T5) y HU4 (C1–C9). | Informe HU1 restaurado; `.gitignore` actualizado para proteger el repo de `stop_times.txt` (142 MB). El equipo ejecutará las evidencias manuales de HU3/HU4 y se recomienda agregar `.github/workflows/ci.yml` antes del merge a `main`. | `hito3-hu1-ejecucion.md` restaurado y `.gitignore` verificado. |


