type PlaceResult = {
  id: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  description?: string;
  googleMapsUri?: string;
  image?: string;
};

const categoryTypes: Record<string, string> = {
  'Alle Orte': 'locality', 'Orte & Städte': 'locality', Gipfel: 'tourist_attraction', Gewässer: 'tourist_attraction', Apotheke: 'pharmacy', Apartment: 'lodging', Arzt: 'doctor', Aussichtspunkt: 'tourist_attraction',
  Bäckerei: 'bakery', Bahnhof: 'train_station', Baumarkt: 'hardware_store', Bar: 'bar', Bekleidungsgeschäft: 'clothing_store', Bibliothek: 'library', Bowling: 'bowling_alley', Bushaltestelle: 'bus_stop',
  Campingplatz: 'campground', Casino: 'casino', Drogerie: 'drugstore', Eisdiele: 'cafe', Elektrogeschäft: 'electronics_store', Fähre: 'transit_station', Flughafen: 'airport', Freizeitpark: 'amusement_park', Geschäft: 'store', Hotel: 'hotel', Imbiss: 'meal_takeaway', Kino: 'movie_theater', Kirche: 'church', Krankenhaus: 'hospital', Möbelhaus: 'furniture_store', Museum: 'museum', Park: 'park', Parkplatz: 'parking', Restaurant: 'restaurant', 'Schloss/Burg': 'tourist_attraction', Schwimmbad: 'swimming_pool', Sehenswürdigkeit: 'tourist_attraction', Spielplatz: 'playground', Stadion: 'stadium', Strand: 'tourist_attraction', Straßenbahnhaltestelle: 'light_rail_station', Supermarkt: 'supermarket', Tankstelle: 'gas_station', Taxi: 'taxi_stand', Unterkunft: 'lodging', Wanderziel: 'tourist_attraction', Zahnarzt: 'dentist', 'Zoo/Tierpark': 'zoo',
};

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function googleApiKey() {
  return process.env.GOOGLE_MAPS_API_KEY;
}

function toPoi(place: any, category = 'Freie Suche'): PlaceResult {
  return {
    id: place.id,
    name: place.displayName?.text || 'Unbenannter Ort',
    category,
    lat: place.location.latitude,
    lng: place.location.longitude,
    description: place.formattedAddress,
  googleMapsUri: place.googleMapsUri,
  image: place.photos?.[0]?.name ? `/api/places/photo?name=${encodeURIComponent(place.photos[0].name)}` : undefined,
  };
}

function distanceKm(latA: number, lngA: number, latB: number, lngB: number) {
  const radius = 6371;
  const latDelta = (latB - latA) * Math.PI / 180;
  const lngDelta = (lngB - lngA) * Math.PI / 180;
  const a = Math.sin(latDelta / 2) ** 2 + Math.cos(latA * Math.PI / 180) * Math.cos(latB * Math.PI / 180) * Math.sin(lngDelta / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const placesFieldMask = 'places.id,places.displayName,places.location,places.formattedAddress,places.googleMapsUri,places.photos';
const cityCache = new Map<string, { expires: number; places: PlaceResult[] }>();

async function nearbyCities(lat: number, lng: number, radiusKm: number, apiKey: string): Promise<PlaceResult[]> {
  const cacheKey = `${lat.toFixed(2)}:${lng.toFixed(2)}:${Math.round(radiusKm)}`;
  const cached = cityCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.places;
  const latDelta = Math.max(radiusKm, 2) * 0.7 / 111.32;
  const lngDelta = latDelta / Math.max(Math.cos(lat * Math.PI / 180), 0.2);
  const samples = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => ({ lat: lat + y * latDelta, lng: lng + x * lngDelta })));
  const responses = await Promise.all(samples.map(async (sample) => {
    const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(`${sample.lat},${sample.lng}`)}&result_type=locality|postal_town&key=${encodeURIComponent(apiKey)}`);
    const data = await response.json();
    if (!response.ok || (data.status !== 'OK' && data.status !== 'ZERO_RESULTS')) throw new Error(data.error_message || `Geocoding API: ${data.status}`);
    return (data.results || []) as any[];
  }));
  const uniquePlaces = new Map<string, PlaceResult>();
  responses.flat().forEach((result: any) => {
    const component = result.address_components?.find((part: any) => part.types?.includes('locality') || part.types?.includes('postal_town'));
    const place: PlaceResult = { id: result.place_id, name: component?.long_name || result.formatted_address, category: 'Orte & Städte', lat: result.geometry.location.lat, lng: result.geometry.location.lng, description: result.formatted_address, googleMapsUri: `https://www.google.com/maps/search/?api=1&query_place_id=${encodeURIComponent(result.place_id)}&query=${encodeURIComponent(component?.long_name || result.formatted_address)}` };
    if (place.id) uniquePlaces.set(place.id, place);
  });
  const places = Array.from(uniquePlaces.values());
  cityCache.set(cacheKey, { expires: Date.now() + 10 * 60_000, places });
  return places;
}

async function googlePost(path: string, payload: unknown, apiKey: string) {
  const response = await fetch(`https://places.googleapis.com/v1/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': placesFieldMask,
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data?.error?.message || 'Google Places request failed') as Error & { response?: { data: unknown } };
    error.response = { data };
    throw error;
  }
  return data.places || [];
}

async function searchGooglePlaces(payload: unknown) {
  const apiKey = googleApiKey();
  if (!apiKey) throw new Error('NO_API_KEY');
  return googlePost('places:searchText', payload, apiKey);
}

function requestError(error: any, message: string) {
  if (error.message === 'NO_API_KEY') return json({ error: 'Google Places ist nicht konfiguriert.' }, 500);
  console.error('Places API error:', error.response?.data || error.message);
  return json({ error: message }, 502);
}

export async function nearbySearch(request: Request) {
  const url = new URL(request.url);
  const lat = Number(url.searchParams.get('lat'));
  const lng = Number(url.searchParams.get('lng'));
  const radius = Math.min(Math.max(Number(url.searchParams.get('radius')) || 5000, 250), 50000);
  const categories = (url.searchParams.get('categories') || '').split(',').filter(Boolean).slice(0, 5);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !categories.length) return json({ error: 'Ungültige Suchparameter.' }, 400);

  try {
    const apiKey = googleApiKey();
    if (!apiKey) throw new Error('NO_API_KEY');
    const searches = categories.map(async (category) => {
      if (category === 'Orte & Städte' || category === 'Alle Orte') {
        return nearbyCities(lat, lng, radius / 1000, apiKey);
      }
      if (['Gipfel', 'Gewässer'].includes(category)) {
        const terms: Record<string, string> = { Gipfel: 'mountain peak summit', Gewässer: 'lake river' };
        const results = await googlePost('places:searchText', {
          textQuery: `${terms[category]} near ${lat}, ${lng}`,
          locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius } },
          maxResultCount: 20,
          languageCode: 'de',
        }, apiKey);
        return results.map((place: any) => toPoi(place, category));
      }
      const results = await googlePost('places:searchNearby', {
        includedTypes: [categoryTypes[category] || 'tourist_attraction'],
        locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius } },
        maxResultCount: 20,
        languageCode: 'de',
      }, apiKey);
      return results.map((place: any) => toPoi(place, category));
    });
    // Eine optionale Kategorie (z. B. Orte & Städte via Geocoding) darf die
    // funktionierenden Places-Kategorien niemals mit in den Abgrund ziehen.
    const settledSearches = await Promise.allSettled(searches);
    const successfulSearches = settledSearches.filter((result): result is PromiseFulfilledResult<PlaceResult[]> => result.status === 'fulfilled');
    const failedSearches = settledSearches.filter((result): result is PromiseRejectedResult => result.status === 'rejected');
    if (!successfulSearches.length && failedSearches[0]) throw failedSearches[0].reason;
    if (failedSearches.length) console.error('Einzelne Kategorien konnten nicht geladen werden:', failedSearches.map((result) => result.reason?.message || String(result.reason)));
    const places = successfulSearches.flatMap((result) => result.value);
    const inRange = places.filter((place: PlaceResult) => distanceKm(lat, lng, place.lat, place.lng) <= radius / 1000);
    return json({ results: Array.from(new Map(inRange.map((place: PlaceResult) => [place.id, place])).values()) });
  } catch (error: any) {
    return requestError(error, 'Google Places konnte gerade nicht durchsucht werden.');
  }
}

export async function localTextSearch(request: Request) {
  const url = new URL(request.url);
  const query = (url.searchParams.get('query') || '').trim().slice(0, 200);
  const lat = Number(url.searchParams.get('lat'));
  const lng = Number(url.searchParams.get('lng'));
  const radius = Math.min(Math.max(Number(url.searchParams.get('radius')) || 5000, 250), 50000);
  if (!query || !Number.isFinite(lat) || !Number.isFinite(lng)) return json({ error: 'Bitte gib einen Suchbegriff und einen gültigen Standort ein.' }, 400);
  try {
    const places = await searchGooglePlaces({
      textQuery: `${query} near ${lat}, ${lng}`,
      locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius } },
      maxResultCount: 20,
      languageCode: 'de',
    });
    return json({ results: places.map((place: any) => toPoi(place)) });
  } catch (error: any) {
    return requestError(error, 'Google Places konnte gerade nicht durchsucht werden.');
  }
}

export async function finderSearch(request: Request) {
  const query = (new URL(request.url).searchParams.get('query') || '').trim().slice(0, 200);
  if (!query) return json({ error: 'Bitte gib einen Ort ein.' }, 400);
  try {
    const places = await searchGooglePlaces({ textQuery: query, maxResultCount: 10, languageCode: 'de' });
    return json({ results: places.map((place: any) => toPoi(place, 'Finder')) });
  } catch (error: any) {
    return requestError(error, 'Der Ort konnte gerade nicht gesucht werden.');
  }
}

