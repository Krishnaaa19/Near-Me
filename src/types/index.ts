export type PlaceCategory =
  | 'all'
  | 'restaurant'
  | 'cafe'
  | 'hotel'
  | 'temple'
  | 'hospital'
  | 'pharmacy'
  | 'atm_bank'
  | 'shopping'
  | 'park'
  | 'transport'
  | 'civic'
  | 'attraction';

export type OsmElementType = 'node' | 'way' | 'relation';

export type DataSourceId = 'overpass' | 'wikipedia' | 'nominatim';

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
  source: DataSourceId;
  osmType?: OsmElementType;
  osmId?: number;
  sourceUrl: string; // OpenStreetMap object URL or Wikipedia article URL
  osmUrl?: string;
  wikipediaTag?: string; // e.g. "en:Charminar"
  wikipediaUrl?: string;
  summary?: string;
  thumbnailUrl?: string;
  name: string;
  hasOfficialName: boolean;
  category: PlaceCategory;
  subCategory?: string;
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
  keyword: string; // optional POI keyword filter/query
  includeWikipedia: boolean;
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

export interface DiscoveryResult {
  places: Place[];
  sourceCounts: {
    overpass: number;
    wikipedia: number;
  };
  warnings: string[];
}
