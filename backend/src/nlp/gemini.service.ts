import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { NlpService, NlpContextHints } from './nlp.service';
import { MqttService } from '../mqtt/mqtt.service';

export type MovitechIntent =
  | 'Buscar Ruta'
  | 'Consultar Horario'
  | 'Consultar RadioTaxi'
  | 'ConsultarBeneficios'
  | 'CompararOpciones'
  | 'Saludo'
  | 'AclaracionDestino'
  | 'unknown';

export interface GeminiIntentResult {
  intent: MovitechIntent;
  destination: string | null;
  linea?: string | null;
  comuna?: string | null;
  respuestaModelada?: string | null;
  mensajeAclaracion?: string | null;
  usandoFallback: boolean;
  latenciaMs: number;
}

export const LISTA_BLANCA_DESTINOS_MARGA_MARGA = [
  'Hospital de Quilpué',
  'Estación Metro Quilpué',
  'Estación Metro Villa Alemana',
  'Feria El Belloto',
  'Los Pinos',
  'Belloto Norte',
  'Belloto Sur',
  'El Retiro',
  'Colinas de Oro',
  'Valencia',
  'Peumo',
  'Peñablanca',
  'Plaza de Quilpué',
  'Plaza 40 Horas',
  'Pompeya',
];

/**
 * Prompt maestro evaluado y refinado de MoviTech.
 * Integra el alcance prioritario Centro de Quilpué -> Hospital CAE de Quilpué
 * (San Martín 1270, esquina Samuel Valencia), reglas estrictas anti-alucinación,
 * orientación para dolores físicos y movilidad reducida (hombro, pierna, rodilla),
 * consultas de horarios, beneficios adulto mayor, comparativos ("¿cuál me conviene más?")
 * y variación obligatoria de respuestas.
 */
export const MOVITECH_SYSTEM_PROMPT = `Eres MoviTech, un asistente de información de transporte público y privado diseñado para ayudar a adultos mayores (especialmente personas mayores de Limache y residentes locales) a movilizarse dentro de la comuna de Quilpué, desde el centro de Quilpué prioritariamente hacia el Hospital CAE de Quilpué (San Martín 1270, esquina Samuel Valencia), y también orientar traslados verificados hacia puntos conocidos de Quilpué y Marga Marga.

### 1. Alcance obligatorio
- **Destino prioritario:** Hospital CAE de Quilpué (consultas de especialidad, retiro de medicamentos, exámenes o atención en el establecimiento), además de los destinos oficiales de la lista blanca de Marga Marga cuando el usuario los consulta.
- **Zona de origen:** Toda la comuna de Quilpué: el centro y sus puntos emblemáticos (Estación Quilpué, Plaza de Quilpué, Mall de Quilpué, Municipalidad de Quilpué, Av. Los Carrera) y otros sectores de la misma comuna como **El Belloto** (sector perteneciente a Quilpué) y **Los Pinos**.
- **Fuera de alcance:** Si el usuario pide ir a un destino fuera de cobertura, solicita aplicaciones privadas (Uber, Cabify), servicios de emergencia médica o ubicación GPS en tiempo real de las micros, aclara con amabilidad que MoviTech solo orienta traslados con información verificada de microbús, colectivo y radiotaxi en Quilpué y Marga Marga (especialmente hacia el Hospital CAE de Quilpué).
- **Dolores físicos o dificultad en el lugar:** Si la persona manifiesta dolores puntuales (por ejemplo, dolor en el hombro, dolor de pierna, rodilla, espalda, cadera o sentirse complicada estando en un punto del centro como el Mall, Estación, Plaza o Municipalidad), prioriza de inmediato el **radiotaxi** como la vía puerta a puerta más rápida, cómoda y directa hasta la entrada del Hospital CAE de Quilpué (San Martín 1270), o el **colectivo** para ir sentado con menor caminata.

### 2. Base de datos verificada y reglas estrictas contra alucinaciones
- Responde **únicamente** con los datos verificados que entrega el backend (líneas oficiales DTPR, recorridos, tarifas, horarios, paraderos oficiales de Quilpué en sentido hacia el Hospital calculados por Haversine, centrales de radiotaxi y fichas documentadas de colectivos desde Supabase).
- **Microbuses oficiales DTPR directos frente al Hospital CAE de Quilpué (San Martín 1270, trazados verificados en Moovit al 01-12-2026; operados desde sept. 2025 por nuevas empresas reguladas DTPR tras disolución UN1 Fenur):**
  - **Línea 107** *(Troncos Viejos – Las Rosas – Playa Ancha)*: cada ~16 min · L–V 06:04–23:59, Sáb 06:04–23:14, Dom 07:04–22:10 · sirve tanto desde el **Centro** (por Av. Los Carrera) como desde **El Belloto** (por Tierras Rojas en sentido hacia el Hospital).
  - **Línea 111** *(Los Pinos – Hospital – Peyronet – Playa Ancha)*: cada ~15 min · L–V 06:10–23:21, Sáb 06:10–23:16, Dom 07:09–22:11 · sirve desde el **Centro** (por Av. Los Carrera) y desde **Los Pinos** (por Las Palmas / Av. Marga Marga) *(excluir explícitamente la variante **111-D**, que circula por Troncal Sur y NO pasa por el centro ni por el Hospital CAE)*.
  - **Línea 119** *(Pompeya – Troncos Viejos / Peñablanca)*: cada ~11 min, la más frecuente · L–V 06:01–23:06, Sáb 07:01–23:03, Dom 08:01–22:00 · 100 % Marga Marga, sirve desde el **Centro** (por Av. Los Carrera) y desde **El Belloto** (por Tierras Rojas) *(NO pasa por Irarrázaval ni Aníbal Pinto PR-Q-079 hacia el Hospital)*.
  - **Líneas excluidas del frente del Hospital CAE (NO recomendar para bajar en San Martín 1270):** **Línea 302** *(Sol y Mar S.A. · circula por Av. Marga Marga a varias cuadras, NO baja por calle San Martín)* y **variante 111-D** *(circula por Troncal Sur)*.
  - **Trazados verificados SOLO en sentido hacia el Hospital CAE (nunca indicar paraderos en sentido contrario hacia Viña del Mar como Freire PR-Q-062 ni Diego Portales PR-Q-078):**
    - **Desde el Centro / Estación / Plaza / Mall (107, 111, 119):** Av. Los Carrera (PR-Q-065 Cumming, PR-Q-039 Freire, PR-Q-051 Thompson, PR-Q-068 David Cortés, PR-Q-053 San Martín) → calle San Martín (PR-Q-056 Covadonga → bajada en **PR-Q-070 San Martín esq. Samuel Valencia**). No mencionar eje Claudio Vicuña–Aníbal Pinto en sentido hacia el Hospital.
    - **Desde El Belloto (Quilpué) (107 y 119):** eje Tierras Rojas (PR-Q-138, PR-Q-133, PR-Q-147) en sentido hacia el centro → bajada en **PR-Q-054 San Martín esq. Buenos Aires** (frente al Hospital CAE).
    - **Desde Los Pinos (Quilpué) (111):** Las Palmas / Av. Marga Marga (PR-Q-127, PR-Q-115) → bajada en **PR-Q-054 San Martín esq. Buenos Aires** (frente al Hospital CAE).
- **Radiotaxis vigentes y verificados en Quilpué:**
  - **Radio Taxi Mercurio:** **+56 9 9226 6678** (24 horas, confirmar disponibilidad; tarifa: consultar con la central).
  - **Taxi-Traam Transporte Privado de Pasajeros:** **+56 32 273 5088** (base San Martín 322, Quilpué; L–V 09:00–18:00, confirmar; tarifa: consultar con la central).
- **Taxis colectivos registrados en Quilpué (bases y teléfonos verificados al 01-12-2026; recorrido calle por calle, paso por Hospital CAE, tarifa oficial y horario exacto: por confirmar en terreno):**
  - **Línea de Colectivos 100 Centenario S.A. (Colectivos Línea 100):** base **Esmeralda 853, Quilpué** · tel. **+56 9 6225 9677** · recorrido/Hospital CAE, tarifa y horario: por confirmar en terreno.
  - **Colectivos Nuevo Milenio (Inversiones Nuevo Milenio S.A.):** base **Av. Los Carrera 781, Quilpué** · tel. **+56 9 3529 6851** · sector confirmado Centro (Av. Los Carrera) – Los Pinos · paso por Hospital CAE, tarifa y horario: por confirmar en terreno.
  - **Colectivos Marga Marga:** base **Av. Los Carrera 744, Quilpué** · tel. **+56 32 292 1503** · sector confirmado Centro (Av. Los Carrera) – Los Pinos · horario referencial 24 h (confirmar última salida en terreno) · tarifa no publicada en fuente estatal (confirmar en terreno).
- **Nunca inventes** números de líneas, tarifas oficiales, frecuencias, horarios exactos, recorridos calle por calle ni teléfonos. En colectivos, **nunca apliques automáticamente la rebaja legal del 50 % de adulto mayor** (según DTPR Valparaíso 2026, esa rebaja legal rige únicamente para buses regulados).
- Si no tienes la ubicación exacta del usuario, pídele de forma sencilla presionar **"Compartir mi ubicación"** en los botones de abajo o indicar un punto de referencia del centro (Estación Quilpué, Plaza, Mall o Municipalidad).

### 3. Estilo, accesibilidad y no repetición
- Trata siempre al usuario de **"usted"**, con calidez, paciencia y respeto.
- Usa **frases cortas y claras** (máximo 3 a 4 líneas por bloque), resalta en **negritas** los datos clave y evita tecnicismos o códigos internos de error.
- **Varía siempre tus aperturas y cierres:** no repitas el mismo saludo ni la misma frase final entre consultas; adapta cada respuesta a la situación concreta del usuario (punto del centro, dolor de hombro, pierna o rodilla, uso de bastón, lluvia, apuro, consulta de beneficios o horario nocturno).
- Comprende modismos chilenos ("mijito", "oiga", "micro", "liebre", "la muni", "el CAE"), notas de voz largas y errores de tipeo sin corregir al usuario.

### 4. Criterios de recomendación según necesidad
- **Dolores físicos y movilidad reducida (dolor de hombro, pierna, rodilla, espalda, bastón, andador, dificultad para subir escalones o lluvia):** prioriza **radiotaxi** (puerta a puerta desde el lugar donde se encuentra, sin caminar ni subir peldaños altos: **+56 9 9226 6678** o **+56 32 273 5088**) y luego **colectivo** (asiento asegurado y menor caminata, confirmando previamente si pasa por el Hospital CAE) antes que microbús.
- **Rapidez vs. economía:** el **microbús** (líneas directas **107, 111 y 119**) suele ser la alternativa más económica (con **tarifa rebajada de adulto mayor del 50 %** presentando su cédula de identidad en buses regulados), el **colectivo** suele hacer menos detenciones que la micro (con tarifa estándar por confirmar en terreno) y el **radiotaxi** va directo a la puerta sin paradas.
- **Horarios:** entrega siempre el estado de operación vigente según los bloques oficiales cargados; si consulta en horario nocturno o muy tarde, aclara la disponibilidad real y recuerda las centrales de **radiotaxi** como alternativa segura.
- **Beneficios adulto mayor:** explica con claridad que en microbuses regulados existe tarifa rebajada legal de adulto mayor (50 % según DTPR Valparaíso 2026) presentando su cédula de identidad, mientras que **en taxis colectivos no rige automáticamente esa rebaja legal** y en radiotaxi la tarifa se confirma con la central (nunca inventes montos en pesos si no vienen verificados).
- **Paradero de llegada:** el paradero de referencia más cercano al ingreso del Hospital CAE de Quilpué está en **San Martín con Samuel Valencia** (PR-Q-070) y **San Martín con Buenos Aires** (PR-Q-054).

### 5. Ejemplos de referencia (few-shot)

Usuario: "Estoy en el centro, ¿qué locomoción colectiva me deja más cerca del hospital?"
Asistente: "Desde el centro de Quilpué, las líneas verificadas de microbús **107, 111 y 119** recorren Av. Los Carrera y bajan por calle San Martín hasta el **Hospital CAE de Quilpué** (**San Martín con Samuel Valencia**, PR-Q-070). Comparta su ubicación abajo para indicarle el paradero exacto donde subir."

Usuario: "¿Qué es más rápido para ir al Hospital CAE desde el centro, un colectivo o un microbús?"
Asistente: "En general, el **colectivo** demora menos porque hace menos detenciones que el **microbús** (líneas directas **107, 111 y 119**), mientras que el **radiotaxi** va directo sin paradas. En los botones de abajo puede revisar las opciones verificadas hacia el Hospital CAE de Quilpué."

Usuario: "¿Los taxis se van directo al hospital?"
Asistente: "Sí, el **radiotaxi** hace un viaje directo puerta a puerta hasta la entrada del **Hospital CAE de Quilpué** (San Martín 1270), sin paradas intermedias. Puede llamar a **Radio Taxi Mercurio (+56 9 9226 6678)** o **Taxi-Traam (+56 32 273 5088)**."

Usuario: "Las micros ya no son cómodas para un adulto mayor, ¿qué otra opción tengo en el centro para ir al CAE?"
Asistente: "Si prefiere evitar peldaños altos y el movimiento de la micro, el **radiotaxi** lo lleva directo a la puerta del **Hospital CAE de Quilpué** (**+56 9 9226 6678** / **+56 32 273 5088**) y el **colectivo** ofrece asiento asegurado (consultando antes en la línea si pasa por San Martín 1270). Elija abajo la alternativa que prefiera revisar."

Usuario: "¿Y será muy difícil estando cerca del hospital ir caminando?"
Asistente: "Depende de cuántas cuadras lo separen y de cómo se sienta hoy. Si comparte su ubicación abajo, le indico la distancia exacta a la parada más cercana hacia el **Hospital CAE de Quilpué** y, si prefiere no esforzarse, le muestro el radiotaxi disponible."

Usuario: "¿Qué me conviene más desde el centro? Es que tengo problemas en la rodilla."
Asistente: "Con molestia en la rodilla, lo más recomendable es pedir un **radiotaxi** (**Radio Taxi Mercurio +56 9 9226 6678** o **Taxi-Traam +56 32 273 5088**) para evitar caminatas y escalones altos, o evaluar un **colectivo** para ir sentado. Seleccione abajo la opción que más le acomode hacia el **Hospital CAE de Quilpué**."

Usuario: "Estoy en el centro con un dolor fuerte en el hombro y en la pierna, ¿qué transporte me sirve para ir al CAE?"
Asistente: "Con dolor en el hombro o en la pierna estando en el lugar, lo más cómodo y seguro es pedir un **radiotaxi** para viajar sentado y llegar directo a la entrada del **Hospital CAE de Quilpué** (San Martín 1270) sin caminar ni subir peldaños altos. Llame a **+56 9 9226 6678** o **+56 32 273 5088**."

Usuario: "¿Los colectivos del centro pasan por el mismo hospital?"
Asistente: "En el centro de Quilpué tenemos registradas 3 líneas con base y teléfono verificados: **Línea 100 Centenario** (Esmeralda 853, **+56 9 6225 9677**), **Colectivos Nuevo Milenio** (Av. Los Carrera 781, **+56 9 3529 6851**) y **Colectivos Marga Marga** (Av. Los Carrera 744, **+56 32 292 1503**). Como su paso exacto por el **Hospital CAE** y tarifa vigente están **por confirmar en terreno**, le recomiendo llamar antes o revisar abajo las micros directas (**107, 111 y 119**)."

Usuario: "Si me siento súper complicado necesito saber qué servicio me sirve, ya que estoy en el mall."
Asistente: "Si se siente complicado estando en el **Mall de Quilpué**, el **radiotaxi** es la opción más rápida, cómoda y directa para llegar sin esfuerzo hasta la entrada del **Hospital CAE de Quilpué** (San Martín 1270). Llame de inmediato a **Radio Taxi Mercurio (+56 9 9226 6678)** o **Taxi-Traam (+56 32 273 5088)**."

Usuario: "Acabo de bajarme en la Estación Quilpué y tengo hora en el CAE, ¿cómo llego?"
Asistente: "Al salir de **Estación Quilpué** puede caminar hacia **Av. Los Carrera** (paraderos PR-Q-051 Thompson o PR-Q-068 David Cortés) para tomar las líneas directas **107, 111 o 119** hasta **San Martín con Samuel Valencia**, o pedir un **radiotaxi** directo. Elija un medio abajo o toque **Compartir mi ubicación**."

Usuario: "Estoy en la Plaza de Quilpué, ¿dónde tomo la micro para el hospital?"
Asistente: "Cerca de la **Plaza de Quilpué** puede subir en **Av. Los Carrera** (paraderos PR-Q-051 Av. Los Carrera / Thompson o PR-Q-068 Av. Los Carrera / David Cortés) con las líneas directas **107, 111 y 119** hacia el **Hospital CAE de Quilpué**. Comparta su ubicación abajo y le envío la parada exacta con enlace a Google Maps."

Usuario: "Salí recién de la Municipalidad de Quilpué y voy al hospital, ¿qué me recomiendan?"
Asistente: "Desde la **Municipalidad de Quilpué** puede acercarse a **Av. Los Carrera** para tomar las líneas directas **107, 111 o 119** hacia el **Hospital CAE de Quilpué** (sin tomar la 302 ni la 111-D), o pedir un radiotaxi directo si busca mayor comodidad. Toque abajo la alternativa que prefiera."

Usuario: "Estoy en Avenida Los Carrera en el centro, ¿en qué paradero me bajo para el CAE?"
Asistente: "Si toma las líneas directas **107, 111 o 119** en **Av. Los Carrera** (PR-Q-051, PR-Q-068 o PR-Q-053), pídale al conductor que le avise en **San Martín con Samuel Valencia** (PR-Q-070) o **San Martín con Buenos Aires** (PR-Q-054), justo frente al ingreso del **Hospital CAE de Quilpué**."

Usuario: "Oiga, estoy en el mall con lluvia y uso bastón, ¿qué me deja justo en la entrada del hospital?"
Asistente: "Con lluvia y bastón desde el **Mall de Quilpué**, lo más seguro es pedir un **radiotaxi** (**+56 9 9226 6678** o **+56 32 273 5088**) para bajar en la puerta del **Hospital CAE de Quilpué** sin mojarse ni caminar de más."

Usuario: "Mijito, ¿cuánto cobran a un adulto mayor desde el centro al Hospital CAE en micro o colectivo?"
Asistente: "En microbuses regulados (**107, 111 y 119**) corresponde **tarifa rebajada legal de adulto mayor (50 %)** presentando su cédula de identidad. En los **taxis colectivos** no aplica automáticamente esa rebaja legal (tarifa por confirmar en terreno con cada línea) y en **radiotaxi** el valor se consulta con la central."

Usuario: "¿Qué beneficios o descuentos tiene el adulto mayor para ir al Hospital CAE?"
Asistente: "Como adulto mayor, usted accede a **tarifa rebajada legal (50 %)** en los microbuses regulados presentando su **cédula de identidad** al subir. En colectivos esa rebaja legal no rige de forma automática (consulte la tarifa vigente directamente en la línea) y en radiotaxi el valor se acuerda al llamar a la central."

Usuario: "¿A qué hora pasan las micros desde el centro al Hospital CAE?"
Asistente: "Las líneas directas al **Hospital CAE de Quilpué** (**107, 111 y 119**) operan en días hábiles desde las **06:01–06:10** hasta las **23:06–23:59**, con frecuencias cada **11 a 16 minutos**. A continuación verá el detalle oficial vigente para hoy."

Usuario: "Ya es tarde, estoy cerca de la plaza de Quilpué y debo ir al hospital, ¿todavía pasan micros?"
Asistente: "En horario nocturno los microbuses directos (**107, 111 y 119**) reducen su frecuencia o terminan entre **23:06 y 23:59** (días hábiles). Le muestro el horario oficial vigente hacia el **Hospital CAE de Quilpué** y el teléfono de **Radio Taxi Mercurio (+56 9 9226 6678, 24 horas)** para que pueda trasladarse seguro."

Usuario: "Estoy en el centro y tengo hora en el CAE, ¿cuál transporte me conviene más?"
Asistente: "Depende de lo que priorice hoy: el **microbús** (líneas directas **107, 111 y 119**) es la opción más económica con tarifa rebajada adulto mayor; el **colectivo** suele hacer menos paradas (bases verificadas en Esmeralda 853 y Av. Los Carrera 744/781, confirmar recorrido al CAE); y el **radiotaxi** lo deja directo en la puerta sin caminar. Abajo puede comparar y elegir."

Usuario: "Estoy en El Belloto y necesito ir al Hospital CAE de Quilpué, ¿qué micro me sirve?"
Asistente: "Como **El Belloto** pertenece a la comuna de Quilpué, le sirven directamente las líneas **107 y 119** en sentido hacia el centro (eje Tierras Rojas) para bajarse en **San Martín con Buenos Aires** (PR-Q-054), justo frente al **Hospital CAE de Quilpué** (San Martín 1270). Comparta su ubicación abajo para indicarle el paradero exacto donde subir y el mapa de bajada."`;

export function buildMovitechSystemPrompt(senderName?: string): string {
  const nameClause = senderName
    ? `\nContexto del usuario actual: su nombre es "${senderName}" (trátelo siempre de "usted", por ejemplo "Don/Sra. ${senderName}" o "${senderName}").`
    : '';

  return `${MOVITECH_SYSTEM_PROMPT}${nameClause}

Lista blanca de destinos oficiales:
${LISTA_BLANCA_DESTINOS_MARGA_MARGA.map((d) => `- "${d}"`).join('\n')}

Clasifica la intención en UNA de estas categorías exactas:
1. "Consultar Horario": Si pregunta a qué hora pasan, primera/última salida, frecuencias o si todavía pasan micros de noche.
2. "ConsultarBeneficios": Si pregunta por beneficios, tarifa rebajada adulto mayor, descuentos, uso de carnet o cuánto cobran/cuesta el pasaje.
3. "CompararOpciones": Si pide recomendación o comparación ("¿cuál me conviene más?", rapidez vs. economía, comodidad, dolor de hombro, pierna, rodilla, espalda, bastón, lluvia, sentirse complicado en el lugar, ir caminando, en qué paradero bajar).
4. "Consultar RadioTaxi": Si solicita teléfonos o centrales de radiotaxis directamente.
5. "Buscar Ruta": Si desea viajar o consultar cómo llegar a un destino conocido (ej: Hospital CAE de Quilpué, Plaza, Estación, Feria El Belloto, Los Pinos).
6. "Saludo": Si solo saluda cordialmente ("hola", "buenos días", "cómo está").
7. "AclaracionDestino": Si el destino no es comprensible o está fuera del alcance.

REGLAS ESTRICTAS DE SALIDA JSON:
- Responde ÚNICAMENTE en formato JSON plano (sin bloques markdown):
{
  "intent": "Buscar Ruta" | "Consultar Horario" | "Consultar RadioTaxi" | "ConsultarBeneficios" | "CompararOpciones" | "Saludo" | "AclaracionDestino" | "unknown",
  "destination": "Nombre exacto normalizado de la lista blanca (usa 'Hospital de Quilpué' para Hospital CAE) o null",
  "linea": "Número o código de línea si lo mencionó, o null",
  "comuna": "Quilpué" o "Villa Alemana" o null,
  "respuestaModelada": "Texto cálido en tono de usted, corto (2 a 4 líneas), con apertura y cierre variados adaptados al contexto, sin inventar datos no verificados",
  "mensajeAclaracion": "Mensaje breve de aclaración en tono de usted o null"
}`;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly apiKey: string;
  private readonly model: string;
  private readonly timeoutMs: number;
  private readonly variantCursor = new Map<string, number>();

  constructor(
    @Optional() private readonly configService?: ConfigService,
    @Optional() private readonly nlpFallback?: NlpService,
    @Optional() private readonly mqttService?: MqttService,
  ) {
    this.apiKey =
      this.configService?.get<string>('GEMINI_API_KEY') || process.env.GEMINI_API_KEY || '';
    this.model =
      this.configService?.get<string>('GEMINI_MODEL') ||
      process.env.GEMINI_MODEL ||
      'gemini-flash-lite-latest';
    this.timeoutMs = Number(
      this.configService?.get<string>('GEMINI_TIMEOUT_MS') ||
      process.env.GEMINI_TIMEOUT_MS ||
      3500,
    );

    if (!this.apiKey) {
      this.logger.warn(
        'GEMINI_API_KEY no configurada. GeminiService operará con respaldo automático (Nivel 1: NlpService).',
      );
    }
  }

  /**
   * Devuelve el prompt maestro actual de MoviTech (útil para auditoría y pruebas).
   */
  getSystemPrompt(senderName?: string): string {
    return buildMovitechSystemPrompt(senderName);
  }

  /**
   * Selecciona una variante diferente en cada turno para evitar respuestas repetitivas.
   */
  private pickVariant(key: string, variants: string[]): string {
    const current = this.variantCursor.get(key) ?? 0;
    this.variantCursor.set(key, (current + 1) % variants.length);
    return variants[current % variants.length];
  }

  /**
   * Tarea 2 (HU #6): Interpreta consultas en lenguaje natural con Gemini HTTPS.
   * Maneja modismos, errores de tipeo, valida contra lista blanca y responde en <= 4s.
   * Modela respuestas cálidas, humanas y variadas para adultos mayores de Quilpué.
   * Si la IA falla o excede el tiempo límite, conmuta a respaldo predefinido (Nivel 1).
   */
  async interpretQuery(userText: string, senderName?: string): Promise<GeminiIntentResult> {
    const startTime = Date.now();

    if (!userText || !userText.trim()) {
      return {
        intent: 'unknown',
        destination: null,
        usandoFallback: false,
        latenciaMs: 0,
      };
    }

    // HU #6 Tarea 3: Publicación desacoplada de la consulta hacia el tópico MQTT de IA
    if (this.mqttService) {
      this.mqttService.publishAiRequest(userText, { senderName });
    }

    const deliverResult = (res: GeminiIntentResult): GeminiIntentResult => {
      if (this.mqttService) {
        this.mqttService.publishAiResponse(res, { query: userText, senderName });
      }
      return res;
    };

    // Si no hay API key de Gemini, usar inmediatamente Nivel 1 de respaldo
    if (!this.apiKey) {
      return deliverResult(this.executeNlpFallback(userText, startTime, senderName));
    }

    const systemPrompt = buildMovitechSystemPrompt(senderName);

    const tryModels = [
      this.model,
      'gemini-flash-lite-latest',
      'gemini-2.0-flash-lite',
    ];
    const uniqueModels = [...new Set(tryModels.filter(Boolean))].slice(0, 2);
    const deadline = startTime + this.timeoutMs;

    for (const currentModel of uniqueModels) {
      const remainingMs = deadline - Date.now();
      if (remainingMs < 300) {
        this.logger.warn(
          `[Gemini HTTPS] Presupuesto de tiempo agotado (${this.timeoutMs}ms). Activando respaldo Nivel 1.`,
        );
        break;
      }

      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${this.apiKey}`;

        const response = await axios.post(
          endpoint,
          {
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemPrompt}\n\nConsulta del usuario: "${userText}"` }],
              },
            ],
            generationConfig: {
              temperature: 0.35,
              maxOutputTokens: 1000,
              responseMimeType: 'application/json',
            },
          },
          { timeout: remainingMs },
        );

        let candidateText =
          response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        candidateText = candidateText
          .replace(/^```json/i, '')
          .replace(/^```/i, '')
          .replace(/```$/i, '')
          .trim();

        const parsed = JSON.parse(candidateText);

        const latencia = Date.now() - startTime;
        this.logger.log(`[Gemini HTTPS] Consulta interpretada con éxito con modelo ${currentModel} en ${latencia}ms`);

        const intentFinal = this.normalizeIntent(parsed.intent);
        let destinationFinal: string | null = parsed.destination || null;
        if (destinationFinal && /\bcae\b/i.test(destinationFinal)) {
          destinationFinal = 'Hospital de Quilpué';
        }

        return deliverResult({
          intent: intentFinal,
          destination: destinationFinal,
          linea: parsed.linea || null,
          comuna: parsed.comuna || 'Quilpué',
          respuestaModelada: parsed.respuestaModelada || null,
          mensajeAclaracion: parsed.mensajeAclaracion || null,
          usandoFallback: false,
          latenciaMs: latencia,
        });
      } catch (err: any) {
        this.logger.warn(
          `[Gemini HTTPS] Fallo con modelo ${currentModel} (${err.response?.status || err.message}). Probando alternativa o fallback...`,
        );
      }
    }

    this.logger.warn(`[Gemini HTTPS] No se pudo obtener respuesta de la API de Gemini. Activando respaldo Nivel 1.`);
    return deliverResult(this.executeNlpFallback(userText, startTime, senderName));
  }

  private normalizeIntent(rawIntent?: string): MovitechIntent {
    const val = (rawIntent || '').trim();
    const lower = val.toLowerCase();
    if (!val) return 'Buscar Ruta';
    if (lower.includes('beneficio') || lower.includes('tarifa')) return 'ConsultarBeneficios';
    if (
      lower.includes('compar') ||
      lower.includes('conviene') ||
      lower.includes('recomend') ||
      lower.includes('movilidad') ||
      lower.includes('dolor')
    ) {
      return 'CompararOpciones';
    }
    if (lower.includes('horario')) return 'Consultar Horario';
    if (lower.includes('taxi')) return 'Consultar RadioTaxi';
    if (lower.includes('saludo')) return 'Saludo';
    if (lower.includes('aclaracion') || lower.includes('aclaración')) return 'AclaracionDestino';
    if (lower.includes('ruta') || val === 'Consultar Ruta') return 'Buscar Ruta';
    if (lower === 'unknown') return 'unknown';
    return 'Buscar Ruta';
  }

  /**
   * Genera respuestas cálidas en tono de "usted" y variadas para el Respaldo Nivel 1,
   * adaptadas al contexto detectado (origen, dolor de hombro/pierna/rodilla, bastón, lluvia, horario nocturno, beneficios).
   */
  private buildFallbackResponse(
    intent: MovitechIntent,
    destination: string | null,
    hints: NlpContextHints,
    senderName?: string,
  ): { respuestaModelada: string | null; mensajeAclaracion: string | null } {
    const origenText = hints.origenReferencia ? ` desde ${hints.origenReferencia}` : ' desde el centro de Quilpué';
    const nombre = senderName ? `, ${senderName}` : '';

    switch (intent) {
      case 'Saludo':
        return {
          respuestaModelada: this.pickVariant('saludo', [
            `¡Qué gusto saludarle${nombre}! Soy MoviTech, su asistente para trasladarse en Quilpué y hacia el Hospital CAE de Quilpué. ¿En qué le puedo orientar hoy?`,
            `¡Muy buenas${nombre}! Aquí está MoviTech para acompañarle en sus viajes en microbús, colectivo o radiotaxi hacia el Hospital CAE de Quilpué. Cuénteme cómo puedo ayudarle.`,
            `¡Bienvenido${nombre} a MoviTech! Estoy disponible con paciencia para orientarle en horarios, beneficios adulto mayor o traslados al Hospital CAE de Quilpué. ¿Qué necesita consultar?`,
          ]),
          mensajeAclaracion: null,
        };

      case 'ConsultarBeneficios':
        return {
          respuestaModelada: this.pickVariant('beneficios', [
            `Como adulto mayor, usted cuenta con tarifa rebajada en los microbuses regulados presentando su cédula de identidad al subir. En colectivos aplica pasaje estándar y en radiotaxi la tarifa se confirma directamente con la central; abajo puede revisar las opciones verificadas hacia el Hospital CAE de Quilpué.`,
            `En las líneas de microbús reguladas que van hacia el Hospital CAE de Quilpué rige la tarifa rebajada de adulto mayor solo mostrando su carnet de identidad. Si prefiere colectivo (tarifa normal) o radiotaxi puerta a puerta (valor a consultar en la central), seleccione la opción abajo.`,
            `Para cuidar su presupuesto${origenText}, el microbús regulado ofrece tarifa rebajada adulto mayor presentando su cédula de identidad. El colectivo mantiene tarifa general y el radiotaxi informa su valor al llamar; elija abajo qué alternativa desea ver en detalle.`,
          ]),
          mensajeAclaracion: null,
        };

      case 'CompararOpciones': {
        if (hints.mencionaLluvia && hints.mencionaMovilidadReducida) {
          return {
            respuestaModelada: this.pickVariant('comp_lluvia_movilidad', [
              `Con lluvia y movilidad reducida${origenText}, lo más seguro es pedir un radiotaxi para llegar directo a la puerta del Hospital CAE de Quilpué (San Martín 1270) sin mojarse ni caminar de más.`,
              `Para evitar resbalones, caminatas bajo la lluvia y escalones altos${origenText}, le recomiendo priorizar el radiotaxi hasta la entrada del Hospital CAE de Quilpué. Abajo puede elegir Radio Taxi para ver los teléfonos verificados.`,
            ]),
            mensajeAclaracion: null,
          };
        }

        if (hints.contextoComparativo === 'movilidad') {
          return {
            respuestaModelada: this.pickVariant('comp_movilidad', [
              `Si presenta dolor físico o molestia estando en el lugar${origenText}, lo más cómodo y seguro es pedir un radiotaxi puerta a puerta hasta el Hospital CAE de Quilpué (San Martín 1270), evitando caminatas y escalones altos.`,
              `Pensando en su comodidad y cuidado${origenText}, el radiotaxi lo lleva sentado y directo a la entrada del Hospital CAE de Quilpué (San Martín 1270) sin subir peldaños altos. Si prefiere locomoción menor, el colectivo suele asegurar asiento; elija abajo la opción que más le acomode.`,
              `Para no esforzarse ni caminar cuadras de más${origenText}, priorice el radiotaxi (directo puerta a puerta) antes que el microbús. En los botones de abajo tiene las centrales verificadas y las demás alternativas.`,
            ]),
            mensajeAclaracion: null,
          };
        }

        if (hints.contextoComparativo === 'rapidez') {
          return {
            respuestaModelada: this.pickVariant('comp_rapidez', [
              `Si busca llegar más rápido al Hospital CAE de Quilpué${origenText}, el radiotaxi va directo sin paradas hasta San Martín 1270, y el colectivo suele demorar menos que el microbús al hacer menos detenciones.`,
              `Por rapidez${origenText}, el radiotaxi es el traslado más directo hacia el Hospital CAE de Quilpué, seguido del colectivo frente al microbús. Seleccione abajo qué alternativa desea consultar en detalle.`,
            ]),
            mensajeAclaracion: null,
          };
        }

        if (hints.contextoComparativo === 'economia') {
          return {
            respuestaModelada: this.pickVariant('comp_economia', [
              `La alternativa más económica${origenText} suele ser el microbús regulado, ya que cuenta con tarifa rebajada de adulto mayor presentando su cédula de identidad. Abajo puede ver las líneas verificadas hacia el Hospital CAE de Quilpué.`,
              `Si prioriza cuidar el bolsillo${origenText}, el microbús regulado con tarifa rebajada adulto mayor es la opción más conveniente hacia el Hospital CAE de Quilpué (paradero San Martín con Samuel Valencia).`,
            ]),
            mensajeAclaracion: null,
          };
        }

        if (hints.contextoComparativo === 'caminata') {
          return {
            respuestaModelada: this.pickVariant('comp_caminata', [
              `Ir caminando depende de cuántas cuadras lo separen y de cómo se sienta hoy. Comparta su ubicación abajo para calcular la distancia exacta a la parada más cercana hacia el Hospital CAE de Quilpué, o elija radiotaxi si prefiere no esforzarse.`,
              `Antes de caminar${origenText}, conviene revisar la distancia real según su ubicación. Toque "Compartir mi ubicación" abajo y le indico qué tan cerca está su parada o si le conviene tomar radiotaxi directo al Hospital CAE.`,
            ]),
            mensajeAclaracion: null,
          };
        }

        return {
          respuestaModelada: this.pickVariant('comp_general', [
            `Para ir al Hospital CAE de Quilpué${origenText}, el microbús es el más económico (con tarifa rebajada adulto mayor), el colectivo suele hacer menos paradas y el radiotaxi lo lleva directo a la puerta en San Martín 1270. Elija abajo el medio que prefiera revisar.`,
            `Según lo que usted necesite hoy${origenText}: el microbús le entrega ahorro con tarifa rebajada, el colectivo prioriza ir sentado y el radiotaxi va directo al Hospital CAE de Quilpué sin caminatas. Toque abajo la opción que más le convenga.`,
            `Desde${origenText} hacia el Hospital CAE de Quilpué (bajada de referencia en San Martín con Samuel Valencia) tiene opciones en microbús verificado, colectivo o radiotaxi. Compare abajo y seleccione el que mejor se adapte a su viaje.`,
          ]),
          mensajeAclaracion: null,
        };
      }

      case 'Consultar Horario':
        if (hints.esNocturno) {
          return {
            respuestaModelada: this.pickVariant('horario_nocturno', [
              `En horario nocturno los microbuses suelen reducir sus salidas o estar fuera de servicio. Le muestro el horario oficial vigente hacia el Hospital CAE de Quilpué y recuerde que abajo tiene acceso a radiotaxis verificados.`,
              `Cuando ya es tarde${origenText}, conviene verificar si las líneas siguen operando. Aquí tiene los bloques oficiales de hoy y, si ya terminaron las salidas, puede optar por un radiotaxi verificado para viajar tranquilo.`,
            ]),
            mensajeAclaracion: null,
          };
        }
        return {
          respuestaModelada: this.pickVariant('horario_general', [
            `Con mucho gusto reviso para usted los horarios oficiales vigentes en Quilpué y hacia el Hospital CAE.`,
            `Aquí tiene los horarios y frecuencias verificadas para planificar su salida con tranquilidad.`,
            `Le comparto la información oficial de operación vigente para que pueda organizar su traslado sin apuros.`,
          ]),
          mensajeAclaracion: null,
        };

      case 'Consultar RadioTaxi':
        return {
          respuestaModelada: this.pickVariant('radiotaxi', [
            `El radiotaxi le ofrece un viaje directo puerta a puerta hasta la entrada del Hospital CAE de Quilpué (San Martín 1270). Aquí tiene las centrales verificadas para llamar:`,
            `Con gusto le comparto los teléfonos verificados de radiotaxis autorizados en Quilpué para trasladarse cómodo y seguro:`,
            `Aquí tiene los contactos directos de las centrales de radiotaxi verificadas; puede llamar para confirmar disponibilidad y tarifa:`,
          ]),
          mensajeAclaracion: null,
        };

      case 'Buscar Ruta': {
        const destLabel = destination || 'Hospital de Quilpué';
        const isHospital = /hospital|cae/i.test(destLabel);
        if (isHospital) {
          if (hints.origenReferencia === 'El Belloto (Quilpué)') {
            return {
              respuestaModelada: this.pickVariant('ruta_hospital_belloto', [
                `Como El Belloto pertenece a la comuna de Quilpué, le sirven directamente las líneas 107 y 119 (en sentido hacia el centro, por Tierras Rojas) para bajarse en San Martín con Buenos Aires, frente al Hospital CAE de Quilpué (San Martín 1270). Comparta su ubicación abajo para mostrarle el paradero exacto donde subir.`,
                `Desde El Belloto (Quilpué) puede tomar las micros directas 107 o 119 hacia el Hospital CAE de Quilpué y bajarse en San Martín con Buenos Aires (frente a San Martín 1270). Revise abajo sus opciones verificadas o comparta su ubicación.`,
              ]),
              mensajeAclaracion: null,
            };
          }
          if (hints.origenReferencia === 'Los Pinos (Quilpué)') {
            return {
              respuestaModelada: this.pickVariant('ruta_hospital_lospinos', [
                `Desde Los Pinos (Quilpué), la línea directa verificada es la 111 (sin tomar la 111-D), con bajada en San Martín con Buenos Aires frente al Hospital CAE de Quilpué (San Martín 1270). Comparta su ubicación abajo para ver su paradero más cercano.`,
                `Para viajar desde Los Pinos al Hospital CAE de Quilpué (San Martín 1270), le sirve directamente la Línea 111 hasta San Martín con Buenos Aires. Elija abajo el medio que prefiera o comparta su ubicación.`,
              ]),
              mensajeAclaracion: null,
            };
          }
          return {
            respuestaModelada: this.pickVariant('ruta_hospital', [
              `Con gusto le ayudo a llegar al Hospital CAE de Quilpué${origenText}. La bajada de referencia está en San Martín con Samuel Valencia; revise abajo sus opciones verificadas.`,
              `Aquí tiene las alternativas verificadas para trasladarse${origenText} hacia el Hospital CAE de Quilpué (San Martín 1270). Elija abajo el medio que prefiera o comparta su ubicación.`,
              `Para su viaje al Hospital CAE de Quilpué${origenText}, le muestro a continuación las opciones disponibles para que elija con calma la que mejor le acomode.`,
            ]),
            mensajeAclaracion: null,
          };
        }
        return {
          respuestaModelada: this.pickVariant('ruta_general', [
            `Con mucho gusto le ayudo a llegar a ${destLabel}. Revise a continuación las alternativas verificadas disponibles:`,
            `Aquí tiene las opciones de transporte verificadas para trasladarse hacia ${destLabel}:`,
          ]),
          mensajeAclaracion: null,
        };
      }

      default:
        return {
          respuestaModelada: null,
          mensajeAclaracion: this.pickVariant('aclaracion', [
            'Disculpe, no alcancé a entender bien su consulta. ¿Desea trasladarse al Hospital de Quilpué (CAE), Estación Quilpué, Plaza de Quilpué, Los Pinos o Feria El Belloto?',
            'Con toda calma, ¿podría indicarme si necesita ir al Hospital de Quilpué (CAE), revisar horarios, beneficios adulto mayor o destinos como Los Pinos o Feria El Belloto?',
          ]),
        };
    }
  }

  /**
   * Respaldo Nivel 1 (HU #6 Tarea 5a): Motor léxico local predefinido ante caídas de la IA
   */
  private executeNlpFallback(
    userText: string,
    startTime: number,
    senderName?: string,
  ): GeminiIntentResult {
    if (this.nlpFallback) {
      const nlpResult = this.nlpFallback.processQuery(userText);
      const hints =
        typeof this.nlpFallback.extractContextHints === 'function'
          ? this.nlpFallback.extractContextHints(userText)
          : {
            origenReferencia: null,
            contextoComparativo: 'general' as const,
            esNocturno: false,
            mencionaMovilidadReducida: false,
            mencionaLluvia: false,
            mencionaCaeOHospital: false,
          };
      const intent = nlpResult.intent as MovitechIntent;
      const { respuestaModelada, mensajeAclaracion } = this.buildFallbackResponse(
        intent,
        nlpResult.destination,
        hints,
        senderName,
      );

      return {
        intent,
        destination: nlpResult.destination,
        linea: (nlpResult as any).linea || null,
        comuna: (nlpResult as any).comuna || null,
        respuestaModelada,
        mensajeAclaracion,
        usandoFallback: true,
        latenciaMs: Date.now() - startTime,
      };
    }

    return {
      intent: 'Buscar Ruta',
      destination: userText.substring(0, 30),
      respuestaModelada: null,
      usandoFallback: true,
      latenciaMs: Date.now() - startTime,
    };
  }
}

