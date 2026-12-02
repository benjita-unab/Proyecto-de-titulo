import { Injectable } from '@nestjs/common';

export type ContextoComparativo =
  | 'movilidad'
  | 'rapidez'
  | 'economia'
  | 'caminata'
  | 'general';

export interface NlpContextHints {
  origenReferencia: string | null;
  contextoComparativo: ContextoComparativo;
  esNocturno: boolean;
  mencionaMovilidadReducida: boolean;
  mencionaLluvia: boolean;
  mencionaCaeOHospital: boolean;
}

@Injectable()
export class NlpService {
  /**
   * Extrae pistas contextuales (punto de referencia del centro, horario nocturno,
   * movilidad reducida, lluvia, tipo de comparación) para personalizar y variar
   * respuestas sin alterar la firma de retorno de processQuery.
   */
  extractContextHints(text: string): NlpContextHints {
    const normalized = text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const mencionaCaeOHospital = /\b(?:cae|hospital|hora\s+medica|consultorio|examenes|medicamentos|remedios)\b/i.test(
      normalized,
    );

    let origenReferencia: string | null = null;
    if (
      /(?:estoy|me\s+encuentro|desde|salgo|en)\s+(?:el\s+)?(?:sector\s+)?belloto(?:\s+norte|\s+sur)?/i.test(
        normalized,
      ) ||
      (mencionaCaeOHospital && /\bbelloto\b/i.test(normalized))
    ) {
      origenReferencia = 'El Belloto (Quilpué)';
    } else if (
      /(?:estoy|me\s+encuentro|desde|salgo|en)\s+(?:el\s+sector\s+)?los\s+pinos/i.test(
        normalized,
      ) ||
      (mencionaCaeOHospital && /\blos\s+pinos\b/i.test(normalized))
    ) {
      origenReferencia = 'Los Pinos (Quilpué)';
    } else if (/estacion\s*(?:metro\s*)?quilpue|estacion/i.test(normalized)) {
      origenReferencia = 'Estación Quilpué';
    } else if (/mall\s*(?:de\s*)?quilpue|\bmall\b/i.test(normalized)) {
      origenReferencia = 'Mall de Quilpué';
    } else if (/municipalidad|la\s+muni|\bmuni\b/i.test(normalized)) {
      origenReferencia = 'Municipalidad de Quilpué';
    } else if (/plaza\s*(?:de\s*)?quilpue|plaza\s*vieja|plaza\s*irarr?azabal|la\s+plaza/i.test(normalized)) {
      origenReferencia = 'Plaza de Quilpué';
    } else if (/los\s+carrera|av\.?\s*los\s+carrera|avenida\s+los\s+carrera/i.test(normalized)) {
      origenReferencia = 'Av. Los Carrera';
    } else if (/en\s+el\s+centro|desde\s+el\s+centro|centro\s+de\s+quilpue/i.test(normalized)) {
      origenReferencia = 'Centro de Quilpué';
    }

    const mencionaLluvia = /\b(?:lluvia|lloviendo|mojarse|mojarme|temporal)\b/i.test(normalized);
    const mencionaMovilidadReducida =
      /\b(?:hombro|hombros|pierna|piernas|rodilla|rodillas|espalda|brazo|tobillo|cadera|dolor|dolores|me\s+duele|molestia|baston|andador|escalon|escalones|peldano|peldanos|movilidad\s+reducida|silla\s+de\s+ruedas|cuesta\s+caminar|me\s+cuesta\s+subir|no\s+son\s+comodas|incomod[oa]s?|super\s+complicad[oa]|complicad[oa]|me\s+siento\s+(?:muy\s+|super\s+)?(?:mal|complicad[oa]|cansad[oa]))\b/i.test(
        normalized,
      );

    let contextoComparativo: ContextoComparativo = 'general';
    if (mencionaMovilidadReducida || mencionaLluvia) {
      contextoComparativo = 'movilidad';
    } else if (/\b(?:caminando|a\s+pie|cuadras|caminar)\b/i.test(normalized)) {
      contextoComparativo = 'caminata';
    } else if (/\b(?:mas\s+rapido|rapido|apuro|apurado|apurada|directo|sin\s+paradas)\b/i.test(normalized)) {
      contextoComparativo = 'rapidez';
    } else if (/\b(?:mas\s+barato|barato|economico|economica|ahorrar)\b/i.test(normalized)) {
      contextoComparativo = 'economia';
    }

    const esNocturno =
      /\b(?:ya\s+es\s+tarde|es\s+tarde|de\s+noche|en\s+la\s+noche|nocturn[oa]|todavia\s+pasan|siguen\s+pasando|madrugada)\b/i.test(
        normalized,
      );

    return {
      origenReferencia,
      contextoComparativo,
      esNocturno,
      mencionaMovilidadReducida,
      mencionaLluvia,
      mencionaCaeOHospital,
    };
  }

  processQuery(text: string) {
    const cleanText = this.cleanText(text);
    const normalizedForIntents = text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    // Detectar si el usuario está pidiendo ruta hacia un destino
    // Si la frase tiene estructura de viaje (ej. "colectivo a...", "taxi para ir a...", "cómo llego a..."),
    // debe prevalecer la búsqueda de ruta y no la tarjeta de radiotaxi
    const isTravelIntent =
      /(?:como llego|como llegar|como ir|quiero ir|necesito ir|voy a|voy al|micro a|micro al|colectivo a|colectivo al|lleve|pasar por|hacia|para llegar)/i.test(
        text,
      );

    // 1. Detectar consulta de horarios (incluye horario nocturno y "todavía pasan micros")
    const isScheduleQuery =
      /horario|horarios|primera salida|primer bus|primera micro|ultima salida|última salida|ultimo bus|último bus|ultima micro|última micro|a que hora|a qué hora|hasta que hora|hasta qué hora|frecuencia|todavia pasan|todavía pasan|siguen pasando|ya es tarde|horario nocturno|cuando pasan|cuándo pasan/i.test(
        text,
      );

    if (isScheduleQuery) {
      // Verificar si especifica una línea particular (ej. "línea C02", "linea 108", "micro Q02", "linea 105-D", "linea 22")
      const lineaMatch = text.match(/\b(?:linea|línea|micro|recorrido)\s+([0-9]+[a-zA-Z0-9-]*(?:-[a-zA-Z0-9]+)?|[a-zA-Z][0-9]+(?:-[a-zA-Z0-9]+)?)\b/i);
      const linea = lineaMatch ? lineaMatch[1] : null;

      let comuna: string | null = null;
      if (/quilpu[eé]/i.test(text)) {
        comuna = 'Quilpué';
      } else if (/villa\s*alemana|alemana|pe[ñn]ablanca/i.test(text)) {
        comuna = 'Villa Alemana';
      }

      return {
        intent: 'Consultar Horario',
        destination: null,
        linea,
        comuna,
      };
    }

    // 2. Detectar consulta de beneficios / tarifa rebajada adulto mayor
    const isBenefitsQuery =
      /(?:beneficio|beneficios|tarifa rebajada|descuento|cuanto cobran|cuanto sale|cuanto cuesta|valor del pasaje|precio del pasaje|tarifa adulto mayor|pasaje adulto mayor|tercera edad|tarjeta adulto mayor|\btam\b|\bcarnet\b)/i.test(
        normalizedForIntents,
      );

    if (isBenefitsQuery) {
      let comuna: string | null = null;
      if (/quilpu[eé]/i.test(text)) {
        comuna = 'Quilpué';
      } else if (/villa\s*alemana|alemana|pe[ñn]ablanca/i.test(text)) {
        comuna = 'Villa Alemana';
      }

      return {
        intent: 'ConsultarBeneficios',
        destination: 'Hospital de Quilpué',
        comuna,
      };
    }

    // 3. Detectar consulta comparativa o dolores físicos / movilidad reducida en el lugar
    // (dolor de hombro, pierna, rodilla, espalda, bastón, lluvia, sentirse complicado, "¿cuál me conviene más?")
    const isComparisonQuery =
      /(?:me conviene|cual .*conviene|que .*conviene|que es mas rapido|mas rapido|mas barato|mas economico|no son comodas|que otra opcion|que servicio me sirve|hombro|hombros|pierna|piernas|rodilla|rodillas|espalda|cadera|dolor|dolores|me duele|super complicad[oa]|baston|andador|escalones|peldanos|movilidad reducida|lluvia|lloviendo|ir caminando|comparar|comparacion|micro o colectivo|colectivo o micro|taxi o colectivo|se van directo|pasan por el mismo hospital|que locomocion|que me recomiendan|que me deja|en que paradero me bajo)/i.test(
        normalizedForIntents,
      );

    if (isComparisonQuery) {
      const hints = this.extractContextHints(text);
      return {
        intent: 'CompararOpciones',
        destination: 'Hospital de Quilpué',
        comuna: 'Quilpué',
        contextoComparativo: hints.contextoComparativo,
      };
    }

    // 4. Detectar consulta directa de contactos o servicio de radio taxi (sin destino específico de viaje)
    const isTaxiQuery =
      !isTravelIntent &&
      /\b(?:taxi|taxis|radiotaxi|radiotaxis|radio taxi|radio taxis|central de taxi|centrales de taxi|pedir un taxi|llamar a un taxi|numero de taxi|número de taxi|numeros de radio taxi|números de radio taxi|telefono de taxi|teléfono de taxi)\b/i.test(
        text,
      );

    if (isTaxiQuery) {
      let comuna: string | null = null;
      if (/quilpu[eé]/i.test(text)) {
        comuna = 'Quilpué';
      } else if (/villa\s*alemana|alemana|pe[ñn]ablanca/i.test(text)) {
        comuna = 'Villa Alemana';
      }

      return {
        intent: 'Consultar RadioTaxi',
        destination: null,
        comuna,
      };
    }

    // Normalizar texto para análisis léxico (sin tildes, sin signos de puntuación iniciales ni caracteres especiales)
    const normalized = text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s/]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Detectar comandos de Telegram (/start, /help)
    const isTelegramCommand = /^\/(?:start|help)\b/i.test(text.trim());

    // Patrón de saludos y expresiones de bienvenida
    const greetingPattern =
      /\b(?:hola|buen dia|buenos dias|buenas tardes|buenas noches|buenas|saludos|alo|que tal|como estas|como estan|como esta|como te va|como le va|como les va|como va|hola bot|bot|asistente)\b/i;

    // Residuo léxico descartando saludos y cortesías para evaluar si el mensaje es exclusivamente un saludo
    const remainingAfterGreeting = normalized
      .replace(
        /\b(?:hola|buen dia|buenos dias|buenas tardes|buenas noches|buenas|saludos|alo|que tal|como estas|como estan|como esta|como te va|como le va|como les va|como va|bot|asistente|todos|amigos|amigo|por favor|gracias|consulta|una consulta|de|a|el|la|los|las)\b/gi,
        '',
      )
      .replace(/\s+/g, ' ')
      .trim();

    // Detectar saludo o bienvenida amigable
    const isGreeting =
      isTelegramCommand ||
      (!isTravelIntent &&
        !isTaxiQuery &&
        !isScheduleQuery &&
        greetingPattern.test(normalized) &&
        remainingAfterGreeting.length === 0);

    if (isGreeting) {
      return {
        intent: 'Saludo',
        destination: null,
      };
    }

    const destination = this.extractDestination(cleanText);

    if (!destination) {
      return {
        intent: 'unknown',
        destination: null,
      };
    }

    return {
      intent: 'Buscar Ruta',
      destination,
    };
  }

  cleanText(text: string): string {
    // Convert to lowercase and remove accents
    let cleaned = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Remove punctuation
    cleaned = cleaned.replace(/[.,;!?¿¡]/g, '');

    // Remover palabras de cortesía, saludos y relleno comunes
    cleaned = cleaned.replace(
      /\b(por favor|gracias|hola|como estas|como estan|como esta|como te va|como le va|como les va|buen dia|buenos dias|buenas tardes|buenas noches|buenas|que tal|saludos|mira|necesito que me entregues directamente una linea de bus que|necesito que me des|me gustaria|quisiera|quiero|necesito)\b/g,
      '',
    );

    return cleaned.replace(/\s+/g, ' ').trim();
  }

  extractDestination(cleanText: string): string | null {
    // Alias explícito del Hospital CAE de Quilpué (San Martín 1270, esquina Samuel Valencia)
    if (/\b(?:hospital\s+cae(?:\s+de\s+quilpue)?|el\s+cae|\bcae\b)\b/i.test(cleanText)) {
      return 'Hospital de Quilpué';
    }

    // Expresiones regulares para detectar la intención y extraer el destino
    // El .* antes de la preposición permite palabras intermedias.
    const patterns = [
      /como llego .*(?:a|al) (.*)/,
      /como llegar .*(?:a|al) (.*)/,
      /como ir .*(?:a|al) (.*)/,
      /quiero ir .*(?:a|al) (.*)/,
      /quiero llegar .*(?:a|al) (.*)/,
      /necesito llegar .*(?:a|al) (.*)/,
      /necesito ir .*(?:a|al) (.*)/,
      /pase .*por (.*)/,
      /pasar .*por (.*)/,
      /pasando por (.*)/,
      /lleve .*a (.*)/,
      /lleve .*al (.*)/,
      /deje .*en (.*)/,
      /voy .*a (.*)/,
      /voy .*al (.*)/,
      /voy para (.*)/,
      /micro para (.*)/,
      /micro al (.*)/,
      /micro a (.*)/,
      /colectivo para (.*)/,
      /colectivo al (.*)/,
      /colectivo a (.*)/,
      /llegar .*a (.*)/,
      /ruta hacia (.*)/,
      /ruta para (.*)/,
      /hacia (.*)/,
      /para llegar a (.*)/,
      /para llegar al (.*)/,
      /para (.*)/,
      /ir\s+(?:al|a)\s+(.*)/,
      /ir .*a (.*)/,
      /busco (.*)/,
      /a la (.*)/,
      /por la (.*)/,
      /por el (.*)/,
    ];

    for (const pattern of patterns) {
      const match = cleanText.match(pattern);
      if (match && match[1]) {
        let dest = match[1].trim();
        if (dest.length > 0) {
          // Remover artículos iniciales comunes
          dest = dest.replace(/^(el|la|los|las|un|una)\s+/i, '');
          return dest;
        }
      }
    }

    // Fallback: Si el texto es relativamente corto (hasta 8 palabras), asumimos que el usuario
    // escribió directamente el destino (ej: "a la plaza de las 40 horas")
    const words = cleanText.split(/\s+/).filter(Boolean);
    if (words.length > 0 && words.length <= 8) {
      // También limpiamos palabras iniciales como 'a la ' si quedaron
      let dest = cleanText.replace(/^(a la |al |a |hacia |para |por )/i, '').trim();
      if (/^(bot|asistente)$/i.test(dest)) {
        return null;
      }
      return dest || null;
    }

    return null;
  }
}
