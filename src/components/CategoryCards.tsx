import React from 'react';
import { 
  Building2, 
  UtensilsCrossed, 
  Hotel as HotelIcon, 
  Coffee, 
  Sparkles,
  ArrowRight,
  Flame,
  Check
} from 'lucide-react';
import { PlaceCategory } from '../types';

interface CategoryCardsProps {
  activeCategory: PlaceCategory | 'all';
  onSelectCategory: (category: PlaceCategory | 'all') => void;
  categoryCounts: Record<PlaceCategory | 'all', number>;
}

export const CategoryCards: React.FC<CategoryCardsProps> = ({
  activeCategory,
  onSelectCategory,
  categoryCounts,
}) => {
  const categories: Array<{
    id: PlaceCategory;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    emoji: string;
    accentGradient: string;
    borderHover: string;
    activeRing: string;
    tags: string[];
  }> = [
    {
      id: 'temple',
      title: 'Temples & Worship',
      subtitle: 'Hindu temples, shrines & spiritual sanctuaries',
      emoji: '🛕',
      icon: <Building2 className="w-6 h-6 text-amber-600 dark:text-amber-400" />,
      accentGradient: 'from-amber-500/10 via-orange-500/5 to-transparent',
      borderHover: 'hover:border-amber-400 dark:hover:border-amber-600',
      activeRing: 'ring-2 ring-amber-500 bg-amber-50/50 dark:bg-amber-950/20 border-amber-500',
      tags: ['Darshan', 'Aarti', 'Heritage Architecture'],
    },
    {
      id: 'restaurant',
      title: 'Restaurants & Dining',
      subtitle: 'Top eateries, authentic cuisine & street eats',
      emoji: '🍽️',
      icon: <UtensilsCrossed className="w-6 h-6 text-rose-600 dark:text-rose-400" />,
      accentGradient: 'from-rose-500/10 via-orange-500/5 to-transparent',
      borderHover: 'hover:border-rose-400 dark:hover:border-rose-600',
      activeRing: 'ring-2 ring-rose-500 bg-rose-50/50 dark:bg-rose-950/20 border-rose-500',
      tags: ['Pure Veg & Non-Veg', 'Fine Dining', 'Biryani & Thali'],
    },
    {
      id: 'hotel',
      title: 'Hotels & Stays',
      subtitle: 'Luxury palaces, boutique hotels & comfortable lodges',
      emoji: '🏨',
      icon: <HotelIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />,
      accentGradient: 'from-blue-500/10 via-indigo-500/5 to-transparent',
      borderHover: 'hover:border-blue-400 dark:hover:border-blue-600',
      activeRing: 'ring-2 ring-blue-500 bg-blue-50/50 dark:bg-blue-950/20 border-blue-500',
      tags: ['Luxury & Budget', 'Pool & Spa', '24h Check-in'],
    },
    {
      id: 'cafe',
      title: 'Cafes & Coffee Hubs',
      subtitle: 'Artisanal roasters, bakeries & work-friendly spots',
      emoji: '☕',
      icon: <Coffee className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
      accentGradient: 'from-emerald-500/10 via-teal-500/5 to-transparent',
      borderHover: 'hover:border-emerald-400 dark:hover:border-emerald-600',
      activeRing: 'ring-2 ring-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-500',
      tags: ['Specialty Brews', 'High-Speed Wi-Fi', 'Patio Seating'],
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header bar with 'All' filter toggle */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Explore by Category</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {categoryCounts.all} places found
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Select a category to filter nearby attractions and map markers
          </p>
        </div>

        {/* View All Button */}
        <button
          onClick={() => onSelectCategory('all')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeCategory === 'all'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>View All ({categoryCounts.all})</span>
        </button>
      </div>

      {/* 4 Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {categories.map((cat) => {
          const isActive = activeCategory === cat.id;
          const count = categoryCounts[cat.id] || 0;

          return (
            <div
              key={cat.id}
              onClick={() => onSelectCategory(isActive ? 'all' : cat.id)}
              className={`group relative overflow-hidden rounded-2xl p-5 cursor-pointer bg-white dark:bg-slate-900 border transition-all duration-300 shadow-card hover:shadow-card-hover ${
                isActive
                  ? cat.activeRing
                  : `border-slate-200/80 dark:border-slate-800 ${cat.borderHover}`
              }`}
            >
              {/* Subtle accent background gradient */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${cat.accentGradient} opacity-60 pointer-events-none transition-opacity group-hover:opacity-100`}
              />

              <div className="relative z-10 flex flex-col h-full justify-between">
                <div>
                  {/* Top row: Icon + Count */}
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xl shadow-sm group-hover:scale-110 transition-transform">
                        {cat.emoji}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {count} nearby
                      </span>
                      {isActive && (
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Subtitle */}
                  <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {cat.subtitle}
                  </p>
                </div>

                {/* Tags & Action Link */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {cat.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform">
                    <span>{isActive ? 'Category Selected' : 'Discover Places'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
