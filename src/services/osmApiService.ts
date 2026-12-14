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

export type ApiErrorCode =
  | 'INVALID_QUERY'
  | 'ACCESS_DENIED'
  | 'RATE_LIMITED'
  | 'SERVER_UNAVAILABLE'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE'
  | 'ABORTED';

export type FailureCause =
  | 'cors_or_network'
  | 'rate_limit'
  | 'timeout'
  | 'server_overload'
  | 'invalid_query'
  | 'invalid_response';

export class ApiRequestError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;
  readonly retryable: boolean;
  readonly canSwitchEndpoint: boolean;
  readonly failureCause?: FailureCause;

  constructor(options: {
    code: ApiErrorCode;
    message: string;
    status?: number;
    retryable?: boolean;
    canSwitchEndpoint?: boolean;
    failureCause?: FailureCause;
  }) {
    super(options.message);
    this.name = 'ApiRequestError';
    this.code = options.code;
    this.status = options.status;
    this.retryable = options.retryable ?? false;
    this.canSwitchEndpoint = options.canSwitchEndpoint ?? false;
    this.failureCause = options.failureCause;
  }
}

const DEFAULT_OVERPASS_PRIMARY = 'https://overpass-api.de/api/interpreter';
const DEFAULT_OVERPASS_FALLBACK = 'https://overpass.kumi.systems/api/interpreter';
const DEFAULT_PHOTON_ENDPOINT = 'https://photon.komoot.io';

function buildOverpassEndpointList(): string[] {
  const primary =
    import.meta.env.VITE_OVERPASS_ENDPOINT?.trim() || DEFAULT_OVERPASS_PRIMARY;
  const fallbackEnv = import.meta.env.VITE_OVERPASS_FALLBACK_ENDPOINT?.trim();
  const fallback =
    fallbackEnv === 'none'
      ? ''
      : fallbackEnv || DEFAULT_OVERPASS_FALLBACK;

  return [primary, fallback].filter(
    (v, i, arr) => Boolean(v) && arr.indexOf(v) === i
  );
}

function getPhotonEndpoint(): string {
  const envVal = import.meta.env.VITE_PHOTON_ENDPOINT?.trim();
  if (envVal === 'none') return '';
  return envVal || DEFAULT_PHOTON_ENDPOINT;
}

export const OSM_CONFIG = {
  overpassEndpoints: buildOverpassEndpointList(),
  photonEndpoint: getPhotonEndpoint(),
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
const OVERPASS_TIMEOUT_MS = 25000;
const TRANSIENT_RETRY_DELAY_MS = 1000;

interface OverpassElement {
  type: OsmElementType;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassJsonPayload {
  elements?: OverpassElement[];
  remark?: string;
  error?: string;
}

interface ApiTelemetry {
  service: string;
  endpoint: string;
  status?: number;
  contentType?: string;
  durationMs: number;
  timedOut: boolean;
  failureCause?: FailureCause;
  detail?: unknown;
}

function logDevTelemetry(telemetry: ApiTelemetry): void {
  if (import.meta.env.DEV) {
    const level = telemetry.failureCause ? console.warn : console.debug;
    level(`[NearMe API] ${telemetry.service}`, telemetry);
  }
}

export function validateQueryParams(
  lat: number,
  lng: number,
  radiusMeters: number
): { lat: number; lng: number; radius: number } {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new ApiRequestError({
      code: 'INVALID_QUERY',
      failureCause: 'invalid_query',
      message: 'The selected latitude is invalid.',
    });
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new ApiRequestError({
      code: 'INVALID_QUERY',
      failureCause: 'invalid_query',
      message: 'The selected longitude is invalid.',
    });
  }
  if (!Number.isFinite(radiusMeters) || radiusMeters <= 0) {
    throw new ApiRequestError({
      code: 'INVALID_QUERY',
      failureCause: 'invalid_query',
      message: 'The selected search radius is invalid.',
    });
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
    throw new ApiRequestError({
      code: 'INVALID_QUERY',
      failureCause: 'invalid_query',
      message: 'The active map viewport bounds are invalid.',
    });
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
        `  nwr["leisure"="garden"]${areaFilter};`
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

function extractNonJsonDiagnostic(rawText: string): {
  kind: 'xml' | 'html' | 'text';
  diagnostic: string;
} {
  const trimmed = rawText.trim();
  const lower = trimmed.toLowerCase();

  if (lower.includes('<!doctype') || lower.includes('<html') || lower.includes('<body')) {
    const osmErrorParagraph = trimmed.match(
      /<strong[^>]*>\s*Error\s*<\/strong>\s*:?([\s\S]*?)<\/p>/i
    );
    const titleMatch = trimmed.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const h1Match = trimmed.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const extracted = (
      osmErrorParagraph?.[1] ||
      h1Match?.[1] ||
      titleMatch?.[1] ||
      ''
    )
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200);
    return {
      kind: 'html',
      diagnostic: extracted || 'HTML error page returned instead of JSON.',
    };
  }

  if (lower.startsWith('<?xml') || lower.includes('<osm') || lower.includes('<remark')) {
    const remarkMatch = trimmed.match(/<remark[^>]*>([\s\S]*?)<\/remark>/i);
    const errorMatch = trimmed.match(/<error[^>]*>([\s\S]*?)<\/error>/i);
    const extracted = (remarkMatch?.[1] || errorMatch?.[1] || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200);
    return {
      kind: 'xml',
      diagnostic: extracted || 'XML payload returned instead of JSON.',
    };
  }

  return {
    kind: 'text',
    diagnostic: trimmed.replace(/\s+/g, ' ').slice(0, 200),
  };
}

function classifyNonJsonPayload(
  rawText: string,
  status: number
): { error: ApiRequestError; diagnostic: string } {
  const { kind, diagnostic } = extractNonJsonDiagnostic(rawText);
  const lowerDiag = diagnostic.toLowerCase();

  if (/rate|too many|quota|slot/i.test(lowerDiag)) {
    return {
      diagnostic: `${kind}: ${diagnostic}`,
      error: new ApiRequestError({
        code: 'RATE_LIMITED',
        status,
        retryable: false,
        canSwitchEndpoint: false,
        failureCause: 'rate_limit',
        message: 'Too many searches. Please wait a moment and try again.',
      }),
    };
  }

  if (/timeout|timed out|runtime error.*time/i.test(lowerDiag)) {
    return {
      diagnostic: `${kind}: ${diagnostic}`,
      error: new ApiRequestError({
        code: 'TIMEOUT',
        status,
        retryable: true,
        canSwitchEndpoint: true,
        failureCause: 'timeout',
        message: 'The search took too long. Please try again.',
      }),
    };
  }

  if (/syntax error|parse error|static error|unknown/i.test(lowerDiag)) {
    return {
      diagnostic: `${kind}: ${diagnostic}`,
      error: new ApiRequestError({
        code: 'INVALID_QUERY',
        status,
        retryable: false,
        canSwitchEndpoint: false,
        failureCause: 'invalid_query',
        message: 'Unable to search this category. Please try again.',
      }),
    };
  }

  return {
    diagnostic: `${kind}: ${diagnostic}`,
    error: new ApiRequestError({
      code: 'SERVER_UNAVAILABLE',
      status,
      retryable: true,
      canSwitchEndpoint: true,
      failureCause: 'server_overload',
      message:
        'The nearby-place service is temporarily unavailable. Please try again.',
    }),
  };
}

function classifyHttpStatus(status: number, rawText: string): ApiRequestError {
  const { diagnostic } = extractNonJsonDiagnostic(rawText);

  if (status === 400) {
    return new ApiRequestError({
      code: 'INVALID_QUERY',
      status,
      retryable: false,
      canSwitchEndpoint: false,
      failureCause: 'invalid_query',
      message: 'Unable to search this category. Please try again.',
    });
  }

  if (status === 401 || status === 403) {
    return new ApiRequestError({
      code: 'ACCESS_DENIED',
      status,
      retryable: false,
      canSwitchEndpoint: true,
      failureCause: 'server_overload',
      message:
        'Access to the location service was denied. Please try again later.',
    });
  }

  if (status === 429) {
    return new ApiRequestError({
      code: 'RATE_LIMITED',
      status,
      retryable: false,
      canSwitchEndpoint: false,
      failureCause: 'rate_limit',
      message: 'Too many searches. Please wait a moment and try again.',
    });
  }

  if (status === 408 || status === 504) {
    return new ApiRequestError({
      code: 'TIMEOUT',
      status,
      retryable: true,
      canSwitchEndpoint: true,
      failureCause: 'timeout',
      message: 'The search took too long. Please try again.',
    });
  }

  if (status >= 500) {
    return new ApiRequestError({
      code: 'SERVER_UNAVAILABLE',
      status,
      retryable: true,
      canSwitchEndpoint: true,
      failureCause: 'server_overload',
      message:
        'The nearby-place service is temporarily unavailable. Please try again.',
    });
  }

  return new ApiRequestError({
    code: 'INVALID_RESPONSE',
    status,
    retryable: true,
    canSwitchEndpoint: true,
    failureCause: 'invalid_response',
    message: diagnostic
      ? 'The nearby-place service is temporarily unavailable. Please try again.'
      : 'The nearby-place service returned an unexpected response.',
  });
}

/**
 * Safely inspects HTTP status, Content-Type, and raw text body before parsing JSON.
 */
export async function parseSafeJsonResponse<T>(
  response: Response,
  serviceLabel: string,
  meta?: { endpoint: string; startedAt: number }
): Promise<T> {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawText = await response.text();
  const trimmed = rawText.trim();
  const durationMs = meta ? Date.now() - meta.startedAt : 0;

  if (!response.ok) {
    if (response.status === 429) {
      const err = classifyHttpStatus(429, rawText);
      logDevTelemetry({
        service: serviceLabel,
        endpoint: meta?.endpoint || response.url,
        status: response.status,
        contentType,
        durationMs,
        timedOut: false,
        failureCause: err.failureCause,
        detail: err.message,
      });
      throw err;
    }

    if (trimmed.startsWith('<')) {
      const { error, diagnostic } = classifyNonJsonPayload(rawText, response.status);
      const finalErr =
        response.status === 400
          ? classifyHttpStatus(400, rawText)
          : error;
      logDevTelemetry({
        service: serviceLabel,
        endpoint: meta?.endpoint || response.url,
        status: response.status,
        contentType,
        durationMs,
        timedOut: finalErr.code === 'TIMEOUT',
        failureCause: finalErr.failureCause,
        detail: diagnostic,
      });
      throw finalErr;
    }

    const httpErr = classifyHttpStatus(response.status, rawText);
    logDevTelemetry({
      service: serviceLabel,
      endpoint: meta?.endpoint || response.url,
      status: response.status,
      contentType,
      durationMs,
      timedOut: httpErr.code === 'TIMEOUT',
      failureCause: httpErr.failureCause,
      detail: extractNonJsonDiagnostic(rawText).diagnostic,
    });
    throw httpErr;
  }

  if (!trimmed) {
    const err = new ApiRequestError({
      code: 'INVALID_RESPONSE',
      status: response.status,
      retryable: true,
      canSwitchEndpoint: true,
      failureCause: 'invalid_response',
      message:
        'The nearby-place service returned an empty response. Please try again.',
    });
    logDevTelemetry({
      service: serviceLabel,
      endpoint: meta?.endpoint || response.url,
      status: response.status,
      contentType,
      durationMs,
      timedOut: false,
      failureCause: err.failureCause,
      detail: 'Empty response body',
    });
    throw err;
  }

  const looksLikeMarkup = trimmed.startsWith('<');
  const isXmlOrHtmlContentType =
    contentType.includes('xml') || contentType.includes('html');

  if (looksLikeMarkup || (isXmlOrHtmlContentType && !contentType.includes('json'))) {
    const { error, diagnostic } = classifyNonJsonPayload(rawText, response.status);
    logDevTelemetry({
      service: serviceLabel,
      endpoint: meta?.endpoint || response.url,
      status: response.status,
      contentType,
      durationMs,
      timedOut: error.code === 'TIMEOUT',
      failureCause: error.failureCause,
      detail: diagnostic,
    });
    throw error;
  }

  try {
    const parsed = JSON.parse(trimmed) as T;
    if (meta) {
      logDevTelemetry({
        service: serviceLabel,
        endpoint: meta.endpoint,
        status: response.status,
        contentType,
        durationMs,
        timedOut: false,
      });
    }
    return parsed;
  } catch (err) {
    logDevTelemetry({
      service: serviceLabel,
      endpoint: meta?.endpoint || response.url,
      status: response.status,
      contentType,
      durationMs,
      timedOut: false,
      failureCause: 'invalid_response',
      detail: err instanceof Error ? err.message : String(err),
    });
    throw new ApiRequestError({
      code: 'INVALID_RESPONSE',
      status: response.status,
      retryable: true,
      canSwitchEndpoint: true,
      failureCause: 'invalid_response',
      message:
        'The nearby-place service returned an invalid data format. Please try again.',
    });
  }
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
  /\b(church|cathedral|chapel|mosque|masjid|dargah|gurudwara|gurdwara|buddhist|pagoda|wat |stupa|synagogue|jain|derasar|basilica|mormon|lds|baptist|methodist|lutheran|presbyterian)\b/i;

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
      return tags.leisure === 'park' || tags.leisure === 'garden';

    case 'shopping_mall':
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

function createTimedRequestSignal(
  externalSignal?: AbortSignal,
  timeoutMs = OVERPASS_TIMEOUT_MS
): {
  signal: AbortSignal;
  didTimeout: () => boolean;
  cleanup: () => void;
} {
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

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
    didTimeout: () => timedOut,
    cleanup: () => {
      window.clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

function delayWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const id = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      window.clearTimeout(id);
      reject(new DOMException('Aborted', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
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
    } else if (
      scorePlaceRichness(candidate) > scorePlaceRichness(result[existingIdx])
    ) {
      result[existingIdx] = candidate;
    }
  }

  return result;
}

async function fetchSingleOverpassEndpoint(
  endpoint: string,
  query: string,
  externalSignal?: AbortSignal
): Promise<OverpassElement[]> {
  const startedAt = Date.now();
  const { signal, didTimeout, cleanup } = createTimedRequestSignal(
    externalSignal,
    OVERPASS_TIMEOUT_MS
  );

  try {
    const body = new URLSearchParams({ data: query });

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        Accept: 'application/json',
      },
      body: body.toString(),
      signal,
    });

    const payload = await parseSafeJsonResponse<OverpassJsonPayload>(
      response,
      'Overpass API',
      { endpoint, startedAt }
    );

    if (typeof payload.error === 'string' && payload.error.trim().length > 0) {
      const lowerErr = payload.error.toLowerCase();
      const failureCause: FailureCause = /rate|too many|quota/.test(lowerErr)
        ? 'rate_limit'
        : 'server_overload';
      logDevTelemetry({
        service: 'Overpass API',
        endpoint,
        status: response.status,
        contentType: response.headers.get('content-type') || '',
        durationMs: Date.now() - startedAt,
        timedOut: false,
        failureCause,
        detail: payload.error,
      });

      if (failureCause === 'rate_limit') {
        throw new ApiRequestError({
          code: 'RATE_LIMITED',
          retryable: false,
          canSwitchEndpoint: false,
          failureCause,
          message: 'Too many searches. Please wait a moment and try again.',
        });
      }

      throw new ApiRequestError({
        code: /banned|forbidden|denied/i.test(lowerErr)
          ? 'ACCESS_DENIED'
          : 'SERVER_UNAVAILABLE',
        retryable: true,
        canSwitchEndpoint: true,
        failureCause,
        message:
          'The nearby-place service is temporarily unavailable. Please try again.',
      });
    }

    if (
      typeof payload.remark === 'string' &&
      payload.remark.trim().length > 0 &&
      (!Array.isArray(payload.elements) || payload.elements.length === 0)
    ) {
      const lowerRemark = payload.remark.toLowerCase();
      const isTimeout = /timeout|timed out/.test(lowerRemark);
      const isRate = /rate|too many|quota/.test(lowerRemark);
      const failureCause: FailureCause = isTimeout
        ? 'timeout'
        : isRate
        ? 'rate_limit'
        : 'server_overload';

      logDevTelemetry({
        service: 'Overpass API',
        endpoint,
        status: response.status,
        contentType: response.headers.get('content-type') || '',
        durationMs: Date.now() - startedAt,
        timedOut: isTimeout,
        failureCause,
        detail: payload.remark,
      });

      if (isTimeout) {
        throw new ApiRequestError({
          code: 'TIMEOUT',
          retryable: true,
          canSwitchEndpoint: true,
          failureCause,
          message: 'The search took too long. Please try again.',
        });
      }
      if (isRate) {
        throw new ApiRequestError({
          code: 'RATE_LIMITED',
          retryable: false,
          canSwitchEndpoint: false,
          failureCause,
          message: 'Too many searches. Please wait a moment and try again.',
        });
      }
      throw new ApiRequestError({
        code: 'SERVER_UNAVAILABLE',
        retryable: true,
        canSwitchEndpoint: true,
        failureCause,
        message:
          'The nearby-place service is temporarily unavailable. Please try again.',
      });
    }

    return Array.isArray(payload.elements) ? payload.elements : [];
  } catch (err: unknown) {
    if (externalSignal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    if (didTimeout()) {
      logDevTelemetry({
        service: 'Overpass API',
        endpoint,
        durationMs: Date.now() - startedAt,
        timedOut: true,
        failureCause: 'timeout',
        detail: `Exceeded ${OVERPASS_TIMEOUT_MS}ms timeout`,
      });
      throw new ApiRequestError({
        code: 'TIMEOUT',
        retryable: true,
        canSwitchEndpoint: true,
        failureCause: 'timeout',
        message: 'The search took too long. Please try again.',
      });
    }

    if (err instanceof ApiRequestError) {
      throw err;
    }

    logDevTelemetry({
      service: 'Overpass API',
      endpoint,
      durationMs: Date.now() - startedAt,
      timedOut: false,
      failureCause: 'cors_or_network',
      detail: err instanceof Error ? err.message : String(err),
    });
    throw new ApiRequestError({
      code: 'NETWORK_ERROR',
      retryable: true,
      canSwitchEndpoint: true,
      failureCause: 'cors_or_network',
      message:
        'Unable to reach the nearby-place service. Please check your connection and try again.',
    });
  } finally {
    cleanup();
  }
}

async function executeOverpassWithSafeRetry(
  query: string,
  externalSignal?: AbortSignal
): Promise<OverpassElement[]> {
  const endpoints = OSM_CONFIG.overpassEndpoints;
  const primaryEndpoint = endpoints[0] || DEFAULT_OVERPASS_PRIMARY;

  try {
    return await fetchSingleOverpassEndpoint(
      primaryEndpoint,
      query,
      externalSignal
    );
  } catch (primaryErr: unknown) {
    if (externalSignal?.aborted || (primaryErr as Error)?.name === 'AbortError') {
      throw primaryErr;
    }

    if (!(primaryErr instanceof ApiRequestError) || !primaryErr.retryable) {
      throw primaryErr;
    }

    const secondaryEndpoint =
      primaryErr.canSwitchEndpoint && endpoints.length > 1
        ? endpoints[1]
        : primaryEndpoint;

    await delayWithAbort(TRANSIENT_RETRY_DELAY_MS, externalSignal);

    try {
      return await fetchSingleOverpassEndpoint(
        secondaryEndpoint,
        query,
        externalSignal
      );
    } catch (secondaryErr: unknown) {
      if (
        externalSignal?.aborted ||
        (secondaryErr as Error)?.name === 'AbortError'
      ) {
        throw secondaryErr;
      }
      // Preserve primary non-429 outage classification so secondary mirror quirks don't mask it
      throw primaryErr;
    }
  }
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    osm_type?: 'N' | 'W' | 'R';
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    housenumber?: string;
    street?: string;
    locality?: string;
    district?: string;
    city?: string;
    state?: string;
    postcode?: string;
  };
}

interface PhotonSearchSpec {
  q: string;
  osmTag: string;
}

const PHOTON_SPECS_BY_CATEGORY: Record<PlaceCategory, PhotonSearchSpec[]> = {
  cafe: [
    { q: 'cafe', osmTag: 'amenity:cafe' },
    { q: 'coffee', osmTag: 'amenity:cafe' },
  ],
  restaurant: [
    { q: 'restaurant', osmTag: 'amenity:restaurant' },
    { q: 'food', osmTag: 'amenity:fast_food' },
  ],
  hotel: [
    { q: 'hotel', osmTag: 'tourism:hotel' },
    { q: 'lodge', osmTag: 'tourism:guest_house' },
    { q: 'hostel', osmTag: 'tourism:hostel' },
  ],
  temple: [
    { q: 'temple', osmTag: 'amenity:place_of_worship' },
    { q: 'mandir', osmTag: 'amenity:place_of_worship' },
  ],
  park: [
    { q: 'park', osmTag: 'leisure:park' },
    { q: 'garden', osmTag: 'leisure:garden' },
  ],
  shopping_mall: [{ q: 'mall', osmTag: 'shop:mall' }],
};

function mapPhotonOsmType(raw?: string): OsmElementType {
  if (raw === 'W') return 'way';
  if (raw === 'R') return 'relation';
  return 'node';
}

function isValidPhotonFeatureForCategory(
  category: PlaceCategory,
  props: NonNullable<PhotonFeature['properties']>
): boolean {
  const key = props.osm_key || '';
  const val = props.osm_value || '';
  const name = props.name || '';

  switch (category) {
    case 'cafe':
      return key === 'amenity' && val === 'cafe';
    case 'restaurant':
      return (
        key === 'amenity' &&
        (val === 'restaurant' || val === 'fast_food' || val === 'food_court')
      );
    case 'hotel':
      return (
        key === 'tourism' &&
        [
          'hotel',
          'hostel',
          'guest_house',
          'motel',
          'apartment',
          'chalet',
          'camp_site',
        ].includes(val)
      );
    case 'temple':
      if (key !== 'amenity' || val !== 'place_of_worship') return false;
      if (NON_HINDU_NAME_RE.test(name)) return false;
      return HINDU_EVIDENCE_RE.test(name) || /\btemple\b/i.test(name);
    case 'park':
      return key === 'leisure' && (val === 'park' || val === 'garden');
    case 'shopping_mall':
      return key === 'shop' && val === 'mall';
  }
}

/**
 * Fallback to OpenStreetMap's CORS-enabled Photon API when public Overpass servers
 * are temporarily overloaded/unavailable. Returns real OpenStreetMap POIs only.
 */
async function searchPhotonPlacesFallback(
  options: {
    center: LocationCoords;
    category: PlaceCategory;
    radius: number;
    bounds?: MapBounds | null;
  },
  externalSignal?: AbortSignal
): Promise<Place[]> {
  const photonBase = OSM_CONFIG.photonEndpoint;
  if (!photonBase) {
    throw new Error('Photon fallback disabled');
  }

  const { center, category, radius, bounds } = options;
  const latDelta = Math.min(Math.max(radius / 111000, 0.015), 0.12);
  const lngDelta =
    latDelta / Math.max(Math.cos((center.lat * Math.PI) / 180), 0.2);

  const bbox = bounds
    ? `${bounds.west.toFixed(5)},${bounds.south.toFixed(5)},${bounds.east.toFixed(
        5
      )},${bounds.north.toFixed(5)}`
    : `${(center.lng - lngDelta).toFixed(5)},${(center.lat - latDelta).toFixed(
        5
      )},${(center.lng + lngDelta).toFixed(5)},${(center.lat + latDelta).toFixed(5)}`;

  const specs = PHOTON_SPECS_BY_CATEGORY[category];
  const allPlaces: Place[] = [];
  const seenIds = new Set<string>();

  for (const spec of specs) {
    const startedAt = Date.now();
    const { signal, cleanup } = createTimedRequestSignal(externalSignal, 12000);
    const url = `${photonBase}/api/?q=${encodeURIComponent(
      spec.q
    )}&lat=${center.lat.toFixed(5)}&lon=${center.lng.toFixed(
      5
    )}&bbox=${bbox}&osm_tag=${encodeURIComponent(spec.osmTag)}&limit=25`;

    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal,
      });

      const payload = await parseSafeJsonResponse<{ features?: PhotonFeature[] }>(
        res,
        'Photon OSM Fallback',
        { endpoint: url, startedAt }
      );

      for (const feat of payload.features || []) {
        const coords = feat.geometry?.coordinates;
        const props = feat.properties;
        if (!coords || !props || typeof props.osm_id !== 'number') continue;
        if (!isValidPhotonFeatureForCategory(category, props)) continue;

        const [lng, lat] = coords;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const osmType = mapPhotonOsmType(props.osm_type);
        const id = `osm-${osmType}-${props.osm_id}`;
        if (seenIds.has(id)) continue;
        seenIds.add(id);

        const subCategory = deriveSubCategory(category, {
          amenity: props.osm_key === 'amenity' ? props.osm_value || '' : '',
          tourism: props.osm_key === 'tourism' ? props.osm_value || '' : '',
          leisure: props.osm_key === 'leisure' ? props.osm_value || '' : '',
          shop: props.osm_key === 'shop' ? props.osm_value || '' : '',
        });

        const officialName = (props.name || '').trim();
        const addressParts = [
          [props.housenumber, props.street].filter(Boolean).join(' '),
          props.locality || props.district,
          props.city,
          props.state,
          props.postcode,
        ].filter(Boolean);

        allPlaces.push({
          id,
          osmType,
          osmId: props.osm_id,
          osmUrl: getOsmObjectUrl(osmType, props.osm_id),
          dataSource: 'photon',
          name: officialName || `Unnamed ${subCategory}`,
          hasOfficialName: officialName.length > 0,
          category,
          subCategory,
          address: addressParts.length > 0 ? addressParts.join(', ') : undefined,
          location: { lat, lng },
          distanceKm: calculateDistanceKm(center.lat, center.lng, lat, lng),
          amenities: [],
          isFavorite: storageService.isFavorite(id),
        });
      }
    } finally {
      cleanup();
    }
  }

  return deduplicatePlaces(allPlaces);
}

/**
 * Fetches nearby or viewport-bounded places for one of the 6 categories.
 * Uses Overpass API first, and falls back to live Photon OpenStreetMap search
 * only on Overpass server/timeout/network outage (never on 429 or 400).
 */
export async function searchOverpassPlaces(
  options: {
    center: LocationCoords;
    filters: SearchFilters;
    bounds?: MapBounds | null;
    allowPhotonFallback?: boolean;
  },
  externalSignal?: AbortSignal
): Promise<Place[]> {
  const { center, filters, bounds, allowPhotonFallback = true } = options;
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

  try {
    const elements = await executeOverpassWithSafeRetry(query, externalSignal);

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
        dataSource: 'overpass',
        imageUrl:
          tags.image && /^https:\/\//i.test(tags.image.trim())
            ? tags.image.trim()
            : undefined,
        wikimediaCommonsTag: tags.wikimedia_commons?.trim() || undefined,
        wikipediaTag: tags.wikipedia?.trim() || undefined,
        wikidataTag: tags.wikidata?.trim() || undefined,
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
  } catch (overpassErr: unknown) {
    if (
      externalSignal?.aborted ||
      (overpassErr as Error)?.name === 'AbortError'
    ) {
      throw overpassErr;
    }

    const shouldTryPhoton =
      allowPhotonFallback &&
      Boolean(OSM_CONFIG.photonEndpoint) &&
      overpassErr instanceof ApiRequestError &&
      overpassErr.code !== 'RATE_LIMITED' &&
      overpassErr.code !== 'INVALID_QUERY';

    if (!shouldTryPhoton) {
      throw overpassErr;
    }

    try {
      const photonPlaces = await searchPhotonPlacesFallback(
        {
          center: { lat, lng },
          category: filters.category,
          radius,
          bounds,
        },
        externalSignal
      );
      placesCache.set(cacheKey, { timestamp: Date.now(), places: photonPlaces });
      return photonPlaces;
    } catch (photonErr: unknown) {
      if (
        externalSignal?.aborted ||
        (photonErr as Error)?.name === 'AbortError'
      ) {
        throw photonErr;
      }
      throw overpassErr;
    }
  }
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
 * Explicit address/city/landmark search via Nominatim (/search),
 * with automatic Photon fallback if Nominatim blocks/fails.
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

  const startedAt = Date.now();
  const { signal, didTimeout, cleanup } = createTimedRequestSignal(
    externalSignal,
    9000
  );
  const url = `${OSM_CONFIG.nominatimEndpoint}/search?format=jsonv2&q=${encodeURIComponent(
    trimmed
  )}&addressdetails=1&limit=5`;

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });

    const data = await parseSafeJsonResponse<NominatimSearchResult[]>(
      res,
      'Nominatim Search',
      { endpoint: url, startedAt }
    );

    const suggestions: AddressSuggestion[] = (Array.isArray(data) ? data : [])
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
  } catch (err: unknown) {
    if (externalSignal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    // Fallback to Photon geocoding if Nominatim rejects or fails
    if (OSM_CONFIG.photonEndpoint) {
      try {
        const photonUrl = `${OSM_CONFIG.photonEndpoint}/api/?q=${encodeURIComponent(
          trimmed
        )}&limit=5`;
        const pStarted = Date.now();
        const pRes = await fetch(photonUrl, {
          headers: { Accept: 'application/json' },
          signal: externalSignal,
        });
        const pData = await parseSafeJsonResponse<{ features?: PhotonFeature[] }>(
          pRes,
          'Photon Address Search',
          { endpoint: photonUrl, startedAt: pStarted }
        );
        const pSuggestions: AddressSuggestion[] = (pData.features || [])
          .map((feat) => {
            const coords = feat.geometry?.coordinates;
            const props = feat.properties;
            if (!coords || !props) return null;
            const [lng, lat] = coords;
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const mainText =
              props.name || props.city || props.street || trimmed;
            const secondaryParts = [
              props.street,
              props.locality || props.district,
              props.city,
              props.state,
            ].filter((v) => v && v !== mainText);
            const secondaryText = secondaryParts.join(', ');
            const fullDesc = [mainText, secondaryText]
              .filter(Boolean)
              .join(', ');

            return {
              id: `photon-${props.osm_id || Math.random()}`,
              description: fullDesc,
              mainText,
              secondaryText,
              sourceLabel: 'Photon OSM',
              coords: {
                lat,
                lng,
                name: [mainText, props.city || props.state]
                  .filter(Boolean)
                  .slice(0, 2)
                  .join(', '),
                address: fullDesc,
                isUserGps: false,
              },
            } as AddressSuggestion;
          })
          .filter((s): s is AddressSuggestion => s !== null);

        nominatimSearchCache.set(cacheKey, pSuggestions);
        return pSuggestions;
      } catch {
        // fall through to throw primary error
      }
    }

    if (didTimeout()) {
      throw new ApiRequestError({
        code: 'TIMEOUT',
        failureCause: 'timeout',
        message: 'Address search timed out. Please try again.',
      });
    }
    if (err instanceof ApiRequestError) throw err;
    throw new ApiRequestError({
      code: 'NETWORK_ERROR',
      failureCause: 'cors_or_network',
      message: 'Unable to reach address search service right now.',
    });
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

  const startedAt = Date.now();
  const { signal, cleanup } = createTimedRequestSignal(externalSignal, 7000);
  const url = `${OSM_CONFIG.nominatimEndpoint}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16`;
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });
    const data = await parseSafeJsonResponse<NominatimSearchResult>(
      res,
      'Nominatim Reverse',
      { endpoint: url, startedAt }
    );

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
  } catch (err) {
    logDevTelemetry({
      service: 'Nominatim Reverse',
      endpoint: url,
      durationMs: Date.now() - startedAt,
      timedOut: false,
      failureCause: 'cors_or_network',
      detail: err instanceof Error ? err.message : String(err),
    });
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

  const startedAt = Date.now();
  const { signal, didTimeout, cleanup } = createTimedRequestSignal(
    externalSignal,
    10000
  );
  const url = `${OSM_CONFIG.osrmEndpoint}/route/v1/${profile}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&steps=true`;

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });

    const data = await parseSafeJsonResponse<OsrmRouteResponse>(
      res,
      'OSRM Routing',
      { endpoint: url, startedAt }
    );

    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new ApiRequestError({
        code: 'INVALID_RESPONSE',
        failureCause: 'invalid_response',
        message: 'No drivable/walkable route found between these coordinates.',
      });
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
  } catch (err: unknown) {
    if (externalSignal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    if (didTimeout()) {
      throw new ApiRequestError({
        code: 'TIMEOUT',
        failureCause: 'timeout',
        message: 'The search took too long. Please try again.',
      });
    }
    if (err instanceof ApiRequestError) throw err;
    throw new ApiRequestError({
      code: 'NETWORK_ERROR',
      failureCause: 'cors_or_network',
      message: 'Unable to connect to the routing service right now.',
    });
  } finally {
    cleanup();
  }
}
