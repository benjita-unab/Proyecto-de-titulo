# Hito 3 — Informe de ejecución HU2

## Paradero más cercano mediante Haversine

| Antecedente | Resultado |
|---|---|
| Historia | HU2 — localizar el paradero más cercano de las líneas que llegan al Hospital de Quilpué |
| Fecha de re-ejecución automatizada | 30 de noviembre – 1 de diciembre de 2026 |
| Dictamen | **Técnicamente aprobada (100% en pruebas unitarias, integración y sistema 20/20 con GTFS oficial DTPR); pendiente confirmación puntual en celular/terreno** |

## Objetivo

Comprobar la validación de coordenadas, el cálculo geodésico con Haversine, el filtrado por líneas que llegan al Hospital de Quilpué, la ampliación progresiva del radio (> 500 m), el ordenamiento hasta 3 opciones y la recomendación de un punto real de espera verificado.

## Resultados (re-ejecución con GTFS oficial DTPR en Supabase)

| Nivel | Suite / archivo | Resultado | Interpretación |
|---|---|---:|---|
| Unitaria focalizada | [`hu3-haversine.spec.ts`](../../test/unit/hu3-haversine.spec.ts) | **18/18 (100%)** | Fórmula Haversine, casos borde, validación de rango Chile, radio inicial 500 m, ampliación progresiva y enlaces Google Maps. |
| Unitaria servicio | [`haversine.service.spec.ts`](../../src/transport/geo/haversine.service.spec.ts) | **100% (en 150/150 de `src/`)** | Valida `findClosestStop`, `findClosestStops` (ordenamiento y tope de 3) y filtrado por `verificado = true`. |
| Integración ubicación | [`hu3-ubicacion.integration-spec.ts`](../../test/integration/hu3-ubicacion.integration-spec.ts) | **6/6 (100%)** | Subió de 3/6 a 6/6 tras cargar los **539 paraderos oficiales DTPR** en Supabase. Devuelve el paradero real más cercano (ej. `Diego Portales esq. Claudio Vicuna` a 68,1 m con líneas verificadas), punto seguro para taxi, validaciones HTTP 400 y benchmark de 50 consultas con **P95 ≤ 500 ms**. |
| Sistema exactitud (20 escenarios) | [`hu3-resultados-sistema.csv`](../../test/system/hu3-resultados-sistema.csv) | **20/20 evaluables · CUMPLE** | **100%** de enlaces Google Maps funcionales; **95%** de casos con error Haversine vs. Vincenty < 10 m (meta ≥ 85%); tiempo promedio **290 ms**, min **177,14 ms**, **P95 = 462,94 ms** ≤ 1.500 ms. |

## Datos oficiales verificados cargados desde GTFS DTPR

- **Fuente oficial:** DTPR Gran Valparaíso (`https://dtpr.gob.cl`, vigencia `20240526`–`20251231`), procesado con [`importar-gtfs-dtpr.ts`](../../src/scripts/importar-gtfs-dtpr.ts).
- **Paraderos oficiales en `parada`:** **539** (Quilpué: 156, Villa Alemana: 179, Limache: 89, Olmué: 115), todos con `verificado = true`, `fuente_url`, `evidencia_fuente`, `fecha_verificacion` y `lineas_asociadas` reales cruzadas desde `stop_times.txt`.
- **Paraderos directos frente al Hospital de Quilpué (San Martín 1270, `-33.0525, -71.4337`):**
  - `PR-Q-054` — *San Martin esq. Buenos Aires* (52 m)
  - `PR-Q-070` — *San Martin esq. Samuel Valencia* (84 m)
  - `PR-Q-056` — *San Martin esq. Covadonga* (213 m)
- **Líneas oficiales verificadas con parada directa frente al Hospital CAE (`pasa_hospital_quilpue = true`, contrastadas en Moovit PDF al 01-12-2026):** **Línea 107, Línea 111 y Línea 119** (excluyendo explícitamente **Línea 302** por circular por Av. Marga Marga y variante **111-D** por Troncal Sur; desvinculados `PR-Q-079` de la 119 y `PR-Q-070` de la 302).
- **Corrección de cobertura en Telegram:** se reemplazó el límite fijo de 4 km alrededor de Plaza Quilpué en [`telegram.service.ts`](../../src/telegram/telegram.service.ts#L346-L364) por cobertura regional de Marga Marga (30 km), habilitando GPS real desde Quilpué, Villa Alemana, Limache y Olmué.

## Criterios de aceptación

| Criterio de HU2 | Estado | Justificación |
|---|---|---|
| Calcular con Haversine y mostrar solo líneas que pasan por el Hospital, con paradero, distancia y Google Maps | **Cumple en backend y BD oficial** | `RutasService` filtra `pasa_hospital_quilpue = true` (`107`, `111`, `119`) y `HaversineService.findClosestStops` cruza contra los 539 paraderos oficiales DTPR con enlace peatonal Google Maps. |
| Ordenar de menor a mayor distancia, marcar la primera como «la más conveniente» y limitar a 3 opciones | **Cumple** | Comprobado en `haversine.service.spec.ts` y `telegram-formatter.service.spec.ts`. |
| Ampliar progresivamente el radio si no hay paraderos a < 500 m e informar distancia real | **Cumple** | Comprobado en `hu3-haversine.spec.ts` (18/18) y en los escenarios > 500 m de `hu3-resultados-sistema.csv` (casos 09, 14–18 y 20). |
| Error < 10 m en ≥ 85% de 20 ubicaciones | **Cumple (95%)** | 19/20 escenarios presentan error Haversine vs. Vincenty < 10 m sobre coordenadas oficiales DTPR reales. |
| Respuesta ≤ 1,5 s en ≥ 95% de consultas | **Cumple en backend (pendiente celular)** | P95 = **462,94 ms** en 20 escenarios reales contra Supabase y P95 ≤ **500 ms** en 50 consultas HTTP; falta confirmación en Telegram móvil. |

## Conclusión

**HU2 queda técnicamente aprobada** con datos oficiales verificados de la DTPR en Supabase (`18/18` unitarias, `6/6` integración y `20/20` en sistema con `95%` de precisión < 10 m y `P95 = 462,94 ms`). Como buena práctica final solo resta registrar capturas en Telegram móvil y contrastar el lado de calle/trayecto peatonal en los escenarios de HU4.
