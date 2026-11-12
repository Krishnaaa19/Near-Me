import React, { useState } from 'react';
import { 
  Heart, 
  Trash2, 
  Sparkles, 
  Compass, 
  Navigation, 
  Star, 
  MapPin, 
  ExternalLink,
  Route,
  ArrowRight
} from 'lucide-react';
import { Place, PlaceCategory } from '../types';
import { formatDistance, formatPriceLevel } from '../utils/geoUtils';

interface FavoritesViewProps {
  favorites: Place[];
  onRemoveFavorite: (placeId: string) => void;
  onClearAll: () => void;
  onViewOnMap: (place: Place) => void;
  onGetDirections: (place: Place) => void;
  onViewDetails: (place: Place) => void;
  onExploreMore: () => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favorites,
  onRemoveFavorite,
  onClearAll,
  onViewOnMap,
  onGetDirections,
  onViewDetails,
  onExploreMore,
}) => {
  const [selectedCat, setSelectedCat] = useState<PlaceCategory | 'all'>('all');

  const filteredFavorites = selectedCat === 'all'
    ? favorites
    : favorites.filter((f) => f.category === selectedCat);

  const categories: Array<{ id: PlaceCategory | 'all'; label: string; count: number }> = [
    { id: 'all', label: 'All Saved', count: favorites.length },
    { id: 'temple', label: 'Temples', count: favorites.filter((f) => f.category === 'temple').length },
    { id: 'restaurant', label: 'Restaurants', count: favorites.filter((f) => f.category === 'restaurant').length },
    { id: 'hotel', label: 'Hotels', count: favorites.filter((f) => f.category === 'hotel').length },
    { id: 'cafe', label: 'Cafes', count: favorites.filter((f) => f.category === 'cafe').length },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-500">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              My Saved Places
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Easily access your favorite temples, dining spots, hotels, and cafes anytime.
          </p>
        </div>

        {favorites.length > 0 && (
          <button
            onClick={onClearAll}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All Saved</span>
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      {favorites.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8 border-b border-slate-100 dark:border-slate-800 pb-4">
          {categories.map((c) => {
            const isSelected = selectedCat === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCat(c.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {c.label} ({c.count})
              </button>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {favorites.length === 0 ? (
        <div className="text-center py-20 px-4 max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-500 mx-auto flex items-center justify-center mb-4">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            No saved places yet
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            While exploring nearby temples, dining, hotels, and cafes, click the heart icon on any place card to bookmark it here for quick access.
          </p>
          <button
            onClick={onExploreMore}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02]"
          >
            <Compass className="w-4 h-4" />
            <span>Discover Places Now</span>
          </button>
        </div>
      ) : filteredFavorites.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-sm">
          No saved places under this category.
        </div>
      ) : (
        /* Favorites Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFavorites.map((place) => (
            <div
              key={place.id}
              onClick={() => onViewDetails(place)}
              className="group flex flex-col justify-between rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-card hover:shadow-card-hover transition-all cursor-pointer"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={place.photos[0]}
                  alt={place.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveFavorite(place.id);
                  }}
                  className="absolute top-3 right-3 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 text-rose-500 shadow-md hover:scale-110 transition-transform"
                  title="Remove from favorites"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white text-xs font-semibold">
                  {formatDistance(place.distanceKm)} away
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold uppercase tracking-wider text-[10px] text-indigo-600 dark:text-indigo-400">
                      {place.category}
                    </span>
                    <div className="flex items-center gap-1 text-amber-500 font-bold">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{place.rating.toFixed(1)}</span>
                    </div>
                  </div>

                  <h3 className="font-bold text-base text-slate-900 dark:text-white line-clamp-1 group-hover:text-indigo-600 transition-colors">
                    {place.name}
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {place.address}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewOnMap(place);
                    }}
                    className="flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    View on Map
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onGetDirections(place);
                    }}
                    className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center gap-1"
                  >
                    <Route className="w-3.5 h-3.5" />
                    <span>Route</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
