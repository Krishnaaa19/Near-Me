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
  all: {
    id: 'all',
    label: 'All Mapped Places',
    shortLabel: 'All Places',
    subtitle: 'Amenities, parks, shops, transit, landmarks & more',
    emoji: '🌍',
    markerColor: '#4f46e5',
    badgeClass:
      'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300',
    activeRingClass:
      'ring-2 ring-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-500',
    hoverBorderClass: 'hover:border-indigo-400 dark:hover:border-indigo-600',
    osmTagPairs: [
      { key: 'amenity', value: 'restaurant' },
      { key: 'amenity', value: 'cafe' },
      { key: 'amenity', value: 'place_of_worship' },
      { key: 'amenity', value: 'hospital' },
      { key: 'amenity', value: 'pharmacy' },
      { key: 'amenity', value: 'bank' },
      { key: 'amenity', value: 'library' },
      { key: 'amenity', value: 'fuel' },
      { key: 'tourism', value: 'hotel' },
      { key: 'tourism', value: 'attraction' },
      { key: 'tourism', value: 'museum' },
      { key: 'leisure', value: 'park' },
      { key: 'shop', value: 'supermarket' },
      { key: 'shop', value: 'mall' },
      { key: 'railway', value: 'station' },
      { key: 'historic', value: 'monument' },
    ],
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
    osmTagPairs: [
      { key: 'amenity', value: 'restaurant' },
      { key: 'amenity', value: 'fast_food' },
      { key: 'amenity', value: 'food_court' },
    ],
  },
  cafe: {
    id: 'cafe',
    label: 'Cafes & Bakeries',
    shortLabel: 'Cafes',
    subtitle: 'Coffee shops, cafes, bakeries & ice cream',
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
      { key: 'shop', value: 'bakery' },
    ],
  },
  hotel: {
    id: 'hotel',
    label: 'Hotels & Stays',
    shortLabel: 'Hotels',
    subtitle: 'Hotels, hostels, guest houses & resorts',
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
      { key: 'tourism', value: 'resort' },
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
  park: {
    id: 'park',
    label: 'Parks & Nature',
    shortLabel: 'Parks',
    subtitle: 'Public parks, gardens, reserves & viewpoints',
    emoji: '🌳',
    markerColor: '#15803d',
    badgeClass:
      'bg-green-100 text-green-800 dark:bg-green-950/80 dark:text-green-300',
    activeRingClass:
      'ring-2 ring-green-600 bg-green-50/60 dark:bg-green-950/30 border-green-600',
    hoverBorderClass: 'hover:border-green-400 dark:hover:border-green-600',
    osmTagPairs: [
      { key: 'leisure', value: 'park' },
      { key: 'leisure', value: 'garden' },
      { key: 'leisure', value: 'nature_reserve' },
      { key: 'leisure', value: 'playground' },
      { key: 'natural', value: 'peak' },
    ],
  },
  transport: {
    id: 'transport',
    label: 'Transit & Fuel',
    shortLabel: 'Transit',
    subtitle: 'Metro/rail stations, bus hubs, fuel & EV charging',
    emoji: '🚉',
    markerColor: '#0284c7',
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300',
    activeRingClass:
      'ring-2 ring-sky-500 bg-sky-50/60 dark:bg-sky-950/30 border-sky-500',
    hoverBorderClass: 'hover:border-sky-400 dark:hover:border-sky-600',
    osmTagPairs: [
      { key: 'railway', value: 'station' },
      { key: 'railway', value: 'subway_entrance' },
      { key: 'amenity', value: 'bus_station' },
      { key: 'amenity', value: 'fuel' },
      { key: 'amenity', value: 'charging_station' },
      { key: 'amenity', value: 'parking' },
      { key: 'aeroway', value: 'aerodrome' },
    ],
  },
  hospital: {
    id: 'hospital',
    label: 'Hospitals & Clinics',
    shortLabel: 'Hospitals',
    subtitle: 'Hospitals, clinics, doctors & dentists',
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
      { key: 'amenity', value: 'dentist' },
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
    markerColor: '#4338ca',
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
    label: 'Shopping & Markets',
    shortLabel: 'Shopping',
    subtitle: 'Supermarkets, malls, markets & convenience',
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
      { key: 'shop', value: 'department_store' },
      { key: 'amenity', value: 'marketplace' },
    ],
  },
  civic: {
    id: 'civic',
    label: 'Education & Civic',
    shortLabel: 'Civic',
    subtitle: 'Universities, schools, libraries, police & post',
    emoji: '🏛️',
    markerColor: '#475569',
    badgeClass:
      'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    activeRingClass:
      'ring-2 ring-slate-600 bg-slate-100/80 dark:bg-slate-800/60 border-slate-600',
    hoverBorderClass: 'hover:border-slate-400 dark:hover:border-slate-600',
    osmTagPairs: [
      { key: 'amenity', value: 'university' },
      { key: 'amenity', value: 'college' },
      { key: 'amenity', value: 'school' },
      { key: 'amenity', value: 'library' },
      { key: 'amenity', value: 'police' },
      { key: 'amenity', value: 'post_office' },
      { key: 'amenity', value: 'townhall' },
    ],
  },
  attraction: {
    id: 'attraction',
    label: 'Attractions & Culture',
    shortLabel: 'Attractions',
    subtitle: 'Monuments, museums, viewpoints & theatres',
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
      { key: 'historic', value: 'monument' },
      { key: 'historic', value: 'castle' },
      { key: 'amenity', value: 'cinema' },
      { key: 'amenity', value: 'theatre' },
    ],
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORY_CONFIG);
