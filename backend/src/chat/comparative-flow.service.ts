import { Injectable, Logger } from '@nestjs/common';
import { RutasService } from '../transport/rutas/rutas.service';
import { ColectivosService } from '../transport/colectivos/colectivos.service';
import { TaxisService } from '../transport/taxis/taxis.service';
import { FormatterService } from '../formatter/formatter.service';
import { TelegramFormatterService } from '../formatter/telegram-formatter.service';

export type TransportMode = 'microbus' | 'colectivo' | 'radiotaxi';
export type FlowStep = 'INICIO' | 'ELEGIR_MODALIDAD' | 'PEDIR_UBICACION' | 'FINAL';

export interface UserSessionState {
  destination?: string;
  selectedMode?: TransportMode;
  step?: FlowStep;
  lastLocation?: { latitude: number; longitude: number };
  originLandmark?: string;
  lastDetailsText?: string;
  lastComparativeTimestamp: number;
}

@Injectable()
export class ComparativeFlowService {
  private readonly logger = new Logger(ComparativeFlowService.name);
  private readonly userSessions = new Map<string, UserSessionState>();
  private readonly SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutos

  constructor(
    private readonly rutasService: RutasService,
    private readonly colectivosService: ColectivosService,
    private readonly taxisService: TaxisService,
    private readonly formatterService: FormatterService,
    private readonly telegramFormatter: TelegramFormatterService,
  ) {}

  private getValidSession(userId: string): UserSessionState | null {
    const session = this.userSessions.get(userId);
    if (!session) return null;
    if (Date.now() - session.lastComparativeTimestamp > this.SESSION_TTL_MS) {
      this.userSessions.delete(userId);
      return null;
    }
    return session;
  }

  public setSessionDestination(userId: string, destination: string): void {
    const existing = this.getValidSession(userId);
    this.userSessions.set(userId, {
      ...existing,
      destination,
      step: 'ELEGIR_MODALIDAD',
      lastComparativeTimestamp: Date.now(),
    });
  }

  public getSessionDestination(userId: string): string | null {
    return this.getValidSession(userId)?.destination || null;
  }

  public setSessionMode(userId: string, mode: TransportMode, step: FlowStep = 'PEDIR_UBICACION'): void {
    const existing = this.getValidSession(userId);
    this.userSessions.set(userId, {
      ...existing,
      selectedMode: mode,
      step,
      lastComparativeTimestamp: Date.now(),
    });
  }

  public getSessionMode(userId: string): TransportMode | null {
    return this.getValidSession(userId)?.selectedMode || null;
  }

  public setSessionLocation(userId: string, latitude: number, longitude: number): void {
    const existing = this.getValidSession(userId);
    this.userSessions.set(userId, {
      ...existing,
      lastLocation: { latitude, longitude },
      lastComparativeTimestamp: Date.now(),
    });
  }

  public getSessionLocation(userId: string): { latitude: number; longitude: number } | null {
    return this.getValidSession(userId)?.lastLocation || null;
  }

  public setSessionOrigin(userId: string, originLandmark: string): void {
    const existing = this.getValidSession(userId);
    this.userSessions.set(userId, {
      ...existing,
      originLandmark,
      lastComparativeTimestamp: Date.now(),
    });
  }

  public getSessionOrigin(userId: string): string | null {
    return this.getValidSession(userId)?.originLandmark || null;
  }

  public setSessionDetails(userId: string, detailsText: string): void {
    const existing = this.getValidSession(userId);
    this.userSessions.set(userId, {
      ...existing,
      lastDetailsText: detailsText,
      lastComparativeTimestamp: Date.now(),
    });
  }

  public getSessionDetails(userId: string): string | null {
    return this.getValidSession(userId)?.lastDetailsText || null;
  }

  public clearSession(userId: string): void {
    this.userSessions.delete(userId);
  }

  /**
   * Tarea 2 (HU #2): Genera la respuesta comparativa general de 3 opciones (versus)
   */
  async generateComparativeSummary(userId: string, destination: string) {
    this.setSessionDestination(userId, destination);

    const [micros, colectivos, taxis] = await Promise.all([
      this.rutasService.getRoutesForDestination(destination),
      this.colectivosService.getColectivos(destination),
      this.taxisService.getCentralesRadioTaxi(),
    ]);

    const lineasMicros = micros.length > 0
      ? micros.map((m) => m.linea).slice(0, 3).join(', ')
      : 'No verificado';
    const frecuenciaMicros =
      micros.find((m) => typeof m.frecuencia === 'string' && m.frecuencia.trim().length > 0)?.frecuencia ||
      'No verificada';
    const lineasColectivos = colectivos.length > 0
      ? colectivos.map((c) => c.numeroLinea).slice(0, 3).join(', ')
      : 'Sin datos verificados';
    const centralesTaxis = taxis.length > 0
      ? taxis.map((t) => t.nombre).slice(0, 2).join(', ')
      : 'Consultar directorio oficial';

    const comparativeData = {
      microbus: {
        lineas: lineasMicros,
        tarifaGeneral: 'No verificada',
        tarifaAdultoMayor: 'No verificada',
        frecuencia: frecuenciaMicros,
      },
      colectivo: {
        lineas: lineasColectivos,
        tarifaGeneral: 'No verificada',
        tarifaAdultoMayor: 'No verificada',
        frecuencia: 'No verificada',
      },
      radiotaxi: {
        centrales: centralesTaxis,
        tarifaBase: 'Consultar con la central',
        tiempoEspera: 'No verificado',
      },
    };
    const hasMissingVerifiedOptions =
      micros.length === 0 || colectivos.length === 0 || taxis.length === 0;

    const webResponse = this.formatterService.formatComparativeResponse(destination, comparativeData);
    const telegramResponse = this.telegramFormatter.formatComparativeResponse(destination, comparativeData);
    const fullDetails = (telegramResponse as any).fullDetailsText || telegramResponse.text;
    this.setSessionDetails(userId, fullDetails);

    return {
      destination,
      comparativeData,
      webResponse,
      telegramResponse,
      hasMissingVerifiedOptions,
    };
  }

  /**
   * Tarea 2 y 5 (HU #2): Procesa la selección del usuario (1. Micro, 2. Colectivo, 3. Taxi)
   * y entrega el desglose con líneas, paradas y costos en <= 1.5s.
   */
  async processSelection(userId: string, rawInput: string) {
    let destination = this.getSessionDestination(userId);
    if (!destination && /sel_(?:micro|col|taxi)_(.+)/i.test(rawInput)) {
      const match = rawInput.match(/sel_(?:micro|col|taxi)_(.+)/i);
      if (match && match[1]) {
        destination = match[1];
      }
    }
    destination = destination || 'tu destino';
    const clean = rawInput.toLowerCase().trim();

    // Detección de selección (números, botones inferiores con emoji, texto libre o callbacks heredados)
    const cleanNorm = clean.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const isMicro = cleanNorm === '1' || /micro|bus|autobus|sel_micro/i.test(cleanNorm);
    const isColectivo = cleanNorm === '2' || /colectivo|sel_col/i.test(cleanNorm);
    const isTaxi = cleanNorm === '3' || /taxi|radiotaxi|sel_taxi/i.test(cleanNorm);

    if (isMicro) {
      const routes = await this.rutasService.getRoutesForDestination(destination);
      const web = this.formatterService.formatRouteResponse(destination, routes);
      const telegram = this.telegramFormatter.formatRouteResponse(
        destination,
        routes.map((r) => ({
          linea: r.linea,
          recorrido: r.recorrido,
          tipo: r.tipo,
          tarifaAdultoMayor: 'No verificada',
          tarifaGeneral: 'No verificada',
          frecuencia: r.frecuencia || 'No verificada',
        })),
      );

      return {
        selectedType: 'microbus',
        destination,
        web,
        telegram,
      };
    }

    if (isColectivo) {
      const colectivos = await this.colectivosService.getColectivos(destination);
      const telegram = this.telegramFormatter.formatColectivosResponse(destination, colectivos);

      let webText = `🚕 *Líneas de Colectivos hacia ${destination}:*\n\n`;
      colectivos.slice(0, 3).forEach((col, idx) => {
        webText += `*${idx + 1}. ${col.numeroLinea}*\n`;
        webText += `Pasa por: ${col.trazadoIda}\n`;
        webText += `Tarifa general: *$${col.tarifaDiurna}*\n\n`;
      });
      const encodedDest = encodeURIComponent(`${destination} Quilpue`);
      webText += `🗺️ Ver paradas en mapa:\nhttps://maps.google.com/?q=${encodedDest}`;

      return {
        selectedType: 'colectivo',
        destination,
        web: { text: webText, options: colectivos },
        telegram,
      };
    }

    if (isTaxi) {
      const taxis = await this.taxisService.getCentralesRadioTaxi();
      const telegram = this.telegramFormatter.formatRadioTaxisResponse(taxis);
      return {
        selectedType: 'radiotaxi',
        destination,
        web: {
          text: taxis.length > 0
            ? `Aquí tiene las centrales de Radio Taxi autorizadas para llamar a ${destination}:`
            : 'Aún no tenemos centrales de radiotaxi con contacto y autorización verificados. Por seguridad, no mostraremos números sin confirmar.',
          showRadioTaxis: taxis.length > 0,
          taxis,
        },
        telegram,
      };
    }

    return null;
  }
}
