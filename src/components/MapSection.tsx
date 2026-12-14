import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import {
  AlertTriangle,
  Compass,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
  Route,
  Search,
  X,
} from 'lucide-react';
import { LocationCoords, MapBounds, Place, SearchFilters } from '../types';
import { CATEGORY_CONFIG } from '../utils/categoryConfig';
import { formatDistance } from '../utils/geoUtils';
import { LocationImage } from './LocationImage';

interface MapSectionProps {
  searchCenter: LocationCoords;
  userLocation: LocationCoords | null;
  activeViewportBounds: MapBounds | null;
  places: Place[];
  selectedPlace: Place | null;
  onSelectPlace: (place: Place | null) => void;
  onRequestDirections: (place: Place) => void;
  onRequestDetails: (place: Place) => void;
  onRecenter: () => void;
  onSearchViewport: (bounds: MapBounds, center: LocationCoords) => void;
  onUseCurrentLocation: () => void;
  isLocating: boolean;
  filters: SearchFilters;
  activeRouteGeometry?: Array<[number, number]> | null;
  onClearRoute?: () => void;
}

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

function getZoomForRadius(radiusMeters: number): number {
  if (radiusMeters <= 1000) return 15;
  if (radiusMeters <= 3000) return 14;
  if (radiusMeters <= 5000) return 13;
  return 12;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const MapSection: React.FC<MapSectionProps> = ({
  searchCenter,
  userLocation,
  activeViewportBounds,
  places,
  selectedPlace,
  onSelectPlace,
  onRequestDirections,
  onRequestDetails,
  onRecenter,
  onSearchViewport,
  onUseCurrentLocation,
  isLocating,
  filters,
  activeRouteGeometry,
  onClearRoute,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const clusterGroupRef = useRef<L.MarkerClusterGroup | null>(null);
  const routeGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map());
  const onSelectPlaceRef = useRef(onSelectPlace);
  onSelectPlaceRef.current = onSelectPlace;

  const [isTilesLoading, setIsTilesLoading] = useState(true);
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const [hasMovedViewport, setHasMovedViewport] = useState(false);

  // Initialize Leaflet + MarkerClusterGroup once with StrictMode-safe cleanup
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [searchCenter.lat, searchCenter.lng],
      zoom: getZoomForRadius(filters.radius),
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tileLayer = L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    });

    tileLayer.on('loading', () => setIsTilesLoading(true));
    tileLayer.on('load', () => {
      setIsTilesLoading(false);
      setTileErrorCount(0);
    });
    tileLayer.on('tileerror', () => {
      setIsTilesLoading(false);
      setTileErrorCount((prev) => prev + 1);
    });

    tileLayer.addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    const clusterGroup = L.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 48,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      disableClusteringAtZoom: 17,
    }).addTo(map);
    const routeGroup = L.layerGroup().addTo(map);

    map.on('dragend zoomend', () => {
      setHasMovedViewport(true);
    });

    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    overlayGroupRef.current = overlayGroup;
    clusterGroupRef.current = clusterGroup;
    routeGroupRef.current = routeGroup;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      map.off();
      clusterGroup.clearLayers();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
      clusterGroupRef.current = null;
      routeGroupRef.current = null;
      markersByIdRef.current.clear();
    };
  }, []);

  // Recenter when searchCenter or radius changes (skip auto-zoom if searching current viewport bounds)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!activeViewportBounds) {
      map.setView(
        [searchCenter.lat, searchCenter.lng],
        getZoomForRadius(filters.radius),
        { animate: true }
      );
    }
    setHasMovedViewport(false);
  }, [searchCenter.lat, searchCenter.lng, filters.radius, activeViewportBounds]);

  // Render overlays (radius/viewport + user GPS marker) and clustered place markers
  useEffect(() => {
    const map = mapRef.current;
    const overlayGroup = overlayGroupRef.current;
    const clusterGroup = clusterGroupRef.current;
    if (!map || !overlayGroup || !clusterGroup) return;

    overlayGroup.clearLayers();
    clusterGroup.clearLayers();
    markersByIdRef.current.clear();

    if (activeViewportBounds) {
      L.rectangle(
        [
          [activeViewportBounds.south, activeViewportBounds.west],
          [activeViewportBounds.north, activeViewportBounds.east],
        ],
        {
          color: '#4f46e5',
          weight: 1.5,
          dashArray: '5 5',
          fillOpacity: 0.03,
        }
      ).addTo(overlayGroup);
    } else {
      L.circle([searchCenter.lat, searchCenter.lng], {
        radius: filters.radius,
        color: '#6366f1',
        weight: 1.5,
        opacity: 0.65,
        fillColor: '#818cf8',
        fillOpacity: 0.08,
      }).addTo(overlayGroup);
    }

    if (
      !userLocation ||
      Math.abs(userLocation.lat - searchCenter.lat) > 0.0002 ||
      Math.abs(userLocation.lng - searchCenter.lng) > 0.0002
    ) {
      const centerIcon = L.divIcon({
        className: 'leaflet-search-center-pin',
        html: `<div style="width:14px;height:14px;border-radius:9999px;background:#0f172a;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.4);"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      L.marker([searchCenter.lat, searchCenter.lng], {
        icon: centerIcon,
        zIndexOffset: 400,
      })
        .bindTooltip(
          `Search Center${searchCenter.name ? `: ${searchCenter.name}` : ''}`,
          { direction: 'top' }
        )
        .addTo(overlayGroup);
    }

    if (userLocation) {
      if (
        typeof userLocation.accuracy === 'number' &&
        userLocation.accuracy > 0
      ) {
        L.circle([userLocation.lat, userLocation.lng], {
          radius: userLocation.accuracy,
          color: '#0ea5e9',
          weight: 1.5,
          dashArray: '4 4',
          fillColor: '#38bdf8',
          fillOpacity: 0.12,
        }).addTo(overlayGroup);
      }

      const gpsIcon = L.divIcon({
        className: 'leaflet-user-gps-pin',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0284c7;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(2,132,199,0.28);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      const accuracyLabel = userLocation.accuracy
        ? ` (±${Math.round(userLocation.accuracy)} m)`
        : '';

      L.marker([userLocation.lat, userLocation.lng], {
        icon: gpsIcon,
        zIndexOffset: 800,
      })
        .bindPopup(
          `<div style="font-size:12px;">
            <strong style="color:#0284c7;">Your Current Location</strong>${accuracyLabel}<br/>
            <span style="color:#475569;">${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}</span>
          </div>`
        )
        .addTo(overlayGroup);
    }

    const markersToAdd: L.Marker[] = [];

    places.forEach((place) => {
      const meta = CATEGORY_CONFIG[place.category];
      const isSelected = selectedPlace?.id === place.id;
      const color = meta.markerColor;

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
          box-shadow:0 4px 12px rgba(15,23,42,0.34);
          font-size:11px;
          font-weight:700;
          white-space:nowrap;
          transform:translate(-50%,-100%);
        ">
          <span>${meta.emoji}</span>
          <span style="max-width:115px;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
            place.name
          )}</span>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([place.location.lat, place.location.lng], {
        icon: pinIcon,
        zIndexOffset: isSelected ? 950 : 200,
      });

      const popupLines = [
        `<div style="min-width:185px;max-width:250px;font-size:12px;line-height:1.45;">`,
        `<div style="font-weight:800;color:#0f172a;font-size:13px;">${escapeHtml(place.name)}</div>`,
        `<div style="color:#4f46e5;font-weight:600;font-size:11px;margin-top:2px;">${escapeHtml(
          place.subCategory || meta.label
        )} • ${formatDistance(place.distanceKm)}</div>`,
      ];

      if (place.address) {
        popupLines.push(
          `<div style="color:#475569;margin-top:4px;">${escapeHtml(place.address)}</div>`
        );
      }

      if (place.openingHours) {
        popupLines.push(
          `<div style="color:#059669;font-size:11px;margin-top:3px;">Hours: ${escapeHtml(
            place.openingHours
          )}</div>`
        );
      }

      popupLines.push(
        `<div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <a href="${escapeHtml(
            place.osmUrl
          )}" target="_blank" rel="noopener noreferrer" style="color:#4f46e5;font-weight:700;text-decoration:none;font-size:11px;">View on OpenStreetMap ↗</a>
        </div>`,
        `</div>`
      );

      marker.bindPopup(popupLines.join(''), { offset: [0, -24] });

      marker.on('click', () => {
        onSelectPlaceRef.current(place);
      });

      markersToAdd.push(marker);
      markersByIdRef.current.set(place.id, marker);
    });

    clusterGroup.addLayers(markersToAdd);
  }, [
    places,
    searchCenter,
    userLocation,
    activeViewportBounds,
    filters.radius,
    selectedPlace?.id,
  ]);

  // Synchronize list selection with clustered map marker & popup
  useEffect(() => {
    const map = mapRef.current;
    const clusterGroup = clusterGroupRef.current;
    if (!map || !clusterGroup || !selectedPlace) return;

    const marker = markersByIdRef.current.get(selectedPlace.id);
    if (marker) {
      clusterGroup.zoomToShowLayer(marker, () => {
        marker.openPopup();
      });
    } else {
      map.panTo([selectedPlace.location.lat, selectedPlace.location.lng], {
        animate: true,
      });
    }
  }, [selectedPlace]);

  // Render OSRM route geometry if active
  useEffect(() => {
    const map = mapRef.current;
    const routeGroup = routeGroupRef.current;
    if (!map || !routeGroup) return;

    routeGroup.clearLayers();
    if (!activeRouteGeometry || activeRouteGeometry.length < 2) return;

    const polyline = L.polyline(activeRouteGeometry, {
      color: '#4f46e5',
      weight: 5,
      opacity: 0.85,
    }).addTo(routeGroup);

    map.fitBounds(polyline.getBounds(), { padding: [50, 50] });
  }, [activeRouteGeometry]);

  const handleSearchCurrentViewport = () => {
    const map = mapRef.current;
    if (!map) return;

    const b = map.getBounds();
    const c = map.getCenter();
    setHasMovedViewport(false);
    onSearchViewport(
      {
        south: b.getSouth(),
        west: b.getWest(),
        north: b.getNorth(),
        east: b.getEast(),
      },
      {
        lat: c.lat,
        lng: c.lng,
        name: 'Map Viewport',
        isUserGps: false,
      }
    );
  };

  const handleRetryTiles = () => {
    setTileErrorCount(0);
    setIsTilesLoading(true);
    tileLayerRef.current?.redraw();
  };

  const activeCategoryMeta = CATEGORY_CONFIG[filters.category];

  return (
    <div
      id="map-view-section"
      className="relative w-full h-[460px] sm:h-[550px] lg:h-[600px] rounded-2xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900"
    >
      <div ref={containerRef} className="w-full h-full z-0" />

      {isTilesLoading && (
        <div className="absolute inset-x-0 bottom-4 flex justify-center pointer-events-none z-20">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
            <span>Loading OpenStreetMap tiles...</span>
          </div>
        </div>
      )}

      {tileErrorCount >= 3 && (
        <div className="absolute top-16 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-30 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/95 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-100 shadow-lg flex items-start gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">Map tiles could not load</p>
            <p className="opacity-85 mt-0.5">
              Check your network connection or OpenStreetMap tile availability.
            </p>
          </div>
          <button
            onClick={handleRetryTiles}
            className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1 shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Top Floating Controls */}
      <div className="absolute top-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <Compass className="w-4 h-4 text-indigo-600" />
          <span>
            {places.length} {activeCategoryMeta.shortLabel}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="text-slate-500 dark:text-slate-400 max-w-[130px] truncate">
            {activeViewportBounds
              ? 'Current Viewport'
              : searchCenter.name ||
                `${searchCenter.lat.toFixed(3)}, ${searchCenter.lng.toFixed(3)}`}
          </span>
          <span className="hidden sm:inline px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            Clustered OSM
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {hasMovedViewport && (
            <button
              onClick={handleSearchCurrentViewport}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md text-xs font-bold transition-all"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search This Viewport</span>
            </button>
          )}

          {activeRouteGeometry && activeRouteGeometry.length > 0 && onClearRoute && (
            <button
              onClick={onClearRoute}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 text-white shadow-md text-xs font-bold hover:bg-slate-800 transition-all"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Route</span>
            </button>
          )}

          <button
            onClick={onUseCurrentLocation}
            disabled={isLocating}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 transition-all disabled:opacity-60"
            title="Use My Current Location"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            ) : (
              <Crosshair className="w-4 h-4 text-indigo-600" />
            )}
            <span className="hidden sm:inline">
              {isLocating ? 'Locating...' : 'Use My Current Location'}
            </span>
          </button>

          <button
            onClick={onRecenter}
            className="p-2.5 rounded-xl glass-panel shadow-md border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 transition-all"
            title="Recenter Map"
            aria-label="Recenter map"
          >
            <MapPin className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Selected Place Floating Card */}
      {selectedPlace && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:max-w-lg z-30 pointer-events-auto animate-fade-in">
          <div className="glass-panel p-4 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 backdrop-blur-md">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
              <div className="flex-1 min-w-0 order-2 sm:order-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 truncate">
                    <span>{CATEGORY_CONFIG[selectedPlace.category].emoji}</span>
                    <span className="truncate">
                      {selectedPlace.subCategory ||
                        CATEGORY_CONFIG[selectedPlace.category].label}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                    {formatDistance(selectedPlace.distanceKm)}
                  </span>
                </div>

                <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate mt-1.5">
                  {selectedPlace.name}
                </h4>

                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                  {selectedPlace.address ||
                    `${selectedPlace.location.lat.toFixed(5)}, ${selectedPlace.location.lng.toFixed(5)}`}
                </p>
              </div>

              <div className="order-1 sm:order-2 shrink-0">
                <LocationImage
                  locationData={selectedPlace}
                  eager
                  compact
                  showAttribution={false}
                  className="w-full h-32 sm:w-28 sm:h-24 rounded-xl"
                />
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
                href={selectedPlace.osmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                title="View on OpenStreetMap"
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
