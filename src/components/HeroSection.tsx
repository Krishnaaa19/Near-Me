import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Crosshair,
  History,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AddressSuggestion,
  GeolocationStatus,
  LocationCoords,
  SearchFilters,
} from '../types';
import { PRESET_CITIES, parseSmartSearch } from '../utils/geoUtils';
import { searchNominatimExplicit } from '../services/osmApiService';
import { storageService } from '../services/storageService';
import { LocationImage } from './LocationImage';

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
  const [searchMode, setSearchMode] = useState<'address' | 'keyword'>('address');
  const [searchInput, setSearchInput] = useState('');
  const [nominatimResults, setNominatimResults] = useState<AddressSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearchingNominatim, setIsSearchingNominatim] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const nominatimAbortRef = useRef<AbortController | null>(null);

  // Instant zero-network local suggestions from preset cities and recent searches only
  const localSuggestions = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (searchMode !== 'address' || q.length < 2) return [];

    const cityMatches = PRESET_CITIES.filter((c) =>
      `${c.name} ${c.coords.name || ''}`.toLowerCase().includes(q)
    ).map((c) => ({
      id: `preset-${c.name}`,
      label: c.coords.name || c.name,
      sublabel: c.tagline,
      coords: c.coords,
      kind: 'preset' as const,
    }));

    const recentMatches = storageService
      .getRecentSearches()
      .filter((r) => r.toLowerCase().includes(q))
      .slice(0, 3)
      .map((r) => ({
        id: `recent-${r}`,
        label: r,
        sublabel: 'Recent search (press Enter to query Nominatim)',
        kind: 'recent' as const,
      }));

    return [...cityMatches, ...recentMatches].slice(0, 5);
  }, [searchInput, searchMode]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    return () => nominatimAbortRef.current?.abort();
  }, []);

  const handleSelectNominatimResult = (item: AddressSuggestion) => {
    setSearchInput(item.description);
    setNominatimResults([]);
    setShowDropdown(false);
    setSearchError(null);
    onLocationChange(item.coords);
    onSearchSubmit(item.description);
  };

  // Explicit submit only: respects Nominatim's public usage policy (zero keystroke requests)
  const handleExplicitSearch = async (overrideQuery?: string) => {
    const raw = (overrideQuery ?? searchInput).trim();
    setSearchError(null);

    if (searchMode === 'keyword') {
      setShowDropdown(false);
      onFilterChange({ ...filters, keyword: raw });
      if (raw) onSearchSubmit(raw);
      return;
    }

    if (!raw) return;

    const parsed = parseSmartSearch(raw);
    if (parsed.category || parsed.radiusMeters) {
      onFilterChange({
        ...filters,
        category: parsed.category || filters.category,
        radius: parsed.radiusMeters || filters.radius,
      });
    }

    if (parsed.isNearMe) {
      setShowDropdown(false);
      onUseCurrentLocation();
      onSearchSubmit(raw);
      return;
    }

    const addressQuery =
      parsed.locationQuery || (!parsed.category ? raw : '');

    if (!addressQuery) {
      setShowDropdown(false);
      onSearchSubmit(raw);
      return;
    }

    nominatimAbortRef.current?.abort();
    const controller = new AbortController();
    nominatimAbortRef.current = controller;

    setIsSearchingNominatim(true);
    try {
      const results = await searchNominatimExplicit(
        addressQuery,
        controller.signal
      );
      if (results.length === 0) {
        setNominatimResults([]);
        setShowDropdown(false);
        setSearchError(
          `No matching address or landmark found for "${addressQuery}".`
        );
      } else if (results.length === 1) {
        handleSelectNominatimResult(results[0]);
      } else {
        setNominatimResults(results);
        setShowDropdown(true);
      }
    } catch (err: unknown) {
      if ((err as Error)?.name !== 'AbortError') {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to reach Nominatim search service right now. Please try again.';
        setSearchError(msg);
      }
    } finally {
      setIsSearchingNominatim(false);
    }
  };

  const isLocating = geoStatus.state === 'locating';

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 dark:from-slate-900/60 dark:via-slate-950 dark:to-slate-950 pt-10 pb-12 sm:pt-14 sm:pb-16 border-b border-slate-200/60 dark:border-slate-800/60">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-72 bg-gradient-to-tr from-indigo-400/10 via-purple-400/10 to-emerald-400/10 blur-3xl pointer-events-none -z-10" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-semibold mb-5 shadow-sm">
          <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>OpenStreetMap • Overpass API • Nominatim</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight sm:leading-none mb-4">
          Cafes, Dining, Stays, Temples, Parks &amp;{' '}
          <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-emerald-600 bg-clip-text text-transparent">
            Malls Near You
          </span>
        </h1>

        <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-400 mb-6 font-normal">
          Discover Cafes, Restaurants, Stays &amp; Hotels, Hindu Temples, Parks, and Shopping Malls around your GPS location or any searched address.
        </p>

        {/* Search Mode Switcher */}
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 mb-3 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setSearchMode('address');
              setSearchError(null);
            }}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              searchMode === 'address'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Jump to City / Address
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchMode('keyword');
              setNominatimResults([]);
              setShowDropdown(false);
              setSearchError(null);
            }}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              searchMode === 'keyword'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Search Place / Keyword in Area
          </button>
        </div>

        {/* Main Search Box */}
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
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setNominatimResults([]);
                  if (searchMode === 'address' && e.target.value.trim().length >= 2) {
                    setShowDropdown(true);
                  } else {
                    setShowDropdown(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleExplicitSearch();
                  }
                }}
                onFocus={() => {
                  if (
                    nominatimResults.length > 0 ||
                    localSuggestions.length > 0
                  ) {
                    setShowDropdown(true);
                  }
                }}
                placeholder={
                  searchMode === 'address'
                    ? "Enter city, neighborhood, or address & press Search (e.g. 'Connaught Place, Delhi')..."
                    : "Filter results in active category by name (e.g. 'Starbucks', 'Birla', 'Central')..."
                }
                aria-label={
                  searchMode === 'address'
                    ? 'Search city or address'
                    : 'Search place keyword'
                }
                className="w-full py-3 pl-3 pr-8 text-sm sm:text-base bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setNominatimResults([]);
                    setShowDropdown(false);
                    if (filters.keyword) {
                      onFilterChange({ ...filters, keyword: '' });
                    }
                  }}
                  className="p-1 mr-1 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {isSearchingNominatim && (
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
              onClick={() => handleExplicitSearch()}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/30 transition-all shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
          </div>

          {/* Results / Local Quick-Match Dropdown */}
          {showDropdown &&
            (nominatimResults.length > 0 || localSuggestions.length > 0) && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50 text-left animate-fade-in">
                {nominatimResults.length > 0 ? (
                  <>
                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Select a Nominatim Match</span>
                      <span className="text-[10px] font-normal">Nominatim OSM</span>
                    </div>
                    <ul className="py-1">
                      {nominatimResults.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectNominatimResult(item)}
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
                            {item.sourceLabel && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                                {item.sourceLabel}
                              </span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Quick Local Matches</span>
                      <span className="text-[10px] font-normal">
                        Press Search for worldwide Nominatim lookup
                      </span>
                    </div>
                    <ul className="py-1">
                      {localSuggestions.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (item.kind === 'preset' && item.coords) {
                                setSearchInput(item.label);
                                setShowDropdown(false);
                                onLocationChange(item.coords);
                              } else {
                                setSearchInput(item.label);
                                handleExplicitSearch(item.label);
                              }
                            }}
                            className="w-full flex items-start gap-3 px-4 py-2.5 hover:bg-indigo-50/70 dark:hover:bg-slate-800/80 transition-colors text-left"
                          >
                            {item.kind === 'recent' ? (
                              <History className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            ) : (
                              <MapPin className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {item.label}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {item.sublabel}
                              </p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
        </div>

        {(geoStatus.state === 'error' && geoStatus.errorMessage) || searchError ? (
          <div className="mt-4 max-w-3xl mx-auto p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs sm:text-sm flex items-start gap-2.5 text-left">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{searchError || geoStatus.errorMessage}</span>
          </div>
        ) : null}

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

        {/* Suggested Destinations (Side-by-Side Cards with Real Photos) */}
        <div className="mt-7 max-w-4xl mx-auto">
          <div className="flex items-center justify-center sm:justify-between mb-2.5 px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Suggested Destinations
            </span>
            <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500">
              Click any city to explore nearby places
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-left">
            {PRESET_CITIES.slice(0, 6).map((city) => {
              const isCurrent = searchCenter.name?.includes(city.name);
              return (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => onLocationChange(city.coords)}
                  className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2.5 rounded-2xl border transition-all text-left ${
                    isCurrent
                      ? 'border-indigo-500 bg-indigo-50/90 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-100 ring-1 ring-indigo-500/40 shadow-sm'
                      : 'border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/75 text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md'
                  }`}
                >
                  <div className="flex-1 min-w-0 order-2 sm:order-1 px-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isCurrent
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-400 group-hover:text-indigo-500'
                        }`}
                      />
                      <span className="font-bold text-sm truncate">
                        {city.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 pl-5">
                      {city.coords.lat.toFixed(2)}°N, {city.coords.lng.toFixed(2)}°E
                    </p>
                  </div>

                  <div className="order-1 sm:order-2 shrink-0">
                    <LocationImage
                      locationData={{
                        id: `city-${city.name}`,
                        name: city.name,
                        hasOfficialName: true,
                        address: city.name,
                        location: city.coords,
                      }}
                      compact
                      showAttribution={false}
                      className="w-full h-24 sm:w-20 sm:h-16 rounded-xl"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
