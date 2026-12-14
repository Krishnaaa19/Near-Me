import { LocationCoords, OsmElementType, PlaceCategory, TravelMode } from '../types';

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function getOsmObjectUrl(osmType: OsmElementType, osmId: number): string {
  return `https://www.openstreetmap.org/${osmType}/${osmId}`;
}

export function getOsmDirectionsUrl(
  origin: LocationCoords,
  destination: LocationCoords,
  mode: TravelMode = 'DRIVING'
): string {
  const engine =
    mode === 'WALKING'
      ? 'fossgis_osrm_foot'
      : mode === 'BICYCLING'
      ? 'fossgis_osrm_bike'
      : 'fossgis_osrm_car';
  return `https://www.openstreetmap.org/directions?engine=${engine}&route=${origin.lat.toFixed(6)}%2C${origin.lng.toFixed(6)}%3B${destination.lat.toFixed(6)}%2C${destination.lng.toFixed(6)}`;
}

export interface ParsedSmartQuery {
  category?: PlaceCategory;
  radiusMeters?: number;
  locationQuery?: string;
  poiKeyword?: string;
  isNearMe: boolean;
  cleanKeywords: string;
}

export function parseSmartSearch(query: string): ParsedSmartQuery {
  const normalized = query.trim().toLowerCase();
  let category: PlaceCategory | undefined;
  let radiusMeters: number | undefined;
  let isNearMe = false;
  let locationQuery = '';

  if (/\b(restaurant|restaurants|food|dining|eatery|biryani|dhaba|fast food)\b/.test(normalized)) {
    category = 'restaurant';
  } else if (/\b(cafe|cafes|coffee|bakery|ice cream|tea|chai|espresso)\b/.test(normalized)) {
    category = 'cafe';
  } else if (/\b(hotel|hotels|hostel|hostels|guest house|motel|resort|stay|stays|lodge)\b/.test(normalized)) {
    category = 'hotel';
  } else if (/\b(temple|temples|mandir|church|mosque|gurudwara|shrine|worship)\b/.test(normalized)) {
    category = 'temple';
  } else if (/\b(park|parks|garden|gardens|nature|reserve|playground|trail)\b/.test(normalized)) {
    category = 'park';
  } else if (/\b(metro|station|railway|bus|transit|fuel|petrol|gas|ev|charging|parking|airport)\b/.test(normalized)) {
    category = 'transport';
  } else if (/\b(hospital|hospitals|clinic|clinics|doctor|doctors|dentist|medical)\b/.test(normalized)) {
    category = 'hospital';
  } else if (/\b(pharmacy|pharmacies|chemist|drugstore|medicine)\b/.test(normalized)) {
    category = 'pharmacy';
  } else if (/\b(atm|atms|bank|banks|cash)\b/.test(normalized)) {
    category = 'atm_bank';
  } else if (/\b(shop|shopping|supermarket|mall|market|convenience|grocery|store)\b/.test(normalized)) {
    category = 'shopping';
  } else if (/\b(school|college|university|library|police|post office|civic)\b/.test(normalized)) {
    category = 'civic';
  } else if (/\b(attraction|attractions|museum|museums|viewpoint|monument|castle|cinema|theatre|tourist)\b/.test(normalized)) {
    category = 'attraction';
  }

  if (/\b(near me|nearby|near my location|around me|close to me|current location)\b/.test(normalized)) {
    isNearMe = true;
  }

  const radiusMatch = normalized.match(/(?:within\s*)?(\d+)\s*km/);
  if (radiusMatch) {
    const km = parseInt(radiusMatch[1], 10);
    if (!isNaN(km)) {
      if (km <= 1) radiusMeters = 1000;
      else if (km <= 3) radiusMeters = 3000;
      else if (km <= 5) radiusMeters = 5000;
      else radiusMeters = 10000;
    }
  }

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
    tagline: 'City of Pearls & Heritage',
  },
  {
    name: 'Bengaluru',
    coords: { lat: 12.971599, lng: 77.594563, name: 'Bengaluru, Karnataka' },
    tagline: 'Garden City & Tech Hub',
  },
  {
    name: 'Varanasi',
    coords: { lat: 25.317645, lng: 82.973914, name: 'Varanasi, Uttar Pradesh' },
    tagline: 'Ancient Ghats & Temples',
  },
  {
    name: 'Mumbai',
    coords: { lat: 19.075984, lng: 72.877656, name: 'Mumbai, Maharashtra' },
    tagline: 'Marine Drive & Financial Capital',
  },
  {
    name: 'New Delhi',
    coords: { lat: 28.613939, lng: 77.209021, name: 'New Delhi, Delhi' },
    tagline: 'Historic Capital & Landmarks',
  },
  {
    name: 'Jaipur',
    coords: { lat: 26.912434, lng: 75.787271, name: 'Jaipur, Rajasthan' },
    tagline: 'The Pink City',
  },
  {
    name: 'Chennai',
    coords: { lat: 13.08268, lng: 80.270718, name: 'Chennai, Tamil Nadu' },
    tagline: 'Cultural Hub & Marina Coast',
  },
  {
    name: 'London',
    coords: { lat: 51.507351, lng: -0.127758, name: 'London, UK' },
    tagline: 'Historic Thames Metropolis',
  },
];
