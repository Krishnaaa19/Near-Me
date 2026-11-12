import React, { useState } from 'react';
import { 
  X, 
  Star, 
  MapPin, 
  Phone, 
  Globe, 
  Clock, 
  Heart, 
  Navigation, 
  Share2, 
  ExternalLink, 
  Check, 
  Sparkles,
  Route,
  MessageSquare
} from 'lucide-react';
import { Place, PlaceCategory } from '../types';
import { formatDistance, formatPriceLevel } from '../utils/geoUtils';

interface PlaceDetailModalProps {
  place: Place | null;
  onClose: () => void;
  isFavorite: boolean;
  onToggleFavorite: (place: Place) => void;
  onGetDirections: (place: Place) => void;
  onViewOnMap: (place: Place) => void;
  onNotify: (title: string, message?: string) => void;
}

export const PlaceDetailModal: React.FC<PlaceDetailModalProps> = ({
  place,
  onClose,
  isFavorite,
  onToggleFavorite,
  onGetDirections,
  onViewOnMap,
  onNotify,
}) => {
  if (!place) return null;

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: place.name,
        text: `Check out ${place.name} on NearMe: ${place.address}`,
        url: place.googleMapsUrl,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${place.name} - ${place.address}\n${place.googleMapsUrl}`);
      onNotify('Link Copied to Clipboard', 'Place details are ready to share.');
    }
  };

  const getCategoryEmoji = (cat: PlaceCategory) => {
    switch (cat) {
      case 'temple': return '🛕';
      case 'restaurant': return '🍽️';
      case 'hotel': return '🏨';
      case 'cafe': return '☕';
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
      />

      <div className="flex min-h-full items-center justify-center p-4 sm:p-6 text-center">
        <div className="w-full max-w-3xl transform overflow-hidden rounded-3xl bg-white dark:bg-slate-900 text-left align-middle shadow-2xl transition-all border border-slate-200/80 dark:border-slate-800 animate-fade-in">
          {/* Header Image Gallery */}
          <div className="relative aspect-[16/9] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <img
              src={place.photos[activePhotoIdx] || place.photos[0]}
              alt={place.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40 pointer-events-none" />

            {/* Top action row */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1.5">
                <span>{getCategoryEmoji(place.category)}</span>
                <span className="capitalize">{place.category}</span>
              </span>

              <div className="flex items-center gap-2">
                {/* Share Button */}
                <button
                  onClick={handleShare}
                  className="p-2.5 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/30 transition-colors"
                  title="Share Place"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                {/* Favorite Heart */}
                <button
                  onClick={() => onToggleFavorite(place)}
                  className={`p-2.5 rounded-full backdrop-blur-md transition-all ${
                    isFavorite
                      ? 'bg-rose-500 text-white'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                  title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>

                {/* Close Button */}
                <button
                  onClick={onClose}
                  className="p-2.5 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/30 transition-colors"
                  title="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Photo thumbnails strip if multiple */}
            {place.photos.length > 1 && (
              <div className="absolute bottom-4 left-4 flex gap-2">
                {place.photos.map((p, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                      activePhotoIdx === idx
                        ? 'border-white scale-105 shadow-md'
                        : 'border-white/50 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={p} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Bottom Title on Image */}
            <div className="absolute bottom-4 right-4 text-right text-white">
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-black/60 backdrop-blur-md">
                {formatDistance(place.distanceKm)} from search center
              </span>
            </div>
          </div>

          {/* Modal Content Body */}
          <div className="p-6 sm:p-8 space-y-6">
            {/* Title & Key Stats */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {place.name}
                </h2>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-extrabold text-sm border border-amber-200 dark:border-amber-800">
                    <Star className="w-4 h-4 fill-current" />
                    <span>{place.rating.toFixed(1)}</span>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    ({place.userRatingsTotal.toLocaleString()} Google reviews)
                  </span>
                </div>
              </div>

              {place.cuisineType && (
                <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-1">
                  {place.cuisineType} {place.isVegetarian && '• 100% Pure Vegetarian'}
                </p>
              )}
            </div>

            {/* Info Grid: Address, Phone, Website, Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-sm">
              {/* Address */}
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Address</p>
                  <p className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">{place.address}</p>
                </div>
              </div>

              {/* Status / Hours */}
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <Clock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Opening Status</p>
                  <p className="font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                    {place.isOpen ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">Open Now</span>
                    ) : (
                      <span className="text-rose-500 font-bold">Closed</span>
                    )}
                  </p>
                  {place.openingHours && (
                    <p className="text-[11px] text-slate-500 mt-0.5">{place.openingHours[0]}</p>
                  )}
                </div>
              </div>

              {/* Phone */}
              {place.phoneNumber && (
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <Phone className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Contact</p>
                    <a
                      href={`tel:${place.phoneNumber}`}
                      className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline mt-0.5 block"
                    >
                      {place.phoneNumber}
                    </a>
                  </div>
                </div>
              )}

              {/* Website */}
              {place.website && (
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <Globe className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Official Website</p>
                    <a
                      href={place.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline mt-0.5 block truncate max-w-[200px]"
                    >
                      Visit Website
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Amenities & Features Checklist */}
            {place.amenities && place.amenities.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Highlights & Facilities
                </h4>
                <div className="flex flex-wrap gap-2">
                  {place.amenities.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews Section */}
            {place.reviews && place.reviews.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Devotee & Visitor Reviews</span>
                </h4>
                <div className="space-y-3">
                  {place.reviews.map((rev, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {rev.author}
                        </span>
                        <div className="flex items-center gap-1 text-amber-500">
                          <Star className="w-3 h-3 fill-current" />
                          <span className="font-bold">{rev.rating}</span>
                          <span className="text-slate-400 ml-1 font-normal">• {rev.time}</span>
                        </div>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        "{rev.text}"
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => {
                  onClose();
                  onViewOnMap(place);
                }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <MapPin className="w-4 h-4 text-indigo-500" />
                <span>Show On Map</span>
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={place.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-slate-500" />
                  <span>Google Maps</span>
                </a>

                <button
                  onClick={() => {
                    onClose();
                    onGetDirections(place);
                  }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02]"
                >
                  <Route className="w-4 h-4" />
                  <span>Get Directions</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
