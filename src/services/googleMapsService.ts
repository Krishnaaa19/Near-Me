import { Loader } from '@googlemaps/js-api-loader';
import { LocationCoords, Place, PlaceCategory, RouteDirections, SearchFilters, AutocompleteSuggestion } from '../types';
import { calculateDistanceKm } from '../utils/geoUtils';
import { INITIAL_MOCK_PLACES, generateLocalFallbackPlaces } from '../data/mockPlaces';
import { storageService } from './storageService';

let isGoogleLoaded = false;
let googleLoadingPromise: Promise<boolean> | null = null;
let currentApiKey = '';

export function getActiveApiKey(): string {
  // Check localStorage first (user-configured in UI), then env variable
  const userKey = storageService.getUserApiKey();
  if (userKey && userKey.trim().length > 10) {
    return userKey.trim();
  }
  const envKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (envKey && typeof envKey === 'string' && envKey.trim().length > 10 && !envKey.includes('your_google_maps_api_key')) {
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
    return false;
  }

  if (isGoogleLoaded && currentApiKey === apiKey && (window as any).google?.maps) {
    return true;
  }

  currentApiKey = apiKey;
  const loader = new Loader({
    apiKey: apiKey,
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
      console.warn('Google Maps API failed to load or key is invalid/unrestricted:', err);
      isGoogleLoaded = false;
      return false;
    });

  return googleLoadingPromise;
}

export function isGoogleMapsReady(): boolean {
  return isGoogleLoaded && !!(window as any).google?.maps;
}

/**
 * Mapping our 4 categories to Google Places API types & queries
 */
const CATEGORY_MAP: Record<
  PlaceCategory,
  { type: string; keyword: string; fallbackCuisine?: string }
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

/**
 * Searches for places near the given location
 */
export async function searchNearbyPlaces(
  center: LocationCoords,
  filters: SearchFilters,
  mapInstance?: google.maps.Map | null
): Promise<{ places: Place[]; isLiveGoogleData: boolean }> {
  const isReady = isGoogleMapsReady();

  if (isReady && mapInstance) {
    try {
      const livePlaces = await executeGoogleNearbySearch(center, filters, mapInstance);
      if (livePlaces.length > 0) {
        return { places: livePlaces, isLiveGoogleData: true };
      }
    } catch (e) {
      console.warn('Live Google Places search error, falling back to curated data:', e);
    }
  }

  // Graceful curated fallback data
  const fallbackPlaces = getCuratedPlaces(center, filters);
  return { places: fallbackPlaces, isLiveGoogleData: false };
}

/**
 * Queries Google Places API using PlacesService
 */
function executeGoogleNearbySearch(
  center: LocationCoords,
  filters: SearchFilters,
  mapInstance: google.maps.Map
): Promise<Place[]> {
  return new Promise((resolve, reject) => {
    const service = new google.maps.places.PlacesService(mapInstance);
    const location = new google.maps.LatLng(center.lat, center.lng);
    const radius = filters.radius || 5000;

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
        const flattened = grouped.flat();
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
    p.photos.slice(0, 3).forEach((ph) => {
      try {
        photos.push(ph.getUrl({ maxWidth: 800, maxHeight: 600 }));
      } catch (e) {
        // ignore
      }
    });
  }

  // Fallback photo if none provided by API
  if (photos.length === 0) {
    const defaultPhotos: Record<PlaceCategory, string> = {
      temple: 'https://images.unsplash.com/photo-1590076212472-a636368d408c?auto=format&fit=crop&w=800&q=80',
      restaurant: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
      hotel: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      cafe: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
    };
    photos.push(defaultPhotos[category]);
  }

  return {
    id: p.place_id || `place-${Math.random()}`,
    name: p.name || 'Unnamed Place',
    category,
    rating: p.rating || 4.2,
    userRatingsTotal: p.user_ratings_total || 120,
    address: p.vicinity || p.formatted_address || 'Address on Google Maps',
    location: { lat, lng },
    distanceKm: dist,
    isOpen: p.opening_hours ? p.opening_hours.isOpen() : undefined,
    priceLevel: p.price_level,
    photos,
    vicinity: p.vicinity,
    googleMapsUrl: p.place_id
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name || '')}&query_place_id=${p.place_id}`
      : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
    isFavorite: storageService.isFavorite(p.place_id || ''),
  };
}

/**
 * Retrieves curated places and computes dynamic distances and filters
 */
export function getCuratedPlaces(
  center: LocationCoords,
  filters: SearchFilters
): Place[] {
  // Compute distance for all mock items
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
    };
  });

  // If closest mock place is more than 60km away (e.g. user chose an unlisted city or GPS coordinates)
  const closestDist = Math.min(...allPlaces.map((p) => p.distanceKm));
  if (closestDist > 60) {
    const dynamicLocal = generateLocalFallbackPlaces(
      center.lat,
      center.lng,
      filters.category
    ).map((p) => ({
      ...p,
      isFavorite: storageService.isFavorite(p.id),
    }));
    allPlaces = [...dynamicLocal, ...allPlaces];
  }

  // Filter by category
  let filtered = allPlaces;
  if (filters.category !== 'all') {
    filtered = filtered.filter((p) => p.category === filters.category);
  }

  // Filter by radius (filters.radius is in meters)
  const maxRadiusKm = (filters.radius || 5000) / 1000;
  // If no places fall inside strict radius, keep the closest 12
  const withinRadius = filtered.filter((p) => p.distanceKm <= maxRadiusKm);
  if (withinRadius.length > 0) {
    filtered = withinRadius;
  } else {
    filtered = filtered.slice(0, 10);
  }

  // Filter by min rating
  if (filters.minRating > 0) {
    filtered = filtered.filter((p) => p.rating >= filters.minRating);
  }

  // Filter by openNow
  if (filters.openNow) {
    filtered = filtered.filter((p) => p.isOpen === true);
  }

  // Filter by priceLevel
  if (filters.priceLevel !== null) {
    filtered = filtered.filter((p) => p.priceLevel === filters.priceLevel);
  }

  // Filter by vegOnly
  if (filters.isVegOnly) {
    filtered = filtered.filter(
      (p) => p.category === 'restaurant' && p.isVegetarian === true
    );
  }

  // Sort
  if (filters.sortBy === 'nearest') {
    filtered.sort((a, b) => a.distanceKm - b.distanceKm);
  } else if (filters.sortBy === 'rating') {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (filters.sortBy === 'reviews') {
    filtered.sort((a, b) => b.userRatingsTotal - a.userRatingsTotal);
  } else {
    // Relevance (balance of rating and proximity)
    filtered.sort(
      (a, b) => b.rating / (a.distanceKm + 1) - a.rating / (b.distanceKm + 1)
    );
  }

  return filtered;
}

/**
 * Autocomplete service for location search
 */
export async function getAutocompleteSuggestions(
  input: string
): Promise<AutocompleteSuggestion[]> {
  if (!input || input.trim().length < 2) return [];

  if (isGoogleMapsReady()) {
    try {
      const autocomplete = new google.maps.places.AutocompleteService();
      const res = await new Promise<google.maps.places.AutocompletePrediction[] | null>(
        (resolve) => {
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
        }
      );

      if (res && res.length > 0) {
        return res.slice(0, 5).map((item) => ({
          description: item.description,
          placeId: item.place_id,
          mainText: item.structured_formatting?.main_text || item.description,
          secondaryText: item.structured_formatting?.secondary_text || '',
        }));
      }
    } catch (e) {
      console.warn('Google autocomplete failed:', e);
    }
  }

  // Fallback smart matching against cities and famous spots
  const query = input.toLowerCase();
  const presets = [
    { name: 'Hyderabad, Telangana, India', id: 'p-hyd', main: 'Hyderabad', sec: 'Telangana, India' },
    { name: 'Bengaluru, Karnataka, India', id: 'p-blr', main: 'Bengaluru', sec: 'Karnataka, India' },
    { name: 'Varanasi, Uttar Pradesh, India', id: 'p-vns', main: 'Varanasi', sec: 'Uttar Pradesh, India' },
    { name: 'Mumbai, Maharashtra, India', id: 'p-mum', main: 'Mumbai', sec: 'Maharashtra, India' },
    { name: 'New Delhi, Delhi, India', id: 'p-del', main: 'New Delhi', sec: 'Delhi, India' },
    { name: 'Jaipur, Rajasthan, India', id: 'p-jai', main: 'Jaipur', sec: 'Rajasthan, India' },
    { name: 'Chennai, Tamil Nadu, India', id: 'p-chn', main: 'Chennai', sec: 'Tamil Nadu, India' },
    { name: 'Kolkata, West Bengal, India', id: 'p-kol', main: 'Kolkata', sec: 'West Bengal, India' },
    { name: 'Birla Mandir, Hyderabad', id: 'p-birla', main: 'Birla Mandir', sec: 'Hyderabad, Telangana' },
    { name: 'Kashi Vishwanath Temple, Varanasi', id: 'p-kashi', main: 'Kashi Vishwanath', sec: 'Varanasi, Uttar Pradesh' },
    { name: 'ISKCON Temple, Bangalore', id: 'p-iskcon', main: 'ISKCON Temple', sec: 'Rajajinagar, Bengaluru' },
  ];

  return presets
    .filter((p) => p.name.toLowerCase().includes(query))
    .slice(0, 5)
    .map((item) => ({
      description: item.name,
      placeId: item.id,
      mainText: item.main,
      secondaryText: item.sec,
    }));
}

/**
 * Calculates directions between origin and destination
 */
export async function calculateRouteDirections(
  origin: LocationCoords,
  destination: LocationCoords,
  destinationName: string,
  travelMode: 'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING' = 'DRIVING'
): Promise<RouteDirections> {
  const isReady = isGoogleMapsReady();

  if (isReady) {
    try {
      const directionsService = new google.maps.DirectionsService();
      const modeKey = travelMode as keyof typeof google.maps.TravelMode;
      const result = await directionsService.route({
        origin: new google.maps.LatLng(origin.lat, origin.lng),
        destination: new google.maps.LatLng(destination.lat, destination.lng),
        travelMode: google.maps.TravelMode[modeKey] || google.maps.TravelMode.DRIVING,
      });

      if (result.routes && result.routes.length > 0) {
        const leg = result.routes[0].legs[0];
        const steps = (leg.steps || []).map((s) => ({
          instructions: s.instructions.replace(/<[^>]*>/g, ''), // strip html tags
          distance: s.distance?.text || '',
          duration: s.duration?.text || '',
        }));

        return {
          origin,
          destination,
          destinationName,
          distanceText: leg.distance?.text || '',
          durationText: leg.duration?.text || '',
          travelMode,
          steps,
          googleMapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}`,
        };
      }
    } catch (e) {
      console.warn('Google DirectionsService failed, using estimated route:', e);
    }
  }

  // Graceful simulation
  const distKm = calculateDistanceKm(origin.lat, origin.lng, destination.lat, destination.lng);
  let speedKmH = 35; // Driving
  if (travelMode === 'WALKING') speedKmH = 4.5;
  if (travelMode === 'BICYCLING') speedKmH = 15;
  if (travelMode === 'TRANSIT') speedKmH = 25;

  const hours = distKm / speedKmH;
  const minutes = Math.max(Math.round(hours * 60), 2);
  const durationText = minutes > 60 
    ? `${Math.floor(minutes / 60)} hr ${minutes % 60} mins` 
    : `${minutes} mins`;

  const distanceText = distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm.toFixed(1)} km`;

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
        instructions: `Continue straight following local road signs`,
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
  };
}
