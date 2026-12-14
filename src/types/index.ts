export type PlaceCategory =
  | 'cafe'
  | 'restaurant'
  | 'hotel'
  | 'temple'
  | 'park'
  | 'shopping_mall';

export const ALLOWED_CATEGORIES: readonly PlaceCategory[] = [
  'cafe',
  'restaurant',
  'hotel',
  'temple',
  'park',
  'shopping_mall',
] as const;

export type OsmElementType = 'node' | 'way' | 'relation';

export interface MapBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface LocationCoords {
  lat: number;
  lng: number;
  accuracy?: number; // GPS accuracy in meters from Browser Geolocation API
  address?: string;
  name?: string;
  isUserGps?: boolean;
}

export interface Place {
  id: string;
  osmType: OsmElementType;
  osmId: number;
  osmUrl: string;
  dataSource?: 'overpass' | 'photon';
  imageUrl?: string;
  wikimediaCommonsTag?: string;
  wikipediaTag?: string;
  wikidataTag?: string;
  name: string;
  hasOfficialName: boolean;
  category: PlaceCategory;
  subCategory?: string; // e.g. Cafe, Restaurant, Fast Food, Hotel, Guest House, Hindu Temple, Park, Shopping Mall
  religion?: string;
  address?: string;
  location: LocationCoords;
  distanceKm: number;
  phoneNumber?: string;
  website?: string;
  openingHours?: string;
  is24x7?: boolean;
  cuisineType?: string;
  isVegetarian?: boolean;
  wheelchairAccessible?: boolean;
  operator?: string;
  amenities: string[];
  isFavorite?: boolean;
}

export interface SearchFilters {
  category: PlaceCategory;
  radius: number; // in meters: 1000, 3000, 5000, 10000
  keyword: string;
  vegOnly: boolean;
  wheelchairOnly: boolean;
  open24x7Only: boolean;
  hasContactOnly: boolean;
  sortBy: 'nearest' | 'name' | 'completeness';
}

export type ActiveNavTab = 'home' | 'explore' | 'map' | 'favorites' | 'about';

export type TravelMode = 'DRIVING' | 'WALKING' | 'BICYCLING';

export interface RouteDirections {
  origin: LocationCoords;
  destination: LocationCoords;
  destinationName: string;
  distanceText: string;
  durationText: string;
  travelMode: TravelMode;
  steps: Array<{
    instructions: string;
    distance: string;
    duration: string;
  }>;
  osmDirectionsUrl: string;
  geometry: Array<[number, number]>;
}

export interface AddressSuggestion {
  id: string;
  description: string;
  mainText: string;
  secondaryText: string;
  coords: LocationCoords;
  sourceLabel?: string;
}

export interface GeolocationStatus {
  state: 'idle' | 'locating' | 'granted' | 'error';
  errorMessage?: string;
}
