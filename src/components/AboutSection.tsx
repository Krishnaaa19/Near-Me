import React from 'react';
import { 
  ShieldCheck, 
  Map, 
  Compass, 
  Lock, 
  Sparkles, 
  ExternalLink, 
  Zap, 
  Globe, 
  Layers,
  CheckCircle2
} from 'lucide-react';

export const AboutSection: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 animate-fade-in space-y-12">
      {/* Hero Intro */}
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          <span>About NearMe Platform</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Smart Nearby Places Discovery Engine
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          NearMe is an intelligent location-based discovery platform engineered to connect travelers and locals with sacred temples, authentic dining, boutique stays, and cozy cafes using Google Maps Platform APIs.
        </p>
      </div>

      {/* 4 Core Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Map className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            Official Google Maps Integration
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            NearMe leverages the official Google Maps JavaScript API, Google Places API (Nearby Search & Place Details), and Google Directions Service to guarantee high-precision geocoding, actual satellite imaging, and live routes.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            Privacy-First Geolocation Policy
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            NearMe strictly respects user privacy. Location permission is requested only on-demand when you explicitly click "Near Me". We do not perform background tracking or store your GPS coordinates on remote servers.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Zap className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            Curated Temples & Culture Focus
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Unlike generic maps, NearMe prioritizes cultural and spiritual heritage spots — from historic Hindu temples with Darshan queue and prasadam information to authentic regional eateries and artisanal coffee roasteries.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            Secure API Key Management
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            API keys are configured via environment variables (<code className="text-xs px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">VITE_GOOGLE_MAPS_API_KEY</code>) or locally in the browser sandbox. Keys can be locked down with HTTP referrer restrictions on Google Cloud Console.
          </p>
        </div>
      </div>

      {/* Tech Stack Specs */}
      <div className="p-8 rounded-3xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-base text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600" />
          <span>Technology Architecture</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-semibold">
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
            <p className="text-[10px] text-slate-400 uppercase">Frontend</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">React 18 + Vite</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
            <p className="text-[10px] text-slate-400 uppercase">Language</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">TypeScript 5</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
            <p className="text-[10px] text-slate-400 uppercase">Styling</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">Tailwind CSS 3</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
            <p className="text-[10px] text-slate-400 uppercase">Mapping Platform</p>
            <p className="text-slate-800 dark:text-slate-200 mt-1">Google Maps Platform</p>
          </div>
        </div>
      </div>
    </div>
  );
};
