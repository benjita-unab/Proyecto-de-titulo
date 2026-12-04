# Changelog — MoviTech

Registro de cambios por versión y sprint, trazado a Historias de Usuario (HU), Pull Requests (PR) y tags de repositorio.

---

## [v0.3.0 / hito3] — 2026-12-04 (Iteración 3 / Sprint 3)

### Agregado y Mejorado
- **HU #7 (`RF-13`, `RF-14`, `RNF-04`):** Flujo guiado por teclado inferior fijo en Telegram con 5 ubicaciones predefinidas verificadas de Quilpué (≤ 3 toques), recomendación rápida **económico vs. físico**, mensajes compactos con botón **`🚌 Ver otras líneas`** / **`📖 Ver más detalles`**, desactivación de vistas previas en inglés (`link_preview_options: { is_disabled: true }`) y visibilidad explícita de la **Tarifa Adulto Mayor (50 % rebaja legal DTPR)** (PR #26, PR #32, `a6768c52`, ajustes 04-12-2026).
- **HU #8 (`RF-15`, `RF-16`, `RNF-01`, `RNF-02`):** Importación oficial por *streaming* de **539 paraderos**, **58 recorridos** y **149 horarios DTPR** en Supabase; depuración de 32 paraderos de sentido contrario dejando **39 paraderos sentido único Hospital CAE**; filtro exacto de líneas directas `107`, `111`, `119` (excluyendo `302` y `107D`/`111D`); paradero único de subida sin duplicación + bajada frente al Hospital CAE (`PR-Q-070`/`PR-Q-054`); catálogo de emergencia precalculado (`hitos-precalculados-quilpue.ts`) (PR #27, PR #29, PR #32, `a6768c52`).
- **HU #9 (`RF-17`):** Consolidación de línea base de 4 plataformas (`180,25 s`) y 4 lineamientos oficiales **L1–L4** (`backend/docs/acceptance/hito3-hu3-ejecucion.md`, PR #30).
- **HU #10 (`RF-18`):** Protocolo formal de 9 consultas comparativas (`C1–C9`) y 3 corridas cronometradas (`backend/docs/acceptance/hito3-hu4-ejecucion.md`, PR #31).
- **Despliegue y Evidencias (`A1–A9`):** Configuración persistente Railway (`backend/railway.json`), 6 evidencias HTML/PNG (`bf6d0f38`), 5 capturas PNG de diapositivas y carpeta estructurada de artefactos `A1–A9` en `docs/` y `.github/`.

### Corregido
- **D-01 (`R-07`):** Eliminados modelos Gemini inexistentes y agregado presupuesto global de tiempo → E2E subió de `2/5` a **`5/5` (0 timeouts)**.
- **D-02 / D-03 (`R-05`, `R-06`):** Migración `verificado`/`fuente_url` en Supabase, activación de 2 centrales de radiotaxi vigentes y exclusión de `107D`/`111D` → integración subió a **`18/18`** y sistema geográfico a **`20/20` (`95 % < 10 m`, `P95 = 175,59 ms`)**.
- **D-04 (`R-04`):** Corrección de CORS (`CORS_ORIGINS`), zona horaria `America/Santiago` y cobertura GPS de 30 km en Marga Marga.

---

## [v0.2.0] — 2026-10-20 (Iteración 2 / Sprint 2)

- **HU #5 (`RF-08`, `RF-09`):** Módulo de taxis colectivos de Quilpué (PR #22).
- **HU #3 (`RF-07`):** Motor geoespacial `HaversineService` con radio progresivo y enlaces Google Maps (PR #23).
- **HU #2 y HU #6 (`RF-10`, `RF-11`, `RF-12`):** Flujo comparativo de 3 modalidades, integración Gemini HTTPS, respaldo local y bus MQTT (PR #24).
- **Optimización (`RNF-01`):** Reducción de latencias en llamadas anidadas (PR #25).

---

## [v0.1.0 / sprint-1] — 2026-09-13 (Iteración 1 / Sprint 1)

- **HU #1, HU #22, HU #53, HU #54 (`RF-01` a `RF-06`):** Núcleo backend NestJS, procesamiento NLP, webhook de Telegram con notas de voz, horarios `EN_SERVICIO`/`FUERA_DE_HORARIO`, directorio de radiotaxis con enlaces `tel:` y 94 pruebas unitarias iniciales (PR #3 a PR #21, tag `sprint-1`).
