import React, { useState } from 'react';
import { 
  Star, 
  MapPin, 
  Heart, 
  Navigation, 
  ExternalLink, 
  Clock, 
  Copy, 
  Check, 
  Eye, 
  Route,
  Sparkles
} from 'lucide-react';
import { Place, PlaceCategory } from '../types';
import { formatDistance, formatPriceLevel } from '../utils/geoUtils';

interface PlaceCardProps {
  place: Place;
  isFavorite: boolean;
  onToggleFavorite: (place: Place) => void;
  onViewOnMap: (place: Place) => void;
  onGetDirections: (place: Place) => void;
  onViewDetails: (place: Place) => void;
  isSelected?: boolean;
}

export const PlaceCard: React.FC<PlaceCardProps> = ({
  place,
  isFavorite,
  onToggleFavorite,
  onViewOnMap,
  onGetDirections,
  onViewDetails,
  isSelected,
}) => {
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  const handleCopyAddress = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(place.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getCategoryTheme = (cat: PlaceCategory) => {
    switch (cat) {
      case 'temple':
        return {
          bg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
          dot: 'bg-amber-500',
          emoji: '🛕',
          label: 'Temple',
        };
      case 'restaurant':
        return {
          bg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300',
          dot: 'bg-rose-500',
          emoji: '🍽️',
          label: 'Restaurant',
        };
      case 'hotel':
        return {
          bg: 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300',
          dot: 'bg-blue-500',
          emoji: '🏨',
          label: 'Hotel / Stay',
        };
      case 'cafe':
        return {
          bg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300',
          dot: 'bg-emerald-500',
          emoji: '☕',
          label: 'Cafe',
        };
    }
  };

  const theme = getCategoryTheme(place.category);
  const photoUrl = !imgError && place.photos && place.photos.length > 0 
    ? place.photos[0] 
    : 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80';

  return (
    <div
      onClick={() => onViewDetails(place)}
      className={`group flex flex-col justify-between rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border transition-all duration-300 cursor-pointer shadow-card hover:shadow-card-hover hover:-translate-y-1 ${
        isSelected
          ? 'ring-2 ring-indigo-500 border-indigo-500 dark:border-indigo-400'
          : 'border-slate-200/80 dark:border-slate-800'
      }`}
    >
      {/* Photo Container */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={photoUrl}
          alt={place.name}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />

        {/* Gradient Shadow Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          {/* Category Chip */}
          <div
            className={`pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold backdrop-blur-md shadow-sm ${theme.bg}`}
          >
            <span>{theme.emoji}</span>
            <span>{theme.label}</span>
          </div>

          {/* Favorite Heart Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(place);
            }}
            className={`pointer-events-auto p-2 rounded-full backdrop-blur-md shadow-md transition-all ${
              isFavorite
                ? 'bg-rose-500 text-white hover:bg-rose-600 scale-110'
                : 'bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:text-rose-500 hover:scale-110'
            }`}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-label="Favorite"
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom Distance & Open Status on Image */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-semibold pointer-events-none">
          {/* Distance */}
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md">
            <Navigation className="w-3.5 h-3.5 text-indigo-400" />
            <span>{formatDistance(place.distanceKm)} away</span>
          </div>

          {/* Open/Closed Status */}
          {place.isOpen !== undefined && (
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg backdrop-blur-md font-bold ${
                place.isOpen
                  ? 'bg-emerald-500/90 text-white'
                  : 'bg-rose-500/90 text-white'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  place.isOpen ? 'bg-white animate-pulse' : 'bg-white'
                }`}
              />
              <span>{place.isOpen ? 'Open Now' : 'Closed'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Place Details Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Rating, Reviews, and Price Level */}
          <div className="flex items-center justify-between text-xs mb-2">
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1 text-amber-500 font-bold bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>{place.rating.toFixed(1)}</span>
              </div>
              <span className="text-slate-500 dark:text-slate-400">
                ({place.userRatingsTotal.toLocaleString()} reviews)
              </span>
            </div>

            {place.priceLevel && (
              <span className="font-extrabold text-slate-700 dark:text-slate-300 tracking-wider">
                {formatPriceLevel(place.priceLevel)}
              </span>
            )}
          </div>

          {/* Place Title */}
          <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {place.name}
          </h3>

          {/* Cuisine or Subtitle if available */}
          {place.cuisineType && (
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
              {place.cuisineType} {place.isVegetarian && '• Pure Veg'}
            </p>
          )}

          {/* Address with copy */}
          <div className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span className="line-clamp-2 leading-relaxed flex-1">
              {place.address}
            </span>
            <button
              onClick={handleCopyAddress}
              className="text-slate-400 hover:text-indigo-600 p-1 rounded transition-colors shrink-0"
              title="Copy address"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Amenities or Highlights pills */}
          {place.amenities && place.amenities.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {place.amenities.slice(0, 3).map((amenity, i) => (
                <span
                  key={i}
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

        {/* Action Buttons Footer */}
        <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          {/* View on Map */}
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

          {/* Get Directions */}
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

          {/* Open directly in Google Maps */}
          <a
            href={place.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 hover:text-indigo-600 transition-colors"
            title="Open in Google Maps"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
};
