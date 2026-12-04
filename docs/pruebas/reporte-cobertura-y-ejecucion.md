# Reporte de Cobertura y Ejecución Automatizada (A5)

- **Fecha de ejecución:** 3–4 de diciembre de 2026
- **Rama / Commit base:** `main` · `bf6d0f38` (+ ajustes UX del 04-12-2026)
- **Comando cobertura:** `cd backend && npm test -- --coverage --runInBand`

---

## 1. Cobertura Real de Código por Módulo (`src/` — 04-12-2026)

| Módulo / Archivo | % Stmts | % Branch | % Funcs | % Lines | Interpretación |
|---|---:|---:|---:|---:|---|
| `src/transport/colectivos/colectivos.service.ts` | 94,23 % | 68,29 % | 100,00 % | **93,18 %** | Lógica central cubierta (> 70 %) |
| `src/nlp/nlp.service.ts` | 90,09 % | 85,36 % | 100,00 % | **89,89 %** | Lógica central cubierta (> 70 %) |
| `src/transport/rutas/rutas.service.ts` | 89,13 % | 78,72 % | 90,00 % | **87,80 %** | Lógica central cubierta (> 70 %) |
| `src/telegram/telegram.service.ts` | 81,04 % | 71,60 % | 80,00 % | **80,91 %** | Lógica central cubierta (> 70 %) |
| `src/chat/comparative-flow.service.ts` | 81,11 % | 63,15 % | 57,14 % | **80,23 %** | Lógica central cubierta (> 70 %) |
| `src/telegram/audio-transcription.service.ts` | 80,39 % | 67,44 % | 100,00 % | **79,59 %** | Lógica central cubierta (> 70 %) |
| `src/transport/geo/hitos-precalculados-quilpue.ts` | 73,68 % | 56,66 % | 69,23 % | **78,43 %** | Lógica central cubierta (> 70 %) |
| `src/transport/geo/haversine.service.ts` | 75,59 % | 66,35 % | 76,92 % | **76,99 %** | Lógica central cubierta (> 70 %) |
| `src/formatter/telegram-formatter.service.ts` | 69,25 % | 53,44 % | 72,00 % | **69,43 %** | Plantillas HTML cubiertas (Markdown secundario) |
| `src/formatter/formatter.service.ts` | 65,71 % | 48,38 % | 62,50 % | **64,70 %** | Canal Web/WhatsApp secundario |
| `src/transport/taxis/taxis.service.ts` | 63,41 % | 36,84 % | 42,85 % | **63,15 %** | Ramas de error de red cubiertas en integración |
| `src/chat/chat.controller.ts` | 56,69 % | 47,85 % | 75,00 % | **56,00 %** | Endpoints REST cubiertos además en E2E e integración |
| `src/transport/horarios/horarios.service.ts` | 53,23 % | 32,65 % | 71,42 % | **51,18 %** | Cubierto también en `chat-horarios.e2e-spec.ts` |
| `src/nlp/gemini.service.ts` | 36,06 % | 29,45 % | 60,00 % | **37,50 %** | Cubierto adicionalmente en `test/unit/hu6-ia-datos.spec.ts` |
| `src/mqtt/mqtt.service.ts` | 12,28 % | 11,11 % | 0,00 % | **9,09 %** | Probado en `test/unit/hu6-ia-datos.spec.ts` y `test/integration/hu6` |
| `src/scripts/*` (importadores/semillas CLI) | 2,91 % | 1,23 % | 0,00 % | **3,20 %** | Scripts puntuales de carga de datos, no código de runtime |
| `src/transport/database/database-manager.service.ts` | 0,00 % | 0,00 % | 0,00 % | **0,00 %** | SQLite diferido a Trabajo Futuro (`DT-07`) |
| **Total global `All files` (incluye scripts CLI y módulos Nest)** | **50,39 %** | **48,45 %** | **50,78 %** | **51,03 %** | **Promedio en lógica central de negocio: ~80 %** |

---

## 2. Resumen de Ejecuciones Verificadas

```text
# Compilación (04-12-2026)
$ npm run build -> Exit code 0 (0 errores)

# Unitarias generales src/ (04-12-2026)
Test Suites: 15 passed, 15 total
Tests:       166 passed, 166 total (Time: 25.818 s)

# Unitarias focalizadas test/unit/ (04-12-2026)
Test Suites: 3 passed, 3 total
Tests:       39 passed, 39 total (Time: 5.341 s)

# End-to-End HTTP (03-12-2026)
Test Suites: 2 passed, 2 total
Tests:       5 passed, 5 total (0 timeouts, Time: 12.704 s)

# Integración en vivo contra Supabase (03-12-2026)
Test Suites: 3 passed, 3 total
Tests:       18 passed, 18 total (Time: 15.531 s)
  - hu2-flujo-interactivo (15 ciclos): Paso 1 Prom 201 ms / P95 337 ms | Paso 2 Prom 174 ms / P95 193 ms
  - hu3-ubicacion (50 consultas):      698 ms totales (~14 ms/req, P95 <= 500 ms)
  - hu6-pipeline-ia (30 consultas):    Min 3 ms | Max 18 ms | Prom 5 ms | P95 10 ms
```
