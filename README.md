# NearMe – Comprehensive Open-Source Location Discovery

A responsive React + TypeScript + Vite web application for discovering real-world nearby places using **100% free, open-source geographic APIs**—requiring **zero API keys** and **no paid billing accounts**.

## Free & Open Data Sources

- **Interactive Map & Clustering**: [Leaflet](https://leafletjs.com/) + [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) + [OpenStreetMap](https://www.openstreetmap.org/) tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`)
- **Points of Interest (Overpass API)**: Configurable primary endpoint (`https://overpass-api.de/api/interpreter`) with automatic mirror failover (`overpass.kumi.systems`), supporting radius queries, viewport bounding-box queries, and keyword searches across amenities, parks, transit, shops, healthcare, civic buildings, worship places, and landmarks
- **Address Search & Reverse Geocoding (Nominatim)**: Explicit-submit search (`https://nominatim.openstreetmap.org/search`) and reverse geocoding (`https://nominatim.openstreetmap.org/reverse`) respecting Nominatim's public usage policy (no keystroke autocomplete requests)
- **Wikipedia GeoSearch & Summaries**: Free keyless lookup of nearby landmarks, parks, and cultural sites with on-demand Wikipedia REST summaries and thumbnails
- **Browser Geolocation API**: Explicit `"Use My Current Location"` trigger with GPS accuracy circle and clear error handling
- **Turn-by-Turn Routing (OSRM)**: Public OSRM demo server for driving, walking, and cycling directions

## Supported Categories

- **All Mapped Places** (broad multi-tag Overpass + Wikipedia GeoSearch discovery)
- **Restaurants** (`amenity=restaurant`, `fast_food`, `food_court`)
- **Cafes & Bakeries** (`amenity=cafe`, `ice_cream`, `shop=bakery`)
- **Hotels & Stays** (`tourism=hotel`, `hostel`, `guest_house`, `motel`, `resort`)
- **Temples & Worship** (`amenity=place_of_worship`, `tourism=place_of_worship`, preserving `religion` tags with optional `religion=hindu` filter)
- **Parks & Nature** (`leisure=park`, `garden`, `nature_reserve`, `playground`, `natural=peak`)
- **Transit & Fuel** (`railway=station`, `subway_entrance`, `amenity=bus_station`, `fuel`, `charging_station`, `parking`, `aeroway=aerodrome`)
- **Hospitals & Clinics** (`amenity=hospital`, `clinic`, `doctors`, `dentist`)
- **Pharmacies** (`amenity=pharmacy`)
- **ATMs & Banks** (`amenity=atm`, `bank`)
- **Shopping & Markets** (`shop=supermarket`, `mall`, `convenience`, `department_store`, `amenity=marketplace`)
- **Education & Civic** (`amenity=university`, `college`, `school`, `library`, `police`, `post_office`, `townhall`)
- **Attractions & Culture** (`tourism=attraction`, `museum`, `viewpoint`, `historic=monument`, `castle`, `amenity=cinema`, `theatre`)

## Getting Started

```bash
npm install
npm run dev
```

Build and preview:

```bash
npm run build
npm run preview
```

Optional endpoint overrides in `.env` (see `.env.example`):

- `VITE_OVERPASS_ENDPOINT`
- `VITE_NOMINATIM_ENDPOINT`
- `VITE_OSRM_ENDPOINT`
