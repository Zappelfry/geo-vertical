
import { AppState } from '../types';
import { POI, calculateDistance, calculateBearing } from '../constants';
import { MapPin, Navigation, Orbit, PanelRightOpen, SlidersHorizontal, Compass } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

interface MapViewProps {
  state: AppState;
  pois: POI[];
  onRangeChange: (range: number) => void;
  onMinRangeChange: (range: number) => void;
  onRangeLimitChange: (range: number) => void;
  onSelectPOI: (poi: POI) => void;
  onOpenMenu: () => void;
  onHeadingChange: (heading: number) => void;
}

export function MapView({ state, pois, onRangeChange, onMinRangeChange, onRangeLimitChange, onSelectPOI, onOpenMenu, onHeadingChange }: MapViewProps) {
  const [showRangePanel, setShowRangePanel] = useState(false);
  const smoothedHeading = useRef(state.userHeading);
  useEffect(() => {
    const onOrientation = (event: DeviceOrientationEvent) => {
      const compass = (event as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
      const rawHeading = compass ?? (event.alpha === null ? null : 360 - event.alpha);
      if (rawHeading === null) return;
      // Kreisförmige Glättung: verhindert Sprünge an 0°/360° und Sensorzittern.
      const difference = ((rawHeading - smoothedHeading.current + 540) % 360) - 180;
      if (Math.abs(difference) < 2) return;
      smoothedHeading.current = (smoothedHeading.current + difference * 0.16 + 360) % 360;
      onHeadingChange(smoothedHeading.current);
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [onHeadingChange]);
  const compassLabels = [{ label: 'N', bearing: 0 }, { label: 'O', bearing: 90 }, { label: 'S', bearing: 180 }, { label: 'W', bearing: 270 }].map((item) => {
    const radians = ((item.bearing - 90) * Math.PI) / 180;
    return { ...item, x: Math.cos(radians) * 165, y: Math.sin(radians) * 165 };
  });
  const visiblePois = pois.filter((poi) => {
    const distance = calculateDistance(state.userLocation, { lat: poi.lat, lng: poi.lng }) / 1000;
    return distance >= state.rangeMinKm && distance <= state.rangeKm;
  });
  // This is a custom "Astral Vector Map" that doesn't require Google Maps API
  // It provides a high-tech radar-style view of the surrounding area
  
  return (
    <div className="w-full h-full bg-background relative overflow-hidden flex flex-col items-center justify-center">
      {/* Background Radar Grids */}
      <div className="absolute inset-0 -translate-y-12 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-primary/5 rounded-full" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-primary/10 rounded-full" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] border border-primary/20 rounded-full" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] border border-primary/30 rounded-full" />
        
        {/* Crosshair lines */}
        <div className="absolute top-1/2 left-0 w-full h-px bg-primary/10" />
        <div className="absolute left-1/2 top-0 w-px h-full bg-primary/10" />
        {[25, 50, 75, 100].map((percent) => <span key={percent} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[calc(100%+1rem)] font-mono text-[8px] font-medium text-primary/45" style={{ marginTop: `${-percent * 2}px` }}>{Math.round(state.rangeKm * percent / 100)} km</span>)}
      </div>
      {/* Radar Center / User */}
      <div className="relative z-10 h-full w-full -translate-y-12 flex items-center justify-center">
        <motion.div 
          animate={{ rotate: state.userHeading }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="absolute w-[400px] h-[400px] border-l border-primary/20 rounded-full pointer-events-none"
          style={{ background: 'conic-gradient(from 345deg, rgba(0, 218, 243, 0.34), transparent 30deg)' }}
        />

        <div className="relative flex items-center justify-center">
          <div className="absolute w-12 h-12 bg-primary/10 rounded-full border border-primary/30 animate-pulse" />
          <motion.div animate={{ rotate: state.userHeading - 45 }} transition={{ duration: 0.45, ease: 'easeOut' }} className="z-20">
             <Navigation className="w-8 h-8 text-primary fill-primary/20 glow-secondary" />
          </motion.div>
        </div>

        {/* Nord-oben-Radar: Welt bleibt stabil, nur die Blickrichtung dreht sich. */}
        {compassLabels.map((item) => (
          <div key={item.label} className="absolute z-20 -translate-x-1/2 -translate-y-1/2 font-headline text-sm font-black text-primary drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]" style={{ left: `calc(50% + ${item.x}px)`, top: `calc(50% + ${item.y}px)` }}>{item.label}</div>
        ))}
        <div className="absolute top-[3.875rem] left-1/2 z-20 -translate-x-1/2 rounded-full border border-primary/30 bg-background/70 px-3 py-1 backdrop-blur-sm">
          <span className="flex items-center gap-2 font-headline text-xs font-bold tracking-widest text-primary"><Compass className="h-4 w-4" />{Math.round(state.userHeading)}°</span>
        </div>
        {/* POI Markers on Radar */}
        {visiblePois.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-[10px] font-headline font-bold text-primary/40 uppercase tracking-[0.3em] animate-pulse">Scanning for signals...</span>
          </div>
        )}
        {visiblePois.map((poi) => {
          const distance = calculateDistance(state.userLocation, { lat: poi.lat, lng: poi.lng }) / 1000;
          const bearing = calculateBearing(state.userLocation, { lat: poi.lat, lng: poi.lng });
          const relativeBearing = bearing;
          
          // Map distance to screen radius (max rangeKm = 200px radius)
          const radiusRatio = Math.min(distance / state.rangeKm, 1);
          const pixelRadius = radiusRatio * 200;
          
          // Convert polar to cartesian (assuming North is Up = 0deg)
          const rad = (relativeBearing - 90) * (Math.PI / 180);
          const x = pixelRadius * Math.cos(rad);
          const y = pixelRadius * Math.sin(rad);

          return (
            <motion.div
              key={poi.id}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute pointer-events-auto cursor-pointer" onClick={() => onSelectPOI(poi)}
              style={{ left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)` }}
            >
              <div className="group relative -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                <div className="hidden group-hover:block absolute left-0 bottom-full mb-2 w-36 overflow-hidden bg-surface-container-highest px-3 py-1.5 rounded-lg border border-primary/30 shadow-2xl z-50">
                   <div className="text-[10px] font-headline font-black text-primary uppercase whitespace-nowrap">{poi.name}</div>
                   <div className="text-[8px] text-on-surface-variant font-medium">{distance.toFixed(1)}km away</div>
                </div>
                <div className="w-3 h-3 bg-secondary rounded-full shadow-[0_0_10px_#45fec9] border-2 border-background" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Dieselben Schnellpanels wie in Explore */}
      <button onClick={onOpenMenu} className="absolute left-0 top-[35%] z-[40] -translate-y-1/2 rounded-r-2xl bg-primary px-3 py-7 text-on-primary shadow-[0_0_24px_rgba(0,218,243,0.45)]" aria-label="Kategorien öffnen"><PanelRightOpen className="h-5 w-5" /></button>
      <button onClick={() => setShowRangePanel((open) => !open)} className={`absolute ${showRangePanel ? 'left-64' : 'left-0'} top-[calc(35%+77px)] z-[50] -translate-y-1/2 rounded-r-2xl bg-secondary px-3 py-7 text-on-secondary transition-[left] duration-300`} aria-label="Entfernungsbereich öffnen"><SlidersHorizontal className="h-5 w-5" /></button>
      <AnimatePresence>{showRangePanel && <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 25, stiffness: 220 }} className="absolute bottom-44 left-0 top-20 z-[45] flex w-64 flex-col overflow-hidden rounded-r-2xl border border-secondary/30 glass-panel p-4"><p className="mb-3 text-center font-label text-[9px] font-bold uppercase tracking-widest text-secondary">Entfernung</p><div className="flex min-h-0 flex-1 items-center justify-around"><label className="flex h-full min-h-0 flex-col items-center gap-2 text-sm text-on-surface-variant"><span>Von</span><output className="rounded bg-secondary/15 px-2 py-1 text-secondary">{state.rangeMinKm} km</output><input type="range" min="0" max={state.rangeLimitKm} value={state.rangeMinKm} onChange={(event) => onMinRangeChange(Number(event.target.value))} style={{ writingMode: 'vertical-lr', WebkitAppearance: 'slider-vertical', transform: 'rotate(180deg)' }} className="range-touch min-h-0 flex-1 w-16 accent-secondary" /><input type="number" inputMode="decimal" min="0" max={state.rangeLimitKm} value={state.rangeMinKm} onChange={(event) => onMinRangeChange(Number(event.target.value))} className="w-20 rounded bg-background p-2 text-center text-on-surface" /></label><label className="flex h-full min-h-0 flex-col items-center gap-2 text-sm text-on-surface-variant"><span>Bis</span><output className="rounded bg-primary/15 px-2 py-1 text-primary">{state.rangeKm} km</output><input type="range" min="0" max={state.rangeLimitKm} value={state.rangeKm} onChange={(event) => onRangeChange(Number(event.target.value))} style={{ writingMode: 'vertical-lr', WebkitAppearance: 'slider-vertical', transform: 'rotate(180deg)' }} className="range-touch min-h-0 flex-1 w-16 accent-primary" /><input type="number" inputMode="decimal" min="0" max={state.rangeLimitKm} value={state.rangeKm} onChange={(event) => onRangeChange(Number(event.target.value))} className="w-20 rounded bg-background p-2 text-center text-on-surface" /></label></div><label className="mt-2 block shrink-0 text-xs text-on-surface-variant">Skalenhöhe: {state.rangeLimitKm} km<input type="range" min="15" max="250" step="5" value={state.rangeLimitKm} onChange={(event) => onRangeLimitChange(Number(event.target.value))} className="range-touch mt-2 w-full accent-primary" /></label></motion.div>}</AnimatePresence>
      {/* Footer Info */}
      <div className="absolute bottom-26 w-full px-6 flex justify-center z-20 pointer-events-none">
        <div className="glass-panel px-8 py-3 rounded-full flex items-center gap-4 border border-white/5">
          <div className="flex items-center gap-2">
            <Orbit className="w-4 h-4 text-primary animate-spin" />
            <span className="text-[10px] font-headline font-bold text-on-background tracking-[0.2em] uppercase">
              {visiblePois.length} Entdeckte Signale
            </span>
          </div>
          <div className="h-4 w-px bg-white/10" />
          <span className="text-[10px] font-label text-on-surface-variant uppercase tracking-widest">
            Astral Vector Engine v2.4
          </span>
        </div>
      </div>
    </div>
  );
}
