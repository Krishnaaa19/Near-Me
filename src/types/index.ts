export type PlaceCategory = 'temple' | 'restaurant' | 'hotel' | 'cafe';

export interface LocationCoords {
  lat: number;
  lng: number;
  address?: string;
  name?: string;
}

export interface PlaceReview {
  author: string;
  rating: number;
  text: string;
  time: string;
  avatar?: string;
}

export type DataProvider = 'google' | 'osm' | 'curated';

export interface Place {
  id: string;
  name: string;
  category: PlaceCategory;
  rating: number;
  userRatingsTotal: number;
  address: string;
  location: LocationCoords;
  distanceKm: number; // dynamically computed
  isOpen?: boolean;
  priceLevel?: number; // 1 to 4
  photos: string[];
  vicinity?: string;
  phoneNumber?: string;
  website?: string;
  openingHours?: string[];
  reviews?: PlaceReview[];
  cuisineType?: string; // For restaurants
  isVegetarian?: boolean; // For restaurants
  amenities?: string[]; // E.g., "Free Wi-Fi", "Parking", "AC", "Darshan Queue"
  googleMapsUrl: string;
  isFavorite?: boolean;
  dataSource?: DataProvider;
  placeId?: string;
}

export interface SearchFilters {
  category: PlaceCategory | 'all';
  radius: number; // in meters, e.g. 1000, 2000, 5000, 10000, 20000
  minRating: number; // 0, 3.5, 4.0, 4.5
  openNow: boolean;
  priceLevel: number | null; // 1, 2, 3, 4 or null
  cuisine: string | 'all';
  isVegOnly: boolean;
  sortBy: 'nearest' | 'rating' | 'reviews' | 'relevance';
}

export type ActiveNavTab = 'home' | 'explore' | 'map' | 'favorites' | 'about';

export interface RouteDirections {
  origin: LocationCoords;
  destination: LocationCoords;
  destinationName: string;
  distanceText: string;
  durationText: string;
  travelMode: 'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING';
  steps: Array<{
    instructions: string;
    distance: string;
    duration: string;
  }>;
  googleMapsUrl: string;
  provider?: DataProvider;
  geometry?: Array<[number, number]>;
}

export interface AutocompleteSuggestion {
  description: string;
  placeId: string;
  mainText: string;
  secondaryText: string;
  coords?: LocationCoords;
  source?: 'google' | 'osm' | 'preset';
}
