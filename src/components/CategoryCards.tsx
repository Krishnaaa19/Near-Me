import React from 'react';
import { Check } from 'lucide-react';
import { PlaceCategory } from '../types';
import { CATEGORY_LIST } from '../utils/categoryConfig';

interface CategoryCardsProps {
  activeCategory: PlaceCategory;
  onSelectCategory: (category: PlaceCategory) => void;
  activeResultCount: number;
  isLoading: boolean;
}

export const CategoryCards: React.FC<CategoryCardsProps> = ({
  activeCategory,
  onSelectCategory,
  activeResultCount,
  isLoading,
}) => {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Discover by Category</span>
            {!isLoading && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                {activeResultCount} places
              </span>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Browse all mapped POIs at once or drill into amenities, parks, transit, civic buildings &amp; more
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3">
        {CATEGORY_LIST.map((cat) => {
          const isActive = activeCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`group text-left relative rounded-2xl p-3.5 cursor-pointer bg-white dark:bg-slate-900 border transition-all duration-150 shadow-sm hover:shadow-md ${
                isActive
                  ? cat.activeRingClass
                  : `border-slate-200/80 dark:border-slate-800 ${cat.hoverBorderClass}`
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-lg shrink-0">
                  {cat.emoji}
                </span>
                {isActive && (
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </div>

              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                {cat.label}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                {cat.subtitle}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
