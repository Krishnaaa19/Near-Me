import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CategoryCards } from './components/CategoryCards';
import { MapSection } from './components/MapSection';
import { PlacesListSection } from './components/PlacesListSection';
import { PlaceDetailModal } from './components/PlaceDetailModal';
import { DirectionsModal } from './components/DirectionsModal';
import { FavoritesView } from './components/FavoritesView';
import { AboutSection } from './components/AboutSection';
import { ApiKeyModal } from './components/ApiKeyModal';
import { Toast, ToastMessage } from './components/Toast';
import { Footer } from './components/Footer';

import {
  Place,
  PlaceCategory,
  LocationCoords,
  SearchFilters,
  ActiveNavTab,
  DataProvider,
} from './types';
import { PRESET_CITIES } from './utils/geoUtils';
import {
  loadGoogleMaps,
  searchNearbyPlaces,
  isGoogleMapsReady,
  reverseGeocodeLocation,
} from './services/googleMapsService';
import { storageService } from './services/storageService';

export const App: React.FC = () => {
  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => storageService.getTheme());

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<ActiveNavTab>('home');

  // Location state (Default to Hyderabad, Telangana)
  const [currentLocation, setCurrentLocation] = useState<LocationCoords>(PRESET_CITIES[0].coords);
  const [isLocating, setIsLocating] = useState<boolean>(false);

  // Search Filters state
  const [filters, setFilters] = useState<SearchFilters>({
    category: 'all',
    radius: 5000, // 5 km default
    minRating: 0,
    openNow: false,
    priceLevel: null,
    cuisine: 'all',
    isVegOnly: false,
    sortBy: 'nearest',
  });

  // Places data state
  const [places, setPlaces] = useState<Place[]>([]);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState<boolean>(true);
  const [isLiveGoogleMaps, setIsLiveGoogleMaps] = useState<boolean>(false);
  const [dataProvider, setDataProvider] = useState<DataProvider>('osm');

  // Modals & Selected states
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [detailsModalPlace, setDetailsModalPlace] = useState<Place | null>(null);
  const [directionsModalPlace, setDirectionsModalPlace] = useState<Place | null>(null);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState<boolean>(false);

  // Map Layout state: 'split' | 'map-only' | 'grid-only'
  const [mapLayout, setMapLayout] = useState<'split' | 'map-only' | 'grid-only'>('split');

  // Favorites state
  const [favorites, setFavorites] = useState<Place[]>(() => storageService.getFavorites());

  // Toasts state
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: 'success' | 'error' | 'info', title: string, message?: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Initialize theme class on root html
  useEffect(() => {
    storageService.setTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  };

  // Initialize Google Maps API
  useEffect(() => {
    loadGoogleMaps().then((loaded) => {
      setIsLiveGoogleMaps(loaded);
      if (loaded) {
        addToast('success', 'Google Maps API Connected', 'Live nearby places discovery is active.');
      }
    });
  }, [addToast]);

  // Fetch / update places whenever location or filters change
  const refreshPlaces = useCallback(async () => {
    setIsLoadingPlaces(true);
    try {
      const res = await searchNearbyPlaces(currentLocation, filters);
      setPlaces(res.places);
      setDataProvider(res.provider);
      setIsLiveGoogleMaps(res.isLiveGoogleData || isGoogleMapsReady());
    } catch (err) {
      console.error('Failed to search places', err);
      addToast('error', 'Search Error', 'Could not load places. Using local cached data.');
    } finally {
      setIsLoadingPlaces(false);
    }
  }, [currentLocation, filters, addToast]);

  useEffect(() => {
    refreshPlaces();
  }, [refreshPlaces]);

  // Request user's current GPS location
  const handleRequestCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      addToast('error', 'Geolocation Unavailable', 'Your browser does not support GPS location.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setIsLocating(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const resolvedName = await reverseGeocodeLocation(lat, lng);
        const newCoords: LocationCoords = {
          lat,
          lng,
          name: resolvedName || 'My GPS Location',
        };
        setCurrentLocation(newCoords);
        addToast(
          'success',
          'Location Detected',
          `Discovered places around ${newCoords.name}.`
        );
      },
      (error) => {
        setIsLocating(false);
        let msg = 'Could not retrieve your location.';
        if (error.code === error.PERMISSION_DENIED) {
          msg = 'Location permission was denied. You can still pick a city or search manually!';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = 'Location information is currently unavailable.';
        } else if (error.code === error.TIMEOUT) {
          msg = 'The request to get user location timed out.';
        }
        addToast('info', 'GPS Permission Denied', msg);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  // Toggle favorite
  const handleToggleFavorite = (place: Place) => {
    const isNowFavorite = storageService.toggleFavorite(place);
    setFavorites(storageService.getFavorites());

    // Update places list state
    setPlaces((prev) =>
      prev.map((p) => (p.id === place.id ? { ...p, isFavorite: isNowFavorite } : p))
    );

    if (isNowFavorite) {
      addToast('success', 'Saved to Favorites', `${place.name} has been added.`);
    } else {
      addToast('info', 'Removed from Favorites', `${place.name} was removed.`);
    }
  };

  const handleRemoveFavorite = (placeId: string) => {
    storageService.removeFavorite(placeId);
    setFavorites(storageService.getFavorites());
    setPlaces((prev) =>
      prev.map((p) => (p.id === placeId ? { ...p, isFavorite: false } : p))
    );
    addToast('info', 'Removed from Favorites');
  };

  const handleClearAllFavorites = () => {
    storageService.clearAllFavorites();
    setFavorites([]);
    setPlaces((prev) => prev.map((p) => ({ ...p, isFavorite: false })));
    addToast('info', 'Favorites Cleared', 'All saved places have been removed.');
  };

  // Category counts
  const categoryCounts = useMemo(() => {
    return {
      all: places.length,
      temple: places.filter((p) => p.category === 'temple').length,
      restaurant: places.filter((p) => p.category === 'restaurant').length,
      hotel: places.filter((p) => p.category === 'hotel').length,
      cafe: places.filter((p) => p.category === 'cafe').length,
    };
  }, [places]);

  const handleSelectCategory = (category: PlaceCategory | 'all') => {
    setFilters((prev) => ({ ...prev, category }));
  };

  const handleRecenter = () => {
    setSelectedPlace(null);
    refreshPlaces();
    addToast('info', 'Map Recentered', 'Centered on active search coordinates.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Toast Notifications */}
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Main Navbar */}
      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        favoritesCount={favorites.length}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
        isLiveGoogleMaps={isLiveGoogleMaps}
        dataProvider={dataProvider}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <>
            {/* Hero Section with Search & Geolocation */}
            <HeroSection
              currentLocation={currentLocation}
              onLocationChange={(loc) => {
                setCurrentLocation(loc);
                setSelectedPlace(null);
              }}
              filters={filters}
              onFilterChange={setFilters}
              onRequestCurrentLocation={handleRequestCurrentLocation}
              isLocating={isLocating}
              onSearchSubmit={(q) => {
                storageService.addRecentSearch(q);
                addToast('info', 'Searching nearby', `Query: "${q}"`);
              }}
            />

            {/* 4 Interactive Category Cards */}
            <CategoryCards
              activeCategory={filters.category}
              onSelectCategory={handleSelectCategory}
              categoryCounts={categoryCounts}
            />

            {/* Interactive Map Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                    Interactive Map Explorer
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Click any marker to preview directions, distance, and place details
                  </p>
                </div>
              </div>

              <MapSection
                currentLocation={currentLocation}
                places={places}
                selectedPlace={selectedPlace}
                onSelectPlace={setSelectedPlace}
                onRequestDirections={(p) => setDirectionsModalPlace(p)}
                onRequestDetails={(p) => setDetailsModalPlace(p)}
                onRecenter={handleRecenter}
                filters={filters}
                isLiveGoogleMaps={isLiveGoogleMaps}
                dataProvider={dataProvider}
                onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
                mapLayout={mapLayout}
                onLayoutChange={setMapLayout}
              />
            </section>

            {/* Nearby Places Section & Grid */}
            <PlacesListSection
              places={places}
              isLoading={isLoadingPlaces}
              filters={filters}
              onFilterChange={setFilters}
              selectedPlace={selectedPlace}
              onSelectPlace={setSelectedPlace}
              onViewOnMap={(p) => {
                setSelectedPlace(p);
                const mapEl = document.getElementById('map-view-section');
                if (mapEl) {
                  mapEl.scrollIntoView({ behavior: 'smooth' });
                } else {
                  window.scrollTo({ top: 600, behavior: 'smooth' });
                }
              }}
              onGetDirections={(p) => setDirectionsModalPlace(p)}
              onViewDetails={(p) => setDetailsModalPlace(p)}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onExpandRadius={(r) => setFilters((prev) => ({ ...prev, radius: r }))}
            />
          </>
        )}

        {activeTab === 'explore' && (
          <div className="py-6">
            <HeroSection
              currentLocation={currentLocation}
              onLocationChange={setCurrentLocation}
              filters={filters}
              onFilterChange={setFilters}
              onRequestCurrentLocation={handleRequestCurrentLocation}
              isLocating={isLocating}
              onSearchSubmit={(q) => storageService.addRecentSearch(q)}
            />

            <CategoryCards
              activeCategory={filters.category}
              onSelectCategory={handleSelectCategory}
              categoryCounts={categoryCounts}
            />

            <PlacesListSection
              places={places}
              isLoading={isLoadingPlaces}
              filters={filters}
              onFilterChange={setFilters}
              selectedPlace={selectedPlace}
              onSelectPlace={setSelectedPlace}
              onViewOnMap={(p) => {
                setSelectedPlace(p);
                setActiveTab('map');
              }}
              onGetDirections={(p) => setDirectionsModalPlace(p)}
              onViewDetails={(p) => setDetailsModalPlace(p)}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onExpandRadius={(r) => setFilters((prev) => ({ ...prev, radius: r }))}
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
                  Showing {places.length} nearby places around {currentLocation.name || 'your search location'}
                </p>
              </div>

              {/* Category Filter Pills on Map View */}
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'temple', 'restaurant', 'hotel', 'cafe'] as const).map((cat) => {
                  const isSelected = filters.category === cat;
                  const labels = {
                    all: 'All',
                    temple: '🛕 Temples',
                    restaurant: '🍽️ Restaurants',
                    hotel: '🏨 Hotels',
                    cafe: '☕ Cafes',
                  };
                  return (
                    <button
                      key={cat}
                      onClick={() => handleSelectCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {labels[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            <MapSection
              currentLocation={currentLocation}
              places={places}
              selectedPlace={selectedPlace}
              onSelectPlace={setSelectedPlace}
              onRequestDirections={(p) => setDirectionsModalPlace(p)}
              onRequestDetails={(p) => setDetailsModalPlace(p)}
              onRecenter={handleRecenter}
              filters={filters}
              isLiveGoogleMaps={isLiveGoogleMaps}
              dataProvider={dataProvider}
              onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
              mapLayout="map-only"
              onLayoutChange={setMapLayout}
            />

            {/* Quick cards drawer below the map */}
            <div className="mt-8">
              <h3 className="font-bold text-base text-slate-900 dark:text-white mb-4">
                Nearby Locations List ({places.length})
              </h3>
              <PlacesListSection
                places={places}
                isLoading={isLoadingPlaces}
                filters={filters}
                onFilterChange={setFilters}
                selectedPlace={selectedPlace}
                onSelectPlace={setSelectedPlace}
                onViewOnMap={(p) => setSelectedPlace(p)}
                onGetDirections={(p) => setDirectionsModalPlace(p)}
                onViewDetails={(p) => setDetailsModalPlace(p)}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                onExpandRadius={(r) => setFilters((prev) => ({ ...prev, radius: r }))}
              />
            </div>
          </div>
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            favorites={favorites}
            onRemoveFavorite={handleRemoveFavorite}
            onClearAll={handleClearAllFavorites}
            onViewOnMap={(p) => {
              setSelectedPlace(p);
              setActiveTab('map');
            }}
            onGetDirections={(p) => setDirectionsModalPlace(p)}
            onViewDetails={(p) => setDetailsModalPlace(p)}
            onExploreMore={() => setActiveTab('explore')}
          />
        )}

        {activeTab === 'about' && <AboutSection />}
      </main>

      {/* Detail Modal */}
      <PlaceDetailModal
        place={detailsModalPlace}
        onClose={() => setDetailsModalPlace(null)}
        isFavorite={detailsModalPlace ? favorites.some((f) => f.id === detailsModalPlace.id) : false}
        onToggleFavorite={handleToggleFavorite}
        onGetDirections={(p) => setDirectionsModalPlace(p)}
        onViewOnMap={(p) => {
          setSelectedPlace(p);
          setActiveTab('map');
        }}
        onNotify={(title, msg) => addToast('success', title, msg)}
      />

      {/* Directions Modal */}
      <DirectionsModal
        isOpen={!!directionsModalPlace}
        onClose={() => setDirectionsModalPlace(null)}
        origin={currentLocation}
        destinationPlace={directionsModalPlace}
      />

      {/* Google Maps API Key Setup Modal */}
      <ApiKeyModal
        isOpen={apiKeyModalOpen}
        onClose={() => setApiKeyModalOpen(false)}
        isLiveGoogleMaps={isLiveGoogleMaps}
        dataProvider={dataProvider}
        onKeyUpdated={() => {
          loadGoogleMaps().then((loaded) => {
            setIsLiveGoogleMaps(loaded);
            refreshPlaces();
          });
        }}
      />

      {/* Footer */}
      <Footer
        onSelectCategory={(cat) => handleSelectCategory(cat)}
        onSelectCity={(coords) => setCurrentLocation(coords)}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
};
