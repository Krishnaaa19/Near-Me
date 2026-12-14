# NearMe – Nearby Places Finder (6 Categories)

A responsive React + TypeScript + Vite web application for discovering **Cafes**, **Restaurants**, **Stays & Hotels**, **Temples**, **Parks**, and **Shopping Malls** using **100% free, open-source mapping APIs**—requiring **zero API keys** and **no paid billing accounts**.

## Free & Open Data Sources

- **Interactive Map & Clustering**: [Leaflet](https://leafletjs.com/) + [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) + [OpenStreetMap](https://www.openstreetmap.org/) tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`)
- **Nearby Places (Overpass API)**: Configurable endpoint (`https://overpass-api.de/api/interpreter` with automatic mirror failover), category-specific queries for nodes, ways, and relations (`out center tags;`)
- **Address Search & Reverse Geocoding (Nominatim)**: Explicit-submit search (`https://nominatim.openstreetmap.org/search`) and reverse geocoding (`https://nominatim.openstreetmap.org/reverse`) respecting Nominatim's public usage policy (no keystroke autocomplete requests)
- **Browser Geolocation API**: Explicit `"Use My Current Location"` trigger with GPS accuracy circle and clear error handling
- **Turn-by-Turn Routing (OSRM)**: Public OSRM demo server for driving, walking, and cycling directions

## Supported Categories

1. **☕ Cafes**: `amenity=cafe`
2. **🍽️ Restaurants**: `amenity=restaurant`, `amenity=fast_food`, `amenity=food_court`
3. **🏨 Stays & Hotels**: `tourism=hotel`, `hostel`, `guest_house`, `motel`, `apartment`, `chalet`, `camp_site`
4. **🛕 Temples (Hindu Temples Only)**: `amenity=place_of_worship` / `tourism=place_of_worship` / `building=temple` with `religion=hindu` (or strict Hindu evidence)
5. **🌳 Parks**: `leisure=park`, `leisure=garden`, `leisure=nature_reserve`
6. **🛍️ Shopping Malls**: `shop=mall`, `building=mall`, `amenity=shopping_centre`

## Getting Started & Render Static Site Deployment

```bash
npm install
npm run dev
```

Build for production (`dist/`):

```bash
npm run build
npm run preview
```

For Render Static Site deployment:
- **Build Command**: `npm run build`
- **Publish Directory**: `dist`
