import {
  AutocompleteSuggestion,
  LocationCoords,
  OsmElementType,
  Place,
  PlaceCategory,
  RouteDirections,
  SearchFilters,
  TravelMode,
} from '../types';
import { CATEGORY_CONFIG } from '../utils/categoryConfig';
import {
  calculateDistanceKm,
  getOsmDirectionsUrl,
  getOsmObjectUrl,
} from '../utils/geoUtils';
import { storageService } from './storageService';

export const OSM_CONFIG = {
  overpassEndpoint:
    import.meta.env.VITE_OVERPASS_ENDPOINT?.trim() ||
    'https://overpass-api.de/api/interpreter',
  nominatimEndpoint:
    import.meta.env.VITE_NOMINATIM_ENDPOINT?.trim() ||
    'https://nominatim.openstreetmap.org',
  osrmEndpoint:
    import.meta.env.VITE_OSRM_ENDPOINT?.trim() ||
    'https://router.project-osrm.org',
};

const placesCache = new Map<string, { timestamp: number; places: Place[] }>();
const nominatimCache = new Map<string, AutocompleteSuggestion[]>();
const CACHE_TTL_MS = 5 * 60 * 1000;

interface OverpassElement {
  type: OsmElementType;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/**
 * Validates coordinates and radius before inserting into an Overpass query.
 */
export function validateQueryParams(
  lat: number,
  lng: number,
  radiusMeters: number
): { lat: number; lng: number; radius: number } {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new Error(`Invalid latitude: ${lat}`);
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new Error(`Invalid longitude: ${lng}`);
  }
  if (!Number.isFinite(radiusMeters) || radiusMeters <= 0) {
    throw new Error(`Invalid radius: ${radiusMeters}`);
  }

  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    radius: Math.min(Math.max(Math.round(radiusMeters), 100), 25000),
  };
}

/**
 * Builds a parameterized, category-specific Overpass QL query.
 */
export function buildOverpassQuery(
  category: PlaceCategory,
  rawLat: number,
  rawLng: number,
  rawRadius: number,
  hinduTemplesOnly = false
): string {
  const { lat, lng, radius } = validateQueryParams(rawLat, rawLng, rawRadius);
  const config = CATEGORY_CONFIG[category];

  const statements: string[] = [];
  for (const { key, value } of config.osmTagPairs) {
    const extraFilter =
      category === 'temple' && hinduTemplesOnly ? '["religion"="hindu"]' : '';
    const filterExpr = `["${key}"="${value}"]${extraFilter}(around:${radius},${lat},${lng})`;
    statements.push(`  node${filterExpr};`);
    statements.push(`  way${filterExpr};`);
    statements.push(`  relation${filterExpr};`);
  }

  return `[out:json][timeout:25];
(
${statements.join('\n')}
);
out center tags;`;
}

function formatTagLabel(raw: string): string {
  return raw
    .split(/[;_]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function deriveSubCategory(
  category: PlaceCategory,
  tags: Record<string, string>
): string {
  if (category === 'temple') {
    if (tags.religion === 'hindu') return 'Hindu Temple';
    if (tags.religion) return `${formatTagLabel(tags.religion)} Place of Worship`;
    return 'Place of Worship';
  }
  const rawTag = tags.amenity || tags.tourism || tags.shop;
  if (rawTag) {
    return rawTag
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return CATEGORY_CONFIG[category].shortLabel;
}

function buildOsmAddress(tags: Record<string, string>): string | undefined {
  const streetLine = [tags['addr:housenumber'], tags['addr:street']]
    .filter(Boolean)
    .join(' ');
  const parts = [
    streetLine,
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:state'],
    tags['addr:postcode'],
  ].filter(Boolean);

  if (parts.length > 0) {
    return parts.join(', ');
  }
  return tags['addr:full'] || undefined;
}

function buildOsmAmenities(tags: Record<string, string>): string[] {
  const items: string[] = [];
  if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') {
    items.push('Free Wi-Fi');
  }
  if (tags.wheelchair === 'yes') items.push('Wheelchair Accessible');
  if (tags.opening_hours === '24/7') items.push('Open 24/7');
  if (tags.air_conditioning === 'yes') items.push('Air Conditioned');
  if (tags.outdoor_seating === 'yes') items.push('Outdoor Seating');
  if (tags.takeaway === 'yes') items.push('Takeaway');
  if (tags.delivery === 'yes') items.push('Delivery');
  if (tags.drive_through === 'yes') items.push('Drive-Through');
  if (tags.emergency === 'yes') items.push('Emergency Services');
  if (tags['diet:vegetarian'] === 'only') items.push('Pure Vegetarian');
  else if (tags['diet:vegetarian'] === 'yes') items.push('Vegetarian Options');
  if (tags['diet:vegan'] === 'only' || tags['diet:vegan'] === 'yes') {
    items.push('Vegan Options');
  }
  if (tags.fee === 'no') items.push('Free Entry');
  return items;
}

function normalizeWebsite(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function combineAbortSignals(
  externalSignal?: AbortSignal,
  timeoutMs = 20000
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

/**
 * Fetches nearby OpenStreetMap POIs for a single validated category via Overpass API.
 */
export async function searchNearbyPlacesOverpass(
  center: LocationCoords,
  filters: SearchFilters,
  externalSignal?: AbortSignal
): Promise<Place[]> {
  const { lat, lng, radius } = validateQueryParams(
    center.lat,
    center.lng,
    filters.radius
  );

  const cacheKey = `${filters.category}:${filters.hinduTemplesOnly ? 'hindu' : 'all'}:${lat.toFixed(
    4
  )}:${lng.toFixed(4)}:${radius}`;

  const cached = placesCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.places.map((p) => ({
      ...p,
      distanceKm: calculateDistanceKm(
        center.lat,
        center.lng,
        p.location.lat,
        p.location.lng
      ),
      isFavorite: storageService.isFavorite(p.id),
    }));
  }

  const query = buildOverpassQuery(
    filters.category,
    lat,
    lng,
    radius,
    filters.category === 'temple' && filters.hinduTemplesOnly
  );

  const { signal, cleanup } = combineAbortSignals(externalSignal, 22000);

  let elements: OverpassElement[] = [];
  try {
    const response = await fetch(OSM_CONFIG.overpassEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal,
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error(
          'Overpass API rate limit reached. Please wait a few seconds and try again.'
        );
      }
      if (response.status === 504 || response.status === 408) {
        throw new Error(
          'Overpass API timed out for this area. Try a smaller radius (1–3 km).'
        );
      }
      throw new Error(`Overpass API returned HTTP ${response.status}.`);
    }

    const data = (await response.json()) as { elements?: OverpassElement[] };
    elements = Array.isArray(data.elements) ? data.elements : [];
  } finally {
    cleanup();
  }

  const seenOsmObjects = new Set<string>();
  const places: Place[] = [];

  for (const el of elements) {
    if (!el || !el.type || typeof el.id !== 'number') continue;
    const objKey = `${el.type}:${el.id}`;
    if (seenOsmObjects.has(objKey)) continue;
    seenOsmObjects.add(objKey);

    const elLat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const elLng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

    const tags = el.tags || {};
    const subCategory = deriveSubCategory(filters.category, tags);
    const officialName = (
      tags.name ||
      tags['name:en'] ||
      tags.brand ||
      ''
    ).trim();
    const hasOfficialName = officialName.length > 0;
    const displayName = hasOfficialName
      ? officialName
      : `Unnamed ${subCategory}`;

    const distanceKm = calculateDistanceKm(lat, lng, elLat, elLng);
    const id = `osm-${el.type}-${el.id}`;
    const cuisineRaw = tags.cuisine;
    const cuisineType = cuisineRaw
      ? cuisineRaw
          .split(';')
          .map((c) => formatTagLabel(c))
          .filter(Boolean)
          .join(', ')
      : undefined;

    places.push({
      id,
      osmType: el.type,
      osmId: el.id,
      osmUrl: getOsmObjectUrl(el.type, el.id),
      name: displayName,
      hasOfficialName,
      category: filters.category,
      subCategory,
      religion: tags.religion ? formatTagLabel(tags.religion) : undefined,
      address: buildOsmAddress(tags),
      location: { lat: elLat, lng: elLng },
      distanceKm,
      phoneNumber: (tags.phone || tags['contact:phone'])?.trim() || undefined,
      website: normalizeWebsite(
        tags.website || tags['contact:website'] || tags.url
      ),
      openingHours: tags.opening_hours?.trim() || undefined,
      is24x7: tags.opening_hours === '24/7',
      cuisineType,
      isVegetarian:
        tags['diet:vegetarian'] === 'only' ||
        tags['diet:vegetarian'] === 'yes',
      wheelchairAccessible: tags.wheelchair === 'yes',
      operator: tags.operator?.trim() || undefined,
      amenities: buildOsmAmenities(tags),
      isFavorite: storageService.isFavorite(id),
    });
  }

  placesCache.set(cacheKey, { timestamp: Date.now(), places });
  return places;
}

/**
 * Applies user filters & sorting to OpenStreetMap results.
 */
export function applyPlaceFiltersAndSort(
  input: Place[],
  filters: SearchFilters
): Place[] {
  let list = [...input];

  const maxKm = filters.radius / 1000;
  list = list.filter((p) => p.distanceKm <= maxKm + 0.05);

  if (filters.category === 'temple' && filters.hinduTemplesOnly) {
    list = list.filter(
      (p) => p.religion?.toLowerCase() === 'hindu'
    );
  }

  if (filters.vegOnly) {
    list = list.filter((p) => p.isVegetarian === true);
  }

  if (filters.wheelchairOnly) {
    list = list.filter((p) => p.wheelchairAccessible === true);
  }

  if (filters.open24x7Only) {
    list = list.filter((p) => p.is24x7 === true);
  }

  if (filters.hasContactOnly) {
    list = list.filter((p) => Boolean(p.phoneNumber || p.website));
  }

  if (filters.sortBy === 'nearest') {
    list.sort((a, b) => a.distanceKm - b.distanceKm);
  } else if (filters.sortBy === 'name') {
    list.sort((a, b) => {
      if (a.hasOfficialName !== b.hasOfficialName) {
        return a.hasOfficialName ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  } else {
    // 'completeness': rank named entries with address/contact/hours first, then nearest
    const score = (p: Place) =>
      (p.hasOfficialName ? 4 : 0) +
      (p.address ? 2 : 0) +
      (p.phoneNumber ? 1 : 0) +
      (p.website ? 1 : 0) +
      (p.openingHours ? 1 : 0);
    list.sort((a, b) => {
      const diff = score(b) - score(a);
      return diff !== 0 ? diff : a.distanceKm - b.distanceKm;
    });
  }

  return list;
}

interface NominatimSearchResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
  type?: string;
  category?: string;
  address?: {
    suburb?: string;
    neighbourhood?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
}

/**
 * Searches addresses, cities, and landmarks using Nominatim (/search).
 */
export async function searchNominatimAddresses(
  query: string,
  externalSignal?: AbortSignal
): Promise<AutocompleteSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = trimmed.toLowerCase();
  if (nominatimCache.has(cacheKey)) {
    return nominatimCache.get(cacheKey)!;
  }

  const { signal, cleanup } = combineAbortSignals(externalSignal, 8000);
  try {
    const url = `${OSM_CONFIG.nominatimEndpoint}/search?format=jsonv2&q=${encodeURIComponent(
      trimmed
    )}&addressdetails=1&limit=5`;

    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });

    if (!res.ok) {
      throw new Error(`Nominatim HTTP ${res.status}`);
    }

    const data = (await res.json()) as NominatimSearchResult[];
    const suggestions: AutocompleteSuggestion[] = data
      .map((item) => {
        const lat = parseFloat(item.lat);
        const lng = parseFloat(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

        const parts = item.display_name.split(',').map((s) => s.trim());
        const mainText = item.name || parts[0] || item.display_name;
        const secondaryText = parts.slice(1, 4).join(', ');
        const shortName = parts.slice(0, 2).join(', ');

        return {
          placeId: `nominatim-${item.place_id}`,
          description: item.display_name,
          mainText,
          secondaryText,
          categoryHint: item.type
            ? formatTagLabel(item.type)
            : undefined,
          coords: {
            lat,
            lng,
            name: shortName || mainText,
            address: item.display_name,
            isUserGps: false,
          },
        } as AutocompleteSuggestion;
      })
      .filter((s): s is AutocompleteSuggestion => s !== null);

    nominatimCache.set(cacheKey, suggestions);
    return suggestions;
  } finally {
    cleanup();
  }
}

/**
 * Resolves a single address/city string to coordinates via Nominatim.
 */
export async function geocodeAddressNominatim(
  query: string,
  externalSignal?: AbortSignal
): Promise<LocationCoords | null> {
  const results = await searchNominatimAddresses(query, externalSignal);
  return results.length > 0 ? results[0].coords : null;
}

/**
 * Reverse geocodes coordinates to a readable place label via Nominatim (/reverse).
 */
export async function reverseGeocodeNominatim(
  lat: number,
  lng: number,
  externalSignal?: AbortSignal
): Promise<string | null> {
  const { signal, cleanup } = combineAbortSignals(externalSignal, 6000);
  try {
    const url = `${OSM_CONFIG.nominatimEndpoint}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=14`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as NominatimSearchResult;
    const addr = data.address;
    if (!addr) return data.display_name || null;
    const label = [
      addr.suburb || addr.neighbourhood,
      addr.city || addr.town || addr.village,
      addr.state,
    ]
      .filter(Boolean)
      .slice(0, 2)
      .join(', ');
    return label || data.display_name || null;
  } catch {
    return null;
  } finally {
    cleanup();
  }
}

interface OsrmRouteResponse {
  code: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry?: {
      coordinates: Array<[number, number]>;
    };
    legs: Array<{
      steps: Array<{
        distance: number;
        duration: number;
        name: string;
        maneuver: {
          type: string;
          modifier?: string;
        };
      }>;
    }>;
  }>;
}

function formatStepDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs} hr ${rem} min` : `${hrs} hr`;
  }
  return `${mins} min`;
}

function formatStepDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatOsrmInstruction(
  type: string,
  modifier: string | undefined,
  streetName: string,
  destinationName: string
): string {
  const onStreet = streetName ? ` onto ${streetName}` : '';
  const mod = modifier ? ` ${modifier.replace(/_/g, ' ')}` : '';

  switch (type) {
    case 'depart':
      return streetName
        ? `Head${mod} on ${streetName}`
        : `Depart toward ${destinationName}`;
    case 'arrive':
      return `Arrive at ${destinationName}`;
    case 'turn':
      return `Turn${mod}${onStreet}`;
    case 'roundabout':
    case 'rotary':
      return `Enter roundabout and continue${onStreet}`;
    case 'merge':
      return `Merge${mod}${onStreet}`;
    case 'fork':
      return `Keep${mod} at fork${onStreet}`;
    case 'continue':
    case 'new name':
      return streetName ? `Continue onto ${streetName}` : 'Continue straight';
    default:
      return streetName
        ? `Proceed${mod} via ${streetName}`
        : 'Continue along route';
  }
}

/**
 * Calculates real road/path directions via OSRM public demo server.
 * Throws if OSRM cannot return a route rather than fabricating fake steps.
 */
export async function calculateOsrmDirections(
  origin: LocationCoords,
  destination: LocationCoords,
  destinationName: string,
  travelMode: TravelMode = 'DRIVING',
  externalSignal?: AbortSignal
): Promise<RouteDirections> {
  const profile =
    travelMode === 'WALKING'
      ? 'foot'
      : travelMode === 'BICYCLING'
      ? 'bike'
      : 'driving';

  const { signal, cleanup } = combineAbortSignals(externalSignal, 10000);
  try {
    const url = `${OSM_CONFIG.osrmEndpoint}/route/v1/${profile}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&steps=true`;
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error(`OSRM routing returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as OsrmRouteResponse;
    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new Error('No drivable/walkable route found between these coordinates.');
    }

    const route = data.routes[0];
    const leg = route.legs[0];
    const steps = (leg?.steps || [])
      .filter((s) => s.distance > 0 || s.maneuver.type === 'arrive')
      .map((s) => ({
        instructions: formatOsrmInstruction(
          s.maneuver.type,
          s.maneuver.modifier,
          s.name,
          destinationName
        ),
        distance: formatStepDistance(s.distance),
        duration: formatStepDuration(s.duration),
      }));

    const geometry: Array<[number, number]> = (
      route.geometry?.coordinates || []
    ).map(([lng, lat]) => [lat, lng]);

    return {
      origin,
      destination,
      destinationName,
      distanceText: formatStepDistance(route.distance),
      durationText: formatStepDuration(route.duration),
      travelMode,
      steps,
      osmDirectionsUrl: getOsmDirectionsUrl(origin, destination, travelMode),
      geometry,
    };
  } finally {
    cleanup();
  }
}
