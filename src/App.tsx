/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import brandLogo from '../design/logo/geo-vertical-logo-cropped.png';
import { ARView } from './components/ARView';
import { CategoryMenu } from './components/CategoryMenu';
import { FinderPanel } from './components/FinderPanel';
import { PlaceDetail } from './components/PlaceDetail';
import { MapView } from './components/MapView';
import { TopBar } from './components/TopBar';
import { DiagnosticsOverlay } from './components/DiagnosticsOverlay';
import { BottomNav } from './components/BottomNav';
import { AppState, initialLocation } from './types';
import { istDemoModus, istEingebettet, demoSprache, demoDaten, demoFernzieleAus, DEMO_STANDORT, DEMO_START } from './services/demoService';
import { CATEGORIES, POI } from './constants';
import { fetchElevation, fetchNearbyPOIs, fetchPlusCode, searchPlaces } from './services/locationService';
import { AnimatePresence, motion } from 'motion/react';
import { t } from './i18n';

type DesignTheme = 'Classic' | 'Technic' | 'Nautic' | 'Flight' | 'Matrix' | 'Outdoor' | 'Light' | 'Dark' | 'LGBTQ' | 'SKA';
const DESIGN_THEMES: DesignTheme[] = ['Classic', 'Technic', 'Nautic', 'Flight', 'Matrix', 'Outdoor', 'Light', 'Dark', 'LGBTQ', 'SKA'];

export default function App() {
  const [state, setState] = useState<AppState>({
    view: 'AR',
    // Die Demo startet immer mit einer vorbereiteten Auswahl, damit sofort
    // Ziele zu sehen sind (siehe DEMO_START).
    selectedCategories: istDemoModus() ? [...DEMO_START.kategorien] : (() => { const saved = JSON.parse(localStorage.getItem('geo-verticalisation-categories') || '["Orte & Städte"]') as string[]; const migrated = saved.map((category) => category === 'Alle Orte' ? 'Orte & Städte' : category); const valid = migrated.filter((category) => CATEGORIES.includes(category)); return valid.length ? valid : ['Orte & Städte']; })(),
    rangeKm: istDemoModus() ? DEMO_START.bisKm : 5,
    rangeMinKm: 0,
    rangeLimitKm: 15,
    selectedPOI: null,
    // Im Demo-Modus steht der Standort fest auf Zürich (siehe demoService).
    userLocation: istDemoModus() ? DEMO_STANDORT : initialLocation,
    userHeading: 0,
    labelOrientation: 'horizontal',
    showElevation: false,
    distanceUnit: (localStorage.getItem('geo-verticalisation-unit') as 'km' | 'mi') || 'km',
  });

  const [nearbyPOIs, setNearbyPOIs] = useState<POI[]>([]);
  const [isLocating, setIsLocating] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  // Eingebettet gibt die Webseite ihre Sprache mit (?lang=de); sonst gilt
  // die gespeicherte Wahl.
  const [language, setLanguage] = useState(() => demoSprache() || localStorage.getItem('geo-verticalisation-language') || 'English');
  const [elevation, setElevation] = useState<number | null>(null);
  const [elevationError, setElevationError] = useState<string | null>(null);
  const [plusCode, setPlusCode] = useState<string | null>(null);
  const lastElevationRequest = useRef<{ lat: number; lng: number } | null>(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [activeTextQuery, setActiveTextQuery] = useState<string | null>(null);
  const [finderPOIs, setFinderPOIs] = useState<POI[]>(() => JSON.parse(localStorage.getItem('geo-verticalisation-finder') || '[]'));
  const [activeFinderPlaceIds, setActiveFinderPlaceIds] = useState<string[]>(() => JSON.parse(localStorage.getItem('geo-verticalisation-active-finder') || '[]'));
  const [twoWayFinderIds, setTwoWayFinderIds] = useState<string[]>(() => JSON.parse(localStorage.getItem('geo-verticalisation-two-way-finder') || '[]'));

  /*
   * Eigenständige Demo: Fernziele (Auckland, Rom …) als aktive Finder-Ziele
   * vorbelegen. Nicht in der Webseiten-Einbettung — dort bestimmt die Seite,
   * was der Rahmen zeigt. Eigene Finder-Einträge bleiben erhalten.
   */
  useEffect(() => {
    if (!istDemoModus() || istEingebettet()) return;
    demoDaten()
      .then((daten) => {
        const fern = demoFernzieleAus(daten);
        setFinderPOIs((vorher) => [...fern, ...vorher.filter((p) => !fern.some((f) => f.id === p.id))]);
        setActiveFinderPlaceIds((vorher) => Array.from(new Set([...vorher, ...fern.map((f) => f.id)])));
      })
      .catch(() => { /* Ohne Datensatz bleibt der Finder einfach leer. */ });
  }, []);
  const [designTheme, setDesignTheme] = useState<DesignTheme>(() => {
    const savedTheme = localStorage.getItem('geo-verticalisation-design');
    return DESIGN_THEMES.includes(savedTheme as DesignTheme) ? savedTheme as DesignTheme : 'Classic';
  });

  const apiKeyReady = true;

  useEffect(() => {
    localStorage.setItem('geo-verticalisation-design', designTheme);
  }, [designTheme]);
  useEffect(() => { localStorage.setItem('geo-verticalisation-categories', JSON.stringify(state.selectedCategories)); }, [state.selectedCategories]);
  useEffect(() => { localStorage.setItem('geo-verticalisation-finder', JSON.stringify(finderPOIs)); }, [finderPOIs]);
  useEffect(() => { localStorage.setItem('geo-verticalisation-active-finder', JSON.stringify(activeFinderPlaceIds)); }, [activeFinderPlaceIds]);
  useEffect(() => { localStorage.setItem('geo-verticalisation-two-way-finder', JSON.stringify(twoWayFinderIds)); }, [twoWayFinderIds]);
  useEffect(() => { localStorage.setItem('geo-verticalisation-language', language); }, [language]);
  useEffect(() => { const timeout = window.setTimeout(() => setIntroDone(true), 3000); return () => window.clearTimeout(timeout); }, []);

  // Watch Geolocation
  useEffect(() => {
    // Im Demo-Modus ist der Standort fest vorgegeben. Eine Standortabfrage
    // würde in der eingebetteten Ansicht nur eine Berechtigungsabfrage
    // auslösen, die niemand erwartet, der eine Produktseite liest.
    if (istDemoModus()) {
      setIsLocating(false);
      return;
    }

    if (!("geolocation" in navigator)) {
      console.error("Geolocation not available");
      setIsLocating(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setState(prev => ({
          ...prev,
          userLocation: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          }
        }));
        setIsLocating(false);
      },
      (err) => {
        console.error("Geolocation error:", err);
        setIsLocating(false);
      },
      { enableHighAccuracy: true }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  /*
   * Fernsteuerung durch die einbettende Webseite.
   *
   * Beim Scrollen dort wechselt der Dummy die Ansicht — nur im Demo-Modus
   * und nur von erlaubten Absendern. Ohne diese Prüfung könnte jede fremde
   * Seite, die die App einbettet, sie fernsteuern.
   */
  useEffect(() => {
    if (!istDemoModus()) return;

    const erlaubteAbsender = [
      'http://localhost:4321',
      'http://127.0.0.1:4321',
      'https://geovertical.captain-webhook.com',
      'https://geo-vertical.com',
      'https://www.geo-vertical.com',
      // Auf dem Server liegen Seite und App unter derselben Domain; dann
      // ist der Absender die eigene Herkunft.
      typeof window !== 'undefined' ? window.location.origin : '',
    ].filter(Boolean);

    const beiNachricht = (ereignis: MessageEvent) => {
      if (!erlaubteAbsender.includes(ereignis.origin)) return;
      const nachricht = ereignis.data;
      if (!nachricht || typeof nachricht !== 'object') return;

      if (nachricht.typ === 'gv-ansicht') {
        const erlaubteAnsichten: AppState['view'][] = ['AR', 'Map', 'Finder', 'Settings', 'Menu'];
        if (erlaubteAnsichten.includes(nachricht.ansicht)) {
          setState((prev) => ({ ...prev, view: nachricht.ansicht }));
        }
      }

      if (nachricht.typ === 'gv-theme' && DESIGN_THEMES.includes(nachricht.theme)) {
        setDesignTheme(nachricht.theme);
      }

      if (nachricht.typ === 'gv-kategorien' && Array.isArray(nachricht.kategorien)) {
        const gueltig = nachricht.kategorien.filter((k: string) => CATEGORIES.includes(k)).slice(0, 5);
        if (gueltig.length > 0) setState((prev) => ({ ...prev, selectedCategories: gueltig }));
      }

      if (nachricht.typ === 'gv-entfernung' && typeof nachricht.bisKm === 'number') {
        setState((prev) => ({
          ...prev,
          rangeKm: Math.max(1, Math.min(nachricht.bisKm, prev.rangeLimitKm)),
        }));
      }
    };

    window.addEventListener('message', beiNachricht);
    return () => window.removeEventListener('message', beiNachricht);
  }, []);

  // Fetch POIs when location or categories change
  const fetchPOIs = useCallback(async () => {
    if (state.selectedCategories.length === 0) { setNearbyPOIs([]); return; }
    setIsSearching(true);
    try {
      setNearbyPOIs(activeTextQuery ? await searchPlaces(activeTextQuery, state.userLocation.lat, state.userLocation.lng, state.rangeKm) : await fetchNearbyPOIs(state.userLocation.lat, state.userLocation.lng, state.selectedCategories, state.rangeKm));
    } catch (error) {
      console.error('POI Fetch Error:', error);
      setNearbyPOIs([]);
    } finally {
      setIsSearching(false);
    }
  }, [activeTextQuery, state.userLocation, state.selectedCategories, state.rangeKm]);

  useEffect(() => {
    // Debounce fetching when range changes
    const timeout = setTimeout(() => {
      fetchPOIs();
    }, 500);
    return () => clearTimeout(timeout);
  }, [fetchPOIs]);

  useEffect(() => {
    if (!state.showElevation) { lastElevationRequest.current = null; return; }
    const previous = lastElevationRequest.current;
    const hasMovedMaterially = !previous || Math.abs(previous.lat - state.userLocation.lat) > 0.001 || Math.abs(previous.lng - state.userLocation.lng) > 0.001;
    if (!hasMovedMaterially) return;
    lastElevationRequest.current = { ...state.userLocation };
    fetchElevation(state.userLocation.lat, state.userLocation.lng)
      .then((result) => { setElevation(result.elevation); setElevationError(null); })
      .catch((error) => { setElevation(null); setElevationError(error.response?.data?.error || 'Höhendaten nicht verfügbar.'); });
  }, [state.showElevation, state.userLocation]);
  useEffect(() => {
    const timeout = window.setTimeout(() => fetchPlusCode(state.userLocation.lat, state.userLocation.lng).then(setPlusCode).catch(() => setPlusCode(null)), 800);
    return () => window.clearTimeout(timeout);
  }, [state.userLocation.lat, state.userLocation.lng]);

  useEffect(() => {

    let isDragging = false;
    let startX = 0;
    
    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      startX = e.clientX;
    };
    
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      setState(prev => ({ ...prev, userHeading: (prev.userHeading - dx / 5 + 360) % 360 }));
      startX = e.clientX;
    };
    
    const onMouseUp = () => {
      isDragging = false;
    };

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  const setView = (view: AppState['view']) => setState(prev => ({ ...prev, view }));
  const setSelectedCategories = (categories: AppState['selectedCategories']) => { setActiveTextQuery(null); setState(prev => ({ ...prev, selectedCategories: categories })); };
  const setRangeKm = (range: number) => {
    setActiveTextQuery(null);
    setState(prev => {
      const nextMax = Math.max(0, Math.min(250, Number.isFinite(range) ? range : 5));
      // Wird "Bis" unter "Von" gezogen, nimmt es "Von" mit nach unten.
      return {
        ...prev,
        rangeMinKm: nextMax < prev.rangeMinKm ? nextMax : prev.rangeMinKm,
        rangeKm: nextMax,
      };
    });
  };
  const setRangeMinKm = (range: number) => {
    setActiveTextQuery(null);
    setState(prev => {
      const nextMin = Math.max(0, Math.min(250, Number.isFinite(range) ? range : 0));
      // Wird "Von" über "Bis" gezogen, nimmt es "Bis" mit nach oben.
      return {
        ...prev,
        rangeMinKm: nextMin,
        rangeKm: nextMin > prev.rangeKm ? nextMin : prev.rangeKm,
      };
    });
  };
  const setRangeLimitKm = (limit: number) => setState((prev) => {
    const nextLimit = Math.max(15, Math.min(250, Number.isFinite(limit) ? limit : 15));
    return { ...prev, rangeLimitKm: nextLimit, rangeKm: Math.min(prev.rangeKm, nextLimit), rangeMinKm: Math.min(prev.rangeMinKm, nextLimit) };
  });
  const selectPOI = (poi: POI | null) => setState(prev => ({ ...prev, selectedPOI: poi }));
  
  const handleTextSearch = (query: string) => { setActiveTextQuery(query); setState(prev => ({ ...prev, view: 'AR' })); };
  const activeFinderPOIs = finderPOIs.filter((poi) => activeFinderPlaceIds.includes(poi.id));
  const addFinderPlace = (poi: POI) => { setFinderPOIs((places) => places.some((place) => place.id === poi.id) ? places : [...places, poi]); setActiveFinderPlaceIds((ids) => ids.includes(poi.id) ? ids : [...ids, poi.id]); };
  const removeFinderPlace = (id: string) => { setFinderPOIs((places) => places.filter((poi) => poi.id !== id)); setActiveFinderPlaceIds((ids) => ids.filter((item) => item !== id)); setTwoWayFinderIds((ids) => ids.filter((item) => item !== id)); };
  const toggleFinderPlace = (id: string) => setActiveFinderPlaceIds((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
  const toggleTwoWay = (id: string) => setTwoWayFinderIds((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
  const importFinderPlaces = (pois: POI[]) => { setFinderPOIs((current) => [...current, ...pois.filter((poi) => !current.some((item) => item.id === poi.id))]); setActiveFinderPlaceIds((ids) => [...new Set([...ids, ...pois.map((poi) => poi.id)])]); };

  if (!introDone) return <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-white px-4 text-black"><img src={brandLogo} alt="G(e)o Vertical" className="mx-auto w-[92vw] max-w-3xl object-contain" /><div className="mt-12 h-2 w-full max-w-sm overflow-hidden rounded-full bg-slate-200"><div className="intro-loading h-full rounded-full bg-[#438a5c]" /></div><p className="mt-5 text-xs text-slate-500">© Dirk Gerlach 2026</p></div>;

  return (
    <div className={`theme-${designTheme.toLowerCase()} bg-background text-on-background font-body min-h-screen overflow-hidden flex flex-col`}>
      <TopBar 
        onDiagnosticsToggle={() => setShowDiagnostics(true)}
        apiKeyReady={apiKeyReady}
      />
      
      <main className="relative flex-grow z-10">
        <DiagnosticsOverlay 
          isOpen={showDiagnostics}
          onClose={() => setShowDiagnostics(false)}
          gpsReady={!isLocating}
          apiKeyReady={apiKeyReady}
          poiCount={nearbyPOIs.length}
        />
        <AnimatePresence mode="wait">
          {(state.view === 'AR' || state.view === 'Menu') && (
            <motion.div
              key="ar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0"
            >
              <ARView 
                state={state} 
                pois={nearbyPOIs}
                finderPOIs={activeFinderPOIs}
                twoWayFinderIds={twoWayFinderIds}
                elevation={elevation}
                elevationError={elevationError}
                unit={state.distanceUnit || 'km'}
                isSearching={isSearching}
                language={language}
                onRefresh={fetchPOIs}
                onSelectPOI={selectPOI} 
                onRangeChange={setRangeKm}
                onMinRangeChange={setRangeMinKm}
                onRangeLimitChange={setRangeLimitKm}
                onOpenMenu={() => setView('Menu')}
                onCloseMenu={() => setView('AR')}
                onHeadingChange={(h) => setState(prev => ({ ...prev, userHeading: h }))}
              />
            </motion.div>
          )}

          {state.view === 'Menu' && (
            <motion.div
              key="menu"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute left-0 top-0 bottom-0 z-50 w-[88%] border-r border-primary/30 bg-background shadow-2xl"
            >
              <button onClick={() => setView('AR')} className="absolute right-0 top-1/2 translate-x-full -translate-y-1/2 rounded-r-2xl bg-primary px-2 py-5 text-on-primary shadow-[0_0_24px_rgba(0,218,243,0.45)]" aria-label="Kategorien schließen">›</button>
              <CategoryMenu 
                language={language}
                selected={state.selectedCategories} 
                onSelect={setSelectedCategories}
                onClose={() => setView('AR')}
                onTextSearch={handleTextSearch}
                isSearching={isSearching}
              />
            </motion.div>
          )}

          {state.view === 'Map' && (
            <motion.div
              key="map"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0"
            >
              <MapView state={state} pois={nearbyPOIs} onRangeChange={setRangeKm} onMinRangeChange={setRangeMinKm} onRangeLimitChange={setRangeLimitKm} onSelectPOI={selectPOI} onOpenMenu={() => setView('Menu')} onHeadingChange={(h) => setState((prev) => ({ ...prev, userHeading: h }))} />
            </motion.div>
          )}

          {state.view === 'Finder' && (
            <motion.div
              key="finder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 bg-background"
            >
              <FinderPanel
                language={language}
                userLocation={state.userLocation}
                places={finderPOIs}
                activePlaceIds={activeFinderPlaceIds}
                onAdd={addFinderPlace}
                twoWayIds={twoWayFinderIds}
                onActivate={(poi) => toggleFinderPlace(poi.id)}
                onToggleTwoWay={toggleTwoWay}
                onRemove={removeFinderPlace}
                onImport={importFinderPlaces}
                onClose={() => setView('AR')}
              />
            </motion.div>
          )}
          {state.view === 'Settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 overflow-y-auto bg-background px-6 pt-10 pb-32"
            >
              <div className="mx-auto max-w-xl space-y-5">
                <div>
                  <p className="font-label text-xs uppercase tracking-widest text-secondary">{t(language, 'settings')}</p>
                  <h2 className="mt-2 font-headline text-3xl font-black text-on-background">G(e)o Vertical</h2>
                </div>
                <div className="glass-panel ghost-border rounded-2xl p-5 space-y-2">
                  <h3 className="font-headline font-bold text-on-surface">{t(language, 'location')}</h3>
                  <p className="text-sm text-on-surface-variant">{t(language, 'plusCode')}: {plusCode || '…'}</p>
                  <p className="mt-3 text-sm text-on-surface-variant">{t(language, 'coordinates')}: {state.userLocation.lat.toFixed(4)}, {state.userLocation.lng.toFixed(4)}</p>
                </div>
                <div className="glass-panel ghost-border rounded-2xl p-5 space-y-3"><h3 className="font-headline font-bold text-on-surface">{t(language, 'language')}</h3><select value={language} onChange={(event) => { setLanguage(event.target.value); document.documentElement.lang = ({ English: 'en', Deutsch: 'de', Französisch: 'fr', Spanisch: 'es', Japanisch: 'ja', Portugiesisch: 'pt' } as Record<string, string>)[event.target.value] || 'en'; }} className="w-full rounded-xl bg-surface-container p-3 text-on-surface"><option>English</option><option>Deutsch</option><option>Französisch</option><option>Spanisch</option><option>Japanisch</option><option>Portugiesisch</option></select><p className="text-xs text-on-surface-variant">{t(language, 'chooseLanguage')}</p></div>
                <div className="glass-panel ghost-border rounded-2xl p-5 space-y-3"><h3 className="font-headline font-bold text-on-surface">{t(language, 'display')}</h3><label className="flex items-center justify-between text-sm"><span>{t(language, 'verticalLabels')}</span><input type="checkbox" checked={state.labelOrientation === 'vertical'} onChange={(e) => setState((p) => ({ ...p, labelOrientation: e.target.checked ? 'vertical' : 'horizontal' }))} className="h-5 w-5 accent-primary" /></label><label className="flex items-center justify-between text-sm"><span>{t(language, 'enableElevation')}</span><input type="checkbox" checked={state.showElevation} onChange={(e) => setState((p) => ({ ...p, showElevation: e.target.checked }))} className="h-5 w-5 accent-primary" /></label><label className="flex items-center justify-between text-sm"><span>{t(language, 'distanceMiles')}</span><input type="checkbox" checked={state.distanceUnit === 'mi'} onChange={(e) => setState((p) => { const distanceUnit = e.target.checked ? 'mi' : 'km'; localStorage.setItem('geo-verticalisation-unit', distanceUnit); return { ...p, distanceUnit }; })} className="h-5 w-5 accent-primary" /></label></div>
                <details className="glass-panel ghost-border rounded-2xl p-5"><summary className="cursor-pointer font-headline font-bold text-on-surface">{t(language, 'guide')}</summary><div className="mt-3 space-y-4 text-sm text-on-surface-variant"><p><b>Explore:</b> {t(language, 'guideExplore')}</p><p><b>Finder:</b> {t(language, 'guideFinder')}</p></div></details>
                <details className="glass-panel ghost-border rounded-2xl p-5"><summary className="cursor-pointer font-headline font-bold text-on-surface">{t(language, 'privacy')}</summary><p className="mt-3 text-sm text-on-surface-variant">{t(language, 'privacyText')}</p></details>
                <div className="glass-panel ghost-border rounded-2xl p-5 space-y-3">
                  <h3 className="font-headline font-bold text-on-surface">{t(language, 'searchRadius')}</h3>
                  <p className="text-sm text-on-surface-variant">{t(language, 'radiusText').replace('{distance}', String(state.rangeKm))}</p>
                </div>
                <div className="glass-panel ghost-border rounded-2xl p-5 space-y-3">
                  <div><h3 className="font-headline font-bold text-on-surface">{t(language, 'design')}</h3><p className="mt-1 text-sm text-on-surface-variant">{t(language, 'designText')}</p></div>
                  <div className="grid grid-cols-2 gap-2">
                    {DESIGN_THEMES.map((theme) => <button key={theme} onClick={() => setDesignTheme(theme)} className={`rounded-xl border px-3 py-3 text-left font-headline text-sm font-bold transition-all ${designTheme === theme ? 'border-primary bg-primary/20 text-primary shadow-[0_0_16px_rgba(0,218,243,0.25)]' : 'border-white/10 bg-surface-container text-on-surface-variant hover:border-primary/40'}`}><span className="block">{theme}</span><span className="mt-1 block font-label text-[9px] font-normal uppercase tracking-wider opacity-75">{designTheme === theme ? t(language, 'active') : t(language, 'choose')}</span></button>)}
                  </div>
                </div>
                <button onClick={() => setView('AR')} className="w-full rounded-full soul-gradient py-4 font-headline text-xs font-bold uppercase tracking-widest text-on-primary">{t(language, 'backToExplore')}</button>
              </div>
            </motion.div>
          )}        </AnimatePresence>

        <AnimatePresence>
          {state.selectedPOI && (
            <PlaceDetail 
              poi={state.selectedPOI} 
              onClose={() => selectPOI(null)} 
              userLocation={state.userLocation}
              language={language}
            />
          )}
        </AnimatePresence>
      </main>

      <BottomNav currentView={state.view} setView={setView} language={language} onExplore={() => { setActiveTextQuery(null); fetchPOIs(); }} />
    </div>
  );
}
