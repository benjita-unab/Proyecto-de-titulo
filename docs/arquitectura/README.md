Camino de modelamiento elegido: **Camino A — UML** (Casos de uso, Clases, Secuencia de dos escenarios relevantes, Actividades, Componentes y Despliegue, coherentes con el código desplegado).

# A7 · Modelamiento y Decisiones Arquitectónicas

> **Artefacto:** A7 (Criterio 5 de la rúbrica — Hito 3, INSW422)  
> **Proyecto:** MoviTech · **Fecha de corte:** 4 de diciembre de 2026

---

## 1. Índice de Registros de Decisión Arquitectónica (ADRs)

Cada decisión clave documenta contexto, alternativas evaluadas, decisión tomada, consecuencias y una **matriz de decisión ponderada (escala 1 a 5)** cuyos criterios derivan directamente de los requerimientos de [`docs/requerimientos.md`](../requerimientos.md):

| ADR | Decisión clave | Alternativas evaluadas | Elegida | Puntaje ponderado | Enlace |
|---|---|---|---|---|---|
| **ADR-01** | Rol de la IA en el flujo conversacional | Solo extracción / soporte con respaldo local vs. IA interpretando cada consulta | **Extracción + respaldo determinista local (`NlpService` + Supabase)** | **4,60** vs. 2,50 | [`ADR-01-rol-ia-gemini.md`](adr/ADR-01-rol-ia-gemini.md) |
| **ADR-02** | Algoritmo de paradero más cercano | Haversine propio sobre catálogo DTPR en Supabase vs. API Google Maps Distance Matrix | **Haversine propio (`HaversineService`) + enlace profundo a Maps** | **4,70** vs. 3,10 | [`ADR-02-geolocalizacion-haversine.md`](adr/ADR-02-geolocalizacion-haversine.md) |
| **ADR-03** | Respaldo local ante caídas de red | Snapshot JSON + hitos precalculados vs. motor SQLite relacional completo en Sprint 3 | **Respaldo determinista (`hitos-precalculados-quilpue.ts` + JSON); SQLite a futuro** | **4,30** vs. 3,40 | [`ADR-03-respaldo-local-json.md`](adr/ADR-03-respaldo-local-json.md) |
| **ADR-04** | Canal principal de mensajería | Telegram Bot API vs. WhatsApp Business API | **Telegram Bot API (botones fijos, GPS nativo, sin costo por sesión)** | **4,65** vs. 2,85 | [`ADR-04-canal-telegram.md`](adr/ADR-04-canal-telegram.md) |

---

## 2. Justificación del Stack Tecnológico (Derivada de los ADRs)

| Capa | Tecnología elegida | Justificación trazada a requerimientos y ADRs |
|---|---|---|
| **Canal de usuario** | **Telegram Bot API** | Botones de teclado fijo (`ReplyKeyboardMarkup`), captura GPS nativa (`request_location`), bloques expandibles (`<blockquote expandable>`) y control de `link_preview_options` sin costos de API comercial (**ADR-04**, `RF-13`, `RNF-04`). |
| **Backend / Lenguaje** | **NestJS 11 + TypeScript (Node.js)** | Arquitectura modular por dominio (`telegram`, `chat`, `transport/geo`, `rutas`, `horarios`, `taxis`, `colectivos`, `nlp`, `formatter`), inyección de dependencias que facilita pruebas aisladas con Jest (`205` unitarias) y validación tipada (`RNF-02`, `RNF-05`). |
| **Base de datos primaria** | **Supabase (PostgreSQL gestionado)** | Almacena con integridad relacional los **539 paraderos oficiales DTPR** (39 sentido único Hospital CAE), 58 recorridos, 149 horarios y 2 centrales de radiotaxi con trazabilidad (`verificado`, `fuente_url`, `fecha_verificacion`), logrando `P95 ≤ 432 ms` en integración (**ADR-02**, `RNF-01`, `RNF-05`). |
| **Mensajería asíncrona** | **MQTT (`MqttService`)** | Desacopla telemetría de mensajes entrantes y salientes con latencia `4–6 ms` (`RF-12`, `RNF-01`). |
| **IA de apoyo / extracción** | **Gemini HTTPS + `NlpService` local** | Gemini apoya modelado/extracción con presupuesto estricto de tiempo y conmutación automática en `197 ms` al motor determinista local ante `503`/timeout (**ADR-01**, `RF-11`, `RNF-03`). |
| **Despliegue cloud** | **Railway (`backend/railway.json`) / Render** | Dominio HTTPS estable sobre `0.0.0.0:$PORT` para webhooks de Telegram sin depender de túneles temporales (`trycloudflare.com` HTTP `429`, `R-02`). |

---

## 3. Modelos UML (Camino A)

Ver todos los diagramas UML coherentes con el código desplegado en [`modelos/modelos-uml.md`](modelos/modelos-uml.md):
- Diagrama de Casos de Uso
- Diagrama de Clases de Dominio y Servicios
- Diagramas de Secuencia (Escenario 1 feliz y Escenario 2 negativo/contingencia)
- Diagrama de Actividades del flujo guiado del adulto mayor
- Diagramas de Componentes y Despliegue (alineados con los 3 diagramas UML del informe)
