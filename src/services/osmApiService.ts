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

/**
 * Builds a strict category-specific Overpass QL query for one of the 6 supported categories.
 */
export function buildOverpassQuery(options: {
  category: PlaceCategory;
  lat: number;
  lng: number;
  radius: number;
  bounds?: MapBounds | null;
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

  const statements: string[] = [];

  switch (options.category) {
    case 'cafe':
      statements.push(`  nwr["amenity"="cafe"]${areaFilter};`);
      break;

    case 'restaurant':
      statements.push(
        `  nwr["amenity"="restaurant"]${areaFilter};`,
        `  nwr["amenity"="fast_food"]${areaFilter};`,
        `  nwr["amenity"="food_court"]${areaFilter};`
      );
      break;

    case 'hotel':
      statements.push(
        `  nwr["tourism"="hotel"]${areaFilter};`,
        `  nwr["tourism"="hostel"]${areaFilter};`,
        `  nwr["tourism"="guest_house"]${areaFilter};`,
        `  nwr["tourism"="motel"]${areaFilter};`,
        `  nwr["tourism"="apartment"]${areaFilter};`,
        `  nwr["tourism"="chalet"]${areaFilter};`,
        `  nwr["tourism"="camp_site"]${areaFilter};`
      );
      break;

    case 'temple':
      statements.push(
        `  nwr["amenity"="place_of_worship"]["religion"="hindu"]${areaFilter};`,
        `  nwr["tourism"="place_of_worship"]["religion"="hindu"]${areaFilter};`,
        `  nwr["building"="temple"]["religion"="hindu"]${areaFilter};`,
        `  nwr["building"="temple"][!"religion"]${areaFilter};`
      );
      break;

    case 'park':
      statements.push(
        `  nwr["leisure"="park"]${areaFilter};`,
        `  nwr["leisure"="garden"]${areaFilter};`,
        `  nwr["leisure"="nature_reserve"]${areaFilter};`
      );
      break;

    case 'shopping_mall':
      statements.push(
        `  nwr["shop"="mall"]${areaFilter};`,
        `  nwr["building"="mall"]${areaFilter};`,
        `  nwr["amenity"="shopping_centre"]${areaFilter};`
      );
      break;
  }

  return `[out:json][timeout:25];
(
${statements.join('\n')}
);
out center tags;`;
}

const NON_HINDU_RELIGIONS = new Set([
  'christian',
  'muslim',
  'islam',
  'sikh',
  'buddhist',
  'jain',
  'jewish',
  'taoist',
  'shinto',
  'zoroastrian',
  'bahai',
]);

const HINDU_EVIDENCE_RE =
  /\b(mandir|hindu|shiva|mahadev|vishnu|krishna|radha|rama|ram|hanuman|ganesh|ganapati|vinayaka|durga|devi|kali|lakshmi|saraswati|balaji|venkateswara|murugan|subramanya|ayyappa|narasimha|jagannath|iskcon|swaminarayan|kovil|devalaya|amman|bhagwati|mata|sri |shri )\b/i;

const NON_HINDU_NAME_RE =
  /\b(church|cathedral|chapel|mosque|masjid|dargah|gurudwara|gurdwara|buddhist|pagoda|wat |stupa|synagogue|jain|derasar|basilica)\b/i;

function isStrictlyValidForCategory(
  category: PlaceCategory,
  tags: Record<string, string>
): boolean {
  switch (category) {
    case 'cafe':
      return tags.amenity === 'cafe';

    case 'restaurant':
      return (
        tags.amenity === 'restaurant' ||
        tags.amenity === 'fast_food' ||
        tags.amenity === 'food_court'
      );

    case 'hotel':
      return (
        tags.tourism === 'hotel' ||
        tags.tourism === 'hostel' ||
        tags.tourism === 'guest_house' ||
        tags.tourism === 'motel' ||
        tags.tourism === 'apartment' ||
        tags.tourism === 'chalet' ||
        tags.tourism === 'camp_site'
      );

    case 'temple': {
      const religion = tags.religion?.trim().toLowerCase();
      if (religion) {
        return religion === 'hindu';
      }
      // Without explicit religion=hindu, only accept building=temple when Hindu evidence exists and non-Hindu signs are absent
      if (tags.building === 'temple') {
        const denomination = tags.denomination?.trim().toLowerCase() || '';
        const name = `${tags.name || ''} ${tags['name:en'] || ''}`.trim();
        if (NON_HINDU_RELIGIONS.has(denomination) || NON_HINDU_NAME_RE.test(name)) {
          return false;
        }
        return (
          Boolean(tags.deity) ||
          /(hindu|vaishnav|shaiv|shakt|smart|iskcon|swaminarayan|gaudiya)/.test(
            denomination
          ) ||
          HINDU_EVIDENCE_RE.test(name)
        );
      }
      return false;
    }

    case 'park':
      return (
        tags.leisure === 'park' ||
        tags.leisure === 'garden' ||
        tags.leisure === 'nature_reserve'
      );

    case 'shopping_mall':
      // Reject individual shops, supermarkets, convenience stores, or markets
      if (tags.shop && tags.shop !== 'mall') {
        return false;
      }
      if (tags.amenity === 'marketplace') {
        return false;
      }
      return (
        tags.shop === 'mall' ||
        tags.building === 'mall' ||
        tags.amenity === 'shopping_centre'
      );
  }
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
  if (category === 'temple') return 'Hindu Temple';
  if (category === 'shopping_mall') return 'Shopping Mall';

  const rawTag =
    category === 'hotel'
      ? tags.tourism
      : category === 'park'
      ? tags.leisure
      : tags.amenity;

  if (rawTag) {
    return rawTag
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return CATEGORY_CONFIG[category].label;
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
  if (tags['diet:vegetarian'] === 'only') items.push('Pure Vegetarian');
  else if (tags['diet:vegetarian'] === 'yes') items.push('Vegetarian Options');
  if (tags['diet:vegan'] === 'only' || tags['diet:vegan'] === 'yes') {
    items.push('Vegan Options');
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

function scorePlaceRichness(p: Place): number {
  const typeWeight = p.osmType === 'relation' ? 3 : p.osmType === 'way' ? 2 : 1;
  return (
    typeWeight +
    (p.hasOfficialName ? 4 : 0) +
    (p.address ? 2 : 0) +
    (p.phoneNumber ? 1 : 0) +
    (p.website ? 1 : 0) +
    (p.openingHours ? 1 : 0)
  );
}

/**
 * Deduplicates places by OSM type+id AND collapses duplicate named entries
 * within ~300 m (e.g. a park or mall mapped as both a polygon way and a node).
 */
function deduplicatePlaces(places: Place[]): Place[] {
  const result: Place[] = [];

  for (const candidate of places) {
    if (!candidate.hasOfficialName) {
      result.push(candidate);
      continue;
    }

    const normName = candidate.name.trim().toLowerCase();
    const existingIdx = result.findIndex((existing) => {
      if (!existing.hasOfficialName) return false;
      if (existing.name.trim().toLowerCase() !== normName) return false;
      const distKm = calculateDistanceKm(
        existing.location.lat,
        existing.location.lng,
        candidate.location.lat,
        candidate.location.lng
      );
      return distKm <= 0.35;
    });

    if (existingIdx === -1) {
      result.push(candidate);
    } else if (scorePlaceRichness(candidate) > scorePlaceRichness(result[existingIdx])) {
      result[existingIdx] = candidate;
    }
  }

  return result;
}

/**
 * Fetches nearby or viewport-bounded places for one of the 6 categories via Overpass API.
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

  const cacheKey = `${filters.category}:${lat.toFixed(4)}:${lng.toFixed(
    4
  )}:${boundsKey}`;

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
            'Overpass API timed out for this area. Try a smaller radius (1–5 km).'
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
  const rawMapped: Place[] = [];

  for (const el of elements) {
    if (!el || !el.type || typeof el.id !== 'number') continue;
    const objKey = `${el.type}:${el.id}`;
    if (seenOsmObjects.has(objKey)) continue;
    seenOsmObjects.add(objKey);

    const elLat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const elLng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

    const tags = el.tags || {};
    if (!isStrictlyValidForCategory(filters.category, tags)) continue;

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
    const osmUrl = getOsmObjectUrl(el.type, el.id);

    const cuisineRaw = tags.cuisine;
    const cuisineType = cuisineRaw
      ? cuisineRaw
          .split(';')
          .map((c) => formatTagLabel(c))
          .filter(Boolean)
          .join(', ')
      : undefined;

    rawMapped.push({
      id,
      osmType: el.type,
      osmId: el.id,
      osmUrl,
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

  const deduped = deduplicatePlaces(rawMapped);
  placesCache.set(cacheKey, { timestamp: Date.now(), places: deduped });
  return deduped;
}

/**
 * Applies user filters & sorting within the active category.
 */
export function applyPlaceFiltersAndSort(
  input: Place[],
  filters: SearchFilters,
  maxRadiusKm?: number
): Place[] {
  let list = input.filter((p) => p.category === filters.category);

  if (typeof maxRadiusKm === 'number') {
    list = list.filter((p) => p.distanceKm <= maxRadiusKm + 0.15);
  }

  if (filters.keyword.trim().length > 0) {
    const kw = filters.keyword.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(kw) ||
        (p.subCategory && p.subCategory.toLowerCase().includes(kw)) ||
        (p.address && p.address.toLowerCase().includes(kw)) ||
        (p.cuisineType && p.cuisineType.toLowerCase().includes(kw))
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
    list.sort((a, b) => {
      const diff = scorePlaceRichness(b) - scorePlaceRichness(a);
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
 * Invoked ONLY on explicit user submit (never on keystrokes).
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
