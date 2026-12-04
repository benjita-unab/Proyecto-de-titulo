# Modelos UML — Camino A (Coherente con el Código Desplegado)

> **Camino elegido:** Camino A — UML (Casos de uso, Clases, Secuencia × 2, Actividades, Componentes y Despliegue)  
> **Nota de coherencia:** Todos los nombres de servicios, tablas y flujos reflejan exactamente el código vigente en `backend/src/` y los diagramas UML incluidos en el informe de seminario.

---

## 1. Diagrama de Casos de Uso

```mermaid
flowchart LR
    AM(["👤 Adulto Mayor / Cuidador"])
    EV(["🧪 Evaluador / Stakeholder"])
    DTPR(["🏛️ Fuentes Oficiales (DTPR / Moovit)"])

    subgraph MoviTech ["Sistema MoviTech (Telegram + NestJS + Supabase)"]
        UC1["UC-01: Elegir ubicación predefinida o compartir GPS (RF-13)"]
        UC2["UC-02: Comparar 3 medios — económico vs. físico (RF-10)"]
        UC3["UC-03: Consultar línea y paradero más cercano al Hospital CAE (RF-15, RF-16)"]
        UC4["UC-04: Ver otras líneas / más detalles (RF-16, RNF-04)"]
        UC5["UC-05: Consultar sin compartir ubicación (RF-14)"]
        UC6["UC-06: Consultar horarios oficiales y alerta nocturna (RF-05)"]
        UC7["UC-07: Llamar a Radio Taxi / Colectivo verificado (RF-06, RF-08)"]
        UC8["UC-08: Importar y auditar catálogo oficial DTPR (RF-11, RF-17)"]
    end

    AM --> UC1
    AM --> UC2
    AM --> UC3
    AM --> UC4
    AM --> UC5
    AM --> UC6
    AM --> UC7
    EV --> UC8
    DTPR -.-> UC8
```

---

## 2. Diagrama de Clases (Núcleo del Backend NestJS)

```mermaid
classDiagram
    class TelegramController {
        +handleWebhook(update, secretToken)
    }
    class TelegramService {
        +validateSecretToken(header, query) boolean
        +extractIncomingMessage(update) ParsedTelegramMessage
        +handleIncomingUpdate(update)
        +syncTelegramEventWithRoutes(chatId, text)
        +sendMessage(chatId, text, parseMode, replyMarkup)
    }
    class ComparativeFlowService {
        -userSessions Map~string, UserSessionState~
        +generateComparativeSummary(userId, destination)
        +processSelection(userId, rawInput)
        +setSessionLocation(userId, lat, lng)
        +setSessionDetails(userId, detailsText)
    }
    class HaversineService {
        -RADIO_TIERRA_METROS number
        +validateCoordinates(lat, lng) boolean
        +calculateDistance(lat1, lng1, lat2, lng2) number
        +findClosestStop(lat, lng, opts)
        +findClosestStops(lat, lng, opts)
    }
    class RutasService {
        +getRoutesForDestination(destination)
    }
    class HorariosService {
        +getHorariosPorLinea(linea)
        +checkHorarioStatus(now, franjas, meta)
    }
    class TaxisService {
        +getCentralesRadioTaxi(comuna)
    }
    class ColectivosService {
        +getColectivos(destination)
    }
    class NlpService {
        +cleanText(text) string
        +processQuery(text)
    }
    class GeminiService {
        +interpretQuery(text, senderName)
    }
    class TelegramFormatterService {
        +formatComparativeResponse(dest, data)
        +formatNearbyStopsResponse(results, dest)
        +formatRadioTaxisResponse(taxis, comuna)
        +formatHorarioResponse(statusResult)
    }

    TelegramController --> TelegramService
    TelegramService --> ComparativeFlowService
    TelegramService --> HaversineService
    TelegramService --> RutasService
    TelegramService --> HorariosService
    TelegramService --> TaxisService
    TelegramService --> NlpService
    TelegramService --> GeminiService
    TelegramService --> TelegramFormatterService
    ComparativeFlowService --> RutasService
    ComparativeFlowService --> ColectivosService
    ComparativeFlowService --> TaxisService
    ComparativeFlowService --> TelegramFormatterService
```

---

## 3. Diagrama de Secuencia — Escenario 1 (Flujo Feliz: Ubicación Predefinida → Microbús al Hospital CAE)

```mermaid
sequenceDiagram
    actor U as Adulto Mayor (Telegram)
    participant TC as TelegramController
    participant TS as TelegramService
    participant CF as ComparativeFlowService
    participant HS as HaversineService
    participant SB as Supabase (DTPR)
    participant TF as TelegramFormatterService

    U->>TC: Toque 1: "Mall Plaza del Sol" (webhook + secret token)
    TC->>TS: validateSecretToken() → OK
    TS->>CF: setSessionLocation(-33.04706, -71.44116) + generateComparativeSummary()
    CF->>SB: Consultar rutas Hospital (107, 111, 119) + radiotaxis verificados
    SB-->>CF: Datos oficiales DTPR + 2 centrales vigentes
    CF->>TF: formatComparativeResponse() (económico vs. físico + detalles colapsados)
    TS-->>U: Respuesta comparativa + teclado (Microbús, Colectivo, Radio Taxi, Ver más detalles)

    U->>TC: Toque 2: "Microbús"
    TC->>TS: syncTelegramEventWithRoutes("Microbús")
    TS->>HS: findClosestStops(lat, lng, comuna="Quilpué", lineas=["107","111","119"])
    HS->>SB: Consulta cacheada (60 s) de 39 paraderos sentido Hospital CAE
    SB-->>HS: PR-Q-065 Av. Los Carrera esq. Cumming (~140 m)
    HS-->>TS: Top 3 ordenado por distancia
    TS->>TF: formatNearbyStopsResponse() (solo línea #1 + Tarifa AM 50% + bajada PR-Q-070 + Ver otras líneas)
    TS-->>U: Tarjeta corta (link_preview_options.is_disabled=true) + botón "Ver otras líneas"
```

---

## 4. Diagrama de Secuencia — Escenario 2 (Negativo / Contingencia: Caída Gemini 503 o Fallo Supabase)

```mermaid
sequenceDiagram
    actor U as Adulto Mayor / Cliente API
    participant CC as ChatController / TelegramService
    participant GS as GeminiService
    participant NLP as NlpService (Respaldo Nivel 1)
    participant EM as hitos-precalculados-quilpue.ts
    participant MQ as MqttService

    U->>CC: Consulta texto libre / GPS compartido
    CC->>MQ: publish(incoming)
    CC->>GS: interpretQuery(texto) [presupuesto global acotado]
    GS--xCC: HTTP 503 Service Unavailable / Timeout
    CC->>NLP: Conmutación automática (< 1 s, medido 197 ms)
    NLP-->>CC: Intención y destino detectados sin error técnico
    alt Supabase no responde al buscar paradero GPS
        CC->>EM: buildPrecalculatedStopsForCoords(lat, lng)
        EM-->>CC: Paradero verificado DTPR precalculado + bajada Hospital CAE
    end
    CC->>MQ: publish(outgoing)
    CC-->>U: Respuesta útil y amigable (0 menciones a 503 ni trazas internas)
```

---

## 5. Diagrama de Actividades (Flujo Guiado en ≤ 4 Toques)

```mermaid
flowchart TD
    A(["Inicio en Telegram (/start)"]) --> B["Elegir ubicación predefinida de Quilpué o Compartir GPS"]
    B --> C{"¿Compartió ubicación o hito?"}
    C -- "Sí (Hito predefinido)" --> D["Mostrar opción más conveniente (Económico: Microbús vs. Físico: Radio Taxi)"]
    C -- "Sí (GPS real)" --> E{"¿Coordenadas válidas en Marga Marga?"}
    E -- "No" --> F["Rechazar con aviso cordial (HTTP 400 en API) y reintentar"]
    E -- "Sí" --> G["Calcular paradero sentido Hospital CAE con Haversine (radio 500 m progresivo)"]
    C -- "No (Ver sin ubicación)" --> H["Entregar información general verificada + botón Compartir ubicación"]
    D --> I{"Elegir modalidad"}
    I -- "Microbús" --> G
    I -- "Colectivo" --> J["Mostrar base y teléfono verificados (sin rebaja automática 50%)"]
    I -- "Radio Taxi" --> K["Mostrar punto seguro + 2 centrales con enlace tel:"]
    G --> L["Mostrar 1ª línea más conveniente + Tarifa AM 50% + Bajada PR-Q-070/054 + Maps"]
    L --> M{"¿Toca 'Ver otras líneas'?"}
    M -- "Sí" --> N["Desplegar Opción 2 y 3 con fuentes oficiales DTPR"]
    M -- "No" --> O(["Fin / Otra consulta"])
    N --> O
    J --> O
    K --> O
    H --> O
```

---

## 6. Diagrama de Componentes y Despliegue (Coherente con Railway / Render + Supabase)

```mermaid
flowchart LR
    subgraph Cliente ["Dispositivo Adulto Mayor (Android / iOS)"]
        TGApp["App Telegram"]
        GMaps["Google Maps (enlace profundo)"]
    end

    subgraph TelegramCloud ["Plataforma Telegram"]
        TGAPI["Telegram Bot API (Webhook HTTPS)"]
    end

    subgraph CloudApp ["Contenedor Backend (Railway / Render — Node.js / NestJS 11)"]
        WCtrl["TelegramController + ChatController"]
        Core["TelegramService · ComparativeFlow · Haversine · Rutas · Horarios · Taxis · Colectivos · NLP"]
        Fmt["TelegramFormatterService + FormatterService"]
        Fallback["Respaldo local (hitos-precalculados-quilpue.ts + JSON)"]
        MQTT["Broker / MqttService"]
    end

    subgraph DataCloud ["Persistencia y Servicios Externos"]
        Supa[("Supabase PostgreSQL\n539 paraderos · 58 rutas · 149 horarios · 2 taxis")]
        Gem["Gemini HTTPS (extracción / apoyo)"]
    end

    TGApp <--> TGAPI
    TGApp -. "Abre ruta a pie" .-> GMaps
    TGAPI <-->|"HTTPS + Secret Token"| WCtrl
    WCtrl <--> Core
    Core --> Fmt
    Core <--> MQTT
    Core <--> Supa
    Core -. "Contingencia" .-> Fallback
    Core -. "Timeout acotado" .-> Gem
```
