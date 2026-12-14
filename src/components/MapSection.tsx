import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  ExternalLink,
  Layers,
  Compass,
  Route,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  DataProvider,
  LocationCoords,
  Place,
  PlaceCategory,
  SearchFilters,
} from '../types';
import { isGoogleMapsReady } from '../services/googleMapsService';
import { formatDistance, formatPriceLevel } from '../utils/geoUtils';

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
  dataProvider: DataProvider;
  onOpenApiKeyModal: () => void;
  mapLayout: 'split' | 'map-only' | 'grid-only';
  onLayoutChange: (layout: 'split' | 'map-only' | 'grid-only') => void;
}

function getZoomForRadius(radiusMeters: number): number {
  if (radiusMeters <= 1000) return 15;
  if (radiusMeters <= 2000) return 14;
  if (radiusMeters <= 5000) return 13;
  if (radiusMeters <= 10000) return 12;
  return 11;
}

const CATEGORY_COLORS: Record<PlaceCategory, string> = {
  temple: '#ea580c',
  restaurant: '#dc2626',
  hotel: '#2563eb',
  cafe: '#16a34a',
};

const CATEGORY_EMOJIS: Record<PlaceCategory, string> = {
  temple: '🛕',
  restaurant: '🍽️',
  hotel: '🏨',
  cafe: '☕',
};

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
  dataProvider,
  onOpenApiKeyModal,
}) => {
  const googleContainerRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const googleMarkersRef = useRef<google.maps.Marker[]>([]);
  const googleUserMarkerRef = useRef<google.maps.Marker | null>(null);
  const googleCircleRef = useRef<google.maps.Circle | null>(null);

  const leafletContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const leafletTileLayerRef = useRef<L.TileLayer | null>(null);
  const leafletMarkersLayerRef = useRef<L.LayerGroup | null>(null);

  const [mapType, setMapType] = useState<'roadmap' | 'satellite'>('roadmap');

  // Google Maps lifecycle when API key is active
  useEffect(() => {
    if (!isLiveGoogleMaps) {
      googleMarkersRef.current.forEach((m) => m.setMap(null));
      googleMarkersRef.current = [];
      googleUserMarkerRef.current?.setMap(null);
      googleCircleRef.current?.setMap(null);
      googleMapRef.current = null;
      return;
    }

    if (!googleContainerRef.current || !isGoogleMapsReady() || !(window as any).google?.maps) {
      return;
    }

    const zoom = getZoomForRadius(filters.radius || 5000);

    if (!googleMapRef.current) {
      googleMapRef.current = new google.maps.Map(googleContainerRef.current, {
        center: { lat: currentLocation.lat, lng: currentLocation.lng },
        zoom,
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
      googleMapRef.current.setZoom(zoom);
    }

    if (googleCircleRef.current) {
      googleCircleRef.current.setMap(null);
    }
    googleCircleRef.current = new google.maps.Circle({
      strokeColor: '#6366f1',
      strokeOpacity: 0.6,
      strokeWeight: 1.5,
      fillColor: '#818cf8',
      fillOpacity: 0.08,
      map: googleMapRef.current,
      center: { lat: currentLocation.lat, lng: currentLocation.lng },
      radius: filters.radius || 5000,
    });

    googleMarkersRef.current.forEach((m) => m.setMap(null));
    googleMarkersRef.current = [];

    if (googleUserMarkerRef.current) googleUserMarkerRef.current.setMap(null);
    googleUserMarkerRef.current = new google.maps.Marker({
      position: { lat: currentLocation.lat, lng: currentLocation.lng },
      map: googleMapRef.current,
      title: 'Search Center',
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 9,
        fillColor: '#4f46e5',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 3,
      },
    });

    places.forEach((p) => {
      const marker = new google.maps.Marker({
        position: { lat: p.location.lat, lng: p.location.lng },
        map: googleMapRef.current,
        title: p.name,
        icon: {
          path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
          fillColor: CATEGORY_COLORS[p.category] || '#4f46e5',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 1.5,
          scale: selectedPlace?.id === p.id ? 2.0 : 1.6,
          anchor: new google.maps.Point(12, 24),
        },
      });

      marker.addListener('click', () => {
        onSelectPlace(p);
        googleMapRef.current?.panTo({
          lat: p.location.lat,
          lng: p.location.lng,
        });
      });

      googleMarkersRef.current.push(marker);
    });
  }, [currentLocation, places, isLiveGoogleMaps, filters.radius, selectedPlace?.id]);

  // Leaflet OpenStreetMap lifecycle when Google Maps is not active
  useEffect(() => {
    if (isLiveGoogleMaps) {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
        leafletTileLayerRef.current = null;
        leafletMarkersLayerRef.current = null;
      }
      return;
    }

    if (!leafletContainerRef.current) return;

    const zoom = getZoomForRadius(filters.radius || 5000);

    if (!leafletMapRef.current) {
      const map = L.map(leafletContainerRef.current, {
        center: [currentLocation.lat, currentLocation.lng],
        zoom,
        zoomControl: false,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);
      leafletMarkersLayerRef.current = L.layerGroup().addTo(map);
      leafletMapRef.current = map;
    } else {
      leafletMapRef.current.setView(
        [currentLocation.lat, currentLocation.lng],
        zoom,
        { animate: true }
      );
    }

    // Update tile layer for roadmap vs satellite
    if (leafletTileLayerRef.current) {
      leafletTileLayerRef.current.remove();
    }
    const tileUrl =
      mapType === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution =
      mapType === 'satellite'
        ? 'Imagery &copy; Esri'
        : '&copy; OpenStreetMap contributors';

    leafletTileLayerRef.current = L.tileLayer(tileUrl, {
      attribution,
        maxZoom: 19,
      }
    ).addTo(leafletMapRef.current);

    // Clear & re-render radius circle, user pin, and place markers
    const layerGroup = leafletMarkersLayerRef.current;
    if (!layerGroup) return;
    layerGroup.clearLayers();

    L.circle([currentLocation.lat, currentLocation.lng], {
      radius: filters.radius || 5000,
      color: '#6366f1',
      weight: 1.5,
      opacity: 0.6,
      fillColor: '#818cf8',
      fillOpacity: 0.08,
    }).addTo(layerGroup);

    const userIcon = L.divIcon({
      className: 'leaflet-user-pin',
      html: `<div style="width:18px;height:18px;border-radius:9999px;background:#4f46e5;border:3px solid #fff;box-shadow:0 0 0 6px rgba(79,70,229,0.28);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    L.marker([currentLocation.lat, currentLocation.lng], {
      icon: userIcon,
      zIndexOffset: 500,
    })
      .bindTooltip('Search Center', { direction: 'top' })
      .addTo(layerGroup);

    places.forEach((p) => {
      const isSelected = selectedPlace?.id === p.id;
      const color = CATEGORY_COLORS[p.category] || '#4f46e5';
      const emoji = CATEGORY_EMOJIS[p.category] || '📍';

      const pinIcon = L.divIcon({
        className: 'leaflet-place-pin',
        html: `<div style="
          display:inline-flex;
          align-items:center;
          gap:4px;
          padding:${isSelected ? '5px 10px' : '3px 8px'};
          border-radius:9999px;
          background:${isSelected ? '#0f172a' : color};
          color:#ffffff;
          border:2px solid #ffffff;
          box-shadow:0 4px 12px rgba(15,23,42,0.32);
          font-size:11px;
          font-weight:700;
          white-space:nowrap;
          transform:translate(-50%,-100%);
        ">
          <span>${emoji}</span>
          <span style="max-width:110px;overflow:hidden;text-overflow:ellipsis;">${p.name.replace(
            /</g,
            '&lt;'
          )}</span>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([p.location.lat, p.location.lng], {
        icon: pinIcon,
        zIndexOffset: isSelected ? 900 : 100,
      });

      marker.on('click', () => {
        onSelectPlace(p);
        leafletMapRef.current?.panTo([p.location.lat, p.location.lng], {
          animate: true,
        });
      });

      marker.addTo(layerGroup);
    });
  }, [
    currentLocation,
    places,
    isLiveGoogleMaps,
    filters.radius,
    mapType,
    selectedPlace?.id,
  ]);

  // Cleanup Leaflet on unmount
  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Center active map when selectedPlace changes
  useEffect(() => {
    if (!selectedPlace) return;
    if (isLiveGoogleMaps && googleMapRef.current) {
      googleMapRef.current.panTo({
        lat: selectedPlace.location.lat,
        lng: selectedPlace.location.lng,
      });
      googleMapRef.current.setZoom(16);
    } else if (!isLiveGoogleMaps && leafletMapRef.current) {
      leafletMapRef.current.setView(
        [selectedPlace.location.lat, selectedPlace.location.lng],
        16,
        { animate: true }
      );
    }
  }, [selectedPlace, isLiveGoogleMaps]);

  const handleToggleMapType = () => {
    const nextType = mapType === 'roadmap' ? 'satellite' : 'roadmap';
    setMapType(nextType);
    if (googleMapRef.current) {
      googleMapRef.current.setMapTypeId(nextType);
    }
  };

  const providerBadge =
    dataProvider === 'google'
      ? 'Google Maps'
      : dataProvider === 'osm'
      ? 'OSM Live'
      : 'Curated';

  return (
    <div
      id="map-view-section"
      className="relative w-full h-[450px] sm:h-[550px] lg:h-[600px] rounded-2xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 group"
    >
      {/* Google Maps Container */}
      <div
        ref={googleContainerRef}
        className={`w-full h-full z-0 ${isLiveGoogleMaps ? 'block' : 'hidden'}`}
      />

      {/* Interactive OpenStreetMap (Leaflet) Container */}
      <div
        ref={leafletContainerRef}
        className={`w-full h-full z-0 ${isLiveGoogleMaps ? 'hidden' : 'block'}`}
      />

      {/* Top Floating Bar */}
      <div className="absolute top-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <Compass className="w-4 h-4 text-indigo-600 animate-spin-slow" />
          <span>{places.length} markers</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="text-slate-500 dark:text-slate-400">
            {currentLocation.name
              ? currentLocation.name.split(',')[0]
              : 'Current Location'}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {providerBadge}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={onRecenter}
            className="p-2.5 rounded-xl glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 transition-all"
            title="Recenter on Search Location"
          >
            <Crosshair className="w-4 h-4" />
          </button>

          <button
            onClick={handleToggleMapType}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-all"
            title="Toggle Map Type"
          >
            <Layers className="w-4 h-4 text-indigo-500" />
            <span className="capitalize">
              {mapType === 'roadmap' ? 'Satellite' : 'Map'}
            </span>
          </button>

          {!isLiveGoogleMaps && (
            <button
              onClick={onOpenApiKeyModal}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-md text-xs font-bold transition-all"
              title="Optionally connect Google Maps API Key"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Google API Key</span>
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
