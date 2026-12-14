import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import axios from 'axios';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { neueBremse } from './src/services/anfragenbremse';

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const categoryQueries: Record<string, string> = {
  Restaurant: 'restaurant', Deutsch: 'deutsches Restaurant', Italienisch: 'italienisches Restaurant', Türkisch: 'türkisches Restaurant', Indisch: 'indisches Restaurant', 'Asiatisch/Sushi': 'asiatisches Restaurant Sushi', Café: 'cafe', Imbiss: 'imbiss', Sehenswürdigkeit: 'tourist attraction', Museum: 'museum', 'Schloss/Burg': 'castle historic site', Kirche: 'church', Aussichtspunkt: 'viewpoint', Kino: 'movie theater', Schwimmbad: 'swimming pool', Spielplatz: 'playground', Freizeitpark: 'amusement park', 'Zoo/Tierpark': 'zoo', Bowling: 'bowling alley', Strand: 'beach', Park: 'park', Wanderziel: 'hiking area',
};
const categoryTypes: Record<string, string> = {
  'Apotheke': 'pharmacy', 'Apartment': 'lodging', 'Arzt': 'doctor', 'Aussichtspunkt': 'tourist_attraction',
  'Bäckerei': 'bakery', 'Bahnhof': 'train_station', 'Baumarkt': 'hardware_store', 'Bar': 'bar', 'Bekleidungsgeschäft': 'clothing_store', 'Bibliothek': 'library', 'Bowling': 'bowling_alley', 'Bushaltestelle': 'bus_stop',
  'Campingplatz': 'campground', 'Casino': 'casino', 'Drogerie': 'drugstore', 'Eisdiele': 'cafe', 'Elektrogeschäft': 'electronics_store', 'Fähre': 'transit_station', 'Flughafen': 'airport', 'Freizeitpark': 'amusement_park', 'Geschäft': 'store', 'Hotel': 'hotel', 'Imbiss': 'meal_takeaway', 'Kino': 'movie_theater', 'Kirche': 'church', 'Krankenhaus': 'hospital', 'Möbelhaus': 'furniture_store', 'Museum': 'museum', 'Park': 'park', 'Parkplatz': 'parking', 'Restaurant': 'restaurant', 'Schloss/Burg': 'tourist_attraction', 'Schwimmbad': 'swimming_pool', 'Sehenswürdigkeit': 'tourist_attraction', 'Spielplatz': 'playground', 'Stadion': 'stadium', 'Strand': 'tourist_attraction', 'Straßenbahnhaltestelle': 'light_rail_station', 'Supermarkt': 'supermarket', 'Tankstelle': 'gas_station', 'Taxi': 'taxi_stand', 'Unterkunft': 'lodging', 'Wanderziel': 'tourist_attraction', 'Zahnarzt': 'dentist', 'Zoo/Tierpark': 'zoo',
};

function toPoi(place: any, category = 'Freie Suche') {
  return { id: place.id, name: place.displayName?.text || 'Unbenannter Ort', category, lat: place.location.latitude, lng: place.location.longitude, description: place.formattedAddress, googleMapsUri: place.googleMapsUri };
}

function distanceKm(latA: number, lngA: number, latB: number, lngB: number) {
  const radius = 6371;
  const latDelta = (latB - latA) * Math.PI / 180;
  const lngDelta = (lngB - lngA) * Math.PI / 180;
  const a = Math.sin(latDelta / 2) ** 2 + Math.cos(latA * Math.PI / 180) * Math.cos(latB * Math.PI / 180) * Math.sin(lngDelta / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
async function startServer() {
  const app = express();

  /*
   * Anfragen-Bremse vor allen Google-Endpunkten.
   *
   * Sobald der Server öffentlich erreichbar ist und den API-Schlüssel trägt,
   * kann jeder, der die Adresse kennt, Abfragen auslösen und damit Kosten
   * verursachen. Die Bremse deckelt das je Absender auf 60 Anfragen pro
   * Stunde.
   *
   * Sie ersetzt kein Nutzerkonto: Sie unterscheidet keine Personen und
   * begrenzt nur Stoßverkehr. Das Kontingent je Nutzer kommt mit der
   * Registrierung.
   */
  const bremse = neueBremse();
  const aufraeumTakt = setInterval(() => bremse.aufraeumen(), 10 * 60 * 1000);
  aufraeumTakt.unref?.();

  /*
   * Genau ein vertrauenswürdiger Proxy: Traefik.
   *
   * Wichtig, dass hier eine Zahl steht und nicht `true`. Mit `true` würde
   * Express dem gesamten X-Forwarded-For glauben — und dessen linke Einträge
   * stammen vom Client selbst. Wer bei jeder Anfrage einen anderen Wert
   * hineinschreibt, hätte die Bremse damit ausgehebelt.
   *
   * Mit `1` überspringt Express genau einen Eintrag von rechts (Traefik) und
   * nimmt den davor — die Adresse, die Traefik selbst eingetragen hat.
   */
  app.set('trust proxy', 1);

  /**
   * Demo-only-Betrieb (z. B. auf der Produktwebseite): Die API ist komplett
   * gesperrt, damit garantiert keine Google-Abfrage und damit keine Kosten
   * entstehen — selbst wenn versehentlich ein Schlüssel gesetzt ist.
   */
  app.use('/api', (_req, res, next) => {
    if (process.env.NUR_DEMO === '1') {
      return res.status(403).json({ error: 'Dies ist eine Demo-Version ohne Google-Abfragen.' });
    }
    next();
  });

  app.use('/api', (req, res, next) => {
    const absender = req.ip || req.socket.remoteAddress || 'unbekannt';

    const stand = bremse.pruefe(absender);
    res.setHeader('X-Anfragen-Uebrig', String(stand.uebrig));

    if (!stand.erlaubt) {
      const wartenSekunden = Math.max(1, Math.ceil((stand.bis - Date.now()) / 1000));
      res.setHeader('Retry-After', String(wartenSekunden));
      return res.status(429).json({
        error: 'Zu viele Abfragen. Bitte versuche es später noch einmal.',
        wiederAb: new Date(stand.bis).toISOString(),
      });
    }

    next();
  });

  app.get('/api/places', async (req, res) => {
    const lat = Number(req.query.lat); const lng = Number(req.query.lng);
    const radius = Math.min(Math.max(Number(req.query.radius) || 5000, 250), 50000);
    const categories = String(req.query.categories || '').split(',').filter(Boolean).slice(0, 5);
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Google Places ist nicht konfiguriert.' });
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !categories.length) return res.status(400).json({ error: 'Ungültige Suchparameter.' });
    try {
      const searches = categories.map(async (category) => {
        const response = await axios.post('https://places.googleapis.com/v1/places:searchNearby', {
          includedTypes: [categoryTypes[category] || 'tourist_attraction'],
          locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius } },
          maxResultCount: 20,
          languageCode: 'de',
        }, { headers: { 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': 'places.id,places.displayName,places.location,places.formattedAddress,places.googleMapsUri' } });
        return (response.data.places || []).map((place: any) => toPoi(place, category));
      });
      const places = (await Promise.all(searches)).flat();
      const localPlaces = places.filter((place) => distanceKm(lat, lng, place.lat, place.lng) <= radius / 1000);
      res.json({ results: Array.from(new Map(localPlaces.map((place) => [place.id, place])).values()) });
    } catch (error: any) {
      console.error('Places API error:', error.response?.data || error.message);
      res.status(502).json({ error: 'Google Places konnte gerade nicht durchsucht werden.' });
    }
  });
  app.get('/api/places/search', async (req, res) => {
    const query = String(req.query.query || '').trim().slice(0, 200);
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Math.min(Math.max(Number(req.query.radius) || 5000, 250), 50000);
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Google Places ist nicht konfiguriert.' });
    if (!query || !Number.isFinite(lat) || !Number.isFinite(lng)) return res.status(400).json({ error: 'Bitte gib einen Suchbegriff und einen gültigen Standort ein.' });
    try {
      const response = await axios.post('https://places.googleapis.com/v1/places:searchText', { textQuery: `${query} near ${lat}, ${lng}`, locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius } }, maxResultCount: 20, languageCode: 'de' }, { headers: { 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': 'places.id,places.displayName,places.location,places.formattedAddress,places.googleMapsUri' } });
      res.json({ results: (response.data.places || []).map((place: any) => toPoi(place)) });
    } catch (error: any) {
      console.error('Places text search error:', error.response?.data || error.message);
      res.status(502).json({ error: 'Google Places konnte gerade nicht durchsucht werden.' });
    }
  });
  app.get('/api/places/finder', async (req, res) => {
    const query = String(req.query.query || '').trim().slice(0, 200);
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Google Places ist nicht konfiguriert.' });
    if (!query) return res.status(400).json({ error: 'Bitte gib einen Ort ein.' });
    try {
      const response = await axios.post('https://places.googleapis.com/v1/places:searchText', {
        textQuery: query,
        maxResultCount: 10,
        languageCode: 'de',
      }, { headers: { 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': 'places.id,places.displayName,places.location,places.formattedAddress,places.googleMapsUri' } });
      res.json({ results: (response.data.places || []).map((place: any) => toPoi(place, 'Finder')) });
    } catch (error: any) {
      console.error('Places finder error:', error.response?.data || error.message);
      res.status(502).json({ error: 'Der Ort konnte gerade nicht gesucht werden.' });
    }
  });
  // Vercel stellt diese beiden Endpunkte als einzelne Functions bereit.
  // Lokal müssen sie in Express registriert sein, damit Vite sie nicht als
  // TypeScript-Dateien behandelt.
  app.get('/api/location', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || !Number.isFinite(lat) || !Number.isFinite(lng)) return res.status(400).json({ error: 'Ungültige Standortanfrage.' });
    try {
      const response = await axios.get('https://maps.googleapis.com/maps/api/geocode/json', { params: { latlng: `${lat},${lng}`, key: apiKey } });
      if (response.data.status !== 'OK') return res.status(502).json({ error: response.data.error_message || 'Plus Code nicht verfügbar.' });
      res.json({ plusCode: response.data.plus_code?.global_code || response.data.results?.[0]?.plus_code?.global_code || null });
    } catch (error: any) {
      res.status(502).json({ error: error.response?.data?.error_message || 'Plus Code nicht verfügbar.' });
    }
  });
  app.get('/api/elevation', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || !Number.isFinite(lat) || !Number.isFinite(lng)) return res.status(400).json({ error: 'Ungültige Höhenanfrage.' });
    try {
      const response = await axios.get('https://maps.googleapis.com/maps/api/elevation/json', { params: { locations: `${lat},${lng}`, key: apiKey } });
      if (response.data.status !== 'OK' || !response.data.results?.[0]) return res.status(502).json({ error: response.data.error_message || 'Höhendaten sind nicht verfügbar.' });
      res.json({ elevation: response.data.results[0].elevation, resolution: response.data.results[0].resolution });
    } catch (error: any) {
      res.status(502).json({ error: error.response?.data?.error_message || 'Höhendaten sind nicht verfügbar.' });
    }
  });
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' }); app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    /*
     * Ab der Wurzel ausliefern — auch wenn die App im Netz unter "/app/"
     * erreichbar ist.
     *
     * Der vorgelagerte Proxy entfernt diesen Präfix, bevor die Anfrage hier
     * ankommt (Traefik-Middleware „stripprefix"). Würden die Routen hier
     * zusätzlich unter "/app" liegen, käme keine Anfrage mehr an: Sie liefe
     * dann ins Leere und landete im SPA-Rückfall — die API wäre stumm und
     * die Anfragen-Bremse wirkungslos.
     *
     * Die Verweise im erzeugten HTML tragen den Präfix trotzdem, weil Vite
     * mit BASIS_PFAD gebaut wurde.
     */
    app.use(express.static(distPath));
    app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }
  app.listen(PORT, '0.0.0.0', () => console.log(`Geo Verticalisation läuft auf http://localhost:${PORT}`));
}
startServer();
