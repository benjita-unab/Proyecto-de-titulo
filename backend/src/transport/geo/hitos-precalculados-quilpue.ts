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
  id:
    | 'estacion'
    | 'plaza'
    | 'plaza_municipal'
    | 'mall'
    | 'municipalidad'
    | 'belloto_sur'
    | 'estacion_belloto'
    | 'lospinos';
  nombre: string;
  direccionVerificada: string;
  aliases: string[];
  latitud: number;
  longitud: number;
  sinMicrobusDirectoHospital?: boolean;
  paradaPrincipal: ParadaHitoPrecalculada;
  paradaBajadaHospital: {
    idParada: string;
    nombre: string;
    latitud: number;
    longitud: number;
  };
}

/**
 * Plan de emergencia precalculado con coordenadas verificadas para los hitos clave
 * dentro de la comuna de Quilpué (Estación Quilpué, Plaza Arturo Prat / Plaza Vieja,
 * Plaza Eugenio Rengifo, Mall Plaza del Sol, Municipalidad de Quilpué, Belloto Sur,
 * Estación El Belloto y Los Pinos).
 *
 * Todos los códigos PR-Q-*, coordenadas de paraderos y frecuencias provienen
 * exclusivamente del GTFS oficial DTPR Gran Valparaíso (https://dtpr.gob.cl)
 * y los trazados verificados en Moovit al 01-12-2026 (solo sentido hacia
 * Hospital CAE de Quilpué — San Martín 1270).
 */
export const HITOS_PRECALCULADOS_QUILPUE: HitoPrecalculadoQuilpue[] = [
  {
    id: 'estacion',
    nombre: 'Estación Quilpué',
    direccionVerificada: 'Av. Enrique Costa 500, Quilpué (EFE Valparaíso)',
    aliases: ['Estación Quilpué', 'estacion quilpue', 'estacion', 'metro quilpue'],
    latitud: -33.0453,
    longitud: -71.4451,
    paradaPrincipal: {
      idParada: 'PR-Q-025',
      codigoParada: 'PR-Q-025',
      nombre: 'Av. Los Carrera esq. Arturo Prat',
      direccion: 'Av. Los Carrera esq. Arturo Prat, Quilpué (vereda sur, sentido Hospital CAE)',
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
    id: 'plaza',
    nombre: 'Plaza de Quilpué (Plaza Arturo Prat)',
    direccionVerificada: 'Plaza Arturo Prat / Plaza Vieja, Quilpué',
    aliases: ['Plaza de Quilpué', 'plaza arturo prat', 'plaza vieja', 'plaza'],
    latitud: -33.049704,
    longitud: -71.441579,
    paradaPrincipal: {
      idParada: 'PR-Q-065',
      codigoParada: 'PR-Q-065',
      nombre: 'Av. Los Carrera esq. Cumming',
      direccion: 'Av. Los Carrera esq. Cumming, Quilpué (vereda sur, sentido Hospital CAE)',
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
    id: 'plaza_municipal',
    nombre: 'Plaza Eugenio Rengifo (Quilpué)',
    direccionVerificada: 'Plaza Eugenio Rengifo / Irarrázabal, Quilpué',
    aliases: ['Plaza Eugenio Rengifo', 'plaza irarrazabal', 'plaza municipal'],
    latitud: -33.0463,
    longitud: -71.445,
    paradaPrincipal: {
      idParada: 'PR-Q-025',
      codigoParada: 'PR-Q-025',
      nombre: 'Av. Los Carrera esq. Arturo Prat',
      direccion: 'Av. Los Carrera esq. Arturo Prat, Quilpué (vereda sur, sentido Hospital CAE)',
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
    id: 'mall',
    nombre: 'Mall Plaza del Sol (Quilpué)',
    direccionVerificada: 'Diego Portales 822, Quilpué',
    aliases: ['Mall Plaza del Sol', 'Mall de Quilpué', 'mall plaza del sol', 'mall'],
    latitud: -33.04706,
    longitud: -71.44116,
    paradaPrincipal: {
      idParada: 'PR-Q-065',
      codigoParada: 'PR-Q-065',
      nombre: 'Av. Los Carrera esq. Cumming',
      direccion: 'Av. Los Carrera esq. Cumming, Quilpué (vereda sur, sentido Hospital CAE)',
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
    id: 'municipalidad',
    nombre: 'Municipalidad de Quilpué',
    direccionVerificada: 'Vicuña Mackenna 684, Quilpué',
    aliases: ['Municipalidad de Quilpué', 'municipalidad', 'la muni', 'muni'],
    latitud: -33.0461,
    longitud: -71.4449,
    paradaPrincipal: {
      idParada: 'PR-Q-025',
      codigoParada: 'PR-Q-025',
      nombre: 'Av. Los Carrera esq. Arturo Prat',
      direccion: 'Av. Los Carrera esq. Arturo Prat, Quilpué (vereda sur, sentido Hospital CAE)',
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
    id: 'belloto_sur',
    nombre: 'Belloto Sur — Tierras Rojas (Quilpué)',
    direccionVerificada: 'Eje Tierras Rojas, Belloto Sur, Quilpué',
    aliases: ['Belloto Sur', 'El Belloto (Quilpué)', 'el belloto', 'belloto', 'tierras rojas'],
    latitud: -33.0578,
    longitud: -71.409,
    paradaPrincipal: {
      idParada: 'PR-Q-133',
      codigoParada: 'PR-Q-133',
      nombre: 'Tierras Rojas esq. El Alba',
      direccion: 'Tierras Rojas esq. El Alba, Belloto Sur, Quilpué (sentido Hospital CAE)',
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
    id: 'estacion_belloto',
    nombre: 'Estación El Belloto (Quilpué)',
    direccionVerificada: 'Av. Aviador Acevedo 651, El Belloto, Quilpué (EFE Valparaíso)',
    aliases: ['Estación El Belloto', 'estacion el belloto', 'estacion belloto'],
    latitud: -33.0432,
    longitud: -71.4064,
    sinMicrobusDirectoHospital: true,
    paradaPrincipal: {
      idParada: 'PR-Q-095',
      codigoParada: 'PR-Q-095',
      nombre: 'Av. Ramón Freire esq. Av. El Belloto',
      direccion: 'Av. Ramón Freire esq. Av. El Belloto, Quilpué (sin micro directo al Hospital CAE; requiere transbordo o Radio Taxi)',
      latitud: -33.0464951,
      longitud: -71.4072419,
      lineas: [],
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
    id: 'lospinos',
    nombre: 'Los Pinos (Quilpué)',
    direccionVerificada: 'Sector Los Pinos / Las Palmas, Quilpué',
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
      (h) => norm(h.nombre) === target || h.aliases.some((a) => norm(a) === target),
    ) ||
    HITOS_PRECALCULADOS_QUILPUE.find((h) => h.aliases.some((a) => target.includes(norm(a)))) ||
    null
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
  if (hito.sinMicrobusDirectoHospital || hito.paradaPrincipal.lineas.length === 0) {
    return { hito, stops: [] };
  }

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
  const detected = detectPrecalculatedHitoByCoords(userLat, userLng, 8000);
  if (!detected) return null;

  const { hito } = detected;
  const p = hito.paradaPrincipal;
  const dist = calcDistanceMeters(userLat, userLng, p.latitud, p.longitud);
  const radioAmpliado = dist > 500;
  const radioAplicadoMetros = radioAmpliado ? Math.ceil(dist / 500) * 500 : 500;

  return {
    hito,
    stop: {
      parada: {
        idParada: p.idParada,
        codigoParada: p.codigoParada,
        nombre: p.nombre,
        direccion: p.direccion,
        latitud: p.latitud,
        longitud: p.longitud,
        comuna: 'Quilpué',
        esPuntoSeguro: true,
        tipoParada: 'Punto de referencia Quilpué',
        lineasAsociadas:
          p.lineas.length > 0 ? p.lineas.map((l) => l.linea).join(', ') : 'Paradero de referencia DTPR',
        verificado: true,
        fuenteUrl: p.fuenteUrl,
      },
      distanciaMetros: dist,
      radioAplicadoMetros,
      radioAmpliado,
      googleMapsUrl: `https://maps.google.com/?q=${p.latitud},${p.longitud}`,
      googleMapsDirectionsUrl: `https://maps.google.com/maps?saddr=${userLat},${userLng}&daddr=${p.latitud},${p.longitud}&dirflg=w`,
    },
  };
}
