import React, { useState } from 'react';
import {
  Compass,
  ExternalLink,
  Heart,
  MapPin,
  Route,
  Trash2,
} from 'lucide-react';
import { Place, PlaceCategory } from '../types';
import { CATEGORY_CONFIG, CATEGORY_LIST } from '../utils/categoryConfig';
import { formatDistance } from '../utils/geoUtils';
import { LocationImage } from './LocationImage';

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

  const filteredFavorites =
    selectedCat === 'all'
      ? favorites
      : favorites.filter((f) => f.category === selectedCat);

  const categoryTabs: Array<{
    id: PlaceCategory | 'all';
    label: string;
    count: number;
  }> = [
    { id: 'all', label: 'All Saved', count: favorites.length },
    ...CATEGORY_LIST.map((cat) => ({
      id: cat.id,
      label: cat.shortLabel,
      count: favorites.filter((f) => f.category === cat.id).length,
    })).filter((c) => c.count > 0),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-fade-in">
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
            Bookmarked OpenStreetMap places stored locally on your device.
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

      {favorites.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8 border-b border-slate-100 dark:border-slate-800 pb-4">
          {categoryTabs.map((c) => {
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

      {favorites.length === 0 ? (
        <div className="text-center py-20 px-4 max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-500 mx-auto flex items-center justify-center mb-4">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            No saved places yet
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Click the heart icon on any place card while browsing to save it here for quick access.
          </p>
          <button
            onClick={onExploreMore}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-600/20 transition-all"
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredFavorites.map((place) => {
            const meta = CATEGORY_CONFIG[place.category];
            return (
              <div
                key={place.id}
                onClick={() => onViewDetails(place)}
                className="group flex flex-col sm:flex-row justify-between rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-card hover:shadow-card-hover transition-all cursor-pointer"
              >
                <div className="flex-1 min-w-0 p-5 flex flex-col justify-between order-2 sm:order-1">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${meta.badgeClass}`}
                      >
                        <span>{meta.emoji}</span>
                        <span>{place.subCategory || meta.label}</span>
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveFavorite(place.id);
                        }}
                        className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-rose-500 hover:bg-rose-50 transition-colors"
                        title="Remove from favorites"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 dark:text-white line-clamp-1 group-hover:text-indigo-600 transition-colors">
                      {place.name}
                    </h3>

                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                      <span className="line-clamp-2">
                        {place.address ||
                          `${place.location.lat.toFixed(5)}, ${place.location.lng.toFixed(5)}`}
                      </span>
                    </p>

                    {typeof place.distanceKm === 'number' && (
                      <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 mt-2">
                        {formatDistance(place.distanceKm)} from last search center
                      </p>
                    )}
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

                    {place.osmUrl && (
                      <a
                        href={place.osmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-indigo-600"
                        title="View on OpenStreetMap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="order-1 sm:order-2 w-full sm:w-44 shrink-0 p-3 pb-0 sm:p-3 sm:pl-0">
                  <LocationImage
                    locationData={place}
                    compact
                    className="w-full h-40 sm:h-full min-h-[150px] rounded-xl border border-slate-200/70 dark:border-slate-800"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
