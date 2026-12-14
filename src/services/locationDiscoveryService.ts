import {
  DiscoveryResult,
  LocationCoords,
  MapBounds,
  Place,
  SearchFilters,
} from '../types';
import { calculateDistanceKm } from '../utils/geoUtils';
import { searchOverpassPlaces } from './osmApiService';
import { searchWikipediaNearbyPlaces } from './wikipediaGeoService';

const WIKIPEDIA_ELIGIBLE_CATEGORIES = new Set([
  'all',
  'park',
  'attraction',
  'temple',
  'civic',
  'transport',
]);

/**
 * Coordinates multi-source location discovery across OpenStreetMap Overpass API
 * and Wikipedia GeoSearch, deduplicating overlapping entries.
 */
export async function discoverNearbyLocations(
  options: {
    center: LocationCoords;
    filters: SearchFilters;
    bounds?: MapBounds | null;
  },
  signal?: AbortSignal
): Promise<DiscoveryResult> {
  const { center, filters, bounds } = options;
  const warnings: string[] = [];

  const shouldQueryWikipedia =
    filters.includeWikipedia &&
    !bounds &&
    WIKIPEDIA_ELIGIBLE_CATEGORIES.has(filters.category);

  const [overpassOutcome, wikipediaOutcome] = await Promise.allSettled([
    searchOverpassPlaces({ center, filters, bounds }, signal),
    shouldQueryWikipedia
      ? searchWikipediaNearbyPlaces(center, filters.radius, signal)
      : Promise.resolve([] as Place[]),
  ]);

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  let overpassPlaces: Place[] = [];
  if (overpassOutcome.status === 'fulfilled') {
    overpassPlaces = overpassOutcome.value;
  } else {
    const err = overpassOutcome.reason;
    if ((err as Error)?.name === 'AbortError') throw err;
    warnings.push(
      (err as Error)?.message || 'Overpass API could not be reached.'
    );
  }

  let wikipediaPlaces: Place[] = [];
  if (wikipediaOutcome.status === 'fulfilled') {
    wikipediaPlaces = wikipediaOutcome.value;
  }

  // Filter Wikipedia results by category & keyword if a specific category/keyword is active
  const kwLower = filters.keyword.trim().toLowerCase();
  const filteredWiki = wikipediaPlaces.filter((wp) => {
    if (filters.category !== 'all' && wp.category !== filters.category) {
      return false;
    }
    if (kwLower && !wp.name.toLowerCase().includes(kwLower)) {
      return false;
    }
    return true;
  });

  // Deduplicate Wikipedia landmarks that already match an Overpass OSM feature nearby (< 200 m & similar name)
  const dedupedWiki: Place[] = [];
  for (const wp of filteredWiki) {
    const wpName = wp.name.toLowerCase();
    const matchedOsm = overpassPlaces.find((op) => {
      if (op.wikipediaTag && wp.wikipediaTag) {
        if (op.wikipediaTag.toLowerCase() === wp.wikipediaTag.toLowerCase()) {
          return true;
        }
      }
      const opName = op.name.toLowerCase();
      const sameName =
        opName === wpName ||
        (opName.length > 4 && (opName.includes(wpName) || wpName.includes(opName)));
      if (!sameName) return false;
      const apartKm = calculateDistanceKm(
        op.location.lat,
        op.location.lng,
        wp.location.lat,
        wp.location.lng
      );
      return apartKm <= 0.25;
    });

    if (matchedOsm) {
      // Enrich the Overpass object with the Wikipedia link if not already tagged
      if (!matchedOsm.wikipediaTag) {
        matchedOsm.wikipediaTag = wp.wikipediaTag;
        matchedOsm.wikipediaUrl = wp.wikipediaUrl;
      }
    } else {
      dedupedWiki.push(wp);
    }
  }

  const combined = [...overpassPlaces, ...dedupedWiki];

  if (combined.length === 0 && warnings.length > 0) {
    throw new Error(warnings[0]);
  }

  return {
    places: combined,
    sourceCounts: {
      overpass: overpassPlaces.length,
      wikipedia: dedupedWiki.length,
    },
    warnings,
  };
}

/**
 * Applies client-side filters & sorting to discovered places.
 */
export function applyDiscoveryFiltersAndSort(
  input: Place[],
  filters: SearchFilters,
  maxRadiusKm?: number
): Place[] {
  let list = [...input];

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

  if (filters.category === 'temple' && filters.hinduTemplesOnly) {
    list = list.filter((p) => p.religion?.toLowerCase() === 'hindu');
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
    const score = (p: Place) =>
      (p.hasOfficialName ? 4 : 0) +
      (p.address ? 2 : 0) +
      (p.phoneNumber ? 1 : 0) +
      (p.website ? 1 : 0) +
      (p.openingHours ? 1 : 0) +
      (p.wikipediaTag ? 1 : 0);
    list.sort((a, b) => {
      const diff = score(b) - score(a);
      return diff !== 0 ? diff : a.distanceKm - b.distanceKm;
    });
  }

  return list;
}

