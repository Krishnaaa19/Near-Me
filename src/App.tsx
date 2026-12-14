import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CategoryCards } from './components/CategoryCards';
import { MapSection } from './components/MapSection';
import { PlacesListSection } from './components/PlacesListSection';
import { PlaceDetailModal } from './components/PlaceDetailModal';
import { DirectionsModal } from './components/DirectionsModal';
import { FavoritesView } from './components/FavoritesView';
import { AboutSection } from './components/AboutSection';
import { Toast, ToastMessage } from './components/Toast';
import { Footer } from './components/Footer';

import {
  ActiveNavTab,
  GeolocationStatus,
  LocationCoords,
  Place,
  PlaceCategory,
  SearchFilters,
} from './types';
import { calculateDistanceKm, PRESET_CITIES } from './utils/geoUtils';
import { CATEGORY_LIST } from './utils/categoryConfig';
import {
  applyPlaceFiltersAndSort,
  reverseGeocodeNominatim,
  searchNearbyPlacesOverpass,
} from './services/osmApiService';
import { storageService } from './services/storageService';

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    storageService.getTheme()
  );
  const [activeTab, setActiveTab] = useState<ActiveNavTab>('home');

  // Initial search center (city view; never claimed as user's GPS location)
  const [searchCenter, setSearchCenter] = useState<LocationCoords>(
    PRESET_CITIES[0].coords
  );
  // Real browser GPS location (null until user explicitly clicks "Use My Current Location")
  const [userLocation, setUserLocation] = useState<LocationCoords | null>(null);
  const [geoStatus, setGeoStatus] = useState<GeolocationStatus>({
    state: 'idle',
  });

  const [filters, setFilters] = useState<SearchFilters>({
    category: 'restaurant',
    radius: 5000,
    vegOnly: false,
    wheelchairOnly: false,
    open24x7Only: false,
    hasContactOnly: false,
    hinduTemplesOnly: false,
    sortBy: 'nearest',
  });

  const [rawPlaces, setRawPlaces] = useState<Place[]>([]);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState<boolean>(true);
  const [placesError, setPlacesError] = useState<string | null>(null);

  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [detailsModalPlace, setDetailsModalPlace] = useState<Place | null>(
    null
  );
  const [directionsModalPlace, setDirectionsModalPlace] =
    useState<Place | null>(null);
  const [activeRouteGeometry, setActiveRouteGeometry] = useState<
    Array<[number, number]> | null
  >(null);

  const [favorites, setFavorites] = useState<Place[]>(() =>
    storageService.getFavorites()
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const searchAbortRef = useRef<AbortController | null>(null);

  const addToast = useCallback(
    (type: 'success' | 'error' | 'info', title: string, message?: string) => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    storageService.setTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Fetch category-specific nearby places from Overpass API with AbortController
  const fetchNearbyPlaces = useCallback(async () => {
    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setIsLoadingPlaces(true);
    setPlacesError(null);

    try {
      const results = await searchNearbyPlacesOverpass(
        searchCenter,
        filters,
        controller.signal
      );
      if (!controller.signal.aborted) {
        setRawPlaces(results);
      }
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') return;
      const msg =
        (err as Error)?.message ||
        'Could not fetch places from Overpass API.';
      setPlacesError(msg);
      setRawPlaces([]);
      addToast('error', 'Overpass Search Failed', msg);
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingPlaces(false);
      }
    }
  }, [
    searchCenter.lat,
    searchCenter.lng,
    filters.category,
    filters.radius,
    filters.hinduTemplesOnly,
    addToast,
  ]);

  useEffect(() => {
    fetchNearbyPlaces();
    return () => {
      searchAbortRef.current?.abort();
    };
  }, [fetchNearbyPlaces]);

  // Compute distances relative to userLocation (when available) or searchCenter, then apply client filters & sort
  const places = useMemo(() => {
    const refPoint = userLocation || searchCenter;
    const withDistance = rawPlaces.map((p) => ({
      ...p,
      distanceKm: calculateDistanceKm(
        refPoint.lat,
        refPoint.lng,
        p.location.lat,
        p.location.lng
      ),
      isFavorite: favorites.some((f) => f.id === p.id),
    }));
    return applyPlaceFiltersAndSort(withDistance, filters);
  }, [rawPlaces, userLocation, searchCenter, filters, favorites]);

  // Explicit Browser Geolocation handler (never runs automatically on load)
  const handleUseCurrentLocation = useCallback(() => {
    const isLocalhost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '[::1]';

    if (!window.isSecureContext && !isLocalhost) {
      const msg =
        'Geolocation requires a secure HTTPS connection (or localhost during development). Please search for a city or address instead.';
      setGeoStatus({ state: 'error', errorMessage: msg });
      addToast('error', 'Insecure Context', msg);
      return;
    }

    if (!('geolocation' in navigator)) {
      const msg =
        'Your browser does not support Geolocation. Please search for a city or address instead.';
      setGeoStatus({ state: 'error', errorMessage: msg });
      addToast('error', 'Geolocation Unsupported', msg);
      return;
    }

    setGeoStatus({ state: 'locating' });

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = pos.coords.accuracy;

        const baseCoords: LocationCoords = {
          lat,
          lng,
          accuracy,
          isUserGps: true,
          name: 'Current GPS Location',
        };

        setUserLocation(baseCoords);
        setSearchCenter(baseCoords);
        setSelectedPlace(null);
        setGeoStatus({ state: 'granted' });

        const resolvedLabel = await reverseGeocodeNominatim(lat, lng);
        if (resolvedLabel) {
          const labeledCoords: LocationCoords = {
            ...baseCoords,
            name: resolvedLabel,
          };
          setUserLocation(labeledCoords);
          setSearchCenter(labeledCoords);
          addToast(
            'success',
            'Location Detected',
            `Centered near ${resolvedLabel}.`
          );
        } else {
          addToast(
            'success',
            'Location Detected',
            `GPS coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}.`
          );
        }
      },
      (error) => {
        let title = 'Location Error';
        let msg =
          'Could not determine your current location. You can search for a city or address instead.';

        if (error.code === error.PERMISSION_DENIED) {
          title = 'Permission Denied';
          msg =
            'Location access was denied. Search for any city or address above to explore nearby places.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          title = 'Location Unavailable';
          msg =
            'Your device could not acquire a location fix. Please search for a city or address instead.';
        } else if (error.code === error.TIMEOUT) {
          title = 'Location Timeout';
          msg =
            'Location request timed out. Try again or search for a city or address above.';
        }

        setGeoStatus({ state: 'error', errorMessage: msg });
        addToast('info', title, msg);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 30000,
      }
    );
  }, [addToast]);

  const handleLocationChange = (coords: LocationCoords) => {
    setSearchCenter({ ...coords, isUserGps: false });
    setSelectedPlace(null);
    setActiveRouteGeometry(null);
  };

  const handleToggleFavorite = (place: Place) => {
    const isNowFavorite = storageService.toggleFavorite(place);
    setFavorites(storageService.getFavorites());

    if (isNowFavorite) {
      addToast('success', 'Saved to Favorites', `${place.name} has been added.`);
    } else {
      addToast(
        'info',
        'Removed from Favorites',
        `${place.name} was removed.`
      );
    }
  };

  const handleRemoveFavorite = (placeId: string) => {
    storageService.removeFavorite(placeId);
    setFavorites(storageService.getFavorites());
    addToast('info', 'Removed from Favorites');
  };

  const handleClearAllFavorites = () => {
    storageService.clearAllFavorites();
    setFavorites([]);
    addToast('info', 'Favorites Cleared', 'All saved places have been removed.');
  };

  const handleSelectCategory = (category: PlaceCategory) => {
    setSelectedPlace(null);
    setFilters((prev) => ({
      ...prev,
      category,
      vegOnly:
        category === 'restaurant' || category === 'cafe' ? prev.vegOnly : false,
      hinduTemplesOnly: category === 'temple' ? prev.hinduTemplesOnly : false,
    }));
  };

  const handleRecenter = () => {
    setSelectedPlace(null);
    if (userLocation) {
      setSearchCenter(userLocation);
      addToast('info', 'Map Recentered', 'Centered on your current location.');
    } else {
      fetchNearbyPlaces();
      addToast('info', 'Map Recentered', 'Refreshed active search center.');
    }
  };

  const routeOrigin = userLocation || searchCenter;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      <Toast toasts={toasts} onDismiss={dismissToast} />

      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        favoritesCount={favorites.length}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="flex-1">
        {activeTab === 'home' && (
          <>
            <HeroSection
              searchCenter={searchCenter}
              userLocation={userLocation}
              onLocationChange={handleLocationChange}
              filters={filters}
              onFilterChange={setFilters}
              onUseCurrentLocation={handleUseCurrentLocation}
              geoStatus={geoStatus}
              onSearchSubmit={(q) => storageService.addRecentSearch(q)}
            />

            <CategoryCards
              activeCategory={filters.category}
              onSelectCategory={handleSelectCategory}
              activeResultCount={places.length}
              isLoading={isLoadingPlaces}
            />

            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                    Interactive OpenStreetMap Explorer
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Click any marker to open its popup, highlight its card, or launch OSRM directions
                  </p>
                </div>
              </div>

              <MapSection
                searchCenter={searchCenter}
                userLocation={userLocation}
                places={places}
                selectedPlace={selectedPlace}
                onSelectPlace={setSelectedPlace}
                onRequestDirections={(p) => setDirectionsModalPlace(p)}
                onRequestDetails={(p) => setDetailsModalPlace(p)}
                onRecenter={handleRecenter}
                onSearchMapCenter={handleLocationChange}
                onUseCurrentLocation={handleUseCurrentLocation}
                isLocating={geoStatus.state === 'locating'}
                filters={filters}
                activeRouteGeometry={activeRouteGeometry}
                onClearRoute={() => setActiveRouteGeometry(null)}
              />
            </section>

            <PlacesListSection
              places={places}
              isLoading={isLoadingPlaces}
              errorMessage={placesError}
              onRetrySearch={fetchNearbyPlaces}
              filters={filters}
              onFilterChange={setFilters}
              selectedPlace={selectedPlace}
              onViewOnMap={(p) => {
                setSelectedPlace(p);
                const mapEl = document.getElementById('map-view-section');
                if (mapEl) {
                  mapEl.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              onGetDirections={(p) => setDirectionsModalPlace(p)}
              onViewDetails={(p) => setDetailsModalPlace(p)}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onExpandRadius={(r) =>
                setFilters((prev) => ({ ...prev, radius: r }))
              }
              distanceFromUser={Boolean(userLocation)}
            />
          </>
        )}

        {activeTab === 'explore' && (
          <div className="py-4">
            <HeroSection
              searchCenter={searchCenter}
              userLocation={userLocation}
              onLocationChange={handleLocationChange}
              filters={filters}
              onFilterChange={setFilters}
              onUseCurrentLocation={handleUseCurrentLocation}
              geoStatus={geoStatus}
              onSearchSubmit={(q) => storageService.addRecentSearch(q)}
            />

            <CategoryCards
              activeCategory={filters.category}
              onSelectCategory={handleSelectCategory}
              activeResultCount={places.length}
              isLoading={isLoadingPlaces}
            />

            <PlacesListSection
              places={places}
              isLoading={isLoadingPlaces}
              errorMessage={placesError}
              onRetrySearch={fetchNearbyPlaces}
              filters={filters}
              onFilterChange={setFilters}
              selectedPlace={selectedPlace}
              onViewOnMap={(p) => {
                setSelectedPlace(p);
                setActiveTab('map');
              }}
              onGetDirections={(p) => setDirectionsModalPlace(p)}
              onViewDetails={(p) => setDetailsModalPlace(p)}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onExpandRadius={(r) =>
                setFilters((prev) => ({ ...prev, radius: r }))
              }
              distanceFromUser={Boolean(userLocation)}
            />
          </div>
        )}

        {activeTab === 'map' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  Full Map Explorer
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Showing {places.length} nearby places around{' '}
                  {searchCenter.name ||
                    `${searchCenter.lat.toFixed(4)}, ${searchCenter.lng.toFixed(4)}`}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_LIST.map((cat) => {
                  const isSelected = filters.category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {cat.emoji} {cat.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <MapSection
              searchCenter={searchCenter}
              userLocation={userLocation}
              places={places}
              selectedPlace={selectedPlace}
              onSelectPlace={setSelectedPlace}
              onRequestDirections={(p) => setDirectionsModalPlace(p)}
              onRequestDetails={(p) => setDetailsModalPlace(p)}
              onRecenter={handleRecenter}
              onSearchMapCenter={handleLocationChange}
              onUseCurrentLocation={handleUseCurrentLocation}
              isLocating={geoStatus.state === 'locating'}
              filters={filters}
              activeRouteGeometry={activeRouteGeometry}
              onClearRoute={() => setActiveRouteGeometry(null)}
            />

            <PlacesListSection
              places={places}
              isLoading={isLoadingPlaces}
              errorMessage={placesError}
              onRetrySearch={fetchNearbyPlaces}
              filters={filters}
              onFilterChange={setFilters}
              selectedPlace={selectedPlace}
              onViewOnMap={(p) => {
                setSelectedPlace(p);
                window.scrollTo({ top: 120, behavior: 'smooth' });
              }}
              onGetDirections={(p) => setDirectionsModalPlace(p)}
              onViewDetails={(p) => setDetailsModalPlace(p)}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onExpandRadius={(r) =>
                setFilters((prev) => ({ ...prev, radius: r }))
              }
              distanceFromUser={Boolean(userLocation)}
            />
          </div>
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            favorites={favorites}
            onRemoveFavorite={handleRemoveFavorite}
            onClearAll={handleClearAllFavorites}
            onViewOnMap={(p) => {
              setSearchCenter(p.location);
              setSelectedPlace(p);
              setFilters((prev) => ({ ...prev, category: p.category }));
              setActiveTab('map');
            }}
            onGetDirections={(p) => setDirectionsModalPlace(p)}
            onViewDetails={(p) => setDetailsModalPlace(p)}
            onExploreMore={() => setActiveTab('explore')}
          />
        )}

        {activeTab === 'about' && <AboutSection />}
      </main>

      <PlaceDetailModal
        place={detailsModalPlace}
        onClose={() => setDetailsModalPlace(null)}
        isFavorite={
          detailsModalPlace
            ? favorites.some((f) => f.id === detailsModalPlace.id)
            : false
        }
        onToggleFavorite={handleToggleFavorite}
        onGetDirections={(p) => setDirectionsModalPlace(p)}
        onViewOnMap={(p) => {
          setSelectedPlace(p);
          setActiveTab('map');
        }}
        onNotify={(title, msg) => addToast('success', title, msg)}
      />

      <DirectionsModal
        isOpen={!!directionsModalPlace}
        onClose={() => setDirectionsModalPlace(null)}
        origin={routeOrigin}
        destinationPlace={directionsModalPlace}
        onShowRouteOnMap={(geometry) => {
          setActiveRouteGeometry(geometry);
          const mapEl = document.getElementById('map-view-section');
          if (mapEl) {
            mapEl.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />

      <Footer
        onSelectCategory={handleSelectCategory}
        onSelectCity={handleLocationChange}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
};
