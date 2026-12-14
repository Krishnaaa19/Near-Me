import React, { useState } from 'react';
import {
  AlertCircle,
  RefreshCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Place, SearchFilters } from '../types';
import { CATEGORY_CONFIG } from '../utils/categoryConfig';
import { PlaceCard } from './PlaceCard';
import { FilterDrawer } from './FilterDrawer';

interface PlacesListSectionProps {
  places: Place[];
  sourceCounts: { overpass: number; wikipedia: number };
  isLoading: boolean;
  errorMessage: string | null;
  onRetrySearch: () => void;
  filters: SearchFilters;
  onFilterChange: (filters: SearchFilters) => void;
  selectedPlace: Place | null;
  onViewOnMap: (place: Place) => void;
  onGetDirections: (place: Place) => void;
  onViewDetails: (place: Place) => void;
  favorites: Place[];
  onToggleFavorite: (place: Place) => void;
  onExpandRadius: (newRadius: number) => void;
  distanceFromUser: boolean;
  isViewportSearch: boolean;
}

export const PlacesListSection: React.FC<PlacesListSectionProps> = ({
  places,
  sourceCounts,
  isLoading,
  errorMessage,
  onRetrySearch,
  filters,
  onFilterChange,
  selectedPlace,
  onViewOnMap,
  onGetDirections,
  onViewDetails,
  favorites,
  onToggleFavorite,
  onExpandRadius,
  distanceFromUser,
  isViewportSearch,
}) => {
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const meta = CATEGORY_CONFIG[filters.category];
  const isFavorite = (placeId: string) =>
    favorites.some((fav) => fav.id === placeId);

  const hasActiveCustomFilters =
    Boolean(filters.keyword.trim()) ||
    filters.vegOnly ||
    filters.wheelchairOnly ||
    filters.open24x7Only ||
    filters.hasContactOnly ||
    filters.hinduTemplesOnly;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {meta.emoji} {meta.label}
            </h2>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300">
              {places.length} shown
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isViewportSearch
              ? 'Results inside active map viewport'
              : `Searching within ${filters.radius / 1000} km`}
            {!isLoading &&
              ` • ${sourceCounts.overpass} OpenStreetMap${
                sourceCounts.wikipedia > 0
                  ? ` + ${sourceCounts.wikipedia} Wikipedia`
                  : ''
              }`}
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {filters.category === 'temple' && (
            <button
              type="button"
              onClick={() =>
                onFilterChange({
                  ...filters,
                  hinduTemplesOnly: !filters.hinduTemplesOnly,
                })
              }
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all shrink-0 ${
                filters.hinduTemplesOnly
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
              }`}
            >
              {filters.hinduTemplesOnly ? 'Hindu Temples ✓' : 'Hindu Temples Only'}
            </button>
          )}

          <select
            value={filters.sortBy}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                sortBy: e.target.value as SearchFilters['sortBy'],
              })
            }
            aria-label="Sort results"
            className="flex-1 md:flex-initial text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="nearest">Nearest First</option>
            <option value="name">Alphabetical (A–Z)</option>
            <option value="completeness">Most Detailed Tags</option>
          </select>

          <button
            onClick={() => setFilterDrawerOpen(true)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
              hasActiveCustomFilters
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
            {hasActiveCustomFilters && (
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            )}
          </button>
        </div>
      </div>

      {/* Active Filter Chips */}
      {hasActiveCustomFilters && (
        <div className="flex flex-wrap items-center gap-2 mb-6 text-xs">
          <span className="text-slate-400 font-medium">Active filters:</span>

          {filters.keyword.trim() && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-200 dark:border-indigo-800">
              <span>Keyword: &ldquo;{filters.keyword.trim()}&rdquo;</span>
              <button
                onClick={() => onFilterChange({ ...filters, keyword: '' })}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.open24x7Only && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium border border-emerald-200 dark:border-emerald-800">
              <span>24/7 Open</span>
              <button
                onClick={() =>
                  onFilterChange({ ...filters, open24x7Only: false })
                }
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.wheelchairOnly && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-200 dark:border-indigo-800">
              <span>Wheelchair Accessible</span>
              <button
                onClick={() =>
                  onFilterChange({ ...filters, wheelchairOnly: false })
                }
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.hasContactOnly && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700">
              <span>Has Contact Info</span>
              <button
                onClick={() =>
                  onFilterChange({ ...filters, hasContactOnly: false })
                }
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.vegOnly && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium border border-emerald-200 dark:border-emerald-800">
              <span>Vegetarian Friendly</span>
              <button
                onClick={() => onFilterChange({ ...filters, vegOnly: false })}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.hinduTemplesOnly && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-medium border border-amber-200 dark:border-amber-800">
              <span>Hindu Temples Only</span>
              <button
                onClick={() =>
                  onFilterChange({ ...filters, hinduTemplesOnly: false })
                }
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          <button
            onClick={() =>
              onFilterChange({
                ...filters,
                keyword: '',
                vegOnly: false,
                wheelchairOnly: false,
                open24x7Only: false,
                hasContactOnly: false,
                hinduTemplesOnly: false,
              })
            }
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {!isLoading && errorMessage && (
        <div className="mb-6 p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <p className="font-bold">Location Discovery Error</p>
              <p className="opacity-90 mt-0.5">{errorMessage}</p>
            </div>
          </div>
          <button
            onClick={onRetrySearch}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Search</span>
          </button>
        </div>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 animate-pulse space-y-3"
            >
              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-full" />
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
              <div className="pt-4 flex gap-2">
                <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl flex-1" />
                <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl flex-1" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && !errorMessage && places.length === 0 && (
        <div className="text-center py-14 px-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm max-w-2xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center mb-4">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            No matching places found
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Try expanding the search radius, switching to All Mapped Places, or clearing keyword/tag filters.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {filters.radius < 5000 && (
              <button
                onClick={() => onExpandRadius(5000)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
              >
                Expand to 5 km
              </button>
            )}
            {filters.radius < 10000 && (
              <button
                onClick={() => onExpandRadius(10000)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition-colors"
              >
                Expand to 10 km
              </button>
            )}
            {hasActiveCustomFilters && (
              <button
                onClick={() =>
                  onFilterChange({
                    ...filters,
                    keyword: '',
                    vegOnly: false,
                    wheelchairOnly: false,
                    open24x7Only: false,
                    hasContactOnly: false,
                    hinduTemplesOnly: false,
                  })
                }
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      )}

      {!isLoading && places.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {places.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              isFavorite={isFavorite(place.id)}
              onToggleFavorite={onToggleFavorite}
              onViewOnMap={onViewOnMap}
              onGetDirections={onGetDirections}
              onViewDetails={onViewDetails}
              isSelected={selectedPlace?.id === place.id}
              distanceFromUser={distanceFromUser}
            />
          ))}
        </div>
      )}

      <FilterDrawer
        isOpen={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        filters={filters}
        onFilterChange={onFilterChange}
        totalResults={places.length}
      />
    </section>
  );
};
