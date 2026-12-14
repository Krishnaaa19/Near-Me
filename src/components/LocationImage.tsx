import React, { useEffect, useRef, useState } from 'react';
import { Camera, ExternalLink, MapPin } from 'lucide-react';
import {
  getOsmTileUrl,
  PlaceImageInput,
  PlacePhotoResult,
  resolvePlacePhoto,
} from '../services/placeImageService';
import { CATEGORY_CONFIG } from '../utils/categoryConfig';

interface LocationImageProps {
  locationData: PlaceImageInput;
  className?: string;
  eager?: boolean;
  showAttribution?: boolean;
  compact?: boolean;
}

export const LocationImage: React.FC<LocationImageProps> = ({
  locationData,
  className = '',
  eager = false,
  showAttribution = true,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(eager);
  const [photo, setPhoto] = useState<PlacePhotoResult | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [tileFallbackError, setTileFallbackError] = useState(false);

  // Lazy-observe visibility before querying Wikipedia / Wikimedia Commons
  useEffect(() => {
    if (eager) {
      setIsVisible(true);
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, [eager, locationData.id]);

  // Reset image state when target location changes
  useEffect(() => {
    setPhoto(null);
    setImgLoaded(false);
    setImgError(false);
    setTileFallbackError(false);
  }, [locationData.id, locationData.name]);

  // Fetch matching real photograph once visible
  useEffect(() => {
    if (!isVisible) return;

    const controller = new AbortController();
    setIsFetching(true);

    resolvePlacePhoto(locationData, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setPhoto(res);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsFetching(false);
        }
      });

    return () => controller.abort();
  }, [isVisible, locationData.id, locationData.name]);

  const categoryMeta = locationData.category
    ? CATEGORY_CONFIG[locationData.category]
    : null;

  const fallbackTileUrl = getOsmTileUrl(
    locationData.location.lat,
    locationData.location.lng,
    17
  );

  const activeUrl =
    photo && !imgError ? photo.url : fallbackTileUrl;
  const isShowingRealPhoto = Boolean(photo?.isRealPhoto && !imgError);

  const attributionTitle = photo
    ? [photo.attribution, photo.license].filter(Boolean).join(' • ')
    : 'OpenStreetMap';

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 select-none ${className}`}
    >
      {/* Loading shimmer while fetching or decoding */}
      {(isFetching || (!imgLoaded && !tileFallbackError)) && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-800/70 dark:to-slate-900 animate-pulse z-0" />
      )}

      {/* Primary Photo or Location-Specific OSM Tile Fallback */}
      {!tileFallbackError ? (
        <img
          src={activeUrl}
          alt={
            isShowingRealPhoto
              ? `Photograph of ${locationData.name}`
              : `Street map preview of ${locationData.name}`
          }
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            if (isShowingRealPhoto) {
              setImgError(true);
              setImgLoaded(false);
            } else {
              setTileFallbackError(true);
            }
          }}
          className={`w-full h-full object-cover transition-all duration-500 ${
            imgLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02]'
          } ${!isShowingRealPhoto ? 'brightness-95 contrast-105' : ''}`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gradient-to-br from-indigo-50 to-slate-100 dark:from-slate-800 dark:to-slate-900">
          <span className="text-2xl mb-1">{categoryMeta?.emoji || '📍'}</span>
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            {locationData.location.lat.toFixed(4)},{' '}
            {locationData.location.lng.toFixed(4)}
          </span>
        </div>
      )}

      {/* Subtle gradient overlay for badge legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15 pointer-events-none" />

      {/* Centered category pin marker when showing OSM map tile fallback */}
      {!isShowingRealPhoto && !tileFallbackError && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className="w-8 h-8 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-sm"
            style={{
              backgroundColor: categoryMeta?.markerColor || '#4f46e5',
            }}
          >
            {categoryMeta?.emoji || (
              <MapPin className="w-4 h-4 text-white" />
            )}
          </div>
        </div>
      )}

      {/* Source / Attribution Chip */}
      {showAttribution && (
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
          {isShowingRealPhoto && photo ? (
            photo.sourcePageUrl ? (
              <a
                href={photo.sourcePageUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title={attributionTitle}
                className="pointer-events-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 hover:bg-black/80 backdrop-blur-sm text-white text-[10px] font-medium max-w-full truncate transition-colors"
              >
                <Camera className="w-2.5 h-2.5 shrink-0 text-emerald-300" />
                <span className="truncate">
                  {compact
                    ? photo.source === 'wikipedia'
                      ? 'Wikipedia'
                      : photo.source === 'osm'
                      ? 'OSM Photo'
                      : 'Commons'
                    : photo.attribution || 'Wikimedia Commons'}
                </span>
                <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-80" />
              </a>
            ) : (
              <span
                title={attributionTitle}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-sm text-white text-[10px] font-medium max-w-full truncate"
              >
                <Camera className="w-2.5 h-2.5 shrink-0 text-emerald-300" />
                <span className="truncate">
                  {photo.attribution || 'Verified Photo'}
                </span>
              </span>
            )
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-white/90 text-[10px] font-medium truncate">
              <MapPin className="w-2.5 h-2.5 shrink-0 text-indigo-300" />
              <span>{compact ? 'OSM View' : 'Street Map View'}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
};
