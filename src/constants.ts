import { getDistance, getGreatCircleBearing } from 'geolib';

export type Category = string;

export interface CategoryDefinition {
  id: Category;
  group: string;
  query: string;
}

export interface POI {
  id: string;
  name: string;
  category: Category;
  lat: number;
  lng: number;
  description?: string;
  image?: string;
  googleMapsUri?: string;
}

// Alphabetisch nach Obergruppe und Unterpunkt. Die `query`-Werte bleiben als lesbare Fallbacks erhalten.
export const CATEGORY_DEFINITIONS: CategoryDefinition[] = [
  { id: 'Orte & Städte', group: 'Orte', query: 'locality' },
  { id: 'Gipfel', group: 'Gipfel', query: 'mountain peak' },
  { id: 'Gewässer', group: 'Gewässer', query: 'lake river' },
  { id: 'Bäckerei', group: 'Einkaufen', query: 'bakery' },
  { id: 'Baumarkt', group: 'Einkaufen', query: 'hardware store' },
  { id: 'Bekleidungsgeschäft', group: 'Einkaufen', query: 'clothing store' },
  { id: 'Drogerie', group: 'Einkaufen', query: 'drugstore' },
  { id: 'Elektrogeschäft', group: 'Einkaufen', query: 'electronics store' },
  { id: 'Geschäft', group: 'Einkaufen', query: 'store' },
  { id: 'Möbelhaus', group: 'Einkaufen', query: 'furniture store' },
  { id: 'Supermarkt', group: 'Einkaufen', query: 'supermarket' },
  { id: 'Eisdiele', group: 'Essen & Trinken', query: 'ice cream shop' },
  { id: 'Imbiss', group: 'Essen & Trinken', query: 'meal takeaway' },
  { id: 'Restaurant', group: 'Essen & Trinken', query: 'restaurant' },
  { id: 'Bar', group: 'Freizeit & Kultur', query: 'bar' },
  { id: 'Bibliothek', group: 'Freizeit & Kultur', query: 'library' },
  { id: 'Bowling', group: 'Freizeit & Kultur', query: 'bowling alley' },
  { id: 'Casino', group: 'Freizeit & Kultur', query: 'casino' },
  { id: 'Freizeitpark', group: 'Freizeit & Kultur', query: 'amusement park' },
  { id: 'Kino', group: 'Freizeit & Kultur', query: 'movie theater' },
  { id: 'Museum', group: 'Freizeit & Kultur', query: 'museum' },
  { id: 'Schwimmbad', group: 'Freizeit & Kultur', query: 'swimming pool' },
  { id: 'Stadion', group: 'Freizeit & Kultur', query: 'stadium' },
  { id: 'Zoo/Tierpark', group: 'Freizeit & Kultur', query: 'zoo' },
  { id: 'Apotheke', group: 'Gesundheit', query: 'pharmacy' },
  { id: 'Arzt', group: 'Gesundheit', query: 'doctor' },
  { id: 'Krankenhaus', group: 'Gesundheit', query: 'hospital' },
  { id: 'Zahnarzt', group: 'Gesundheit', query: 'dentist' },
  { id: 'Aussichtspunkt', group: 'Natur & Sehenswürdigkeiten', query: 'viewpoint' },
  { id: 'Kirche', group: 'Natur & Sehenswürdigkeiten', query: 'church' },
  { id: 'Park', group: 'Natur & Sehenswürdigkeiten', query: 'park' },
  { id: 'Schloss/Burg', group: 'Natur & Sehenswürdigkeiten', query: 'castle' },
  { id: 'Sehenswürdigkeit', group: 'Natur & Sehenswürdigkeiten', query: 'tourist attraction' },
  { id: 'Spielplatz', group: 'Natur & Sehenswürdigkeiten', query: 'playground' },
  { id: 'Strand', group: 'Natur & Sehenswürdigkeiten', query: 'beach' },
  { id: 'Wanderziel', group: 'Natur & Sehenswürdigkeiten', query: 'hiking area' },
  { id: 'Campingplatz', group: 'Unterkünfte', query: 'campground' },
  { id: 'Hotel', group: 'Unterkünfte', query: 'hotel' },
  { id: 'Unterkunft', group: 'Unterkünfte', query: 'lodging' },
  { id: 'Apartment', group: 'Unterkünfte', query: 'apartment accommodation' },
  { id: 'Flughafen', group: 'Verkehr & Reisen', query: 'airport' },
  { id: 'Fähre', group: 'Verkehr & Reisen', query: 'ferry terminal' },
  { id: 'Parkplatz', group: 'Verkehr & Reisen', query: 'parking' },
  { id: 'Straßenbahnhaltestelle', group: 'Verkehr & Reisen', query: 'tram stop' },
  { id: 'Tankstelle', group: 'Verkehr & Reisen', query: 'gas station' },
  { id: 'Taxi', group: 'Verkehr & Reisen', query: 'taxi stand' },
  { id: 'Bahnhof', group: 'Verkehr & Reisen', query: 'train station' },
  { id: 'Bushaltestelle', group: 'Verkehr & Reisen', query: 'bus stop' },
];

export const CATEGORIES = CATEGORY_DEFINITIONS.map(({ id }) => id);
export function calculateDistance(userLoc: { lat: number; lng: number }, pLoc: { lat: number; lng: number }) { return getDistance(userLoc, pLoc); }
export function calculateBearing(userLoc: { lat: number; lng: number }, pLoc: { lat: number; lng: number }) { return getGreatCircleBearing(userLoc, pLoc); }
