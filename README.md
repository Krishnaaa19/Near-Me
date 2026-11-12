# NearMe – Smart Nearby Places Finder

A modern, responsive, full-stack web application designed to help users discover **Temples**, **Restaurants**, **Hotels**, and **Cafes** near their current GPS location or any searched location worldwide using the **Google Maps Platform** and **Google Places API**.

---

## 🌟 Key Features

### 1. 🛕 Four Dedicated Categories
- **Temples & Spiritual Places**: Hindu temples, mandirs, shrines, and sacred heritage sites with Darshan queue, shoe stand, and prasadam information.
- **Restaurants & Food Spots**: Authentic local cuisine, pure vegetarian options, fine dining, price levels, and user reviews.
- **Hotels & Accommodations**: Luxury palaces, boutique hotels, lodges, and guest houses with amenities like pools, spas, and Wi-Fi.
- **Cafes & Coffee Hubs**: Specialty roasteries, European bakeries, work-friendly cafes with high-speed internet and power outlets.

### 2. 🗺️ Interactive Google Maps Integration
- **Custom Map Markers**: Color-coded and emoji-badged pins for each category.
- **Real-Time Geolocation**: One-click "Near Me" button that securely requests browser GPS location with fallback handling if permission is denied.
- **Turn-by-Turn Navigation**: Embedded Directions service with multi-modal routing (**Drive**, **Walk**, **Transit**, **Bicycle**) and direct one-click handoff to official Google Maps GPS.
- **Visual Search Radius**: Dynamically adjustable search radius circles (**1 km**, **2 km**, **5 km**, **10 km**, **20 km**).
- **Satellite & Street View**: Toggle between standard vector roadmap and high-definition satellite imagery.

### 3. 🔍 Smart Search & Autocomplete
- **Natural Language Query Parser**: Intelligently parses queries like:
  - *"Temples near me"*
  - *"Best restaurants nearby"*
  - *"Cafes within 5 km"*
  - *"Hotels near Hyderabad Railway Station"*
- **Location Autocomplete**: Live place predictions and instant popular city presets (Hyderabad, Bengaluru, Varanasi, Mumbai, New Delhi, Jaipur, Chennai, Kolkata, etc.).

### 4. 🎛️ Advanced Filtering & Sorting
- **Sorting**: Proximity (*Nearest First*), *Highest Rated*, *Most Reviewed*, or *Smart Relevance*.
- **Filters**: Minimum rating (3.5+, 4.0+, 4.5+), Open Now status, Price level ($ to $$$$), and Pure Vegetarian only.

### 5. ❤️ Persistent Bookmarking & Favorites
- Bookmark favorite spots with instant feedback toasts.
- Dedicated **Favorites** view with category tabs and one-click directions.
- Stored reliably in browser `localStorage`.

### 6. 🎨 Premium UI/UX & Responsive Design
- Clean, modern design inspired by Google Travel & Airbnb.
- Smooth dark mode and light mode toggle with system preference detection.
- Mobile bottom navigation and responsive drawer sheets.
- Accessible buttons, ARIA labels, and keyboard-friendly navigation.

---

## 🛠️ Technology Stack

- **Frontend Framework**: [React 18](https://react.dev/)
- **Bundler & Build Tool**: [Vite 6](https://vitejs.dev/)
- **Language**: [TypeScript 5](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 3](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Mapping Platform**: Official Google Maps JavaScript API (`@googlemaps/js-api-loader`)
- **Places Discovery**: Google Places API (`PlacesService`, `nearbySearch`, `textSearch`, `AutocompleteService`)
- **Directions & Routing**: Google Directions Service (`DirectionsService`, `DirectionsRenderer`)
- **State & Storage**: React hooks + Browser LocalStorage

---

## 🚀 Getting Started

### 1. Prerequisites
- [Node.js](https://nodejs.org/) v18+ or later
- [npm](https://www.npmjs.com/) v9+

### 2. Installation
```bash
# Clone the repository and navigate to the project directory
cd app

# Install dependencies
npm install
```

### 3. Configure Google Maps Platform API Key

NearMe includes a **Graceful Interactive Curated Fallback**:
If no API key is provided, the application runs in high-fidelity curated mode for major cities, allowing instant testing of all UI features without blocking!

To enable **Live Worldwide Google Maps & Places**:

1. Open the [Google Cloud Console](https://console.cloud.google.com/google/maps-apis/).
2. Create a new project (or select an existing one) with billing enabled.
3. In the **APIs & Services** library, enable:
   - **Maps JavaScript API**
   - **Places API** (or *Places API New*)
   - **Directions API**
   - **Geocoding API**
4. Go to **Credentials**, click **Create Credentials** > **API Key**.
5. Recommended Security: Under **API restrictions**, restrict the key to the 4 APIs above. Under **Application restrictions**, set HTTP referrers (e.g., `http://localhost:5173/*` for development).
6. Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```
7. Set your key:
   ```env
   VITE_GOOGLE_MAPS_API_KEY=AIzaSy...your_actual_api_key_here
   ```

> 💡 **Quick In-App Testing**: You can also click the **"API Settings"** button in the website's top navigation bar to paste and test your key directly in the browser without restarting the server!

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 5. Build for Production
```bash
npm run build
```
The compiled, type-checked production bundle will be in the `dist/` directory.

---

## 🔒 Security & Privacy Notice

- **No Continuous Tracking**: Geolocation permissions are requested solely when the user clicks *"Near Me"* or initiates location-based discovery. No background tracking occurs.
- **Client-Side Privacy**: GPS coordinates and favorite bookmarks stay strictly on your client device and are never sent to third-party databases.
- **Key Restrictions**: In production, ensure your Google Maps API key is locked with HTTP referrer restrictions matching your domain.

---

## 📄 License
MIT License. Built with ❤️ for travelers, devotees, and food lovers.
