/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_OVERPASS_ENDPOINT?: string;
  readonly VITE_OVERPASS_FALLBACK_ENDPOINT?: string;
  readonly VITE_PHOTON_ENDPOINT?: string;
  readonly VITE_NOMINATIM_ENDPOINT?: string;
  readonly VITE_OSRM_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
