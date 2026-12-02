# Hito 3 — Informe de ejecución HU1

## Selección de destino y medio de transporte mediante botones

| Antecedente | Resultado |
|---|---|
| Historia | HU1 — flujo guiado de Telegram sin escribir ni enviar voz |
| Fecha de re-ejecución automatizada | 30 de noviembre – 1 de diciembre de 2026 |
| Dictamen | **Parcial alto; backend, teclado, frecuencias DTPR y E2E al 100%, aceptación móvil pendiente** |

> **Nota de trazabilidad:** Este informe existía en la rama `docs/hito3-hu1-telegram` sin integrar a `main` (solo se integraron los PR #29, #30 y #31). Fue incorporado y actualizado con las ejecuciones reales y la carga oficial GTFS DTPR en Supabase.

## Objetivo

Comprobar que una persona mayor pueda escoger un destino, compartir su ubicación y seleccionar microbús, colectivo o radiotaxi mediante botones con etiquetas visibles, en un máximo de 4 toques y respuesta ≤ 1,5 s, sin necesidad de escribir ni enviar notas de voz.

## Evidencia de ejecución (corte final con GTFS DTPR)

| Nivel / suite | Comando | Resultado | Observación |
|---|---|---:|---|
| Compilación backend | `npm run build` | **OK (0 errores)** | Compilación limpia en TypeScript/NestJS. |
| Unitarias backend (`src/`) | `npm test -- --runInBand` | **15 suites / 150/150 (100%)** | Incluye pruebas nuevas de propagación de frecuencia DTPR, horarios verificados sin hardcode y ubicación GPS en Villa Alemana/Marga Marga. |
| Unitarias focalizadas (`test/unit/hu2-comparativo.spec.ts`) | `npx jest --runInBand --rootDir . test/unit/hu2-comparativo.spec.ts` | **11/11 (100%)** | Teclado inline de 3 filas (`sel_micro`, `sel_col`, `sel_taxi`, `flow_restart`, `flow_done`) y resguardo transparente. |
| E2E (`test/chat-horarios.e2e-spec.ts` y `app.e2e-spec.ts`) | `npm run test:e2e -- --runInBand` | **5/5 (100%)** | 0 timeouts; validado en vivo contra Supabase con datos DTPR. |
| Integración flujo interactivo (`test/integration/hu2-flujo-interactivo.integration-spec.ts`) | `npx jest --runInBand --rootDir . --testRegex '.*integration-spec\.ts$'` | **8/8 (100%)** | Paso 1 **224 ms prom / 502 ms P95**; Paso 2 **185 ms prom / 251 ms P95** (≤ 1.500 ms). Microbuses entregan las 3 líneas oficiales directas al Hospital CAE (`107`, `111`, `119`; excluidas `302` y `111-D`) con frecuencia DTPR, radiotaxis devuelven las 2 centrales vigentes confirmadas (`Radio Taxi Mercurio` y `Taxi-Traam`) y colectivos validan el resguardo seguro anti-alucinación. |

## Evaluación por criterio de aceptación

| Criterio de HU1 | Estado | Justificación |
|---|---|---|
| Mensaje de bienvenida y botones con texto visible (no solo íconos) | **Cubierto en unitarias (falta captura móvil)** | Comprobado en `telegram.service.spec.ts` (`createMovitechKeyboard`); pendiente captura legible en Telegram móvil. |
| Flujo completo (destino, ubicación, medio y cierre) en ≤ 4 toques y ≤ 1,5 s | **Backend cumple; pendiente medición en celular** | Latencia backend P95 ≤ 470 ms y rutas/paraderos/frecuencias DTPR activos; faltan 3 corridas cronometradas en celular real. |
| Respuesta alterna si no se comparte ubicación + botón para reintentar | **Cubierto en unitarias (falta captura móvil)** | Resguardo automatizado y teclado activo; pendiente ejecución documentada de aceptación. |
| Ocultar botones de simulación en producción (`NODE_ENV=production`) | **Cubierto en unitarias** | Verificado en `createMovitechKeyboard` y `telegram.service.spec.ts`; pendiente captura del entorno desplegado. |

## Correcciones aplicadas en este cierre

1. **Presupuesto global de tiempo en `GeminiService`** y eliminación de modelos inexistentes (`gemini-3.5-*`, `gemini-3.6-*`).
2. **Respuesta coherente en `ChatController`** ante destinos conocidos sin rutas verificadas.
3. **Propagación de frecuencias oficiales DTPR** en `RutasService` y `ComparativeFlowService` (Paso 1 y Paso 2 de Microbús).
4. **Eliminación de horarios hardcodeados** en `HorariosService.getLineasResumen()` reemplazados por `getLineasResumenVerificadas()` conectado en vivo a Supabase (`recorrido_transporte` + `horario_servicio`).
5. **Ampliación de cobertura GPS en `TelegramService`** de 4 km (solo Quilpué) a 30 km (toda la Provincia de Marga Marga: Quilpué, Villa Alemana, Limache y Olmué).

## Conclusión

**HU1 queda en estado parcial alto.** Toda la lógica técnica, los datos oficiales DTPR de microbuses/paraderos/horarios y el flujo E2E operan al 100%; el cierre definitivo requiere las capturas y 3 corridas cronometradas en Telegram móvil (y, opcionalmente, certificar colectivos/radiotaxis con fuente oficial).
