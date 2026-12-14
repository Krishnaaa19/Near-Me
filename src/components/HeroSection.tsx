import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  MapPin, 
  Crosshair, 
  SlidersHorizontal, 
  Sparkles, 
  Loader2, 
  Navigation, 
  Check,
  ChevronDown
} from 'lucide-react';
import { LocationCoords, PlaceCategory, SearchFilters, AutocompleteSuggestion } from '../types';
import { PRESET_CITIES, parseSmartSearch } from '../utils/geoUtils';
import {
  geocodeLocation,
  getAutocompleteSuggestions,
  resolveAutocompleteSuggestion,
} from '../services/googleMapsService';

interface HeroSectionProps {
  currentLocation: LocationCoords;
  onLocationChange: (loc: LocationCoords) => void;
  filters: SearchFilters;
  onFilterChange: (filters: SearchFilters) => void;
  onRequestCurrentLocation: () => void;
  isLocating: boolean;
  onSearchSubmit: (query: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  currentLocation,
  onLocationChange,
  filters,
  onFilterChange,
  onRequestCurrentLocation,
  isLocating,
  onSearchSubmit,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearchingSuggestions, setIsSearchingSuggestions] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const radiusOptions = [
    { label: '1 km', value: 1000 },
    { label: '2 km', value: 2000 },
    { label: '5 km', value: 5000 },
    { label: '10 km', value: 10000 },
    { label: '20 km', value: 20000 },
  ];

  // Fetch autocomplete suggestions as user types
  useEffect(() => {
    if (!searchInput.trim() || searchInput.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingSuggestions(true);
      const results = await getAutocompleteSuggestions(searchInput);
      setSuggestions(results);
      setIsSearchingSuggestions(false);
      setShowSuggestions(results.length > 0);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Click outside listener for suggestions dropdown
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

  const handleSelectSuggestion = async (suggestion: AutocompleteSuggestion) => {
    setSearchInput(suggestion.description);
    setShowSuggestions(false);

    setIsSearchingSuggestions(true);
    try {
      const resolvedCoords = await resolveAutocompleteSuggestion(suggestion);
      if (resolvedCoords) {
        onLocationChange(resolvedCoords);
        onSearchSubmit(suggestion.description);
        return;
      }
    } finally {
      setIsSearchingSuggestions(false);
    }

    handleExecuteSearch(suggestion.description);
  };

  const handleExecuteSearch = async (queryToExecute?: string) => {
    const raw = queryToExecute || searchInput;
    if (!raw.trim()) return;

    setShowSuggestions(false);
    const parsed = parseSmartSearch(raw);

    if (parsed.category) {
      onFilterChange({
        ...filters,
        category: parsed.category,
        radius: parsed.radiusMeters || filters.radius,
      });
    } else if (parsed.radiusMeters) {
      onFilterChange({
        ...filters,
        radius: parsed.radiusMeters,
      });
    }

    if (parsed.isNearMe) {
      onRequestCurrentLocation();
      onSearchSubmit(raw);
      return;
    }

    const locationCandidate = parsed.locationQuery || (!parsed.category ? raw.trim() : '');
    if (locationCandidate) {
      const presetMatch = PRESET_CITIES.find((c) =>
        locationCandidate.toLowerCase().includes(c.name.toLowerCase())
      );
      if (presetMatch) {
        onLocationChange(presetMatch.coords);
      } else {
        setIsSearchingSuggestions(true);
        try {
          const geocoded = await geocodeLocation(locationCandidate);
          if (geocoded) {
            onLocationChange(geocoded);
          }
        } finally {
          setIsSearchingSuggestions(false);
        }
      }
    }

    onSearchSubmit(raw);
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 dark:from-slate-900/60 dark:via-slate-950 dark:to-slate-950 pt-10 pb-12 sm:pt-16 sm:pb-20 border-b border-slate-200/60 dark:border-slate-800/60">
      {/* Decorative gradient glow blobs */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-72 bg-gradient-to-tr from-indigo-400/10 via-purple-400/10 to-amber-400/10 blur-3xl pointer-events-none -z-10" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Top Tagline Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs sm:text-sm font-semibold mb-6 shadow-sm animate-fade-in">
          <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>NearMe – Discover amazing places around you.</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight sm:leading-none mb-4">
          Find Temples, Dining, Stays & Cafes{' '}
          <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-600 bg-clip-text text-transparent">
            Near You
          </span>
        </h1>

        <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-400 mb-8 sm:mb-10 font-normal">
          Explore sacred temples, top culinary gems, luxury hotels, and aesthetic cafes powered by live OpenStreetMap &amp; Google Maps APIs.
        </p>

        {/* Main Search Bar & Location Controls */}
        <div
          ref={searchContainerRef}
          className="relative max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200/90 dark:border-slate-800 p-2 sm:p-2.5 transition-all focus-within:ring-2 focus-within:ring-indigo-500/50"
        >
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            {/* Input field */}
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
                placeholder="Search 'Temples near me', 'Best restaurants', 'Cafes within 5 km'..."
                className="w-full py-3 pl-3 pr-4 text-sm sm:text-base bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              {isSearchingSuggestions && (
                <Loader2 className="w-4 h-4 text-indigo-500 animate-spin mr-3" />
              )}
            </div>

            {/* Current Location GPS Button */}
            <button
              onClick={onRequestCurrentLocation}
              disabled={isLocating}
              className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0 disabled:opacity-60"
              title="Use GPS to locate me"
            >
              {isLocating ? (
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              )}
              <span>{isLocating ? 'Locating...' : 'Near Me'}</span>
            </button>

            {/* Search Submit Button */}
            <button
              onClick={() => handleExecuteSearch()}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Explore</span>
            </button>
          </div>

          {/* Autocomplete Suggestions Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50 text-left animate-fade-in">
              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Suggested Locations & Places
              </div>
              <ul className="py-1">
                {suggestions.map((item) => (
                  <li key={item.placeId}>
                    <button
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
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Current Active Location Display & Radius Pills */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs sm:text-sm">
          {/* Active Location pill */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-slate-700 dark:text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span className="font-semibold text-slate-900 dark:text-white">Active Location:</span>
            <span className="text-slate-600 dark:text-slate-400 max-w-[200px] truncate">
              {currentLocation.name || `${currentLocation.lat.toFixed(4)}, ${currentLocation.lng.toFixed(4)}`}
            </span>
          </div>

          {/* Radius Selector Pills */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full p-1 shadow-sm">
            <span className="text-slate-400 dark:text-slate-500 text-[11px] font-semibold pl-2 pr-1">
              Radius:
            </span>
            {radiusOptions.map((opt) => {
              const isSelected = filters.radius === opt.value;
              return (
                <button
                  key={opt.value}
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

        {/* Quick Popular Cities */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium mr-1">
            Popular Cities:
          </span>
          {PRESET_CITIES.slice(0, 7).map((city) => {
            const isCurrent = currentLocation.name?.includes(city.name);
            return (
              <button
                key={city.name}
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
