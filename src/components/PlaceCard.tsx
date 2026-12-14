import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Route,
} from 'lucide-react';
import { Place } from '../types';
import { CATEGORY_CONFIG } from '../utils/categoryConfig';
import { formatDistance } from '../utils/geoUtils';

interface PlaceCardProps {
  place: Place;
  isFavorite: boolean;
  onToggleFavorite: (place: Place) => void;
  onViewOnMap: (place: Place) => void;
  onGetDirections: (place: Place) => void;
  onViewDetails: (place: Place) => void;
  isSelected?: boolean;
  distanceFromUser?: boolean;
}

export const PlaceCard: React.FC<PlaceCardProps> = ({
  place,
  isFavorite,
  onToggleFavorite,
  onViewOnMap,
  onGetDirections,
  onViewDetails,
  isSelected,
  distanceFromUser,
}) => {
  const [copied, setCopied] = useState(false);
  const meta = CATEGORY_CONFIG[place.category] || CATEGORY_CONFIG.attraction;

  const handleCopyLocation = (e: React.MouseEvent) => {
    e.stopPropagation();
    const text =
      place.address ||
      `${place.location.lat.toFixed(6)}, ${place.location.lng.toFixed(6)}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={() => onViewDetails(place)}
      className={`group flex flex-col justify-between rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border transition-all duration-200 cursor-pointer shadow-card hover:shadow-card-hover hover:-translate-y-0.5 ${
        isSelected
          ? 'ring-2 ring-indigo-500 border-indigo-500 dark:border-indigo-400'
          : 'border-slate-200/80 dark:border-slate-800'
      }`}
    >
      <div className="px-5 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold truncate ${meta.badgeClass}`}
          >
            <span>{meta.emoji}</span>
            <span className="truncate">{place.subCategory || meta.label}</span>
          </span>

          {place.is24x7 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 shrink-0">
              24/7
            </span>
          )}
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(place);
          }}
          className={`p-2 rounded-full transition-all shrink-0 ${
            isFavorite
              ? 'bg-rose-500 text-white hover:bg-rose-600'
              : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-rose-500'
          }`}
          title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          aria-label="Toggle favorite"
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs mb-2 gap-2">
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold">
              <Navigation className="w-3 h-3" />
              <span>
                {formatDistance(place.distanceKm)}{' '}
                {distanceFromUser ? 'from you' : 'away'}
              </span>
            </div>

            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                place.source === 'wikipedia'
                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 font-mono'
              }`}
            >
              {place.source === 'wikipedia'
                ? 'Wikipedia'
                : `${place.osmType}/${place.osmId}`}
            </span>
          </div>

          <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {place.name}
          </h3>

          {!place.hasOfficialName && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-0.5">
              Name not tagged on OpenStreetMap
            </p>
          )}

          {place.cuisineType && (
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
              Cuisine: {place.cuisineType}
              {place.isVegetarian ? ' • Veg Friendly' : ''}
            </p>
          )}

          {place.religion && place.category === 'temple' && (
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mt-1">
              Tradition: {place.religion}
            </p>
          )}

          <div className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span className="line-clamp-2 leading-relaxed flex-1">
              {place.address ||
                `Coordinates: ${place.location.lat.toFixed(5)}, ${place.location.lng.toFixed(5)}`}
            </span>
            <button
              onClick={handleCopyLocation}
              className="text-slate-400 hover:text-indigo-600 p-1 rounded transition-colors shrink-0"
              title="Copy address or coordinates"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {place.openingHours && (
            <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{place.openingHours}</span>
            </div>
          )}

          {place.phoneNumber && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{place.phoneNumber}</span>
            </div>
          )}

          {place.amenities.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {place.amenities.slice(0, 3).map((amenity, idx) => (
                <span
                  key={idx}
                  className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  {amenity}
                </span>
              ))}
              {place.amenities.length > 3 && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
                  +{place.amenities.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewOnMap(place);
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500" />
            <span>Map</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onGetDirections(place);
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all"
          >
            <Route className="w-3.5 h-3.5" />
            <span>Directions</span>
          </button>

          <a
            href={place.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 hover:text-indigo-600 transition-colors"
            title={
              place.source === 'wikipedia'
                ? 'Open Wikipedia Article'
                : 'View on OpenStreetMap'
            }
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
};
