import React from 'react';
import {
  Compass,
  Globe,
  Layers,
  Map,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export const AboutSection: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 animate-fade-in space-y-12">
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          <span>About NearMe Platform</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Open-Source Nearby Places Discovery
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          NearMe connects travelers and locals with nearby restaurants, cafes, hotels, places of worship, hospitals, pharmacies, ATMs, shopping, and tourist attractions using free, open geographic APIs—with zero API keys or billing accounts required.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Map className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            Leaflet, Clustering &amp; OSM Tiles
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Interactive maps powered by Leaflet, MarkerCluster for dense result sets, and OpenStreetMap tiles—supporting viewport searches, popups, and responsive resizing.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            Privacy-First Browser Geolocation
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Location permission is requested only when you click &ldquo;Use My Current Location&rdquo;. Accuracy circles and coordinates remain strictly in your browser, with clear fallback to manual address search.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Compass className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            Overpass API &amp; Wikipedia GeoSearch
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Queries real OpenStreetMap amenities, parks, transit, shops, healthcare, civic buildings, and Wikipedia landmarks—displaying authentic tags, summaries, and direct source links without fabricated data.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Globe className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            Policy-Compliant Nominatim &amp; OSRM
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Nominatim address search and reverse geocoding run only on explicit user actions (never on keystrokes), while OSRM provides driving, walking, and cycling directions.
          </p>
        </div>
      </div>

      <div className="p-8 rounded-3xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-base text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600" />
          <span>Open-Source Stack</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-semibold">
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
            <p className="text-[10px] text-slate-400 uppercase">Frontend</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">React 18 + Vite</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
            <p className="text-[10px] text-slate-400 uppercase">Mapping</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">Leaflet + OSM Tiles</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
            <p className="text-[10px] text-slate-400 uppercase">Places &amp; Search</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">Overpass + Nominatim</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
            <p className="text-[10px] text-slate-400 uppercase">Routing</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">OSRM Demo Server</p>
          </div>
        </div>
      </div>
    </div>
  );
};
