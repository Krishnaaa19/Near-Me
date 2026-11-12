import React from 'react';
import { X, RotateCcw, Check, Star, DollarSign, Filter, Sparkles } from 'lucide-react';
import { SearchFilters, PlaceCategory } from '../types';

interface FilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: SearchFilters;
  onFilterChange: (filters: SearchFilters) => void;
  totalResults: number;
}

export const FilterDrawer: React.FC<FilterDrawerProps> = ({
  isOpen,
  onClose,
  filters,
  onFilterChange,
  totalResults,
}) => {
  if (!isOpen) return null;

  const handleReset = () => {
    onFilterChange({
      category: filters.category,
      radius: 5000,
      minRating: 0,
      openNow: false,
      priceLevel: null,
      cuisine: 'all',
      isVegOnly: false,
      sortBy: 'nearest',
    });
  };

  const radiusSteps = [
    { label: '1 km', value: 1000 },
    { label: '2 km', value: 2000 },
    { label: '5 km', value: 5000 },
    { label: '10 km', value: 10000 },
    { label: '20 km', value: 20000 },
  ];

  const ratingOptions = [
    { label: 'Any', value: 0 },
    { label: '3.5+', value: 3.5 },
    { label: '4.0+', value: 4.0 },
    { label: '4.5+', value: 4.5 },
  ];

  const sortOptions = [
    { label: 'Nearest First', value: 'nearest' },
    { label: 'Highest Rated', value: 'rating' },
    { label: 'Most Popular / Reviews', value: 'reviews' },
    { label: 'Smart Relevance', value: 'relevance' },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white dark:bg-slate-900 shadow-2xl flex flex-col justify-between border-l border-slate-200 dark:border-slate-800">
          {/* Header */}
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Filter className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                  Filter & Sort Places
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Refine {totalResults} available nearby spots
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Filter Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            {/* Sort By */}
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2.5">
                Sort By
              </label>
              <div className="grid grid-cols-2 gap-2">
                {sortOptions.map((opt) => {
                  const isSelected = filters.sortBy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => onFilterChange({ ...filters, sortBy: opt.value as any })}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition-all ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search Radius */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Distance Radius
                </label>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {(filters.radius / 1000)} km
                </span>
              </div>
              <div className="flex gap-1.5 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl">
                {radiusSteps.map((step) => {
                  const isSelected = filters.radius === step.value;
                  return (
                    <button
                      key={step.value}
                      onClick={() => onFilterChange({ ...filters, radius: step.value })}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        isSelected
                          ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      {step.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minimum Rating */}
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2.5">
                Minimum Rating
              </label>
              <div className="grid grid-cols-4 gap-2">
                {ratingOptions.map((opt) => {
                  const isSelected = filters.minRating === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => onFilterChange({ ...filters, minRating: opt.value })}
                      className={`flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-amber-500 text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price Level (Restaurants, Hotels, Cafes) */}
            {filters.category !== 'temple' && (
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Price Level
                  </label>
                  {filters.priceLevel && (
                    <button
                      onClick={() => onFilterChange({ ...filters, priceLevel: null })}
                      className="text-xs text-indigo-600 dark:text-indigo-400 font-medium"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((level) => {
                    const isSelected = filters.priceLevel === level;
                    const labels = ['Inexpensive ($)', 'Moderate ($$)', 'Upscale ($$$)', 'Luxury ($$$$)'];
                    return (
                      <button
                        key={level}
                        onClick={() =>
                          onFilterChange({
                            ...filters,
                            priceLevel: isSelected ? null : level,
                          })
                        }
                        className={`py-2 rounded-xl text-xs font-extrabold transition-all tracking-wider ${
                          isSelected
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {'$'.repeat(level)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Toggles: Open Now & Veg Only */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              {/* Open Now Toggle */}
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Open Now Only
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Show only locations open right now
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={filters.openNow}
                  onChange={(e) => onFilterChange({ ...filters, openNow: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 dark:bg-slate-700"
                />
              </label>

              {/* Vegetarian Only (Relevant for restaurants/food) */}
              {(filters.category === 'all' || filters.category === 'restaurant') && (
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <div>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full border border-emerald-600 flex items-center justify-center p-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      </span>
                      <span>Pure Veg Only</span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Show strictly vegetarian restaurants
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={filters.isVegOnly}
                    onChange={(e) => onFilterChange({ ...filters, isVegOnly: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 dark:bg-slate-700"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md transition-colors text-center"
            >
              Show {totalResults} Places
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
