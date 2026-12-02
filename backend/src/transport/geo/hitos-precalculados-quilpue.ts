import { ParadaCercanaResultado } from './haversine.service';
import { ParadaData } from './paradas-catalogo';

export interface ParadaHitoPrecalculada {
  idParada: string;
  codigoParada: string;
  nombre: string;
  direccion: string;
  latitud: number;
  longitud: number;
  lineas: Array<{ linea: string; frecuencia: string }>;
  fuenteUrl: string;
}

export interface HitoPrecalculadoQuilpue {
  id: 'estacion' | 'plaza' | 'mall' | 'municipalidad' | 'belloto' | 'lospinos';
  nombre: string;
  aliases: string[];
  latitud: number;
  longitud: number;
  paradaPrincipal: ParadaHitoPrecalculada;
  paradaBajadaHospital: {
    idParada: string;
    nombre: string;
    latitud: number;
    longitud: number;
  };
}

/**
 * Plan de emergencia precalculado para los hitos clave dentro de la comuna de Quilpué
 * (Estación Quilpué, Plaza de Quilpué, Mall Plaza del Sol, Municipalidad de Quilpué,
 * El Belloto y Los Pinos).
 *
 * Todos los códigos PR-Q-*, coordenadas y frecuencias provienen exclusivamente del
 * GTFS oficial DTPR Gran Valparaíso y los trazados verificados en Moovit al 01-12-2026
 * (solo sentido hacia Hospital CAE de Quilpué — San Martín 1270).
 */
export const HITOS_PRECALCULADOS_QUILPUE: HitoPrecalculadoQuilpue[] = [
  {
    id: 'estacion',
    nombre: 'Estación Quilpué',
    aliases: ['Estación Quilpué', 'estacion', 'metro quilpue'],
    latitud: -33.045,
    longitud: -71.4428,
    paradaPrincipal: {
      idParada: 'PR-Q-065',
      codigoParada: 'PR-Q-065',
      nombre: 'Av. Los Carrera esq. Cumming',
      direccion: 'Av. Los Carrera esq. Cumming, Quilpué (sentido Hospital CAE)',
      latitud: -33.0482883,
      longitud: -71.4414996,
      lineas: [
        { linea: 'Línea 119', frecuencia: 'Cada ~11 min' },
        { linea: 'Línea 111', frecuencia: 'Cada ~15 min' },
        { linea: 'Línea 107', frecuencia: 'Cada ~16 min' },
      ],
      fuenteUrl: 'https://dtpr.gob.cl',
    },
    paradaBajadaHospital: {
      idParada: 'PR-Q-070',
      nombre: 'San Martín esq. Samuel Valencia (PR-Q-070)',
      latitud: -33.0518023,
      longitud: -71.4333552,
    },
  },
  {
    id: 'plaza',
    nombre: 'Plaza de Quilpué',
    aliases: ['Plaza de Quilpué', 'plaza', 'plaza vieja', 'plaza irarrazabal'],
    latitud: -33.0478,
    longitud: -71.4422,
    paradaPrincipal: {
      idParada: 'PR-Q-065',
      codigoParada: 'PR-Q-065',
      nombre: 'Av. Los Carrera esq. Cumming',
      direccion: 'Av. Los Carrera esq. Cumming, Quilpué (sentido Hospital CAE)',
      latitud: -33.0482883,
      longitud: -71.4414996,
      lineas: [
        { linea: 'Línea 119', frecuencia: 'Cada ~11 min' },
        { linea: 'Línea 111', frecuencia: 'Cada ~15 min' },
        { linea: 'Línea 107', frecuencia: 'Cada ~16 min' },
      ],
      fuenteUrl: 'https://dtpr.gob.cl',
    },
    paradaBajadaHospital: {
      idParada: 'PR-Q-070',
      nombre: 'San Martín esq. Samuel Valencia (PR-Q-070)',
      latitud: -33.0518023,
      longitud: -71.4333552,
    },
  },
  {
    id: 'mall',
    nombre: 'Mall de Quilpué',
    aliases: ['Mall de Quilpué', 'mall', 'mall plaza del sol'],
    latitud: -33.0468,
    longitud: -71.4455,
    paradaPrincipal: {
      idParada: 'PR-Q-025',
      codigoParada: 'PR-Q-025',
      nombre: 'Av. Los Carrera esq. Arturo Prat',
      direccion: 'Av. Los Carrera esq. Arturo Prat, Quilpué (sentido Hospital CAE)',
      latitud: -33.0478898,
      longitud: -71.4459764,
      lineas: [
        { linea: 'Línea 119', frecuencia: 'Cada ~11 min' },
        { linea: 'Línea 111', frecuencia: 'Cada ~15 min' },
        { linea: 'Línea 107', frecuencia: 'Cada ~16 min' },
      ],
      fuenteUrl: 'https://dtpr.gob.cl',
    },
    paradaBajadaHospital: {
      idParada: 'PR-Q-070',
      nombre: 'San Martín esq. Samuel Valencia (PR-Q-070)',
      latitud: -33.0518023,
      longitud: -71.4333552,
    },
  },
  {
    id: 'municipalidad',
    nombre: 'Municipalidad de Quilpué',
    aliases: ['Municipalidad de Quilpué', 'municipalidad', 'la muni', 'muni'],
    latitud: -33.0472,
    longitud: -71.4443,
    paradaPrincipal: {
      idParada: 'PR-Q-039',
      codigoParada: 'PR-Q-039',
      nombre: 'Aníbal Pinto esq. Av. Los Carrera',
      direccion: 'Aníbal Pinto esq. Av. Los Carrera, Quilpué (sentido Hospital CAE)',
      latitud: -33.0480557,
      longitud: -71.4455194,
      lineas: [
        { linea: 'Línea 119', frecuencia: 'Cada ~11 min' },
        { linea: 'Línea 111', frecuencia: 'Cada ~15 min' },
        { linea: 'Línea 107', frecuencia: 'Cada ~16 min' },
      ],
      fuenteUrl: 'https://dtpr.gob.cl',
    },
    paradaBajadaHospital: {
      idParada: 'PR-Q-070',
      nombre: 'San Martín esq. Samuel Valencia (PR-Q-070)',
      latitud: -33.0518023,
      longitud: -71.4333552,
    },
  },
  {
    id: 'belloto',
    nombre: 'El Belloto (Quilpué)',
    aliases: ['El Belloto (Quilpué)', 'el belloto', 'belloto', 'tierras rojas'],
    latitud: -33.0578,
    longitud: -71.409,
    paradaPrincipal: {
      idParada: 'PR-Q-133',
      codigoParada: 'PR-Q-133',
      nombre: 'Tierras Rojas esq. El Alba',
      direccion: 'Tierras Rojas esq. El Alba, El Belloto, Quilpué (sentido Hospital CAE)',
      latitud: -33.0579207,
      longitud: -71.4091501,
      lineas: [
        { linea: 'Línea 119', frecuencia: 'Cada ~11 min' },
        { linea: 'Línea 107', frecuencia: 'Cada ~16 min' },
      ],
      fuenteUrl: 'https://dtpr.gob.cl',
    },
    paradaBajadaHospital: {
      idParada: 'PR-Q-054',
      nombre: 'San Martín esq. Buenos Aires (PR-Q-054)',
      latitud: -33.0521398,
      longitud: -71.4333503,
    },
  },
  {
    id: 'lospinos',
    nombre: 'Los Pinos (Quilpué)',
    aliases: ['Los Pinos (Quilpué)', 'los pinos', 'las palmas'],
    latitud: -33.066,
    longitud: -71.425,
    paradaPrincipal: {
      idParada: 'PR-Q-127',
      codigoParada: 'PR-Q-127',
      nombre: 'Las Palmas esq. Manquehue',
      direccion: 'Las Palmas esq. Manquehue, Los Pinos, Quilpué (sentido Hospital CAE)',
      latitud: -33.0659873,
      longitud: -71.4259415,
      lineas: [{ linea: 'Línea 111', frecuencia: 'Cada ~15 min' }],
      fuenteUrl: 'https://dtpr.gob.cl',
    },
    paradaBajadaHospital: {
      idParada: 'PR-Q-054',
      nombre: 'San Martín esq. Buenos Aires (PR-Q-054)',
      latitud: -33.0521398,
      longitud: -71.4333503,
    },
  },
];

function calcDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function detectPrecalculatedHitoByCoords(
  userLat: number,
  userLng: number,
  maxRadiusMeters = 3500,
): { hito: HitoPrecalculadoQuilpue; distanciaAlHitoMetros: number } | null {
  let best: { hito: HitoPrecalculadoQuilpue; distanciaAlHitoMetros: number } | null = null;
  for (const hito of HITOS_PRECALCULADOS_QUILPUE) {
    const d = calcDistanceMeters(userLat, userLng, hito.latitud, hito.longitud);
    if (!best || d < best.distanciaAlHitoMetros) {
      best = { hito, distanciaAlHitoMetros: d };
    }
  }
  if (!best || best.distanciaAlHitoMetros > maxRadiusMeters) {
    return null;
  }
  return best;
}

export function findPrecalculatedHitoByName(
  origenReferencia?: string | null,
): HitoPrecalculadoQuilpue | null {
  if (!origenReferencia) return null;
  const norm = (val: string) =>
    val.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const target = norm(origenReferencia);
  return (
    HITOS_PRECALCULADOS_QUILPUE.find(
      (h) => norm(h.nombre) === target || h.aliases.some((a) => target.includes(norm(a))),
    ) || null
  );
}

/**
 * Construye las opciones precalculadas (plan de emergencia) para un punto GPS dentro de Quilpué,
 * conservando la distancia real Haversine desde el GPS del usuario al paradero DTPR verificado.
 */
export function buildPrecalculatedStopsForCoords(
  userLat: number,
  userLng: number,
): {
  hito: HitoPrecalculadoQuilpue;
  stops: Array<ParadaCercanaResultado & { frecuencia?: string }>;
} | null {
  const detected = detectPrecalculatedHitoByCoords(userLat, userLng, 8000);
  if (!detected) return null;

  const { hito } = detected;
  const p = hito.paradaPrincipal;
  const dist = calcDistanceMeters(userLat, userLng, p.latitud, p.longitud);
  const radioAmpliado = dist > 500;
  const radioAplicadoMetros = radioAmpliado ? Math.ceil(dist / 500) * 500 : 500;
  const googleMapsUrl = `https://maps.google.com/?q=${p.latitud},${p.longitud}`;
  const googleMapsDirectionsUrl = `https://maps.google.com/maps?saddr=${userLat},${userLng}&daddr=${p.latitud},${p.longitud}&dirflg=w`;

  const stops = p.lineas.slice(0, 3).map((item) => {
    const paradaData: ParadaData = {
      idParada: p.idParada,
      codigoParada: p.codigoParada,
      nombre: p.nombre,
      direccion: p.direccion,
      latitud: p.latitud,
      longitud: p.longitud,
      comuna: 'Quilpué',
      esPuntoSeguro: true,
      tipoParada: 'Microbús DTPR',
      lineasAsociadas: item.linea,
      verificado: true,
      fuenteUrl: p.fuenteUrl,
    };

    return {
      parada: paradaData,
      distanciaMetros: dist,
      radioAplicadoMetros,
      radioAmpliado,
      googleMapsUrl,
      googleMapsDirectionsUrl,
      frecuencia: item.frecuencia,
    };
  });

  return { hito, stops };
}

/**
 * Construye una parada única precalculada (plan de emergencia) para Colectivo / Radio Taxi
 * cuando Supabase no responde.
 */
export function buildPrecalculatedSingleStopForCoords(
  userLat: number,
  userLng: number,
): { hito: HitoPrecalculadoQuilpue; stop: ParadaCercanaResultado } | null {
  const built = buildPrecalculatedStopsForCoords(userLat, userLng);
  if (!built || built.stops.length === 0) return null;

  const first = built.stops[0];
  return {
    hito: built.hito,
    stop: {
      ...first,
      parada: {
        ...first.parada,
        lineasAsociadas: built.hito.paradaPrincipal.lineas.map((l) => l.linea).join(', '),
      },
    },
  };
}
