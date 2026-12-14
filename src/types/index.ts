export type PlaceCategory =
  | 'restaurant'
  | 'cafe'
  | 'hotel'
  | 'temple'
  | 'hospital'
  | 'pharmacy'
  | 'atm_bank'
  | 'shopping'
  | 'attraction';

export type OsmElementType = 'node' | 'way' | 'relation';

export interface LocationCoords {
  lat: number;
  lng: number;
  accuracy?: number; // GPS accuracy in meters when obtained from Geolocation API
  address?: string;
  name?: string;
  isUserGps?: boolean;
}

export interface Place {
  id: string;
  osmType: OsmElementType;
  osmId: number;
  osmUrl: string;
  name: string;
  hasOfficialName: boolean;
  category: PlaceCategory;
  subCategory?: string;
  religion?: string;
  address?: string;
  location: LocationCoords;
  distanceKm: number; // computed from active reference center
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
  vegOnly: boolean;
  wheelchairOnly: boolean;
  open24x7Only: boolean;
  hasContactOnly: boolean;
  hinduTemplesOnly: boolean;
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

export interface AutocompleteSuggestion {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
  coords: LocationCoords;
  categoryHint?: string;
}

export interface GeolocationStatus {
  state: 'idle' | 'locating' | 'granted' | 'error';
  errorMessage?: string;
}
