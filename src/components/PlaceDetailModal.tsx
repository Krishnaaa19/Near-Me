import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Building,
  Check,
  Clock,
  ExternalLink,
  Globe,
  Heart,
  Loader2,
  MapPin,
  Phone,
  Route,
  Share2,
  X,
} from 'lucide-react';
import { Place } from '../types';
import { CATEGORY_CONFIG } from '../utils/categoryConfig';
import { formatDistance } from '../utils/geoUtils';
import { reverseGeocodeNominatim } from '../services/osmApiService';
import { fetchWikipediaSummary } from '../services/wikipediaGeoService';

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
  const [wikiSummary, setWikiSummary] = useState<{
    extract?: string;
    thumbnailUrl?: string;
    pageUrl?: string;
  } | null>(null);
  const [isLoadingWiki, setIsLoadingWiki] = useState(false);
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);

  useEffect(() => {
    setWikiSummary(null);
    setResolvedAddress(null);

    if (!place?.wikipediaTag) return;

    const controller = new AbortController();
    setIsLoadingWiki(true);
    fetchWikipediaSummary(place.wikipediaTag, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && res) {
          setWikiSummary(res);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingWiki(false);
        }
      });

    return () => controller.abort();
  }, [place?.id, place?.wikipediaTag]);

  if (!place) return null;

  const meta = CATEGORY_CONFIG[place.category] || CATEGORY_CONFIG.attraction;
  const displayAddress = place.address || resolvedAddress;
  const displayImage = wikiSummary?.thumbnailUrl || place.thumbnailUrl;

  const handleLookupApproximateAddress = async () => {
    setIsResolvingAddress(true);
    try {
      const addr = await reverseGeocodeNominatim(
        place.location.lat,
        place.location.lng
      );
      if (addr) {
        setResolvedAddress(addr);
      } else {
        onNotify('Address Not Found', 'Nominatim returned no street address for these coordinates.');
      }
    } finally {
      setIsResolvingAddress(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: place.name,
          text: `${place.name} (${place.location.lat.toFixed(5)}, ${place.location.lng.toFixed(5)})`,
          url: place.sourceUrl,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(
        `${place.name} - ${displayAddress || `${place.location.lat}, ${place.location.lng}`}\n${place.sourceUrl}`
      );
      onNotify('Link Copied', 'Location link copied to clipboard.');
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
                  title="Share Location Link"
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

            <div className="flex items-start gap-4">
              {displayImage && (
                <img
                  src={displayImage}
                  alt={place.name}
                  className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-white/20 shadow-md"
                />
              )}
              <div className="min-w-0">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {place.name}
                </h2>

                <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs text-slate-300">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-100 font-semibold">
                    {formatDistance(place.distanceKm)} away
                  </span>
                  <span className="font-mono">
                    {place.location.lat.toFixed(6)}, {place.location.lng.toFixed(6)}
                  </span>
                  {place.osmType && place.osmId && (
                    <span className="font-mono text-slate-400">
                      OSM {place.osmType}/{place.osmId}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {place.cuisineType && (
              <p className="text-sm font-semibold text-emerald-300 mt-3">
                Cuisine: {place.cuisineType}
              </p>
            )}
            {place.religion && place.category === 'temple' && (
              <p className="text-sm font-semibold text-amber-300 mt-2">
                Religion / Tradition: {place.religion}
              </p>
            )}
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            {/* Wikipedia Summary (fetched on demand from Wikipedia REST API) */}
            {(isLoadingWiki || wikiSummary?.extract) && (
              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 text-xs sm:text-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Wikipedia Summary</span>
                  </span>
                  {(wikiSummary?.pageUrl || place.wikipediaUrl) && (
                    <a
                      href={wikiSummary?.pageUrl || place.wikipediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                    >
                      <span>Read Article</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                {isLoadingWiki ? (
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Loading summary from Wikipedia...</span>
                  </div>
                ) : (
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {wikiSummary?.extract}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-sm">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    {resolvedAddress ? 'Approximate Address (Nominatim)' : 'Address'}
                  </p>
                  {displayAddress ? (
                    <p className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                      {displayAddress}
                    </p>
                  ) : (
                    <div className="mt-1 space-y-1.5">
                      <p className="text-slate-500 text-xs">
                        Address not tagged in OpenStreetMap
                      </p>
                      <button
                        type="button"
                        onClick={handleLookupApproximateAddress}
                        disabled={isResolvingAddress}
                        className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 disabled:opacity-60"
                      >
                        {isResolvingAddress && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>Lookup approximate address</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <Clock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Opening Hours
                  </p>
                  <p className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                    {place.openingHours || 'Hours not listed'}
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
                  href={place.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-slate-500" />
                  <span>
                    {place.source === 'wikipedia'
                      ? 'Wikipedia'
                      : 'OpenStreetMap'}
                  </span>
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
