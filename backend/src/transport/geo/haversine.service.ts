import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CATALOGO_PARADAS_MARGA_MARGA, ParadaData } from './paradas-catalogo';
import { MqttService } from '../../mqtt/mqtt.service';

export interface ParadaCercanaResultado {
  parada: ParadaData;
  distanciaMetros: number;
  radioAplicadoMetros: number;
  radioAmpliado: boolean;
  googleMapsUrl: string;
  googleMapsDirectionsUrl: string;
}

@Injectable()
export class HaversineService {
  private readonly logger = new Logger(HaversineService.name);
  private supabase: SupabaseClient | null = null;
  private readonly RADIO_TIERRA_METROS = 6371000; // Radio medio de la Tierra
  private paradasCache: ParadaData[] | null = null;
  private paradasCacheExpiresAt = 0;
  private readonly PARADAS_CACHE_TTL_MS = 60_000; // 60 s de caché en memoria (R-08)

  constructor(
    @Optional() private readonly configService?: ConfigService,
    @Optional() private readonly mqttService?: MqttService,
  ) {
    const supabaseUrl =
      this.configService?.get<string>('SUPABASE_URL') || process.env.SUPABASE_URL;
    const supabaseKey =
      this.configService?.get<string>('SUPABASE_KEY') ||
      this.configService?.get<string>('SUPABASE_SERVICE_ROLE_KEY') ||
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && supabaseKey) {
      this.supabase = createClient(supabaseUrl, supabaseKey);
    }
  }

  /**
   * Tarea 2 (HU #3): Función pura de Haversine para cálculo de distancia geodésica.
   * Precisión estricta con error < 10m respecto a coordenadas de referencia.
   */
  public calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const toRad = (value: number) => (value * Math.PI) / 180;

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const radLat1 = toRad(lat1);
    const radLat2 = toRad(lat2);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(radLat1) * Math.cos(radLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const boundedA = Math.min(1, Math.max(0, a));
    const c = 2 * Math.atan2(Math.sqrt(boundedA), Math.sqrt(1 - boundedA));
    const distance = this.RADIO_TIERRA_METROS * c;

    return Math.round(distance * 10) / 10; // Precisión con 1 decimal
  }

  /**
   * Tarea 6 (HU #3): Validación estricta de coordenadas geográficas.
   * Rechaza coordenadas fuera de rangos válidos o fuera de la región.
   */
  public validateCoordinates(latitude: unknown, longitude: unknown): boolean {
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (isNaN(lat) || isNaN(lng) || !isFinite(lat) || !isFinite(lng)) {
      return false;
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return false;
    }

    // Validación de zona geográfica correspondiente a Chile Central (Valparaíso - Marga Marga)
    // Permite uso de pruebas y ubicaciones razonables en Chile (-17 a -56 latitud, -76 a -66 longitud)
    const enChile = lat >= -56 && lat <= -17 && lng >= -76 && lng <= -66;
    return enChile;
  }

  /**
   * Genera el enlace a Google Maps nativo universal (evita error 404).
   */
  public generateGoogleMapsLink(lat: number, lng: number): string {
    return `https://maps.google.com/?q=${lat},${lng}`;
  }

  /**
   * Genera enlace de navegación a pie hacia la parada para la app nativa (evita error 404)
   */
  public generateWalkingDirectionsLink(
    userLat: number,
    userLng: number,
    destLat: number,
    destLng: number,
  ): string {
    return `https://maps.google.com/maps?saddr=${userLat},${userLng}&daddr=${destLat},${destLng}&dirflg=w`;
  }

  /**
   * Obtiene la lista de paradas desde Supabase o el catálogo de contingencia
   */
  async getParadasList(): Promise<ParadaData[]> {
    if (this.supabase) {
      if (this.paradasCache && Date.now() < this.paradasCacheExpiresAt) {
        return this.paradasCache;
      }

      try {
        let timeoutId: NodeJS.Timeout;
        const fetchPromise = this.supabase
          .from('parada')
          .select('*')
          .eq('activo', true)
          .eq('verificado', true)
          .not('fuente_url', 'is', null);

        const timeoutPromise = new Promise<{ data: any; error: any }>((resolve) => {
          timeoutId = setTimeout(() => resolve({ data: null, error: new Error('Timeout Supabase') }), 1200);
          timeoutId.unref?.();
        });

        const { data, error } = (await Promise.race([fetchPromise, timeoutPromise])) as any;
        clearTimeout(timeoutId!);

        if (!error && Array.isArray(data) && data.length > 0) {
          const verifiedParadas = data.filter((p) => {
            const lat = Number(p.latitud);
            const lng = Number(p.longitud);
            return p.verificado === true
              && typeof p.fuente_url === 'string'
              && p.fuente_url.startsWith('https://')
              && Number.isFinite(lat)
              && Number.isFinite(lng)
              && lat >= -56 && lat <= -17
              && lng >= -76 && lng <= -66;
          }).map((p) => ({
            idParada: p.id_parada,
            codigoParada: p.codigo_parada || p.id_parada,
            nombre: p.nombre,
            direccion: p.direccion,
            latitud: Number(p.latitud),
            longitud: Number(p.longitud),
            comuna: p.comuna,
            esPuntoSeguro: Boolean(p.es_punto_seguro),
            tipoParada: p.tipo_parada,
            lineasAsociadas: p.lineas_asociadas,
            verificado: true,
            fuenteUrl: p.fuente_url,
          }));
          if (verifiedParadas.length > 0) {
            this.paradasCache = verifiedParadas;
            this.paradasCacheExpiresAt = Date.now() + this.PARADAS_CACHE_TTL_MS;
          }
          return verifiedParadas;
        }
      } catch (err) {
        this.logger.warn(`Error al consultar paradas en Supabase: ${err}. Usando contingencia local.`);
      }
    }

    return CATALOGO_PARADAS_MARGA_MARGA.filter(
      (parada) => parada.verificado && Boolean(parada.fuenteUrl?.startsWith('https://')),
    );
  }

  private matchesComuna(paradaComuna?: string | null, targetComuna?: string): boolean {
    if (!targetComuna || !targetComuna.trim()) return true;
    if (!paradaComuna) return false;
    const norm = (val: string) =>
      val.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    return norm(paradaComuna) === norm(targetComuna);
  }

  /**
   * Tareas 2, 5 y 7 (HU #3): Encuentra la parada más cercana con radio progresivo (500m inicial).
   * Si se indica comuna (ej. "Quilpué"), restringe estrictamente la búsqueda a paraderos de esa comuna.
   * Si es para radiotaxi (soloPuntosSeguros: true), prioriza puntos seguros de espera.
   */
  async findClosestStop(
    userLat: number,
    userLng: number,
    options: {
      radioInicialMetros?: number;
      soloPuntosSeguros?: boolean;
      comuna?: string;
    } = {},
  ): Promise<ParadaCercanaResultado | null> {
    if (!this.validateCoordinates(userLat, userLng)) {
      throw new Error('Coordenadas geográficas inválidas o fuera de rango.');
    }

    // HU #6 Tarea 3: Publicación desacoplada del cálculo geodésico hacia MQTT
    if (this.mqttService) {
      this.mqttService.publishTransportCalc({ lat: userLat, lng: userLng }, options);
    }

    const paradas = await this.getParadasList();
    const candidatas = paradas.filter((p) => {
      if (!p.verificado || !Boolean(p.fuenteUrl?.startsWith('https://'))) return false;
      if (options.soloPuntosSeguros && !p.esPuntoSeguro) return false;
      if (!this.matchesComuna(p.comuna, options.comuna)) return false;
      return true;
    });

    if (candidatas.length === 0) {
      if (this.mqttService) {
        this.mqttService.publishTransportResponse(null, { userLat, userLng, options });
      }
      return null;
    }

    // Calcular distancias exactas para todas las paradas
    const conDistancia = candidatas.map((p) => ({
      parada: p,
      distanciaMetros: this.calculateDistance(userLat, userLng, p.latitud, p.longitud),
    }));

    conDistancia.sort((a, b) => a.distanciaMetros - b.distanciaMetros);

    const masCercana = conDistancia[0];
    const radioInicial = options.radioInicialMetros || 500;

    const estaEnRadioInicial = masCercana.distanciaMetros <= radioInicial;
    const radioFinalAplicado = estaEnRadioInicial
      ? radioInicial
      : Math.ceil(masCercana.distanciaMetros / 500) * 500;

    const result: ParadaCercanaResultado = {
      parada: masCercana.parada,
      distanciaMetros: masCercana.distanciaMetros,
      radioAplicadoMetros: radioFinalAplicado,
      radioAmpliado: !estaEnRadioInicial,
      googleMapsUrl: this.generateGoogleMapsLink(
        masCercana.parada.latitud,
        masCercana.parada.longitud,
      ),
      googleMapsDirectionsUrl: this.generateWalkingDirectionsLink(
        userLat,
        userLng,
        masCercana.parada.latitud,
        masCercana.parada.longitud,
      ),
    };

    if (this.mqttService) {
      this.mqttService.publishTransportResponse(result, { userLat, userLng, options });
    }

    return result;
  }

  async findClosestStops(
    userLat: number,
    userLng: number,
    options: {
      lineasPermitidas: string[];
      radioInicialMetros?: number;
      maxResultados?: number;
      comuna?: string;
    },
  ): Promise<ParadaCercanaResultado[]> {
    if (!this.validateCoordinates(userLat, userLng)) {
      throw new Error('Coordenadas geográficas inválidas o fuera de rango.');
    }

    const lineas = [...new Set(options.lineasPermitidas.map((linea) => linea.trim()).filter(Boolean))];
    if (lineas.length === 0) return [];

    const paradas = (await this.getParadasList()).filter((parada) =>
      this.matchesComuna(parada.comuna, options.comuna),
    );
    const radioInicial = options.radioInicialMetros || 500;
    const resultados = lineas.flatMap((linea) => {
      const lineaNorm = linea.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const escapedLinea = lineaNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const exactLineRegex = new RegExp(`(?:^|[^a-z0-9])${escapedLinea}(?:$|[^a-z0-9])`, 'i');
      const candidatas = paradas.filter((parada) => {
        const asociadas = (parada.lineasAsociadas || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return parada.verificado
          && Boolean(parada.fuenteUrl?.startsWith('https://'))
          && exactLineRegex.test(asociadas);
      });

      const masCercana = candidatas
        .map((parada) => ({
          parada,
          distanciaMetros: this.calculateDistance(
            userLat,
            userLng,
            parada.latitud,
            parada.longitud,
          ),
        }))
        .sort((a, b) => a.distanciaMetros - b.distanciaMetros)[0];

      if (!masCercana) return [];

      const radioAmpliado = masCercana.distanciaMetros > radioInicial;
      const radioAplicadoMetros = radioAmpliado
        ? Math.ceil(masCercana.distanciaMetros / 500) * 500
        : radioInicial;

      return [{
        parada: {
          ...masCercana.parada,
          lineasAsociadas: linea,
        },
        distanciaMetros: masCercana.distanciaMetros,
        radioAplicadoMetros,
        radioAmpliado,
        googleMapsUrl: this.generateGoogleMapsLink(
          masCercana.parada.latitud,
          masCercana.parada.longitud,
        ),
        googleMapsDirectionsUrl: this.generateWalkingDirectionsLink(
          userLat,
          userLng,
          masCercana.parada.latitud,
          masCercana.parada.longitud,
        ),
      }];
    });

    return resultados
      .sort((a, b) => a.distanciaMetros - b.distanciaMetros)
      .slice(0, Math.min(3, Math.max(1, options.maxResultados || 3)));
  }
}
