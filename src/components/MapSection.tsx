import React, { useEffect, useRef, useState } from 'react';
import { 
  MapPin, 
  Navigation, 
  Maximize2, 
  Minimize2, 
  Layers, 
  Crosshair, 
  ExternalLink, 
  Info,
  Compass,
  Star,
  Clock,
  Sparkles,
  Route
} from 'lucide-react';
import { LocationCoords, Place, PlaceCategory, SearchFilters } from '../types';
import { isGoogleMapsReady } from '../services/googleMapsService';
import { formatDistance, formatPriceLevel, getGoogleMapsUrl } from '../utils/geoUtils';

interface MapSectionProps {
  currentLocation: LocationCoords;
  places: Place[];
  selectedPlace: Place | null;
  onSelectPlace: (place: Place | null) => void;
  onRequestDirections: (place: Place) => void;
  onRequestDetails: (place: Place) => void;
  onRecenter: () => void;
  filters: SearchFilters;
  isLiveGoogleMaps: boolean;
  onOpenApiKeyModal: () => void;
  mapLayout: 'split' | 'map-only' | 'grid-only';
  onLayoutChange: (layout: 'split' | 'map-only' | 'grid-only') => void;
}

export const MapSection: React.FC<MapSectionProps> = ({
  currentLocation,
  places,
  selectedPlace,
  onSelectPlace,
  onRequestDirections,
  onRequestDetails,
  onRecenter,
  filters,
  isLiveGoogleMaps,
  onOpenApiKeyModal,
  mapLayout,
  onLayoutChange,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const userMarkerRef = useRef<google.maps.Marker | null>(null);
  const circleRef = useRef<google.maps.Circle | null>(null);

  const [mapType, setMapType] = useState<'roadmap' | 'satellite'>('roadmap');
  const [zoomLevel, setZoomLevel] = useState<number>(14);

  // Initialize or update live Google Map if API is available
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (isGoogleMapsReady() && (window as any).google?.maps) {
      if (!googleMapRef.current) {
        googleMapRef.current = new google.maps.Map(mapContainerRef.current, {
          center: { lat: currentLocation.lat, lng: currentLocation.lng },
          zoom: 14,
          mapTypeId: mapType,
          disableDefaultUI: false,
          zoomControl: true,
          streetViewControl: true,
          mapTypeControl: false,
          fullscreenControl: false,
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'on' }],
            },
          ],
        });
      } else {
        googleMapRef.current.panTo({
          lat: currentLocation.lat,
          lng: currentLocation.lng,
        });
      }

      // Draw or update search radius circle
      if (circleRef.current) {
        circleRef.current.setMap(null);
      }
      circleRef.current = new google.maps.Circle({
        strokeColor: '#6366f1',
        strokeOpacity: 0.6,
        strokeWeight: 1.5,
        fillColor: '#818cf8',
        fillOpacity: 0.08,
        map: googleMapRef.current,
        center: { lat: currentLocation.lat, lng: currentLocation.lng },
        radius: filters.radius || 5000,
      });

      // Clear existing markers
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];

      // Place user marker
      if (userMarkerRef.current) userMarkerRef.current.setMap(null);
      userMarkerRef.current = new google.maps.Marker({
        position: { lat: currentLocation.lat, lng: currentLocation.lng },
        map: googleMapRef.current,
        title: 'You are here',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 9,
          fillColor: '#4f46e5',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 3,
        },
      });

      // Category marker colors
      const categoryColors: Record<PlaceCategory, string> = {
        temple: '#ea580c',
        restaurant: '#dc2626',
        hotel: '#2563eb',
        cafe: '#16a34a',
      };

      // Place markers for nearby spots
      places.forEach((p) => {
        const marker = new google.maps.Marker({
          position: { lat: p.location.lat, lng: p.location.lng },
          map: googleMapRef.current,
          title: p.name,
          icon: {
            path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
            fillColor: categoryColors[p.category] || '#4f46e5',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 1.5,
            scale: 1.6,
            anchor: new google.maps.Point(12, 24),
          },
        });

        marker.addListener('click', () => {
          onSelectPlace(p);
          if (googleMapRef.current) {
            googleMapRef.current.panTo({ lat: p.location.lat, lng: p.location.lng });
          }
        });

        markersRef.current.push(marker);
      });
    }
  }, [currentLocation, places, isLiveGoogleMaps, filters.radius]);

  // Handle selected place centering
  useEffect(() => {
    if (selectedPlace && googleMapRef.current) {
      googleMapRef.current.panTo({
        lat: selectedPlace.location.lat,
        lng: selectedPlace.location.lng,
      });
      googleMapRef.current.setZoom(16);
    }
  }, [selectedPlace]);

  // Handle Map Type change
  const handleToggleMapType = () => {
    const nextType = mapType === 'roadmap' ? 'satellite' : 'roadmap';
    setMapType(nextType);
    if (googleMapRef.current) {
      googleMapRef.current.setMapTypeId(nextType);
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

  const getCategoryColor = (cat: PlaceCategory) => {
    switch (cat) {
      case 'temple': return 'bg-amber-500 text-white';
      case 'restaurant': return 'bg-rose-500 text-white';
      case 'hotel': return 'bg-blue-600 text-white';
      case 'cafe': return 'bg-emerald-600 text-white';
    }
  };

  return (
    <div className="relative w-full h-[450px] sm:h-[550px] lg:h-[600px] rounded-2xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 group">
      {/* Real Google Maps Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Stylized Vector Simulation Map for when Google API key is pending or loading */}
      {!isLiveGoogleMaps && (
        <div className="absolute inset-0 w-full h-full bg-[#f8fafc] dark:bg-[#090d16] overflow-hidden pointer-events-auto">
          {/* Subtle grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.4] dark:opacity-[0.2]"
            style={{
              backgroundImage: `radial-gradient(circle, #94a3b8 1px, transparent 1px)`,
              backgroundSize: '28px 28px',
            }}
          />

          {/* Road-like decorative vector curves */}
          <svg className="absolute inset-0 w-full h-full opacity-30 dark:opacity-20 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
            <path d="M-50,200 Q200,100 500,280 T1000,220 T1500,350" fill="none" stroke="#64748b" strokeWidth="12" strokeLinecap="round" />
            <path d="M200,-50 Q300,300 450,500 T800,800" fill="none" stroke="#94a3b8" strokeWidth="8" strokeDasharray="6 6" />
            <path d="M700,50 Q600,250 850,450 T1200,600" fill="none" stroke="#64748b" strokeWidth="10" />
          </svg>

          {/* Interactive Radius Circle Graphic */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] sm:w-[460px] h-[340px] sm:h-[460px] rounded-full border border-indigo-400/40 bg-indigo-500/5 animate-pulse-subtle pointer-events-none flex items-center justify-center">
            <span className="absolute bottom-2 text-[10px] font-semibold text-indigo-500/80 uppercase tracking-widest">
              Search Radius: {(filters.radius / 1000)} km
            </span>
          </div>

          {/* Center User Pin */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center pointer-events-none">
            <div className="w-5 h-5 rounded-full bg-indigo-600 border-2 border-white dark:border-slate-900 shadow-md user-location-pin" />
            <span className="mt-1 px-2 py-0.5 rounded-full bg-slate-900/90 text-white text-[10px] font-bold shadow-sm backdrop-blur-sm">
              You Are Here
            </span>
          </div>

          {/* Markers scattered realistically relative to center */}
          {places.map((place, idx) => {
            const isSelected = selectedPlace?.id === place.id;
            // Project delta coordinates into UI percentage offset
            const deltaLat = place.location.lat - currentLocation.lat;
            const deltaLng = place.location.lng - currentLocation.lng;
            const leftPct = 50 + deltaLng * 1200;
            const topPct = 50 - deltaLat * 1200;

            // Clamping inside view
            const clampedLeft = Math.max(10, Math.min(90, leftPct));
            const clampedTop = Math.max(12, Math.min(88, topPct));

            return (
              <div
                key={place.id}
                style={{ left: `${clampedLeft}%`, top: `${clampedTop}%` }}
                className="absolute z-20 -translate-x-1/2 -translate-y-full cursor-pointer transition-transform duration-200 hover:scale-125"
                onClick={() => onSelectPlace(place)}
              >
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full shadow-lg border-2 transition-all ${
                    isSelected
                      ? 'ring-4 ring-indigo-500/40 scale-110 border-white bg-slate-900 text-white z-30'
                      : 'border-white dark:border-slate-900 ' + getCategoryColor(place.category)
                  }`}
                >
                  <span className="text-xs">{getCategoryEmoji(place.category)}</span>
                  <span className="text-xs font-bold whitespace-nowrap max-w-[120px] truncate">
                    {place.name}
                  </span>
                </div>
                {/* Pin pointer triangle */}
                <div className="w-2.5 h-2.5 mx-auto -mt-1 rotate-45 bg-current border-r border-b border-white" />
              </div>
            );
          })}
        </div>
      )}

      {/* Top Floating Bar: Controls & API Key Notice */}
      <div className="absolute top-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Left Notice pill */}
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <Compass className="w-4 h-4 text-indigo-600 animate-spin-slow" />
          <span>{places.length} markers displayed</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="text-slate-500 dark:text-slate-400">
            {currentLocation.name ? currentLocation.name.split(',')[0] : 'Current Location'}
          </span>
        </div>

        {/* Right Floating Actions */}
        <div className="pointer-events-auto flex items-center gap-2">
          {/* Recenter Button */}
          <button
            onClick={onRecenter}
            className="p-2.5 rounded-xl glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 transition-all"
            title="Recenter on My Location"
          >
            <Crosshair className="w-4 h-4" />
          </button>

          {/* Map Layer Satellite Toggle */}
          <button
            onClick={handleToggleMapType}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-all"
            title="Toggle Map Type"
          >
            <Layers className="w-4 h-4 text-indigo-500" />
            <span className="capitalize">{mapType === 'roadmap' ? 'Satellite' : 'Map'}</span>
          </button>

          {/* Google Maps API Settings button */}
          {!isLiveGoogleMaps && (
            <button
              onClick={onOpenApiKeyModal}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-md text-xs font-bold transition-all"
              title="Configure Google Maps API Key"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Enable Google Maps</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Floating Info Card for Selected Place */}
      {selectedPlace && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:max-w-md z-30 pointer-events-auto animate-fade-in">
          <div className="glass-panel p-4 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 backdrop-blur-md">
            <div className="flex items-start gap-3.5">
              <img
                src={selectedPlace.photos[0]}
                alt={selectedPlace.name}
                className="w-16 h-16 rounded-xl object-cover shrink-0 shadow-sm"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400">
                    {selectedPlace.category}
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {formatDistance(selectedPlace.distanceKm)}
                  </span>
                </div>

                <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate mt-1">
                  {selectedPlace.name}
                </h4>

                <div className="flex items-center gap-2 mt-1 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{selectedPlace.rating}</span>
                  </div>
                  <span>({selectedPlace.userRatingsTotal.toLocaleString()})</span>
                  {selectedPlace.priceLevel && (
                    <span className="font-bold text-slate-500">
                      • {formatPriceLevel(selectedPlace.priceLevel)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Action buttons on the selected card */}
            <div className="mt-3.5 pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                onClick={() => onRequestDetails(selectedPlace)}
                className="flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-center transition-colors"
              >
                View Details
              </button>

              <button
                onClick={() => onRequestDirections(selectedPlace)}
                className="flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <Route className="w-3.5 h-3.5" />
                <span>Directions</span>
              </button>

              <a
                href={selectedPlace.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                title="Open in Google Maps"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
