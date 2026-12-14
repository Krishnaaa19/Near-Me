import { ALLOWED_CATEGORIES, Place, PlaceCategory } from '../types';

const FAVORITES_KEY = 'nearme_osm_favorites_v2';
const RECENT_SEARCHES_KEY = 'nearme_recent_searches_v1';
const THEME_KEY = 'nearme_theme_v1';

function isAllowedCategory(cat: unknown): cat is PlaceCategory {
  return typeof cat === 'string' && (ALLOWED_CATEGORIES as readonly string[]).includes(cat);
}

export const storageService = {
  getFavorites(): Place[] {
    try {
      const data = localStorage.getItem(FAVORITES_KEY);
      if (!data) return [];
      const parsed = JSON.parse(data) as Place[];
      return Array.isArray(parsed)
        ? parsed.filter((item) => isAllowedCategory(item?.category))
        : [];
    } catch (e) {
      console.error('Failed to load favorites', e);
      return [];
    }
  },

  isFavorite(placeId: string): boolean {
    return this.getFavorites().some((item) => item.id === placeId);
  },

  toggleFavorite(place: Place): boolean {
    const list = this.getFavorites();
    const index = list.findIndex((item) => item.id === place.id);
    let isNowFavorite = false;

    if (index >= 0) {
      list.splice(index, 1);
      isNowFavorite = false;
    } else {
      list.unshift({ ...place, isFavorite: true });
      isNowFavorite = true;
    }

    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('Failed to save favorites', e);
    }

    return isNowFavorite;
  },

  removeFavorite(placeId: string): void {
    const list = this.getFavorites().filter((item) => item.id !== placeId);
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('Failed to update favorites', e);
    }
  },

  clearAllFavorites(): void {
    localStorage.removeItem(FAVORITES_KEY);
  },

  getRecentSearches(): string[] {
    try {
      const data = localStorage.getItem(RECENT_SEARCHES_KEY);
      return data ? (JSON.parse(data) as string[]) : [];
    } catch {
      return [];
    }
  },

  addRecentSearch(term: string): void {
    if (!term || !term.trim()) return;
    const clean = term.trim();
    let searches = this.getRecentSearches().filter(
      (s) => s.toLowerCase() !== clean.toLowerCase()
    );
    searches.unshift(clean);
    if (searches.length > 8) searches = searches.slice(0, 8);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches));
    } catch (e) {
      console.error(e);
    }
  },

  clearRecentSearches(): void {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  },

  getTheme(): 'light' | 'dark' {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  },

  setTheme(theme: 'light' | 'dark'): void {
    localStorage.setItem(THEME_KEY, theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },
};
