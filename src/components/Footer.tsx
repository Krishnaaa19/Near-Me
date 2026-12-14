import React from 'react';
import { ArrowUp, Github, MapPin } from 'lucide-react';
import { ActiveNavTab, LocationCoords, PlaceCategory } from '../types';
import { CATEGORY_LIST } from '../utils/categoryConfig';
import { PRESET_CITIES } from '../utils/geoUtils';

interface FooterProps {
  onSelectCategory: (cat: PlaceCategory) => void;
  onSelectCity: (coords: LocationCoords) => void;
  onNavigateTab: (tab: ActiveNavTab) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectCategory,
  onSelectCity,
  onNavigateTab,
}) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10 mb-10">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
                <MapPin className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-2xl tracking-tight text-slate-900 dark:text-white">
                NearMe
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
              Discover restaurants, cafes, hotels, temples, hospitals, pharmacies, ATMs, shopping, and attractions powered by OpenStreetMap, Leaflet, Overpass API, Nominatim, and OSRM.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://github.com/Krishnaaa19/Near-Me"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 transition-colors"
              >
                <Github className="w-4 h-4" />
                <span>GitHub Repository</span>
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider mb-4">
              Categories
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {CATEGORY_LIST.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => {
                      onSelectCategory(cat.id);
                      onNavigateTab('explore');
                    }}
                    className="text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    {cat.emoji} {cat.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider mb-4">
              Quick Cities
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {PRESET_CITIES.slice(0, 5).map((city) => (
                <li key={city.name}>
                  <button
                    onClick={() => {
                      onSelectCity(city.coords);
                      onNavigateTab('explore');
                    }}
                    className="text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    {city.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button
                  onClick={() => onNavigateTab('home')}
                  className="text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateTab('map')}
                  className="text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Interactive Map
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateTab('favorites')}
                  className="text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Saved Favorites
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateTab('about')}
                  className="text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  About NearMe
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>
            © {new Date().getFullYear()} NearMe. Map data ©{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-indigo-600"
            >
              OpenStreetMap contributors
            </a>
            .
          </p>

          <div className="flex items-center gap-4">
            <span>Leaflet • Overpass • Nominatim • OSRM</span>
            <span>•</span>
            <button
              onClick={scrollToTop}
              className="flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:text-indigo-600 font-semibold transition-colors"
            >
              <span>Back to top</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
