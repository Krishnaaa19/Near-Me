# NearMe – Free Open-Source Nearby Places Finder

A responsive web application for discovering nearby places using **100% free, open-source mapping APIs**—requiring **zero API keys** and **no paid billing accounts**.

## Mapping & Geographic Services

- **Interactive Map**: [Leaflet](https://leafletjs.com/) + [OpenStreetMap](https://www.openstreetmap.org/) tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`)
- **Nearby Places Discovery**: [Overpass API](https://overpass-api.de/) (`node`, `way`, and `relation` category-specific queries with `out center tags;`)
- **Address Search & Geocoding**: [Nominatim](https://nominatim.openstreetmap.org/) (`/search` & `/reverse`)
- **User Current Location**: Browser Geolocation API (`Use My Current Location` button with accuracy circle and full permission/insecure-context handling)
- **Turn-by-Turn Directions**: [OSRM](https://router.project-osrm.org/) demo server for driving, walking, and cycling routes

## Supported Categories

- **Restaurants**: `amenity=restaurant`, `fast_food`, `food_court`
- **Cafes**: `amenity=cafe`, `ice_cream`
- **Hotels & Stays**: `tourism=hotel`, `hostel`, `guest_house`, `motel`
- **Temples & Worship**: `amenity=place_of_worship`, `tourism=place_of_worship` (with optional `religion=hindu` filter)
- **Hospitals & Clinics**: `amenity=hospital`, `clinic`, `doctors`
- **Pharmacies**: `amenity=pharmacy`
- **ATMs & Banks**: `amenity=atm`, `bank`
- **Shopping**: `shop=supermarket`, `mall`, `convenience`
- **Tourist Attractions**: `tourism=attraction`, `museum`, `viewpoint`

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

Optional endpoint overrides can be set in `.env` (see `.env.example`):

- `VITE_OVERPASS_ENDPOINT`
- `VITE_NOMINATIM_ENDPOINT`
- `VITE_OSRM_ENDPOINT`
