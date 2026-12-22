import turfArea from '@turf/area';
import type { Feature, Polygon, Position } from 'geojson';
import type { FarmBoundarySavePayload, LanguageCode } from '../types';

export const SQM_PER_ACRE = 4046.8564224;
export const GUNTAS_PER_ACRE = 40;

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface ComputedBoundaryMetrics {
  sqm: number;
  acres: number;
  totalGuntas: number;
  wholeAcres: number;
  remainingGuntas: number;
  centroid: LatLngPoint;
}

export function isValidLatLng(p: unknown): p is LatLngPoint {
  if (!p || typeof p !== 'object') return false;
  const candidate = p as { lat?: unknown; lng?: unknown };
  return (
    typeof candidate.lat === 'number' &&
    typeof candidate.lng === 'number' &&
    Number.isFinite(candidate.lat) &&
    Number.isFinite(candidate.lng) &&
    candidate.lat >= -90 &&
    candidate.lat <= 90 &&
    candidate.lng >= -180 &&
    candidate.lng <= 180
  );
}

/**
 * Normalizes an open list of [lat, lng] points into a closed RFC 7946 [lng, lat] ring.
 */
export function toClosedLngLatRing(points: LatLngPoint[]): Position[] {
  const clean = points.filter(isValidLatLng).map((p) => [
    Number(p.lng.toFixed(7)),
    Number(p.lat.toFixed(7)),
  ]);
  if (clean.length < 3) return [];
  const first = clean[0];
  const last = clean[clean.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    clean.push([first[0], first[1]]);
  }
  return clean;
}

export function computeBoundaryMetrics(points: LatLngPoint[]): ComputedBoundaryMetrics | null {
  const ring = toClosedLngLatRing(points);
  if (ring.length < 4) return null;

  const feature: Feature<Polygon> = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [ring],
    },
  };

  const sqmRaw = turfArea(feature);
  const sqm = Number.isFinite(sqmRaw) && sqmRaw >= 0 ? sqmRaw : 0;
  const acres = sqm / SQM_PER_ACRE;
  const totalGuntas = acres * GUNTAS_PER_ACRE;

  let wholeAcres = Math.floor(acres);
  let remainingGuntas = Math.round((acres - wholeAcres) * GUNTAS_PER_ACRE * 10) / 10;
  if (remainingGuntas >= GUNTAS_PER_ACRE) {
    wholeAcres += 1;
    remainingGuntas = 0;
  }

  // Unique vertices excluding closing duplicate
  const unique = ring.slice(0, ring.length - 1);
  const latSum = unique.reduce((acc, c) => acc + c[1], 0);
  const lngSum = unique.reduce((acc, c) => acc + c[0], 0);
  const centroid: LatLngPoint = {
    lat: Number((latSum / unique.length).toFixed(6)),
    lng: Number((lngSum / unique.length).toFixed(6)),
  };

  return {
    sqm,
    acres,
    totalGuntas,
    wholeAcres,
    remainingGuntas,
    centroid,
  };
}

export function buildBoundaryPayload(points: LatLngPoint[]): FarmBoundarySavePayload | null {
  const metrics = computeBoundaryMetrics(points);
  const ring = toClosedLngLatRing(points);
  if (!metrics || ring.length < 4) return null;

  const feature: Feature<Polygon> = {
    type: 'Feature',
    properties: {
      areaSqm: Number(metrics.sqm.toFixed(2)),
      areaAcres: Number(metrics.acres.toFixed(4)),
      areaGuntas: Number(metrics.totalGuntas.toFixed(2)),
      approximateOnly: true,
    },
    geometry: {
      type: 'Polygon',
      coordinates: [ring],
    },
  };

  const boundaryGeoJson = JSON.stringify(feature);
  if (boundaryGeoJson.length > 16000) return null;

  return {
    boundaryGeoJson,
    boundaryAreaSqm: Number(metrics.sqm.toFixed(2)),
    boundaryAreaAcres: Number(metrics.acres.toFixed(4)),
    boundaryAreaGuntas: Number(metrics.totalGuntas.toFixed(2)),
    latitude: metrics.centroid.lat,
    longitude: metrics.centroid.lng,
  };
}

/**
 * Safely parses a stored RFC 7946 GeoJSON Polygon or Feature<Polygon> string
 * back into an open array of { lat, lng } vertices. Never throws.
 */
export function parseBoundaryGeoJson(raw?: string | null): LatLngPoint[] {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    const geom = parsed?.type === 'Feature' ? parsed.geometry : parsed;
    if (!geom || geom.type !== 'Polygon' || !Array.isArray(geom.coordinates)) {
      return [];
    }
    const outerRing = geom.coordinates[0];
    if (!Array.isArray(outerRing) || outerRing.length < 4) return [];

    const points: LatLngPoint[] = [];
    for (let i = 0; i < outerRing.length; i++) {
      const coord = outerRing[i];
      if (
        !Array.isArray(coord) ||
        coord.length < 2 ||
        typeof coord[0] !== 'number' ||
        typeof coord[1] !== 'number' ||
        !Number.isFinite(coord[0]) ||
        !Number.isFinite(coord[1])
      ) {
        return [];
      }
      const pt = { lat: coord[1], lng: coord[0] };
      if (!isValidLatLng(pt)) return [];
      points.push(pt);
    }

    // Remove closing vertex if it duplicates the first vertex
    if (points.length >= 4) {
      const first = points[0];
      const last = points[points.length - 1];
      if (Math.abs(first.lat - last.lat) < 1e-9 && Math.abs(first.lng - last.lng) < 1e-9) {
        points.pop();
      }
    }

    return points.length >= 3 ? points : [];
  } catch {
    return [];
  }
}

export function formatAcresAndGuntas(
  language: LanguageCode,
  metrics: Pick<ComputedBoundaryMetrics, 'acres' | 'wholeAcres' | 'remainingGuntas'>
): { primary: string; secondary: string } {
  const isKn = language === 'kn';
  const guntasStr =
    metrics.remainingGuntas % 1 === 0
      ? String(Math.round(metrics.remainingGuntas))
      : metrics.remainingGuntas.toFixed(1);

  if (isKn) {
    const parts: string[] = [];
    if (metrics.wholeAcres > 0 || metrics.remainingGuntas === 0) {
      parts.push(`${metrics.wholeAcres} ಎಕರೆ`);
    }
    if (metrics.remainingGuntas > 0) {
      parts.push(`${guntasStr} ಗುಂಟೆ`);
    }
    return {
      primary: parts.join(' '),
      secondary: `${metrics.acres.toFixed(2)} ಎಕರೆ (${(metrics.acres * GUNTAS_PER_ACRE).toFixed(1)} ಗುಂಟೆ)`,
    };
  }

  const parts: string[] = [];
  if (metrics.wholeAcres > 0 || metrics.remainingGuntas === 0) {
    parts.push(`${metrics.wholeAcres} ${metrics.wholeAcres === 1 ? 'acre' : 'acres'}`);
  }
  if (metrics.remainingGuntas > 0) {
    parts.push(`${guntasStr} ${metrics.remainingGuntas === 1 ? 'gunta' : 'guntas'}`);
  }
  return {
    primary: parts.join(' '),
    secondary: `${metrics.acres.toFixed(2)} acres (${(metrics.acres * GUNTAS_PER_ACRE).toFixed(1)} guntas)`,
  };
}
