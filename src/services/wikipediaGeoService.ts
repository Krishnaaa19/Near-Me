import { LocationCoords, Place, PlaceCategory } from '../types';
import { calculateDistanceKm } from '../utils/geoUtils';
import { storageService } from './storageService';

const WIKI_API_BASE = 'https://en.wikipedia.org/w/api.php';
const WIKI_REST_SUMMARY_BASE = 'https://en.wikipedia.org/api/rest_v1/page/summary';

const wikiGeoCache = new Map<string, { timestamp: number; places: Place[] }>();
const wikiSummaryCache = new Map<
  string,
  { extract?: string; thumbnailUrl?: string; pageUrl?: string }
>();

const CACHE_TTL_MS = 10 * 60 * 1000;

interface WikiGeoSearchItem {
  pageid: number;
  title: string;
  lat: number;
  lon: number;
  dist: number;
}

function inferCategoryFromWikiTitle(title: string): PlaceCategory {
  const lower = title.toLowerCase();
  if (/\b(temple|mandir|mosque|church|cathedral|masjid|gurudwara|shrine|basilica)\b/.test(lower)) {
    return 'temple';
  }
  if (/\b(park|garden|botanical|lake|reserve|forest|hill|waterfall|beach)\b/.test(lower)) {
    return 'park';
  }
  if (/\b(station|railway|airport|metro|bridge|junction|terminal|port)\b/.test(lower)) {
    return 'transport';
  }
  if (/\b(hospital|medical|institute of medical|clinic)\b/.test(lower)) {
    return 'hospital';
  }
  if (/\b(university|college|school|library|academy)\b/.test(lower)) {
    return 'civic';
  }
  if (/\b(hotel|palace hotel|resort)\b/.test(lower)) {
    return 'hotel';
  }
  if (/\b(market|mall|bazaar)\b/.test(lower)) {
    return 'shopping';
  }
  return 'attraction';
}

/**
 * Queries Wikipedia's free public GeoSearch API for notable landmarks, parks,
 * monuments, institutions, and transit hubs around the given coordinates.
 */
export async function searchWikipediaNearbyPlaces(
  center: LocationCoords,
  radiusMeters: number,
  externalSignal?: AbortSignal
): Promise<Place[]> {
  // Wikipedia GeoSearch API accepts radius between 10 and 10000 meters
  const clampedRadius = Math.min(Math.max(Math.round(radiusMeters), 100), 10000);
  const cacheKey = `${center.lat.toFixed(3)}:${center.lng.toFixed(3)}:${clampedRadius}`;

  const cached = wikiGeoCache.get(cacheKey);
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

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const url = `${WIKI_API_BASE}?action=query&list=geosearch&gscoord=${center.lat.toFixed(
      5
    )}|${center.lng.toFixed(5)}&gsradius=${clampedRadius}&gslimit=25&format=json&origin=*`;

    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      query?: { geosearch?: WikiGeoSearchItem[] };
    };
    const items = data.query?.geosearch || [];

    const places: Place[] = items.map((item) => {
      const id = `wiki-${item.pageid}`;
      const wikiUrl = `https://en.wikipedia.org/?curid=${item.pageid}`;
      const category = inferCategoryFromWikiTitle(item.title);

      return {
        id,
        source: 'wikipedia',
        sourceUrl: wikiUrl,
        wikipediaTag: `en:${item.title}`,
        wikipediaUrl: wikiUrl,
        name: item.title,
        hasOfficialName: true,
        category,
        subCategory: 'Wikipedia Landmark',
        location: { lat: item.lat, lng: item.lon },
        distanceKm: calculateDistanceKm(
          center.lat,
          center.lng,
          item.lat,
          item.lon
        ),
        amenities: ['Wikipedia Entry'],
        isFavorite: storageService.isFavorite(id),
      };
    });

    wikiGeoCache.set(cacheKey, { timestamp: Date.now(), places });
    return places;
  } catch (err: unknown) {
    if ((err as Error)?.name === 'AbortError' && externalSignal?.aborted) {
      throw err;
    }
    return [];
  } finally {
    window.clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

/**
 * Fetches an encyclopedic summary & thumbnail from Wikipedia REST API on demand
 * when a user opens a place's detail modal.
 */
export async function fetchWikipediaSummary(
  wikipediaTagOrTitle: string,
  externalSignal?: AbortSignal
): Promise<{ extract?: string; thumbnailUrl?: string; pageUrl?: string } | null> {
  const cleaned = wikipediaTagOrTitle.trim();
  if (!cleaned) return null;

  let lang = 'en';
  let title = cleaned;
  const colonIdx = cleaned.indexOf(':');
  if (colonIdx > 0 && colonIdx <= 5) {
    const prefix = cleaned.slice(0, colonIdx).toLowerCase();
    if (/^[a-z]{2,3}$/.test(prefix)) {
      lang = prefix;
      title = cleaned.slice(colonIdx + 1);
    }
  }

  const cacheKey = `${lang}:${title}`;
  if (wikiSummaryCache.has(cacheKey)) {
    return wikiSummaryCache.get(cacheKey)!;
  }

  try {
    const endpoint =
      lang === 'en'
        ? WIKI_REST_SUMMARY_BASE
        : `https://${lang}.wikipedia.org/api/rest_v1/page/summary`;

    const res = await fetch(
      `${endpoint}/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      { signal: externalSignal }
    );
    if (!res.ok) return null;

    const json = (await res.json()) as {
      extract?: string;
      thumbnail?: { source?: string };
      content_urls?: { desktop?: { page?: string } };
    };

    const summary = {
      extract: json.extract,
      thumbnailUrl: json.thumbnail?.source,
      pageUrl: json.content_urls?.desktop?.page,
    };
    wikiSummaryCache.set(cacheKey, summary);
    return summary;
  } catch {
    return null;
  }
}

