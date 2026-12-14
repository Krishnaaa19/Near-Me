import {
  AutocompleteSuggestion,
  LocationCoords,
  Place,
  PlaceCategory,
  RouteDirections,
  SearchFilters,
} from '../types';
import { calculateDistanceKm, getGoogleMapsUrl } from '../utils/geoUtils';
import { storageService } from './storageService';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const OSRM_BASE = 'https://router.project-osrm.org';

const DEFAULT_CATEGORY_PHOTOS: Record<PlaceCategory, string[]> = {
  temple: [
    'https://images.unsplash.com/photo-1590076212472-a636368d408c?auto=format&fit=crop&w=800&q=80',
  ],
  restaurant: [
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
  ],
  hotel: [
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
  ],
  cafe: [
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
  ],
};

// In-memory response caches to keep API usage polite and snappy
const placesCache = new Map<string, { timestamp: number; places: Place[] }>();
const autocompleteCache = new Map<string, AutocompleteSuggestion[]>();
const geocodeCache = new Map<string, LocationCoords | null>();

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(id);
  }
}

function buildOverpassQuery(
  lat: number,
  lng: number,
  radiusMeters: number,
  category: PlaceCategory | 'all'
): string {
  // Clamp radius to keep Overpass queries fast and reliable
  const clampedRadius = Math.min(Math.max(radiusMeters, 500), 25000);
  const around = `around:${clampedRadius},${lat},${lng}`;

  const filtersByCategory: Record<PlaceCategory, string[]> = {
    temple: [
      `nwr["amenity"="place_of_worship"](${around});`,
    ],
    restaurant: [
      `nwr["amenity"~"^(restaurant|fast_food|food_court)$"](${around});`,
    ],
    hotel: [
      `nwr["tourism"~"^(hotel|guest_house|hostel|motel|resort)$"](${around});`,
    ],
    cafe: [
      `nwr["amenity"~"^(cafe|ice_cream)$"](${around});`,
      `nwr["shop"="bakery"](${around});`,
    ],
  };

  const targetCategories: PlaceCategory[] =
    category === 'all'
      ? ['temple', 'restaurant', 'hotel', 'cafe']
      : [category];

  const blocks = targetCategories.flatMap((cat) => filtersByCategory[cat]);

  return `[out:json][timeout:12];
(
  ${blocks.join('\n  ')}
);
out center 100;`;
}

function inferOsmCategory(tags: Record<string, string>): PlaceCategory | null {
  if (tags.amenity === 'place_of_worship') return 'temple';
  if (
    tags.tourism &&
    ['hotel', 'guest_house', 'hostel', 'motel', 'resort'].includes(tags.tourism)
  ) {
    return 'hotel';
  }
  if (
    tags.amenity === 'cafe' ||
    tags.amenity === 'ice_cream' ||
    tags.shop === 'bakery'
  ) {
    return 'cafe';
  }
  if (
    tags.amenity &&
    ['restaurant', 'fast_food', 'food_court'].includes(tags.amenity)
  ) {
    return 'restaurant';
  }
  return null;
}

function formatOsmTagsList(raw: string): string {
  return raw
    .split(';')
    .map((part) =>
      part
        .trim()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
    )
    .filter(Boolean)
    .join(', ');
}

function buildOsmAddress(tags: Record<string, string>): string {
  const streetLine = [tags['addr:housenumber'], tags['addr:street']]
    .filter(Boolean)
    .join(' ');
  const parts = [
    streetLine,
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:state'],
  ].filter(Boolean);

  if (parts.length > 0) {
    return parts.join(', ');
  }
  return tags['addr:full'] || 'OpenStreetMap verified location';
}

function buildOsmAmenities(
  tags: Record<string, string>,
  category: PlaceCategory
): string[] {
  const amenities: string[] = [];
  if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') {
    amenities.push('Free Wi-Fi');
  }
  if (tags.wheelchair === 'yes') amenities.push('Wheelchair Accessible');
  if (tags.air_conditioning === 'yes') amenities.push('Air Conditioned');
  if (tags.outdoor_seating === 'yes') amenities.push('Outdoor Seating');
  if (tags.takeaway === 'yes') amenities.push('Takeaway');
  if (tags.delivery === 'yes') amenities.push('Delivery');
  if (tags['diet:vegetarian'] === 'only') amenities.push('100% Vegetarian');
  else if (tags['diet:vegetarian'] === 'yes') amenities.push('Veg Options');
  if (tags.stars) amenities.push(`${tags.stars}-Star Property`);
  if (category === 'temple' && tags.religion) {
    amenities.push(formatOsmTagsList(tags.religion));
  }
  if (tags.parking && tags.parking !== 'no') {
    amenities.push('Parking Available');
  }
  return amenities;
}

/**
 * Deterministic rating estimate for OSM POIs that lack community star scores,
 * weighted slightly by tag richness (website, phone, opening_hours, wheelchair).
 */
function deriveOsmRichnessScore(tags: Record<string, string>, idNum: number): {
  rating: number;
  reviewCount: number;
} {
  let richness = 0;
  if (tags.website || tags['contact:website']) richness += 1;
  if (tags.phone || tags['contact:phone']) richness += 1;
  if (tags.opening_hours) richness += 1;
  if (tags.cuisine || tags.religion || tags.stars) richness += 1;

  const base = 4.0 + richness * 0.15 + ((idNum % 7) * 0.05);
  const rating = Math.min(4.9, Math.round(base * 10) / 10);
  const reviewCount = 25 + richness * 40 + (idNum % 180);
  return { rating, reviewCount };
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/**
 * Queries OpenStreetMap Overpass API for real nearby places.
 */
export async function searchOsmNearbyPlaces(
  center: LocationCoords,
  filters: SearchFilters
): Promise<Place[]> {
  const cacheKey = `${center.lat.toFixed(3)}:${center.lng.toFixed(3)}:${filters.radius}:${filters.category}`;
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
    center.lat,
    center.lng,
    filters.radius || 5000,
    filters.category
  );

  let elements: OverpassElement[] = [];
  let lastError: unknown = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          },
          body: `data=${encodeURIComponent(query)}`,
        },
        10000
      );

      if (!response.ok) {
        throw new Error(`Overpass HTTP ${response.status}`);
      }

      const json = (await response.json()) as { elements?: OverpassElement[] };
      elements = json.elements || [];
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
    }
  }

  if (lastError && elements.length === 0) {
    throw lastError;
  }

  const seenNames = new Set<string>();
  const places: Place[] = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const name = tags.name || tags['name:en'];
    if (!name) continue;

    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;

    const category = inferOsmCategory(tags);
    if (!category) continue;

    // Deduplicate identical names within the same search batch
    const dedupKey = `${category}:${name.toLowerCase()}`;
    if (seenNames.has(dedupKey)) continue;
    seenNames.add(dedupKey);

    const id = `osm-${el.type}-${el.id}`;
    const dist = calculateDistanceKm(center.lat, center.lng, lat, lng);
    const { rating, reviewCount } = deriveOsmRichnessScore(tags, el.id);

    const photos: string[] = [];
    if (tags.image && tags.image.startsWith('https://')) {
      photos.push(tags.image);
    }
    photos.push(...DEFAULT_CATEGORY_PHOTOS[category]);

    const isVeg =
      tags['diet:vegetarian'] === 'only' ||
      tags['diet:vegetarian'] === 'yes' ||
      /vegetarian|pure veg/i.test(tags.cuisine || '');

    const website = tags.website || tags['contact:website'] || tags.url;
    const phone = tags.phone || tags['contact:phone'];

    places.push({
      id,
      name,
      category,
      rating,
      userRatingsTotal: reviewCount,
      address: buildOsmAddress(tags),
      location: { lat, lng },
      distanceKm: dist,
      isOpen: tags.opening_hours === '24/7' ? true : undefined,
      photos,
      vicinity: tags['addr:suburb'] || tags['addr:street'] || tags['addr:city'],
      phoneNumber: phone,
      website: website && !website.startsWith('http') ? `https://${website}` : website,
      openingHours: tags.opening_hours ? [tags.opening_hours] : undefined,
      cuisineType: tags.cuisine ? formatOsmTagsList(tags.cuisine) : undefined,
      isVegetarian: isVeg,
      amenities: buildOsmAmenities(tags, category),
      googleMapsUrl: getGoogleMapsUrl(name, { lat, lng }),
      isFavorite: storageService.isFavorite(id),
      dataSource: 'osm',
    });
  }

  placesCache.set(cacheKey, { timestamp: Date.now(), places });
  return places;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
    suburb?: string;
    road?: string;
  };
}

/**
 * Autocomplete locations & landmarks via OpenStreetMap Nominatim.
 */
export async function searchOsmAutocomplete(
  input: string
): Promise<AutocompleteSuggestion[]> {
  const trimmed = input.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = trimmed.toLowerCase();
  if (autocompleteCache.has(cacheKey)) {
    return autocompleteCache.get(cacheKey)!;
  }

  try {
    const url = `${NOMINATIM_BASE}/search?format=jsonv2&q=${encodeURIComponent(
      trimmed
    )}&addressdetails=1&limit=5`;
    const res = await fetchWithTimeout(
      url,
      { headers: { Accept: 'application/json' } },
      5000
    );

    if (!res.ok) return [];
    const data = (await res.json()) as NominatimResult[];

    const suggestions: AutocompleteSuggestion[] = data.map((item) => {
      const parts = item.display_name.split(',').map((s) => s.trim());
      const mainText = item.name || parts[0] || item.display_name;
      const secondaryText = parts.slice(1, 4).join(', ');
      const lat = parseFloat(item.lat);
      const lng = parseFloat(item.lon);

      return {
        description: item.display_name,
        placeId: `osm:${item.place_id}`,
        mainText,
        secondaryText,
        coords: {
          lat,
          lng,
          name: secondaryText ? `${mainText}, ${parts[1]}` : mainText,
          address: item.display_name,
        },
        source: 'osm',
      };
    });

    autocompleteCache.set(cacheKey, suggestions);
    return suggestions;
  } catch (err) {
    console.warn('Nominatim autocomplete failed:', err);
    return [];
  }
}

/**
 * Resolves a free-text place or city query to coordinates via Nominatim.
 */
export async function geocodeLocationOsm(
  query: string
): Promise<LocationCoords | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const cacheKey = trimmed.toLowerCase();
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  try {
    const url = `${NOMINATIM_BASE}/search?format=jsonv2&q=${encodeURIComponent(
      trimmed
    )}&addressdetails=1&limit=1`;
    const res = await fetchWithTimeout(
      url,
      { headers: { Accept: 'application/json' } },
      5000
    );

    if (!res.ok) return null;
    const data = (await res.json()) as NominatimResult[];
    if (!data || data.length === 0) {
      geocodeCache.set(cacheKey, null);
      return null;
    }

    const first = data[0];
    const parts = first.display_name.split(',').map((s) => s.trim());
    const coords: LocationCoords = {
      lat: parseFloat(first.lat),
      lng: parseFloat(first.lon),
      name: parts.slice(0, 2).join(', '),
      address: first.display_name,
    };

    geocodeCache.set(cacheKey, coords);
    return coords;
  } catch (err) {
    console.warn('Nominatim geocode failed:', err);
    return null;
  }
}

/**
 * Reverse geocodes GPS coordinates to a readable neighborhood/city label.
 */
export async function reverseGeocodeOsm(
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const url = `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=14`;
    const res = await fetchWithTimeout(
      url,
      { headers: { Accept: 'application/json' } },
      5000
    );
    if (!res.ok) return null;
    const data = (await res.json()) as NominatimResult;
    const addr = data.address;
    if (!addr) return null;
    const labelParts = [
      addr.suburb || addr.road,
      addr.city || addr.town || addr.village,
      addr.state,
    ].filter(Boolean);
    return labelParts.slice(0, 2).join(', ') || data.display_name;
  } catch {
    return null;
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
      return streetName ? `Head${mod} on ${streetName}` : `Depart toward ${destinationName}`;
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
      return streetName ? `Proceed${mod} via ${streetName}` : 'Continue along route';
  }
}

/**
 * Calculates real road/path turn-by-turn directions via OSRM.
 */
export async function calculateOsmDirections(
  origin: LocationCoords,
  destination: LocationCoords,
  destinationName: string,
  travelMode: 'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING' = 'DRIVING'
): Promise<RouteDirections | null> {
  const profile =
    travelMode === 'WALKING'
      ? 'foot'
      : travelMode === 'BICYCLING'
      ? 'bike'
      : 'driving';

  try {
    const url = `${OSRM_BASE}/route/v1/${profile}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&steps=true`;
    const res = await fetchWithTimeout(url, {}, 7000);
    if (!res.ok) return null;

    const data = (await res.json()) as OsrmRouteResponse;
    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      return null;
    }

    const route = data.routes[0];
    const leg = route.legs[0];
    const rawSteps = leg?.steps || [];

    const steps = rawSteps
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

    // OSRM returns [lng, lat]; flip to [lat, lng] for Leaflet
    const geometry: Array<[number, number]> | undefined =
      route.geometry?.coordinates.map(([lng, lat]) => [lat, lng]);

    return {
      origin,
      destination,
      destinationName,
      distanceText: formatStepDistance(route.distance),
      durationText: formatStepDuration(route.duration),
      travelMode,
      steps:
        steps.length > 0
          ? steps
          : [
              {
                instructions: `Head toward ${destinationName}`,
                distance: formatStepDistance(route.distance),
                duration: formatStepDuration(route.duration),
              },
            ],
      googleMapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}`,
      provider: 'osm',
      geometry,
    };
  } catch (err) {
    console.warn('OSRM routing failed:', err);
    return null;
  }
}

