/**
 * Demo-Modus für die Einbettung auf der Produktwebseite.
 *
 * Wird die App mit `?demo=zurich&embed=1` aufgerufen, arbeitet sie mit einem
 * mitgelieferten Datensatz für Zürich statt mit Google Places. Das macht die
 * Demo auf der Webseite interaktiv, ohne dass jeder Besucher Abfragen und
 * damit Kosten auslöst.
 *
 * **Ohne diese Parameter verhält sich die App exakt wie bisher.** Jede
 * Funktion hier prüft das zuerst und hält sich sonst vollständig heraus.
 *
 * Erzeugt wird der Datensatz von `design/Webseite/scripts/fetch-zurich.ts`.
 */

import { POI } from '../constants';

export const DEMO_STANDORT = { lat: 47.3769, lng: 8.5417 }; // Zürich

/**
 * Womit die Demo startet, damit man sofort sieht, dass etwas da ist.
 *
 * Ausgewählt nach dem Datensatz: Diese fünf Kategorien liefern rund um
 * Zürich echte, unterschiedliche Ziele in vielen Himmelsrichtungen. (Bei
 * Gipfel, Gewässer u. a. hat Google dort nur allgemeine Sehenswürdigkeiten
 * geliefert — die taugen nicht als Aushängeschild.)
 */
export const DEMO_START = {
  kategorien: ['Orte & Städte', 'Kirche', 'Museum', 'Restaurant', 'Park'],
  bisKm: 10,
};

/** Ab dieser Entfernung gilt ein Ort im Datensatz als Fernziel (Auckland, Rom …). */
const FERNZIEL_AB_KM = 100;

/** Nur dieser eine Datensatz ist vorgesehen. */
const ERLAUBTE_DEMOS = ['zurich'];

interface Datensatz {
  standort: { lat: number; lng: number };
  radiusKm: number;
  orte: POI[];
}

/**
 * Wurde die App als reine Demo gebaut (`VITE_NUR_DEMO=1`)?
 *
 * Dann fragt sie nie Google an, sondern arbeitet ausschließlich mit dem
 * Zürich-Datensatz. Gedacht für öffentlich erreichbare Vorschauen, bei denen
 * keine API-Kosten entstehen dürfen.
 */
export function istNurDemoBuild(): boolean {
  return import.meta.env?.VITE_NUR_DEMO === '1';
}

/**
 * Läuft die App im Demo-Modus?
 *
 * Die Suchzeichenfolge kann übergeben werden, damit die Prüfung ohne Browser
 * testbar bleibt.
 */
export function istDemoModus(
  suche: string = typeof window !== 'undefined' ? window.location.search : '',
  nurDemo: boolean = istNurDemoBuild(),
): boolean {
  // Demo-only-Build (Produktwebseite, Vercel-Vorschau): immer Demo, egal
  // welche Parameter in der Adresse stehen. So kann niemand durch Weglassen
  // von `?demo=zurich` eine kostenpflichtige Google-Abfrage auslösen.
  if (nurDemo) return true;
  const wert = new URLSearchParams(suche).get('demo');
  return wert !== null && ERLAUBTE_DEMOS.includes(wert);
}

/**
 * Ist die App in eine fremde Seite eingebettet?
 *
 * Dann unterbleiben Kamerazugriff und Standortabfrage: Beide würden in einem
 * eingebetteten Rahmen ohnehin nur eine Berechtigungsabfrage auslösen, die
 * niemand erwartet, der gerade eine Produktseite liest.
 */
export function istEingebettet(suche: string = typeof window !== 'undefined' ? window.location.search : ''): boolean {
  return new URLSearchParams(suche).get('embed') === '1';
}

/**
 * Sprache aus dem Aufruf, etwa `?lang=de`.
 *
 * Die einbettende Seite gibt ihre eigene Sprache mit: Eine deutsche
 * Produktseite mit englischsprachiger App im Rahmen wirkt unfertig.
 * Liefert `null`, wenn nichts oder Unbekanntes angegeben ist — dann bleibt
 * es bei der gespeicherten Wahl.
 */
export function demoSprache(
  suche: string = typeof window !== 'undefined' ? window.location.search : '',
): string | null {
  const kuerzel = new URLSearchParams(suche).get('lang');
  const zuordnung: Record<string, string> = {
    de: 'Deutsch',
    en: 'English',
    fr: 'Französisch',
    es: 'Spanisch',
    pt: 'Portugiesisch',
    ja: 'Japanisch',
  };
  return kuerzel ? (zuordnung[kuerzel] ?? null) : null;
}

/** Entfernung in Kilometern (Haversine) — wie im Rest des Projekts. */
export function entfernungKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Filtert den Datensatz wie eine echte Umkreissuche.
 *
 * Als eigene Funktion herausgezogen, damit sie ohne Netzzugriff geprüft
 * werden kann.
 */
export function demoOrteAus(
  daten: Datensatz,
  kategorien: string[],
  bisKm: number,
  abKm = 0,
): POI[] {
  if (kategorien.length === 0) return [];
  return daten.orte.filter((ort) => {
    if (!kategorien.includes(ort.category)) return false;
    const km = entfernungKm(daten.standort, ort);
    return km >= abKm && km <= bisKm;
  });
}

/**
 * Die Fernziele des Datensatzes (Auckland, Rom, Nairobi …). Sie werden in
 * der eigenständigen Demo als Finder-Ziele vorbelegt und zeigen, dass die
 * App auch um den halben Globus peilt.
 */
export function demoFernzieleAus(daten: Datensatz): POI[] {
  return daten.orte.filter((ort) => entfernungKm(daten.standort, ort) > FERNZIEL_AB_KM);
}

/** Freitextsuche im Datensatz — genügsamer Ersatz für die Textsuche. */
export function demoSucheAus(daten: Datensatz, anfrage: string, bisKm: number): POI[] {
  const gesucht = anfrage.trim().toLowerCase();
  if (!gesucht) return [];
  return daten.orte.filter((ort) => {
    if (!ort.name.toLowerCase().includes(gesucht)) return false;
    return entfernungKm(daten.standort, ort) <= bisKm;
  });
}

// ── Laden ───────────────────────────────────────────────────────────
let geladen: Promise<Datensatz> | null = null;

/** Lädt den Datensatz genau einmal und merkt ihn sich. */
export function demoDaten(): Promise<Datensatz> {
  if (!geladen) {
    // Über BASE_URL statt fest ab der Wurzel: Auf der Produktwebseite liegt
    // die App in einem Unterverzeichnis (/app/), lokal unter /.
    const wurzel = import.meta.env.BASE_URL ?? '/';
    geladen = fetch(`${wurzel}demo/zurich.json`.replace(/\/{2,}/g, '/'))
      .then((antwort) => {
        if (!antwort.ok) throw new Error(`Demo-Datensatz nicht ladbar (${antwort.status})`);
        return antwort.json() as Promise<Datensatz>;
      })
      .catch((fehler) => {
        // Beim nächsten Versuch neu laden statt den Fehler festzuhalten.
        geladen = null;
        throw fehler;
      });
  }
  return geladen;
}

export async function demoOrte(kategorien: string[], bisKm: number, abKm = 0): Promise<POI[]> {
  return demoOrteAus(await demoDaten(), kategorien, bisKm, abKm);
}

export async function demoSuche(anfrage: string, bisKm: number): Promise<POI[]> {
  return demoSucheAus(await demoDaten(), anfrage, bisKm);
}
