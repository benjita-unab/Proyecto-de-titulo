import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

dotenv.config();

const GTFS_DIR = path.resolve(__dirname, '../../data/gtfs');
const DTPR_SOURCE_URL = 'https://dtpr.gob.cl';

// Coordenadas oficiales de referencia del Hospital de Quilpué (San Martín 1270)
const HOSPITAL_QUILPUE_LAT = -33.0525;
const HOSPITAL_QUILPUE_LON = -71.4337;
const HOSPITAL_DIRECT_RADIUS_METERS = 250;
const HOSPITAL_NEARBY_RADIUS_METERS = 500;

const MARGA_PREFIX_TO_COMUNA: Record<string, string> = {
  'PR-Q-': 'Quilpué',
  'PR-A-': 'Villa Alemana',
  'PR-L-': 'Limache',
  'PR-O-': 'Olmué',
};

interface GtfsStop {
  stopId: string;
  stopCode: string;
  stopName: string;
  lat: number;
  lon: number;
  comuna: string;
  distanceToHospitalMeters: number;
}

interface GtfsRoute {
  routeId: string;
  shortName: string;
  longName: string;
}

interface GtfsTrip {
  tripId: string;
  routeId: string;
  serviceId: string;
  headsign: string;
  directionId: string;
}

interface ServiceWindow {
  minTime: string | null;
  maxTime: string | null;
  trips: Set<string>;
}

interface RouteAggregate {
  route: GtfsRoute;
  communes: Set<string>;
  stopIds: Set<string>;
  directHospitalStopIds: Set<string>;
  nearbyHospitalStopIds: Set<string>;
  directions: Set<string>;
  services: Record<'L' | 'S' | 'D', ServiceWindow>;
  // Guardamos un viaje representativo (con más paradas en Marga Marga) por sentido
  sampleTrips: Map<string, Array<{ seq: number; stopId: string }>>;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeGtfsTimeToHHMM(rawTime: string | null): string | null {
  if (!rawTime) return null;
  const parts = rawTime.trim().split(':');
  if (parts.length < 2) return null;
  const hh = Number(parts[0]);
  const mm = Number(parts[1]);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  if (hh >= 24) return '23:59';
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function formatFrequency(weekdayTrips: number, minTime: string | null, maxTime: string | null, directionsCount: number): string {
  if (weekdayTrips <= 0) return 'Según calendario DTPR';
  const start = normalizeGtfsTimeToHHMM(minTime);
  const end = normalizeGtfsTimeToHHMM(maxTime);
  if (!start || !end) return `${weekdayTrips} salidas/día hábil (DTPR)`;

  const spanMinutes = Math.max(60, timeToMinutes(end) - timeToMinutes(start));
  const tripsPerDir = Math.max(1, Math.round(weekdayTrips / Math.max(1, directionsCount)));
  const avgInterval = Math.max(5, Math.min(90, Math.round(spanMinutes / tripsPerDir)));
  return `Cada ~${avgInterval} min (${weekdayTrips} viajes/día hábil DTPR)`;
}

function extractMainCorridors(
  agg: RouteAggregate,
  stopsMap: Map<string, GtfsStop>,
): string {
  // Selecciona el viaje con más paradas en Marga Marga para extraer calles representativas
  let bestTripStops: Array<{ seq: number; stopId: string }> = [];
  for (const tripStops of agg.sampleTrips.values()) {
    if (tripStops.length > bestTripStops.length) {
      bestTripStops = tripStops;
    }
  }
  bestTripStops.sort((a, b) => a.seq - b.seq);

  const uniqueStreets: string[] = [];
  const seenStreet = new Set<string>();
  for (const item of bestTripStops) {
    const stop = stopsMap.get(item.stopId);
    if (!stop) continue;
    const primaryStreet = stop.stopName.split(/\s+esq\.?\s+/i)[0].trim();
    const key = primaryStreet.toLowerCase();
    if (primaryStreet && !seenStreet.has(key)) {
      seenStreet.add(key);
      uniqueStreets.push(primaryStreet);
    }
  }

  const streetsSummary = uniqueStreets.slice(0, 10).join(', ');
  const communesSummary = [...agg.communes].sort().join(', ');

  const notes: string[] = [];
  if (agg.directHospitalStopIds.size > 0) {
    const hospStopNames = [...agg.directHospitalStopIds]
      .sort()
      .map((id) => {
        const s = stopsMap.get(id);
        return s ? `${s.stopId} ${s.stopName} (${Math.round(s.distanceToHospitalMeters)} m)` : id;
      })
      .join('; ');
    notes.push(`Acceso directo Hospital de Quilpué: ${hospStopNames}`);
  } else if (agg.nearbyHospitalStopIds.size > 0) {
    const nearStopNames = [...agg.nearbyHospitalStopIds]
      .sort()
      .map((id) => {
        const s = stopsMap.get(id);
        return s ? `${s.stopId} ${s.stopName} (${Math.round(s.distanceToHospitalMeters)} m)` : id;
      })
      .join('; ');
    notes.push(`Cercano por Av. Los Carrera: ${nearStopNames}`);
  }

  return [
    streetsSummary ? `Ejes en Marga Marga: ${streetsSummary}.` : '',
    `Comunas: ${communesSummary}.`,
    ...notes,
  ]
    .filter(Boolean)
    .join(' ');
}

async function batchUpsert(
  supabase: SupabaseClient,
  table: string,
  rows: Record<string, any>[],
  onConflict: string,
  batchSize = 100,
): Promise<number> {
  let total = 0;
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const { error } = await (supabase.from(table) as any).upsert(chunk, { onConflict });
    if (error) {
      throw new Error(`Error en upsert de tabla "${table}" (lote ${i}-${i + chunk.length}): ${error.message}`);
    }
    total += chunk.length;
  }
  return total;
}

async function run() {
  const args = new Set(process.argv.slice(2));
  const applyMode = args.has('--apply');
  const paradasOnly = args.has('--paradas-only');

  const requiredFiles = ['stops.txt', 'routes.txt', 'calendar.txt', 'trips.txt', 'stop_times.txt'];
  for (const file of requiredFiles) {
    const fullPath = path.join(GTFS_DIR, file);
    if (!fs.existsSync(fullPath)) {
      console.error(`❌ Falta el archivo GTFS requerido: ${fullPath}`);
      process.exit(1);
    }
  }

  console.log(`📂 Leyendo GTFS oficial DTPR Gran Valparaíso desde: ${GTFS_DIR}`);

  // 1. calendar.txt
  const calLines = fs.readFileSync(path.join(GTFS_DIR, 'calendar.txt'), 'utf8').trim().split(/\r?\n/);
  const calHeader = parseCsvLine(calLines[0]);
  const cIdx = Object.fromEntries(calHeader.map((h, i) => [h, i]));
  let calStart = '20240526';
  let calEnd = '20251231';
  if (calLines.length > 1) {
    const firstCal = parseCsvLine(calLines[1]);
    calStart = firstCal[cIdx.start_date] || calStart;
    calEnd = firstCal[cIdx.end_date] || calEnd;
  }

  // 2. stops.txt (filtrando Marga Marga: PR-Q, PR-A, PR-L, PR-O)
  const stopsLines = fs.readFileSync(path.join(GTFS_DIR, 'stops.txt'), 'utf8').trim().split(/\r?\n/);
  const stopsHeader = parseCsvLine(stopsLines[0]);
  const sIdx = Object.fromEntries(stopsHeader.map((h, i) => [h, i]));
  const margaStops = new Map<string, GtfsStop>();

  for (let i = 1; i < stopsLines.length; i++) {
    const cols = parseCsvLine(stopsLines[i]);
    const stopId = cols[sIdx.stop_id]?.trim();
    if (!stopId) continue;
    const prefix = stopId.slice(0, 5);
    const comuna = MARGA_PREFIX_TO_COMUNA[prefix];
    if (!comuna) continue;

    const lat = Number(cols[sIdx.stop_lat]);
    const lon = Number(cols[sIdx.stop_lon]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    margaStops.set(stopId, {
      stopId,
      stopCode: (cols[sIdx.stop_code] || stopId).trim(),
      stopName: (cols[sIdx.stop_name] || stopId).trim(),
      lat,
      lon,
      comuna,
      distanceToHospitalMeters: haversineMeters(HOSPITAL_QUILPUE_LAT, HOSPITAL_QUILPUE_LON, lat, lon),
    });
  }

  // 3. routes.txt
  const routesLines = fs.readFileSync(path.join(GTFS_DIR, 'routes.txt'), 'utf8').trim().split(/\r?\n/);
  const routesHeader = parseCsvLine(routesLines[0]);
  const rIdx = Object.fromEntries(routesHeader.map((h, i) => [h, i]));
  const routesMap = new Map<string, GtfsRoute>();

  for (let i = 1; i < routesLines.length; i++) {
    const cols = parseCsvLine(routesLines[i]);
    const routeId = cols[rIdx.route_id]?.trim();
    if (!routeId) continue;
    routesMap.set(routeId, {
      routeId,
      shortName: (cols[rIdx.route_short_name] || routeId).trim(),
      longName: (cols[rIdx.route_long_name] || '').trim(),
    });
  }

  // 4. trips.txt
  const tripsLines = fs.readFileSync(path.join(GTFS_DIR, 'trips.txt'), 'utf8').trim().split(/\r?\n/);
  const tripsHeader = parseCsvLine(tripsLines[0]);
  const tIdx = Object.fromEntries(tripsHeader.map((h, i) => [h, i]));
  const tripsMap = new Map<string, GtfsTrip>();

  for (let i = 1; i < tripsLines.length; i++) {
    const cols = parseCsvLine(tripsLines[i]);
    const tripId = cols[tIdx.trip_id]?.trim();
    if (!tripId) continue;
    tripsMap.set(tripId, {
      tripId,
      routeId: cols[tIdx.route_id]?.trim() || '',
      serviceId: cols[tIdx.service_id]?.trim() || '',
      headsign: cols[tIdx.trip_headsign]?.trim() || '',
      directionId: cols[tIdx.direction_id]?.trim() || '0',
    });
  }

  // 5. stop_times.txt (lectura por streaming para soportar 140+ MB con bajo consumo de RAM)
  const stopToRoutes = new Map<string, Set<string>>();
  const routeAggs = new Map<string, RouteAggregate>();

  const getOrCreateAgg = (routeId: string): RouteAggregate | null => {
    const route = routesMap.get(routeId);
    if (!route) return null;
    if (!routeAggs.has(routeId)) {
      routeAggs.set(routeId, {
        route,
        communes: new Set(),
        stopIds: new Set(),
        directHospitalStopIds: new Set(),
        nearbyHospitalStopIds: new Set(),
        directions: new Set(),
        services: {
          L: { minTime: null, maxTime: null, trips: new Set() },
          S: { minTime: null, maxTime: null, trips: new Set() },
          D: { minTime: null, maxTime: null, trips: new Set() },
        },
        sampleTrips: new Map(),
      });
    }
    return routeAggs.get(routeId)!;
  };

  // Para elegir un viaje representativo por (routeId, directionId) sin almacenar todos los trips
  const chosenSampleTripId = new Map<string, string>();

  const rl = readline.createInterface({
    input: fs.createReadStream(path.join(GTFS_DIR, 'stop_times.txt'), { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });

  let isHeader = true;
  let stIdx: Record<string, number> = {};
  let stopTimesRows = 0;

  for await (const line of rl) {
    if (!line) continue;
    if (isHeader) {
      const headers = line.split(',');
      stIdx = Object.fromEntries(headers.map((h, i) => [h.trim(), i]));
      isHeader = false;
      continue;
    }
    stopTimesRows++;

    const cols = line.split(',');
    const stopId = cols[stIdx.stop_id]?.trim();
    const stop = margaStops.get(stopId);
    if (!stop) continue;

    const tripId = cols[stIdx.trip_id]?.trim();
    const trip = tripsMap.get(tripId);
    if (!trip) continue;

    const agg = getOrCreateAgg(trip.routeId);
    if (!agg) continue;

    // Asociar línea al paradero
    if (!stopToRoutes.has(stopId)) stopToRoutes.set(stopId, new Set());
    stopToRoutes.get(stopId)!.add(agg.route.shortName);

    // Agregar estadísticas de la ruta
    agg.communes.add(stop.comuna);
    agg.stopIds.add(stopId);
    agg.directions.add(trip.directionId);

    if (stop.distanceToHospitalMeters <= HOSPITAL_DIRECT_RADIUS_METERS) {
      agg.directHospitalStopIds.add(stopId);
    } else if (stop.distanceToHospitalMeters <= HOSPITAL_NEARBY_RADIUS_METERS) {
      agg.nearbyHospitalStopIds.add(stopId);
    }

    const dep = cols[stIdx.departure_time]?.trim() || cols[stIdx.arrival_time]?.trim() || null;
    if (trip.serviceId === 'L' || trip.serviceId === 'S' || trip.serviceId === 'D') {
      const win = agg.services[trip.serviceId];
      win.trips.add(tripId);
      if (dep) {
        if (!win.minTime || dep < win.minTime) win.minTime = dep;
        if (!win.maxTime || dep > win.maxTime) win.maxTime = dep;
      }
    }

    // Guardar secuencia de paradas de un viaje laboral representativo por (routeId, directionId)
    const dirKey = `${trip.routeId}|${trip.directionId}`;
    if (!chosenSampleTripId.has(dirKey) && trip.serviceId === 'L') {
      chosenSampleTripId.set(dirKey, tripId);
    }
    if (chosenSampleTripId.get(dirKey) === tripId) {
      if (!agg.sampleTrips.has(tripId)) agg.sampleTrips.set(tripId, []);
      agg.sampleTrips.get(tripId)!.push({
        seq: Number(cols[stIdx.stop_sequence]) || 0,
        stopId,
      });
    }
  }

  const verifiedAt = new Date().toISOString();

  // 6. Construir payloads listos para Supabase
  const paradasPayload = [...margaStops.values()]
    .sort((a, b) => a.stopId.localeCompare(b.stopId))
    .map((stop) => {
      const lines = [...(stopToRoutes.get(stop.stopId) || [])]
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map((shortName) => `Línea ${shortName}`);
      const lineasAsociadas = lines.length > 0 ? lines.join(', ') : 'Paradero oficial DTPR';

      return {
        id_parada: stop.stopId,
        codigo_parada: stop.stopCode,
        nombre: stop.stopName,
        direccion: `${stop.stopName}, ${stop.comuna}`,
        latitud: Number(stop.lat.toFixed(7)),
        longitud: Number(stop.lon.toFixed(7)),
        comuna: stop.comuna,
        es_punto_seguro: true,
        tipo_parada: 'Microbús (Paradero Oficial DTPR)',
        lineas_asociadas: lineasAsociadas,
        activo: true,
        verificado: true,
        fuente_url: DTPR_SOURCE_URL,
        evidencia_fuente: `GTFS oficial DTPR Gran Valparaíso (stops.txt/stop_times.txt, vigencia ${calStart}-${calEnd}): stop_id=${stop.stopId}, stop_name="${stop.stopName}", lat=${stop.lat}, lon=${stop.lon}, lineas="${lineasAsociadas}"`,
        fecha_verificacion: verifiedAt,
      };
    });

  const sortedAggs = [...routeAggs.values()].sort((a, b) =>
    a.route.shortName.localeCompare(b.route.shortName, undefined, { numeric: true }),
  );

  const mediosPayload = sortedAggs.map((agg) => ({
    id_transporte: `DTPR-${agg.route.shortName}`,
    nombre_linea: `Línea ${agg.route.shortName}`,
    tipo_transporte: 'Microbús',
    empresa_operadora: 'DTPR Gran Valparaíso',
    activo: true,
  }));

  const recorridosPayload = sortedAggs.map((agg) => {
    const pasaHospitalDirecto = agg.directHospitalStopIds.size > 0;
    const directStopsList = [...agg.directHospitalStopIds].sort().join(', ');
    const nearbyStopsList = [...agg.nearbyHospitalStopIds].sort().join(', ');
    const sentido = agg.directions.size > 1 ? 'Ida y Retorno' : 'Sentido único en Marga Marga';

    return {
      id_recorrido: `REC-DTPR-${agg.route.shortName}`,
      id_transporte: `DTPR-${agg.route.shortName}`,
      nombre_recorrido: agg.route.longName || `Línea ${agg.route.shortName}`,
      sentido,
      calles_principales: extractMainCorridors(agg, margaStops),
      frecuencia: formatFrequency(
        agg.services.L.trips.size,
        agg.services.L.minTime,
        agg.services.L.maxTime,
        agg.directions.size,
      ),
      pasa_hospital_quilpue: pasaHospitalDirecto,
      activo: true,
      verificado: true,
      fuente_url: DTPR_SOURCE_URL,
      evidencia_fuente: `GTFS oficial DTPR Gran Valparaíso (routes.txt/trips.txt/stop_times.txt, vigencia ${calStart}-${calEnd}): route_id=${agg.route.routeId}, route_short_name=${agg.route.shortName}, route_long_name="${agg.route.longName}", paradas_marga_marga=${agg.stopIds.size}, paradas_hospital_directas=[${directStopsList}], paradas_los_carrera=[${nearbyStopsList}]`,
      fecha_verificacion: verifiedAt,
    };
  });

  const horariosPayload: Array<Record<string, any>> = [];
  const serviceMeta: Array<{ key: 'L' | 'S' | 'D'; tipo_dia: 'semana' | 'sabado' | 'domingo'; dias: string }> = [
    { key: 'L', tipo_dia: 'semana', dias: 'Lunes a Viernes' },
    { key: 'S', tipo_dia: 'sabado', dias: 'Sábados' },
    { key: 'D', tipo_dia: 'domingo', dias: 'Domingos y Festivos' },
  ];

  for (const agg of sortedAggs) {
    for (const meta of serviceMeta) {
      const win = agg.services[meta.key];
      const inicio = normalizeGtfsTimeToHHMM(win.minTime);
      const termino = normalizeGtfsTimeToHHMM(win.maxTime);
      if (!inicio || !termino) continue;

      horariosPayload.push({
        id_horario: `HOR-DTPR-${agg.route.shortName}-${meta.key}`,
        id_transporte: `DTPR-${agg.route.shortName}`,
        tipo_dia: meta.tipo_dia,
        dias: meta.dias,
        hora_inicio: inicio,
        hora_termino: termino,
        activo: true,
      });
    }
  }

  const directHospitalRoutes = recorridosPayload.filter((r) => r.pasa_hospital_quilpue);

  console.log('\n📊 RESUMEN VERIFICADO GTFS DTPR MARGA MARGA');
  console.log(`- Filas procesadas de stop_times.txt: ${stopTimesRows.toLocaleString('es-CL')}`);
  console.log(`- Vigencia calendario GTFS: ${calStart} a ${calEnd}`);
  console.log(`- Paraderos oficiales Marga Marga: ${paradasPayload.length}`);
  console.log(`- Líneas oficiales Marga Marga: ${mediosPayload.length}`);
  console.log(`- Líneas con parada directa frente al Hospital de Quilpué (<=250 m): ${directHospitalRoutes.length}`);
  for (const r of directHospitalRoutes) {
    console.log(`  • ${r.id_transporte} (${r.nombre_recorrido}) — ${r.calles_principales}`);
  }
  console.log(`- Franjas horarias verificadas (horario_servicio): ${horariosPayload.length}`);

  // Guardar resumen local JSON (dentro de backend/data/gtfs/, ignorado por git)
  const summaryPath = path.join(GTFS_DIR, 'marga-marga-verificado.json');
  fs.writeFileSync(
    summaryPath,
    JSON.stringify(
      {
        generadoEn: verifiedAt,
        fuenteUrl: DTPR_SOURCE_URL,
        vigenciaGtfs: { inicio: calStart, termino: calEnd },
        totales: {
          paradas: paradasPayload.length,
          medios: mediosPayload.length,
          recorridos: recorridosPayload.length,
          recorridosHospitalDirecto: directHospitalRoutes.length,
          horarios: horariosPayload.length,
        },
        recorridosHospitalDirecto: directHospitalRoutes,
      },
      null,
      2,
    ),
    'utf8',
  );
  console.log(`💾 Resumen guardado en: ${summaryPath}`);

  if (!applyMode) {
    console.log('\nℹ️ Modo simulación (--dry-run). No se escribieron cambios en Supabase.');
    console.log('   Para cargar en Supabase ejecuta: npm run db:import-gtfs -- --apply');
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY en backend/.env');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log('\n🚀 Iniciando carga verificada en Supabase...');

  const paradasCount = await batchUpsert(supabase, 'parada', paradasPayload, 'id_parada', 100);
  console.log(`✅ parada: ${paradasCount} paraderos oficiales DTPR sincronizados.`);

  if (paradasOnly) {
    console.log('✅ Carga finalizada en modo --paradas-only.');
    return;
  }

  const mediosCount = await batchUpsert(supabase, 'medio_transporte', mediosPayload, 'id_transporte', 100);
  console.log(`✅ medio_transporte: ${mediosCount} líneas oficiales DTPR sincronizadas.`);

  try {
    const recorridosCount = await batchUpsert(supabase, 'recorrido_transporte', recorridosPayload, 'id_recorrido', 50);
    console.log(`✅ recorrido_transporte: ${recorridosCount} recorridos verificados sincronizados.`);
  } catch (err: any) {
    console.error(`❌ ${err.message}`);
    console.error('👉 Ejecuta primero backend/src/scripts/migrar-verificacion-fuentes.sql en el SQL Editor de Supabase para agregar las columnas "activo" y "pasa_hospital_quilpue" en recorrido_transporte.');
    process.exit(1);
  }

  const horariosCount = await batchUpsert(supabase, 'horario_servicio', horariosPayload, 'id_horario', 100);
  console.log(`✅ horario_servicio: ${horariosCount} franjas horarias oficiales sincronizadas.`);
  console.log('\n🎉 Sincronización GTFS oficial DTPR completada exitosamente.');
}

if (require.main === module) {
  run().catch((err) => {
    console.error('❌ Error fatal en importar-gtfs-dtpr:', err);
    process.exit(1);
  });
}
