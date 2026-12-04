# A2 · Requerimientos, Alcance del MVP y Escenarios de Calidad

> **Artefacto:** A2 (Criterios 2 y 4 de la rúbrica — Hito 3, INSW422)  
> **Proyecto:** MoviTech · **Fecha de corte:** 4 de diciembre de 2026

---

## 1. Requerimientos Funcionales (RF-01 a RF-18)

| ID | Tipo | Hito / HU | Descripción | Prioridad | Objetivo | Criterio verificable |
|---|---|---|---|---|---|---|
| **RF-01** | Funcional | H1 · HU #1 | Interpretar consultas en lenguaje natural sobre destinos locales y entregar al menos 2 alternativas en lenguaje claro. | Must | OE2 | ≥ 90 % de acierto en 20 consultas |
| **RF-02** | Funcional | H1 · HU #1 | Entregar guía de ayuda amigable cuando el destino no se reconoce, sin exponer errores técnicos. | Must | OE2 | 100 % respuestas cordiales sin trazas |
| **RF-03** | Funcional | H1 · HU #54 | Recibir eventos de Telegram vía webhook protegido por token secreto y responder con formato HTML accesible. | Must | OE2 | ≥ 85 % éxito en 20 comandos; token validado |
| **RF-04** | Funcional | H1 · HU #54 | Procesar notas de voz `.ogg` enviadas a Telegram (descarga, transcripción y consulta de rutas). | Should | OE2 | Limpieza de archivo temporal y respuesta válida |
| **RF-05** | Funcional | H1 · HU #22 | Consultar horarios oficiales de operación y alertar automáticamente `EN_SERVICIO` o `FUERA_DE_HORARIO` en hora local `America/Santiago`. | Must | OE3 | 100 % detección diurna y nocturna (E2E) |
| **RF-06** | Funcional | H1 · HU #53 | Mostrar directorio verificado de centrales de Radio Taxi con enlaces directos `tel:` para llamada móvil inmediata. | Must | OE3 | Solo centrales con `verificado = true` |
| **RF-07** | Funcional | H2 · HU #3 | Calcular el paradero más cercano mediante fórmula geodésica Haversine con enlace caminable a Google Maps. | Must | OE2 | Error < 10 m en ≥ 85 %; Maps ≥ 90 % |
| **RF-08** | Funcional | H2 · HU #5 | Incorporar taxis colectivos de Quilpué como tercera modalidad verificada (sin extrapolar rebaja legal de buses regulados). | Must | OE3 | Solo tarifa general y datos verificables |
| **RF-09** | Funcional | H2 · HU #5 | Informar honestamente cuando una línea de colectivos carece de tarifa o trazado confirmado al destino. | Must | OE3 | 0 tarifas o recorridos inventados |
| **RF-10** | Funcional | H2 · HU #2 | Presentar resumen comparativo de las 3 modalidades (microbús, colectivo, radiotaxi) con selección en dos pasos y recomendación económica/física. | Must | OE2, OE3 | 3 modalidades + opción económica/física |
| **RF-11** | Funcional | H2 · HU #6 | Extraer y estructurar datos externos con IA (Gemini) con conmutación automática a respaldo local ante fallas `503`/timeout. | Must | OE3 | Conmutación < 1 s en 100 % fallas simuladas |
| **RF-12** | Funcional | H2 · HU #6 | Desacoplar eventos de entrada y salida mediante broker MQTT. | Should | OE3 | Publicación MQTT ≤ 1.000 ms |
| **RF-13** | Funcional | H3 · HU #7 | Iniciar y completar el flujo en Telegram mediante botones fijos de ubicación/destino y modalidad, sin escribir ni enviar voz, desactivando vistas previas ruidosas de enlaces. | Must | OE2 | ≤ 4 toques (2–3 con hitos); ≤ 1,5 s; `link_preview_options` desactivado |
| **RF-14** | Funcional | H3 · HU #7 | Entregar información general con botón de reintento cuando el usuario no comparte su ubicación GPS. | Must | OE2 | 100 % de casos sin GPS resueltos |
| **RF-15** | Funcional | H3 · HU #8 | Filtrar exclusivamente líneas oficiales directas al Hospital CAE (`107`, `111`, `119`) en sentido correcto, mostrando paradero de subida (sin duplicar), tarifa adulto mayor, paradero de bajada (`PR-Q-070`/`PR-Q-054`) y enlace a Google Maps. | Must | OE2 | Solo `107/111/119`; excluidas `302` y `107D/111D`; error < 10 m |
| **RF-16** | Funcional | H3 · HU #8 | Ordenar hasta 3 opciones por distancia, mostrar primero «la más conveniente» dejando las demás tras el botón `🚌 Ver otras líneas` / `📖 Ver más detalles` y ampliar el radio progresivamente si no hay parada a ≤ 500 m. | Must | OE2 | Opción #1 visible + botón ver otras líneas + radio progresivo 100 % |
| **RF-17** | Funcional | H3 · HU #9 | Documentar línea base de plataformas actuales (tiempos, pasos, faltantes y 30 consultas de IA) y 4 lineamientos oficiales **L1–L4**. | Must | OE1 | Línea base + 4 lineamientos + evidencias L1–L4 |
| **RF-18** | Funcional | H3 · HU #10 | Validar MoviTech mediante 9 consultas comparativas (`C1–C9`) y 3 corridas cronometradas frente a L1–L4 y la línea base. | Must | OE3, OE4 | ≥ 8/9 cumplen L1–L4; −50 % tiempo; −25 % pasos |

---

## 2. Requerimientos No Funcionales — Escenarios de Calidad Medibles (ISO/IEC 25010)

| ID | Atributo (ISO/IEC 25010) | Prioridad | Objetivo | Descripción medible |
|---|---|---|---|---|
| **RNF-01** | Eficiencia de desempeño | Must | OE2, OE3 | El 95 % de las consultas de ubicación y flujo comparativo responde en **P95 ≤ 500 ms** en integración y **≤ 1,5 s** extremo a extremo en pruebas de sistema. |
| **RNF-02** | Seguridad | Must | Transversal | Validación obligatoria de `X-Telegram-Bot-Api-Secret-Token` en webhook, CORS explícito por entorno, rechazo `HTTP 400` en el 100 % de coordenadas inválidas o fuera de Chile, 0 secretos en Git y gestión documentada de vulnerabilidades `npm audit`. |
| **RNF-03** | Fiabilidad (tolerancia a fallos) | Must | OE2, OE3 | Ante caída `503`/timeout de Gemini o indisponibilidad de Supabase, el sistema conmuta automáticamente al respaldo local (`NlpService` / `hitos-precalculados-quilpue.ts`) en **< 1 s** sin exponer trazas técnicas al usuario. |
| **RNF-04** | Usabilidad (accesibilidad senior) | Must | OE2 | Flujo completo en **≤ 4 toques** sin escribir, mensajes cortos mostrando primero la opción más conveniente (económico vs. físico) con expansión bajo demanda (`Ver otras líneas` / `Ver más detalles`) y sin vistas previas en inglés de Google Maps. |
| **RNF-05** | Mantenibilidad y trazabilidad de datos | Should | OE1 | Todos los registros productivos de paraderos y recorridos incorporan `verificado`, `fuente_url` y `fecha_verificacion`, con pruebas unitarias automatizadas de regresión (≥ 70 % cobertura en lógica central). |

### Escenarios de Calidad Detallados

| Elemento del escenario | RNF-01 Eficiencia | RNF-02 Seguridad | RNF-03 Fiabilidad | RNF-04 Usabilidad |
|---|---|---|---|---|
| **Fuente** | Adulto mayor desde Telegram / API | Actor externo con payload malformado o token inválido | API externa Gemini (`503`/timeout) o fallo de red Supabase | Adulto mayor con baja autonomía digital (SENAMA 2025) |
| **Estímulo** | Envía coordenadas GPS o toca botón de modalidad/ubicación | Envía coordenadas fuera de rango (`lat=999`, Nueva York) o webhook con token incorrecto | Gemini responde `503` o Supabase no retorna resultados | Consulta cómo llegar al Hospital CAE desde un sector de Quilpué |
| **Entorno** | Backend NestJS conectado a Supabase (539 paraderos DTPR) | Producción en Railway/Render con CORS y secret token | Operación normal en Telegram | Smartphone Android/iOS en Telegram |
| **Respuesta** | Calcula Haversine / consulta catálogo y retorna tarjeta estructurada | Rechaza con `HTTP 400` (coordenadas) o deniega webhook (`validateSecretToken = false`); no expone secretos | Conmuta a Respaldo Nivel 1 (`NlpService`) o `hitos-precalculados-quilpue.ts` | Entrega opción más conveniente (económico vs. físico), 1 paradero sin repetir y botón «Ver otras líneas» |
| **Medida de respuesta** | **P95 ≤ 500 ms** integración y **≤ 1,5 s** sistema (medido: `175,59 ms` sistema; `312–432 ms` integración; `13 ms` fallback) | **100 %** entradas inválidas rechazadas (`HTTP 400`), **0** secretos en repo y vulnerabilidades auditadas con plan en `docs/calidad/` | **100 %** fallas simuladas conmutadas en **< 1 s** (medido: `197 ms`), **0 %** trazas técnicas visibles | **≤ 4 toques** (diseño 2–3 toques), `link_preview_options.is_disabled = true`; pendiente validación cronometrada en celular |

---

## 3. Alcance del MVP (Incluido vs. Excluido para Versiones Futuras)

| Elemento | Decisión | Justificación |
|---|---|---|
| Bot en Telegram con teclado inferior fijo, hitos de Quilpué y GPS (`RF-13`, `RF-14`) | **Incluido** | Permite medir OE2 sin costo de API comercial y sin requerir escritura. |
| Paraderos oficiales DTPR (`539`), 39 sentido único Hospital CAE, líneas `107`, `111`, `119` y bajada con Maps (`RF-15`, `RF-16`) | **Incluido** | Responde directamente al destino prioritario del Sprint 3 (Hospital CAE de Quilpué, San Martín 1270) y garantiza L1 y L2. |
| Comparativo 3 modalidades (microbús, 3 colectivos documentados, 2 radiotaxis vigentes) y recomendación económico/físico (`RF-06`, `RF-08`, `RF-10`) | **Incluido** | Soporta OE3 con política estricta anti-alucinación. |
| Respaldo local ante fallas (`NlpService` + `hitos-precalculados-quilpue.ts` + snapshot JSON) (`RF-11`, `RNF-03`) | **Incluido** | Garantiza continuidad de servicio ante cuotas de IA o caídas temporales. |
| Canal WhatsApp Business API | **Excluido, versión futura** | Requiere aprobación comercial y costos por conversación; Telegram cubre el 100 % de los objetivos del MVP. |
| Seguimiento GPS en tiempo real de buses | **Excluido, versión futura** | La DTPR no dispone de feed GTFS-RT abierto estable para las líneas locales de Quilpué. |
| Expansión a otras comunas y Hospital Biprovincial Quillota–Petorca | **Excluido, versión futura** | El Sprint 3 acota el alcance verificable a los traslados hacia el Hospital CAE de Quilpué. |
| Motor SQLite relacional completo y Cron automatizado de validación de fuentes en Railway | **Excluido, versión futura** | Registrado como deuda técnica (`DT-07`) y trabajo futuro; el respaldo determinista actual cubre la contingencia del MVP. |
