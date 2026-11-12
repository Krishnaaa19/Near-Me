import React, { useState } from 'react';
import { 
  SlidersHorizontal, 
  Sparkles, 
  Compass, 
  MapPin, 
  X, 
  Star, 
  ArrowUpDown, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { Place, PlaceCategory, SearchFilters } from '../types';
import { PlaceCard } from './PlaceCard';
import { FilterDrawer } from './FilterDrawer';

interface PlacesListSectionProps {
  places: Place[];
  isLoading: boolean;
  filters: SearchFilters;
  onFilterChange: (filters: SearchFilters) => void;
  selectedPlace: Place | null;
  onSelectPlace: (place: Place | null) => void;
  onViewOnMap: (place: Place) => void;
  onGetDirections: (place: Place) => void;
  onViewDetails: (place: Place) => void;
  favorites: Place[];
  onToggleFavorite: (place: Place) => void;
  onExpandRadius: (newRadius: number) => void;
}

export const PlacesListSection: React.FC<PlacesListSectionProps> = ({
  places,
  isLoading,
  filters,
  onFilterChange,
  selectedPlace,
  onSelectPlace,
  onViewOnMap,
  onGetDirections,
  onViewDetails,
  favorites,
  onToggleFavorite,
  onExpandRadius,
}) => {
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const getCategoryTitle = () => {
    switch (filters.category) {
      case 'temple': return 'Temples & Worship Places';
      case 'restaurant': return 'Restaurants & Eateries';
      case 'hotel': return 'Hotels & Accommodations';
      case 'cafe': return 'Cafes & Coffee Hubs';
      default: return 'All Nearby Places';
    }
  };

  const isFavorite = (placeId: string) => {
    return favorites.some((fav) => fav.id === placeId);
  };

  const hasActiveCustomFilters =
    filters.minRating > 0 ||
    filters.openNow ||
    filters.priceLevel !== null ||
    filters.isVegOnly;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {getCategoryTitle()}
            </h2>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300">
              {places.length} found
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Showing verified points of interest within {(filters.radius / 1000)} km
          </p>
        </div>

        {/* Action Controls: Sort + Filter trigger */}
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {/* Quick Sort Dropdown */}
          <div className="relative flex-1 md:flex-initial">
            <select
              value={filters.sortBy}
              onChange={(e) => onFilterChange({ ...filters, sortBy: e.target.value as any })}
              className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer pr-8"
            >
              <option value="nearest">Nearest First</option>
              <option value="rating">Highest Rated</option>
              <option value="reviews">Most Reviewed</option>
              <option value="relevance">Smart Relevance</option>
            </select>
          </div>

          {/* Filter Drawer Trigger */}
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

          {filters.minRating > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-medium border border-amber-200 dark:border-amber-800">
              <Star className="w-3 h-3 fill-current" />
              <span>{filters.minRating}+ Stars</span>
              <button
                onClick={() => onFilterChange({ ...filters, minRating: 0 })}
                className="hover:text-amber-900"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.openNow && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium border border-emerald-200 dark:border-emerald-800">
              <span>Open Now</span>
              <button
                onClick={() => onFilterChange({ ...filters, openNow: false })}
                className="hover:text-emerald-900"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.priceLevel && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700">
              <span>{'$'.repeat(filters.priceLevel)}</span>
              <button
                onClick={() => onFilterChange({ ...filters, priceLevel: null })}
                className="hover:text-slate-900"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.isVegOnly && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium border border-emerald-200 dark:border-emerald-800">
              <span>Pure Veg</span>
              <button
                onClick={() => onFilterChange({ ...filters, isVegOnly: false })}
                className="hover:text-emerald-900"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          <button
            onClick={() =>
              onFilterChange({
                ...filters,
                minRating: 0,
                openNow: false,
                priceLevel: null,
                isVegOnly: false,
              })
            }
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-0 animate-pulse"
            >
              <div className="aspect-[16/10] bg-slate-200 dark:bg-slate-800" />
              <div className="p-5 space-y-3">
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-full" />
                <div className="pt-4 flex gap-2">
                  <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl flex-1" />
                  <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl flex-1" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && places.length === 0 && (
        <div className="text-center py-16 px-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            No places found within {(filters.radius / 1000)} km
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Try expanding your search radius or resetting some filters to discover more places nearby.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => onExpandRadius(10000)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
            >
              Expand to 10 km
            </button>
            <button
              onClick={() => onExpandRadius(20000)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition-colors"
            >
              Expand to 20 km
            </button>
            {hasActiveCustomFilters && (
              <button
                onClick={() =>
                  onFilterChange({
                    ...filters,
                    minRating: 0,
                    openNow: false,
                    priceLevel: null,
                    isVegOnly: false,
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

      {/* Places Grid */}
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
            />
          ))}
        </div>
      )}

      {/* Filter Drawer Component */}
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
