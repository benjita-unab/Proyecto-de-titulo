# Reporte de Eficiencia y Latencias (A6 — RNF-01)

- **Fecha de medición:** 2–3 de diciembre de 2026
- **Entorno:** Backend NestJS conectado en vivo a **Supabase / PostgreSQL** (539 paraderos oficiales DTPR, 58 recorridos, 149 horarios, 2 radiotaxis vigentes) con caché en memoria de 60 s en `HaversineService.getParadasList()`.

---

## 1. Resultados Medidos vs. Escenario RNF-01

| Prueba / Operación | Muestra | Límite máximo (RNF-01) | Promedio medido | P95 medido | Margen | Estado |
|---|---|---:|---:|---:|---:|---|
| Cálculo puro Haversine en memoria (`hu3-haversine.spec.ts`) | 18 casos | ≤ 50 ms | 1–6 ms | ≤ 6 ms | > 88 % | **Cumple** |
| Generación comparativa en memoria (`hu2-comparativo.spec.ts`) | 11 casos | ≤ 100 ms | 5–11 ms | ≤ 11 ms | > 89 % | **Cumple** |
| Publicación de eventos MQTT (`hu6-ia-datos.spec.ts`) | 3 casos | ≤ 1.000 ms | 4–6 ms | ≤ 6 ms | > 99 % | **Cumple** |
| Respaldo Nivel 1 ante caída Gemini `503` (`hu6-pipeline-ia`, 03-12) | 30 consultas | ≤ 500 ms | **5–8 ms** | **10–13 ms** | > 97 % | **Cumple** |
| Endpoint `POST /api/chat/location` en vivo (`hu3-ubicacion`, 03-12) | 50 consultas | ≤ 500 ms | **~14 ms/req** | **≤ 500 ms** (`698 ms` total) | > 95 % | **Cumple** |
| Flujo interactivo Paso 1 — Resumen 3 modalidades (`hu2`, 03-12) | 15 ciclos | ≤ 500 ms int. / ≤ 1.500 ms sist. | **201–204 ms** | **312–337 ms** | +33 % / +78 % | **Cumple** |
| Flujo interactivo Paso 2 — Detalle modalidad (`hu2`, 03-12) | 15 ciclos | ≤ 500 ms int. / ≤ 1.500 ms sist. | **174–193 ms** | **193–432 ms** | +14 % / +71 % | **Cumple** |
| Sistema geográfico 20 ubicaciones reales (`hu3-resultados-sistema.csv`, 02-12) | 20 escenarios | ≤ 1.500 ms | **48,47 ms** | **175,59 ms** | +88 % | **Cumple** |
| E2E `POST /api/chat` horarios y rutas (`chat-horarios.e2e-spec.ts`, 03-12) | 4 casos | < 5.000 ms (0 timeouts) | ~2.430 ms | 4.206 ms | 0 timeouts | **Cumple** |

---

## 2. Limitación Conocida y Plan de Prueba de Carga Concurrente (`DT-02`)

Las mediciones actuales validan rendimiento secuencial sostenido (hasta 50 solicitudes consecutivas por suite) en entorno integrado real contra Supabase, cumpliendo ampliamente `P95 ≤ 500 ms`. No se ha ejecutado aún una prueba de carga con **usuarios virtuales concurrentes** (por ejemplo, 30–50 VUs durante 2 minutos mediante `k6` sobre la URL HTTPS desplegada en Railway).

### Script de referencia `k6` propuesto para cierre de `DT-02`

```javascript
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 30,
  duration: '2m',
  thresholds: {
    http_req_duration: ['p(95)<1500'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  const payload = JSON.stringify({
    latitude: -33.04706,
    longitude: -71.44116,
    destination: 'Hospital de Quilpué',
  });
  const res = http.post(`${__ENV.MOVITECH_URL}/api/chat/location`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });
  check(res, { 'status 201': (r) => r.status === 201 });
}
```
