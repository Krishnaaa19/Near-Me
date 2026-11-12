import { LocationCoords, PlaceCategory } from '../types';

/**
 * Calculates the great circle distance between two points in kilometers using Haversine formula
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10; // Round to 1 decimal place
}

/**
 * Formats a distance in km to a readable human string (e.g. "450 m" or "3.2 km")
 */
export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

/**
 * Formats Google Places price level (1-4)
 */
export function formatPriceLevel(level?: number): string {
  if (!level || level < 1) return '';
  return '$'.repeat(Math.min(Math.max(level, 1), 4));
}

/**
 * Generates an official Google Maps search/directions URL for a place
 */
export function getGoogleMapsUrl(name: string, location: LocationCoords, placeId?: string): string {
  if (placeId) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}&query_place_id=${placeId}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`;
}

/**
 * Generates direct turn-by-turn navigation URL
 */
export function getGoogleDirectionsUrl(origin: LocationCoords, destination: LocationCoords, destName: string): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&destination_place_id=${encodeURIComponent(destName)}`;
}

export interface ParsedSmartQuery {
  category?: PlaceCategory;
  radiusMeters?: number;
  locationQuery?: string;
  isNearMe: boolean;
  cleanKeywords: string;
}

/**
 * Parses smart natural language search queries such as:
 * - "Temples near me"
 * - "Best restaurants nearby"
 * - "Hotels near my location"
 * - "Cafes within 5 km"
 * - "Restaurants near Hyderabad Railway Station"
 */
export function parseSmartSearch(query: string): ParsedSmartQuery {
  const normalized = query.trim().toLowerCase();
  let category: PlaceCategory | undefined = undefined;
  let radiusMeters: number | undefined = undefined;
  let isNearMe = false;
  let locationQuery = '';

  // Detect category keywords
  if (/\b(temple|temples|mandir|gurudwara|church|mosque|shrine|worship)\b/.test(normalized)) {
    category = 'temple';
  } else if (/\b(restaurant|restaurants|food|dining|eatery|biryani|dhaba|bhojanalaya|bistro)\b/.test(normalized)) {
    category = 'restaurant';
  } else if (/\b(hotel|hotels|stay|stays|lodge|lodges|resort|resorts|inn|guest house|accommodation)\b/.test(normalized)) {
    category = 'hotel';
  } else if (/\b(cafe|cafes|coffee|bakery|espresso|tea|chai)\b/.test(normalized)) {
    category = 'cafe';
  }

  // Detect "near me" or "nearby"
  if (/\b(near me|nearby|near my location|around me|close to me|here)\b/.test(normalized)) {
    isNearMe = true;
  }

  // Detect radius patterns like "within 5 km", "5km", "10 km", "1 km", "20km"
  const radiusMatch = normalized.match(/within\s*(\d+)\s*km|(\d+)\s*km/);
  if (radiusMatch) {
    const km = parseInt(radiusMatch[1] || radiusMatch[2], 10);
    if (!isNaN(km)) {
      radiusMeters = km * 1000;
    }
  }

  // Detect location target like "near Hyderabad Railway Station"
  const nearLocationMatch = normalized.match(/near\s+(?!me\b|my location\b)(.+)/);
  if (nearLocationMatch && nearLocationMatch[1]) {
    locationQuery = nearLocationMatch[1].trim();
  }

  return {
    category,
    radiusMeters,
    locationQuery: locationQuery || undefined,
    isNearMe,
    cleanKeywords: query.trim(),
  };
}

export interface PresetCity {
  name: string;
  coords: LocationCoords;
  tagline: string;
}

export const PRESET_CITIES: PresetCity[] = [
  {
    name: 'Hyderabad',
    coords: { lat: 17.385044, lng: 78.486671, name: 'Hyderabad, Telangana' },
    tagline: 'City of Pearls & Biryani',
  },
  {
    name: 'Bengaluru',
    coords: { lat: 12.9715987, lng: 77.5945627, name: 'Bengaluru, Karnataka' },
    tagline: 'Silicon Valley of India',
  },
  {
    name: 'Varanasi',
    coords: { lat: 25.3176452, lng: 82.9739144, name: 'Varanasi, Uttar Pradesh' },
    tagline: 'Spiritual Capital & Ancient Ghats',
  },
  {
    name: 'Mumbai',
    coords: { lat: 19.0759837, lng: 72.8776559, name: 'Mumbai, Maharashtra' },
    tagline: 'City of Dreams & Marine Drive',
  },
  {
    name: 'Delhi',
    coords: { lat: 28.6139391, lng: 77.2090212, name: 'New Delhi, Delhi' },
    tagline: 'Historic Capital & Cuisine',
  },
  {
    name: 'Jaipur',
    coords: { lat: 26.9124336, lng: 75.7872709, name: 'Jaipur, Rajasthan' },
    tagline: 'The Royal Pink City',
  },
  {
    name: 'Chennai',
    coords: { lat: 13.0826802, lng: 80.2707184, name: 'Chennai, Tamil Nadu' },
    tagline: 'Cultural Hub & Shore Temples',
  },
  {
    name: 'Kolkata',
    coords: { lat: 22.572646, lng: 88.363895, name: 'Kolkata, West Bengal' },
    tagline: 'City of Joy & Heritage',
  },
  {
    name: 'New York',
    coords: { lat: 40.712776, lng: -74.005974, name: 'New York, NY, USA' },
    tagline: 'The Big Apple',
  },
  {
    name: 'London',
    coords: { lat: 51.507351, lng: -0.127758, name: 'London, UK' },
    tagline: 'The Historic Capital',
  }
];
