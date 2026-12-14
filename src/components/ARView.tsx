
import { useState, useRef, useEffect, useMemo, type CSSProperties } from 'react';
import { istEingebettet } from '../services/demoService';
import { AppState } from '../types';
import { POI, calculateDistance, calculateBearing } from '../constants';
import { RefreshCw, Navigation, LocateFixed as MapPin, Utensils, Landmark, Gamepad2, Palmtree, Baby, Library, Hotel, ZoomIn, ZoomOut, Compass, ChevronDown, PanelRightOpen, SlidersHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import landscapeImage from '../assets/ar-landscape.png';
import { t } from '../i18n';

interface ARViewProps {
  state: AppState;
  pois: POI[];
  finderPOIs: POI[];
  twoWayFinderIds: string[];
  elevation: number | null;
  elevationError: string | null;
  unit: 'km' | 'mi';
  isSearching: boolean;
  language: string;
  onRefresh: () => void;
  onSelectPOI: (poi: POI | null) => void;
  onRangeChange: (range: number) => void;
  onMinRangeChange: (range: number) => void;
  onRangeLimitChange: (range: number) => void;
  onOpenMenu: () => void;
  onCloseMenu: () => void;
  onHeadingChange: (h: number) => void;
}

const FOV = 120; // Breiteres Sichtfeld für den PC-Testmodus

function poiThemeKind(category: string) {
  if (category === 'Finder') return 'target';
  if (['Restaurant', 'Bäckerei', 'Bar', 'Eisdiele', 'Imbiss'].includes(category)) return 'food';
  if (['Aussichtspunkt', 'Kirche', 'Museum', 'Schloss/Burg', 'Sehenswürdigkeit', 'Strand', 'Wanderziel'].includes(category)) return 'sight';
  return 'target';
}
function categoryColor(category: string) {
  return `var(--color-cat-${poiThemeKind(category)})`;
}

export function ARView({ state, pois, finderPOIs, twoWayFinderIds, elevation, elevationError, unit, isSearching, language, onRefresh, onSelectPOI, onRangeChange, onMinRangeChange, onRangeLimitChange, onOpenMenu, onCloseMenu, onHeadingChange }: ARViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [showResults, setShowResults] = useState(false);
  const [showRangePanel, setShowRangePanel] = useState(false);
  const unitFactor = unit === 'mi' ? 0.621371 : 1;
  const unitLabel = unit === 'mi' ? 'mi' : 'km';
  const displayDistance = (km: number) => `${(km * unitFactor).toFixed(km * unitFactor % 1 === 0 ? 0 : 1)} ${unitLabel}`;
  const inputToKm = (value: number) => value / unitFactor;

  useEffect(() => {
    /*
     * Eingebettet auf der Produktwebseite (`?embed=1`) bleiben Kamera und
     * Bewegungssensoren aus. In einem fremden Rahmen sind beide durch die
     * Berechtigungsrichtlinie ohnehin gesperrt — der Versuch erzeugt nur
     * Fehler in der Konsole. Stattdessen läuft das Landschafts-Standbild,
     * das die App als Rückfall ohnehin mitbringt.
     */
    if (istEingebettet()) return;

    // Check if we need permission for compass (iOS)
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      setNeedsPermission(true);
    }

    let activeStream: MediaStream | null = null;
    let cancelled = false;

    async function setupCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Kamera wird von diesem Browser nicht unterstützt.');
        return;
      }
      try {
        const videoStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        activeStream = videoStream;
        if (cancelled) {
          videoStream.getTracks().forEach((track) => track.stop());
        } else {
          setStream(videoStream);
        }
      } catch (err) {
        console.error('Camera access denied or not available', err);
        setCameraError('Kamerabild konnte nicht gestartet werden.');
      }
    }
    setupCamera();

    const handleOrientation = (e: DeviceOrientationEvent) => {
      // Use webkitCompassHeading if available (iOS), otherwise use alpha (Android/Web)
      const compass = (e as any).webkitCompassHeading;
      const heading = compass !== undefined ? compass : (e.alpha !== null ? (360 - (e.alpha || 0)) : null);
      if (heading !== null) {
        onHeadingChange(heading);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      cancelled = true;
      activeStream?.getTracks().forEach((track) => track.stop());
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    void video.play().catch((err) => {
      console.error('Kamera-Video konnte nicht abgespielt werden', err);
      setCameraError('Kamerabild konnte nicht abgespielt werden.');
    });
  }, [stream]);

  const retryCamera = async () => {
    setCameraError(null);
    stream?.getTracks().forEach((track) => track.stop());
    try {
      const videoStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      setStream(videoStream);
    } catch (err) {
      console.error('Camera retry failed', err);
      setCameraError('Kamerabild konnte nicht gestartet werden. Prüfe die Kamera-Freigabe in Safari.');
    }
  };

  const openCategoryPanel = () => { setShowRangePanel(false); onOpenMenu(); };
  const toggleRangePanel = () => { if (!showRangePanel) onCloseMenu(); setShowRangePanel((open) => !open); };

  const requestCompassPermission = async () => {
    try {
      const response = await (DeviceOrientationEvent as any).requestPermission();
      if (response === 'granted') {
        setNeedsPermission(false);
      }
    } catch (err) {
      console.error("Permission error", err);
    }
  };

  const filteredPOIs = useMemo(() => {
    const nearby = pois.filter(poi => {
      const dist = calculateDistance(state.userLocation, { lat: poi.lat, lng: poi.lng }) / 1000;
      return dist >= state.rangeMinKm && dist <= state.rangeKm;
    });
    // Finder-Ziele bleiben unabhängig vom lokalen Umkreis sichtbar; bei 2× gibt es eine zweite, gegenüberliegende Peilung.
    const finder = finderPOIs.flatMap((poi) => twoWayFinderIds.includes(poi.id) ? [poi, { ...poi, id: `${poi.id}--opposite`, name: `${poi.name} · Gegenrichtung`, category: 'Finder' }] : [poi]);
    return [...finder, ...nearby.filter((poi) => !finderPOIs.some((finderPoi) => finderPoi.id === poi.id))];
  }, [pois, finderPOIs, twoWayFinderIds, state.rangeKm, state.rangeMinKm, state.userLocation]);

  const getPoiScreenPos = (poi: POI) => {
    const effectiveFov = FOV / zoom;
    const bearing = (calculateBearing(state.userLocation, { lat: poi.lat, lng: poi.lng }) + (poi.id.endsWith('--opposite') ? 180 : 0)) % 360;
    let relativeBearing = (bearing - state.userHeading + 540) % 360 - 180;
    
    // Jede Ortsmarkierung folgt derselben Peilbewegung. Außerhalb des Sichtfelds
    // wird sie vom Viewport abgeschnitten, statt am Rand künstlich einzufrieren.
    const x = 50 + (relativeBearing / (effectiveFov / 2)) * 46;
    return { x, isOffscreen: Math.abs(relativeBearing) > effectiveFov / 2 };
  };

  const getHeadingName = (h: number) => {
    const sectors = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
    return sectors[Math.round(h / 45) % 8];
  };
  const compassPrecision = zoom >= 2.75 ? 0.1 : zoom >= 2 ? 1 : 10;
  const compassTickStep = zoom >= 2.75 ? 0.2 : zoom >= 2 ? 2 : 10;
  const roundedHeading = Math.round(state.userHeading / compassPrecision) * compassPrecision;
  const formatHeading = (heading: number) => heading.toFixed(compassPrecision < 1 ? 1 : 0);
  const compassTicks = Array.from({ length: 13 }, (_, index) => {
    const relative = (index - 6) * compassTickStep;
    const heading = (roundedHeading + relative + 360) % 360;
    const cardinal = compassPrecision === 10 && heading % 90 === 0 ? getHeadingName(heading) : '';
    return { relative, heading, cardinal };
  });

  const markerLayouts = (() => {
    const placed: Array<{ x: number; lane: number }> = [];
    return filteredPOIs
      .map((poi) => ({ poi, pos: getPoiScreenPos(poi) }))
      .sort((a, b) => a.pos.x - b.pos.x)
      .flatMap(({ poi, pos }) => {
        const occupiedLanes = placed.filter((item) => Math.abs(item.x - pos.x) < 32).map((item) => item.lane);
        let lane = 0;
        while (occupiedLanes.includes(lane)) lane += 1;
        if (lane > 4) return [];
        placed.push({ x: pos.x, lane });
        const baseTop = 12 + (pos.x % 9);
        return [{ poi, pos, top: state.labelOrientation === 'vertical' ? Math.min(38, baseTop + lane * 7) : Math.min(72, baseTop + lane * 15) }];
      });
  })();
  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Background: Camera or Mock */}
      <div className="absolute inset-0 z-0 bg-background">
        {stream ? (
          <video 
            ref={videoRef}

            autoPlay 
            playsInline 
            muted 
            className="w-full h-full object-cover transition-transform duration-200" style={{ transform: `scale(${zoom})` }}
          />
        ) : (
          <img 
            alt="AR Landscape View" 
            className="w-full h-full object-cover grayscale-[0.2] brightness-50 transition-transform duration-200" style={{ transform: `scale(${zoom})` }} 
            src={landscapeImage} 
            referrerPolicy="no-referrer"
          />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-background via-transparent to-transparent opacity-80" />
        {cameraError && <div className="absolute bottom-36 left-4 right-4 z-20 rounded-xl bg-black/65 px-3 py-2 text-center text-[10px] text-on-surface-variant">{cameraError}</div>}
      </div>

      {/* AR HUD Layer */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        {/* No points found indicator */}
        <AnimatePresence>
          {!isSearching && filteredPOIs.length === 0 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute top-20 left-1/2 -translate-x-1/2 text-center"
            >
              <div className="glass-panel px-6 py-4 rounded-2xl flex flex-col items-center gap-2">
                <RefreshCw 
                  className="w-6 h-6 text-on-surface-variant cursor-pointer pointer-events-auto active:rotate-180 transition-transform" 
                  onClick={onRefresh}
                />
                <span className="text-xs text-on-surface-variant font-medium">{t(language, 'noPlaces')}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {filteredPOIs.length > 0 && (
          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 glass-panel rounded-full px-4 py-2 text-center border border-primary/20">
            <span className="font-label text-[10px] text-on-surface-variant whitespace-nowrap">{filteredPOIs.length} Ziele im Umkreis · Ansicht mit Maus ziehen oder Richtung ändern</span>
          </div>
        )}
        {/* Center Reticle */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
          <div className="w-64 h-64 border-2 border-primary/20 rounded-full flex items-center justify-center">
            <div className="w-32 h-32 border border-primary/40 rounded-full border-dashed" />
            <div className="absolute w-[1px] h-full bg-primary/20" />
            <div className="absolute w-full h-[1px] bg-primary/20" />
          </div>
        </div>
        {state.showElevation && <div className="absolute inset-x-0 top-[18%] bottom-44 z-[12] flex flex-col justify-between pointer-events-none">
          {[-40, -20, 0, 20, 40].map((offset) => <div key={offset} className="relative border-t border-dashed border-secondary/70"><span className="absolute left-3 -top-3 rounded bg-background/75 px-1 font-mono text-[10px] font-bold text-secondary">{elevation === null ? 'Höhe …' : `${Math.round(elevation + offset)} m`}</span></div>)}
          <div className="absolute right-3 top-2 max-w-52 rounded bg-background/75 px-2 py-1 font-label text-[9px] uppercase tracking-widest text-secondary">{elevationError ? `Höhe: ${elevationError}` : elevation === null ? 'Geländehöhe wird geladen' : `Geländehöhe ${Math.round(elevation)} m`}</div>
        </div>}

        {/* Waypoints */}
        <AnimatePresence>
          {markerLayouts.map(({ poi, pos, top }) => {
            const dist = calculateDistance(state.userLocation, { lat: poi.lat, lng: poi.lng });
            const shownDistance = poi.id.endsWith('--opposite') ? Math.max(0, 40030 - dist / 1000) * 1000 : dist;
            const distLabel = shownDistance >= 1000 ? displayDistance(shownDistance / 1000) : `${Math.round(shownDistance * (unit === 'mi' ? 3.28084 : 1))}${unit === 'mi' ? 'ft' : 'm'}`;
            const color = categoryColor(poi.category);

            
            const Icon = {
              'Städte': MapPin,
              'Restaurants': Utensils,
              'Sehenswürdigkeiten': Landmark,
              'Freizeit': Gamepad2,
              'Strand': Palmtree,
              'Spielplatz': Baby,
              'Museen': Library,
              'Hotels': Hotel,
            }[poi.category] || MapPin;

            return (
              <motion.div
                key={poi.id}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                style={{ left: `${pos.x}%`, top: 0, height: '100%' }}
                className={`poi poi--${poiThemeKind(poi.category)} ${poi.category === 'Finder' ? 'poi--finder' : ''} absolute w-0 pointer-events-auto cursor-pointer`}
                onClick={() => onSelectPOI(poi)}
              >
                <div className="absolute -translate-x-1/2" style={{ top: `${top}%` }}>
                  <div className={`poi-box min-w-[100px] ${state.labelOrientation === 'vertical' ? 'poi-box--vertical' : ''}`} style={{ '--poi-color': color } as CSSProperties}>
                    <span className="poi-name block max-w-[150px] truncate">{poi.name}</span>
                    <span className="poi-dist">{distLabel}</span>
                  </div>
                </div>
                <div className="poi-leader absolute" style={{ left: '50%', top: `calc(${top}% + 56px)`, height: `max(16px, calc(78% - ${top}% - 56px))`, zIndex: 0 }} />
                <div className="absolute -translate-x-1/2" style={{ top: '78%', zIndex: 1 }}>
                  <Icon className="w-8 h-8" style={{ color }} />
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Control Overlays */}
      <div className="absolute inset-0 z-[40] pointer-events-none">
        {filteredPOIs.length > 0 && (
          <div className="absolute top-4 left-4 right-4 pointer-events-auto">
            <button onClick={() => setShowResults((open) => !open)} className="glass-panel flex w-full items-center justify-between rounded-xl border border-primary/20 px-3 py-2 text-left">
              <span className="font-label text-[10px] uppercase tracking-widest text-primary">{filteredPOIs.length} {t(language, 'targets')} · {displayDistance(state.rangeMinKm)}–{displayDistance(state.rangeKm)}</span>
              {isSearching ? <RefreshCw className="h-4 w-4 animate-spin text-primary" /> : <ChevronDown className={`h-4 w-4 text-primary transition-transform ${showResults ? 'rotate-180' : ''}`} />}
            </button>
            {showResults && <div className="mt-2 max-h-56 overflow-y-auto rounded-2xl glass-panel p-3">
              {filteredPOIs.map((poi) => <button key={poi.id} onClick={() => onSelectPOI(poi)} className="block w-full rounded-lg px-2 py-2 text-left hover:bg-white/10">
                <span className="block truncate text-sm font-headline font-bold" style={{ color: categoryColor(poi.category) }}>{poi.name}</span>
                <span className="block truncate text-[10px] text-on-surface-variant">{poi.description || poi.category}</span>
              </button>)}
            </div>}
          </div>
        )}
        <button onClick={openCategoryPanel} className="absolute left-0 top-[35%] -translate-y-1/2 rounded-r-2xl bg-primary px-3 py-7 text-on-primary shadow-[0_0_24px_rgba(0,218,243,0.45)] pointer-events-auto" aria-label="Kategorien öffnen">
          <PanelRightOpen className="h-5 w-5" />
        </button>
<button onClick={toggleRangePanel} className={`absolute ${showRangePanel ? 'left-64' : 'left-0'} top-[calc(35%+77px)] z-[50] -translate-y-1/2 rounded-r-2xl bg-secondary transition-[left] duration-300 px-3 py-7 text-on-secondary shadow-[0_0_24px_rgba(69,254,201,0.4)] pointer-events-auto`} aria-label="Entfernungsbereich öffnen">
          <SlidersHorizontal className="h-5 w-5" />
        </button>
        <AnimatePresence>{showRangePanel && <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 25, stiffness: 220 }} className="absolute bottom-44 left-0 top-20 z-[45] flex w-64 flex-col overflow-hidden rounded-r-2xl glass-panel border border-secondary/30 p-4 pointer-events-auto">
          <p className="mb-3 text-center font-label text-[9px] font-bold uppercase tracking-widest text-secondary">{t(language, 'range')}</p>
          <div className="flex min-h-0 flex-1 items-center justify-around"><label className="flex h-full min-h-0 flex-col items-center gap-2 text-sm text-on-surface-variant"><span>{t(language, 'from')}</span><output className="rounded bg-secondary/15 px-2 py-1 text-secondary">{displayDistance(state.rangeMinKm)}</output><input type="range" min="0" max={state.rangeLimitKm * unitFactor} step="0.5" value={state.rangeMinKm * unitFactor} onChange={(event) => onMinRangeChange(inputToKm(Number(event.target.value)))} style={{ writingMode: 'vertical-lr', WebkitAppearance: 'slider-vertical', transform: 'rotate(180deg)' }} className="range-touch min-h-0 flex-1 w-16 accent-secondary" /><input type="number" inputMode="decimal" min="0" max={state.rangeLimitKm * unitFactor} value={(state.rangeMinKm * unitFactor).toFixed(1)} onChange={(event) => onMinRangeChange(inputToKm(Number(event.target.value)))} className="w-20 rounded bg-background p-2 text-center text-on-surface" /></label><label className="flex h-full min-h-0 flex-col items-center gap-2 text-sm text-on-surface-variant"><span>{t(language, 'to')}</span><output className="rounded bg-primary/15 px-2 py-1 text-primary">{displayDistance(state.rangeKm)}</output><input type="range" min="0" max={state.rangeLimitKm * unitFactor} step="0.5" value={state.rangeKm * unitFactor} onChange={(event) => onRangeChange(inputToKm(Number(event.target.value)))} style={{ writingMode: 'vertical-lr', WebkitAppearance: 'slider-vertical', transform: 'rotate(180deg)' }} className="range-touch min-h-0 flex-1 w-16 accent-primary" /><input type="number" inputMode="decimal" min="0" max={state.rangeLimitKm * unitFactor} value={(state.rangeKm * unitFactor).toFixed(1)} onChange={(event) => onRangeChange(inputToKm(Number(event.target.value)))} className="w-20 rounded bg-background p-2 text-center text-on-surface" /></label></div><label className="mt-2 block shrink-0 text-xs text-on-surface-variant">{t(language, 'scaleHeight')}: {displayDistance(state.rangeLimitKm)}<input type="range" min={15 * unitFactor} max={250 * unitFactor} step="5" value={state.rangeLimitKm * unitFactor} onChange={(event) => onRangeLimitChange(inputToKm(Number(event.target.value)))} className="range-touch mt-2 w-full accent-primary" /></label>
        </motion.div>}</AnimatePresence>

        {/* Interaction controls top right */}
        <div className="absolute right-4 top-28 flex flex-col gap-3 pointer-events-auto">
          {/* Eingebettet ist die Kamera durch die Berechtigungsrichtlinie
              gesperrt — ein Knopf, der nichts bewirken kann, gehört weg. */}
          {!stream && !istEingebettet() && (
            <button
              onClick={retryCamera}
              className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-full font-headline font-bold text-[10px] tracking-widest uppercase shadow-lg shadow-primary/20"
            >
              {t(language, 'startCamera')}
            </button>
          )}
          <button onClick={() => setZoom((value) => Math.min(3, Number((value + 0.25).toFixed(2))))} className="w-10 h-10 rounded-full glass-panel flex items-center justify-center text-primary-fixed-dim hover:bg-primary/20 transition-all" aria-label="Ansicht vergrößern">
            <ZoomIn className="w-5 h-5" />
          </button>
          <button onClick={() => setZoom((value) => Math.max(1, Number((value - 0.25).toFixed(2))))} className="w-10 h-10 rounded-full glass-panel flex items-center justify-center text-primary-fixed-dim hover:bg-primary/20 transition-all" aria-label="Ansicht verkleinern">
            <ZoomOut className="w-5 h-5" />
          </button>
        </div>
        {needsPermission && <button onClick={requestCompassPermission} className="absolute left-1/2 top-16 z-[50] -translate-x-1/2 rounded-full bg-secondary px-4 py-2 font-headline text-[10px] font-bold uppercase tracking-widest text-on-secondary shadow-lg shadow-secondary/20 pointer-events-auto"><Compass className="mr-2 inline h-4 w-4" />{t(language, 'calibrate')}</button>}
      </div>

      {/* Freigestellte Präzisionsskala: Die Mittellinie ist die aktuelle Peilung. */}
      <div className="pointer-events-none absolute bottom-24 left-0 right-0 z-30 px-5">
        <div className="relative mx-auto max-w-xl px-3 pb-2 pt-6 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]">
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-headline text-sm font-bold tracking-widest text-primary">
            {formatHeading(roundedHeading)}° {getHeadingName(roundedHeading)}
          </div>
          <div className="relative flex h-9 items-end justify-between">
            {compassTicks.map((tick) => (
              <div key={tick.relative} className="flex h-full w-px flex-col items-center justify-end bg-primary/70">
                <span className="mb-1 -translate-y-4 whitespace-nowrap font-label text-[9px] font-bold text-on-surface">{tick.cardinal || `${formatHeading(tick.heading)}°`}</span>
              </div>
            ))}
            <div className="absolute bottom-0 left-1/2 h-10 w-0.5 -translate-x-1/2 bg-secondary shadow-[0_0_10px_rgba(69,254,201,0.9)]" />
          </div>
          <div className="absolute -top-3 left-1/2 h-6 w-6 -translate-x-1/2">
            <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-secondary shadow-[0_0_7px_rgba(69,254,201,0.9)]" />
            <div className="absolute left-0 top-1/2 h-0.5 w-full -translate-y-1/2 bg-secondary shadow-[0_0_7px_rgba(69,254,201,0.9)]" />
          </div>
        </div>
      </div>
      <style>{`
        .vertical-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #00daf3;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(0, 218, 243, 0.5);
        }
      `}</style>
    </div>
  );
}



