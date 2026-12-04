# ADR-02: Cálculo del Paradero Más Cercano con Haversine Propio vs. Google Maps API

- **Estado:** Aceptada
- **Fecha:** 17 de octubre – 1 de diciembre de 2026
- **Requerimientos relacionados:** `RF-07`, `RF-15`, `RF-16`, `RNF-01` (`P95 ≤ 500 ms` integración)

## Contexto

MoviTech debe encontrar en tiempo real el paradero más cercano en Quilpué para las líneas directas al Hospital CAE (`107`, `111`, `119`) en el sentido correcto, ordenar hasta 3 opciones, ampliar progresivamente el radio si supera 500 m y entregar un enlace peatonal a Google Maps, manteniendo error `< 10 m` en `≥ 85 %` de los casos y costo operativo cero para el proyecto académico.

## Alternativas Evaluadas

1. **Alternativa A (Elegida):** Cálculo geodésico propio con fórmula de **Haversine** (`HaversineService.calculateDistance`) sobre el catálogo oficial DTPR cacheado desde Supabase (`60 s`) + generación gratuita de enlaces profundos a Google Maps (`dirflg=w`).
2. **Alternativa B (Descartada):** Consumo directo de **Google Maps Distance Matrix / Directions API** en cada consulta.

## Matriz de Decisión Ponderada (escala 1 a 5)

| Criterio (derivado de requerimientos) | Peso | Alt. A: Haversine + DTPR (Elegida) | Alt. B: Google Maps API | Evidencia que sustenta el puntaje |
|---|---:|---:|---:|---|
| Precisión geodésica `< 10 m` en ≥ 85 % (`RF-15`) | 30 % | **5** | 5 | Contraste Vincenty (WGS-84) sobre 20 escenarios reales: **95 % < 10 m** (promedio `1,90 m`). |
| Latencia y eficiencia (`RNF-01`) | 30 % | **5** | 3 | Cálculo puro `1–6 ms`; 50 req en `698 ms`; sistema 20 escenarios `P95 = 175,59 ms` sin red externa adicional. |
| Costo operativo y autonomía de cuotas | 25 % | **5** | 1 | Cero facturación ni tarjetas de crédito; enlaces profundos de Maps son gratuitos y válidos al 100 %. |
| Control de filtro por sentido y línea oficial (`RF-15`) | 15 % | **4** | 3 | Control total sobre 39 paraderos sentido único Hospital CAE y exclusión de `302` / `107D` / `111D`. |
| **Puntaje ponderado** | **100 %** | **4,85** | **3,10** | — |

## Decisión y Consecuencias

- **Decisión:** Implementar `HaversineService` con caché de 60 s, radio progresivo en pasos de 500 m, filtro estricto de comuna Quilpué y coincidencia exacta de línea (`exactLineRegex`), delegando la navegación peatonal paso a paso al enlace profundo de Google Maps.
- **Consecuencias positivas:** Latencia sub-200 ms, costo $0 y precisión acreditada del 95 % < 10 m.
- **Consecuencias / compromisos:** Mide distancia geodésica en línea recta (no distancia callejera con cruces/pendientes), por lo que la accesibilidad peatonal física requiere validación puntual en terreno (`DT-01`).
