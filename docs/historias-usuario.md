# A3 · Historias de Usuario con Criterios de Aceptación (Dado / Cuando / Entonces)

> **Artefacto:** A3 (Criterio 2 de la rúbrica — Hito 3, INSW422)  
> **Tablero Taiga:** `https://tree.taiga.io/project/benjita-unab-movilidad-adultos-mayores/timeline`  
> **Fecha de corte:** 4 de diciembre de 2026  
> **Nota de transparencia (DT-03):** En el tablero Taiga todas las tareas del Sprint 3 aparecen cerradas por el autor; sin embargo, la **aprobación formal de un stakeholder distinto del estudiante** permanece pendiente de registro (ver `docs/riesgos.md`, deuda `DT-03`).

---

## Sprint 3 (Iteración 3 — 50 SP · 4 Historias Must)

### HU #7 (*HU1*) · Selección de ubicación y medio de transporte mediante botones sin escribir
- **Historia:** Como adulto mayor quiero elegir mi ubicación o destino y el medio de transporte tocando botones claros en Telegram, para obtener mi recorrido sin escribir ni enviar notas de voz.
- **Requerimientos:** `RF-13`, `RF-14`, `RNF-04` · **Objetivo:** `OE2` · **Prioridad:** `Must` · **Estimación:** `13 SP`
- **Aprobación del stakeholder:** *Pendiente registro formal por stakeholder distinto del autor (DT-03).*

```gherkin
Escenario feliz (CP-07-01): Recorrido completo con botón de ubicación predefinida
  Dado que el usuario inicia MoviTech en Telegram y visualiza los botones de ubicaciones de Quilpué
  Cuando toca "Mall Plaza del Sol" y luego selecciona "Microbús"
  Entonces el sistema guarda las coordenadas verificadas sin volver a pedir GPS
  Y entrega la línea más conveniente con tarifa adulto mayor, paradero único de subida, bajada en Hospital CAE y enlace a Google Maps en ≤ 4 toques y ≤ 1,5 s (sin vista previa en inglés)

Escenario negativo / borde (CP-07-02): Usuario no comparte ubicación GPS
  Dado que el usuario elige un destino y presiona "Microbús" sin compartir su ubicación
  Cuando toca "Ver sin ubicación"
  Entonces el sistema entrega información general verificada de las líneas al destino
  Y ofrece el botón "Compartir mi ubicación" para reintentar posteriormente sin producir errores
```

---

### HU #8 (*HU2*) · Cálculo del paradero más cercano de las líneas directas al Hospital CAE (Haversine)
- **Historia:** Como adulto mayor quiero conocer el paradero más cercano en el sentido correcto de las microbuses que llegan directo al Hospital CAE de Quilpué, para caminar la menor distancia posible sin equivocarme de vereda ni de línea.
- **Requerimientos:** `RF-15`, `RF-16`, `RNF-01`, `RNF-02` · **Objetivo:** `OE2` · **Prioridad:** `Must` · **Estimación:** `21 SP`
- **Aprobación del stakeholder:** *Pendiente registro formal por stakeholder distinto del autor (DT-03).*

```gherkin
Escenario feliz (CP-08-01): Cálculo de paradero más cercano en sentido único hacia Hospital CAE
  Dado que el catálogo oficial DTPR (539 paraderos; 39 sentido único Hospital CAE) está cargado en Supabase
  Cuando el usuario comparte coordenadas válidas en Quilpué (ej. Plaza Arturo Prat o Belloto Sur)
  Entonces el sistema filtra solo las líneas directas 107, 111 y 119 (excluyendo 302 y 107D/111D)
  Y muestra primero la línea más conveniente (error < 10 m) con paradero de bajada (PR-Q-070 o PR-Q-054), tarifa adulto mayor, enlace a Google Maps y botón "Ver otras líneas"

Escenario negativo / borde (CP-08-02): Coordenadas inválidas o zona sin paraderos a ≤ 500 m
  Dado que se reciben coordenadas fuera de rango (lat=999 o fuera de Chile)
  Cuando se invoca POST /api/chat/location
  Entonces el sistema rechaza la solicitud con HTTP 400 y mensaje claro sin caer
  Y si las coordenadas válidas están en zona periférica (> 500 m), amplía progresivamente el radio e informa la distancia real y la alternativa de Radio Taxi
```

---

### HU #9 (*HU3*) · Evaluación de plataformas actuales (línea base) y lineamientos L1–L4
- **Historia:** Como investigador/equipo del proyecto quiero documentar la línea base de tiempos, pasos y exactitud de las plataformas actuales y definir cuatro lineamientos oficiales de información correcta, para medir con rigor la mejora de MoviTech.
- **Requerimientos:** `RF-17`, `RNF-05` · **Objetivo:** `OE1` · **Prioridad:** `Must` · **Estimación:** `8 SP`
- **Aprobación del stakeholder:** *Pendiente registro formal por stakeholder distinto del autor (DT-03).*

```gherkin
Escenario feliz (CP-09-01): Consolidación de línea base y lineamientos L1–L4
  Dado que se midieron las plataformas actuales (Moovit, Red Regional, Google Maps y Google) y 30 consultas en IA
  Cuando se consolida el informe de línea base en el repositorio
  Entonces quedan registrados el promedio de tiempo (180,25 s), pasos (4 a 6) y los 4 lineamientos L1–L4 con sus fuentes oficiales (DTPR, SEREMI, EFE, Google Maps)

Escenario negativo / borde (CP-09-02): Ausencia de evidencia o fuente fechada en respuestas
  Dado que un conjunto de respuestas de IA no conserva su texto íntegro con fuente oficial fechada
  Cuando se ejecuta la clasificación L1–L4
  Entonces esos casos se registran explícitamente como "Pendientes de evidencia" (DT-01) y no se computan artificialmente como cumplidos
```

---

### HU #10 (*HU4*) · Validación comparativa de MoviTech frente a lineamientos y línea base
- **Historia:** Como investigador/stakeholder quiero ejecutar 9 consultas comparativas (`C1–C9`) y 3 corridas cronometradas sobre MoviTech en Telegram móvil, para verificar empíricamente si cumple ≥ 8/9 en L1–L4, reduce el tiempo ≥ 50 % y reduce los pasos ≥ 25 %.
- **Requerimientos:** `RF-18`, `RNF-04` · **Objetivo:** `OE3`, `OE4` · **Prioridad:** `Must` · **Estimación:** `8 SP`
- **Aprobación del stakeholder:** *Pendiente ejecución móvil y validación por stakeholder (DT-01, DT-03).*

```gherkin
Escenario feliz (CP-10-01): Ejecución completa de C1–C9 y 3 corridas cronometradas
  Dado que MoviTech está desplegado y conectado al catálogo oficial DTPR en Supabase
  Cuando un evaluador ejecuta las 9 consultas C1–C9 y cronometra 3 corridas completas en celular
  Entonces registra capturas, fuentes fechadas, tiempo medio (meta ≤ 90,125 s) y toques (meta ≤ 4 y −25 %) en hito3-hu4-ejecucion.md

Escenario negativo / borde (CP-10-02): Consulta con dato sin fuente oficial cargada (ej. tarifa colectivo C5)
  Dado que el usuario consulta tarifa o trazado de colectivos sin confirmación en terreno
  Cuando MoviTech responde la consulta
  Entonces entrega base y teléfono verificados e informa explícitamente "por confirmar al llamar", evitando alucinaciones (cumpliendo regla L3)
```

---

## Historias Heredadas del MVP (Sprints 1 y 2 — Resumen de Criterios)

| HU | Sprint | Requerimientos | Escenario feliz resumido | Escenario negativo / borde resumido | Estado técnico |
|---|---|---|---|---|---|
| **HU #1** | Sprint 1 | `RF-01`, `RF-02` | Consulta de destino en lenguaje natural devuelve ≥ 2 opciones claras | Destino incomprensible responde guía amigable sin errores | Cerrada (Sprint 1) |
| **HU #54** | Sprint 1 | `RF-03`, `RF-04` | Webhook Telegram autenticado responde texto/voz con HTML accesible | Token inválido rechazado; nota de voz sin audio da mensaje guía | Cerrada (Sprint 1) |
| **HU #22** | Sprint 1 | `RF-05` | Consulta diurna muestra `EN_SERVICIO` con itinerario oficial DTPR | Consulta nocturna (03:30) activa alerta `FUERA_DE_HORARIO` | Cerrada (Sprint 1) |
| **HU #53** | Sprint 1 | `RF-06` | Muestra centrales verificadas con enlace `tel:` para llamada directa | Sin centrales verificadas omite números y avisa por seguridad | Cerrada (Sprint 1) |
| **HU #3** | Sprint 2 | `RF-07` | Coordenadas válidas entregan paradero más cercano y enlace Google Maps | Coordenadas fuera de rango retornan `HTTP 400` | Cerrada técnicamente |
| **HU #5** | Sprint 2 | `RF-08`, `RF-09` | Colectivos aparecen como tercera alternativa con tarifa general | Destino sin colectivos verificados responde resguardo sin inventar | Parcial (tarifa/trazado terreno DT-06) |
| **HU #2** | Sprint 2 | `RF-10` | Paso 1 muestra comparativo (económico vs. físico) y Paso 2 el detalle | Selección inválida o sesión expirada responde sin `HTTP 500` | Cerrada técnicamente |
| **HU #6** | Sprint 2 | `RF-11`, `RF-12` | Pipeline extrae datos y publica eventos en MQTT | Gemini `503`/timeout conmuta a Respaldo Nivel 1 en < 1 s (`197 ms`) | Mitigado (cuota externa DT-04) |
