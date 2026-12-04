# MoviTech — Asistente Informativo de Movilidad en Telegram para Adultos Mayores

Sistema backend en **NestJS 11 (TypeScript)** que asiste a adultos mayores en sus traslados hacia el **Hospital CAE de Quilpué** (San Martín 1270, esquina Samuel Valencia), combinando **Telegram Bot API** (teclado fijo sin escritura, ubicación predefinida/GPS y mensajes compactos con botón *«Ver otras líneas»*), cálculo geodésico **Haversine** sobre el catálogo oficial **GTFS DTPR** en **Supabase (PostgreSQL)**, respaldo local determinista ante fallas y bus de eventos **MQTT**.

---

## Mapa de Artefactos de Entrega — Hito 3 (A1 a A9)

Todos los artefactos exigidos por la rúbrica del Hito 3 (INSW422) se encuentran versionados y enlazados con rutas relativas abiertas:

| # | Artefacto | Ubicación en el repositorio |
|---|---|---|
| **A1** | Problema, hipótesis y objetivos medibles (`OE1–OE4`) | [`docs/objetivos.md`](docs/objetivos.md) |
| **A2** | Requerimientos (`RF-01..RF-18`, `RNF-01..RNF-05`), alcance MVP y escenarios | [`docs/requerimientos.md`](docs/requerimientos.md) |
| **A3** | Historias de usuario con criterios Dado/Cuando/Entonces | [`docs/historias-usuario.md`](docs/historias-usuario.md) · [Tablero Taiga](https://tree.taiga.io/project/benjita-unab-movilidad-adultos-mayores/timeline) |
| **A4** | Matriz de trazabilidad bidireccional (Hitos 1, 2 y 3) | [`docs/trazabilidad.md`](docs/trazabilidad.md) |
| **A5** | Plan de pruebas, casos negativos, cobertura Jest y evidencia | [`docs/pruebas/README.md`](docs/pruebas/README.md) · [`docs/pruebas/reporte-cobertura-y-ejecucion.md`](docs/pruebas/reporte-cobertura-y-ejecucion.md) · [`INFORME_EJECUCION_PRUEBAS_HITO_3.md`](INFORME_EJECUCION_PRUEBAS_HITO_3.md) |
| **A6** | Reportes de seguridad (`npm audit`) y eficiencia (`P95`) | [`docs/calidad/README.md`](docs/calidad/README.md) · [`docs/calidad/reporte-seguridad.md`](docs/calidad/reporte-seguridad.md) · [`docs/calidad/reporte-eficiencia.md`](docs/calidad/reporte-eficiencia.md) |
| **A7** | Modelamiento UML (Camino A) y 4 ADRs con matrices ponderadas | [`docs/arquitectura/README.md`](docs/arquitectura/README.md) · [`docs/arquitectura/adr/`](docs/arquitectura/adr/) · [`docs/arquitectura/modelos/modelos-uml.md`](docs/arquitectura/modelos/modelos-uml.md) |
| **A8** | Repositorio, control de versiones, despliegue y plantillas | [`CHANGELOG.md`](CHANGELOG.md) · [`.github/pull_request_template.md`](.github/pull_request_template.md) · [`.github/ISSUE_TEMPLATE/historia-de-usuario.md`](.github/ISSUE_TEMPLATE/historia-de-usuario.md) |
| **A9** | Matriz de riesgos al cierre, deuda técnica priorizada y plan de mejoras | [`docs/riesgos.md`](docs/riesgos.md) |

Documentación técnica y evidencias adicionales:
- [Diccionario de Datos](docs/DICCIONARIO_DE_DATOS.md) · [Arquitectura de Datos y Extracción](docs/ARQUITECTURA_DATOS_Y_EXTRACCION.md)
- [Evidencias Visuales HTML/PNG](docs/evidencias-pruebas/) · [Capturas de Diapositivas 4 Niveles](docs/evidencias-pruebas/diapositivas-hito3/)
- [Informe Consolidado Word Hito 3](INFORME_HITO_3_CONSOLIDADO_WORD.md) · [Guía de Despliegue en Render](GUIA_DESPLIEGUE_RENDER.md)

---

## Requisitos y Variables de Entorno (`backend/.env`)

- **Node.js:** `>= 20.x` y `npm >= 10.x`
- **Variables requeridas:**
  - `PORT` (por defecto `3000`)
  - `SUPABASE_URL` y `SUPABASE_KEY` (PostgreSQL con catálogo oficial DTPR)
  - `TELEGRAM_BOT_TOKEN` y `TELEGRAM_WEBHOOK_SECRET`
  - `GEMINI_API_KEY` (opcional; ante ausencia o error `503` opera el Respaldo Nivel 1 `NlpService`)
  - `CORS_ORIGINS` (lista de orígenes permitidos separados por coma)
  - `NODE_ENV=production` (oculta botones de simulación en producción)

---

## Instalación, Ejecución Local y Pruebas

```bash
cd backend
npm ci
npm run build

# Pruebas unitarias generales (15 suites · 166 tests) + cobertura
npm test -- --runInBand
npm test -- --coverage --runInBand

# Pruebas unitarias focalizadas (3 suites · 39 tests)
npx jest --rootDir . --testRegex "test/unit/.*\.spec\.ts$" --runInBand

# Pruebas End-to-End (2 suites · 5 tests) e Integración en vivo (3 suites · 18 tests)
npm run test:e2e -- --runInBand
npx jest --rootDir . --testRegex "test/integration/.*\.integration-spec\.ts$" --runInBand

# Prueba de sistema geográfica (20 escenarios reales -> CSV)
npx ts-node test/system/hu3-ubicaciones.ts

# Levantar servidor local
npm run start:dev
```

---

## Despliegue en Producción (Railway / Render)

El repositorio incluye configuración declarativa en [`backend/railway.json`](backend/railway.json) (Nixpacks, `npm ci && npm run build`, arranque `npm run start:prod` escuchando en `0.0.0.0:$PORT`, healthcheck `GET /`):

1. Conectar el repositorio en **Railway** (Root Directory: `backend`) o **Render** (ver [`GUIA_DESPLIEGUE_RENDER.md`](GUIA_DESPLIEGUE_RENDER.md)).
2. Configurar las variables de entorno listadas arriba (`SUPABASE_*`, `TELEGRAM_*`, `NODE_ENV=production`).
3. Registrar el webhook HTTPS en Telegram:
   ```bash
   curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
     -d "url=https://<TU_DOMINIO_HTTPS>/telegram/webhook" \
     -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
   ```
4. Verificar salud en `GET https://<TU_DOMINIO_HTTPS>/` → `Hello World!`.
