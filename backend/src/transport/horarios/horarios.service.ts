import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface FranjaHoraria {
  dias: string;
  inicio: string; // Formato "HH:mm" (ej: "06:30")
  termino: string; // Formato "HH:mm" (ej: "21:00")
  tipoDia: 'semana' | 'sabado' | 'domingo';
}

export interface HorarioStatusResult {
  isOutOfService: boolean;
  status: 'EN_SERVICIO' | 'FUERA_DE_HORARIO';
  badgeText: string;
  detail: string;
  currentTime: string;
  franjaActiva: FranjaHoraria | null;
  horarios: FranjaHoraria[];
  linea?: string;
  empresa?: string;
}

@Injectable()
export class HorariosService {
  private supabase: SupabaseClient | null = null;
  private readonly logger = new Logger(HorariosService.name);

  constructor(@Optional() private configService?: ConfigService) {
    if (this.configService) {
      const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
      const supabaseKey =
        this.configService.get<string>('SUPABASE_KEY') ||
        this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY');

      if (supabaseUrl && supabaseKey) {
        this.supabase = createClient(supabaseUrl, supabaseKey);
      }
    }
  }

  private readonly defaultHorarios: FranjaHoraria[] = [
    {
      dias: 'Lunes a Viernes',
      inicio: '06:30',
      termino: '21:00',
      tipoDia: 'semana',
    },
    {
      dias: 'Sábados',
      inicio: '07:00',
      termino: '20:30',
      tipoDia: 'sabado',
    },
    {
      dias: 'Domingos y Festivos',
      inicio: '07:30',
      termino: '20:00',
      tipoDia: 'domingo',
    },
  ];

  getHorarios(): FranjaHoraria[] {
    return this.defaultHorarios;
  }

  /**
   * Método síncrono heredado: ya no devuelve horarios hardcodeados sin fuente oficial.
   * Usar `getLineasResumenVerificadas(comuna)` para consultar líneas y horarios verificados en Supabase.
   */
  getLineasResumen(_comuna?: string): Array<{ linea: string; recorrido: string; horarios: string; comuna: string }> {
    return [];
  }

  /**
   * Obtiene desde Supabase únicamente líneas con recorrido verificado (`verificado = true`,
   * `fuente_url` HTTPS y `evidencia_fuente`) junto a sus franjas oficiales de `horario_servicio`.
   */
  async getLineasResumenVerificadas(
    comuna?: string,
  ): Promise<Array<{ linea: string; recorrido: string; horarios: string; comuna: string }>> {
    if (!this.supabase) {
      return [];
    }

    try {
      let timeoutId: NodeJS.Timeout;
      const fetchPromise = this.supabase
        .from('recorrido_transporte')
        .select(`
          id_transporte,
          nombre_recorrido,
          calles_principales,
          frecuencia,
          pasa_hospital_quilpue,
          fuente_url,
          evidencia_fuente,
          medio_transporte (
            nombre_linea
          )
        `)
        .eq('activo', true)
        .eq('verificado', true)
        .not('fuente_url', 'is', null)
        .not('evidencia_fuente', 'is', null)
        .order('pasa_hospital_quilpue', { ascending: false })
        .limit(30);

      const timeoutPromise = new Promise<{ data: any; error: any }>((resolve) => {
        timeoutId = setTimeout(
          () => resolve({ data: null, error: new Error('Timeout consultando recorridos verificados') }),
          1500,
        );
        timeoutId.unref?.();
      });

      const { data: recorridos, error } = (await Promise.race([fetchPromise, timeoutPromise])) as any;
      clearTimeout(timeoutId!);

      if (error || !Array.isArray(recorridos) || recorridos.length === 0) {
        return [];
      }

      const verified = recorridos.filter(
        (r: any) =>
          typeof r.fuente_url === 'string' &&
          r.fuente_url.startsWith('https://') &&
          typeof r.evidencia_fuente === 'string' &&
          r.evidencia_fuente.trim().length > 0,
      );

      const normComuna = comuna
        ? comuna.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        : '';

      const filtered = normComuna
        ? verified.filter((r: any) => {
            const haystack = `${r.nombre_recorrido || ''} ${r.calles_principales || ''}`
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
            if (normComuna.includes('villa') || normComuna.includes('alemana') || normComuna.includes('penablanca')) {
              return haystack.includes('villa alemana') || haystack.includes('penablanca');
            }
            if (normComuna.includes('limache')) {
              return haystack.includes('limache');
            }
            if (normComuna.includes('olmue')) {
              return haystack.includes('olmue');
            }
            if (normComuna.includes('quilpue')) {
              return haystack.includes('quilpue');
            }
            return true;
          })
        : verified;

      const selected = filtered.slice(0, 6);
      if (selected.length === 0) {
        return [];
      }

      const ids = selected.map((r: any) => r.id_transporte).filter(Boolean);
      const { data: horariosRows } = await this.supabase
        .from('horario_servicio')
        .select('id_transporte, tipo_dia, hora_inicio, hora_termino')
        .in('id_transporte', ids)
        .eq('activo', true);

      const horariosByTransporte = new Map<string, Record<string, string>>();
      for (const h of (horariosRows || []) as any[]) {
        if (!horariosByTransporte.has(h.id_transporte)) {
          horariosByTransporte.set(h.id_transporte, {});
        }
        horariosByTransporte.get(h.id_transporte)![h.tipo_dia] = `${h.hora_inicio}-${h.hora_termino}`;
      }

      return selected.map((r: any) => {
        const mt = Array.isArray(r.medio_transporte) ? r.medio_transporte[0] : r.medio_transporte;
        const hMap = horariosByTransporte.get(r.id_transporte) || {};
        const franjaParts = [
          hMap.semana ? `Lun–Vie ${hMap.semana}` : null,
          hMap.sabado ? `Sáb ${hMap.sabado}` : null,
          hMap.domingo ? `Dom ${hMap.domingo}` : null,
        ].filter(Boolean);

        const horariosTexto =
          franjaParts.length > 0
            ? `${franjaParts.join(' · ')}${r.frecuencia ? ` (${r.frecuencia})` : ''}`
            : r.frecuencia || 'Horario oficial DTPR disponible por línea';

        const comunaMatch = String(r.calles_principales || '').match(/Comunas:\s*([^.]+)/i);
        return {
          linea: mt?.nombre_linea || r.nombre_recorrido,
          recorrido: r.nombre_recorrido,
          horarios: horariosTexto,
          comuna: comunaMatch ? comunaMatch[1].trim() : comuna || 'Marga Marga',
        };
      });
    } catch (err) {
      this.logger.warn(`Error al consultar resumen verificado de horarios: ${err}`);
      return [];
    }
  }

  /**
   * Obtiene los horarios desde Supabase para una línea específica o el general.
   */
  async getHorariosPorLinea(linea?: string): Promise<{ franjas: FranjaHoraria[]; nombreLinea: string; empresa: string }> {
    const defaultRes = {
      franjas: this.defaultHorarios,
      nombreLinea: linea ? `Microbús ${linea} (Quilpué - Villa Alemana)` : 'Servicio de Microbuses en General (Quilpué - Villa Alemana)',
      empresa: linea ? 'Transporte Metropolitano de Valparaíso' : 'Transporte Público Marga Marga',
    };

    if (!this.supabase) {
      return defaultRes;
    }

    try {
      let query = this.supabase
        .from('horario_servicio')
        .select(`
          tipo_dia,
          dias,
          hora_inicio,
          hora_termino,
          id_transporte,
          medio_transporte (
            nombre_linea,
            tipo_transporte,
            empresa_operadora
          )
        `);

      if (linea) {
        // Formatear búsqueda de línea, por ej. 'C02', '108', '111', 'Q02', '105-D'
        const num = parseInt(linea, 10);
        const padded = !isNaN(num) ? String(num).padStart(2, '0') : linea;
        query = query.or(`id_transporte.ilike.%${padded}%,id_transporte.ilike.%${linea}%`);
      }

      let timeoutId: NodeJS.Timeout;
      const fetchPromise = query;
      const timeoutPromise = new Promise<{ data: any; error: any }>((resolve) => {
        timeoutId = setTimeout(
          () => resolve({ data: null, error: new Error('Timeout consultando Supabase') }),
          1500,
        );
        timeoutId.unref?.();
      });

      const { data, error } = (await Promise.race([fetchPromise, timeoutPromise])) as any;
      clearTimeout(timeoutId!);

      if (error || !data || data.length === 0) {
        if (error) this.logger.warn(`Error al consultar horario_servicio: ${error.message}`);
        return defaultRes;
      }

      // Mapear franjas
      const franjasMap = new Map<string, FranjaHoraria>();
      let detectedLinea = linea ? defaultRes.nombreLinea : 'Servicio de Microbuses en General (Quilpué - Villa Alemana)';
      let detectedEmpresa = linea ? defaultRes.empresa : 'Transporte Público Marga Marga';

      for (const row of data as any[]) {
        if (linea && row.medio_transporte) {
          const mt = Array.isArray(row.medio_transporte) ? row.medio_transporte[0] : row.medio_transporte;
          if (mt?.nombre_linea) detectedLinea = `Microbús ${mt.nombre_linea}`;
          if (mt?.empresa_operadora) detectedEmpresa = mt.empresa_operadora;
        }

        if (!franjasMap.has(row.tipo_dia)) {
          franjasMap.set(row.tipo_dia, {
            tipoDia: row.tipo_dia,
            dias: row.dias,
            inicio: row.hora_inicio,
            termino: row.hora_termino,
          });
        }
      }

      const franjas = Array.from(franjasMap.values());
      return {
        franjas: franjas.length >= 3 ? franjas : this.defaultHorarios,
        nombreLinea: detectedLinea,
        empresa: detectedEmpresa,
      };
    } catch (err) {
      this.logger.error(`Error inesperado al consultar horarios de Supabase: ${err}`);
      return defaultRes;
    }
  }

  /**
   * Resuelve día de la semana, hora y minuto en zona horaria America/Santiago
   * cuando se recibe un timestamp con zona explícita (UTC/offset) o sin fecha.
   * Si se entrega una fecha local sin zona o un objeto Date explícito, conserva su hora local.
   */
  private resolveLocalTimeParts(currentDate?: Date | string): {
    dayOfWeek: number;
    hours: number;
    minutes: number;
  } {
    const hasExplicitTimeZone =
      typeof currentDate === 'string' && /(?:Z|[+-]\d{2}:?\d{2})$/i.test(currentDate.trim());

    if (!currentDate || hasExplicitTimeZone) {
      const targetDate = currentDate ? new Date(currentDate) : new Date();
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Santiago',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(targetDate);

      const weekdayMap: Record<string, number> = {
        Sun: 0,
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6,
      };

      const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
      const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
      const minutes = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

      return {
        dayOfWeek: weekdayMap[weekdayStr] ?? targetDate.getDay(),
        hours: rawHour === 24 ? 0 : rawHour,
        minutes,
      };
    }

    const date = typeof currentDate === 'string' ? new Date(currentDate) : currentDate;
    return {
      dayOfWeek: date.getDay(),
      hours: date.getHours(),
      minutes: date.getMinutes(),
    };
  }

  /**
   * Compara la hora dada (o la hora del celular/servidor) con el itinerario para detectar
   * si el servicio ya terminó o está activo. Permite pasar franjas dinámicas de Supabase.
   */
  checkHorarioStatus(
    currentDate?: Date | string,
    customFranjas?: FranjaHoraria[],
    extraInfo?: { linea?: string; empresa?: string },
  ): HorarioStatusResult {
    const { dayOfWeek, hours, minutes } = this.resolveLocalTimeParts(currentDate);

    const franjasList = customFranjas && customFranjas.length > 0 ? customFranjas : this.defaultHorarios;

    const currentMinutes = hours * 60 + minutes;

    let currentFranja: FranjaHoraria | undefined;
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      currentFranja = franjasList.find((f) => f.tipoDia === 'semana');
    } else if (dayOfWeek === 6) {
      currentFranja = franjasList.find((f) => f.tipoDia === 'sabado');
    } else {
      currentFranja = franjasList.find((f) => f.tipoDia === 'domingo');
    }

    const currentTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

    if (!currentFranja) {
      return {
        isOutOfService: false,
        status: 'EN_SERVICIO',
        badgeText: 'Horario regular',
        detail: 'Horario habitual de funcionamiento.',
        currentTime,
        franjaActiva: null,
        horarios: franjasList,
        linea: extraInfo?.linea,
        empresa: extraInfo?.empresa,
      };
    }

    const [startH, startM] = currentFranja.inicio.split(':').map(Number);
    const [endH, endM] = currentFranja.termino.split(':').map(Number);

    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    const isPastEndTime = currentMinutes > endMinutes;
    const isBeforeStartTime = currentMinutes < startMinutes;
    const isOutOfService = isPastEndTime || isBeforeStartTime;

    if (isPastEndTime) {
      return {
        isOutOfService: true,
        status: 'FUERA_DE_HORARIO',
        badgeText: 'FUERA DE HORARIO',
        detail: `La última salida de hoy fue a las ${currentFranja.termino} hrs. La hora actual es ${currentTime} hrs.`,
        currentTime,
        franjaActiva: currentFranja,
        horarios: franjasList,
        linea: extraInfo?.linea,
        empresa: extraInfo?.empresa,
      };
    }

    if (isBeforeStartTime) {
      return {
        isOutOfService: true,
        status: 'FUERA_DE_HORARIO',
        badgeText: 'FUERA DE HORARIO',
        detail: `El servicio inicia hoy a las ${currentFranja.inicio} hrs. La hora actual es ${currentTime} hrs.`,
        currentTime,
        franjaActiva: currentFranja,
        horarios: franjasList,
        linea: extraInfo?.linea,
        empresa: extraInfo?.empresa,
      };
    }

    return {
      isOutOfService: false,
      status: 'EN_SERVICIO',
      badgeText: 'EN SERVICIO',
      detail: `Operando hoy con normalidad hasta las ${currentFranja.termino} hrs.`,
      currentTime,
      franjaActiva: currentFranja,
      horarios: franjasList,
      linea: extraInfo?.linea,
      empresa: extraInfo?.empresa,
    };
  }
}
