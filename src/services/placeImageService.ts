import { LocationCoords, PlaceCategory } from '../types';
import { calculateDistanceKm } from '../utils/geoUtils';

export interface PlaceImageInput {
  id: string;
  name: string;
  hasOfficialName?: boolean;
  category?: PlaceCategory;
  address?: string;
  location: LocationCoords;
  imageUrl?: string;
  wikimediaCommonsTag?: string;
  wikipediaTag?: string;
  wikidataTag?: string;
}

export interface PlacePhotoResult {
  url: string;
  source: 'osm' | 'wikipedia' | 'commons' | 'osm_tile';
  attribution?: string;
  license?: string;
  sourcePageUrl?: string;
  isRealPhoto: boolean;
}

const PHOTO_CACHE_STORAGE_KEY = 'nearme_place_photos_v2';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_PERSISTED_ENTRIES = 250;
const MAX_CONCURRENT_REQUESTS = 4;

const memoryCache = new Map<string, { timestamp: number; data: PlacePhotoResult }>();
const inFlightLookups = new Map<string, Promise<PlacePhotoResult>>();

let activeRequests = 0;
const waitQueue: Array<() => void> = [];

async function runWithConcurrency<T>(task: () => Promise<T>): Promise<T> {
  if (activeRequests >= MAX_CONCURRENT_REQUESTS) {
    await new Promise<void>((resolve) => waitQueue.push(resolve));
  }
  activeRequests++;
  try {
    return await task();
  } finally {
    activeRequests--;
    const next = waitQueue.shift();
    if (next) next();
  }
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'near',
  'road',
  'street',
  'lane',
  'nagar',
  'colony',
  'sector',
  'phase',
  'block',
  'ward',
  'india',
  'cafe',
  'coffee',
  'restaurant',
  'restaurants',
  'fast',
  'food',
  'court',
  'hotel',
  'hotels',
  'hostel',
  'lodge',
  'stay',
  'stays',
  'guest',
  'house',
  'motel',
  'resort',
  'temple',
  'mandir',
  'hindu',
  'sri',
  'shri',
  'park',
  'garden',
  'mall',
  'shopping',
  'centre',
  'center',
  'plaza',
  'unnamed',
  'main',
  'new',
  'old',
]);

const NON_PHOTO_FILENAME_RE =
  /\.(svg|pdf|tiff?|ogv|webm|mp3|ogg|wav)$|locator|constituency|diagram|floorplan|blueprint|coat[_\s]of[_\s]arms|emblem|flag[_\s]of|map[_\s]of|(?:^|[_\s.-])(?:map|plan|chart|route|transit|network|seal|signature|logo|icon)(?=[_\s.-]|$)/i;

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function buildCacheKey(input: PlaceImageInput): string {
  return `${input.id}:${input.name.trim().toLowerCase()}`;
}

function loadFromPersistedCache(key: string): PlacePhotoResult | null {
  try {
    const raw = localStorage.getItem(PHOTO_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<
      string,
      { timestamp: number; data: PlacePhotoResult }
    >;
    const entry = parsed[key];
    if (!entry) return null;
    if (Date.now() - entry.timestamp > CACHE_TTL_MS) return null;
    return entry.data;
  } catch {
    return null;
  }
}

function saveToPersistedCache(key: string, data: PlacePhotoResult): void {
  if (!data.isRealPhoto) return;
  try {
    const raw = localStorage.getItem(PHOTO_CACHE_STORAGE_KEY);
    const parsed: Record<string, { timestamp: number; data: PlacePhotoResult }> =
      raw ? JSON.parse(raw) : {};
    parsed[key] = { timestamp: Date.now(), data };

    const entries = Object.entries(parsed);
    if (entries.length > MAX_PERSISTED_ENTRIES) {
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      const trimmed = Object.fromEntries(entries.slice(0, MAX_PERSISTED_ENTRIES));
      localStorage.setItem(PHOTO_CACHE_STORAGE_KEY, JSON.stringify(trimmed));
    } else {
      localStorage.setItem(PHOTO_CACHE_STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {
    // ignore storage quota issues
  }
}

/**
 * Generates an OpenStreetMap slippy-map tile URL centered at exact coordinates
 * as a location-specific fallback when no public photograph is available.
 */
export function getOsmTileUrl(
  lat: number,
  lng: number,
  zoom = 17
): string {
  const latRad = (lat * Math.PI) / 180;
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
}

function extractDistinctiveTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 3 && !STOP_WORDS.has(tok));
}

function extractCityHint(address?: string): string {
  if (!address) return '';
  const parts = address
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length >= 3 && !/^\d+$/.test(p));
  if (parts.length >= 2) {
    return parts[parts.length - 2];
  }
  return parts[0] || '';
}

function stripHtmlTags(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || undefined;
}

function countTokenMatches(haystack: string, tokens: string[]): number {
  const lower = haystack.toLowerCase();
  let hits = 0;
  for (const tok of tokens) {
    if (lower.includes(tok)) hits++;
  }
  return hits;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  signal?: AbortSignal,
  timeoutMs = 8000
): Promise<T | null> {
  const controller = new AbortController();
  const tid = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) {
      return null;
    }
    return JSON.parse(text) as T;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(tid);
    signal?.removeEventListener('abort', onAbort);
  }
}

interface CommonsPage {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    descriptionurl?: string;
    mime?: string;
    extmetadata?: {
      Artist?: { value?: string };
      LicenseShortName?: { value?: string };
      ImageDescription?: { value?: string };
    };
  }>;
}

function mapCommonsPageToPhoto(page: CommonsPage): PlacePhotoResult | null {
  const title = page.title || '';
  if (NON_PHOTO_FILENAME_RE.test(title)) return null;

  const info = page.imageinfo?.[0];
  if (!info) return null;
  if (info.mime && !ALLOWED_IMAGE_MIME.has(info.mime.toLowerCase())) {
    return null;
  }
  const url = info.thumburl || info.url;
  if (!url || NON_PHOTO_FILENAME_RE.test(url)) return null;

  const artist = stripHtmlTags(info.extmetadata?.Artist?.value);
  const license = stripHtmlTags(info.extmetadata?.LicenseShortName?.value);

  return {
    url,
    source: 'commons',
    attribution: artist ? `Photo: ${artist}` : 'Wikimedia Commons',
    license,
    sourcePageUrl: info.descriptionurl,
    isRealPhoto: true,
  };
}

async function resolveCommonsTag(
  commonsTag: string,
  signal?: AbortSignal
): Promise<PlacePhotoResult | null> {
  const trimmed = commonsTag.trim();
  if (!trimmed) return null;

  if (trimmed.toLowerCase().startsWith('file:')) {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      trimmed
    )}&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=640&format=json&origin=*`;
    const json = await fetchJsonWithTimeout<{
      query?: { pages?: Record<string, CommonsPage> };
    }>(url, signal);
    const pages = Object.values(json?.query?.pages || {});
    for (const page of pages) {
      const mapped = mapCommonsPageToPhoto(page);
      if (mapped) return mapped;
    }
    return null;
  }

  if (trimmed.toLowerCase().startsWith('category:')) {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(
      trimmed
    )}&gcmnamespace=6&gcmlimit=5&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=640&format=json&origin=*`;
    const json = await fetchJsonWithTimeout<{
      query?: { pages?: Record<string, CommonsPage> };
    }>(url, signal);
    const pages = Object.values(json?.query?.pages || {});
    for (const page of pages) {
      const mapped = mapCommonsPageToPhoto(page);
      if (mapped) return mapped;
    }
  }

  return null;
}

async function resolveWikipediaTag(
  wikiTag: string,
  signal?: AbortSignal
): Promise<PlacePhotoResult | null> {
  const cleaned = wikiTag.trim();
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

  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    title.replace(/ /g, '_')
  )}`;
  const json = await fetchJsonWithTimeout<{
    thumbnail?: { source?: string };
    content_urls?: { desktop?: { page?: string } };
  }>(url, signal);

  const img = json?.thumbnail?.source;
  if (!img || NON_PHOTO_FILENAME_RE.test(img)) return null;

  return {
    url: img,
    source: 'wikipedia',
    attribution: 'Wikipedia / Wikimedia Commons',
    sourcePageUrl: json?.content_urls?.desktop?.page,
    isRealPhoto: true,
  };
}

async function resolveWikidataTag(
  wikidataId: string,
  signal?: AbortSignal
): Promise<PlacePhotoResult | null> {
  const qid = wikidataId.trim().toUpperCase();
  if (!/^Q\d+$/.test(qid)) return null;

  const url = `https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${qid}&property=P18&format=json&origin=*`;
  const json = await fetchJsonWithTimeout<{
    claims?: {
      P18?: Array<{ mainsnak?: { datavalue?: { value?: string } } }>;
    };
  }>(url, signal);

  const fileName = json?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  if (!fileName) return null;

  return resolveCommonsTag(`File:${fileName}`, signal);
}

interface WikiSearchPage {
  title?: string;
  fullurl?: string;
  thumbnail?: { source?: string };
  coordinates?: Array<{ lat: number; lon: number }>;
}

async function searchWikipediaByNameAndLocation(
  input: PlaceImageInput,
  tokens: string[],
  signal?: AbortSignal
): Promise<PlacePhotoResult | null> {
  if (tokens.length === 0) return null;

  const city = extractCityHint(input.address);
  const queryText = city ? `${input.name} ${city}` : input.name;
  const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    queryText
  )}&gsrlimit=5&prop=pageimages|coordinates|info&inprop=url&piprop=thumbnail&pithumbsize=640&format=json&origin=*`;

  const json = await fetchJsonWithTimeout<{
    query?: { pages?: Record<string, WikiSearchPage> };
  }>(url, signal);

  const pages = Object.values(json?.query?.pages || {});
  let best: { score: number; photo: PlacePhotoResult } | null = null;

  for (const page of pages) {
    const title = page.title || '';
    const thumb = page.thumbnail?.source;
    if (!thumb || NON_PHOTO_FILENAME_RE.test(thumb)) continue;

    const titleMatches = countTokenMatches(title, tokens);
    if (titleMatches === 0) continue;

    const coord = page.coordinates?.[0];
    if (coord) {
      const distKm = calculateDistanceKm(
        input.location.lat,
        input.location.lng,
        coord.lat,
        coord.lon
      );
      if (distKm > 25) continue;
    }

    const score = titleMatches * 10 - (coord ? 0 : 2);
    if (!best || score > best.score) {
      best = {
        score,
        photo: {
          url: thumb,
          source: 'wikipedia',
          attribution: `Wikipedia (${title})`,
          sourcePageUrl: page.fullurl,
          isRealPhoto: true,
        },
      };
    }
  }

  return best?.photo || null;
}

async function searchCommonsByNameAndCoords(
  input: PlaceImageInput,
  tokens: string[],
  signal?: AbortSignal
): Promise<PlacePhotoResult | null> {
  // 1. Coordinate geosearch around exact coordinates (strictly matched by name tokens)
  if (tokens.length > 0) {
    const geoUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${input.location.lat.toFixed(
      5
    )}|${input.location.lng.toFixed(
      5
    )}&ggsradius=250&ggsnamespace=6&ggslimit=10&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=640&format=json&origin=*`;

    const geoJson = await fetchJsonWithTimeout<{
      query?: { pages?: Record<string, CommonsPage> };
    }>(geoUrl, signal);

    const geoPages = Object.values(geoJson?.query?.pages || {});
    let bestGeo: { score: number; photo: PlacePhotoResult } | null = null;

    for (const page of geoPages) {
      const photo = mapCommonsPageToPhoto(page);
      if (!photo) continue;

      const title = page.title || '';
      const desc = stripHtmlTags(
        page.imageinfo?.[0]?.extmetadata?.ImageDescription?.value
      ) || '';
      const titleHits = countTokenMatches(title, tokens);
      const descHits = countTokenMatches(desc, tokens);
      const score = titleHits * 3 + descHits;

      if (titleHits >= 1 && (!bestGeo || score > bestGeo.score)) {
        bestGeo = { score, photo };
      }
    }

    if (bestGeo) return bestGeo.photo;
  }

  // 2. Name + City search on Wikimedia Commons
  if (tokens.length === 0) return null;
  const city = extractCityHint(input.address);
  const searchQuery = city ? `${input.name} ${city}` : input.name;
  const searchUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    searchQuery
  )}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=640&format=json&origin=*`;

  const searchJson = await fetchJsonWithTimeout<{
    query?: { pages?: Record<string, CommonsPage> };
  }>(searchUrl, signal);

  const searchPages = Object.values(searchJson?.query?.pages || {});
  let bestSearch: { score: number; photo: PlacePhotoResult } | null = null;

  for (const page of searchPages) {
    const photo = mapCommonsPageToPhoto(page);
    if (!photo) continue;

    const title = page.title || '';
    const desc =
      stripHtmlTags(
        page.imageinfo?.[0]?.extmetadata?.ImageDescription?.value
      ) || '';
    const titleHits = countTokenMatches(title, tokens);
    const descHits = countTokenMatches(desc, tokens);
    const cityHit = city && (title.toLowerCase().includes(city.toLowerCase()) || desc.toLowerCase().includes(city.toLowerCase())) ? 1 : 0;

    // Require strong distinctive token match to avoid unrelated photos
    if (titleHits >= Math.min(tokens.length, 2) || (titleHits >= 1 && cityHit === 1)) {
      const score = titleHits * 4 + descHits + cityHit * 2;
      if (!bestSearch || score > bestSearch.score) {
        bestSearch = { score, photo };
      }
    }
  }

  return bestSearch?.photo || null;
}

async function resolvePlacePhotoInternal(
  input: PlaceImageInput,
  signal?: AbortSignal
): Promise<PlacePhotoResult> {
  // Tier 1: Direct OSM tags
  if (
    input.imageUrl &&
    /^https:\/\//i.test(input.imageUrl) &&
    !NON_PHOTO_FILENAME_RE.test(input.imageUrl)
  ) {
    return {
      url: input.imageUrl,
      source: 'osm',
      attribution: 'OpenStreetMap Tag',
      isRealPhoto: true,
    };
  }

  if (input.wikimediaCommonsTag) {
    const fromCommonsTag = await resolveCommonsTag(
      input.wikimediaCommonsTag,
      signal
    );
    if (fromCommonsTag) return fromCommonsTag;
  }

  if (input.wikipediaTag) {
    const fromWikiTag = await resolveWikipediaTag(input.wikipediaTag, signal);
    if (fromWikiTag) return fromWikiTag;
  }

  if (input.wikidataTag) {
    const fromWikidata = await resolveWikidataTag(input.wikidataTag, signal);
    if (fromWikidata) return fromWikidata;
  }

  // Tier 2 & 3: Intelligent name + geographic matching on Wikipedia & Wikimedia Commons
  if (input.hasOfficialName !== false) {
    const tokens = extractDistinctiveTokens(input.name);
    if (tokens.length > 0) {
      const [wikiMatch, commonsMatch] = await Promise.all([
        searchWikipediaByNameAndLocation(input, tokens, signal),
        searchCommonsByNameAndCoords(input, tokens, signal),
      ]);

      // Prefer curated Wikipedia lead image when available, then exact Commons photo
      if (wikiMatch) return wikiMatch;
      if (commonsMatch) return commonsMatch;
    }
  }

  // Tier 4: Location-unique OpenStreetMap street tile fallback (never a repeated stock photo)
  return {
    url: getOsmTileUrl(input.location.lat, input.location.lng, 17),
    source: 'osm_tile',
    attribution: 'OpenStreetMap Tile',
    isRealPhoto: false,
  };
}

/**
 * Fetches, caches, and deduplicates the best real photograph for a given place.
 */
export async function resolvePlacePhoto(
  input: PlaceImageInput,
  signal?: AbortSignal
): Promise<PlacePhotoResult> {
  const key = buildCacheKey(input);

  const memHit = memoryCache.get(key);
  if (memHit && Date.now() - memHit.timestamp < CACHE_TTL_MS) {
    return memHit.data;
  }

  const diskHit = loadFromPersistedCache(key);
  if (diskHit) {
    memoryCache.set(key, { timestamp: Date.now(), data: diskHit });
    return diskHit;
  }

  const existingPromise = inFlightLookups.get(key);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = runWithConcurrency(() =>
    resolvePlacePhotoInternal(input, signal)
  )
    .then((res) => {
      if (!signal?.aborted) {
        memoryCache.set(key, { timestamp: Date.now(), data: res });
        saveToPersistedCache(key, res);
      }
      return res;
    })
    .finally(() => {
      inFlightLookups.delete(key);
    });

  inFlightLookups.set(key, promise);
  return promise;
}
