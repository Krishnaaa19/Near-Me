import React, { useState } from 'react';
import { 
  X, 
  Key, 
  CheckCircle2, 
  ExternalLink, 
  ShieldCheck, 
  AlertTriangle, 
  Copy, 
  Check, 
  Sparkles,
  Info
} from 'lucide-react';
import { storageService } from '../services/storageService';
import { DataProvider } from '../types';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLiveGoogleMaps: boolean;
  dataProvider: DataProvider;
  onKeyUpdated: () => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  isOpen,
  onClose,
  isLiveGoogleMaps,
  dataProvider,
  onKeyUpdated,
}) => {
  const [inputKey, setInputKey] = useState(storageService.getUserApiKey());
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  const envKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const hasEnvKey = !!(envKey && envKey.length > 10 && !envKey.includes('your_google_maps_api_key'));

  const handleSave = () => {
    storageService.setUserApiKey(inputKey);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onKeyUpdated();
      onClose();
    }, 700);
  };

  const handleClear = () => {
    storageService.setUserApiKey('');
    setInputKey('');
    onKeyUpdated();
  };

  const envSample = `VITE_GOOGLE_MAPS_API_KEY=AIzaSy...`;

  const handleCopyEnv = () => {
    navigator.clipboard.writeText(envSample);
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
      />

      <div className="flex min-h-full items-center justify-center p-4 text-center">
        <div className="w-full max-w-2xl transform overflow-hidden rounded-3xl bg-white dark:bg-slate-900 text-left align-middle shadow-2xl transition-all border border-slate-200 dark:border-slate-800 animate-fade-in p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                <Key className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-xl text-slate-900 dark:text-white">
                  Google Maps API Configuration
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Connect live Google Places, Maps JavaScript & Directions APIs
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

          {/* Status Banner */}
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3.5 ${
              isLiveGoogleMaps || dataProvider === 'osm'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}
          >
            {isLiveGoogleMaps || dataProvider === 'osm' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs leading-relaxed">
              <p className="font-bold text-sm">
                {isLiveGoogleMaps
                  ? 'Live Google Maps Platform Active'
                  : dataProvider === 'osm'
                  ? 'Live OpenStreetMap APIs Active (No Key Required)'
                  : 'Operating in Offline Curated Fallback Mode'}
              </p>
              <p className="mt-0.5 opacity-90">
                {isLiveGoogleMaps
                  ? 'Your application is connected to Google Maps Platform. Nearby searches, autocomplete, details, and routing query Google APIs in real time.'
                  : dataProvider === 'osm'
                  ? 'Live OpenStreetMap Nominatim (geocoding), Overpass API (places), OSRM (turn-by-turn routing), and Leaflet maps are active out-of-the-box. Add a Google Maps key below anytime to upgrade to Google Places & Reviews.'
                  : 'Live map APIs could not be reached right now, so NearMe is serving its curated dataset seamlessly.'}
              </p>
            </div>
          </div>

          {/* Option A: Quick In-Browser API Key Input */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Direct Browser Test (Saved in LocalStorage)
              </label>
              {hasEnvKey && (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded-md">
                  Detected .env API Key
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="password"
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="AIzaSy..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs sm:text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={handleSave}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md transition-colors shrink-0"
              >
                {saveSuccess ? 'Saved!' : 'Apply Key'}
              </button>
              {inputKey && (
                <button
                  onClick={handleClear}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 text-xs font-semibold"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Setup Instructions */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-xs space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-500" />
              <span>How to get a Google Maps API Key</span>
            </h4>

            <ol className="list-decimal list-inside space-y-1.5 text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>
                Open the{' '}
                <a
                  href="https://console.cloud.google.com/google/maps-apis/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-0.5"
                >
                  Google Cloud Console <ExternalLink className="w-3 h-3" />
                </a>{' '}
                and create or select a project with billing enabled.
              </li>
              <li>
                Under <strong>APIs & Services</strong>, enable the following APIs:
                <ul className="list-disc list-inside pl-4 mt-1 space-y-0.5 text-slate-500 dark:text-slate-400">
                  <li>Maps JavaScript API</li>
                  <li>Places API (or Places API New)</li>
                  <li>Directions API</li>
                  <li>Geocoding API</li>
                </ul>
              </li>
              <li>
                Go to <strong>Credentials</strong>, click <strong>Create Credentials &gt; API Key</strong>.
              </li>
              <li>
                Under <strong>API Restrictions</strong>, select the 4 APIs above. Under <strong>Application Restrictions</strong>, set HTTP Referrers (e.g. <code className="bg-slate-200 dark:bg-slate-700 px-1 rounded">localhost:*</code> for development).
              </li>
              <li>
                Add to <code className="bg-slate-200 dark:bg-slate-700 px-1 rounded font-bold">.env</code> file in project root as <code className="text-indigo-600 dark:text-indigo-400">VITE_GOOGLE_MAPS_API_KEY=YOUR_KEY</code> or paste it in the box above!
              </li>
            </ol>
          </div>

          {/* Footer Close */}
          <div className="flex items-center justify-end pt-2">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
