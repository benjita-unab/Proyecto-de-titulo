import { Controller, Post, Body, Optional, BadRequestException } from '@nestjs/common';
import { NlpService } from '../nlp/nlp.service';
import { GeminiService, LISTA_BLANCA_DESTINOS_MARGA_MARGA } from '../nlp/gemini.service';
import { RutasService } from '../transport/rutas/rutas.service';
import { HorariosService } from '../transport/horarios/horarios.service';
import { TaxisService } from '../transport/taxis/taxis.service';
import { FormatterService } from '../formatter/formatter.service';
import { ComparativeFlowService } from './comparative-flow.service';
import { HaversineService } from '../transport/geo/haversine.service';
import { MqttService } from '../mqtt/mqtt.service';

@Controller('api/chat')
export class ChatController {
  constructor(
    private readonly nlpService: NlpService,
    private readonly rutasService: RutasService,
    private readonly horariosService: HorariosService,
    private readonly taxisService: TaxisService,
    private readonly formatterService: FormatterService,
    @Optional() private readonly comparativeFlowService?: ComparativeFlowService,
    @Optional() private readonly haversineService?: HaversineService,
    @Optional() private readonly geminiService?: GeminiService,
    @Optional() private readonly mqttService?: MqttService,
  ) { }

  @Post()
  async handleChat(
    @Body('text') text: string,
    @Body('clientTime') clientTime?: string,
    @Body('userId') userId?: string,
    @Body('comparative') comparative?: boolean,
  ) {
    if (!text) {
      return { text: 'No he recibido ningún texto.' };
    }

    const currentUserId = userId || 'default_user';

    // HU #6 Tarea 3: Publicación desacoplada en MQTT
    if (this.mqttService) {
      this.mqttService.publish(this.mqttService.getIncomingTopic(), {
        userId: currentUserId,
        text,
        timestamp: Date.now(),
      });
    }

    const sendReply = (responsePayload: any) => {
      if (this.mqttService) {
        this.mqttService.publishOutgoingResponse('web', responsePayload, {
          userId: currentUserId,
          text,
        });
      }
      return responsePayload;
    };

    // HU #2: Verificar si el usuario está enviando una selección interactiva (1, 2, 3 o nombres)
    if (this.comparativeFlowService && /^(1|2|3|micro|colectivo|taxi|opt_)/i.test(text.trim())) {
      const selection = await this.comparativeFlowService.processSelection(currentUserId, text);
      if (selection) {
        return sendReply(selection.web);
      }
    }

    let aiRes: any = null;
    if (this.geminiService) {
      try {
        aiRes = await this.geminiService.interpretQuery(text);
      } catch (err: any) {
        // Fallback local
      }
    }

    let queryResult =
      aiRes && !aiRes.usandoFallback && aiRes.intent !== 'unknown'
        ? (aiRes as any)
        : this.nlpService.processQuery(text);

    const { intent, destination } = queryResult;

    if (intent === 'ConsultarBeneficios') {
      const textoBeneficios =
        aiRes?.respuestaModelada ||
        'Como adulto mayor, usted accede a tarifa rebajada en los microbuses regulados presentando su cédula de identidad al subir. En colectivo rige pasaje estándar y en radiotaxi la tarifa se consulta con la central.';
      return sendReply({
        text: `🪪 ${textoBeneficios}`,
        category: 'beneficios',
      });
    }

    if (intent === 'CompararOpciones') {
      const targetDest = destination || 'Hospital de Quilpué';
      const hints =
        typeof this.nlpService.extractContextHints === 'function'
          ? this.nlpService.extractContextHints(text)
          : null;
      const intro =
        aiRes?.respuestaModelada ||
        'Para llegar al Hospital CAE de Quilpué, el microbús es la alternativa más económica (con tarifa rebajada adulto mayor), el colectivo suele hacer menos detenciones y el radiotaxi va directo a la puerta en San Martín 1270.';
      const taxis = hints?.mencionaMovilidadReducida
        ? await this.taxisService.getCentralesRadioTaxi('Quilpué')
        : [];
      if (this.comparativeFlowService) {
        const comparativeResult = await this.comparativeFlowService.generateComparativeSummary(
          currentUserId,
          targetDest,
        );
        const webRes: any = comparativeResult.webResponse;
        webRes.text = `💬 ${intro}\n\n` + webRes.text;
        if (taxis.length > 0) {
          webRes.showRadioTaxis = true;
          webRes.taxis = taxis;
        }
        return sendReply(webRes);
      }
      return sendReply({
        text: `💬 ${intro}`,
        category: 'comparativo',
        ...(taxis.length > 0 ? { showRadioTaxis: true, taxis } : {}),
      });
    }

    if (intent === 'Saludo') {
      return sendReply({
        text:
          aiRes?.respuestaModelada ||
          '¡Hola! Te damos la bienvenida a MoviTech. Soy tu asistente de movilidad para acompañarte en tus viajes en Quilpué. ¿En qué te puedo ayudar hoy? Puedes preguntarme cómo llegar a algún lugar (ej: Hospital de Quilpué o Feria El Belloto), consultar horarios de microbuses o pedir el contacto de radiotaxis.',
      });
    }

    if (intent === 'Consultar RadioTaxi') {
      const comuna = (queryResult as any).comuna;
      const taxis = await this.taxisService.getCentralesRadioTaxi(comuna);
      const textoComuna = comuna ? ` en ${comuna}` : ' en Quilpué';
      if (taxis.length === 0) {
        return sendReply({
          text: `Aún no tenemos centrales de radiotaxi con contacto y autorización verificados${textoComuna}. Por seguridad, no mostraremos números sin confirmar.`,
          showRadioTaxis: false,
          taxis: [],
        });
      }

      const intro = aiRes?.respuestaModelada
        ? `${aiRes.respuestaModelada}\n\nAquí tiene las centrales de Radio Taxi autorizadas${textoComuna} para llamar con un solo toque:`
        : `Aquí tiene las centrales de Radio Taxi autorizadas${textoComuna} para llamar con un solo toque:`;
      return sendReply({
        text: intro,
        showRadioTaxis: true,
        taxis,
      });
    }

    if (intent === 'Consultar Horario') {
      const lineaBuscada = (queryResult as any).linea;
      const dbHorarios = await this.horariosService.getHorariosPorLinea(lineaBuscada);
      const statusResult = this.horariosService.checkHorarioStatus(
        clientTime,
        dbHorarios.franjas,
        { linea: dbHorarios.nombreLinea, empresa: dbHorarios.empresa },
      );
      return sendReply(this.formatterService.formatHorarioResponse(statusResult));
    }

    if (intent === 'Buscar Ruta' && destination) {
      // Si se solicita explícitamente modo comparativo de 3 modalidades
      if (comparative && this.comparativeFlowService) {
        const comparativeResult = await this.comparativeFlowService.generateComparativeSummary(
          currentUserId,
          destination,
        );
        const webRes = comparativeResult.webResponse;
        if (aiRes?.respuestaModelada) {
          webRes.text = `💬 ${aiRes.respuestaModelada}\n\n` + webRes.text;
        }
        return sendReply(webRes);
      }

      const destNorm = destination
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      const matchedKnown = LISTA_BLANCA_DESTINOS_MARGA_MARGA.find((known) => {
        const knownNorm = known
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return knownNorm.includes(destNorm) || destNorm.includes(knownNorm);
      });

      const routes = await this.rutasService.getRoutesForDestination(destination);
      if (routes.length === 0) {
        const isKnownDestination =
          Boolean(matchedKnown) ||
          ['hospital', 'plaza', 'estacion', 'belloto', 'pinos', 'quilpue', 'villa alemana'].some((kw) =>
            destNorm.includes(kw),
          );

        if (isKnownDestination) {
          const displayDestination = matchedKnown || destination;
          const mapsDest = encodeURIComponent(`${displayDestination} Quilpue`);
          return sendReply({
            text:
              `Aún no tenemos recorridos de microbuses con fuente verificada cargados para llegar a ${displayDestination}.\n\n` +
              `🗺️ Puedes consultar el destino en Google Maps aquí:\nhttps://maps.google.com/?q=${mapsDest}`,
            options: [],
          });
        }
      }

      const matchedFullName = LISTA_BLANCA_DESTINOS_MARGA_MARGA.find((known) => {
        const knownNorm = known
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return destNorm.includes(knownNorm);
      });
      const displayDestination = matchedFullName || destination;
      const routeRes = this.formatterService.formatRouteResponse(displayDestination, routes);
      if (aiRes?.respuestaModelada && routes.length > 0) {
        routeRes.text = `💬 ${aiRes.respuestaModelada}\n\n` + routeRes.text;
      }
      return sendReply(routeRes);
    }

    if (intent === 'AclaracionDestino') {
      return sendReply({
        text:
          aiRes?.respuestaModelada ||
          aiRes?.mensajeAclaracion ||
          'Disculpa, no entendí bien tu destino. ¿Vas al Hospital de Quilpué, Estación Quilpué, Los Pinos o Feria El Belloto?',
      });
    }

    return sendReply(this.formatterService.formatRouteResponse('', []));
  }

  /**
   * Endpoint directo para solicitar comparativo visual de 3 modalidades (HU #2 Tarea 2)
   */
  @Post('comparative')
  async getComparative(
    @Body('destination') destination: string,
    @Body('userId') userId?: string,
  ) {
    if (!destination || !this.comparativeFlowService) {
      return { text: 'Por favor indica un destino para comparar transportes.' };
    }
    const currentUserId = userId || 'default_user';
    return this.comparativeFlowService.generateComparativeSummary(currentUserId, destination);
  }

  /**
   * Tarea 6 (HU #3): Endpoint seguro para recibir, parsear y validar eventos de ubicación GPS
   * Retorna la parada o punto seguro más cercano en <= 1.5s (CA de HU #3).
   */
  @Post('location')
  async handleLocation(
    @Body('latitude') latitude: number,
    @Body('longitude') longitude: number,
    @Body('destination') destination?: string,
    @Body('forTaxi') forTaxi?: boolean,
  ) {
    if (!this.haversineService) {
      return { text: 'Servicio geoespacial no disponible temporalmente.' };
    }

    if (!this.haversineService.validateCoordinates(latitude, longitude)) {
      throw new BadRequestException('Coordenadas geográficas inválidas o fuera de rango permitido.');
    }

    let result: any;
    if (forTaxi) {
      const safePoint = await this.haversineService.findClosestStop(latitude, longitude, {
        soloPuntosSeguros: true,
      });
      const taxis = await this.taxisService.getCentralesRadioTaxi();
      if (!safePoint) {
        result = { text: 'No pudimos localizar un punto seguro en las inmediaciones.' };
      } else {
        result = this.formatterService.formatRadioTaxiWithSafePoint(safePoint, taxis);
      }
    } else {
      const stopResult = await this.haversineService.findClosestStop(latitude, longitude, {
        radioInicialMetros: 500,
      });

      if (!stopResult) {
        result = { text: 'No encontramos paradas cercanas a tu ubicación actual.' };
      } else {
        result = this.formatterService.formatNearbyStopResponse(stopResult, destination);
      }
    }

    // HU #6 Tarea 3: Publicación desacoplada de la respuesta saliente en MQTT
    if (this.mqttService) {
      this.mqttService.publishOutgoingResponse('web', result, {
        latitude,
        longitude,
        destination,
        forTaxi,
      });
    }

    return result;
  }
}
