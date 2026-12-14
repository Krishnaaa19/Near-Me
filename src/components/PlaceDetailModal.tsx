import React from 'react';
import {
  Building,
  Check,
  Clock,
  ExternalLink,
  Globe,
  Heart,
  MapPin,
  Phone,
  Route,
  Share2,
  X,
} from 'lucide-react';
import { Place } from '../types';
import { CATEGORY_CONFIG } from '../utils/categoryConfig';
import { formatDistance } from '../utils/geoUtils';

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

  const meta = CATEGORY_CONFIG[place.category];

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: place.name,
          text: `${place.name} (${place.location.lat.toFixed(5)}, ${place.location.lng.toFixed(5)})`,
          url: place.osmUrl,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(
        `${place.name} - ${place.address || `${place.location.lat}, ${place.location.lng}`}\n${place.osmUrl}`
      );
      onNotify('Link Copied', 'OpenStreetMap place link copied to clipboard.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
      />

      <div className="flex min-h-full items-center justify-center p-4 sm:p-6 text-center">
        <div className="w-full max-w-2xl transform overflow-hidden rounded-3xl bg-white dark:bg-slate-900 text-left align-middle shadow-2xl transition-all border border-slate-200/80 dark:border-slate-800 animate-fade-in">
          {/* Header Banner */}
          <div className="p-6 sm:p-8 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold flex items-center gap-1.5">
                <span>{meta.emoji}</span>
                <span>{place.subCategory || meta.label}</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleShare}
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
                  title="Share OpenStreetMap Link"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                <button
                  onClick={() => onToggleFavorite(place)}
                  className={`p-2 rounded-full transition-all ${
                    isFavorite
                      ? 'bg-rose-500 text-white'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                  title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>

                <button
                  onClick={onClose}
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
                  title="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {place.name}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-100 font-semibold">
                {formatDistance(place.distanceKm)} away
              </span>
              <span className="font-mono">
                {place.location.lat.toFixed(6)}, {place.location.lng.toFixed(6)}
              </span>
              <span className="font-mono text-slate-400">
                OSM {place.osmType}/{place.osmId}
              </span>
            </div>

            {place.cuisineType && (
              <p className="text-sm font-semibold text-emerald-300 mt-2">
                Cuisine: {place.cuisineType}
              </p>
            )}
            {place.religion && place.category === 'temple' && (
              <p className="text-sm font-semibold text-amber-300 mt-2">
                Religion / Tradition: {place.religion}
              </p>
            )}
          </div>

          {/* Body */}
          <div className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-sm">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Address (OSM Tags)
                  </p>
                  <p className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                    {place.address || 'Address not tagged in OpenStreetMap'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <Clock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Opening Hours
                  </p>
                  <p className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                    {place.openingHours || 'Hours not listed on OpenStreetMap'}
                  </p>
                </div>
              </div>

              {place.phoneNumber && (
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <Phone className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Phone
                    </p>
                    <a
                      href={`tel:${place.phoneNumber}`}
                      className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline mt-0.5 block"
                    >
                      {place.phoneNumber}
                    </a>
                  </div>
                </div>
              )}

              {place.website && (
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <Globe className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Website
                    </p>
                    <a
                      href={place.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline mt-0.5 block truncate"
                    >
                      {place.website}
                    </a>
                  </div>
                </div>
              )}

              {place.operator && (
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <Building className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Operator
                    </p>
                    <p className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                      {place.operator}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {place.amenities.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Tagged Attributes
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

            {/* Footer Actions */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => {
                  onClose();
                  onViewOnMap(place);
                }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <MapPin className="w-4 h-4 text-indigo-500" />
                <span>Show on Map</span>
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={place.osmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-slate-500" />
                  <span>OpenStreetMap</span>
                </a>

                <button
                  onClick={() => {
                    onClose();
                    onGetDirections(place);
                  }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/20 transition-all"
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
