import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bike,
  Car,
  Clock,
  ExternalLink,
  Footprints,
  Loader2,
  MapPin,
  Navigation,
  Route,
  X,
} from 'lucide-react';
import { LocationCoords, Place, RouteDirections, TravelMode } from '../types';
import { calculateOsrmDirections } from '../services/osmApiService';
import { CATEGORY_CONFIG } from '../utils/categoryConfig';
import {
  calculateDistanceKm,
  formatDistance,
  getOsmDirectionsUrl,
} from '../utils/geoUtils';
import { LocationImage } from './LocationImage';

interface DirectionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  origin: LocationCoords;
  destinationPlace: Place | null;
  onShowRouteOnMap?: (geometry: Array<[number, number]>) => void;
}

export const DirectionsModal: React.FC<DirectionsModalProps> = ({
  isOpen,
  onClose,
  origin,
  destinationPlace,
  onShowRouteOnMap,
}) => {
  const [travelMode, setTravelMode] = useState<TravelMode>('DRIVING');
  const [directions, setDirections] = useState<RouteDirections | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !destinationPlace) return;

    const controller = new AbortController();
    setIsLoading(true);
    setRouteError(null);

    calculateOsrmDirections(
      origin,
      destinationPlace.location,
      destinationPlace.name,
      travelMode,
      controller.signal
    )
      .then((result) => {
        setDirections(result);
      })
      .catch((err: unknown) => {
        if ((err as Error)?.name !== 'AbortError') {
          setDirections(null);
          setRouteError(
            (err as Error)?.message ||
              'OSRM routing service could not calculate a route.'
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [isOpen, origin, destinationPlace, travelMode]);

  if (!isOpen || !destinationPlace) return null;

  const modes: Array<{
    id: TravelMode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'DRIVING', label: 'Drive', icon: <Car className="w-4 h-4" /> },
    { id: 'WALKING', label: 'Walk', icon: <Footprints className="w-4 h-4" /> },
    { id: 'BICYCLING', label: 'Cycle', icon: <Bike className="w-4 h-4" /> },
  ];

  const fallbackOsmUrl = getOsmDirectionsUrl(
    origin,
    destinationPlace.location,
    travelMode
  );

  const straightLineKm = calculateDistanceKm(
    origin.lat,
    origin.lng,
    destinationPlace.location.lat,
    destinationPlace.location.lng
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
      />

      <div className="flex min-h-full items-center justify-center p-4 text-center">
        <div className="w-full max-w-xl transform overflow-hidden rounded-3xl bg-white dark:bg-slate-900 text-left align-middle shadow-2xl transition-all border border-slate-200 dark:border-slate-800 animate-fade-in">
          {/* Header */}
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                <Route className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                  Route &amp; Directions (OSRM)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Navigating to {destinationPlace.name}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Destination Overview with Real Photo */}
          <div className="px-6 pt-5">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex-1 min-w-0 order-2 sm:order-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 border border-slate-200/80 dark:border-slate-700">
                    <span>{CATEGORY_CONFIG[destinationPlace.category].emoji}</span>
                    <span>
                      {destinationPlace.subCategory ||
                        CATEGORY_CONFIG[destinationPlace.category].label}
                    </span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {formatDistance(straightLineKm)} away
                  </span>
                </div>
                <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {destinationPlace.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                  {destinationPlace.address ||
                    `${destinationPlace.location.lat.toFixed(5)}, ${destinationPlace.location.lng.toFixed(5)}`}
                </p>
              </div>

              <div className="order-1 sm:order-2 shrink-0">
                <LocationImage
                  locationData={destinationPlace}
                  eager
                  compact
                  className="w-full h-32 sm:w-32 sm:h-24 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Mode Selector */}
          <div className="px-6 pt-4">
            <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
              {modes.map((m) => {
                const isSelected = travelMode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setTravelMode(m.id)}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body */}
          <div className="p-6">
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                <p className="text-xs font-medium">
                  Fetching route from OSRM demo server...
                </p>
              </div>
            ) : routeError ? (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs space-y-2 text-amber-900 dark:text-amber-100">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Live OSRM Route Unavailable</p>
                    <p className="opacity-90 mt-0.5">{routeError}</p>
                    <p className="mt-1 font-semibold">
                      Straight-line distance: {formatDistance(straightLineKm)}
                    </p>
                  </div>
                </div>
              </div>
            ) : directions ? (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/30">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xl font-extrabold text-indigo-950 dark:text-indigo-100">
                        {directions.durationText}
                      </p>
                      <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">
                        Route Distance: {directions.distanceText}
                      </p>
                    </div>
                  </div>

                  {onShowRouteOnMap && directions.geometry.length > 1 && (
                    <button
                      onClick={() => {
                        onShowRouteOnMap(directions.geometry);
                        onClose();
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Show Route on Map</span>
                    </button>
                  )}
                </div>

                {/* Turn-by-Turn Steps */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Turn-by-Turn Steps
                    </h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                      OSRM Demo Server
                    </span>
                  </div>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {directions.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-start gap-2.5 text-xs"
                      >
                        <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="flex-1">
                          <p className="text-slate-700 dark:text-slate-200 font-medium">
                            {step.instructions}
                          </p>
                          {(step.distance || step.duration) && (
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {step.distance} {step.duration && `• ${step.duration}`}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Close
            </button>
            <a
              href={directions?.osmDirectionsUrl || fallbackOsmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/30 transition-all"
            >
              <Navigation className="w-4 h-4" />
              <span>Open in OpenStreetMap</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
