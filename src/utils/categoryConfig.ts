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
  osmTagPairs: Array<{ key: string; value: string }>;
}

export const CATEGORY_CONFIG: Record<PlaceCategory, CategoryMeta> = {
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
    osmTagPairs: [
      { key: 'amenity', value: 'restaurant' },
      { key: 'amenity', value: 'fast_food' },
      { key: 'amenity', value: 'food_court' },
    ],
  },
  cafe: {
    id: 'cafe',
    label: 'Cafes',
    shortLabel: 'Cafes',
    subtitle: 'Coffee shops, cafes & ice cream spots',
    emoji: '☕',
    markerColor: '#16a34a',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300',
    activeRingClass:
      'ring-2 ring-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-500',
    hoverBorderClass: 'hover:border-emerald-400 dark:hover:border-emerald-600',
    osmTagPairs: [
      { key: 'amenity', value: 'cafe' },
      { key: 'amenity', value: 'ice_cream' },
    ],
  },
  hotel: {
    id: 'hotel',
    label: 'Hotels & Stays',
    shortLabel: 'Hotels',
    subtitle: 'Hotels, hostels, guest houses & motels',
    emoji: '🏨',
    markerColor: '#2563eb',
    badgeClass:
      'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300',
    activeRingClass:
      'ring-2 ring-blue-500 bg-blue-50/60 dark:bg-blue-950/30 border-blue-500',
    hoverBorderClass: 'hover:border-blue-400 dark:hover:border-blue-600',
    osmTagPairs: [
      { key: 'tourism', value: 'hotel' },
      { key: 'tourism', value: 'hostel' },
      { key: 'tourism', value: 'guest_house' },
      { key: 'tourism', value: 'motel' },
    ],
  },
  temple: {
    id: 'temple',
    label: 'Temples & Worship',
    shortLabel: 'Worship',
    subtitle: 'Temples, shrines & places of worship',
    emoji: '🛕',
    markerColor: '#ea580c',
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
    activeRingClass:
      'ring-2 ring-amber-500 bg-amber-50/60 dark:bg-amber-950/30 border-amber-500',
    hoverBorderClass: 'hover:border-amber-400 dark:hover:border-amber-600',
    osmTagPairs: [
      { key: 'amenity', value: 'place_of_worship' },
      { key: 'tourism', value: 'place_of_worship' },
    ],
  },
  hospital: {
    id: 'hospital',
    label: 'Hospitals & Clinics',
    shortLabel: 'Hospitals',
    subtitle: 'Hospitals, clinics & doctors',
    emoji: '🏥',
    markerColor: '#e11d48',
    badgeClass:
      'bg-pink-100 text-pink-800 dark:bg-pink-950/80 dark:text-pink-300',
    activeRingClass:
      'ring-2 ring-pink-500 bg-pink-50/60 dark:bg-pink-950/30 border-pink-500',
    hoverBorderClass: 'hover:border-pink-400 dark:hover:border-pink-600',
    osmTagPairs: [
      { key: 'amenity', value: 'hospital' },
      { key: 'amenity', value: 'clinic' },
      { key: 'amenity', value: 'doctors' },
    ],
  },
  pharmacy: {
    id: 'pharmacy',
    label: 'Pharmacies',
    shortLabel: 'Pharmacies',
    subtitle: 'Pharmacies & medical dispensaries',
    emoji: '💊',
    markerColor: '#0d9488',
    badgeClass:
      'bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300',
    activeRingClass:
      'ring-2 ring-teal-500 bg-teal-50/60 dark:bg-teal-950/30 border-teal-500',
    hoverBorderClass: 'hover:border-teal-400 dark:hover:border-teal-600',
    osmTagPairs: [{ key: 'amenity', value: 'pharmacy' }],
  },
  atm_bank: {
    id: 'atm_bank',
    label: 'ATMs & Banks',
    shortLabel: 'ATMs & Banks',
    subtitle: 'ATMs and bank branches',
    emoji: '🏦',
    markerColor: '#4f46e5',
    badgeClass:
      'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300',
    activeRingClass:
      'ring-2 ring-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-500',
    hoverBorderClass: 'hover:border-indigo-400 dark:hover:border-indigo-600',
    osmTagPairs: [
      { key: 'amenity', value: 'atm' },
      { key: 'amenity', value: 'bank' },
    ],
  },
  shopping: {
    id: 'shopping',
    label: 'Shopping',
    shortLabel: 'Shopping',
    subtitle: 'Supermarkets, malls & convenience stores',
    emoji: '🛍️',
    markerColor: '#9333ea',
    badgeClass:
      'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300',
    activeRingClass:
      'ring-2 ring-purple-500 bg-purple-50/60 dark:bg-purple-950/30 border-purple-500',
    hoverBorderClass: 'hover:border-purple-400 dark:hover:border-purple-600',
    osmTagPairs: [
      { key: 'shop', value: 'supermarket' },
      { key: 'shop', value: 'mall' },
      { key: 'shop', value: 'convenience' },
    ],
  },
  attraction: {
    id: 'attraction',
    label: 'Tourist Attractions',
    shortLabel: 'Attractions',
    subtitle: 'Attractions, museums & scenic viewpoints',
    emoji: '🧭',
    markerColor: '#d97706',
    badgeClass:
      'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/80 dark:text-yellow-300',
    activeRingClass:
      'ring-2 ring-yellow-500 bg-yellow-50/60 dark:bg-yellow-950/30 border-yellow-500',
    hoverBorderClass: 'hover:border-yellow-400 dark:hover:border-yellow-600',
    osmTagPairs: [
      { key: 'tourism', value: 'attraction' },
      { key: 'tourism', value: 'museum' },
      { key: 'tourism', value: 'viewpoint' },
    ],
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORY_CONFIG);

