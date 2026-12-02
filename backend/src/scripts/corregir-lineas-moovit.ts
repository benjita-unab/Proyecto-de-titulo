import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const FECHA_VERIFICACION = '2026-12-01';
const FUENTE_OPERADOR_DTPR_2025 =
  'https://dtpr.gob.cl/con-operacion-normal-comenzo-el-servicio-de-nuevas-empresas-de-transporte-publico-en-quilpue-y-villa-alemana/';

const OPERADOR_NUEVAS_EMPRESAS_DTPR =
  'Nuevas empresas reguladas DTPR (reemplazo ex UN1 Fenur, sept. 2025)';

const PARADAS_HOSPITAL_CAE = [
  { id_parada: 'PR-Q-051', orden: 1 }, // Av. Los Carrera esq. Thompson
  { id_parada: 'PR-Q-068', orden: 2 }, // Av. Los Carrera esq. David Cortés
  { id_parada: 'PR-Q-053', orden: 3 }, // Av. Los Carrera esq. San Martín
  { id_parada: 'PR-Q-056', orden: 4 }, // San Martín esq. Covadonga
  { id_parada: 'PR-Q-070', orden: 5 }, // San Martín esq. Samuel Valencia
  { id_parada: 'PR-Q-054', orden: 6 }, // San Martín esq. Buenos Aires
];

const PARADAS_302_MARGA_MARGA = [
  { id_parada: 'PR-Q-051', orden: 1 }, // Av. Los Carrera esq. Thompson
  { id_parada: 'PR-Q-068', orden: 2 }, // Av. Los Carrera esq. David Cortés
  { id_parada: 'PR-Q-071', orden: 3 }, // Av. Marga Marga esq. El Arrayán
  { id_parada: 'PR-Q-058', orden: 4 }, // Av. Marga Marga esq. Puchuncaví
];

/**
 * Paraderos en Quilpué donde las líneas 107, 111 y 119 YA PASARON el Hospital CAE
 * y circulan alejándose hacia Viña del Mar / Playa Ancha / Pompeya / destino final.
 * Deben excluirse de esas líneas para que Haversine nunca envíe a un adulto mayor
 * a tomar la micro en el sentido contrario (ej. Freire PR-Q-062 o Diego Portales PR-Q-078).
 */
const PARADAS_SENTIDO_CONTRARIO_107 = new Set([
  'PR-Q-060', 'PR-Q-075', 'PR-Q-076', 'PR-Q-062', 'PR-Q-078', 'PR-Q-024',
  'PR-Q-032', 'PR-Q-017', 'PR-Q-041', 'PR-Q-030', 'PR-Q-042', 'PR-Q-011',
  'PR-Q-029', 'PR-Q-005', 'PR-Q-006',
  // Después del Hospital hacia Belloto/Villa Alemana (dir=1)
  'PR-Q-132', 'PR-Q-124', 'PR-Q-140', 'PR-Q-146',
]);

const PARADAS_SENTIDO_CONTRARIO_111 = new Set([
  'PR-Q-060', 'PR-Q-075', 'PR-Q-076', 'PR-Q-062', 'PR-Q-078', 'PR-Q-024',
  'PR-Q-032', 'PR-Q-017', 'PR-Q-041', 'PR-Q-030', 'PR-Q-042', 'PR-Q-011',
  'PR-Q-029', 'PR-Q-005', 'PR-Q-006',
  // Después del Hospital hacia Los Pinos (dir=1)
  'PR-Q-057', 'PR-Q-126', 'PR-Q-135', 'PR-Q-129', 'PR-Q-116', 'PR-Q-099',
]);

const PARADAS_SENTIDO_CONTRARIO_119 = new Set([
  'PR-Q-076', 'PR-Q-062', 'PR-Q-078', 'PR-Q-079', 'PR-Q-024',
  // Después del Hospital hacia Pompeya (dir=0)
  'PR-Q-019', 'PR-Q-020', 'PR-Q-021', 'PR-Q-022', 'PR-Q-034', 'PR-Q-036', 'PR-Q-040',
  // Después del Hospital hacia Belloto/Villa Alemana (dir=1)
  'PR-Q-132', 'PR-Q-124', 'PR-Q-140', 'PR-Q-146',
]);

function removeLineFromCsv(csv: string | null | undefined, lineToRemove: string): string {
  if (!csv) return '';
  const target = lineToRemove.toLowerCase().trim();
  return csv
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.toLowerCase() !== target)
    .join(', ');
}

export async function corregirLineasMoovit() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.');
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  console.log('Iniciando corrección Moovit/DTPR (01-12-2026) para líneas 107, 111, 111D, 119 y 302...');

  // 1. Actualizar medio_transporte (operador actualizado post disolución UN1 Fenur + bandera pasa_hospital_quilpue)
  const mediosUpdate = [
    {
      id_transporte: 'DTPR-107',
      nombre_linea: 'Línea 107',
      tipo_transporte: 'Microbús',
      empresa_operadora: OPERADOR_NUEVAS_EMPRESAS_DTPR,
      activo: true,
      pasa_hospital_quilpue: true,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/209624.pdf',
      evidencia_fuente: `Moovit PDF verificado al ${FECHA_VERIFICACION} (Troncos Viejos – Las Rosas – Playa Ancha; acceso directo frente al Hospital CAE San Martín 1270). Operador actualizado tras cancelación UN1 Fenur (sept. 2025): ${FUENTE_OPERADOR_DTPR_2025}`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
    {
      id_transporte: 'DTPR-111',
      nombre_linea: 'Línea 111',
      tipo_transporte: 'Microbús',
      empresa_operadora: OPERADOR_NUEVAS_EMPRESAS_DTPR,
      activo: true,
      pasa_hospital_quilpue: true,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/351899.pdf',
      evidencia_fuente: `Moovit PDF verificado al ${FECHA_VERIFICACION} (Los Pinos – Hospital – Peyronet – Playa Ancha; acceso directo frente al Hospital CAE San Martín 1270; excluye variante 111-D por Troncal Sur). Operador actualizado tras cancelación UN1 Fenur (sept. 2025): ${FUENTE_OPERADOR_DTPR_2025}`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
    {
      id_transporte: 'DTPR-111D',
      nombre_linea: 'Línea 111D',
      tipo_transporte: 'Microbús',
      empresa_operadora: OPERADOR_NUEVAS_EMPRESAS_DTPR,
      activo: true,
      pasa_hospital_quilpue: false,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/506412.pdf',
      evidencia_fuente: `Excluida explícitamente del Hospital CAE: variante 111-D circula por Troncal Sur y NO pasa por el centro ni por San Martín 1270 (Moovit PDF ${FECHA_VERIFICACION}). Operador actualizado DTPR: ${FUENTE_OPERADOR_DTPR_2025}`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
    {
      id_transporte: 'DTPR-119',
      nombre_linea: 'Línea 119',
      tipo_transporte: 'Microbús',
      empresa_operadora: OPERADOR_NUEVAS_EMPRESAS_DTPR,
      activo: true,
      pasa_hospital_quilpue: true,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/209635.pdf',
      evidencia_fuente: `Moovit PDF verificado al ${FECHA_VERIFICACION} (Pompeya – Troncos Viejos / Peñablanca; acceso directo frente al Hospital CAE San Martín 1270; NO pasa por Irarrázaval ni Aníbal Pinto PR-Q-079). Operador actualizado DTPR: ${FUENTE_OPERADOR_DTPR_2025}`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
    {
      id_transporte: 'DTPR-302',
      nombre_linea: 'Línea 302',
      tipo_transporte: 'Microbús',
      empresa_operadora: 'Sol y Mar S.A.',
      activo: true,
      pasa_hospital_quilpue: false,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/209658.pdf',
      evidencia_fuente: `Moovit PDF verificado al ${FECHA_VERIFICACION} (Sol y Mar S.A. · Concón – Marga Marga – Peñablanca). NO circula por calle San Martín frente al Hospital CAE (San Martín 1270); circula por Av. Marga Marga a varias cuadras, por lo que pasa_hospital_quilpue=false y se excluye PR-Q-070.`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
  ];

  const { error: errMed } = await supabase
    .from('medio_transporte')
    .upsert(mediosUpdate, { onConflict: 'id_transporte' });
  if (errMed) throw new Error(`Error actualizando medio_transporte: ${errMed.message}`);
  console.log('✅ medio_transporte actualizado (107, 111, 111D, 119, 302).');

  // 2. Actualizar recorrido_transporte con trazados verificados en Moovit al 01-12-2026
  const recorridosUpdate = [
    {
      id_recorrido: 'REC-DTPR-107',
      id_transporte: 'DTPR-107',
      nombre_recorrido: 'Troncos Viejos – Las Rosas – Playa Ancha',
      sentido: 'Ida y Retorno',
      calles_principales:
        'Centro → Hospital CAE: Av. Los Carrera (Los Carrera 277 → 549 → 981 → 1422-1448) → San Martín (San Martín - Covadonga / Sur → San Martín - Samuel Valencia / Sur → Hospital Quilpué / Sur) → Buenos Aires - Peyronet. Paraderos válidos hacia Hospital CAE: PR-Q-051, PR-Q-068, PR-Q-053, PR-Q-056, PR-Q-070, PR-Q-054.',
      pasa_hospital_quilpue: true,
      activo: true,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/209624.pdf',
      evidencia_fuente: `Trazado verificado Moovit PDF al ${FECHA_VERIFICACION} (sin paso por eje Claudio Vicuña–Aníbal Pinto hacia Hospital). Operador regulado DTPR post UN1 Fenur (sept. 2025): ${FUENTE_OPERADOR_DTPR_2025}`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
    {
      id_recorrido: 'REC-DTPR-111',
      id_transporte: 'DTPR-111',
      nombre_recorrido: 'Los Pinos – Hospital – Peyronet – Playa Ancha',
      sentido: 'Ida y Retorno',
      calles_principales:
        'Centro → Hospital CAE: Av. Los Carrera (Los Carrera 277 → 549 → 981 → 1422-1448) → San Martín (San Martín - Covadonga → San Martín - Samuel Valencia / Sur → Hospital Quilpué / Sur → San Martín 1450) → Peyronet 1590 → Los Pinos. Excluye variante 111-D (Troncal Sur). Paraderos válidos hacia Hospital CAE: PR-Q-051, PR-Q-068, PR-Q-053, PR-Q-056, PR-Q-070, PR-Q-054.',
      pasa_hospital_quilpue: true,
      activo: true,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/351899.pdf',
      evidencia_fuente: `Trazado verificado Moovit PDF al ${FECHA_VERIFICACION} (sin paso por eje Claudio Vicuña–Aníbal Pinto hacia Hospital; excluye 111-D https://appassets.mvtdev.com/map/188/l/3121/506412.pdf). Operador regulado DTPR post UN1 Fenur (sept. 2025): ${FUENTE_OPERADOR_DTPR_2025}`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
    {
      id_recorrido: 'REC-DTPR-111D',
      id_transporte: 'DTPR-111D',
      nombre_recorrido: 'Variante 111-D (Troncal Sur – Excluida Hospital CAE)',
      sentido: 'Ida y Retorno',
      calles_principales:
        'Circula por Autopista Troncal Sur. NO pasa por el centro de Quilpué ni frente al Hospital CAE (San Martín 1270).',
      pasa_hospital_quilpue: false,
      activo: true,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/506412.pdf',
      evidencia_fuente: `Moovit PDF verificado al ${FECHA_VERIFICACION}: variante 111-D excluida explícitamente de recomendaciones hacia Hospital CAE.`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
    {
      id_recorrido: 'REC-DTPR-119',
      id_transporte: 'DTPR-119',
      nombre_recorrido: 'Pompeya – Troncos Viejos / Peñablanca',
      sentido: 'Ida y Retorno',
      calles_principales:
        'Centro → Hospital CAE: Pedro Montt - Samuel Valencia → Av. Los Carrera (Los Carrera 277 → 549 → 981 → 1422-1448) → San Martín (San Martín - Covadonga / Sur → San Martín - Samuel Valencia / Sur → Hospital Quilpué / Sur) → Buenos Aires - Peyronet. NO pasa por Irarrázaval ni Aníbal Pinto (PR-Q-079). Paraderos válidos hacia Hospital CAE: PR-Q-051, PR-Q-068, PR-Q-053, PR-Q-056, PR-Q-070, PR-Q-054.',
      pasa_hospital_quilpue: true,
      activo: true,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/209635.pdf',
      evidencia_fuente: `Trazado verificado Moovit PDF al ${FECHA_VERIFICACION} (eliminada asociación errónea PR-Q-079 Irarrázaval esq. Aníbal Pinto). Operador regulado DTPR post UN1 Fenur (sept. 2025): ${FUENTE_OPERADOR_DTPR_2025}`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
    {
      id_recorrido: 'REC-DTPR-302',
      id_transporte: 'DTPR-302',
      nombre_recorrido: 'Concón – Marga Marga – Peñablanca (Sol y Mar S.A.)',
      sentido: 'Ida y Retorno',
      calles_principales:
        'Centro → sector Marga Marga: Los Carrera 981 → Los Carrera - David Cortés → David Cortés → Blanco - San Martín → Marga Marga - Recoleta → Marga Marga - Samuel Valencia → Marga Marga - Porvenir. Regreso hacia Concón: Marga Marga - Buenos Aires → Blanco - Las Rosas → Freire → centro → Los Carrera. NO circula por calle San Martín frente al Hospital CAE (San Martín 1270).',
      pasa_hospital_quilpue: false,
      activo: true,
      verificado: true,
      fuente_url: 'https://appassets.mvtdev.com/map/188/l/3121/209658.pdf',
      evidencia_fuente: `Trazado verificado Moovit PDF al ${FECHA_VERIFICACION} (Sol y Mar S.A.): eliminada asociación errónea PR-Q-070 (San Martín esq. Samuel Valencia); marcada pasa_hospital_quilpue=false por circular por Av. Marga Marga a varias cuadras de San Martín 1270.`,
      fecha_verificacion: FECHA_VERIFICACION,
    },
  ];

  const { error: errRec } = await supabase
    .from('recorrido_transporte')
    .upsert(recorridosUpdate, { onConflict: 'id_recorrido' });
  if (errRec) throw new Error(`Error actualizando recorrido_transporte: ${errRec.message}`);
  console.log('✅ recorrido_transporte actualizado (107, 111, 111D, 119, 302).');

  // 3. Limpiar y poblar recorrido_parada (sin PR-Q-079 para 119 y sin PR-Q-070 para 302)
  const targetRecorridos = ['REC-DTPR-107', 'REC-DTPR-111', 'REC-DTPR-119', 'REC-DTPR-302'];
  const { error: errDel } = await supabase
    .from('recorrido_parada')
    .delete()
    .in('id_recorrido', targetRecorridos);
  if (errDel) throw new Error(`Error limpiando recorrido_parada: ${errDel.message}`);

  const rpRows = [
    ...['REC-DTPR-107', 'REC-DTPR-111', 'REC-DTPR-119'].flatMap((idRec) =>
      PARADAS_HOSPITAL_CAE.map((p) => ({
        id_recorrido_parada: `RP-${idRec.replace('REC-DTPR-', '')}-${p.id_parada}`,
        id_recorrido: idRec,
        id_parada: p.id_parada,
        orden: p.orden,
      })),
    ),
    ...PARADAS_302_MARGA_MARGA.map((p) => ({
      id_recorrido_parada: `RP-302-${p.id_parada}`,
      id_recorrido: 'REC-DTPR-302',
      id_parada: p.id_parada,
      orden: p.orden,
    })),
  ];

  const { error: errRp } = await supabase
    .from('recorrido_parada')
    .upsert(rpRows, { onConflict: 'id_recorrido_parada' });
  if (errRp) throw new Error(`Error insertando recorrido_parada: ${errRp.message}`);
  console.log(`✅ recorrido_parada actualizado con ${rpRows.length} vínculos verificados.`);

  // 4. Corregir parada.lineas_asociadas (CRÍTICO para HaversineService):
  //    - Eliminar Línea 119 de PR-Q-079 (Irarrázaval esq. Aníbal Pinto)
  //    - Eliminar Línea 302 de PR-Q-070 (San Martín esq. Samuel Valencia)
  //    - Eliminar 107/111/119 de paraderos en sentido contrario (hacia Viña del Mar / alejándose del Hospital CAE)
  const paradasAfectadasIds = [
    ...new Set([
      'PR-Q-079',
      'PR-Q-070',
      ...PARADAS_SENTIDO_CONTRARIO_107,
      ...PARADAS_SENTIDO_CONTRARIO_111,
      ...PARADAS_SENTIDO_CONTRARIO_119,
    ]),
  ];
  const { data: paradasToFix, error: errFetchPar } = await supabase
    .from('parada')
    .select('id_parada, nombre, lineas_asociadas')
    .in('id_parada', paradasAfectadasIds);
  if (errFetchPar) throw new Error(`Error leyendo paradas a depurar: ${errFetchPar.message}`);

  let updatedStopsCount = 0;
  for (const par of paradasToFix || []) {
    let updated = par.lineas_asociadas || '';
    if (par.id_parada === 'PR-Q-070') updated = removeLineFromCsv(updated, 'Línea 302');
    if (PARADAS_SENTIDO_CONTRARIO_107.has(par.id_parada)) updated = removeLineFromCsv(updated, 'Línea 107');
    if (PARADAS_SENTIDO_CONTRARIO_111.has(par.id_parada)) updated = removeLineFromCsv(updated, 'Línea 111');
    if (PARADAS_SENTIDO_CONTRARIO_119.has(par.id_parada)) updated = removeLineFromCsv(updated, 'Línea 119');

    if (updated !== (par.lineas_asociadas || '')) {
      const { error: errUpdPar } = await supabase
        .from('parada')
        .update({ lineas_asociadas: updated })
        .eq('id_parada', par.id_parada);
      if (errUpdPar) throw new Error(`Error actualizando ${par.id_parada}: ${errUpdPar.message}`);
      updatedStopsCount++;
    }
  }
  console.log(`✅ ${updatedStopsCount} paraderos de Quilpué depurados (solo sentido hacia Hospital CAE; excluidos sentidos hacia Viña/salida).`);

  // 5. Verificación SQL inmediata
  const { data: check119 } = await supabase
    .from('recorrido_parada')
    .select('*')
    .eq('id_recorrido', 'REC-DTPR-119')
    .eq('id_parada', 'PR-Q-079');
  const { data: check302 } = await supabase
    .from('recorrido_parada')
    .select('*')
    .eq('id_recorrido', 'REC-DTPR-302')
    .eq('id_parada', 'PR-Q-070');
  const { data: hospRecs } = await supabase
    .from('recorrido_transporte')
    .select('id_recorrido, id_transporte, nombre_recorrido, pasa_hospital_quilpue, fuente_url')
    .eq('pasa_hospital_quilpue', true)
    .order('id_transporte');

  console.log('\n=== VERIFICACIÓN SQL POST-CORRECCIÓN ===');
  console.log('Vínculos REC-DTPR-119 <-> PR-Q-079:', check119?.length ?? 0);
  console.log('Vínculos REC-DTPR-302 <-> PR-Q-070:', check302?.length ?? 0);
  console.log('Recorridos con pasa_hospital_quilpue=true:', JSON.stringify(hospRecs, null, 2));
}

if (require.main === module) {
  corregirLineasMoovit().catch((err) => {
    console.error('❌ Error en corregirLineasMoovit:', err.message);
    process.exitCode = 1;
  });
}
