import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Crosshair,
  Loader2,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  AutocompleteSuggestion,
  GeolocationStatus,
  LocationCoords,
  SearchFilters,
} from '../types';
import { PRESET_CITIES, parseSmartSearch } from '../utils/geoUtils';
import {
  geocodeAddressNominatim,
  searchNominatimAddresses,
} from '../services/osmApiService';

interface HeroSectionProps {
  searchCenter: LocationCoords;
  userLocation: LocationCoords | null;
  onLocationChange: (loc: LocationCoords) => void;
  filters: SearchFilters;
  onFilterChange: (filters: SearchFilters) => void;
  onUseCurrentLocation: () => void;
  geoStatus: GeolocationStatus;
  onSearchSubmit: (query: string) => void;
}

const RADIUS_OPTIONS = [
  { label: '1 km', value: 1000 },
  { label: '3 km', value: 3000 },
  { label: '5 km', value: 5000 },
  { label: '10 km', value: 10000 },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  searchCenter,
  userLocation,
  onLocationChange,
  filters,
  onFilterChange,
  onUseCurrentLocation,
  geoStatus,
  onSearchSubmit,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const autocompleteAbortRef = useRef<AbortController | null>(null);

  // Debounced Nominatim address autocomplete
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setAddressError(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      autocompleteAbortRef.current?.abort();
      const controller = new AbortController();
      autocompleteAbortRef.current = controller;

      setIsSearchingAddress(true);
      setAddressError(null);

      try {
        const results = await searchNominatimAddresses(trimmed, controller.signal);
        setSuggestions(results);
        setShowSuggestions(results.length > 0);
      } catch (err: unknown) {
        if ((err as Error)?.name !== 'AbortError') {
          setSuggestions([]);
        }
      } finally {
        setIsSearchingAddress(false);
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      autocompleteAbortRef.current?.abort();
    };
  }, [searchInput]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (suggestion: AutocompleteSuggestion) => {
    setSearchInput(suggestion.description);
    setShowSuggestions(false);
    setAddressError(null);
    onLocationChange(suggestion.coords);
    onSearchSubmit(suggestion.description);
  };

  const handleExecuteSearch = async (queryOverride?: string) => {
    const raw = (queryOverride ?? searchInput).trim();
    if (!raw) return;

    setShowSuggestions(false);
    setAddressError(null);

    const parsed = parseSmartSearch(raw);
    if (parsed.category || parsed.radiusMeters) {
      onFilterChange({
        ...filters,
        category: parsed.category || filters.category,
        radius: parsed.radiusMeters || filters.radius,
      });
    }

    if (parsed.isNearMe) {
      onUseCurrentLocation();
      onSearchSubmit(raw);
      return;
    }

    const targetQuery =
      parsed.locationQuery || (!parsed.category ? raw : '');

    if (targetQuery) {
      setIsSearchingAddress(true);
      try {
        const coords = await geocodeAddressNominatim(targetQuery);
        if (coords) {
          onLocationChange(coords);
        } else {
          setAddressError(
            `No matching address or city found for "${targetQuery}". Try a more specific place name.`
          );
        }
      } catch {
        setAddressError(
          'Unable to reach Nominatim address search right now. Please try again.'
        );
      } finally {
        setIsSearchingAddress(false);
      }
    }

    onSearchSubmit(raw);
  };

  const isLocating = geoStatus.state === 'locating';

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 dark:from-slate-900/60 dark:via-slate-950 dark:to-slate-950 pt-10 pb-12 sm:pt-14 sm:pb-16 border-b border-slate-200/60 dark:border-slate-800/60">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-72 bg-gradient-to-tr from-indigo-400/10 via-purple-400/10 to-emerald-400/10 blur-3xl pointer-events-none -z-10" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-semibold mb-5 shadow-sm">
          <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>100% Open-Source Maps — OpenStreetMap, Overpass &amp; Nominatim</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight sm:leading-none mb-4">
          Discover Essential Places{' '}
          <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-emerald-600 bg-clip-text text-transparent">
            Around You
          </span>
        </h1>

        <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-400 mb-8 font-normal">
          Find restaurants, cafes, hotels, temples, hospitals, pharmacies, ATMs, shopping &amp; attractions using live OpenStreetMap data—no API key required.
        </p>

        {/* Address Search Bar & Geolocation Trigger */}
        <div
          ref={searchContainerRef}
          className="relative max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200/90 dark:border-slate-800 p-2 sm:p-2.5 transition-all focus-within:ring-2 focus-within:ring-indigo-500/50"
        >
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <div className="relative flex-1 flex items-center">
              <Search className="w-5 h-5 text-slate-400 ml-3.5 shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleExecuteSearch();
                  }
                }}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                placeholder="Search any city or address (e.g. 'Charminar, Hyderabad', 'Hospitals near Pune')..."
                aria-label="Search city or address"
                className="w-full py-3 pl-3 pr-4 text-sm sm:text-base bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              {isSearchingAddress && (
                <Loader2 className="w-4 h-4 text-indigo-500 animate-spin mr-3 shrink-0" />
              )}
            </div>

            <button
              type="button"
              onClick={onUseCurrentLocation}
              disabled={isLocating}
              className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0 disabled:opacity-60"
              title="Request browser GPS coordinates"
            >
              {isLocating ? (
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              )}
              <span>{isLocating ? 'Locating...' : 'Use My Current Location'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleExecuteSearch()}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/30 transition-all shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
          </div>

          {/* Nominatim Autocomplete Suggestions */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50 text-left animate-fade-in">
              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Address &amp; Location Matches</span>
                <span className="text-[10px] font-normal">Nominatim OSM</span>
              </div>
              <ul className="py-1">
                {suggestions.map((item) => (
                  <li key={item.placeId}>
                    <button
                      type="button"
                      onClick={() => handleSelectSuggestion(item)}
                      className="w-full flex items-start gap-3 px-4 py-2.5 hover:bg-indigo-50/70 dark:hover:bg-slate-800/80 transition-colors text-left"
                    >
                      <MapPin className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {item.mainText}
                        </p>
                        {item.secondaryText && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {item.secondaryText}
                          </p>
                        )}
                      </div>
                      {item.categoryHint && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                          {item.categoryHint}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Inline Geolocation or Address Error Notice */}
        {(geoStatus.state === 'error' && geoStatus.errorMessage) || addressError ? (
          <div className="mt-4 max-w-3xl mx-auto p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs sm:text-sm flex items-start gap-2.5 text-left">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{addressError || geoStatus.errorMessage}</span>
          </div>
        ) : null}

        {/* Active Reference Point & Radius Selector */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-slate-700 dark:text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span className="font-semibold text-slate-900 dark:text-white">
              {userLocation && searchCenter.isUserGps
                ? 'Your Current Location:'
                : 'Search Center:'}
            </span>
            <span className="text-slate-600 dark:text-slate-400 max-w-[240px] truncate">
              {searchCenter.name ||
                `${searchCenter.lat.toFixed(4)}, ${searchCenter.lng.toFixed(4)}`}
              {searchCenter.isUserGps && searchCenter.accuracy
                ? ` (±${Math.round(searchCenter.accuracy)} m)`
                : ''}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full p-1 shadow-sm">
            <span className="text-slate-400 dark:text-slate-500 text-[11px] font-semibold pl-2 pr-1">
              Radius:
            </span>
            {RADIUS_OPTIONS.map((opt) => {
              const isSelected = filters.radius === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onFilterChange({ ...filters, radius: opt.value })}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick City Shortcuts */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium mr-1">
            Quick Cities:
          </span>
          {PRESET_CITIES.slice(0, 7).map((city) => {
            const isCurrent = searchCenter.name?.includes(city.name);
            return (
              <button
                key={city.name}
                type="button"
                onClick={() => onLocationChange(city.coords)}
                className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${
                  isCurrent
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
