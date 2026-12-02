import { Test, TestingModule } from '@nestjs/testing';
import { ComparativeFlowService } from './comparative-flow.service';
import { RutasService } from '../transport/rutas/rutas.service';
import { ColectivosService } from '../transport/colectivos/colectivos.service';
import { TaxisService } from '../transport/taxis/taxis.service';
import { FormatterService } from '../formatter/formatter.service';
import { TelegramFormatterService } from '../formatter/telegram-formatter.service';

describe('ComparativeFlowService', () => {
  let service: ComparativeFlowService;
  let rutasService: RutasService;
  let colectivosService: ColectivosService;
  let taxisService: TaxisService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ComparativeFlowService,
        RutasService,
        ColectivosService,
        {
          provide: TaxisService,
          useValue: { getCentralesRadioTaxi: jest.fn().mockResolvedValue([]) },
        },
        FormatterService,
        TelegramFormatterService,
      ],
    }).compile();

    service = module.get<ComparativeFlowService>(ComparativeFlowService);
    rutasService = module.get<RutasService>(RutasService);
    colectivosService = module.get<ColectivosService>(ColectivosService);
    taxisService = module.get<TaxisService>(TaxisService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Gestion de sesiones de usuario', () => {
    it('debe registrar y recuperar el destino consultado por un usuario', () => {
      service.setSessionDestination('user123', 'Hospital de Quilpue');
      expect(service.getSessionDestination('user123')).toBe('Hospital de Quilpue');
    });

    it('debe limpiar la sesion cuando se solicita', () => {
      service.setSessionDestination('user123', 'Plaza de Quilpue');
      service.clearSession('user123');
      expect(service.getSessionDestination('user123')).toBeNull();
    });
  });

  describe('generateComparativeSummary', () => {
    it('debe generar el resumen comparativo de los 3 medios de transporte', async () => {
      const summary = await service.generateComparativeSummary('user123', 'Hospital de Quilpue');

      expect(summary).toBeDefined();
      expect(summary.destination).toBe('Hospital de Quilpue');
      expect(summary.comparativeData).toBeDefined();
      expect(summary.comparativeData.microbus).toBeDefined();
      expect(summary.comparativeData.colectivo).toBeDefined();
      expect(summary.comparativeData.radiotaxi).toBeDefined();

      expect(summary.comparativeData.microbus.tarifaAdultoMayor).toBe('No verificada');
      expect(summary.comparativeData.colectivo.tarifaAdultoMayor).toBe('No verificada');
      expect(summary.comparativeData.colectivo.lineas).toBe('Sin datos verificados');
      const telegramColectivoSection = summary.telegramResponse.text
        .split('2. COLECTIVO')[1]
        ?.split('3. RADIO TAXI')[0] ?? '';
      const webColectivoSection = summary.webResponse.text
        .split('*2. Colectivo')[1]
        ?.split('*3. Radio Taxi')[0] ?? '';
      expect(telegramColectivoSection).not.toContain('Adulto Mayor');
      expect(webColectivoSection).not.toContain('Adulto mayor');
      expect(summary.comparativeData.radiotaxi.tiempoEspera).toBeDefined();
      expect(summary.hasMissingVerifiedOptions).toBe(true);

      expect(summary.webResponse).toBeDefined();
      expect(summary.telegramResponse).toBeDefined();
    });
  });

  describe('processSelection', () => {
    beforeEach(() => {
      service.setSessionDestination('user123', 'Feria El Belloto');
    });

    it('debe entregar detalle de microbuses al seleccionar opcion 1 o "micro"', async () => {
      const res = await service.processSelection('user123', '1');
      expect(res).toBeDefined();
      expect(res?.selectedType).toBe('microbus');
      expect(res?.destination).toBe('Feria El Belloto');
      expect(res?.web).toBeDefined();
      expect(res?.telegram).toBeDefined();
    });

    it('debe entregar detalle de colectivos al seleccionar opcion 2 o "colectivo"', async () => {
      const res = await service.processSelection('user123', '2');
      expect(res).toBeDefined();
      expect(res?.selectedType).toBe('colectivo');
      expect(res?.destination).toBe('Feria El Belloto');
      expect(res?.web.options).toEqual([]);
      expect(res?.telegram.text).toContain('Aún no tenemos líneas de colectivos verificadas');
      expect(res?.telegram).toBeDefined();
    });

    it('debe omitir el beneficio adulto mayor en el detalle web de colectivos', async () => {
      jest.spyOn(colectivosService, 'getColectivos').mockResolvedValue([
        {
          id: 'COL-1',
          numeroLinea: 'Línea 1',
          nombreLinea: 'Centro - Los Pinos',
          comuna: 'Quilpué',
          origen: 'Centro',
          destino: 'Los Pinos',
          trazadoIda: 'Centro - Los Pinos',
          trazadoRegreso: 'Los Pinos - Centro',
          frecuenciaMinutos: 5,
          horarioInicio: '06:00',
          horarioTermino: '22:00',
          tarifaDiurna: 850,
          tarifaNocturna: 1100,
          tarifaAdultoMayor: 600,
          accesibleAdultoMayor: false,
          paraderosPrincipales: [],
          fuenteUrl: 'https://example.com',
        },
      ]);

      const result = await service.processSelection('user123', '2');

      expect(result?.web.text).toContain('Tarifa general: *$850*');
      expect(result?.web.text).not.toContain('Adulto Mayor');
      expect(result?.web.text).not.toContain('$600');
    });

    it('debe advertir cuando no hay centrales de radiotaxi verificadas', async () => {
      const res = await service.processSelection('user123', '3');
      expect(res).toBeDefined();
      expect(res?.selectedType).toBe('radiotaxi');
      expect(res?.web.showRadioTaxis).toBe(false);
      expect(res?.web.taxis).toEqual([]);
      expect(res?.web.text).toContain('contacto y autorización verificados');
      expect(res?.telegram).toBeDefined();
    });

    it('debe devolver null para una entrada que no corresponde a seleccion valida', async () => {
      const res = await service.processSelection('user123', 'opcion desconocida');
      expect(res).toBeNull();
    });

    it('debe propagar la frecuencia verificada DTPR de microbuses en resumen y detalle', async () => {
      jest.spyOn(rutasService, 'getRoutesForDestination').mockResolvedValue([
        {
          linea: 'Línea 107',
          recorrido: 'Acceso directo Hospital de Quilpué: PR-Q-054',
          tipo: 'Microbús',
          frecuencia: 'Cada ~15 min (136 viajes/día hábil DTPR)',
          fuenteUrl: 'https://dtpr.gob.cl',
        },
      ]);

      const summary = await service.generateComparativeSummary('user_gtfs', 'Hospital de Quilpué');
      expect(summary.comparativeData.microbus.lineas).toContain('Línea 107');
      expect(summary.comparativeData.microbus.frecuencia).toBe('Cada ~15 min (136 viajes/día hábil DTPR)');

      const detail = await service.processSelection('user_gtfs', '1');
      expect(detail?.telegram.text).toContain('Cada ~15 min (136 viajes/día hábil DTPR)');
    });
  });
});
