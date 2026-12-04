import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as fs from 'fs';
import { createMovitechKeyboard, TelegramService } from './telegram.service';
import { TelegramUpdate } from './telegram.interface';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('TelegramService', () => {
  let service: TelegramService;
  let configService: ConfigService;

  const mockSecret = 'super_secret_telegram_webhook_token_2026';
  const mockBotToken = '123456789:ABCdefGHIjklMNOpqrs';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TelegramService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'TELEGRAM_BOT_TOKEN') return mockBotToken;
              if (key === 'TELEGRAM_WEBHOOK_SECRET') return mockSecret;
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<TelegramService>(TelegramService);
    configService = module.get<ConfigService>(ConfigService);
    jest.clearAllMocks();
  });

  describe('Instanciación', () => {
    it('debe estar definido correctamente', () => {
      expect(service).toBeDefined();
    });

    describe('createMovitechKeyboard', () => {
      it('ofrece destinos y compartir ubicación con etiquetas visibles, sin simulaciones en producción', () => {
        const keyboard = createMovitechKeyboard(false);
        const labels = keyboard.keyboard.flat().map((button) => button.text);

        expect(labels).toContain('📍 Compartir mi ubicación');
        expect(labels).toContain('🚉 Estación Quilpué');
        expect(labels).toContain('🏛️ Plaza de Quilpué');
        expect(labels).toContain('🏬 Mall Plaza del Sol');
        expect(labels).toContain('🏢 Municipalidad de Quilpué');
        expect(labels).toContain('📍 Belloto Sur');
        expect(labels).toContain('🏥 Hospital de Quilpué');
        expect(labels.some((label) => label.startsWith('📍 Simular'))).toBe(false);
      });

      it('mantiene oculta la simulación por defecto y ofrece la Estación solo al solicitarla', () => {
        const standardLabels = createMovitechKeyboard().keyboard.flat().map((button) => button.text);
        const demoLabels = createMovitechKeyboard(true).keyboard.flat().map((button) => button.text);

        expect(standardLabels).not.toContain('🧪 Simular desde Estación Quilpué');
        expect(demoLabels).toContain('🧪 Simular desde Estación Quilpué');
      });
    });
  });

  describe('validateSecretToken', () => {
    it('debe validar exitosamente cuando el header coincide con el secreto', () => {
      const isValid = service.validateSecretToken(mockSecret, undefined);
      expect(isValid).toBe(true);
    });

    it('debe validar exitosamente cuando el parámetro query coincide con el secreto', () => {
      const isValid = service.validateSecretToken(undefined, mockSecret);
      expect(isValid).toBe(true);
    });

    it('debe rechazar la validación si el token es erróneo', () => {
      const isValid = service.validateSecretToken('token_falso', undefined);
      expect(isValid).toBe(false);
    });

    it('debe rechazar la validación si no se proporciona ningún token', () => {
      const isValid = service.validateSecretToken(undefined, undefined);
      expect(isValid).toBe(false);
    });

    it('debe permitir la solicitud si TELEGRAM_WEBHOOK_SECRET no fue configurado', async () => {
      const permissiveModule = await Test.createTestingModule({
        providers: [
          TelegramService,
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn().mockReturnValue(''),
            },
          },
        ],
      }).compile();

      const permissiveService = permissiveModule.get<TelegramService>(TelegramService);
      expect(permissiveService.validateSecretToken('cualquiera')).toBe(true);
    });
  });

  describe('extractIncomingMessage', () => {
    it('debe extraer chatId, text y remitente desde un update con message', () => {
      const update: TelegramUpdate = {
        update_id: 10001,
        message: {
          message_id: 42,
          date: 1710000000,
          chat: { id: 987654321, type: 'private' },
          from: {
            id: 987654321,
            is_bot: false,
            first_name: 'Don',
            last_name: 'Pedro',
            username: 'donpedro',
          },
          text: '¿Cómo llego al Hospital Santo Tomás?',
        },
      };

      const parsed = service.extractIncomingMessage(update);

      expect(parsed).toBeDefined();
      expect(parsed?.chatId).toBe(987654321);
      expect(parsed?.text).toBe('¿Cómo llego al Hospital Santo Tomás?');
      expect(parsed?.senderName).toBe('Don Pedro');
      expect(parsed?.username).toBe('donpedro');
      expect(parsed?.messageId).toBe(42);
    });

    it('debe extraer datos correctamente desde un edited_message', () => {
      const update: TelegramUpdate = {
        update_id: 10002,
        edited_message: {
          message_id: 43,
          date: 1710000010,
          chat: { id: 987654321, type: 'private' },
          from: {
            id: 987654321,
            is_bot: false,
            first_name: 'Marta',
          },
          text: 'Micro a la plaza',
        },
      };

      const parsed = service.extractIncomingMessage(update);

      expect(parsed).toBeDefined();
      expect(parsed?.chatId).toBe(987654321);
      expect(parsed?.text).toBe('Micro a la plaza');
      expect(parsed?.senderName).toBe('Marta');
    });

    it('debe recortar espacios en blanco (trim) en el mensaje recibido', () => {
      const update: TelegramUpdate = {
        update_id: 10003,
        message: {
          message_id: 44,
          date: 1710000020,
          chat: { id: 111, type: 'private' },
          text: '   horarios buses   ',
        },
      };

      const parsed = service.extractIncomingMessage(update);
      expect(parsed?.text).toBe('horarios buses');
    });

    it('debe devolver null si el update no contiene texto (ej: sticker o foto sin texto)', () => {
      const update: TelegramUpdate = {
        update_id: 10004,
        message: {
          message_id: 45,
          date: 1710000030,
          chat: { id: 111, type: 'private' },
        },
      };

      expect(service.extractIncomingMessage(update)).toBeNull();
    });

    it('debe devolver null si el texto solo contiene espacios en blanco', () => {
      const update: TelegramUpdate = {
        update_id: 10005,
        message: {
          message_id: 46,
          date: 1710000040,
          chat: { id: 111, type: 'private' },
          text: '    ',
        },
      };

      expect(service.extractIncomingMessage(update)).toBeNull();
    });

    it('debe devolver null si el update está vacío o es inválido', () => {
      expect(service.extractIncomingMessage({} as TelegramUpdate)).toBeNull();
    });

    it('debe detectar notas de voz y extraer file_id y duración con isVoice: true', () => {
      const update: TelegramUpdate = {
        update_id: 10006,
        message: {
          message_id: 47,
          date: 1710000050,
          chat: { id: 222, type: 'private' },
          from: { id: 222, is_bot: false, first_name: 'Alberto' },
          voice: { file_id: 'voice_file_123', duration: 4 },
        },
      };

      const parsed = service.extractIncomingMessage(update);
      expect(parsed).not.toBeNull();
      expect(parsed?.isVoice).toBe(true);
      expect(parsed?.fileId).toBe('voice_file_123');
      expect(parsed?.chatId).toBe(222);
      expect(parsed?.senderName).toBe('Alberto');
    });

    it('debe detectar archivos de audio (msg.audio) y extraer file_id y mime_type', () => {
      const update: TelegramUpdate = {
        update_id: 10007,
        message: {
          message_id: 48,
          date: 1710000060,
          chat: { id: 222, type: 'private' },
          from: { id: 222, is_bot: false, first_name: 'Alberto' },
          audio: { file_id: 'audio_opus_456', duration: 12, mime_type: 'audio/ogg' },
        },
      };

      const parsed = service.extractIncomingMessage(update);
      expect(parsed).not.toBeNull();
      expect(parsed?.isVoice).toBe(true);
      expect(parsed?.fileId).toBe('audio_opus_456');
      expect(parsed?.mimeType).toBe('audio/ogg');
    });
  });

  describe('handleIncomingUpdate', () => {
    it('debe procesar exitosamente un update válido devolviendo chatId y text', async () => {
      const update: TelegramUpdate = {
        update_id: 20001,
        message: {
          message_id: 50,
          date: 1710000100,
          chat: { id: 555666, type: 'private' },
          text: 'horarios de la linea 02',
        },
      };

      const result = await service.handleIncomingUpdate(update);

      expect(result.processed).toBe(true);
      expect(result.chatId).toBe(555666);
      expect(result.text).toBe('horarios de la linea 02');
    });

    it('debe responder con mensaje de orientación cuando la nota de voz no incluye file_id', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { ok: true, result: { message_id: 102 } },
      });

      const update: TelegramUpdate = {
        update_id: 20004,
        message: {
          message_id: 88,
          date: 1710000300,
          chat: { id: 333444, type: 'private' },
          from: { id: 333444, is_bot: false, first_name: 'Elena' },
          voice: {} as any,
        },
      };

      const result = await service.handleIncomingUpdate(update);

      expect(result.processed).toBe(true);
      expect(result.sent).toBe(true);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/sendMessage'),
        expect.objectContaining({
          chat_id: 333444,
          text: expect.stringContaining('Mensaje de voz recibido'),
          parse_mode: 'HTML',
        }),
      );
    });

    it('debe procesar nota de voz con file_id descargando, transcribiendo y respondiendo', async () => {
      mockedAxios.get.mockImplementation((url: string) => {
        if (url.includes('/getFile')) {
          return Promise.resolve({
            data: { ok: true, result: { file_path: 'voice/sample_note.oga' } },
          });
        }
        if (url.includes('/file/bot')) {
          return Promise.resolve({
            data: Buffer.from('¿Cómo llego al hospital?'),
          });
        }
        return Promise.reject(new Error(`URL no manejada: ${url}`));
      });

      mockedAxios.post.mockResolvedValue({
        data: { ok: true, result: { message_id: 103 } },
      });

      const update: TelegramUpdate = {
        update_id: 20004,
        message: {
          message_id: 88,
          date: 1710000300,
          chat: { id: 333444, type: 'private' },
          from: { id: 333444, is_bot: false, first_name: 'Elena' },
          voice: { file_id: 'voice_abc_123', duration: 3 },
        },
      };

      const result = await service.handleIncomingUpdate(update);

      expect(result.processed).toBe(true);
      expect(result.chatId).toBe(333444);
    });

    it('debe responder automáticamente con mensaje de bienvenida al recibir "hola bot"', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { ok: true, result: { message_id: 101 } },
      });

      const mockFormatter = {
        formatWelcomeMessage: jest.fn().mockReturnValue({
          text: '👋 ¡Hola! Te damos la bienvenida a Movitech Limache.',
          parse_mode: 'HTML',
        }),
      };

      const mockNlp = {
        processQuery: jest.fn().mockReturnValue({
          intent: 'Saludo',
          destination: null,
        }),
      };

      const activeModule = await Test.createTestingModule({
        providers: [
          TelegramService,
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn().mockReturnValue(mockBotToken),
            },
          },
          { provide: 'TelegramFormatterService', useValue: mockFormatter },
          { provide: 'NlpService', useValue: mockNlp },
        ],
      }).compile();

      const activeService = new TelegramService(
        activeModule.get<ConfigService>(ConfigService),
        mockFormatter as any,
        mockNlp as any,
      );

      const update: TelegramUpdate = {
        update_id: 20003,
        message: {
          message_id: 70,
          date: 1710000200,
          chat: { id: 777888, type: 'private' },
          from: { id: 777888, is_bot: false, first_name: 'Rosa' },
          text: 'hola bot',
        },
      };

      const result = await activeService.handleIncomingUpdate(update);

      expect(result.processed).toBe(true);
      expect(result.sent).toBe(true);
      expect(mockFormatter.formatWelcomeMessage).toHaveBeenCalledWith('Rosa');
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/sendMessage'),
        expect.objectContaining({
          chat_id: 777888,
          text: expect.stringContaining('Movitech Limache'),
          parse_mode: 'HTML',
        }),
      );
    });
  });

  describe('sendMessage', () => {
    it('debe llamar a axios.post con el payload correcto y retornar true', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { ok: true, result: { message_id: 99 } },
      });

      const success = await service.sendMessage(
        123456,
        '<b>Hola</b> Limache',
        'HTML',
      );

      expect(success).toBe(true);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        `https://api.telegram.org/bot${mockBotToken}/sendMessage`,
        {
          chat_id: 123456,
          text: '<b>Hola</b> Limache',
          parse_mode: 'HTML',
          link_preview_options: { is_disabled: true },
        },
      );
    });

    it('debe manejar errores HTTP de axios sin romper la aplicación y retornar false', async () => {
      mockedAxios.post.mockRejectedValueOnce(new Error('Network connection timeout'));

      const success = await service.sendMessage(123456, 'Mensaje de prueba');

      expect(success).toBe(false);
    });
  });

  describe('syncTelegramEventWithRoutes (Tarea 3 - HU #54)', () => {
    let activeService: TelegramService;
    let mockRutasService: any;
    let mockNlpService: any;
    let mockFormatterService: any;
    let mockHorariosService: any;
    let mockTaxisService: any;

    beforeEach(async () => {
      mockRutasService = {
        getRoutesForDestination: jest.fn().mockResolvedValue([
          {
            linea: 'Línea 01',
            recorrido: 'Terminal Victoria, Urmeneta, Estación Limache',
            tipo: 'Microbús Agdabus',
          },
          {
            linea: 'Línea 02',
            recorrido: 'República, San Francisco, Cajón Grande',
            tipo: 'Microbús Agdabus',
          },
        ]),
      };

      mockNlpService = {
        processQuery: jest.fn((text: string) => {
          if (text.includes('hospital') || text.includes('plaza') || text.includes('centro')) {
            return { intent: 'Buscar Ruta', destination: 'Hospital Santo Tomás' };
          }
          if (text.includes('taxi')) {
            return { intent: 'Consultar RadioTaxi', destination: null };
          }
          if (text.includes('horario')) {
            return { intent: 'Consultar Horario', destination: null, linea: '01' };
          }
          if (text.includes('hola') || text.startsWith('/start')) {
            return { intent: 'Saludo', destination: null };
          }
          return { intent: 'unknown', destination: null };
        }),
      };

      mockFormatterService = {
        formatRouteResponse: jest.fn((dest: string, routes: any[], mode: any) => {
          if (routes.length === 0) {
            return {
              text: '🚌 Disculpa, no encontré recorridos directos.',
              parse_mode: mode || 'HTML',
            };
          }
          if (mode === 'Markdown') {
            return {
              text: `🚌 *OPCIONES DE TRANSPORTE A: ${dest.toUpperCase()}*\n📍 *Pasa por:* ${routes[0].recorrido}\n⏱️ *Horario:* 06:30 - 21:00\n💰 *Tarifa:* $150`,
              parse_mode: 'Markdown',
            };
          }
          return {
            text: `🚌 <b>OPCIONES DE TRANSPORTE A: ${dest.toUpperCase()}</b>\n📍 <b>Pasa por:</b> ${routes[0].recorrido}\n⏱️ <b>Horario:</b> 06:30 - 21:00\n💰 <b>Tarifa:</b> $150`,
            parse_mode: 'HTML',
          };
        }),
        formatWelcomeMessage: jest.fn().mockReturnValue({
          text: '👋 ¡Hola! Te damos la bienvenida a <b>Movitech Limache</b>.',
          parse_mode: 'HTML',
        }),
        formatRadioTaxisResponse: jest.fn().mockReturnValue({
          text: '🚕 <b>DIRECTORIO DE RADIO TAXIS - LIMACHE</b>',
          parse_mode: 'HTML',
        }),
        formatHorarioResponse: jest.fn().mockReturnValue({
          text: '⏱️ <b>HORARIOS DE OPERACIÓN - MICROBUSES LIMACHE</b>',
          parse_mode: 'HTML',
        }),
      };

      mockHorariosService = {
        getHorariosPorLinea: jest.fn().mockResolvedValue({
          nombreLinea: 'Línea 01',
          empresa: 'Agdabus',
          franjas: [],
        }),
        checkHorarioStatus: jest.fn().mockReturnValue({
          isOutOfService: false,
          badgeText: 'EN SERVICIO',
          detail: 'Operando',
          linea: 'Línea 01',
          horarios: [],
        }),
      };

      mockTaxisService = {
        getCentralesRadioTaxi: jest.fn().mockResolvedValue([
          {
            nombre: 'Radio Taxi Limache',
            telefono: '+56322626021',
            direccionBase: 'Porvenir 574',
          },
        ]),
      };

      activeService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        mockFormatterService,
        mockNlpService,
        mockRutasService,
        mockHorariosService,
        mockTaxisService,
      );
    });

    it('debe conectar con RutasService y enviar respuesta enriquecida ante consulta de destino (CA-54.2)', async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { ok: true } });

      const result = await activeService.syncTelegramEventWithRoutes(
        123456,
        '¿Cómo llego al hospital?',
        'Don Juan',
      );

      expect(result.success).toBe(true);
      expect(result.intent).toBe('Buscar Ruta');
      expect(mockRutasService.getRoutesForDestination).toHaveBeenCalledWith('Hospital Santo Tomás');
      expect(result.replyText).toContain('🚌');
      expect(result.replyText).toContain('📍');
      expect(result.replyText).toContain('⏱️');
      expect(result.replyText).toContain('💰');
      expect(result.replyText).toContain('<b>OPCIONES DE TRANSPORTE');
    });

    it('debe soportar parse_mode: Markdown si es requerido por el cliente', async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { ok: true } });

      const result = await activeService.syncTelegramEventWithRoutes(
        123456,
        '¿Cómo llego a la plaza?',
        'María',
        'Markdown',
      );

      expect(result.success).toBe(true);
      expect(result.parseMode).toBe('Markdown');
      expect(result.replyText).toContain('*OPCIONES DE TRANSPORTE');
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/sendMessage'),
        expect.objectContaining({
          parse_mode: 'Markdown',
        }),
      );
    });

    it('debe procesar consultas en un tiempo menor o igual a 1.5 segundos (CA-54.1)', async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { ok: true } });

      const result = await activeService.syncTelegramEventWithRoutes(
        123456,
        'micro al hospital',
      );

      expect(result.latencyMs).toBeLessThanOrEqual(1500);
      expect(result.success).toBe(true);
    });

    it('CA-54.3: debe lograr una tasa de éxito >= 85% ante 20 comandos de prueba consecutivos', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });

      const testCommands = [
        'hola bot',
        '¿Cómo llego al hospital?',
        'quiero ir a la plaza',
        'micro al centro',
        '¿A qué hora pasa la micro?',
        'horarios de buses',
        'necesito un taxi',
        'número de radiotaxi',
        '/start',
        '/help',
        'cómo llegar al hospital santo tomas',
        'buses para la plaza 40 horas',
        'horario linea 01',
        'radiotaxi limache',
        'hola buenas tardes',
        'micro al hospital',
        'taxi al centro',
        'a que hora sale el primer bus',
        'quiero ir a un lugar desconocido',
        'gracias bot',
      ];

      let successfulResponses = 0;

      for (const cmd of testCommands) {
        const res = await activeService.syncTelegramEventWithRoutes(999000, cmd);
        if (res.success && res.latencyMs <= 1500 && res.replyText.length > 0) {
          successfulResponses++;
        }
      }

      const successRate = (successfulResponses / testCommands.length) * 100;
      expect(successRate).toBeGreaterThanOrEqual(85);
      expect(successfulResponses).toBe(20); // 100% de éxito logrado
    });
  });

  describe('Tarea 4 (HU #54) - Procesamiento de audios (OGG)', () => {
    describe('getFile', () => {
      it('debe obtener la ruta remota file_path cuando la API de Telegram responde ok: true', async () => {
        mockedAxios.get.mockResolvedValueOnce({
          data: {
            ok: true,
            result: {
              file_id: 'voice_xyz_789',
              file_unique_id: 'unique_123',
              file_size: 15400,
              file_path: 'voice/file_55.oga',
            },
          },
        });

        const filePath = await service.getFile('voice_xyz_789');

        expect(filePath).toBe('voice/file_55.oga');
        expect(mockedAxios.get).toHaveBeenCalledWith(
          `https://api.telegram.org/bot${mockBotToken}/getFile`,
          {
            params: { file_id: 'voice_xyz_789' },
            timeout: 10000,
          },
        );
      });

      it('debe devolver null si la respuesta de Telegram no contiene file_path', async () => {
        mockedAxios.get.mockResolvedValueOnce({
          data: { ok: false, description: 'Wrong file_id' },
        });

        const filePath = await service.getFile('invalid_file_id');
        expect(filePath).toBeNull();
      });

      it('debe devolver null y manejar la excepción de red de axios sin lanzar error no controlado', async () => {
        mockedAxios.get.mockRejectedValueOnce(new Error('Connection timeout to Telegram API'));

        const filePath = await service.getFile('voice_err_123');
        expect(filePath).toBeNull();
      });

      it('debe devolver null si TELEGRAM_BOT_TOKEN no está configurado', async () => {
        const unconfiguredService = new TelegramService({
          get: jest.fn().mockReturnValue(''),
        } as any);

        const filePath = await unconfiguredService.getFile('any_file_id');
        expect(filePath).toBeNull();
      });
    });

    describe('downloadTelegramFile', () => {
      let createdTestFiles: string[] = [];

      afterEach(() => {
        for (const file of createdTestFiles) {
          try {
            if (fs.existsSync(file)) {
              fs.unlinkSync(file);
            }
          } catch {
            // Ignorar
          }
        }
        createdTestFiles = [];
      });

      it('debe descargar físicamente el archivo de audio OGG en una ruta temporal del backend', async () => {
        const mockBinary = Buffer.from('OGG_OPUS_MOCK_AUDIO_CONTENT');
        mockedAxios.get.mockResolvedValueOnce({
          data: mockBinary,
        });

        const downloadedPath = await service.downloadTelegramFile('voice/file_55.oga');
        createdTestFiles.push(downloadedPath);

        expect(fs.existsSync(downloadedPath)).toBe(true);
        const fileContent = fs.readFileSync(downloadedPath);
        expect(fileContent.toString()).toBe('OGG_OPUS_MOCK_AUDIO_CONTENT');
        expect(mockedAxios.get).toHaveBeenCalledWith(
          `https://api.telegram.org/file/bot${mockBotToken}/voice/file_55.oga`,
          {
            responseType: 'arraybuffer',
            timeout: 15000,
          },
        );
      });

      it('debe lanzar excepción si la descarga de audio falla por error de red', async () => {
        mockedAxios.get.mockRejectedValueOnce(new Error('502 Bad Gateway'));

        await expect(
          service.downloadTelegramFile('voice/file_fail.oga'),
        ).rejects.toThrow('502 Bad Gateway');
      });
    });

    describe('processVoiceMessage', () => {
      let voiceService: TelegramService;
      let mockTranscription: any;
      let mockRutas: any;
      let mockNlp: any;
      let mockFormatter: any;

      beforeEach(() => {
        mockTranscription = {
          transcribeAudioFile: jest.fn().mockResolvedValue('¿Cómo llego al Hospital Santo Tomás?'),
        };

        mockRutas = {
          getRoutesForDestination: jest.fn().mockResolvedValue([
            {
              linea: 'Línea 01',
              recorrido: 'Terminal Victoria, Urmeneta, Estación Limache',
              tipo: 'Microbús Agdabus',
            },
          ]),
        };

        mockNlp = {
          processQuery: jest.fn().mockReturnValue({
            intent: 'Buscar Ruta',
            destination: 'Hospital Santo Tomás',
          }),
        };

        mockFormatter = {
          formatRouteResponse: jest.fn().mockReturnValue({
            text: '🚌 <b>OPCIONES DE TRANSPORTE A: HOSPITAL SANTO TOMÁS</b>\n📍 <b>Pasa por:</b> Terminal Victoria\n⏱️ <b>Horario:</b> 06:30 - 21:00\n💰 <b>Tarifa:</b> $150',
            parse_mode: 'HTML',
          }),
        };

        voiceService = new TelegramService(
          { get: jest.fn().mockReturnValue(mockBotToken) } as any,
          mockFormatter,
          mockNlp,
          mockRutas,
          undefined,
          undefined,
          mockTranscription,
        );
      });

      it('debe ejecutar el flujo completo de voz: getFile -> download -> transcribe -> NLP -> Rutas -> sendMessage', async () => {
        // Mock getFile
        mockedAxios.get.mockImplementation((url: string) => {
          if (url.includes('/getFile')) {
            return Promise.resolve({
              data: { ok: true, result: { file_path: 'voice/audio_01.oga' } },
            });
          }
          if (url.includes('/file/bot')) {
            return Promise.resolve({
              data: Buffer.from('mock_ogg_audio_buffer'),
            });
          }
          return Promise.reject(new Error(`URL no manejada: ${url}`));
        });

        // Mock sendMessage
        mockedAxios.post.mockResolvedValueOnce({
          data: { ok: true, result: { message_id: 301 } },
        });

        const result = await voiceService.processVoiceMessage(
          888999,
          'file_voice_full_flow',
          'Alberto Miranda',
        );

        expect(result.success).toBe(true);
        expect(result.transcribedText).toBe('¿Cómo llego al Hospital Santo Tomás?');
        expect(mockTranscription.transcribeAudioFile).toHaveBeenCalled();
        expect(mockNlp.processQuery).toHaveBeenCalledWith('¿Cómo llego al Hospital Santo Tomás?');
        expect(mockRutas.getRoutesForDestination).toHaveBeenCalledWith('Hospital Santo Tomás');
        expect(mockedAxios.post).toHaveBeenCalledWith(
          expect.stringContaining('/sendMessage'),
          expect.objectContaining({
            chat_id: 888999,
            text: expect.stringContaining('OPCIONES DE TRANSPORTE'),
            parse_mode: 'HTML',
          }),
        );
      });

      it('debe enviar mensaje orientativo si el audio transcrito resulta vacío', async () => {
        mockedAxios.get.mockImplementation((url: string) => {
          if (url.includes('/getFile')) {
            return Promise.resolve({
              data: { ok: true, result: { file_path: 'voice/silence.oga' } },
            });
          }
          if (url.includes('/file/bot')) {
            return Promise.resolve({
              data: Buffer.from('silence_buffer'),
            });
          }
          return Promise.reject(new Error('Not handled'));
        });

        mockTranscription.transcribeAudioFile.mockResolvedValueOnce('');

        mockedAxios.post.mockResolvedValueOnce({
          data: { ok: true, result: { message_id: 302 } },
        });

        const result = await voiceService.processVoiceMessage(
          888999,
          'file_silence_123',
          'Elena',
        );

        expect(result.success).toBe(false);
        expect(result.transcribedText).toBe('');
        expect(mockedAxios.post).toHaveBeenCalledWith(
          expect.stringContaining('/sendMessage'),
          expect.objectContaining({
            chat_id: 888999,
            text: expect.stringContaining('No pudimos reconocer el audio con claridad'),
            parse_mode: 'HTML',
          }),
        );
      });

      it('debe manejar errores de red o fallo en getFile sin que el backend caiga y notificando al usuario', async () => {
        mockedAxios.get.mockRejectedValueOnce(new Error('Network error on Telegram getFile'));
        mockedAxios.post.mockResolvedValueOnce({
          data: { ok: true, result: { message_id: 303 } },
        });

        const result = await voiceService.processVoiceMessage(
          888999,
          'file_error_test',
          'Juan',
        );

        expect(result.success).toBe(false);
        expect(mockedAxios.post).toHaveBeenCalledWith(
          expect.stringContaining('/sendMessage'),
          expect.objectContaining({
            chat_id: 888999,
            text: expect.stringContaining('No pudimos procesar tu audio'),
            parse_mode: 'HTML',
          }),
        );
      });
    });
  });

  describe('HU #2 & HU #5: Flujo comparativo y botones inline en Telegram', () => {
    let interactiveService: TelegramService;
    let mockComparativeFlow: any;

    beforeEach(async () => {
      mockComparativeFlow = {
        generateComparativeSummary: jest.fn().mockResolvedValue({
          destination: 'Plaza de Quilpué',
          comparativeData: {},
          webResponse: {},
          telegramResponse: {
            text: '🧭 <b>OPCIONES DE TRANSPORTE A: PLAZA DE QUILPUÉ</b>\n\n1. Micro\n2. Colectivo\n3. Taxi',
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [
                  { text: '🚌 1. Ver Micros', callback_data: 'sel_micro_Plaza' },
                  { text: '🚕 2. Ver Colectivos', callback_data: 'sel_col_Plaza' },
                ],
                [
                  { text: '🚖 3. Ver Radio Taxis', callback_data: 'sel_taxi_Plaza' },
                ],
              ],
            },
          },
        }),
        processSelection: jest.fn().mockImplementation((userId: string, input: string) => {
          if (/1|micro|sel_micro/i.test(input)) {
            return Promise.resolve({
              selectedType: 'microbus',
              destination: 'Plaza de Quilpué',
              telegram: { text: '🚌 <b>Líneas de Microbuses hacia Plaza</b>', parse_mode: 'HTML' },
            });
          }
          if (/2|colectivo|sel_col/i.test(input)) {
            return Promise.resolve({
              selectedType: 'colectivo',
              destination: 'Plaza de Quilpué',
              telegram: { text: '🚕 <b>Líneas de Colectivos hacia Plaza</b>', parse_mode: 'HTML' },
            });
          }
          if (/3|taxi|sel_taxi/i.test(input)) {
            return Promise.resolve({
              selectedType: 'radiotaxi',
              destination: 'Plaza de Quilpué',
              telegram: { text: '🚖 <b>Centrales de Radio Taxi</b>', parse_mode: 'HTML' },
            });
          }
          return Promise.resolve(null);
        }),
      };

      const mockNlp = {
        processQuery: jest.fn().mockReturnValue({
          intent: 'Buscar Ruta',
          destination: 'Plaza de Quilpué',
        }),
      };

      const mockFormatter = {
        formatWelcomeMessage: jest.fn(),
        formatRouteResponse: jest.fn(),
        escapeHtml: jest.fn((text: string) => text),
      };

      interactiveService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        mockFormatter as any,
        mockNlp as any,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        mockComparativeFlow,
      );
    });

    it('debe enviar resumen comparativo en un solo mensaje con teclado inferior dinámico al consultar un destino', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });

      const result = await interactiveService.syncTelegramEventWithRoutes(
        112233,
        '¿Cómo llego a la plaza de quilpué?',
        'Ana',
      );

      expect(result.success).toBe(true);
      expect(mockComparativeFlow.generateComparativeSummary).toHaveBeenCalledWith(
        '112233',
        'Plaza de Quilpué',
      );
      expect(result.replyMarkup).toBeDefined();

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/sendMessage'),
        expect.objectContaining({
          chat_id: 112233,
          text: expect.stringContaining('OPCIONES DE TRANSPORTE'),
        }),
      );
    });

    it('no debe inyectar el botón de simulación al consultar un destino en flujo normal', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });
      mockComparativeFlow.generateComparativeSummary.mockResolvedValueOnce({
        destination: 'Hospital de Quilpué',
        comparativeData: {},
        webResponse: {},
        hasMissingVerifiedOptions: true,
        telegramResponse: {
          text: 'Opciones disponibles',
          parse_mode: 'HTML',
        },
      });

      const result = await interactiveService.syncTelegramEventWithRoutes(
        112233,
        '🏥 Hospital de Quilpué',
        'Ana',
      );

      expect(result.success).toBe(true);
      expect(result.replyMarkup.inline_keyboard).toBeUndefined();
      expect(result.replyMarkup.keyboard).toBeDefined();
      const allButtonTexts = result.replyMarkup.keyboard.flat().map((b: any) => b.text);
      expect(allButtonTexts).toContain('🚌 Microbús');
      expect(allButtonTexts).not.toContain('🧪 Simular desde Estación Quilpué');
    });

    it('debe responder con seguridad y mostrar simulación si no hay radiotaxis verificados', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });
      const noDataTaxisService = {
        getCentralesRadioTaxi: jest.fn().mockResolvedValue([]),
      };
      const noDataFormatter = {
        escapeHtml: jest.fn((text: string) => text),
        formatRadioTaxisResponse: jest.fn().mockReturnValue({
          text: 'No hay contactos verificables disponibles.',
          parse_mode: 'HTML',
        }),
      };
      const noDataService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        noDataFormatter as any,
        undefined,
        undefined,
        undefined,
        noDataTaxisService as any,
      );

      const result = await noDataService.syncTelegramEventWithRoutes(
        112233,
        '🚕 Ver Radio Taxis Quilpué',
        'Ana',
      );

      expect(result.success).toBe(true);
      expect(result.replyText).toContain('No hay contactos verificables');
      expect(noDataTaxisService.getCentralesRadioTaxi).toHaveBeenCalledWith('Quilpué');
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/sendMessage'),
        expect.objectContaining({
          text: expect.stringContaining('No hay contactos verificables'),
          reply_markup: expect.objectContaining({
            keyboard: expect.arrayContaining([
              expect.arrayContaining([
                expect.objectContaining({ text: '🧪 Simular desde Estación Quilpué' }),
              ]),
            ]),
          }),
        }),
      );
    });

    it('debe procesar la simulación de estación sin inventar paraderos', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });
      const mockHaversine = {
        findClosestStop: jest.fn().mockResolvedValue(null),
      };
      const demoFormatter = {
        formatNearbyStopResponse: jest.fn(),
      };
      const demoService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        demoFormatter as any,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        mockHaversine as any,
      );

      const result = await demoService.syncTelegramEventWithRoutes(
        112233,
        '🧪 Simular desde Estación Quilpué',
      );

      expect(result.replyText).toContain('Estación Quilpué');
      expect(result.replyText).toContain('No corresponde a tu GPS real');
      expect(result.replyText).toContain('no hay paraderos verificados');
      expect(mockHaversine.findClosestStop).toHaveBeenCalledWith(
        -33.045,
        -71.4428,
        { radioInicialMetros: 500, comuna: 'Quilpué' },
      );
    });

    it('debe procesar clic en boton inline (callback_query), responder callback y enviar detalle', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });

      const update: TelegramUpdate = {
        update_id: 99001,
        callback_query: {
          id: 'cb_query_123',
          from: { id: 112233, is_bot: false, first_name: 'Ana' },
          message: {
            message_id: 400,
            chat: { id: 112233, type: 'private' },
            date: 1710000000,
          },
          data: 'sel_col_Plaza',
        },
      };

      const result = await interactiveService.handleIncomingUpdate(update);

      expect(result.processed).toBe(true);
      expect(result.sent).toBe(true);
      expect(mockComparativeFlow.processSelection).toHaveBeenCalledWith('112233', 'sel_col_Plaza');

      // Validar que se respondió a la consulta de callback_query para quitar el spinner
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/answerCallbackQuery'),
        expect.objectContaining({
          callback_query_id: 'cb_query_123',
        }),
      );

      // Validar que se envió la respuesta del detalle de colectivos
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/sendMessage'),
        expect.objectContaining({
          chat_id: 112233,
          text: expect.stringContaining('Líneas de Colectivos'),
        }),
      );
    });

    it('debe procesar selección escrita por texto (ej. "2" o "colectivo") directamente', async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { ok: true } });

      const result = await interactiveService.syncTelegramEventWithRoutes(
        112233,
        '2',
        'Ana',
      );

      expect(result.success).toBe(true);
      expect(mockComparativeFlow.processSelection).toHaveBeenCalledWith('112233', '2');
      expect(result.replyText).toContain('Líneas de Colectivos');
    });

    it('debe procesar selección escrita por texto "3" para radiotaxis', async () => {
      mockedAxios.post.mockResolvedValueOnce({ data: { ok: true } });

      const result = await interactiveService.syncTelegramEventWithRoutes(
        112233,
        '3',
        'Ana',
      );

      expect(result.success).toBe(true);
      expect(mockComparativeFlow.processSelection).toHaveBeenCalledWith('112233', '3');
      expect(result.replyText).toContain('Centrales de Radio Taxi');
    });

    it('debe aceptar ubicación GPS compartida desde Villa Alemana (Marga Marga) sin bloqueo de 4 km', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });
      const mockHaversine = {
        validateCoordinates: jest.fn().mockReturnValue(true),
        calculateDistance: jest.fn().mockReturnValue(6500), // ~6.5 km dentro de Marga Marga
        findClosestStop: jest.fn().mockResolvedValue({
          parada: {
            idParada: 'PR-A-001',
            codigoParada: 'PR-A-001',
            nombre: 'Av. Valparaiso esq. Santiago',
            direccion: 'Av. Valparaiso esq. Santiago, Villa Alemana',
            latitud: -33.043,
            longitud: -71.374,
            comuna: 'Villa Alemana',
            esPuntoSeguro: true,
            tipoParada: 'Microbús (Paradero Oficial DTPR)',
            lineasAsociadas: 'Línea 107, Línea 119',
            verificado: true,
            fuenteUrl: 'https://dtpr.gob.cl',
          },
          distanciaMetros: 50.5,
          radioAplicadoMetros: 500,
          radioAmpliado: false,
          googleMapsUrl: 'https://maps.google.com/?q=-33.043,-71.374',
          googleMapsDirectionsUrl: 'https://maps.google.com/maps?saddr=-33.043,-71.374&daddr=-33.043,-71.374&dirflg=w',
        }),
      };
      const geoFormatter = {
        formatNearbyStopResponse: jest.fn().mockReturnValue({
          text: '📍 Paradero cercano en Villa Alemana',
          parse_mode: 'HTML',
        }),
      };
      const geoService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        geoFormatter as any,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        mockHaversine as any,
      );

      const update: TelegramUpdate = {
        update_id: 99010,
        message: {
          message_id: 410,
          date: 1710000100,
          chat: { id: 112233, type: 'private' },
          from: { id: 112233, is_bot: false, first_name: 'Rosa' },
          location: { latitude: -33.043, longitude: -71.374 },
        },
      };

      const result = await geoService.handleIncomingUpdate(update);
      expect(result.processed).toBe(true);
      expect(result.sent).toBe(true);
      expect(mockHaversine.findClosestStop).toHaveBeenCalledWith(-33.043, -71.374, {
        radioInicialMetros: 500,
        comuna: 'Quilpué',
      });
      expect(geoFormatter.formatNearbyStopResponse).toHaveBeenCalled();

      const sentPayload = mockedAxios.post.mock.calls.at(-1)?.[1] as any;
      const allButtonTexts = (sentPayload?.reply_markup?.keyboard || [])
        .flat()
        .map((b: any) => b.text);
      expect(allButtonTexts).toContain('🚌 Microbús');
      expect(allButtonTexts).toContain('🚕 Colectivo');
      expect(allButtonTexts).toContain('🚖 Radio Taxi');
    });

    it('debe guiar el flujo completo con teclado inferior dinámico (sin inline_keyboard): destino -> Microbús -> pedir ubicación -> reiniciar', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });
      let sessionDest: string | null = null;
      const flowMock: any = {
        generateComparativeSummary: jest.fn().mockImplementation(async (_uid: string, dest: string) => {
          sessionDest = dest;
          return {
            destination: dest,
            hasMissingVerifiedOptions: false,
            telegramResponse: {
              text: `🧭 <b>OPCIONES DE TRANSPORTE A: ${dest.toUpperCase()}</b>`,
              parse_mode: 'HTML',
              reply_markup: {
                keyboard: [
                  [{ text: '🚌 Microbús' }, { text: '🚕 Colectivo' }],
                  [{ text: '🚖 Radio Taxi' }],
                  [{ text: '📍 Compartir mi ubicación', request_location: true }],
                  [{ text: '🔄 Otra consulta' }, { text: '✅ Finalizar' }],
                ],
                resize_keyboard: true,
              },
            },
          };
        }),
        getSessionDestination: jest.fn().mockImplementation(() => sessionDest),
        getSessionLocation: jest.fn().mockReturnValue(null),
        setSessionMode: jest.fn(),
        clearSession: jest.fn().mockImplementation(() => {
          sessionDest = null;
        }),
        processSelection: jest.fn(),
      };
      const mockRutas = {
        getRoutesForDestination: jest.fn().mockResolvedValue([
          { linea: 'Línea 107', recorrido: 'Hospital', tipo: 'Microbús', frecuencia: 'Cada ~16 min' },
        ]),
      };
      const flowFormatter = {
        escapeHtml: jest.fn((t: string) => t),
        formatWelcomeMessage: jest.fn().mockReturnValue({ text: '¡Hola! Bienvenido a MoviTech.', parse_mode: 'HTML' }),
      };

      const flowService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        flowFormatter as any,
        undefined,
        mockRutas as any,
        undefined,
        undefined,
        undefined,
        undefined,
        flowMock,
      );

      // Paso 1: Elegir destino
      const step1 = await flowService.syncTelegramEventWithRoutes(555, '🏥 Hospital de Quilpué', 'Rosa');
      expect(step1.replyMarkup.inline_keyboard).toBeUndefined();
      expect(step1.replyMarkup.keyboard[0][0].text).toBe('🚌 Microbús');

      // Paso 2: Tocar botón inferior "🚌 Microbús" -> cambia teclado a pedir ubicación
      const step2 = await flowService.syncTelegramEventWithRoutes(555, '🚌 Microbús', 'Rosa');
      expect(step2.replyText).toContain('Compartir mi ubicación');
      expect(step2.replyText).toContain('Línea 107');
      expect(step2.replyMarkup.inline_keyboard).toBeUndefined();
      expect(step2.replyMarkup.keyboard[0][0].request_location).toBe(true);
      expect(step2.replyMarkup.keyboard[1][0].text).toBe('📋 Ver sin ubicación');

      // Paso 3: Tocar botón inferior "🔄 Otra consulta" -> vuelve al teclado inicial
      const step3 = await flowService.syncTelegramEventWithRoutes(555, '🔄 Otra consulta', 'Rosa');
      expect(flowMock.clearSession).toHaveBeenCalledWith('555');
      const botonesInicio = step3.replyMarkup.keyboard.flat().map((b: any) => b.text);
      expect(botonesInicio).toContain('🚉 Estación Quilpué');
      expect(botonesInicio).toContain('🏥 Hospital de Quilpué');
    });

    it('debe responder dolores físicos en el lugar (hombro/pierna/complicado con radiotaxis y sin 131/ambulancias), ConsultarBeneficios y CompararOpciones usando teclado inferior sin inline_keyboard', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });
      const { NlpService } = require('../nlp/nlp.service');
      const { GeminiService } = require('../nlp/gemini.service');
      const realNlp = new NlpService();
      const realGemini = new GeminiService(undefined, realNlp);
      (realGemini as any).apiKey = '';

      const mockTaxis = {
        getCentralesRadioTaxi: jest.fn().mockResolvedValue([
          { nombre: 'Radio Taxi Mercurio', telefono: '+56 9 9226 6678', tarifa: 'Consultar con la central' },
        ]),
      };
      const flowMock: any = {
        generateComparativeSummary: jest.fn().mockResolvedValue({
          destination: 'Hospital de Quilpué',
          telegramResponse: {
            text: '🧭 <b>OPCIONES DE TRANSPORTE A: HOSPITAL DE QUILPUÉ</b>',
            parse_mode: 'HTML',
            reply_markup: {
              keyboard: [
                [{ text: '🚌 Microbús' }, { text: '🚕 Colectivo' }],
                [{ text: '🚖 Radio Taxi' }],
              ],
              resize_keyboard: true,
            },
          },
        }),
      };
      const formatterMock: any = {
        escapeHtml: jest.fn((t: string) => t),
        formatRadioTaxisResponse: jest.fn().mockReturnValue({
          text: '🚕 <b>Radio Taxi Mercurio</b> — +56 9 9226 6678',
          parse_mode: 'HTML',
        }),
      };

      const promptFlowService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        formatterMock,
        realNlp,
        undefined,
        undefined,
        mockTaxis as any,
        undefined,
        undefined,
        flowMock,
        realGemini,
      );

      // 1. Dolor físico en el lugar (hombro / pierna / complicado en el mall) -> radiotaxi sin 131 ni ambulancia
      const dolor = await promptFlowService.syncTelegramEventWithRoutes(
        777,
        'Estoy en el mall con dolor de hombro y pierna, ¿qué servicio me sirve para ir al hospital?',
        'Don Carlos',
      );
      expect(dolor.replyText.toLowerCase()).toContain('radiotaxi');
      expect(dolor.replyText).toContain('Radio Taxi Mercurio');
      expect(dolor.replyText).not.toContain('131');
      expect(dolor.replyText.toLowerCase()).not.toContain('ambulancia');
      expect(dolor.replyMarkup.inline_keyboard).toBeUndefined();

      // 2. Consulta de beneficios adulto mayor
      const ben = await promptFlowService.syncTelegramEventWithRoutes(
        777,
        '¿Qué beneficios tiene el adulto mayor para ir al Hospital CAE?',
        'Don Carlos',
      );
      expect(ben.replyText).toContain('Beneficios Adulto Mayor');
      expect(ben.replyText.toLowerCase()).toContain('tarifa rebajada');
      expect(ben.replyMarkup.inline_keyboard).toBeUndefined();
      expect(ben.replyMarkup.keyboard[0][0].text).toBe('🚌 Microbús');

      // 3. Consulta comparativa con movilidad reducida (rodilla)
      const comp = await promptFlowService.syncTelegramEventWithRoutes(
        777,
        '¿Qué me conviene más desde el centro? Es que tengo problemas en la rodilla.',
        'Don Carlos',
      );
      expect(comp.replyText.toLowerCase()).toContain('radiotaxi');
      expect(comp.replyText).toContain('OPCIONES DE TRANSPORTE');
      expect(comp.replyMarkup.inline_keyboard).toBeUndefined();
    });

    it('debe entregar paraderos exclusivamente de Quilpué para Microbús (líneas directas Hospital), Colectivo y Radio Taxi llamando desde el mismo lugar', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });
      const savedLoc = { latitude: -33.045, longitude: -71.4428 };
      const flowMock: any = {
        getSessionDestination: jest.fn().mockReturnValue('Hospital de Quilpué'),
        getSessionLocation: jest.fn().mockReturnValue(savedLoc),
        setSessionMode: jest.fn(),
        processSelection: jest.fn(),
      };
      const mockRutas = {
        getRoutesForDestination: jest.fn().mockResolvedValue([
          { linea: 'Línea 107', frecuencia: 'Cada ~16 min' },
          { linea: 'Línea 111', frecuencia: 'Cada ~15 min' },
          { linea: 'Línea 119', frecuencia: 'Cada ~11 min' },
        ]),
      };
      const mockTaxis = {
        getCentralesRadioTaxi: jest.fn().mockResolvedValue([
          { nombre: 'Radio Taxi Mercurio', telefono: '+56992266678', telefonoFormateado: '+56 9 9226 6678', tarifaBaseEstimada: 'Consultar con la central' },
        ]),
      };
      const mockHaversine = {
        findClosestStops: jest.fn().mockResolvedValue([
          {
            parada: { nombre: 'Av. Los Carrera esq. Thompson', direccion: 'Quilpué', lineasAsociadas: 'Línea 119', comuna: 'Quilpué' },
            distanciaMetros: 220,
            radioAmpliado: false,
            googleMapsDirectionsUrl: 'https://maps.google.com/?daddr=-33.048,-71.440',
          },
        ]),
        findClosestStop: jest.fn().mockResolvedValue({
          parada: { nombre: 'Av. Los Carrera esq. Thompson', direccion: 'Quilpué', comuna: 'Quilpué' },
          distanciaMetros: 220,
          googleMapsUrl: 'https://maps.google.com/?q=-33.048,-71.440',
        }),
      };
      const fmtMock: any = {
        escapeHtml: jest.fn((t: string) => t),
        formatNearbyStopsResponse: jest.fn().mockReturnValue({
          text: '📍 PARADEROS HACIA HOSPITAL: Av. Los Carrera esq. Thompson (Línea 119)',
          parse_mode: 'HTML',
        }),
        formatRadioTaxiWithSafePoint: jest.fn().mockReturnValue({
          text: '🚖 PUNTO SEGURO EN QUILPUÉ: Av. Los Carrera esq. Thompson + Radio Taxi Mercurio (llamar desde este mismo lugar)',
          parse_mode: 'HTML',
        }),
        formatRadioTaxisResponse: jest.fn().mockReturnValue({
          text: '🚖 Radio Taxi Mercurio',
          parse_mode: 'HTML',
        }),
      };

      const quilpueService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        fmtMock,
        undefined,
        mockRutas as any,
        undefined,
        mockTaxis as any,
        undefined,
        mockHaversine as any,
        flowMock,
      );

      // 1. Microbús -> solo comuna Quilpué y líneas directas Hospital (107, 111, 119)
      const resMicro = await quilpueService.syncTelegramEventWithRoutes(888, '🚌 Microbús', 'Rosa');
      expect(mockHaversine.findClosestStops).toHaveBeenCalledWith(
        savedLoc.latitude,
        savedLoc.longitude,
        expect.objectContaining({
          comuna: 'Quilpué',
          lineasPermitidas: ['Línea 107', 'Línea 111', 'Línea 119'],
        }),
      );
      expect(resMicro.replyText).toContain('Línea 119');

      // 2. Colectivo -> 3 colectivos de Quilpué + paradero más cercano en Quilpué para llamar desde el mismo lugar
      const resCol = await quilpueService.syncTelegramEventWithRoutes(888, '🚕 Colectivo', 'Rosa');
      expect(resCol.replyText).toContain('100 Centenario');
      expect(resCol.replyText).toContain('Nuevo Milenio');
      expect(resCol.replyText).toContain('Marga Marga');
      expect(resCol.replyText).toContain('Av. Los Carrera esq. Thompson');
      expect(resCol.replyText).toContain('desde el mismo lugar');
      expect(mockHaversine.findClosestStop).toHaveBeenCalledWith(
        savedLoc.latitude,
        savedLoc.longitude,
        expect.objectContaining({ comuna: 'Quilpué' }),
      );

      // 3. Radio Taxi -> centrales verificadas + punto más cercano en Quilpué
      const resTaxi = await quilpueService.syncTelegramEventWithRoutes(888, '🚖 Radio Taxi', 'Rosa');
      expect(resTaxi.replyText).toContain('Radio Taxi Mercurio');
      expect(resTaxi.replyText).toContain('Av. Los Carrera esq. Thompson');
    });

    it('debe activar el plan de emergencia precalculado (Estación, Plaza, Mall, Municipalidad, El Belloto) si Supabase/Haversine falla al compartir GPS', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });
      const { TelegramFormatterService } = require('../formatter/telegram-formatter.service');
      const realFormatter = new TelegramFormatterService();

      const failingHaversine = {
        validateCoordinates: jest.fn().mockReturnValue(true),
        calculateDistance: jest.fn().mockReturnValue(1200),
        findClosestStops: jest.fn().mockRejectedValue(new Error('Supabase timeout')),
        findClosestStop: jest.fn().mockRejectedValue(new Error('Supabase timeout')),
      };
      const failingRutas = {
        getRoutesForDestination: jest.fn().mockRejectedValue(new Error('Supabase timeout')),
      };
      const flowMock: any = {
        setSessionLocation: jest.fn(),
        setSessionDestination: jest.fn(),
        getSessionDestination: jest.fn().mockReturnValue('Hospital de Quilpué'),
        getSessionMode: jest.fn().mockReturnValue(null),
      };

      const emergencyService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        realFormatter,
        undefined,
        failingRutas as any,
        undefined,
        undefined,
        undefined,
        failingHaversine as any,
        flowMock,
      );

      const casos = [
        {
          hito: 'Estación Quilpué',
          lat: -33.0453,
          lng: -71.4451,
          paradaEsperada: 'Av. Los Carrera esq. Arturo Prat',
          bajadaEsperada: 'San Martín esq. Samuel Valencia (PR-Q-070)',
        },
        {
          hito: 'Mall Plaza del Sol (Quilpué)',
          lat: -33.04706,
          lng: -71.44116,
          paradaEsperada: 'Av. Los Carrera esq. Cumming',
          bajadaEsperada: 'San Martín esq. Samuel Valencia (PR-Q-070)',
        },
        {
          hito: 'Municipalidad de Quilpué',
          lat: -33.0461,
          lng: -71.4449,
          paradaEsperada: 'Av. Los Carrera esq. Arturo Prat',
          bajadaEsperada: 'San Martín esq. Samuel Valencia (PR-Q-070)',
        },
        {
          hito: 'Belloto Sur — Tierras Rojas (Quilpué)',
          lat: -33.0578,
          lng: -71.409,
          paradaEsperada: 'Tierras Rojas esq. El Alba',
          bajadaEsperada: 'San Martín esq. Buenos Aires (PR-Q-054)',
        },
      ];

      for (const caso of casos) {
        mockedAxios.post.mockClear();
        const res = await emergencyService.handleIncomingUpdate({
          update_id: 99900,
          message: {
            message_id: 500,
            date: 1710000200,
            chat: { id: 777111, type: 'private' },
            from: { id: 777111, is_bot: false, first_name: 'Elena' },
            location: { latitude: caso.lat, longitude: caso.lng },
          },
        });
        expect(res.processed).toBe(true);
        expect(res.sent).toBe(true);

        const payload = mockedAxios.post.mock.calls.at(-1)?.[1] as any;
        expect(payload.text).toContain(caso.hito);
        expect(payload.text).toContain(caso.paradaEsperada);
        expect(payload.text).toContain(caso.bajadaEsperada);
        const botones = (payload.reply_markup?.keyboard || []).flat().map((b: any) => b.text);
        expect(botones).toEqual(
          expect.arrayContaining(['🚌 Microbús', '🚕 Colectivo', '🚖 Radio Taxi']),
        );
      }
    });

    it('debe mostrar las 3 opciones disponibles (Microbús, Colectivo y Radio Taxi) al tocar una ubicación predefinida y luego entregar detalle directo sin pedir GPS', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });
      const { TelegramFormatterService } = require('../formatter/telegram-formatter.service');
      const realFormatter = new TelegramFormatterService();

      let savedLoc: { latitude: number; longitude: number } | null = null;
      let savedDest: string | null = null;
      const flowMock: any = {
        setSessionDestination: jest.fn((_uid: string, d: string) => { savedDest = d; }),
        setSessionLocation: jest.fn((_uid: string, latitude: number, longitude: number) => {
          savedLoc = { latitude, longitude };
        }),
        setSessionOrigin: jest.fn(),
        setSessionMode: jest.fn(),
        getSessionDestination: jest.fn(() => savedDest),
        getSessionLocation: jest.fn(() => savedLoc),
      };
      const fallbackHaversine = {
        findClosestStops: jest.fn().mockResolvedValue([]),
        findClosestStop: jest.fn().mockResolvedValue(null),
      };

      const predefService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        realFormatter,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        fallbackHaversine as any,
        flowMock,
      );

      // Paso 1: Tocar "🏬 Mall Plaza del Sol" -> guarda coordenadas reales, muestra las 3 opciones y oculta "Compartir mi ubicación"
      const resMall = await predefService.syncTelegramEventWithRoutes(901, '🏬 Mall Plaza del Sol', 'Juan');
      expect(resMall.intent).toBe('UbicacionPredefinida');
      expect(resMall.replyText).toContain('Mall Plaza del Sol');
      expect(resMall.replyText).toContain('Diego Portales 822');
      expect(resMall.replyText).toContain('Microbús');
      expect(resMall.replyText).toContain('Colectivo');
      expect(resMall.replyText).toContain('Radio Taxi');
      const botonesTrasMall = (resMall.replyMarkup?.keyboard || []).flat().map((b: any) => b.text);
      expect(botonesTrasMall).toEqual(
        expect.arrayContaining(['🚌 Microbús', '🚕 Colectivo', '🚖 Radio Taxi', '🔄 Otra consulta', '✅ Finalizar']),
      );
      expect(botonesTrasMall).not.toContain('📍 Compartir mi ubicación');
      expect(savedLoc).toEqual({ latitude: -33.04706, longitude: -71.44116 });

      // Paso 2: Tocar "🚌 Microbús" -> NO pide GPS, entrega directo PR-Q-065 + bajada PR-Q-070
      const resMicro = await predefService.syncTelegramEventWithRoutes(901, '🚌 Microbús', 'Juan');
      expect(resMicro.replyText).toContain('Av. Los Carrera esq. Cumming');
      expect(resMicro.replyText).toContain('San Martín esq. Samuel Valencia (PR-Q-070)');
      const botonesTrasMicro = (resMicro.replyMarkup?.keyboard || []).flat().map((b: any) => b.text);
      expect(botonesTrasMicro).not.toContain('📍 Compartir mi ubicación');

      // Paso 3: Tocar "📍 Belloto Sur" y luego "🚌 Microbús" -> solo línea más conveniente + botón "🚌 Ver otras líneas" + bajada PR-Q-054
      await predefService.syncTelegramEventWithRoutes(901, '📍 Belloto Sur', 'Juan');
      const resBellotoMicro = await predefService.syncTelegramEventWithRoutes(901, '🚌 Microbús', 'Juan');
      expect(resBellotoMicro.replyText).toContain('Tierras Rojas esq. El Alba');
      expect(resBellotoMicro.replyText.match(/Tierras Rojas esq\. El Alba/g)?.length).toBe(1);
      expect(resBellotoMicro.replyText).toContain('Línea 119');
      expect(resBellotoMicro.replyText).toContain('Tarifa Adulto Mayor');
      expect(resBellotoMicro.replyText).toContain('¿Quiere ver otra opción?');
      expect(resBellotoMicro.replyText).toContain('San Martín esq. Buenos Aires (PR-Q-054)');
      const botonesBelloto = (resBellotoMicro.replyMarkup?.keyboard || []).flat().map((b: any) => b.text);
      expect(botonesBelloto).toContain('🚌 Ver otras líneas');
    });

    it('debe entregar el resto de líneas al tocar "🚌 Ver otras líneas" y el detalle completo con "📖 Ver más detalles"', async () => {
      let savedDetails: string | null = null;
      let savedLoc: { latitude: number; longitude: number } | null = null;
      const flowMock: any = {
        setSessionDestination: jest.fn(),
        getSessionDestination: jest.fn(() => 'Hospital de Quilpué'),
        setSessionLocation: jest.fn((_u: string, latitude: number, longitude: number) => {
          savedLoc = { latitude, longitude };
        }),
        getSessionLocation: jest.fn(() => savedLoc),
        setSessionOrigin: jest.fn(),
        setSessionMode: jest.fn(),
        setSessionDetails: jest.fn((_u: string, details: string) => {
          savedDetails = details;
        }),
        getSessionDetails: jest.fn(() => savedDetails),
        clearSession: jest.fn(() => {
          savedDetails = null;
          savedLoc = null;
        }),
      };

      const { TelegramFormatterService: RealTelegramFormatter } = require('../formatter/telegram-formatter.service');
      const detailsService = new TelegramService(
        { get: jest.fn().mockReturnValue(mockBotToken) } as any,
        new RealTelegramFormatter(),
        undefined,
        { getRoutesForDestination: jest.fn().mockResolvedValue([]) } as any,
        undefined,
        undefined,
        undefined,
        { findClosestStops: jest.fn().mockResolvedValue([]) } as any,
        flowMock,
      );

      const resMall = await detailsService.syncTelegramEventWithRoutes(902, '🏬 Mall Plaza del Sol', 'María');
      expect(resMall.replyText).toContain('OPCIÓN MÁS CONVENIENTE');
      expect(resMall.replyText).toContain('<blockquote expandable>');
      const botones = (resMall.replyMarkup?.keyboard || []).flat().map((b: any) => b.text);
      expect(botones).toContain('📖 Ver más detalles');

      const resDetails = await detailsService.syncTelegramEventWithRoutes(902, '📖 Ver más detalles', 'María');
      expect(resDetails.intent).toBe('VerMasDetalles');
      expect(resDetails.replyText).toContain('DETALLE COMPLETO');
      expect(resDetails.replyText).not.toContain('<blockquote expandable>');

      // Ahora elige Microbús -> muestra solo Línea 119 y botón "🚌 Ver otras líneas" -> al tocarlo muestra Línea 111 y Línea 107
      const resMicro = await detailsService.syncTelegramEventWithRoutes(902, '🚌 Microbús', 'María');
      expect(resMicro.replyText).toContain('Línea 119');
      expect(resMicro.replyText).not.toContain('Opción 2');
      const resOtras = await detailsService.syncTelegramEventWithRoutes(902, '🚌 Ver otras líneas', 'María');
      expect(resOtras.intent).toBe('VerOtrasLineas');
      expect(resOtras.replyText).toContain('OTRAS LÍNEAS');
      expect(resOtras.replyText).toContain('Línea 111');
      expect(resOtras.replyText).toContain('Línea 107');
    });
  });
});
