# ADR-04: Selección de Telegram como Canal Principal frente a WhatsApp Business API

- **Estado:** Aceptada
- **Fecha:** Sprint 1 – Consolidada en Sprint 3 (1 de diciembre de 2026)
- **Requerimientos relacionados:** `RF-03`, `RF-13` (≤ 4 toques sin escribir), `RNF-04` (usabilidad adulto mayor)

## Contexto

El asistente debe ofrecer una interfaz accesible con botones grandes de etiqueta visible, captura directa de ubicación GPS en un toque, respuestas compactas con opción de expandir detalles y despliegue operativo sin costos recurrentes que impidan la validación académica.

## Alternativas Evaluadas

1. **Alternativa A (Elegida):** **Telegram Bot API** como canal principal del MVP.
2. **Alternativa B (Diferida):** **WhatsApp Business Cloud API (Meta)** como canal principal.

## Matriz de Decisión Ponderada (escala 1 a 5)

| Criterio (derivado de requerimientos) | Peso | Alt. A: Telegram Bot API (Elegida) | Alt. B: WhatsApp Business API | Evidencia que sustenta el puntaje |
|---|---:|---:|---:|---|
| Soporte nativo de teclado fijo, GPS en 1 toque y bloques expandibles (`RF-13`, `RNF-04`) | 35 % | **5** | 3 | `ReplyKeyboardMarkup` persistente, `request_location: true`, `<blockquote expandable>` y `link_preview_options`. WhatsApp limita botones interactivos a 3 por mensaje y no ofrece botón nativo fijo persistente. |
| Costo cero y rapidez de habilitación de webhooks (`R-02`) | 30 % | **5** | 2 | Webhook HTTPS gratuito con `X-Telegram-Bot-Api-Secret-Token`; WhatsApp exige verificación empresarial Meta y tarifas por conversación. |
| Adopción previa entre adultos mayores en Chile | 20 % | **3** | 5 | WhatsApp tiene mayor penetración en Chile; Telegram exige instalación guiada inicial. |
| Facilidad de automatización y pruebas (`RNF-05`) | 15 % | **5** | 3 | `49` pruebas unitarias en `telegram.service.spec.ts` + `20` en `telegram-formatter.service.spec.ts`. |
| **Puntaje ponderado** | **100 %** | **4,60** | **3,10** | — |

## Decisión y Consecuencias

- **Decisión:** Operar el MVP íntegramente sobre **Telegram**, manteniendo desacoplado `FormatterService` para habilitar una eventual migración futura a WhatsApp Business sin reescribir la lógica de transporte (`docs/requerimientos.md`, sección Alcance Excluido).
- **Consecuencias positivas:** Flujo operativo en **2 a 3 toques**, sin costos de plataforma y con total control de accesibilidad visual.
- **Consecuencias / compromisos:** Requiere que el adulto mayor o su cuidador tenga Telegram instalado para las sesiones de validación (`DT-01`).
