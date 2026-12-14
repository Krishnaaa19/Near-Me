import React, { useState, useEffect } from 'react';
import { 
  X, 
  Route, 
  Car, 
  Footprints, 
  Bus, 
  Bike, 
  ExternalLink, 
  Navigation, 
  Clock, 
  MapPin, 
  Loader2,
  ChevronRight
} from 'lucide-react';
import { LocationCoords, Place, RouteDirections } from '../types';
import { calculateRouteDirections } from '../services/googleMapsService';

interface DirectionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  origin: LocationCoords;
  destinationPlace: Place | null;
}

export const DirectionsModal: React.FC<DirectionsModalProps> = ({
  isOpen,
  onClose,
  origin,
  destinationPlace,
}) => {
  const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING'>('DRIVING');
  const [directions, setDirections] = useState<RouteDirections | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isOpen || !destinationPlace) return;
    let isCancelled = false;
    setIsLoading(true);

    calculateRouteDirections(
      origin,
      destinationPlace.location,
      destinationPlace.name,
      travelMode
    ).then((result) => {
      if (!isCancelled) {
        setDirections(result);
        setIsLoading(false);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, origin, destinationPlace, travelMode]);

  if (!isOpen || !destinationPlace) return null;

  const modes: Array<{
    id: 'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING';
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'DRIVING', label: 'Drive', icon: <Car className="w-4 h-4" /> },
    { id: 'WALKING', label: 'Walk', icon: <Footprints className="w-4 h-4" /> },
    { id: 'TRANSIT', label: 'Transit', icon: <Bus className="w-4 h-4" /> },
    { id: 'BICYCLING', label: 'Ride', icon: <Bike className="w-4 h-4" /> },
  ];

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
                  Route & Directions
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

          {/* Travel Mode Pills */}
          <div className="px-6 pt-5">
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

          {/* Summary Box */}
          <div className="p-6">
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                <p className="text-xs font-medium">Calculating optimal route...</p>
              </div>
            ) : directions ? (
              <div className="space-y-5">
                {/* Duration & Distance Highlight */}
                <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/30">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xl font-extrabold text-indigo-950 dark:text-indigo-100">
                        {directions.durationText}
                      </p>
                      <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">
                        Total Distance: {directions.distanceText}
                      </p>
                    </div>
                  </div>

                  <a
                    href={directions.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all"
                  >
                    <span>Open Live GPS</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Route Endpoints Timeline */}
                <div className="relative pl-6 space-y-4 border-l-2 border-dashed border-indigo-200 dark:border-indigo-800 ml-3 py-1">
                  {/* Origin */}
                  <div className="relative">
                    <span className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-slate-400 border-2 border-white dark:border-slate-900" />
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Starting Point</p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {origin.name || `${origin.lat.toFixed(4)}, ${origin.lng.toFixed(4)}`}
                    </p>
                  </div>

                  {/* Destination */}
                  <div className="relative">
                    <span className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-indigo-600 border-2 border-white dark:border-slate-900" />
                    <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Destination</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {destinationPlace.name}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{destinationPlace.address}</p>
                  </div>
                </div>

                {/* Step by Step list */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Turn-by-Turn Guide
                    </h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                      {directions.provider === 'google'
                        ? 'Google Directions'
                        : directions.provider === 'osm'
                        ? 'OSRM Live Routing'
                        : 'Estimated Route'}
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

          {/* Footer Action */}
          <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              Close
            </button>
            {directions && (
              <a
                href={directions.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/30 transition-all hover:scale-[1.02]"
              >
                <Navigation className="w-4 h-4" />
                <span>Start Turn-by-Turn</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
