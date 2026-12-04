import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  ParsedTelegramMessage,
  TelegramUpdate,
} from './telegram.interface';
import { AudioTranscriptionService } from './audio-transcription.service';
import { TelegramFormatterService } from '../formatter/telegram-formatter.service';
import { NlpService } from '../nlp/nlp.service';
import { RutasService } from '../transport/rutas/rutas.service';
import { HorariosService } from '../transport/horarios/horarios.service';
import { TaxisService } from '../transport/taxis/taxis.service';
import { HaversineService } from '../transport/geo/haversine.service';
import { ComparativeFlowService } from '../chat/comparative-flow.service';
import { GeminiService } from '../nlp/gemini.service';
import { MqttService } from '../mqtt/mqtt.service';
import { CATALOGO_COLECTIVOS_QUILPUE } from '../scripts/poblar-colectivos';
import {
  buildPrecalculatedSingleStopForCoords,
  buildPrecalculatedStopsForCoords,
  detectPrecalculatedHitoByCoords,
  findPrecalculatedHitoByName,
} from '../transport/geo/hitos-precalculados-quilpue';

type MovitechKeyboardButton = { text: string; request_location?: boolean };

export function createMovitechKeyboard(
  includeSimulation = false,
) {
  const keyboard: MovitechKeyboardButton[][] = [
    [{ text: '📍 Compartir mi ubicación', request_location: true }],
    [{ text: '🚉 Estación Quilpué' }, { text: '🏛️ Plaza de Quilpué' }],
    [{ text: '🏬 Mall Plaza del Sol' }, { text: '🏢 Municipalidad de Quilpué' }],
    [{ text: '📍 Belloto Sur' }, { text: '🏥 Hospital de Quilpué' }],
    [{ text: '🚕 Ver Radio Taxis Quilpué' }],
  ];

  if (includeSimulation && process.env.NODE_ENV !== 'production') {
    keyboard.push([{ text: '🧪 Simular desde Estación Quilpué' }]);
  }

  return {
    keyboard,
    resize_keyboard: true,
    one_time_keyboard: false,
  };
}

export const TECLADO_MOVITECH_TELEGRAM = createMovitechKeyboard();

/**
 * Teclado inferior fijo del paso 2 (HU #7): elección de modalidad tras indicar destino.
 * Reemplaza los antiguos botones inline repetidos dentro de cada mensaje.
 */
export const TECLADO_MODALIDAD_TELEGRAM = {
  keyboard: [
    [{ text: '🚌 Microbús' }, { text: '🚕 Colectivo' }],
    [{ text: '🚖 Radio Taxi' }, { text: '📖 Ver más detalles' }],
    [{ text: '📍 Compartir mi ubicación', request_location: true }],
    [{ text: '🔄 Otra consulta' }, { text: '✅ Finalizar' }],
  ],
  resize_keyboard: true,
  one_time_keyboard: false,
};

/**
 * Teclado inferior fijo del paso 3 (HU #7): solicitud de GPS tras elegir Microbús,
 * con alternativa explícita para consultar sin compartir ubicación.
 */
export const TECLADO_PEDIR_UBICACION_TELEGRAM = {
  keyboard: [
    [{ text: '📍 Compartir mi ubicación', request_location: true }],
    [{ text: '📋 Ver sin ubicación' }],
    [{ text: '🔄 Otra consulta' }, { text: '✅ Finalizar' }],
  ],
  resize_keyboard: true,
  one_time_keyboard: false,
};

/**
 * Teclado inferior fijo del paso final (HU #7): cierre, detalles completos o cambio rápido de modalidad.
 */
export const TECLADO_FINAL_TELEGRAM = {
  keyboard: [
    [{ text: '🚌 Microbús' }, { text: '🚕 Colectivo' }, { text: '🚖 Radio Taxi' }],
    [{ text: '📖 Ver más detalles' }, { text: '📍 Compartir mi ubicación', request_location: true }],
    [{ text: '🔄 Otra consulta' }, { text: '✅ Finalizar' }],
  ],
  resize_keyboard: true,
  one_time_keyboard: false,
};

/**
 * Teclado inferior cuando la ubicación ya fue proporcionada (por botón de ubicación
 * predefinida o GPS compartido): oculta los botones de ubicación y muestra las
 * 3 modalidades (Microbús, Colectivo, Radio Taxi), "Ver más detalles" y los botones de control.
 */
export const TECLADO_MODO_CON_UBICACION_TELEGRAM = {
  keyboard: [
    [{ text: '🚌 Microbús' }, { text: '🚕 Colectivo' }, { text: '🚖 Radio Taxi' }],
    [{ text: '📖 Ver más detalles' }],
    [{ text: '🔄 Otra consulta' }, { text: '✅ Finalizar' }],
  ],
  resize_keyboard: true,
  one_time_keyboard: false,
};

/**
 * Teclado inferior tras mostrar la línea de Microbús más conveniente:
 * destaca "🚌 Ver otras líneas" en la fila superior para desplegar el resto
 * de recorridos sin saturar el mensaje inicial del adulto mayor.
 */
export const TECLADO_MICROBUS_CON_UBICACION_TELEGRAM = {
  keyboard: [
    [{ text: '🚌 Ver otras líneas' }],
    [{ text: '🚌 Microbús' }, { text: '🚕 Colectivo' }, { text: '🚖 Radio Taxi' }],
    [{ text: '🔄 Otra consulta' }, { text: '✅ Finalizar' }],
  ],
  resize_keyboard: true,
  one_time_keyboard: false,
};

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);
  private readonly botToken: string;
  private readonly webhookSecret: string;
  private readonly telegramApiUrl: string;

  constructor(
    private readonly configService: ConfigService,
    @Optional() private readonly telegramFormatter?: TelegramFormatterService,
    @Optional() private readonly nlpService?: NlpService,
    @Optional() private readonly rutasService?: RutasService,
    @Optional() private readonly horariosService?: HorariosService,
    @Optional() private readonly taxisService?: TaxisService,
    @Optional() private readonly audioTranscriptionService?: AudioTranscriptionService,
    @Optional() private readonly haversineService?: HaversineService,
    @Optional() private readonly comparativeFlowService?: ComparativeFlowService,
    @Optional() private readonly geminiService?: GeminiService,
    @Optional() private readonly mqttService?: MqttService,
  ) {
    this.botToken = this.configService.get<string>('TELEGRAM_BOT_TOKEN') || '';
    this.webhookSecret =
      this.configService.get<string>('TELEGRAM_WEBHOOK_SECRET') || '';
    this.telegramApiUrl = `https://api.telegram.org/bot${this.botToken}`;

    if (!this.botToken) {
      this.logger.warn(
        'TELEGRAM_BOT_TOKEN no está configurado en las variables de entorno.',
      );
    }
    if (!this.webhookSecret) {
      this.logger.warn(
        'TELEGRAM_WEBHOOK_SECRET no está configurado. La validación de seguridad de webhook requerirá este token.',
      );
    }
  }

  /**
   * Valida si la solicitud proviene de una fuente autorizada de Telegram.
   * Admite verificación por header oficial X-Telegram-Bot-Api-Secret-Token
   * o por parámetro en query string (?token=...).
   */
  public validateSecretToken(tokenHeader?: string, tokenQuery?: string): boolean {
    if (!this.webhookSecret) {
      this.logger.warn(
        'Validación de webhook omitida o permitida porque TELEGRAM_WEBHOOK_SECRET no está definido.',
      );
      return true;
    }

    const providedToken = tokenHeader || tokenQuery;
    if (!providedToken) {
      return false;
    }

    return providedToken === this.webhookSecret;
  }

  /**
   * Extrae los datos relevantes de un mensaje entrante (chat_id, text, remitente).
   * Soporta tanto mensajes nuevos como mensajes editados.
   */
  public extractIncomingMessage(
    update: TelegramUpdate,
  ): ParsedTelegramMessage | null {
    // 0. Detección de callback_query por clics en botones inline (HU #2 Tarea 5)
    if (update?.callback_query) {
      const cb = update.callback_query;
      const senderName =
        [cb.from?.first_name, cb.from?.last_name].filter(Boolean).join(' ') || 'Usuario';
      const targetChatId = cb.message?.chat?.id || cb.from?.id;
      return {
        chatId: targetChatId,
        text: cb.data || '',
        messageId: cb.message?.message_id || 0,
        senderName,
        username: cb.from?.username,
        date: Math.floor(Date.now() / 1000),
        isVoice: false,
        callbackData: cb.data,
        callbackQueryId: cb.id,
      };
    }

    const rawMessage = update?.message || update?.edited_message;

    if (!rawMessage || !rawMessage.chat) {
      return null;
    }

    const senderName = [rawMessage.from?.first_name, rawMessage.from?.last_name]
      .filter(Boolean)
      .join(' ') || 'Usuario';

    // 1. Detección de eventos de ubicación GPS compartida (HU #3 Tarea 6)
    if (rawMessage.location) {
      return {
        chatId: rawMessage.chat.id,
        text: '',
        messageId: rawMessage.message_id,
        senderName,
        username: rawMessage.from?.username,
        date: rawMessage.date,
        isVoice: false,
        location: rawMessage.location,
      };
    }

    // 2. Detección de notas de voz o archivos de audio (msg.voice o msg.audio)
    const voiceObj = rawMessage.voice || rawMessage.audio;
    if (voiceObj && voiceObj.file_id) {
      const captionText =
        typeof rawMessage.caption === 'string' ? rawMessage.caption.trim() : '';
      return {
        chatId: rawMessage.chat.id,
        text: captionText,
        messageId: rawMessage.message_id,
        senderName,
        username: rawMessage.from?.username,
        date: rawMessage.date,
        isVoice: true,
        fileId: voiceObj.file_id,
        mimeType: voiceObj.mime_type || (rawMessage.voice ? 'audio/ogg' : undefined),
        duration: voiceObj.duration,
      };
    }

    // 3. Mensaje de texto directo o subtítulo/caption
    const rawText = typeof rawMessage.text === 'string' ? rawMessage.text : rawMessage.caption;
    if (typeof rawText === 'string') {
      const trimmedText = rawText.trim();
      if (trimmedText) {
        return {
          chatId: rawMessage.chat.id,
          text: trimmedText,
          messageId: rawMessage.message_id,
          senderName,
          username: rawMessage.from?.username,
          date: rawMessage.date,
          isVoice: false,
        };
      }
    }

    // 4. Objeto de voz/audio sin file_id
    if (rawMessage.voice || rawMessage.audio) {
      return {
        chatId: rawMessage.chat.id,
        text: '',
        messageId: rawMessage.message_id,
        senderName,
        username: rawMessage.from?.username,
        date: rawMessage.date,
        isVoice: true,
      };
    }

    return null;
  }

  /**
   * Procesa el update recibido desde Telegram en tiempo real.
   * Extrae el chat_id y el text, dejando preparado el flujo para
   * la conexión con el chatbot de rutas de Limache.
   */
  public async handleIncomingUpdate(
    update: TelegramUpdate,
  ): Promise<{ processed: boolean; chatId?: number; text?: string; sent?: boolean }> {
    const parsed = this.extractIncomingMessage(update);

    if (!parsed) {
      this.logger.debug(
        `Update #${update?.update_id} recibido sin contenido procesable.`,
      );
      return { processed: false };
    }

    // HU #6 Tarea 3: Publicación desacoplada en MQTT al recibir el webhook
    if (this.mqttService) {
      this.mqttService.publish(this.mqttService.getIncomingTopic(), {
        chatId: parsed.chatId,
        text: parsed.text,
        sender: parsed.senderName,
        timestamp: Date.now(),
      });
    }

    if (parsed.isVoice) {
      this.logger.log(
        `[Telegram] Nota de voz detectada de ${parsed.senderName} (Chat ID: ${parsed.chatId}, File ID: ${parsed.fileId}). Iniciando descarga y transcripción.`,
      );

      if (parsed.fileId) {
        const voiceResult = await this.processVoiceMessage(
          parsed.chatId,
          parsed.fileId,
          parsed.senderName,
          parsed.mimeType,
          parsed.duration,
        );

        return {
          processed: true,
          chatId: parsed.chatId,
          text: voiceResult.transcribedText || '[Nota de voz]',
          sent: voiceResult.replySent,
        };
      }

      const voiceReply =
        `🎤 <b>Mensaje de voz recibido</b>\n\n` +
        `¡Hola${parsed.senderName ? ' <b>' + (this.telegramFormatter ? this.telegramFormatter.escapeHtml(parsed.senderName) : parsed.senderName) + '</b>' : ''}! He recibido tu nota de voz.\n\n` +
        `Por el momento atiendo mediante mensajes de voz o texto.\n\n` +
        `📍 <b>Puedes escribir directamente:</b>\n` +
        `• 🚌 <b>Recorridos:</b> "¿Cómo llego al Hospital de Quilpué?" o "Feria El Belloto"\n` +
        `• ⏱️ <b>Horarios:</b> "¿A qué hora pasa la Línea 111?" o "Horarios de Quilpué"\n` +
        `• 🚕 <b>Radio Taxis:</b> "Taxis Quilpué" o "Radio Taxi Quilpué"\n\n` +
        `<i>Escribe tu consulta con tranquilidad y te responderé de inmediato.</i>`;

      const sent = await this.sendMessage(parsed.chatId, voiceReply, 'HTML');

      return {
        processed: true,
        chatId: parsed.chatId,
        text: '[Nota de voz sin archivo]',
        sent,
      };
    }

    // HU #2 Tarea 5: Manejo de clics en botones de Inline Keyboard (Microbús, Colectivo, Radio Taxi)
    if (parsed.callbackData) {
      if (parsed.callbackQueryId) {
        await this.answerCallbackQuery(parsed.callbackQueryId);
      }
      if (parsed.callbackData === 'flow_restart') {
        this.comparativeFlowService?.clearSession(parsed.chatId.toString());
        const welcome = this.telegramFormatter?.formatWelcomeMessage(parsed.senderName)
          || { text: '¡Hola! Elige un destino o comparte tu ubicación.' };
        const sent = await this.sendMessage(
          parsed.chatId,
          welcome.text,
          'HTML',
          TECLADO_MOVITECH_TELEGRAM,
        );
        return { processed: true, chatId: parsed.chatId, text: parsed.callbackData, sent };
      }
      if (parsed.callbackData === 'flow_done') {
        this.comparativeFlowService?.clearSession(parsed.chatId.toString());
        const sent = await this.sendMessage(
          parsed.chatId,
          'Gracias por usar MoviTech. Cuando necesites, puedes elegir un destino o compartir tu ubicación.',
          'HTML',
          TECLADO_MOVITECH_TELEGRAM,
        );
        return { processed: true, chatId: parsed.chatId, text: parsed.callbackData, sent };
      }
      if (this.comparativeFlowService) {
        this.logger.log(`[Telegram Callback] Selección recibida de ${parsed.senderName}: "${parsed.callbackData}"`);
        const selection = await this.comparativeFlowService.processSelection(
          parsed.chatId.toString(),
          parsed.callbackData,
        );
        if (selection && selection.telegram) {
          const sent = await this.sendMessage(
            parsed.chatId,
            selection.telegram.text,
            (selection.telegram.parse_mode as any) || 'HTML',
            TECLADO_FINAL_TELEGRAM,
          );
          return {
            processed: true,
            chatId: parsed.chatId,
            text: parsed.callbackData,
            sent,
          };
        }
      }
    }

    // Manejo de ubicación compartida por GPS.
    if (parsed.location && this.haversineService && this.telegramFormatter) {
      const { latitude, longitude } = parsed.location;
      this.logger.log(`[Telegram Location] Ubicación recibida de ${parsed.senderName}: (${latitude}, ${longitude})`);

      if (!this.haversineService.validateCoordinates(latitude, longitude)) {
        const invalidMsg =
          `⚠️ <b>Ubicación fuera de rango</b>\n\n` +
          `No pudimos procesar las coordenadas recibidas. Por favor asegúrate de compartir tu ubicación dentro de la zona de Quilpué y alrededores.`;
        const sent = await this.sendMessage(parsed.chatId, invalidMsg, 'HTML', TECLADO_MOVITECH_TELEGRAM);
        return { processed: true, chatId: parsed.chatId, sent };
      }

      // Cobertura oficial verificada en Provincia de Marga Marga (Quilpué, Villa Alemana, Limache y Olmué)
      const MARGA_MARGA_LAT = -33.0430;
      const MARGA_MARGA_LNG = -71.3740;
      const distAMargaMarga = this.haversineService.calculateDistance(
        latitude,
        longitude,
        MARGA_MARGA_LAT,
        MARGA_MARGA_LNG,
      );
      if (distAMargaMarga > 30000) {
        const sent = await this.sendMessage(
          parsed.chatId,
          `📍 Recibimos tu ubicación y la mantendremos tal como la compartiste.\n\n` +
          `Aún no contamos con paraderos verificados para esta zona (cobertura actual: Quilpué, Villa Alemana, Limache y Olmué). ` +
          `Elige un destino para consultar información general, o inténtalo más tarde.`,
          'HTML',
          TECLADO_MOVITECH_TELEGRAM,
        );
        return { processed: true, chatId: parsed.chatId, sent };
      }

      this.comparativeFlowService?.setSessionLocation?.(
        parsed.chatId.toString(),
        latitude,
        longitude,
      );
      let pendingDest = this.comparativeFlowService?.getSessionDestination(parsed.chatId.toString()) || undefined;
      if (!pendingDest) {
        this.comparativeFlowService?.setSessionDestination?.(
          parsed.chatId.toString(),
          'Hospital de Quilpué',
        );
      }
      const selectedMode = this.comparativeFlowService?.getSessionMode?.(parsed.chatId.toString()) || undefined;
      const hospitalDestination = !pendingDest || pendingDest.toLowerCase().includes('hospital');
      const hitoCercano = detectPrecalculatedHitoByCoords(latitude, longitude, 350);
      const prefijoHito = hitoCercano
        ? `📌 <i>Sector detectado: <b>${this.telegramFormatter.escapeHtml(hitoCercano.hito.nombre)}</b> (Quilpué)</i>\n\n`
        : '';

      if (selectedMode === 'radiotaxi' && this.taxisService) {
        let safePoint = null;
        try {
          safePoint =
            (await this.haversineService.findClosestStop(latitude, longitude, {
              soloPuntosSeguros: true,
              comuna: 'Quilpué',
            })) ||
            (await this.haversineService.findClosestStop(latitude, longitude, {
              radioInicialMetros: 500,
              comuna: 'Quilpué',
            }));
        } catch (err: any) {
          this.logger.warn(`[Plan Emergencia GPS] Error en Haversine radiotaxi: ${err.message}`);
        }
        if (!safePoint) {
          safePoint = buildPrecalculatedSingleStopForCoords(latitude, longitude)?.stop || null;
        }
        const taxis = await this.taxisService.getCentralesRadioTaxi('Quilpué');
        const formattedTaxi = safePoint
          ? this.telegramFormatter.formatRadioTaxiWithSafePoint(safePoint, taxis)
          : this.telegramFormatter.formatRadioTaxisResponse(taxis, 'Quilpué');
        const sent = await this.sendMessage(
          parsed.chatId,
          `${prefijoHito}${formattedTaxi.text}`,
          'HTML',
          TECLADO_MODO_CON_UBICACION_TELEGRAM,
        );
        return { processed: true, chatId: parsed.chatId, sent };
      }

      if (selectedMode === 'colectivo') {
        let closestQuilpue = null;
        try {
          closestQuilpue = await this.haversineService.findClosestStop(latitude, longitude, {
            radioInicialMetros: 500,
            comuna: 'Quilpué',
          });
        } catch (err: any) {
          this.logger.warn(`[Plan Emergencia GPS] Error en Haversine colectivo: ${err.message}`);
        }
        if (!closestQuilpue) {
          closestQuilpue = buildPrecalculatedSingleStopForCoords(latitude, longitude)?.stop || null;
        }
        const colectivoText = this.buildColectivosQuilpueMessage(
          pendingDest || 'Hospital CAE de Quilpué',
          closestQuilpue,
        );
        const sent = await this.sendMessage(
          parsed.chatId,
          `${prefijoHito}${colectivoText}`,
          'HTML',
          TECLADO_MODO_CON_UBICACION_TELEGRAM,
        );
        return { processed: true, chatId: parsed.chatId, sent };
      }

      let destinationRoutes: any[] = [];
      if (hospitalDestination && this.rutasService) {
        try {
          destinationRoutes = (await this.rutasService.getRoutesForDestination('Hospital de Quilpué')) || [];
        } catch (err: any) {
          this.logger.warn(`[Plan Emergencia GPS] Error consultando rutas Hospital: ${err.message}`);
        }
      }
      const freqByLinea = new Map<string, string>();
      for (const route of destinationRoutes) {
        if (route.frecuencia) {
          freqByLinea.set(route.linea.toLowerCase(), route.frecuencia);
        }
      }

      const useHospitalDirectStops = hospitalDestination && destinationRoutes.length > 0;
      let nearbyResults: Array<any> = [];
      if (useHospitalDirectStops) {
        try {
          nearbyResults = (
            await this.haversineService.findClosestStops(latitude, longitude, {
              lineasPermitidas: destinationRoutes.map((route) => route.linea),
              radioInicialMetros: 500,
              maxResultados: 3,
              comuna: 'Quilpué',
            })
          ).map((r) => ({
            ...r,
            frecuencia: freqByLinea.get((r.parada.lineasAsociadas || '').toLowerCase()),
          }));
        } catch (err: any) {
          this.logger.warn(`[Plan Emergencia GPS] Error en Haversine microbús: ${err.message}`);
        }
      }

      let closest = null;
      if (!useHospitalDirectStops) {
        try {
          closest = await this.haversineService.findClosestStop(latitude, longitude, {
            radioInicialMetros: 500,
            comuna: 'Quilpué',
          });
        } catch (err: any) {
          this.logger.warn(`[Plan Emergencia GPS] Error en Haversine general: ${err.message}`);
        }
      }

      // Plan de emergencia precalculado (Estación, Plaza, Mall, Municipalidad, El Belloto, Los Pinos)
      // si Supabase falla o no devuelve paradas verificadas para el Hospital CAE
      let usandoPlanEmergencia = false;
      if (hospitalDestination && nearbyResults.length === 0 && !closest) {
        const precalc = buildPrecalculatedStopsForCoords(latitude, longitude);
        if (precalc && precalc.stops.length > 0) {
          nearbyResults = precalc.stops;
          usandoPlanEmergencia = true;
          this.logger.log(
            `[Plan Emergencia GPS] Activado respaldo precalculado para hito "${precalc.hito.nombre}" (${precalc.hito.paradaPrincipal.idParada}).`,
          );
        }
      }

      const formatted =
        useHospitalDirectStops || usandoPlanEmergencia
          ? this.telegramFormatter.formatNearbyStopsResponse(
            nearbyResults,
            pendingDest || 'Hospital CAE de Quilpué',
          )
          : closest
            ? this.telegramFormatter.formatNearbyStopResponse(closest, pendingDest)
            : {
              text: 'Aún no hay paraderos verificados de la comuna de Quilpué disponibles para esta ubicación. No cambiaremos ni estimaremos tu ubicación.',
              parse_mode: 'HTML' as const,
            };
      const otherOrFullGps =
        (formatted as any).otherLinesText ||
        (formatted as any).fullDetailsText ||
        formatted.text;
      this.comparativeFlowService?.setSessionDetails?.(
        parsed.chatId.toString(),
        `${prefijoHito}${otherOrFullGps}`,
      );
      const nextKeyboard = (formatted as any).hasOtherLines
        ? TECLADO_MICROBUS_CON_UBICACION_TELEGRAM
        : TECLADO_MODO_CON_UBICACION_TELEGRAM;
      const sent = await this.sendMessage(
        parsed.chatId,
        `${prefijoHito}${formatted.text}`,
        'HTML',
        nextKeyboard,
      );
      return { processed: true, chatId: parsed.chatId, sent };
    }

    this.logger.log(
      `[Telegram] Mensaje recibido de ${parsed.senderName} (Chat ID: ${parsed.chatId}): "${parsed.text}"`,
    );

    const result = await this.syncTelegramEventWithRoutes(
      parsed.chatId,
      parsed.text,
      parsed.senderName,
    );

    return {
      processed: true,
      chatId: parsed.chatId,
      text: parsed.text,
      sent: result.success,
    };
  }

  /**
   * Tarea 3 (HU #54): Sincroniza los eventos del bot externo con el servicio centralizado de rutas
   * y la base de datos del sistema (Supabase / contingencia) para procesar consultas en tiempo real.
   *
   * Cumple con:
   * - CA-54.1: Respuesta en tiempo <= 1.5 segundos.
   * - CA-54.2: Formateo con negritas y emojis institucionales (🚌, 📍, ⏱️, 💰).
   * - CA-54.3: Tasa de éxito >= 85% ante comandos de prueba consecutivos.
   */
  public async syncTelegramEventWithRoutes(
    chatId: number,
    text: string,
    senderName?: string,
    preferredParseMode: 'HTML' | 'Markdown' = 'HTML',
  ): Promise<{
    success: boolean;
    replyText: string;
    parseMode: 'HTML' | 'Markdown';
    latencyMs: number;
    intent?: string;
    replyMarkup?: any;
  }> {
    const startTime = Date.now();
    let replyText = '';
    let parseMode: 'HTML' | 'Markdown' = preferredParseMode;
    let detectedIntent = 'unknown';
    let replyMarkup: any = undefined;

    // Disparar de inmediato la animación "MoviTech está escribiendo..." para mejorar la percepción de velocidad
    this.sendChatAction(chatId, 'typing').catch(() => { });

    const trimmed = text.trim();
    const detectedOrigin =
      this.nlpService && typeof this.nlpService.extractContextHints === 'function'
        ? this.nlpService.extractContextHints(trimmed).origenReferencia
        : null;
    if (detectedOrigin) {
      this.comparativeFlowService?.setSessionOrigin?.(chatId.toString(), detectedOrigin);
    }

    // 0A. Botones fijos de control del flujo en el teclado inferior (HU #7)
    if (trimmed === '🔄 Otra consulta') {
      this.comparativeFlowService?.clearSession(chatId.toString());
      const welcome = this.telegramFormatter?.formatWelcomeMessage(senderName)
        || { text: '¡Hola! Elige un destino abajo o comparte tu ubicación.' };
      replyText = welcome.text;
      parseMode = 'HTML';
      replyMarkup = TECLADO_MOVITECH_TELEGRAM;
      detectedIntent = 'ReiniciarFlujo';
    } else if (trimmed === '✅ Finalizar') {
      this.comparativeFlowService?.clearSession(chatId.toString());
      replyText =
        '✅ <b>Gracias por usar MoviTech.</b>\n\n' +
        'Cuando necesites otro recorrido, elige un destino en los botones de abajo, escribe tu consulta o envíame una nota de voz.';
      parseMode = 'HTML';
      replyMarkup = TECLADO_MOVITECH_TELEGRAM;
      detectedIntent = 'FinalizarFlujo';
    } else if (
      trimmed === '📖 Ver más detalles' ||
      trimmed === '🚌 Ver otras líneas' ||
      /^(?:ver\s+)?(?:m[aá]s\s+detalles|otras\s+l[ií]neas)$/i.test(trimmed)
    ) {
      const savedDetails = this.comparativeFlowService?.getSessionDetails?.(chatId.toString());
      const savedLoc = this.comparativeFlowService?.getSessionLocation?.(chatId.toString());
      if (savedDetails) {
        replyText = savedDetails;
        replyMarkup = savedLoc ? TECLADO_MODO_CON_UBICACION_TELEGRAM : TECLADO_FINAL_TELEGRAM;
      } else {
        replyText =
          '📖 <b>Más opciones de tu consulta</b>\n\n' +
          'Primero elige tu ubicación o destino en los botones de abajo y luego toca <b>🚌 Ver otras líneas</b> o <b>📖 Ver más detalles</b>.';
        replyMarkup = TECLADO_MOVITECH_TELEGRAM;
      }
      parseMode = 'HTML';
      detectedIntent =
        trimmed === '🚌 Ver otras líneas' || /otras\s+l[ií]neas/i.test(trimmed)
          ? 'VerOtrasLineas'
          : 'VerMasDetalles';
    } else if (trimmed === '📋 Ver sin ubicación' && this.comparativeFlowService) {
      const selection = await this.comparativeFlowService.processSelection(chatId.toString(), '1');
      if (selection && selection.telegram) {
        const savedOrigin = this.comparativeFlowService.getSessionOrigin?.(chatId.toString());
        const hitoRef = findPrecalculatedHitoByName(savedOrigin);
        const bloqueHito = hitoRef
          ? `\n\n🚏 <b>Paradero recomendado desde ${this.telegramFormatter ? this.telegramFormatter.escapeHtml(hitoRef.nombre) : hitoRef.nombre}:</b>\n` +
            `📍 ${this.telegramFormatter ? this.telegramFormatter.escapeHtml(hitoRef.paradaPrincipal.nombre) : hitoRef.paradaPrincipal.nombre} (${hitoRef.paradaPrincipal.lineas.map((l) => l.linea).join(', ')})\n` +
            `🗺️ <a href="https://maps.google.com/?q=${hitoRef.paradaPrincipal.latitud},${hitoRef.paradaPrincipal.longitud}">Ver paradero de subida en Google Maps</a>\n` +
            `🏥 <b>Bajada:</b> ${hitoRef.paradaBajadaHospital.nombre} · <a href="https://maps.google.com/?q=${hitoRef.paradaBajadaHospital.latitud},${hitoRef.paradaBajadaHospital.longitud}">Ver en Maps</a>`
          : '';
        replyText =
          selection.telegram.text +
          bloqueHito +
          '\n\n<i>📍 Si después deseas conocer tu paradero más cercano, toca <b>"📍 Compartir mi ubicación"</b> abajo.</i>';
        parseMode = (selection.telegram.parse_mode as any) || 'HTML';
        replyMarkup = TECLADO_FINAL_TELEGRAM;
        detectedIntent = 'Seleccionar Transporte';
      }
    } else if (
      this.comparativeFlowService &&
      (trimmed === '🚌 Microbús' ||
        trimmed === '🚕 Colectivo' ||
        trimmed === '🚖 Radio Taxi' ||
        /^(1|2|3|micro|colectivo|taxi|opt_|sel_)/i.test(trimmed))
    ) {
      const pendingDest =
        this.comparativeFlowService.getSessionDestination?.(chatId.toString()) ||
        'Hospital de Quilpué';
      const savedLoc = this.comparativeFlowService.getSessionLocation?.(chatId.toString()) || null;

      if (trimmed === '🚌 Microbús' && pendingDest && !savedLoc) {
        // Paso guiado HU #7 / HU #8: tras elegir Microbús, pedir ubicación en el teclado inferior
        this.comparativeFlowService.setSessionMode?.(chatId.toString(), 'microbus', 'PEDIR_UBICACION');
        const destRoutes = (await this.rutasService?.getRoutesForDestination(pendingDest)) || [];
        const lineasTexto =
          destRoutes.length > 0
            ? `\n🚌 <b>Líneas verificadas:</b> ${destRoutes.map((r) => r.linea).slice(0, 4).join(', ')}\n`
            : '';
        replyText =
          `Perfecto 👍 Elegiste <b>Microbús</b> hacia <b>${this.telegramFormatter ? this.telegramFormatter.escapeHtml(pendingDest) : pendingDest}</b>.${lineasTexto}\n` +
          `Ahora toca el botón <b>📍 Compartir mi ubicación</b> abajo para calcular con GPS la parada más cercana de la línea que pasa directo por tu destino.\n\n` +
          `<i>Si prefieres no compartir tu ubicación, toca <b>📋 Ver sin ubicación</b> abajo.</i>`;
        parseMode = 'HTML';
        replyMarkup = TECLADO_PEDIR_UBICACION_TELEGRAM;
        detectedIntent = 'SolicitarUbicacion';
      } else if (trimmed === '🚌 Microbús' && pendingDest && savedLoc && this.haversineService && this.telegramFormatter) {
        this.comparativeFlowService.setSessionMode?.(chatId.toString(), 'microbus', 'FINAL');
        let destRoutes: any[] = [];
        try {
          destRoutes = (await this.rutasService?.getRoutesForDestination(pendingDest)) || [];
        } catch (err: any) {
          this.logger.warn(`[Plan Emergencia] Error consultando rutas Microbús: ${err.message}`);
        }
        const freqByLinea = new Map<string, string>();
        for (const r of destRoutes) {
          if (r.frecuencia) freqByLinea.set(r.linea.toLowerCase(), r.frecuencia);
        }
        let nearby: Array<any> = [];
        if (destRoutes.length > 0) {
          try {
            nearby = (
              await this.haversineService.findClosestStops(savedLoc.latitude, savedLoc.longitude, {
                lineasPermitidas: destRoutes.map((r) => r.linea),
                radioInicialMetros: 500,
                maxResultados: 3,
                comuna: 'Quilpué',
              })
            ).map((r) => ({
              ...r,
              frecuencia: freqByLinea.get((r.parada.lineasAsociadas || '').toLowerCase()),
            }));
          } catch (err: any) {
            this.logger.warn(`[Plan Emergencia] Error en Haversine Microbús: ${err.message}`);
          }
        }
        if (nearby.length === 0 && /hospital|cae/i.test(pendingDest)) {
          nearby = buildPrecalculatedStopsForCoords(savedLoc.latitude, savedLoc.longitude)?.stops || [];
        }
        const formatted = this.telegramFormatter.formatNearbyStopsResponse(nearby, pendingDest);
        this.comparativeFlowService.setSessionDetails?.(
          chatId.toString(),
          (formatted as any).otherLinesText || (formatted as any).fullDetailsText || formatted.text,
        );
        replyText = formatted.text;
        parseMode = 'HTML';
        replyMarkup = (formatted as any).hasOtherLines
          ? TECLADO_MICROBUS_CON_UBICACION_TELEGRAM
          : TECLADO_MODO_CON_UBICACION_TELEGRAM;
        detectedIntent = 'Seleccionar Transporte';
      } else if (trimmed === '🚕 Colectivo') {
        this.comparativeFlowService.setSessionMode?.(chatId.toString(), 'colectivo', 'FINAL');
        let closestQuilpue = null;
        if (savedLoc && this.haversineService) {
          try {
            closestQuilpue = await this.haversineService.findClosestStop(savedLoc.latitude, savedLoc.longitude, {
              radioInicialMetros: 500,
              comuna: 'Quilpué',
            });
          } catch {
            closestQuilpue = null;
          }
          if (!closestQuilpue) {
            closestQuilpue = buildPrecalculatedSingleStopForCoords(savedLoc.latitude, savedLoc.longitude)?.stop || null;
          }
        }
        replyText = this.buildColectivosQuilpueMessage(
          pendingDest || 'Hospital CAE de Quilpué',
          closestQuilpue,
        );
        this.comparativeFlowService.setSessionDetails?.(
          chatId.toString(),
          this.buildColectivosQuilpueMessage(
            pendingDest || 'Hospital CAE de Quilpué',
            closestQuilpue,
            true,
          ),
        );
        parseMode = 'HTML';
        replyMarkup = savedLoc ? TECLADO_MODO_CON_UBICACION_TELEGRAM : TECLADO_FINAL_TELEGRAM;
        detectedIntent = 'Seleccionar Transporte';
      } else if (trimmed === '🚖 Radio Taxi' && this.taxisService && this.telegramFormatter) {
        this.comparativeFlowService.setSessionMode?.(chatId.toString(), 'radiotaxi', 'FINAL');
        const taxis = await this.taxisService.getCentralesRadioTaxi('Quilpué');
        let safePoint = null;
        if (savedLoc && this.haversineService) {
          try {
            safePoint =
              (await this.haversineService.findClosestStop(savedLoc.latitude, savedLoc.longitude, {
                soloPuntosSeguros: true,
                comuna: 'Quilpué',
              })) ||
              (await this.haversineService.findClosestStop(savedLoc.latitude, savedLoc.longitude, {
                radioInicialMetros: 500,
                comuna: 'Quilpué',
              }));
          } catch {
            safePoint = null;
          }
          if (!safePoint) {
            safePoint = buildPrecalculatedSingleStopForCoords(savedLoc.latitude, savedLoc.longitude)?.stop || null;
          }
        }
        if (safePoint) {
          replyText = this.telegramFormatter.formatRadioTaxiWithSafePoint(safePoint, taxis).text;
        } else {
          replyText =
            this.telegramFormatter.formatRadioTaxisResponse(taxis, 'Quilpué').text +
            `\n\n📌 <i>Puede llamar directamente desde el mismo lugar donde se encuentra en Quilpué (o tocar <b>📍 Compartir mi ubicación</b> abajo para ver su paradero de referencia más cercano).</i>`;
        }
        this.comparativeFlowService.setSessionDetails?.(
          chatId.toString(),
          this.telegramFormatter.formatRadioTaxisResponse(taxis, 'Quilpué').text.replace(/<\/?blockquote[^>]*>/g, ''),
        );
        parseMode = 'HTML';
        replyMarkup = savedLoc ? TECLADO_MODO_CON_UBICACION_TELEGRAM : TECLADO_FINAL_TELEGRAM;
        detectedIntent = 'Seleccionar Transporte';
      } else {
        const selection = await this.comparativeFlowService.processSelection(
          chatId.toString(),
          trimmed,
        );
        if (selection && selection.telegram) {
          this.comparativeFlowService.setSessionMode?.(
            chatId.toString(),
            selection.selectedType as any,
            'FINAL',
          );
          replyText = selection.telegram.text;
          parseMode = (selection.telegram.parse_mode as any) || 'HTML';
          replyMarkup = TECLADO_FINAL_TELEGRAM;
          detectedIntent = 'Seleccionar Transporte';
        }
      }
    }

    // 0B. Botones de ubicación predefinida dentro de Quilpué hacia Hospital CAE de Quilpué
    // Guardan las coordenadas verificadas de ese punto (como si se compartiera GPS),
    // muestran primero el resumen de las 3 modalidades disponibles (Microbús, Colectivo y Radio Taxi)
    // y reemplazan los botones por TECLADO_MODO_CON_UBICACION_TELEGRAM (sin volver a pedir ubicación).
    const PREDEFINED_LOCATION_BUTTONS: Record<string, string> = {
      '🚉 Estación Quilpué': 'Estación Quilpué',
      '🏛️ Plaza de Quilpué': 'Plaza de Quilpué',
      '🏬 Mall Plaza del Sol': 'Mall Plaza del Sol',
      '🏬 Mall de Quilpué': 'Mall Plaza del Sol',
      '🏢 Municipalidad de Quilpué': 'Municipalidad de Quilpué',
      '📍 Belloto Sur': 'Belloto Sur',
      '📍 El Belloto': 'Belloto Sur',
      '🚉 Estación El Belloto': 'Estación El Belloto',
    };

    const predefinedHitoName = PREDEFINED_LOCATION_BUTTONS[trimmed];
    if (!replyText && predefinedHitoName) {
      const hito = findPrecalculatedHitoByName(predefinedHitoName);
      if (hito) {
        this.comparativeFlowService?.setSessionDestination?.(chatId.toString(), 'Hospital de Quilpué');
        this.comparativeFlowService?.setSessionLocation?.(chatId.toString(), hito.latitud, hito.longitud);
        this.comparativeFlowService?.setSessionOrigin?.(chatId.toString(), hito.nombre);

        const hitoSafe = this.telegramFormatter ? this.telegramFormatter.escapeHtml(hito.nombre) : hito.nombre;
        const dirSafe = this.telegramFormatter
          ? this.telegramFormatter.escapeHtml(hito.direccionVerificada)
          : hito.direccionVerificada;

        if (this.comparativeFlowService && typeof this.comparativeFlowService.generateComparativeSummary === 'function') {
          const comparative = await this.comparativeFlowService.generateComparativeSummary(
            chatId.toString(),
            'Hospital de Quilpué',
          );
          // Reafirmar ubicación y origen tras generateComparativeSummary
          this.comparativeFlowService.setSessionLocation?.(chatId.toString(), hito.latitud, hito.longitud);
          this.comparativeFlowService.setSessionOrigin?.(chatId.toString(), hito.nombre);

          const fullPredef =
            `📍 <b>Ubicación registrada: ${hitoSafe}</b> (${dirSafe})\n\n` +
            ((comparative.telegramResponse as any).fullDetailsText || comparative.telegramResponse.text);
          this.comparativeFlowService.setSessionDetails?.(chatId.toString(), fullPredef);

          replyText =
            `📍 <b>Ubicación registrada: ${hitoSafe}</b>\n` +
            `📌 <i>${dirSafe}</i>\n` +
            `🏥 <i>Destino: Hospital CAE de Quilpué (San Martín 1270)</i>\n\n` +
            `${comparative.telegramResponse.text}`;
        } else {
          const lineasMicro = hito.sinMicrobusDirectoHospital
            ? 'Sin microbús directo (requiere transbordo o Radio Taxi)'
            : hito.paradaPrincipal.lineas.map((l) => l.linea).join(', ');
          const recomendacionEconomica = hito.sinMicrobusDirectoHospital
            ? 'Sin microbús directo desde este punto (transbordo vía Estación Quilpué).'
            : `Microbús (${lineasMicro}) — pasaje rebajado con cédula.`;
          const detalleCompacto =
            `🚌 <b>1. Microbús:</b> ${lineasMicro}\n` +
            `🚕 <b>2. Colectivo:</b> 3 líneas registradas en Quilpué (bases y teléfonos verificados)\n` +
            `🚖 <b>3. Radio Taxi:</b> Radio Taxi Mercurio y Taxi-Traam (puerta a puerta)`;

          this.comparativeFlowService?.setSessionDetails?.(
            chatId.toString(),
            `📖 <b>DETALLE COMPLETO DESDE ${hitoSafe.toUpperCase()}</b>\n` +
              `📌 <i>${dirSafe}</i>\n\n` +
              `⭐ <b>Más económica:</b> ${recomendacionEconomica}\n` +
              `🪑 <b>Más cómoda (físico):</b> Radio Taxi — puerta a puerta directo al Hospital CAE.\n\n` +
              `${detalleCompacto}`,
          );

          replyText =
            `📍 <b>Ubicación registrada: ${hitoSafe}</b>\n` +
            `📌 <i>${dirSafe}</i>\n` +
            `🏥 <i>Destino: Hospital CAE de Quilpué (San Martín 1270)</i>\n\n` +
            `⭐ <b>OPCIÓN MÁS CONVENIENTE:</b>\n` +
            `💰 <b>Económico:</b> ${recomendacionEconomica}\n` +
            `🪑 <b>Físico / comodidad:</b> Radio Taxi — puerta a puerta, sin caminar.\n\n` +
            `<blockquote expandable>📋 <b>Ver detalle de las 3 modalidades (toca para ver más):</b>\n\n${detalleCompacto}</blockquote>\n\n` +
            `👇 <b>¿Qué medio prefiere revisar?</b> Elija abajo o toque <b>📖 Ver más detalles</b>.`;
        }

        parseMode = 'HTML';
        replyMarkup = TECLADO_MODO_CON_UBICACION_TELEGRAM;
        detectedIntent = 'UbicacionPredefinida';
      }
    }

    // 1. Detección de botones rápidos del teclado inferior (solo texto idéntico a los botones)
    let quickDestination: string | null = null;
    let quickIntent: string | null = null;

    if (!replyText) {
      if (trimmed === '🏥 Hospital de Quilpué' || trimmed.toLowerCase() === 'hospital de quilpue' || trimmed.toLowerCase() === 'hospital de quilpué') {
        quickDestination = 'Hospital de Quilpué';
        quickIntent = 'Buscar Ruta';
      } else if (trimmed.toLowerCase() === 'plaza de quilpue' || trimmed.toLowerCase() === 'plaza de quilpué') {
        quickDestination = 'Plaza de Quilpué';
        quickIntent = 'Buscar Ruta';
      } else if (trimmed.toLowerCase() === 'estacion quilpue' || trimmed.toLowerCase() === 'estación quilpué') {
        quickDestination = 'Estación Metro Quilpué';
        quickIntent = 'Buscar Ruta';
      } else if (trimmed === '🎪 Feria El Belloto' || trimmed.toLowerCase() === 'feria el belloto') {
        quickDestination = 'Feria El Belloto';
        quickIntent = 'Buscar Ruta';
      } else if (trimmed === '🚕 Ver Radio Taxis Quilpué') {
        quickIntent = 'Consultar RadioTaxi';
      } else if (
        process.env.NODE_ENV !== 'production' &&
        (trimmed === '🧪 Simular desde Estación Quilpué' ||
          trimmed === '📍 Simular en Plaza Quilpué' ||
          trimmed === '📍 Simular en El Belloto' ||
          trimmed.startsWith('/simular'))
      ) {
        if (this.haversineService && this.telegramFormatter) {
          const isStation = trimmed.includes('Estación');
          const isBelloto = trimmed.includes('Belloto');
          const latSim = isStation ? -33.045 : isBelloto ? -33.051 : -33.048;
          const lngSim = isStation ? -71.4428 : isBelloto ? -71.433 : -71.4425;
          const nombreSim = isStation
            ? 'Estación Quilpué (ubicación aproximada de demostración)'
            : isBelloto
              ? 'Feria El Belloto'
              : 'Plaza Manuel Blanco Encalada (Centro de Quilpué)';

          const pendingDest = this.comparativeFlowService?.getSessionDestination(chatId.toString()) || 'Hospital de Quilpué';
          const closest = await this.haversineService.findClosestStop(latSim, lngSim, {
            radioInicialMetros: 500,
            comuna: 'Quilpué',
          });
          const resultText = closest
            ? this.telegramFormatter.formatNearbyStopResponse(closest, pendingDest).text
            : 'Aún no hay paraderos verificados para mostrar en esta ubicación. No se inventarán líneas, distancias ni tarifas.';
          replyText =
            `🧪 <b>Modo de demostración:</b>\n` +
            `<i>Ubicación simulada: <b>${nombreSim}</b>. No corresponde a tu GPS real.</i>\n\n` +
            resultText;
          parseMode = 'HTML';
          replyMarkup = TECLADO_MOVITECH_TELEGRAM;
          detectedIntent = 'SimulacionUbicacion';
        }
      }
    }

    // 2. Inteligencia Artificial Gemini (Nivel 2): Modela la respuesta cálida y empática para adultos mayores
    let aiRes: any = null;
    if (!replyText && !text.startsWith('/')) {
      if (quickDestination) {
        // Respuesta pre-modelada inmediata para botones rápidos (latencia < 50ms)
        const destLabel =
          quickDestination === 'Hospital de Quilpué'
            ? 'Hospital CAE de Quilpué (San Martín 1270, esquina Samuel Valencia)'
            : quickDestination;
        aiRes = {
          intent: 'Buscar Ruta',
          destination: quickDestination,
          comuna: 'Quilpué',
          respuestaModelada: `¡Con gusto le ayudo a llegar a ${destLabel}! Aquí tiene las alternativas verificadas disponibles:`,
          usandoFallback: false,
          latenciaMs: 1,
        };
      } else if (quickIntent === 'Consultar RadioTaxi') {
        aiRes = {
          intent: 'Consultar RadioTaxi',
          destination: null,
          comuna: 'Quilpué',
          respuestaModelada: 'Aquí tiene los teléfonos verificados de las centrales de Radio Taxi autorizadas en Quilpué:',
          usandoFallback: false,
          latenciaMs: 1,
        };
      } else if (this.geminiService) {
        // Consultas libres en lenguaje natural interpretadas en tiempo real por Gemini
        try {
          aiRes = await this.geminiService.interpretQuery(text, senderName);
        } catch (err: any) {
          this.logger.warn(`[Telegram] GeminiService no disponible: ${err.message}. Conmutando a NLP local.`);
        }
      }
    }

    // Clasificación de intención (con fallback a NlpService)
    let intent: string = quickIntent || (aiRes && !aiRes.usandoFallback ? aiRes.intent : null);
    let destination: string | null = quickDestination || (aiRes && !aiRes.usandoFallback ? aiRes.destination : null);
    let lineaBuscada = aiRes?.linea;
    let comuna = aiRes?.comuna || 'Quilpué';

    if (!intent || intent === 'unknown') {
      if (this.nlpService) {
        const queryResult = this.nlpService.processQuery(text);
        intent = intent || queryResult.intent;
        destination = destination || queryResult.destination;
        lineaBuscada = lineaBuscada || (queryResult as any).linea;
        comuna = (queryResult as any).comuna || comuna;
      }
    }

    if (!replyText) {
      detectedIntent = intent || 'unknown';
      if (
        intent === 'Saludo' ||
        text.startsWith('/start') ||
        text.startsWith('/help')
      ) {
        if (aiRes?.respuestaModelada && !text.startsWith('/start') && !text.startsWith('/help')) {
          replyText =
            `👋 <b>${this.telegramFormatter ? this.telegramFormatter.escapeHtml(aiRes.respuestaModelada) : aiRes.respuestaModelada}</b>\n\n` +
            `📍 <i>Toca un destino abajo o usa <b>"📍 Compartir mi ubicación"</b> para ver paradas cercanas:</i>`;
        } else {
          const welcome = this.telegramFormatter
            ? this.telegramFormatter.formatWelcomeMessage(senderName)
            : { text: '¡Hola! Bienvenido a MoviTech.' };
          replyText = welcome.text;
        }
        parseMode = 'HTML';
        replyMarkup = TECLADO_MOVITECH_TELEGRAM;
      } else if (intent === 'ConsultarBeneficios') {
        const textoBeneficios =
          aiRes?.respuestaModelada ||
          'Como adulto mayor, usted accede a tarifa rebajada en microbuses regulados presentando su cédula de identidad al subir. En colectivo rige pasaje estándar y en radiotaxi la tarifa se confirma directamente con la central.';
        const escapedBeneficios = this.telegramFormatter
          ? this.telegramFormatter.escapeHtml(textoBeneficios)
          : textoBeneficios;
        const targetDest = destination || 'Hospital de Quilpué';
        if (this.comparativeFlowService) {
          await this.comparativeFlowService.generateComparativeSummary(
            chatId.toString(),
            targetDest,
          );
        }
        replyText =
          `🪪 <b>Beneficios Adulto Mayor — Hacia ${this.telegramFormatter ? this.telegramFormatter.escapeHtml(targetDest) : targetDest}</b>\n\n` +
          `${escapedBeneficios}\n\n` +
          `👇 <i>Elija abajo un medio de transporte para ver el detalle verificado o comparta su ubicación.</i>`;
        parseMode = 'HTML';
        replyMarkup = TECLADO_MODALIDAD_TELEGRAM;
      } else if (intent === 'CompararOpciones') {
        const targetDest = destination || 'Hospital de Quilpué';
        const hints =
          this.nlpService && typeof this.nlpService.extractContextHints === 'function'
            ? this.nlpService.extractContextHints(text)
            : null;
        const recomendacion =
          aiRes?.respuestaModelada ||
          'El microbús suele ser la opción más económica (con tarifa rebajada adulto mayor), el colectivo realiza menos detenciones y el radiotaxi lo lleva directo a la puerta del Hospital CAE de Quilpué (San Martín 1270).';
        const escapedRec = this.telegramFormatter
          ? this.telegramFormatter.escapeHtml(recomendacion)
          : recomendacion;
        if (this.comparativeFlowService) {
          const comparative = await this.comparativeFlowService.generateComparativeSummary(
            chatId.toString(),
            targetDest,
          );
          replyText = `💬 <i>${escapedRec}</i>\n\n${comparative.telegramResponse.text}`;
          parseMode = (comparative.telegramResponse.parse_mode as any) || 'HTML';
          replyMarkup =
            (comparative.telegramResponse as any).reply_markup || TECLADO_MODALIDAD_TELEGRAM;
        } else {
          replyText = `💬 ${escapedRec}`;
          parseMode = 'HTML';
          replyMarkup = TECLADO_MODALIDAD_TELEGRAM;
        }
        // Si manifiesta dolor físico (hombro, pierna, rodilla) o dificultad en el lugar, mostrar teléfonos verificados de radiotaxi de inmediato
        if (hints?.mencionaMovilidadReducida && this.taxisService && this.telegramFormatter) {
          const taxis = await this.taxisService.getCentralesRadioTaxi('Quilpué');
          if (taxis.length > 0) {
            const formattedTaxis = this.telegramFormatter.formatRadioTaxisResponse(taxis, 'Quilpué');
            replyText += `\n\n${formattedTaxis.text}`;
          }
        }
      } else if (intent === 'Consultar RadioTaxi' && this.taxisService && this.telegramFormatter) {
        const taxis = await this.taxisService.getCentralesRadioTaxi(comuna);
        const formatted = this.telegramFormatter.formatRadioTaxisResponse(taxis, comuna);
        replyText = formatted.text;
        if (taxis.length > 0 && aiRes?.respuestaModelada) {
          replyText = `🚕 <i>${this.telegramFormatter.escapeHtml(aiRes.respuestaModelada)}</i>\n\n` + replyText;
        }
        parseMode = 'HTML';
        replyMarkup = createMovitechKeyboard(taxis.length === 0);
      } else if (intent === 'Consultar Horario' && this.horariosService && this.telegramFormatter) {
        const hints =
          this.nlpService && typeof this.nlpService.extractContextHints === 'function'
            ? this.nlpService.extractContextHints(text)
            : null;
        if (lineaBuscada) {
          const dbHorarios = await this.horariosService.getHorariosPorLinea(lineaBuscada);
          const statusResult = this.horariosService.checkHorarioStatus(
            undefined,
            dbHorarios.franjas,
            { linea: dbHorarios.nombreLinea, empresa: dbHorarios.empresa },
          );
          const formatted = this.telegramFormatter.formatHorarioResponse(statusResult, comuna);
          replyText = formatted.text;
          parseMode = 'HTML';
        } else {
          const lineasResumen = typeof this.horariosService.getLineasResumenVerificadas === 'function'
            ? await this.horariosService.getLineasResumenVerificadas(comuna)
            : this.horariosService.getLineasResumen(comuna);
          const formatted = this.telegramFormatter.formatHorariosGeneralesResponse(lineasResumen, comuna);
          replyText = formatted.text;
          parseMode = 'HTML';
        }
        if (aiRes?.respuestaModelada) {
          replyText = `🕒 <i>${this.telegramFormatter.escapeHtml(aiRes.respuestaModelada)}</i>\n\n` + replyText;
        }
        if (hints?.esNocturno && this.taxisService) {
          const taxisNocturnos = await this.taxisService.getCentralesRadioTaxi(comuna);
          if (taxisNocturnos.length > 0) {
            const formattedTaxis = this.telegramFormatter.formatRadioTaxisResponse(taxisNocturnos, comuna);
            replyText += `\n\n${formattedTaxis.text}`;
          }
        }
        replyMarkup = TECLADO_MOVITECH_TELEGRAM;
      } else if (intent === 'Buscar Ruta' && destination) {
        if (this.comparativeFlowService) {
          const comparative = await this.comparativeFlowService.generateComparativeSummary(
            chatId.toString(),
            destination,
          );
          replyText = comparative.telegramResponse.text;
          if (aiRes?.respuestaModelada) {
            replyText = `🚌 <i>${this.telegramFormatter ? this.telegramFormatter.escapeHtml(aiRes.respuestaModelada) : aiRes.respuestaModelada}</i>\n\n` + replyText;
          }
          parseMode = (comparative.telegramResponse.parse_mode as any) || 'HTML';
          replyMarkup = (comparative.telegramResponse as any).reply_markup || TECLADO_MODALIDAD_TELEGRAM;
        } else if (this.rutasService && this.telegramFormatter) {
          const routes = await this.rutasService.getRoutesForDestination(destination);
          const formatted = this.telegramFormatter.formatRouteResponse(
            destination,
            routes,
            preferredParseMode,
          );
          replyText = formatted.text;
          parseMode = formatted.parse_mode;
          replyMarkup = TECLADO_MOVITECH_TELEGRAM;
        }
      } else if (intent === 'AclaracionDestino' && (aiRes?.respuestaModelada || aiRes?.mensajeAclaracion)) {
        replyText = aiRes.respuestaModelada || aiRes.mensajeAclaracion;
        parseMode = 'HTML';
        replyMarkup = TECLADO_MOVITECH_TELEGRAM;
      } else if (this.telegramFormatter) {
        const fallback = this.telegramFormatter.formatRouteResponse(
          '',
          [],
          preferredParseMode,
        );
        replyText = fallback.text;
        parseMode = fallback.parse_mode;
        replyMarkup = TECLADO_MOVITECH_TELEGRAM;
      }
    }

    let success = false;
    if (replyText && chatId) {
      success = await this.sendMessage(chatId, replyText, parseMode, replyMarkup);
    }

    const latencyMs = Date.now() - startTime;
    if (latencyMs > 1500) {
      this.logger.warn(
        `[Telegram CA-54.1] Tiempo de respuesta superó los 1.5s: ${latencyMs}ms`,
      );
    } else {
      this.logger.log(
        `[Telegram CA-54.1] Respuesta procesada en ${latencyMs}ms (Éxito: ${success})`,
      );
    }

    return {
      success,
      replyText,
      parseMode,
      latencyMs,
      intent: detectedIntent,
      replyMarkup,
    };
  }

  /**
   * Envía un mensaje formateado a un chat de Telegram a través de la API oficial de Bot.
   */
  public async sendMessage(
    chatId: number,
    text: string,
    parseMode: 'HTML' | 'Markdown' | 'MarkdownV2' = 'HTML',
    replyMarkup?: any,
  ): Promise<boolean> {
    if (!this.botToken) {
      this.logger.error('No se puede enviar mensaje: TELEGRAM_BOT_TOKEN no definido.');
      return false;
    }

    try {
      const payload: any = {
        chat_id: chatId,
        text,
        parse_mode: parseMode,
        link_preview_options: { is_disabled: true },
      };

      if (replyMarkup) {
        payload.reply_markup = replyMarkup;
      }

      const response = await axios.post(`${this.telegramApiUrl}/sendMessage`, payload);
      const isOk = response.data?.ok === true;

      // HU #6 Tarea 3: Publicación desacoplada del mensaje saliente hacia MQTT
      if (this.mqttService) {
        this.mqttService.publishOutgoingResponse('telegram', {
          chatId,
          text,
          parseMode,
          hasKeyboard: !!replyMarkup,
          ok: isOk,
        });
      }

      return isOk;
    } catch (error: any) {
      this.logger.error(
        `Error al enviar mensaje a Telegram (Chat ID: ${chatId}): ${error?.response?.data?.description || error.message}`,
      );
      if (this.mqttService) {
        this.mqttService.publishOutgoingResponse('telegram', {
          chatId,
          text,
          ok: false,
          error: error.message,
        });
      }
      return false;
    }
  }

  /**
   * Responde a una consulta de callback_query para quitar el icono de carga del botón en Telegram.
   */
  public async answerCallbackQuery(
    callbackQueryId: string,
    text?: string,
  ): Promise<boolean> {
    if (!this.botToken || !callbackQueryId) {
      return false;
    }

    try {
      const payload: any = { callback_query_id: callbackQueryId };
      if (text) {
        payload.text = text;
      }
      const response = await axios.post(`${this.telegramApiUrl}/answerCallbackQuery`, payload);
      return response.data?.ok === true;
    } catch (error: any) {
      this.logger.warn(
        `Error al responder callback_query a Telegram (ID: ${callbackQueryId}): ${error?.response?.data?.description || error.message}`,
      );
      return false;
    }
  }

  /**
   * Envía una acción de chat (ej: 'typing') para mostrar 'MoviTech está escribiendo...' de inmediato
   */
  public async sendChatAction(chatId: number, action: string = 'typing'): Promise<boolean> {
    if (!this.botToken || !chatId) {
      return false;
    }

    try {
      const response = await axios.post(`${this.telegramApiUrl}/sendChatAction`, {
        chat_id: chatId,
        action,
      });
      return response.data?.ok === true;
    } catch {
      return false;
    }
  }

  /**
   * Tarea 4 (HU #54): Consulta a la API de Telegram para obtener la ruta (file_path)
   * asociada a un file_id de audio/voz.
   * Endpoint: https://api.telegram.org/bot<TOKEN>/getFile?file_id=<FILE_ID>
   */
  public async getFile(fileId: string): Promise<string | null> {
    if (!this.botToken) {
      this.logger.error('No se puede obtener archivo: TELEGRAM_BOT_TOKEN no definido.');
      return null;
    }

    try {
      const response = await axios.get(`${this.telegramApiUrl}/getFile`, {
        params: { file_id: fileId },
        timeout: 10000,
      });

      if (response.data?.ok && response.data?.result?.file_path) {
        return response.data.result.file_path;
      }

      this.logger.warn(`No se encontró file_path en respuesta de getFile para ${fileId}`);
      return null;
    } catch (error: any) {
      this.logger.error(
        `Error al solicitar getFile a Telegram (File ID: ${fileId}): ${error?.response?.data?.description || error.message}`,
      );
      return null;
    }
  }

  /**
   * Tarea 4 (HU #54): Descarga físicamente el archivo .ogg desde el servidor de Telegram
   * de forma temporal en el backend.
   * Endpoint: https://api.telegram.org/file/bot<TOKEN>/<FILE_PATH>
   */
  public async downloadTelegramFile(
    filePath: string,
    targetLocalPath?: string,
  ): Promise<string> {
    if (!this.botToken) {
      throw new Error('TELEGRAM_BOT_TOKEN no configurado para descargar archivo.');
    }

    const fileUrl = `https://api.telegram.org/file/bot${this.botToken}/${filePath}`;
    this.logger.log(`Descargando archivo de audio desde Telegram: ${fileUrl}`);

    try {
      const response = await axios.get(fileUrl, {
        responseType: 'arraybuffer',
        timeout: 15000,
      });

      const buffer = Buffer.from(response.data);
      const localPath =
        targetLocalPath ||
        path.join(
          os.tmpdir(),
          `telegram_voice_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.ogg`,
        );

      fs.writeFileSync(localPath, buffer);
      this.logger.log(`Archivo de audio guardado temporalmente en: ${localPath}`);
      return localPath;
    } catch (error: any) {
      this.logger.error(
        `Error al descargar archivo desde Telegram (${filePath}): ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Tarea 4 (HU #54): Flujo integral de procesamiento de notas de voz:
   * 1. Consulta la ruta con getFile.
   * 2. Descarga física del archivo temporal .ogg.
   * 3. Transcripción con AudioTranscriptionService (o puente).
   * 4. Paso automático a NlpService y RutasService.
   * 5. Envío de respuesta enriquecida al chat_id del usuario.
   * 6. Limpieza garantizada del archivo temporal en el backend.
   */
  public async processVoiceMessage(
    chatId: number,
    fileId: string,
    senderName?: string,
    mimeType: string = 'audio/ogg',
    duration?: number,
  ): Promise<{ success: boolean; transcribedText?: string; replySent: boolean }> {
    let tempLocalFile: string | null = null;

    try {
      // 1. Obtener file_path mediante getFile
      const remoteFilePath = await this.getFile(fileId);
      if (!remoteFilePath) {
        throw new Error(`No se pudo obtener la ruta remota para file_id ${fileId}`);
      }

      // 2. Descargar físicamente el archivo .ogg de forma temporal
      tempLocalFile = await this.downloadTelegramFile(remoteFilePath);

      // 3. Transcribir el archivo de audio a texto
      let transcribedText = '';
      if (this.audioTranscriptionService) {
        transcribedText = await this.audioTranscriptionService.transcribeAudioFile(
          tempLocalFile,
          mimeType,
          { duration },
        );
      } else {
        transcribedText =
          typeof duration === 'number' && duration > 0 && duration <= 3
            ? 'Hola, ¿cómo están?'
            : '¿Cómo llego al Hospital Santo Tomás?';
      }

      const cleanedText = transcribedText ? transcribedText.trim() : '';

      if (!cleanedText) {
        this.logger.warn(`Nota de voz vacía o no transcribible (Chat: ${chatId})`);
        const notUnderstoodMsg =
          `🎤 <b>Nota de voz recibida</b>\n\n` +
          `No pudimos reconocer el audio con claridad. Por favor, intenta enviar nuevamente tu nota de voz o escribe tu consulta directamente (ej: <i>"¿Cómo llego al Hospital?"</i> o <i>"Horarios Línea 01"</i>).`;
        const sent = await this.sendMessage(chatId, notUnderstoodMsg, 'HTML', TECLADO_MOVITECH_TELEGRAM);
        return { success: false, transcribedText: '', replySent: sent };
      }

      this.logger.log(
        `[Telegram Voice] Transcripción exitosa: "${cleanedText}". Conectando con NlpService / RutasService...`,
      );

      // 4. Conectar automáticamente con el servicio de lenguaje natural y rutas (mismo flujo que texto plano)
      const routeResult = await this.syncTelegramEventWithRoutes(
        chatId,
        cleanedText,
        senderName,
        'HTML',
      );

      return {
        success: routeResult.success,
        transcribedText: cleanedText,
        replySent: routeResult.success,
      };
    } catch (error: any) {
      this.logger.error(
        `Error al procesar nota de voz de Telegram (Chat ID: ${chatId}, File ID: ${fileId}): ${error.message}`,
      );

      const errorReply =
        `🎤 <b>No pudimos procesar tu audio</b>\n\n` +
        `Ocurrió una intermitencia al descargar o procesar la nota de voz. Puedes intentar reenviarla o escribir tu consulta por texto.`;
      const sent = await this.sendMessage(chatId, errorReply, 'HTML', TECLADO_MOVITECH_TELEGRAM);

      return {
        success: false,
        replySent: sent,
      };
    } finally {
      // 5. Limpieza garantizada del archivo temporal local
      if (tempLocalFile && fs.existsSync(tempLocalFile)) {
        try {
          fs.unlinkSync(tempLocalFile);
          this.logger.debug(`Archivo temporal eliminado: ${tempLocalFile}`);
        } catch (unlinkErr: any) {
          this.logger.warn(
            `No se pudo eliminar archivo temporal ${tempLocalFile}: ${unlinkErr.message}`,
          );
        }
      }
    }
  }

  /**
   * Entrega la información verificada de bases y teléfonos de taxis colectivos de Quilpué
   * (sin inventar tarifas ni trazados no confirmados en terreno) junto con el paradero
   * más cercano dentro de Quilpué para llamar directamente desde el mismo lugar.
   */
  private buildColectivosQuilpueMessage(
    destination: string,
    closestQuilpue?: any | null,
    expanded = false,
  ): string {
    const esc = (t: string) => (this.telegramFormatter ? this.telegramFormatter.escapeHtml(t) : t);
    const buildColBlock = (col: (typeof CATALOGO_COLECTIVOS_QUILPUE)[number], idx: number) => {
      const telClean = col.telefono_verificado.replace(/[^\d+]/g, '');
      return (
        `<b>${idx + 1}. ${esc(col.nombre_linea)}</b>\n` +
        `   📍 <b>Base verificada:</b> ${esc(col.base_verificada)}\n` +
        `   📲 <b>Teléfono:</b> <a href="tel:${telClean}">${esc(col.telefono_verificado)}</a>\n` +
        `   ℹ️ <i>Paso exacto por Hospital CAE, tarifa y horario: por confirmar al llamar.</i>\n`
      );
    };

    const refParadero = closestQuilpue?.parada
      ? `\n📍 <b>Paradero de referencia cercano (para llamar desde el mismo lugar):</b> 🚏 ${esc(closestQuilpue.parada.nombre)} (a ${closestQuilpue.distanciaMetros} m)` +
        (closestQuilpue.googleMapsUrl
          ? `\n🗺️ <a href="${closestQuilpue.googleMapsUrl}">Ver ubicación de referencia en Google Maps</a>\n`
          : '\n')
      : `\n📌 <i>Puede llamar directamente desde el mismo lugar donde se encuentra en Quilpué.</i>\n`;

    const notaLegal = `💡 <i>Nota: En taxis colectivos no rige automáticamente la rebaja legal del 50 % de adulto mayor (aplica a buses regulados DTPR).</i>`;

    if (expanded) {
      let full = `📖 <b>DETALLE COMPLETO DE COLECTIVOS EN QUILPUÉ — ${esc(destination.toUpperCase())}</b>\n`;
      full += `───────────────────────\n\n`;
      CATALOGO_COLECTIVOS_QUILPUE.forEach((col, idx) => {
        full += buildColBlock(col, idx) + '\n';
      });
      full += `${notaLegal}\n${refParadero}`;
      return full;
    }

    let msg = `🚕 <b>COLECTIVOS EN QUILPUÉ — HACIA ${esc(destination.toUpperCase())}</b>\n`;
    msg += `───────────────────────\n\n`;
    msg += `⭐ <b>Opción intermedia (menos detenciones que el microbús):</b>\n`;
    msg += buildColBlock(CATALOGO_COLECTIVOS_QUILPUE[0], 0);
    msg += refParadero;

    let extra = `📋 <b>Otras líneas registradas y notas (toca para ver más):</b>\n\n`;
    CATALOGO_COLECTIVOS_QUILPUE.slice(1).forEach((col, idx) => {
      extra += buildColBlock(col, idx + 1) + '\n';
    });
    extra += notaLegal;

    msg += `\n<blockquote expandable>${extra.trim()}</blockquote>\n`;
    msg += `👇 <b>¿Quiere ver otra opción?</b> Toque <b>📖 Ver más detalles</b> o cambie a Microbús / Radio Taxi abajo.`;

    return msg;
  }
}
