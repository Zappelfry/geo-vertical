
import { Category, POI } from './constants';

export interface AppState {
  view: 'AR' | 'Menu' | 'Map' | 'Settings' | 'Finder';
  selectedCategories: Category[];
  rangeKm: number;
  rangeMinKm: number;
  rangeLimitKm: number;
  selectedPOI: POI | null;
  userLocation: { lat: number, lng: number };
  userHeading: number; // 0 to 360
  labelOrientation?: 'horizontal' | 'vertical';
  showElevation?: boolean;
  distanceUnit?: 'km' | 'mi';
}

/**
 * Simulierter Standort für den PC-Test (ohne GPS).
 *
 * Einstellbar über `VITE_TESTSTANDORT=lat,lng` in der `.env`. Ohne Angabe
 * gilt ein neutraler Ort (Berlin, Brandenburger Tor). Auf Mobilgeräten wird
 * immer der echte Standort verwendet.
 */
export function teststandortAus(wert: string | undefined): { lat: number; lng: number } {
  const [lat, lng] = String(wert ?? '').split(',').map((teil) => Number(teil.trim()));
  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && String(wert).includes(',')) {
    return { lat, lng };
  }
  return { lat: 52.5163, lng: 13.3777 };
}

export const initialLocation = teststandortAus(import.meta.env?.VITE_TESTSTANDORT);
