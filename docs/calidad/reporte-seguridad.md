# Reporte de Seguridad (A6 — RNF-02)

- **Fecha de ejecución:** 4 de diciembre de 2026
- **Herramientas ejecutadas:** `npm audit --omit=dev` (escáner de dependencias de producción en `backend/`), pruebas automatizadas de seguridad HTTP (`hu3-ubicacion.integration-spec.ts`, `telegram.service.spec.ts`) y revisión estática de configuración (`main.ts`, `.gitignore`).

---

## 1. Controles de Seguridad Verificados en Código y Pruebas

| Control | Implementación verificada | Prueba / Evidencia | Resultado |
|---|---|---|---|
| **Validación de webhook Telegram** | Header `X-Telegram-Bot-Api-Secret-Token` o parámetro `token` comparado contra `TELEGRAM_WEBHOOK_SECRET` en `TelegramService.validateSecretToken()` | `telegram.service.spec.ts` (5 casos: válido, erróneo, ausente) | **Aprobado (100 %)** |
| **Validación estricta de entradas geográficas** | Rechazo con `HTTP 400 Bad Request` para latitudes fuera de `[-90, 90]`, longitudes fuera de `[-180, 180]`, `NaN`/`null` y coordenadas fuera de Chile | `hu3-ubicacion.integration-spec.ts` (`lat=999`, Nueva York `40.71, -74.00`) | **Aprobado (100 %)** |
| **Sanitización contra inyección HTML / Prompt** | `TelegramFormatterService.escapeHtml()` escapa `&`, `<`, `>`; `GeminiService` sanitiza entradas con intentos de *prompt injection* | `telegram-formatter.service.spec.ts`, `hu6-ia-datos.spec.ts` | **Aprobado (100 %)** |
| **Política CORS explícita** | Corregido `origin: '*'` con `credentials: true` en `backend/src/main.ts` a lista blanca vía `CORS_ORIGINS` | `backend/src/main.ts` (PR #32) | **Aprobado** |
| **Protección de secretos y credenciales** | `.env`, claves Supabase, `TELEGRAM_BOT_TOKEN` y `GEMINI_API_KEY` excluidos en `.gitignore`; 0 secretos commiteados | `.gitignore` y revisión de PR #32 | **Aprobado** |

---

## 2. Resultado Real del Escáner de Dependencias (`npm audit --omit=dev`, 04-12-2026)

```text
$ cd backend && npm audit --omit=dev
7 vulnerabilities (1 moderate, 5 high, 1 critical)
To address all issues, run: npm audit fix
```

| Paquete | Severidad | Advisory principal | ¿Afecta directamente al flujo actual de MoviTech? | Justificación y plan de mitigación (`DT-02`) |
|---|---|---|---|---|
| `proxy-addr` (`1.1.0–2.0.7`) | **Crítica** | `GHSA-jqcg-44mw-7w3h` (IP spoofing vía IPv4-mapped IPv6 en `trust proxy`) | **Riesgo acotado:** MoviTech no toma decisiones de autorización basadas en IP del cliente (autentica webhooks mediante `TELEGRAM_WEBHOOK_SECRET`), pero debe parcharse antes de producción masiva. | Aplicar `npm audit fix` en rama de mantenimiento post-congelamiento del Hito 3 y re-ejecutar regresión Jest (`228/228`). |
| `body-parser` (`2.0.0–2.3.0`) | **Alta** | `GHSA-27r3-jxmh-p828` (DoS con cuerpos comprimidos) | Moderado en endpoints públicos `/api/chat` y `/telegram/webhook`. | Corregible sin cambios incompatibles mediante `npm audit fix`. |
| `follow-redirects` (`1.16.0–1.16.1`) | **Alta** | `GHSA-q3jh-wrc6-jgq8` (fuga de headers en redirecciones cross-origin) | Bajo: las llamadas Axios apuntan directamente a endpoints fijos de Telegram Bot API y Gemini HTTPS sin redirecciones arbitrarias. | Actualizar con `npm audit fix`. |
| `multer` (`<=2.4.0`, vía `@nestjs/platform-express`) | **Alta** | `GHSA-wc9g-mqfw-jrwm` y similares (DoS en cargas `multipart/form-data`) | **No expuesto:** MoviTech no expone ningún endpoint de subida `multipart` (las notas de voz se descargan vía `getFile` desde Telegram). | Actualizar `@nestjs/platform-express` / `multer` con `npm audit fix`. |
| `undici` (`7.0.0–7.30.0`) | **Alta** | Múltiples advisories DoS / WebSocket / descompresión | Bajo: el backend usa `axios` como cliente HTTP principal, no WebSockets `undici`. | Actualizar con `npm audit fix`. |
| `qs` (`2.2.5–6.16.0`) | **Moderada** | `GHSA-x5fp-wj9c-mxmx` (DoS en parseo de querystrings) | Bajo: los controladores reciben payloads JSON `POST`, no querystrings complejos. | Actualizar con `npm audit fix`. |

> **Por qué no se modificó `package-lock.json` en el último minuto previo a la defensa:** Para preservar la reproducibilidad exacta de la batería de pruebas congelada en el Hito 3, los hallazgos se documentan con transparencia total y su remediación (`npm audit fix` + escáner DAST OWASP ZAP sobre la URL desplegada) queda registrada como prioridad alta en **`DT-02`** (`docs/riesgos.md`).
