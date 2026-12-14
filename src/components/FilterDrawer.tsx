import React from 'react';
import { Filter, RotateCcw, X } from 'lucide-react';
import { SearchFilters } from '../types';

interface FilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: SearchFilters;
  onFilterChange: (filters: SearchFilters) => void;
  totalResults: number;
}

const RADIUS_STEPS = [
  { label: '1 km', value: 1000 },
  { label: '3 km', value: 3000 },
  { label: '5 km', value: 5000 },
  { label: '10 km', value: 10000 },
];

const SORT_OPTIONS: Array<{
  label: string;
  value: SearchFilters['sortBy'];
}> = [
  { label: 'Nearest First', value: 'nearest' },
  { label: 'Alphabetical (A–Z)', value: 'name' },
  { label: 'Most Detailed Tags', value: 'completeness' },
];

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
      ...filters,
      radius: 5000,
      keyword: '',
      includeWikipedia: true,
      vegOnly: false,
      wheelchairOnly: false,
      open24x7Only: false,
      hasContactOnly: false,
      hinduTemplesOnly: false,
      sortBy: 'nearest',
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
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
                  Filter &amp; Sort OSM Places
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Refining {totalResults} returned results
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close filters"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            {/* Sort By */}
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2.5">
                Sort By
              </label>
              <div className="grid grid-cols-1 gap-2">
                {SORT_OPTIONS.map((opt) => {
                  const isSelected = filters.sortBy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() =>
                        onFilterChange({ ...filters, sortBy: opt.value })
                      }
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition-all ${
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

            {/* Radius */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Search Radius
                </label>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {filters.radius / 1000} km
                </span>
              </div>
              <div className="flex gap-1.5 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl">
                {RADIUS_STEPS.map((step) => {
                  const isSelected = filters.radius === step.value;
                  return (
                    <button
                      key={step.value}
                      onClick={() =>
                        onFilterChange({ ...filters, radius: step.value })
                      }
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

            {/* OSM Tag & Data Source Toggles */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Data Sources &amp; Tag Filters
              </p>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Include Wikipedia Landmarks
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Enrich parks, heritage, civic &amp; transit discovery
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={filters.includeWikipedia}
                  onChange={(e) =>
                    onFilterChange({
                      ...filters,
                      includeWikipedia: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Open 24/7 Only
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tagged opening_hours=24/7
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={filters.open24x7Only}
                  onChange={(e) =>
                    onFilterChange({ ...filters, open24x7Only: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Wheelchair Accessible
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tagged wheelchair=yes
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={filters.wheelchairOnly}
                  onChange={(e) =>
                    onFilterChange({
                      ...filters,
                      wheelchairOnly: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Has Phone or Website
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Show places with contact tags
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={filters.hasContactOnly}
                  onChange={(e) =>
                    onFilterChange({
                      ...filters,
                      hasContactOnly: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
              </label>

              {(filters.category === 'restaurant' ||
                filters.category === 'cafe') && (
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <div>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      Vegetarian Friendly
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Tagged diet:vegetarian=yes or only
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={filters.vegOnly}
                    onChange={(e) =>
                      onFilterChange({ ...filters, vegOnly: e.target.checked })
                    }
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                </label>
              )}

              {filters.category === 'temple' && (
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <div>
                    <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                      Hindu Temples Only
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Filter places of worship by religion=hindu
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={filters.hinduTemplesOnly}
                    onChange={(e) =>
                      onFilterChange({
                        ...filters,
                        hinduTemplesOnly: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Footer */}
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
