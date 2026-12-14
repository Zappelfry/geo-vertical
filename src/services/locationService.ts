import axios from 'axios';
import { Category, POI } from '../constants';
import { istDemoModus, demoOrte, demoSuche, DEMO_STANDORT } from './demoService';

/*
 * Demo-Modus für die Einbettung auf der Produktwebseite.
 *
 * Läuft die App mit `?demo=zurich`, werden Ortsanfragen aus einem
 * mitgelieferten Datensatz beantwortet statt über die Places-API. So bleibt
 * die Demo auf der Webseite interaktiv, ohne Kosten je Besucher.
 *
 * Ohne den Parameter ist `istDemoModus()` falsch und jeder bisherige Weg
 * läuft unverändert weiter.
 */

export async function fetchNearbyPOIs(lat: number, lng: number, categories: Category[], rangeKm: number): Promise<POI[]> {
  if (categories.length === 0) return [];
  if (istDemoModus()) return demoOrte(categories, rangeKm);
  const response = await axios.get('/api/places', { params: { lat, lng, radius: Math.min(rangeKm * 1000, 50_000), categories: categories.join(',') } });
  return response.data.results as POI[];
}

export async function searchPlaces(query: string, lat: number, lng: number, rangeKm: number): Promise<POI[]> {
  if (istDemoModus()) return demoSuche(query, rangeKm);
  const response = await axios.get('/api/places/search', { params: { query, lat, lng, radius: Math.min(rangeKm * 1000, 50_000) } });
  return response.data.results as POI[];
}

export async function findPlaceGlobally(query: string): Promise<POI[]> {
  // Im Demo-Modus durchsucht der Finder denselben Datensatz. Er ist auf
  // Zürich beschränkt, aber weltweite Ziele sind über die Fernziele
  // (Auckland, Rom, …) enthalten.
  if (istDemoModus()) return demoSuche(query, 20_000);
  const response = await axios.get('/api/places/finder', { params: { query } });
  if (!Array.isArray(response.data?.results)) {
    throw new Error('Finder-Endpunkt hat keine gültige Antwort geliefert.');
  }
  return response.data.results as POI[];
}

export async function fetchElevation(lat: number, lng: number): Promise<{ elevation: number; resolution: number }> {
  // Höhe von Zürich, damit die Anzeige etwas Sinnvolles zeigt, ohne die
  // Elevation-API zu bemühen.
  if (istDemoModus()) return { elevation: 408, resolution: 1 };
  const response = await axios.get('/api/elevation', { params: { lat, lng } });
  return response.data;
}

export async function fetchPlusCode(lat: number, lng: number): Promise<string | null> {
  // Fester Plus Code des Demo-Standorts (Zürich, Innenstadt).
  if (istDemoModus()) return '8FVC9G8F+9M';
  const response = await axios.get('/api/location', { params: { lat, lng } });
  return response.data.plusCode || null;
}

export { DEMO_STANDORT };
