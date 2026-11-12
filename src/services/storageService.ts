import { Place } from '../types';

const FAVORITES_KEY = 'nearme_favorites_v1';
const RECENT_SEARCHES_KEY = 'nearme_recent_searches_v1';
const THEME_KEY = 'nearme_theme_v1';
const USER_API_KEY = 'nearme_custom_api_key_v1';

export const storageService = {
  // Favorites
  getFavorites(): Place[] {
    try {
      const data = localStorage.getItem(FAVORITES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to load favorites', e);
      return [];
    }
  },

  isFavorite(placeId: string): boolean {
    const list = this.getFavorites();
    return list.some(item => item.id === placeId);
  },

  toggleFavorite(place: Place): boolean {
    const list = this.getFavorites();
    const index = list.findIndex(item => item.id === place.id);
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
    const list = this.getFavorites().filter(item => item.id !== placeId);
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('Failed to update favorites', e);
    }
  },

  clearAllFavorites(): void {
    localStorage.removeItem(FAVORITES_KEY);
  },

  // Recent Searches
  getRecentSearches(): string[] {
    try {
      const data = localStorage.getItem(RECENT_SEARCHES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  addRecentSearch(term: string): void {
    if (!term || !term.trim()) return;
    const clean = term.trim();
    let searches = this.getRecentSearches().filter(s => s.toLowerCase() !== clean.toLowerCase());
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

  // Dark Mode Theme
  getTheme(): 'light' | 'dark' {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    // Default to system preference or light
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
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

  // User Provided API Key
  getUserApiKey(): string {
    return localStorage.getItem(USER_API_KEY) || '';
  },

  setUserApiKey(key: string): void {
    if (key) {
      localStorage.setItem(USER_API_KEY, key.trim());
    } else {
      localStorage.removeItem(USER_API_KEY);
    }
  }
};
