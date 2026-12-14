import { Loader } from '@googlemaps/js-api-loader';
import {
  AutocompleteSuggestion,
  DataProvider,
  LocationCoords,
  Place,
  PlaceCategory,
  RouteDirections,
  SearchFilters,
} from '../types';
import {
  calculateDistanceKm,
  getGoogleMapsUrl,
  PRESET_CITIES,
} from '../utils/geoUtils';
import { INITIAL_MOCK_PLACES, generateLocalFallbackPlaces } from '../data/mockPlaces';
import { storageService } from './storageService';
import {
  calculateOsmDirections,
  geocodeLocationOsm,
  reverseGeocodeOsm,
  searchOsmAutocomplete,
  searchOsmNearbyPlaces,
} from './osmApiService';

let isGoogleLoaded = false;
let googleLoadingPromise: Promise<boolean> | null = null;
let currentApiKey = '';
let detachedPlacesContainer: HTMLDivElement | null = null;

function getPlacesServiceContainer(
  mapInstance?: google.maps.Map | null
): google.maps.Map | HTMLDivElement {
  if (mapInstance) return mapInstance;
  if (!detachedPlacesContainer) {
    detachedPlacesContainer = document.createElement('div');
  }
  return detachedPlacesContainer;
}

export function getActiveApiKey(): string {
  const userKey = storageService.getUserApiKey();
  if (userKey && userKey.trim().length > 10) {
    return userKey.trim();
  }
  const envKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (
    envKey &&
    typeof envKey === 'string' &&
    envKey.trim().length > 10 &&
    !envKey.includes('your_google_maps_api_key')
  ) {
    return envKey.trim();
  }
  return '';
}

/**
 * Initializes and loads the Google Maps Platform JavaScript API
 */
export async function loadGoogleMaps(): Promise<boolean> {
  const apiKey = getActiveApiKey();
  if (!apiKey) {
    isGoogleLoaded = false;
    currentApiKey = '';
    return false;
  }

  if (isGoogleLoaded && currentApiKey === apiKey && (window as any).google?.maps) {
    return true;
  }

  if (googleLoadingPromise && currentApiKey === apiKey) {
    return googleLoadingPromise;
  }

  currentApiKey = apiKey;
  const loader = new Loader({
    apiKey,
    version: 'weekly',
    libraries: ['places', 'geometry'],
  });

  googleLoadingPromise = loader
    .load()
    .then(() => {
      isGoogleLoaded = true;
      return true;
    })
    .catch((err) => {
      console.warn(
        'Google Maps API failed to load or key is invalid/unrestricted:',
        err
      );
      isGoogleLoaded = false;
      googleLoadingPromise = null;
      return false;
    });

  return googleLoadingPromise;
}

export function isGoogleMapsReady(): boolean {
  return isGoogleLoaded && !!(window as any).google?.maps;
}

const CATEGORY_MAP: Record<
  PlaceCategory,
  { type: string; keyword: string }
> = {
  temple: {
    type: 'place_of_worship',
    keyword: 'temple mandir church gurudwara worship',
  },
  restaurant: {
    type: 'restaurant',
    keyword: 'restaurant food dining',
  },
  hotel: {
    type: 'lodging',
    keyword: 'hotel lodge stay resort guest house',
  },
  cafe: {
    type: 'cafe',
    keyword: 'cafe coffee bakery tea',
  },
};

const DEFAULT_PHOTOS: Record<PlaceCategory, string> = {
  temple:
    'https://images.unsplash.com/photo-1590076212472-a636368d408c?auto=format&fit=crop&w=800&q=80',
  restaurant:
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
  hotel:
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
  cafe:
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
};

/**
 * Shared filter & sort pipeline used across Google, OpenStreetMap, and Curated datasets
 */
export function applyFiltersAndSort(
  inputPlaces: Place[],
  filters: SearchFilters,
  allowOutOfRadiusFallback = false
): Place[] {
  let filtered = [...inputPlaces];

  if (filters.category !== 'all') {
    filtered = filtered.filter((p) => p.category === filters.category);
  }

  const maxRadiusKm = (filters.radius || 5000) / 1000;
  const withinRadius = filtered.filter((p) => p.distanceKm <= maxRadiusKm);
  if (withinRadius.length > 0 || !allowOutOfRadiusFallback) {
    filtered = withinRadius;
  } else {
    filtered = filtered.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 12);
  }

  if (filters.minRating > 0) {
    filtered = filtered.filter((p) => p.rating >= filters.minRating);
  }

  if (filters.openNow) {
    filtered = filtered.filter((p) => p.isOpen === true);
  }

  if (filters.priceLevel !== null) {
    filtered = filtered.filter((p) => p.priceLevel === filters.priceLevel);
  }

  if (filters.isVegOnly) {
    filtered = filtered.filter(
      (p) => p.category === 'restaurant' && p.isVegetarian === true
    );
  }

  if (filters.sortBy === 'nearest') {
    filtered.sort((a, b) => a.distanceKm - b.distanceKm);
  } else if (filters.sortBy === 'rating') {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (filters.sortBy === 'reviews') {
    filtered.sort((a, b) => b.userRatingsTotal - a.userRatingsTotal);
  } else {
    filtered.sort(
      (a, b) => b.rating / (a.distanceKm + 1) - a.rating / (b.distanceKm + 1)
    );
  }

  return filtered;
}

/**
 * Searches for nearby places using Google Places API (when key active),
 * OpenStreetMap Overpass API (live default), or Curated dataset (offline fallback).
 */
export async function searchNearbyPlaces(
  center: LocationCoords,
  filters: SearchFilters,
  mapInstance?: google.maps.Map | null
): Promise<{
  places: Place[];
  isLiveGoogleData: boolean;
  provider: DataProvider;
}> {
  if (isGoogleMapsReady()) {
    try {
      const livePlaces = await executeGoogleNearbySearch(
        center,
        filters,
        mapInstance
      );
      if (livePlaces.length > 0) {
        return {
          places: applyFiltersAndSort(livePlaces, filters),
          isLiveGoogleData: true,
          provider: 'google',
        };
      }
    } catch (e) {
      console.warn(
        'Live Google Places search error, falling back to OpenStreetMap:',
        e
      );
    }
  }

  try {
    const osmPlaces = await searchOsmNearbyPlaces(center, filters);
    const filteredOsm = applyFiltersAndSort(osmPlaces, filters);
    if (filteredOsm.length > 0) {
      return {
        places: filteredOsm,
        isLiveGoogleData: false,
        provider: 'osm',
      };
    }
  } catch (e) {
    console.warn(
      'OpenStreetMap Overpass search error, falling back to curated data:',
      e
    );
  }

  const fallbackPlaces = getCuratedPlaces(center, filters);
  return {
    places: fallbackPlaces,
    isLiveGoogleData: false,
    provider: 'curated',
  };
}

/**
 * Queries Google Places API using PlacesService (works with or without a mounted map).
 */
function executeGoogleNearbySearch(
  center: LocationCoords,
  filters: SearchFilters,
  mapInstance?: google.maps.Map | null
): Promise<Place[]> {
  return new Promise((resolve, reject) => {
    const service = new google.maps.places.PlacesService(
      getPlacesServiceContainer(mapInstance)
    );
    const location = new google.maps.LatLng(center.lat, center.lng);
    const radius = Math.min(filters.radius || 5000, 50000);

    const categoriesToSearch: PlaceCategory[] =
      filters.category === 'all'
        ? ['temple', 'restaurant', 'hotel', 'cafe']
        : [filters.category];

    const promises = categoriesToSearch.map((cat) => {
      return new Promise<Place[]>((res) => {
        const catConfig = CATEGORY_MAP[cat];
        const request: google.maps.places.PlaceSearchRequest = {
          location,
          radius,
          type: catConfig.type,
          keyword: catConfig.keyword,
        };

        if (filters.openNow) {
          request.openNow = true;
        }

        service.nearbySearch(request, (results, status) => {
          if (
            status === google.maps.places.PlacesServiceStatus.OK &&
            results
          ) {
            const mapped = results.map((item) =>
              convertGooglePlaceToAppPlace(item, cat, center)
            );
            res(mapped);
          } else {
            res([]);
          }
        });
      });
    });

    Promise.all(promises)
      .then((grouped) => {
        const seen = new Set<string>();
        const flattened = grouped.flat().filter((place) => {
          if (seen.has(place.id)) return false;
          seen.add(place.id);
          return true;
        });
        resolve(flattened);
      })
      .catch(reject);
  });
}

function convertGooglePlaceToAppPlace(
  p: google.maps.places.PlaceResult,
  category: PlaceCategory,
  userLocation: LocationCoords
): Place {
  const lat = p.geometry?.location?.lat() || userLocation.lat;
  const lng = p.geometry?.location?.lng() || userLocation.lng;
  const dist = calculateDistanceKm(userLocation.lat, userLocation.lng, lat, lng);

  const photos: string[] = [];
  if (p.photos && p.photos.length > 0) {
    p.photos.slice(0, 4).forEach((ph) => {
      try {
        photos.push(ph.getUrl({ maxWidth: 800, maxHeight: 600 }));
      } catch {
        // ignore photo URL error
      }
    });
  }

  if (photos.length === 0) {
    photos.push(DEFAULT_PHOTOS[category]);
  }

  const placeId = p.place_id || '';
  const id = placeId || `google-${Math.random().toString(36).slice(2)}`;

  let isOpen: boolean | undefined;
  try {
    isOpen = p.opening_hours?.isOpen?.();
  } catch {
    isOpen = undefined;
  }

  return {
    id,
    placeId: placeId || undefined,
    name: p.name || 'Unnamed Place',
    category,
    rating: p.rating || 4.2,
    userRatingsTotal: p.user_ratings_total || 0,
    address: p.vicinity || p.formatted_address || 'Address on Google Maps',
    location: { lat, lng },
    distanceKm: dist,
    isOpen,
    priceLevel: p.price_level,
    photos,
    vicinity: p.vicinity,
    googleMapsUrl: getGoogleMapsUrl(p.name || '', { lat, lng }, placeId || undefined),
    isFavorite: storageService.isFavorite(id),
    dataSource: 'google',
  };
}

/**
 * Fetches rich place details (phone, website, opening hours, reviews, photos)
 * when viewing a live Google Place in the detail modal.
 */
export async function fetchPlaceDetails(place: Place): Promise<Place> {
  if (
    place.dataSource !== 'google' ||
    !place.placeId ||
    !isGoogleMapsReady()
  ) {
    return place;
  }

  return new Promise((resolve) => {
    try {
      const service = new google.maps.places.PlacesService(
        getPlacesServiceContainer()
      );
      service.getDetails(
        {
          placeId: place.placeId!,
          fields: [
            'formatted_address',
            'formatted_phone_number',
            'international_phone_number',
            'website',
            'opening_hours',
            'reviews',
            'photos',
            'price_level',
            'rating',
            'user_ratings_total',
          ],
        },
        (result, status) => {
          if (
            status !== google.maps.places.PlacesServiceStatus.OK ||
            !result
          ) {
            resolve(place);
            return;
          }

          const photos = [...place.photos];
          if (result.photos && result.photos.length > 0) {
            const fetchedPhotos: string[] = [];
            result.photos.slice(0, 5).forEach((ph) => {
              try {
                fetchedPhotos.push(ph.getUrl({ maxWidth: 1000, maxHeight: 700 }));
              } catch {
                // ignore
              }
            });
            if (fetchedPhotos.length > 0) {
              photos.splice(0, photos.length, ...fetchedPhotos);
            }
          }

          const reviews = (result.reviews || []).slice(0, 4).map((r) => ({
            author: r.author_name || 'Google Visitor',
            rating: r.rating || 5,
            text: r.text || '',
            time: r.relative_time_description || 'Recently',
          }));

          let isOpen = place.isOpen;
          try {
            if (result.opening_hours?.isOpen) {
              isOpen = result.opening_hours.isOpen();
            }
          } catch {
            // ignore
          }

          resolve({
            ...place,
            address: result.formatted_address || place.address,
            phoneNumber:
              result.formatted_phone_number ||
              result.international_phone_number ||
              place.phoneNumber,
            website: result.website || place.website,
            openingHours: result.opening_hours?.weekday_text || place.openingHours,
            isOpen,
            rating: result.rating ?? place.rating,
            userRatingsTotal:
              result.user_ratings_total ?? place.userRatingsTotal,
            priceLevel: result.price_level ?? place.priceLevel,
            photos,
            reviews: reviews.length > 0 ? reviews : place.reviews,
          });
        }
      );
    } catch {
      resolve(place);
    }
  });
}

/**
 * Retrieves curated places and computes dynamic distances and filters
 */
export function getCuratedPlaces(
  center: LocationCoords,
  filters: SearchFilters
): Place[] {
  let allPlaces: Place[] = INITIAL_MOCK_PLACES.map((p) => {
    const dist = calculateDistanceKm(
      center.lat,
      center.lng,
      p.location.lat,
      p.location.lng
    );
    return {
      ...p,
      distanceKm: dist,
      isFavorite: storageService.isFavorite(p.id),
      dataSource: 'curated',
    };
  });

  const closestDist = Math.min(...allPlaces.map((p) => p.distanceKm));
  if (closestDist > 60) {
    const dynamicLocal = generateLocalFallbackPlaces(
      center.lat,
      center.lng,
      filters.category
    ).map((p) => ({
      ...p,
      isFavorite: storageService.isFavorite(p.id),
      dataSource: 'curated' as const,
    }));
    allPlaces = [...dynamicLocal, ...allPlaces];
  }

  return applyFiltersAndSort(allPlaces, filters, true);
}

/**
 * Autocomplete service: Google Places Autocomplete -> Nominatim OSM -> Preset cities
 */
export async function getAutocompleteSuggestions(
  input: string
): Promise<AutocompleteSuggestion[]> {
  if (!input || input.trim().length < 2) return [];

  if (isGoogleMapsReady()) {
    try {
      const autocomplete = new google.maps.places.AutocompleteService();
      const res = await new Promise<
        google.maps.places.AutocompletePrediction[] | null
      >((resolve) => {
        autocomplete.getPlacePredictions(
          { input: input.trim(), types: ['geocode', 'establishment'] },
          (predictions, status) => {
            if (
              status === google.maps.places.PlacesServiceStatus.OK &&
              predictions
            ) {
              resolve(predictions);
            } else {
              resolve(null);
            }
          }
        );
      });

      if (res && res.length > 0) {
        return res.slice(0, 5).map((item) => ({
          description: item.description,
          placeId: item.place_id,
          mainText: item.structured_formatting?.main_text || item.description,
          secondaryText: item.structured_formatting?.secondary_text || '',
          source: 'google',
        }));
      }
    } catch (e) {
      console.warn('Google autocomplete failed, trying OpenStreetMap:', e);
    }
  }

  // Live OpenStreetMap Nominatim Autocomplete
  const osmSuggestions = await searchOsmAutocomplete(input);
  if (osmSuggestions.length > 0) {
    return osmSuggestions;
  }

  // Offline fallback matching against preset cities
  const query = input.toLowerCase();
  return PRESET_CITIES.filter((c) =>
    `${c.name} ${c.coords.name || ''}`.toLowerCase().includes(query)
  )
    .slice(0, 5)
    .map((city) => ({
      description: city.coords.name || city.name,
      placeId: `preset-${city.name.toLowerCase()}`,
      mainText: city.name,
      secondaryText: city.tagline,
      coords: city.coords,
      source: 'preset',
    }));
}

/**
 * Resolves a selected AutocompleteSuggestion to exact coordinates.
 */
export async function resolveAutocompleteSuggestion(
  suggestion: AutocompleteSuggestion
): Promise<LocationCoords | null> {
  if (suggestion.coords) {
    return suggestion.coords;
  }

  if (suggestion.source === 'google' && isGoogleMapsReady()) {
    const resolved = await new Promise<LocationCoords | null>((resolve) => {
      try {
        const service = new google.maps.places.PlacesService(
          getPlacesServiceContainer()
        );
        service.getDetails(
          {
            placeId: suggestion.placeId,
            fields: ['geometry', 'name', 'formatted_address'],
          },
          (result, status) => {
            if (
              status === google.maps.places.PlacesServiceStatus.OK &&
              result?.geometry?.location
            ) {
              resolve({
                lat: result.geometry.location.lat(),
                lng: result.geometry.location.lng(),
                name: result.name || suggestion.mainText,
                address: result.formatted_address || suggestion.description,
              });
            } else {
              resolve(null);
            }
          }
        );
      } catch {
        resolve(null);
      }
    });
    if (resolved) return resolved;
  }

  return geocodeLocation(suggestion.description);
}

/**
 * Geocodes a free-text location query using Google Geocoder -> Nominatim OSM -> Presets.
 */
export async function geocodeLocation(
  query: string
): Promise<LocationCoords | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const presetMatch = PRESET_CITIES.find(
    (c) =>
      c.name.toLowerCase() === trimmed.toLowerCase() ||
      trimmed.toLowerCase().includes(c.name.toLowerCase())
  );

  if (isGoogleMapsReady()) {
    try {
      const geocoder = new google.maps.Geocoder();
      const result = await geocoder.geocode({ address: trimmed });
      if (result.results && result.results.length > 0) {
        const first = result.results[0];
        return {
          lat: first.geometry.location.lat(),
          lng: first.geometry.location.lng(),
          name: first.formatted_address.split(',').slice(0, 2).join(', '),
          address: first.formatted_address,
        };
      }
    } catch (e) {
      console.warn('Google Geocoder failed, trying Nominatim:', e);
    }
  }

  const osmCoords = await geocodeLocationOsm(trimmed);
  if (osmCoords) return osmCoords;

  return presetMatch ? presetMatch.coords : null;
}

/**
 * Reverse geocodes GPS coordinates to a readable place name.
 */
export async function reverseGeocodeLocation(
  lat: number,
  lng: number
): Promise<string | null> {
  if (isGoogleMapsReady()) {
    try {
      const geocoder = new google.maps.Geocoder();
      const result = await geocoder.geocode({ location: { lat, lng } });
      if (result.results && result.results.length > 0) {
        return result.results[0].formatted_address
          .split(',')
          .slice(0, 2)
          .join(', ');
      }
    } catch {
      // fall through to OSM
    }
  }

  return reverseGeocodeOsm(lat, lng);
}

/**
 * Calculates directions: Google DirectionsService -> OSRM Live Routing -> Estimated fallback
 */
export async function calculateRouteDirections(
  origin: LocationCoords,
  destination: LocationCoords,
  destinationName: string,
  travelMode: 'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING' = 'DRIVING'
): Promise<RouteDirections> {
  if (isGoogleMapsReady()) {
    try {
      const directionsService = new google.maps.DirectionsService();
      const modeKey = travelMode as keyof typeof google.maps.TravelMode;
      const result = await directionsService.route({
        origin: new google.maps.LatLng(origin.lat, origin.lng),
        destination: new google.maps.LatLng(destination.lat, destination.lng),
        travelMode:
          google.maps.TravelMode[modeKey] || google.maps.TravelMode.DRIVING,
      });

      if (result.routes && result.routes.length > 0) {
        const leg = result.routes[0].legs[0];
        const steps = (leg.steps || []).map((s) => ({
          instructions: s.instructions.replace(/<[^>]*>/g, ''),
          distance: s.distance?.text || '',
          duration: s.duration?.text || '',
        }));

        const geometry: Array<[number, number]> = (
          result.routes[0].overview_path || []
        ).map((pt) => [pt.lat(), pt.lng()]);

        return {
          origin,
          destination,
          destinationName,
          distanceText: leg.distance?.text || '',
          durationText: leg.duration?.text || '',
          travelMode,
          steps,
          googleMapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}`,
          provider: 'google',
          geometry: geometry.length > 0 ? geometry : undefined,
        };
      }
    } catch (e) {
      console.warn('Google DirectionsService failed, trying OSRM:', e);
    }
  }

  // Live OpenStreetMap OSRM Routing
  const osmDirections = await calculateOsmDirections(
    origin,
    destination,
    destinationName,
    travelMode
  );
  if (osmDirections) {
    return osmDirections;
  }

  // Graceful offline estimation
  const distKm = calculateDistanceKm(
    origin.lat,
    origin.lng,
    destination.lat,
    destination.lng
  );
  let speedKmH = 35;
  if (travelMode === 'WALKING') speedKmH = 4.5;
  if (travelMode === 'BICYCLING') speedKmH = 15;
  if (travelMode === 'TRANSIT') speedKmH = 25;

  const hours = distKm / speedKmH;
  const minutes = Math.max(Math.round(hours * 60), 2);
  const durationText =
    minutes > 60
      ? `${Math.floor(minutes / 60)} hr ${minutes % 60} mins`
      : `${minutes} mins`;

  const distanceText =
    distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm.toFixed(1)} km`;

  return {
    origin,
    destination,
    destinationName,
    distanceText,
    durationText,
    travelMode,
    steps: [
      {
        instructions: `Head towards ${destinationName} along the main corridor`,
        distance: `${(distKm * 0.4).toFixed(1)} km`,
        duration: `${Math.round(minutes * 0.4)} mins`,
      },
      {
        instructions: 'Continue straight following local road signs',
        distance: `${(distKm * 0.4).toFixed(1)} km`,
        duration: `${Math.round(minutes * 0.4)} mins`,
      },
      {
        instructions: `Arrive at destination: ${destinationName} on the right`,
        distance: `${(distKm * 0.2).toFixed(1)} km`,
        duration: `${Math.round(minutes * 0.2)} mins`,
      },
    ],
    googleMapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}`,
    provider: 'curated',
  };
}
