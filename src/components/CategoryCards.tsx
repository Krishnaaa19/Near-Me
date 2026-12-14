import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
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
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Choose a Category</span>
            {!isLoading && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                {activeResultCount} results
              </span>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Queries Overpass API specifically for the selected OpenStreetMap category
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {CATEGORY_LIST.map((cat) => {
          const isActive = activeCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`group text-left relative overflow-hidden rounded-2xl p-4 cursor-pointer bg-white dark:bg-slate-900 border transition-all duration-200 shadow-card hover:shadow-card-hover ${
                isActive
                  ? cat.activeRingClass
                  : `border-slate-200/80 dark:border-slate-800 ${cat.hoverBorderClass}`
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xl shadow-sm shrink-0 group-hover:scale-105 transition-transform">
                  {cat.emoji}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                      {cat.label}
                    </h3>
                    {isActive ? (
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                    ) : (
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                    )}
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                    {cat.subtitle}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
