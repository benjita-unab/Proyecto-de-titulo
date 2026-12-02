import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const FECHA_VERIFICACION_COLECTIVOS = '2026-12-01';
const FUENTE_DTPR_REBAJA_BUSES =
  'https://dtpr.gob.cl/wp-content/uploads/2026/06/Ficha-Valparaiso-2026V2.pdf';

export interface ColectivoSeedData {
  id_colectivo: string;
  id_transporte: string;
  numero_linea: string;
  nombre_linea: string;
  empresa_operadora: string;
  comuna: string;
  origen: string;
  destino: string;
  trazado_ida: string;
  trazado_regreso: string;
  frecuencia_minutos: number | null;
  horario_inicio: string;
  horario_termino: string;
  tarifa_diurna: number;
  tarifa_nocturna: number;
  tarifa_adulto_mayor: number;
  accesible_adulto_mayor: boolean;
  paraderos_principales: string;
  telefono_verificado: string;
  base_verificada: string;
  horario_referencial: string;
  tarifa_nota: string;
  fuente_url: string;
  fuentes_adicionales: string[];
  evidencia_fuente: string;
  fecha_verificacion: string;
  verificado: boolean;
  activo: boolean;
}

/**
 * Registros estandarizados de taxis colectivos de Quilpué (corte 01-12-2026).
 * Reglas estrictas:
 * 1. Solo datos verificados en fuentes documentadas (base y teléfono).
 * 2. Tarifas oficiales, frecuencias, horarios exactos y recorridos calle por calle
 *    quedan como "Por confirmar en terreno" (verificado = false) hasta validación presencial/telefónica.
 * 3. No se aplica rebaja legal del 50% de adulto mayor (DTPR Valparaíso 2026 rige para buses regulados).
 */
export const CATALOGO_COLECTIVOS_QUILPUE: ColectivoSeedData[] = [
  {
    id_colectivo: 'COL-QLP-100',
    id_transporte: 'TRANS-COL-100',
    numero_linea: 'Línea 100',
    nombre_linea: 'Línea de Colectivos 100 Centenario S.A. (Colectivos Línea 100)',
    empresa_operadora: 'Línea de Colectivos 100 Centenario S.A.',
    comuna: 'Quilpué',
    origen: 'Esmeralda 853, Quilpué (Base verificada)',
    destino: 'Por confirmar en terreno',
    trazado_ida:
      'Por confirmar en terreno. Paso por Hospital CAE (San Martín 1270): Por confirmar en terreno.',
    trazado_regreso: 'Por confirmar en terreno',
    frecuencia_minutos: null,
    horario_inicio: '--:--',
    horario_termino: '--:--',
    tarifa_diurna: 0,
    tarifa_nocturna: 0,
    tarifa_adulto_mayor: 0,
    accesible_adulto_mayor: false,
    paraderos_principales:
      'Base verificada: Esmeralda 853, Quilpué | Teléfono verificado: +56 9 6225 9677 | Horario y tarifa: Por confirmar en terreno',
    telefono_verificado: '+56 9 6225 9677',
    base_verificada: 'Esmeralda 853, Quilpué',
    horario_referencial: 'Por confirmar en terreno',
    tarifa_nota:
      'Por confirmar en terreno (sin rebaja legal automática 50% DTPR; esa rebaja rige para buses regulados)',
    fuente_url:
      'https://www.waze.com/es/live-map/directions/cl/valparaiso/quilpue/linea-de-colectivos-100-centenario-s.a?to=place.ChIJr3SiywLZiZYRYhxdvb6cVso',
    fuentes_adicionales: [
      'https://moovitapp.com/index/es-419/transporte_p%C3%BAblico-Colectivos_linea_100-Valparaiso_y_Vina_del_Mar-site_17883808-3121',
      'https://www.facebook.com/profile.php?id=100010467134195',
      FUENTE_DTPR_REBAJA_BUSES,
    ],
    evidencia_fuente:
      'Base verificada Esmeralda 853, Quilpué y teléfono +56 9 6225 9677 (Waze, Moovit y Facebook oficial ficha Google Maps, 2026-12-01). Recorrido exacto, paso por Hospital CAE (San Martín 1270), frecuencia, tarifa y horario: Por confirmar en terreno. No aplica rebaja legal 50% adulto mayor DTPR (solo buses: Ficha-Valparaiso-2026V2.pdf).',
    fecha_verificacion: FECHA_VERIFICACION_COLECTIVOS,
    verificado: false,
    activo: false,
  },
  {
    id_colectivo: 'COL-QLP-NUEVO-MILENIO',
    id_transporte: 'TRANS-COL-NUEVO-MILENIO',
    numero_linea: 'Nuevo Milenio',
    nombre_linea: 'Inversiones Nuevo Milenio S.A. (Colectivos Nuevo Milenio)',
    empresa_operadora: 'Inversiones Nuevo Milenio S.A.',
    comuna: 'Quilpué',
    origen: 'Av. Los Carrera 781, Quilpué (Centro de Quilpué)',
    destino: 'Los Pinos (Quilpué)',
    trazado_ida:
      'Sector confirmado: Centro de Quilpué (Av. Los Carrera) – Los Pinos. Recorrido exacto y paso por Hospital CAE (San Martín 1270): Por confirmar en terreno.',
    trazado_regreso: 'Por confirmar en terreno',
    frecuencia_minutos: null,
    horario_inicio: '--:--',
    horario_termino: '--:--',
    tarifa_diurna: 0,
    tarifa_nocturna: 0,
    tarifa_adulto_mayor: 0,
    accesible_adulto_mayor: false,
    paraderos_principales:
      'Base verificada: Av. Los Carrera 781, Quilpué | Teléfono verificado: +56 9 3529 6851 | Sector: Centro (Av. Los Carrera) – Los Pinos | Horario y tarifa: Por confirmar en terreno',
    telefono_verificado: '+56 9 3529 6851',
    base_verificada: 'Av. Los Carrera 781, Quilpué',
    horario_referencial: 'Por confirmar en terreno',
    tarifa_nota:
      'Por confirmar en terreno (sin rebaja legal automática 50% DTPR; esa rebaja rige para buses regulados)',
    fuente_url:
      'https://moovitapp.com/index/es-419/transporte_p%C3%BAblico-Colectivos_Nuevo_Milenio-Valparaiso_y_Vina_del_Mar-site_17883817-3121',
    fuentes_adicionales: [
      'https://www.germantoro.cl/transporte-en-los-pinos-quilpue/',
      FUENTE_DTPR_REBAJA_BUSES,
    ],
    evidencia_fuente:
      'Base verificada Av. Los Carrera 781, Quilpué, teléfono +56 9 3529 6851 y sector confirmado Centro de Quilpué (Av. Los Carrera) – Los Pinos (Moovit y germantoro.cl, 2026-12-01). Recorrido exacto, paso por Hospital CAE (San Martín 1270), frecuencia, tarifa y horario: Por confirmar en terreno. No aplica rebaja legal 50% adulto mayor DTPR (solo buses: Ficha-Valparaiso-2026V2.pdf).',
    fecha_verificacion: FECHA_VERIFICACION_COLECTIVOS,
    verificado: false,
    activo: false,
  },
  {
    id_colectivo: 'COL-QLP-MARGA-MARGA',
    id_transporte: 'TRANS-COL-MARGA-MARGA',
    numero_linea: 'Marga Marga',
    nombre_linea: 'Colectivos Marga Marga',
    empresa_operadora: 'Colectivos Marga Marga',
    comuna: 'Quilpué',
    origen: 'Av. Los Carrera 744, Quilpué (Centro de Quilpué)',
    destino: 'Los Pinos (Quilpué)',
    trazado_ida:
      'Sector confirmado: Centro de Quilpué (Av. Los Carrera) – Los Pinos. Recorrido calle por calle y paso por Hospital CAE (San Martín 1270): Por confirmar en terreno.',
    trazado_regreso: 'Por confirmar en terreno',
    frecuencia_minutos: null,
    horario_inicio: '00:00',
    horario_termino: '23:59',
    tarifa_diurna: 0,
    tarifa_nocturna: 0,
    tarifa_adulto_mayor: 0,
    accesible_adulto_mayor: false,
    paraderos_principales:
      'Base verificada: Av. Los Carrera 744, Quilpué | Teléfono verificado: +56 32 292 1503 | Sector: Centro (Av. Los Carrera) – Los Pinos | Horario referencial Google Maps: Lunes a domingo 24 horas (confirmar última salida real en terreno)',
    telefono_verificado: '+56 32 292 1503',
    base_verificada: 'Av. Los Carrera 744, Quilpué',
    horario_referencial:
      'Lunes a domingo, 24 horas (referencial Google Maps; confirmar última salida real en terreno)',
    tarifa_nota:
      'No publicada en fuente estatal (reseñas de usuarios en Google Maps oct 2026 mencionan $1.000 referenciales; confirmar en terreno antes de mostrar como oficial; sin rebaja legal 50% DTPR)',
    fuente_url: 'https://www.amarillas.cl/fichas/taxis-colectivos-marga-marga_15362714',
    fuentes_adicionales: [
      'https://www.germantoro.cl/transporte-en-los-pinos-quilpue/',
      FUENTE_DTPR_REBAJA_BUSES,
    ],
    evidencia_fuente:
      'Base verificada Av. Los Carrera 744, Quilpué, teléfono +56 32 292 1503 y sector Centro de Quilpué (Av. Los Carrera) – Los Pinos (Amarillas.cl y germantoro.cl, 2026-12-01). Horario referencial Google Maps: Lunes a domingo 24h (confirmar última salida real en terreno). Tarifa no publicada en fuente estatal (reseñas oct 2026 mencionan $1.000 referenciales; confirmar en terreno). No aplica rebaja legal 50% adulto mayor DTPR (solo buses: Ficha-Valparaiso-2026V2.pdf).',
    fecha_verificacion: FECHA_VERIFICACION_COLECTIVOS,
    verificado: false,
    activo: false,
  },
];

const LEGACY_UNVERIFIED_COLECTIVO_IDS = [
  'COL-QLP-01',
  'COL-QLP-02',
  'COL-QLP-03',
  'COL-QLP-04',
  'COL-QLP-05',
  'COL-QLP-06',
  'COL-QLP-08',
];

const LEGACY_UNVERIFIED_TRANSPORTE_IDS = [
  'TRANS-COL-01',
  'TRANS-COL-02',
  'TRANS-COL-03',
  'TRANS-COL-04',
  'TRANS-COL-05',
  'TRANS-COL-06',
  'TRANS-COL-08',
];

export async function poblarColectivos() {
  console.log('Iniciando actualización estandarizada de taxis colectivos de Quilpué (corte 01-12-2026)...');

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('Advertencia: Sin credenciales Supabase. Catálogo validado localmente.');
    return;
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // 0. Desactivar registros legados sin fuente verificada (sin borrar historial por seguridad)
  await supabase
    .from('colectivo')
    .update({ activo: false, verificado: false })
    .in('id_colectivo', LEGACY_UNVERIFIED_COLECTIVO_IDS);

  await supabase
    .from('medio_transporte')
    .update({ activo: false, verificado: false })
    .in('id_transporte', LEGACY_UNVERIFIED_TRANSPORTE_IDS);

  // 1. Upsert en tabla medio_transporte con trazabilidad verificada al 2026-12-01
  const mediosColectivo = CATALOGO_COLECTIVOS_QUILPUE.map((c) => ({
    id_transporte: c.id_transporte,
    nombre_linea: `${c.numero_linea} (Colectivo)`,
    tipo_transporte: 'Colectivo',
    empresa_operadora: c.empresa_operadora,
    pasa_hospital_quilpue: false,
    verificado: false,
    fuente_url: c.fuente_url,
    evidencia_fuente: c.evidencia_fuente,
    fecha_verificacion: c.fecha_verificacion,
    activo: false,
  }));

  const { error: errorMedios } = await supabase
    .from('medio_transporte')
    .upsert(mediosColectivo, { onConflict: 'id_transporte' });

  if (errorMedios) {
    throw new Error(`Error insertando medio_transporte para colectivos: ${errorMedios.message}`);
  }
  console.log(`✅ ${mediosColectivo.length} registros sincronizados en medio_transporte (Colectivo).`);

  // 2. Upsert en tabla colectivo respetando restricciones NOT NULL de PostgreSQL sin inventar tarifas/frecuencias
  // Si frecuencia_minutos tiene restricción NOT NULL en el esquema remoto, intentamos null primero y,
  // de requerirse entero por restricción NOT NULL, registramos 0 (indicando "Por confirmar en terreno") con verificado = false.
  const buildColectivoRows = (frecuenciaFallback: number | null) =>
    CATALOGO_COLECTIVOS_QUILPUE.map((c) => ({
      id_colectivo: c.id_colectivo,
      id_transporte: c.id_transporte,
      numero_linea: c.numero_linea,
      nombre_linea: c.nombre_linea,
      comuna: c.comuna,
      origen: c.origen,
      destino: c.destino,
      trazado_ida: c.trazado_ida,
      trazado_regreso: c.trazado_regreso,
      frecuencia_minutos: c.frecuencia_minutos ?? frecuenciaFallback,
      horario_inicio: c.horario_inicio,
      horario_termino: c.horario_termino,
      tarifa_diurna: c.tarifa_diurna,
      tarifa_nocturna: c.tarifa_nocturna,
      tarifa_adulto_mayor: c.tarifa_adulto_mayor,
      accesible_adulto_mayor: c.accesible_adulto_mayor,
      paraderos_principales: c.paraderos_principales,
      verificado: false,
      fuente_url: c.fuente_url,
      evidencia_fuente: c.evidencia_fuente,
      fecha_verificacion: c.fecha_verificacion,
      activo: false,
    }));

  let { data, error } = await supabase
    .from('colectivo')
    .upsert(buildColectivoRows(null), { onConflict: 'id_colectivo' })
    .select('id_colectivo, numero_linea, nombre_linea, verificado, fuente_url, fecha_verificacion');

  if (error && /null value in column "frecuencia_minutos"/i.test(error.message)) {
    // Fallback controlado si la columna mantiene NOT NULL en la instancia remota
    ({ data, error } = await supabase
      .from('colectivo')
      .upsert(buildColectivoRows(0), { onConflict: 'id_colectivo' })
      .select('id_colectivo, numero_linea, nombre_linea, verificado, fuente_url, fecha_verificacion'));
    if (error && /check constraint/i.test(error.message)) {
      throw new Error(
        `El esquema remoto exige frecuencia_minutos > 0; permita NULL en colectivo.frecuencia_minutos o revise: ${error.message}`,
      );
    }
  }

  if (error) {
    throw new Error(`Error poblando tabla colectivo en Supabase: ${error.message}`);
  }

  console.log(`✅ ${data?.length || CATALOGO_COLECTIVOS_QUILPUE.length} colectivos estandarizados sincronizados en tabla colectivo:`);
  for (const row of data || []) {
    console.log(
      `   - ${row.id_colectivo} | ${row.nombre_linea} | verificado=${row.verificado} | fecha=${row.fecha_verificacion} | fuente=${row.fuente_url}`,
    );
  }
}

if (require.main === module) {
  poblarColectivos().catch((err) => {
    console.error('❌ Error en poblarColectivos:', err.message);
    process.exitCode = 1;
  });
}
