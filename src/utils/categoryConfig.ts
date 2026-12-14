import { PlaceCategory } from '../types';

export interface CategoryMeta {
  id: PlaceCategory;
  label: string;
  shortLabel: string;
  subtitle: string;
  emoji: string;
  markerColor: string;
  badgeClass: string;
  activeRingClass: string;
  hoverBorderClass: string;
}

export const CATEGORY_CONFIG: Record<PlaceCategory, CategoryMeta> = {
  cafe: {
    id: 'cafe',
    label: 'Cafes',
    shortLabel: 'Cafes',
    subtitle: 'Coffee houses & cafes (amenity=cafe)',
    emoji: '☕',
    markerColor: '#16a34a',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300',
    activeRingClass:
      'ring-2 ring-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-500',
    hoverBorderClass: 'hover:border-emerald-400 dark:hover:border-emerald-600',
  },
  restaurant: {
    id: 'restaurant',
    label: 'Restaurants',
    shortLabel: 'Restaurants',
    subtitle: 'Restaurants, fast food & food courts',
    emoji: '🍽️',
    markerColor: '#dc2626',
    badgeClass:
      'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300',
    activeRingClass:
      'ring-2 ring-rose-500 bg-rose-50/60 dark:bg-rose-950/30 border-rose-500',
    hoverBorderClass: 'hover:border-rose-400 dark:hover:border-rose-600',
  },
  hotel: {
    id: 'hotel',
    label: 'Stays & Hotels',
    shortLabel: 'Stays & Hotels',
    subtitle: 'Hotels, hostels, guest houses, motels & stays',
    emoji: '🏨',
    markerColor: '#2563eb',
    badgeClass:
      'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300',
    activeRingClass:
      'ring-2 ring-blue-500 bg-blue-50/60 dark:bg-blue-950/30 border-blue-500',
    hoverBorderClass: 'hover:border-blue-400 dark:hover:border-blue-600',
  },
  temple: {
    id: 'temple',
    label: 'Temples',
    shortLabel: 'Temples',
    subtitle: 'Hindu temples & mandirs',
    emoji: '🛕',
    markerColor: '#ea580c',
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
    activeRingClass:
      'ring-2 ring-amber-500 bg-amber-50/60 dark:bg-amber-950/30 border-amber-500',
    hoverBorderClass: 'hover:border-amber-400 dark:hover:border-amber-600',
  },
  park: {
    id: 'park',
    label: 'Parks',
    shortLabel: 'Parks',
    subtitle: 'Public parks, gardens & nature reserves',
    emoji: '🌳',
    markerColor: '#15803d',
    badgeClass:
      'bg-green-100 text-green-800 dark:bg-green-950/80 dark:text-green-300',
    activeRingClass:
      'ring-2 ring-green-600 bg-green-50/60 dark:bg-green-950/30 border-green-600',
    hoverBorderClass: 'hover:border-green-400 dark:hover:border-green-600',
  },
  shopping_mall: {
    id: 'shopping_mall',
    label: 'Shopping Malls',
    shortLabel: 'Shopping Malls',
    subtitle: 'Shopping malls & shopping centres',
    emoji: '🛍️',
    markerColor: '#9333ea',
    badgeClass:
      'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300',
    activeRingClass:
      'ring-2 ring-purple-500 bg-purple-50/60 dark:bg-purple-950/30 border-purple-500',
    hoverBorderClass: 'hover:border-purple-400 dark:hover:border-purple-600',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = [
  CATEGORY_CONFIG.cafe,
  CATEGORY_CONFIG.restaurant,
  CATEGORY_CONFIG.hotel,
  CATEGORY_CONFIG.temple,
  CATEGORY_CONFIG.park,
  CATEGORY_CONFIG.shopping_mall,
];
