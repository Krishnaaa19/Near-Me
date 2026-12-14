import {
  AddressSuggestion,
  LocationCoords,
  MapBounds,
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
  overpassEndpoints: [
    import.meta.env.VITE_OVERPASS_ENDPOINT?.trim() ||
      'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ].filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i),
  nominatimEndpoint:
    import.meta.env.VITE_NOMINATIM_ENDPOINT?.trim() ||
    'https://nominatim.openstreetmap.org',
  osrmEndpoint:
    import.meta.env.VITE_OSRM_ENDPOINT?.trim() ||
    'https://router.project-osrm.org',
};

const placesCache = new Map<string, { timestamp: number; places: Place[] }>();
const nominatimSearchCache = new Map<string, AddressSuggestion[]>();
const reverseGeocodeCache = new Map<string, string | null>();
const CACHE_TTL_MS = 5 * 60 * 1000;

interface OverpassElement {
  type: OsmElementType;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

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

export function validateBounds(bounds: MapBounds): MapBounds {
  const south = Math.max(-90, Math.min(90, Number(bounds.south.toFixed(6))));
  const north = Math.max(-90, Math.min(90, Number(bounds.north.toFixed(6))));
  const west = Math.max(-180, Math.min(180, Number(bounds.west.toFixed(6))));
  const east = Math.max(-180, Math.min(180, Number(bounds.east.toFixed(6))));

  if (
    !Number.isFinite(south) ||
    !Number.isFinite(north) ||
    !Number.isFinite(west) ||
    !Number.isFinite(east) ||
    south >= north
  ) {
    throw new Error('Invalid map viewport bounds.');
  }
  return { south, west, north, east };
}

function sanitizeOverpassRegex(input: string): string {
  return input
    .trim()
    .replace(/[\\^$.*+?()[\]{}|"']/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 60);
}

/**
 * Builds a parameterized Overpass QL query using either radius `(around:...)`
 * or viewport bounding box `(south,west,north,east)`, with optional POI keyword.
 */
export function buildOverpassQuery(options: {
  category: PlaceCategory;
  lat: number;
  lng: number;
  radius: number;
  bounds?: MapBounds | null;
  keyword?: string;
  hinduTemplesOnly?: boolean;
}): string {
  const { lat, lng, radius } = validateQueryParams(
    options.lat,
    options.lng,
    options.radius
  );

  const areaFilter = options.bounds
    ? (() => {
        const b = validateBounds(options.bounds);
        return `(${b.south},${b.west},${b.north},${b.east})`;
      })()
    : `(around:${radius},${lat},${lng})`;

  const safeKeyword = options.keyword ? sanitizeOverpassRegex(options.keyword) : '';
  const statements: string[] = [];

  if (safeKeyword.length >= 2) {
    const kwRegex = safeKeyword;
    statements.push(
      `  nwr["name"~"${kwRegex}",i]["amenity"]${areaFilter};`,
      `  nwr["name"~"${kwRegex}",i]["tourism"]${areaFilter};`,
      `  nwr["name"~"${kwRegex}",i]["shop"]${areaFilter};`,
      `  nwr["name"~"${kwRegex}",i]["leisure"]${areaFilter};`,
      `  nwr["name"~"${kwRegex}",i]["historic"]${areaFilter};`,
      `  nwr["name"~"${kwRegex}",i]["railway"]${areaFilter};`
    );
  } else {
    const config = CATEGORY_CONFIG[options.category];
    for (const { key, value } of config.osmTagPairs) {
      const extraFilter =
        options.category === 'temple' && options.hinduTemplesOnly
          ? '["religion"="hindu"]'
          : '';
      // For broad "all" queries, require a name tag to surface meaningful mapped POIs
      const nameGuard = options.category === 'all' ? '["name"]' : '';
      const filterExpr = `["${key}"="${value}"]${extraFilter}${nameGuard}${areaFilter}`;
      statements.push(`  node${filterExpr};`);
      statements.push(`  way${filterExpr};`);
      if (options.category !== 'all') {
        statements.push(`  relation${filterExpr};`);
      }
    }
  }

  const limitClause = options.category === 'all' ? 'out center tags 180;' : 'out center tags;';

  return `[out:json][timeout:25];
(
${statements.join('\n')}
);
${limitClause}`;
}

function formatTagLabel(raw: string): string {
  return raw
    .split(/[;_]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * Infers the app PlaceCategory from arbitrary OSM tags returned by "all" or keyword queries.
 */
export function inferCategoryFromOsmTags(
  tags: Record<string, string>,
  requestedCategory: PlaceCategory
): PlaceCategory {
  if (requestedCategory !== 'all') return requestedCategory;

  if (tags.amenity === 'place_of_worship' || tags.tourism === 'place_of_worship') {
    return 'temple';
  }
  if (['restaurant', 'fast_food', 'food_court'].includes(tags.amenity || '')) {
    return 'restaurant';
  }
  if (['cafe', 'ice_cream'].includes(tags.amenity || '') || tags.shop === 'bakery') {
    return 'cafe';
  }
  if (['hotel', 'hostel', 'guest_house', 'motel', 'resort'].includes(tags.tourism || '')) {
    return 'hotel';
  }
  if (['hospital', 'clinic', 'doctors', 'dentist'].includes(tags.amenity || '')) {
    return 'hospital';
  }
  if (tags.amenity === 'pharmacy') return 'pharmacy';
  if (['atm', 'bank'].includes(tags.amenity || '')) return 'atm_bank';
  if (tags.shop || tags.amenity === 'marketplace') return 'shopping';
  if (tags.leisure || tags.natural) return 'park';
  if (
    tags.railway ||
    tags.aeroway ||
    ['bus_station', 'fuel', 'charging_station', 'parking'].includes(tags.amenity || '')
  ) {
    return 'transport';
  }
  if (
    ['university', 'college', 'school', 'library', 'police', 'post_office', 'townhall'].includes(
      tags.amenity || ''
    )
  ) {
    return 'civic';
  }
  if (
    tags.historic ||
    ['attraction', 'museum', 'viewpoint'].includes(tags.tourism || '') ||
    ['cinema', 'theatre'].includes(tags.amenity || '')
  ) {
    return 'attraction';
  }

  return 'attraction';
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
  const rawTag =
    tags.amenity ||
    tags.tourism ||
    tags.leisure ||
    tags.shop ||
    tags.historic ||
    tags.railway ||
    tags.aeroway ||
    tags.natural;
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
  if (tags.building && tags.building !== 'yes') {
    items.push(`Building: ${formatTagLabel(tags.building)}`);
  }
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
  timeoutMs = 22000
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
 * Fetches nearby or viewport-bounded OpenStreetMap POIs via Overpass API
 * with automatic mirror failover if the primary endpoint is busy/unavailable.
 */
export async function searchOverpassPlaces(
  options: {
    center: LocationCoords;
    filters: SearchFilters;
    bounds?: MapBounds | null;
  },
  externalSignal?: AbortSignal
): Promise<Place[]> {
  const { center, filters, bounds } = options;
  const { lat, lng, radius } = validateQueryParams(
    center.lat,
    center.lng,
    filters.radius
  );

  const boundsKey = bounds
    ? `${bounds.south.toFixed(3)},${bounds.west.toFixed(3)},${bounds.north.toFixed(
        3
      )},${bounds.east.toFixed(3)}`
    : `r:${radius}`;

  const kwKey = filters.keyword.trim().toLowerCase();
  const cacheKey = `${filters.category}:${filters.hinduTemplesOnly ? 'h' : 'a'}:${kwKey}:${lat.toFixed(
    4
  )}:${lng.toFixed(4)}:${boundsKey}`;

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

  const query = buildOverpassQuery({
    category: filters.category,
    lat,
    lng,
    radius,
    bounds,
    keyword: filters.keyword,
    hinduTemplesOnly: filters.hinduTemplesOnly,
  });

  let elements: OverpassElement[] = [];
  let lastError: Error | null = null;

  for (const endpoint of OSM_CONFIG.overpassEndpoints) {
    const { signal, cleanup } = combineAbortSignals(externalSignal, 22000);
    try {
      const response = await fetch(endpoint, {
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
            'Overpass API rate limit reached. Try again in a few seconds.'
          );
        }
        if (response.status === 504 || response.status === 408) {
          throw new Error(
            'Overpass API timed out for this area. Try a smaller radius or specific category.'
          );
        }
        throw new Error(`Overpass API returned HTTP ${response.status}.`);
      }

      const data = (await response.json()) as { elements?: OverpassElement[] };
      elements = Array.isArray(data.elements) ? data.elements : [];
      lastError = null;
      break;
    } catch (err: unknown) {
      if (externalSignal?.aborted) {
        throw err;
      }
      lastError =
        err instanceof Error ? err : new Error('Overpass API request failed.');
    } finally {
      cleanup();
    }
  }

  if (lastError && elements.length === 0) {
    throw lastError;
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
    const category = inferCategoryFromOsmTags(tags, filters.category);
    const subCategory = deriveSubCategory(category, tags);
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
    const osmUrl = getOsmObjectUrl(el.type, el.id);

    const cuisineRaw = tags.cuisine;
    const cuisineType = cuisineRaw
      ? cuisineRaw
          .split(';')
          .map((c) => formatTagLabel(c))
          .filter(Boolean)
          .join(', ')
      : undefined;

    const wikipediaTag = tags.wikipedia?.trim() || undefined;

    places.push({
      id,
      source: 'overpass',
      osmType: el.type,
      osmId: el.id,
      sourceUrl: osmUrl,
      osmUrl,
      wikipediaTag,
      thumbnailUrl:
        tags.image && tags.image.startsWith('https://')
          ? tags.image
          : undefined,
      name: displayName,
      hasOfficialName,
      category,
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

interface NominatimSearchResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
  type?: string;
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
 * Explicit address/city/landmark search via Nominatim (/search).
 * Respects Nominatim usage policy: invoked ONLY on explicit user submit, never on keystrokes.
 */
export async function searchNominatimExplicit(
  query: string,
  externalSignal?: AbortSignal
): Promise<AddressSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = trimmed.toLowerCase();
  if (nominatimSearchCache.has(cacheKey)) {
    return nominatimSearchCache.get(cacheKey)!;
  }

  const { signal, cleanup } = combineAbortSignals(externalSignal, 9000);
  try {
    const url = `${OSM_CONFIG.nominatimEndpoint}/search?format=jsonv2&q=${encodeURIComponent(
      trimmed
    )}&addressdetails=1&limit=5`;

    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });

    if (!res.ok) {
      throw new Error(`Nominatim search returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as NominatimSearchResult[];
    const suggestions: AddressSuggestion[] = data
      .map((item) => {
        const lat = parseFloat(item.lat);
        const lng = parseFloat(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

        const parts = item.display_name.split(',').map((s) => s.trim());
        const mainText = item.name || parts[0] || item.display_name;
        const secondaryText = parts.slice(1, 4).join(', ');
        const shortName = parts.slice(0, 2).join(', ');

        return {
          id: `nominatim-${item.place_id}`,
          description: item.display_name,
          mainText,
          secondaryText,
          sourceLabel: item.type ? formatTagLabel(item.type) : 'Nominatim',
          coords: {
            lat,
            lng,
            name: shortName || mainText,
            address: item.display_name,
            isUserGps: false,
          },
        } as AddressSuggestion;
      })
      .filter((s): s is AddressSuggestion => s !== null);

    nominatimSearchCache.set(cacheKey, suggestions);
    return suggestions;
  } finally {
    cleanup();
  }
}

/**
 * Reverse geocodes coordinates to an approximate address via Nominatim (/reverse).
 */
export async function reverseGeocodeNominatim(
  lat: number,
  lng: number,
  externalSignal?: AbortSignal
): Promise<string | null> {
  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  if (reverseGeocodeCache.has(cacheKey)) {
    return reverseGeocodeCache.get(cacheKey) ?? null;
  }

  const { signal, cleanup } = combineAbortSignals(externalSignal, 7000);
  try {
    const url = `${OSM_CONFIG.nominatimEndpoint}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!res.ok) return null;

    const data = (await res.json()) as NominatimSearchResult;
    const addr = data.address;
    const label = addr
      ? [
          addr.suburb || addr.neighbourhood,
          addr.city || addr.town || addr.village,
          addr.state,
        ]
          .filter(Boolean)
          .slice(0, 3)
          .join(', ') || data.display_name
      : data.display_name || null;

    reverseGeocodeCache.set(cacheKey, label || null);
    return label || null;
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
