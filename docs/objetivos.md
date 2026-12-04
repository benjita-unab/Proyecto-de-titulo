# A1 · Problema, Hipótesis y Objetivos Medibles

> **Artefacto:** A1 (Criterio 1 de la rúbrica — Hito 3, INSW422)  
> **Proyecto:** MoviTech — Asistente informativo de transporte público para adultos mayores  
> **Fecha de corte:** 4 de diciembre de 2026 · **Rama:** `main`

---

## 1. Definición del Problema, Hipótesis y Objetivo General

| Parte | Definición verificada |
|---|---|
| **Problema** | Los adultos mayores de la provincia de Marga Marga (Limache y Quilpué) que deben trasladarse hacia el **Hospital CAE de Quilpué** (San Martín 1270) enfrentan información de transporte público dispersa entre múltiples sitios y aplicaciones (Moovit, Red Regional, Google Maps, Google y asistentes de IA), con interfaces que exigen altas habilidades digitales (**79 %** presenta autonomía digital baja o muy baja, SENAMA 2025). En las plataformas actuales una búsqueda demora en promedio **180,25 segundos** y **4 a 6 pasos** sin entregar toda la información necesaria; en asistentes de IA generalistas, solo **1 de 10** consultas en Gemini y **0 de 10** en ChatGPT y Claude entregan información completa. Esto afecta a los adultos mayores y a quienes los asisten, generando dependencia de terceros y pérdida de tiempo para llegar a sus atenciones de salud. |
| **Hipótesis** | Si el adulto mayor selecciona su ubicación o destino mediante botones guiados en Telegram (sin escribir) y recibe en una respuesta estructurada la opción más conveniente según criterio económico o físico, el paradero oficial más cercano de las líneas directas (`107`, `111`, `119`) y el enlace a Google Maps, entonces el tiempo de búsqueda se reduce al menos en un **50 %** (**≤ 90,125 s** respecto a la línea base de `180,25 s`), la cantidad de pasos baja en al menos un **25 %** (**≤ 4 toques**, logrando 2–3 toques con ubicaciones predefinidas) y al menos **8 de 9** consultas cumplen los lineamientos de información correcta **L1–L4**. |
| **Objetivo general** | Facilitar el acceso autónomo, rápido y confiable a información verificada de transporte público (microbuses, colectivos y radiotaxis) para adultos mayores que se trasladan hacia el Hospital CAE de Quilpué mediante un asistente conversacional guiado en Telegram. |

---

## 2. Objetivos Específicos Medibles

| Objetivo específico | Métrica | Línea base (origen) | Meta | Método de medición | Resultado medido al cierre (04-12-2026) | Validación stakeholder |
|---|---|---|---|---|---|---|
| **OE1 · Evaluar plataformas actuales y definir lineamientos de información correcta** | Análisis de plataformas actuales en 4 lineamientos (L1–L4) + clasificación de 30 respuestas de IA | Medición propia consolidada en [`hito3-hu3-ejecucion.md`](../backend/docs/acceptance/hito3-hu3-ejecucion.md): promedio **180,25 s** (Moovit 212 s, Red Regional 269 s, Google Maps 90 s, Google 150 s; 4 a 6 pasos; ninguna completa) y tabla de 30 consultas IA en *Fundamentación* (Gemini 1/10, ChatGPT 0/10, Claude 0/10) | Línea base documentada con evidencia, 4 lineamientos oficiales **L1–L4** y 30/30 respuestas clasificadas | Consolidación cronometrada de plataformas, definición de fuentes oficiales DTPR/SEREMI/EFE y clasificación L1–L4 por consulta | **Parcial alto:** Línea base (`180,25 s`) y L1–L4 documentados; catálogo oficial DTPR cargado en Supabase (`539` paraderos, `39` sentido único Hospital CAE, líneas directas `107/111/119`, `149` franjas horarias). **Brecha declarada (DT-01):** faltan 4 capturas de plataformas con desglose por campo y las 30 respuestas íntegras con fuentes fechadas. | Pendiente validación por stakeholder distinto del autor (DT-03) |
| **OE2 · Implementar flujo guiado en ≤ 4 pasos y cálculo de paradero más cercano** | Cantidad de toques por consulta; error geodésico Haversine vs. Vincenty; latencia P95 | **4 a 6 pasos** en plataformas actuales (Moovit/Red Regional: 5 pasos; Google: 5+ pasos) | **≤ 4 pasos** (reducción **≥ 25 %**); error **< 10 m** en ≥ 85 % de 20 ubicaciones; enlaces Maps ≥ 90 %; **P95 ≤ 1,5 s** | Pruebas unitarias (`telegram.service.spec.ts`, `hu3-haversine.spec.ts`), integración (`hu3-ubicacion`, `hu2-flujo-interactivo`), sistema (`hu3-ubicaciones.ts`, 20 escenarios) y 20+5 corridas en celular | **Cumple técnicamente; pendiente medición móvil:** flujo operativo en **2 a 3 toques** sin escribir; **95 % < 10 m** (19/20 vs. Vincenty); Maps **100 %**; **P95 = 175,59 ms** en sistema y **≤ 432 ms** en integración. **Brecha declarada (DT-01):** faltan los 25 recorridos con cronómetro en teléfono real y registro de accesibilidad peatonal en terreno. | Pendiente validación por stakeholder distinto del autor (DT-03) |
| **OE3 · Agrupar fuentes verificadas (microbús, colectivo, radiotaxi) y reducir tiempo ≥ 50 %** | Tiempo total de búsqueda de extremo a extremo; modalidades verificadas integradas | **180,25 s** promedio de las 4 plataformas (Google Maps: **90 s**) | **≤ 90,125 s** (**−50 %** frente al promedio base; referencia estricta ≤ 45 s vs. Maps) y 3 modalidades integradas sin alucinaciones | Agrupación en Supabase + comparativo de 3 modalidades + 3 corridas cronometradas en celular (`hito3-hu4-ejecucion.md`) | **Parcial:** microbuses DTPR (`107`, `111`, `119`), 2 centrales de radiotaxi vigentes (`Radio Taxi Mercurio`, `Taxi-Traam`) y 3 colectivos de Quilpué (base y teléfono; tarifa/trazado marcados por confirmar) integrados con respuesta backend **< 0,5 s**. **Brecha declarada (DT-01 / DT-06):** faltan 3 corridas cronometradas en celular y verificación presencial de tarifa/cobertura de colectivos. | Pendiente validación por stakeholder distinto del autor (DT-03) |
| **OE4 · Validar MoviTech frente a los lineamientos L1–L4** | Consultas correctas sobre banco de 9 escenarios (`C1–C9`) | Sin línea base en MoviTech (plataformas previas incompletas) | **≥ 8 de 9** consultas cumplen todos los lineamientos L1–L4 aplicables con fuente oficial | Ejecución en Telegram móvil de `C1–C9` con capturas, fuente oficial fechada y dictamen L1–L4 (`hito3-hu4-ejecucion.md`) | **Pendiente ejecución móvil (DT-01):** protocolo `C1–C9` consolidado y backend respaldado con datos oficiales DTPR en L1, L2 y L4 (resguardo honesto en L3); 0 de 9 consultas ejecutadas aún en teléfono real. | Pendiente validación por stakeholder distinto del autor (DT-03) |

---

## 3. Lineamientos Oficiales de Información Correcta (L1–L4)

| ID | Dimensión | Regla verificable | Fuente oficial de contraste |
|---|---|---|---|
| **L1** | Línea que llega al destino | El servicio vigente llega al Hospital CAE de Quilpué (`107`, `111`, `119`; excluidas `302` y `111-D`/`107D`), o se indica que requiere transbordo/radiotaxi (ej. Estación El Belloto). | DTPR Gran Valparaíso (`https://dtpr.gob.cl/pe/gran-valparaiso/`) y Moovit (contraste 01-12-2026) |
| **L2** | Paradero más cercano y útil | Existe físicamente y sirve a la línea en el **sentido correcto** hacia el Hospital CAE (`39` paraderos depurados en Quilpué; excluidos 32 en sentido contrario). Incluye paradero de bajada (`PR-Q-070` / `PR-Q-054`). | GTFS DTPR (`stops.txt`, `stop_times.txt`) + Google Maps (ruta peatonal) |
| **L3** | Tarifa vigente (general y adulto mayor) | Informa el beneficio legal verificado (**50 % rebaja adulto mayor** en buses regulados DTPR con cédula; no extrapolable automáticamente a colectivos). Si el monto exacto por tramo no tiene fuente cargada, se informa explícitamente sin inventar. | Tarifario DTPR/SEREMI y consulta directa a operadores |
| **L4** | Frecuencia u horario | Informa día/franja y frecuencia oficial (`149` franjas horarias DTPR en zona `America/Santiago`); si no existe dato publicado, se declara «No verificada». | GTFS DTPR (`stop_times.txt`) y operadores vigentes |

---

## 4. Análisis Crítico y Estado de Validación con Stakeholder

- **Por qué los objetivos técnicos cumplen pero los de campo siguen abiertos:** Toda la capa técnica, de datos oficiales DTPR y de pruebas automatizadas (`228/228` pruebas en 23 suites + `20/20` sistema geográfico) se completó antes del cierre del Sprint 3. Las brechas remanentes corresponden a mediciones manuales en dispositivo móvil y terreno (**DT-01**) y al registro formal de aprobación por un stakeholder distinto del estudiante (**DT-03**), ambas declaradas explícitamente en [`docs/riesgos.md`](riesgos.md).
- **Plan de cierre de validación:** Acordar con los docentes guía / contraparte el rol de stakeholder evaluador, ejecutar las 9 consultas `C1–C9` y las 3 corridas cronometradas sobre el bot desplegado, y registrar nombre, rol y fecha de aprobación por cada HU e indicador.
