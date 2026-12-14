
import { useState } from 'react';
import { POI } from '../constants';
import { X, Info, MapPin, ExternalLink, Car, Footprints as Walking, Bike, Send, Map } from 'lucide-react';
import { motion } from 'motion/react';
import { t } from '../i18n';

interface PlaceDetailProps {
  poi: POI;
  onClose: () => void;
  userLocation: { lat: number; lng: number };
  language: string;
}

type TravelMode = 'walking' | 'bicycling' | 'car';

export function PlaceDetail({ poi, onClose, userLocation, language }: PlaceDetailProps) {
  const [travelMode, setTravelMode] = useState<TravelMode>('walking');

  // Simple distance calculation in km
  const getDistance = () => {
    const R = 6371; // Radius of the earth in km
    const dLat = (poi.lat - userLocation.lat) * Math.PI / 180;
    const dLon = (poi.lng - userLocation.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(userLocation.lat * Math.PI / 180) * Math.cos(poi.lat * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const d = R * c;
    return d;
  };

  const distance = getDistance();
  
  const getTravelTime = () => {
    const speed = travelMode === 'walking' ? 5 : travelMode === 'bicycling' ? 18 : 60; // km/h
    const time = distance / speed;
    const hours = Math.floor(time);
    const minutes = Math.round((time - hours) * 60);
    if (hours > 0) return `${hours}h ${minutes}min`;
    return `${minutes}min`;
  };

  const openRoute = () => {
    const mode = travelMode === 'car' ? 'driving' : travelMode;
    const destination = `${poi.lat},${poi.lng}`;
    const isAppleDevice = /iPad|iPhone|iPod/.test(navigator.userAgent);
    // Apple Maps kennt keinen Fahrradmodus; dafür öffnen wir Google Maps direkt.
    const url = isAppleDevice && mode !== 'bicycling'
      ? `https://maps.apple.com/?daddr=${encodeURIComponent(destination)}&dirflg=${mode === 'walking' ? 'w' : 'd'}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=${mode}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const googleMapsUrl = poi.googleMapsUri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${poi.lat},${poi.lng}`)}`;
  const wikipediaUrl = `https://de.wikipedia.org/w/index.php?search=${encodeURIComponent(poi.name)}`;
  const openStreetMapUrl = `https://www.openstreetmap.org/?mlat=${poi.lat}&mlon=${poi.lng}#map=16/${poi.lat}/${poi.lng}`;
  const komootUrl = `https://www.komoot.com/plan/@${poi.lat},${poi.lng},15z`;
  const openInfo = () => {
    window.open(googleMapsUrl, '_blank', 'noopener,noreferrer');
  };
  return (
    <motion.div 
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 20, stiffness: 100 }}
      className="absolute inset-0 z-[60] flex flex-col overflow-x-hidden bg-background/95 backdrop-blur-3xl pt-24"
    >
      <div className="flex-1 min-w-0 overflow-x-hidden overflow-y-auto px-4 pb-32 md:px-8 max-w-5xl mx-auto w-full">
        <button 
          onClick={onClose}
          className="absolute top-26 right-6 w-10 h-10 rounded-full glass-panel flex items-center justify-center text-error hover:bg-error/20 transition-all z-20"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Hero Image Panel */}
          <div className="lg:col-span-7 relative group">
            <div className="glass-panel ghost-border rounded-2xl overflow-hidden aspect-[4/3] lg:aspect-auto h-full min-h-[300px]">
              {poi.image ? <img src={poi.image} alt={`Foto von ${poi.name}`} className="h-full w-full object-cover" /> : <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-surface-container p-8 text-center">
                <MapPin className="h-16 w-16 text-primary" />
                <p className="font-label text-xs uppercase tracking-[0.2em] text-on-surface-variant">Google-Places-Ziel</p>
              </div>}
              <div className="absolute inset-0 bg-linear-to-t from-background/90 via-transparent to-transparent" />
              
              <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end">
                <div className="space-y-1">
                  <span className="font-label text-[10px] uppercase tracking-widest text-primary-fixed-dim bg-primary/10 px-3 py-1 rounded-full border border-primary/20">Active Marker</span>
                  <h1 className="break-words font-headline font-black text-4xl text-white tracking-tighter uppercase">{poi.name}</h1>
                </div>
              </div>
            </div>
          </div>

          {/* Info Panel */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="glass-panel ghost-border rounded-2xl p-6 flex flex-col justify-between h-full min-h-[250px]">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-secondary">
                  <Info className="w-5 h-5 fill-secondary/10" />
                  <span className="font-headline font-bold text-xs tracking-widest uppercase">{t(language, 'navigationDistance')}</span>
                </div>
                <div className="flex flex-col gap-1">
                   <div className="text-3xl font-headline font-black text-white tracking-tight">{distance.toFixed(1)} km</div>
                   <div className="text-[10px] text-on-surface-variant uppercase tracking-[0.2em] font-bold">{getTravelTime()}</div>
                </div>
                <p className="text-on-surface-variant leading-relaxed text-sm font-body mt-4">
                  {poi.description || t(language, 'noDescription')}
                </p>
              </div>

              {/* Travel Mode Toggle */}
              <div className="mt-8 flex gap-2">
                {[
                  { id: 'walking', icon: Walking },
                  { id: 'bicycling', icon: Bike },
                  { id: 'car', icon: Car }
                ].map(mode => (
                  <button
                    key={mode.id}
                    onClick={() => setTravelMode(mode.id as TravelMode)}
                    className={`flex-1 py-3 rounded-xl border flex items-center justify-center transition-all ${travelMode === mode.id ? 'bg-primary/20 border-primary text-primary' : 'bg-surface-container/50 border-white/5 text-on-surface-variant hover:bg-white/5'}`}
                  >
                    <mode.icon className="w-5 h-5" />
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-panel ghost-border rounded-2xl p-6">
              <div className="flex items-center gap-2 text-primary mb-4">
                <ExternalLink className="w-5 h-5" />
                <span className="font-headline font-bold text-xs tracking-widest uppercase">{t(language, 'furtherLinks')}</span>
              </div>
              <div className="space-y-2 text-sm">
                <a href={googleMapsUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-surface-container px-3 py-3 text-on-surface hover:bg-primary/15">
                  <span>{t(language, 'directGoogleMaps')}</span><ExternalLink className="h-4 w-4 text-primary" />
                </a>
                <a href={openStreetMapUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-surface-container px-3 py-3 text-on-surface hover:bg-primary/15"><span>{t(language, 'openOsm')}</span><Map className="h-4 w-4 text-primary" /></a>
                {['Wanderziel', 'Gipfel', 'Park', 'Strand'].includes(poi.category) && <a href={komootUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-surface-container px-3 py-3 text-on-surface hover:bg-primary/15"><span>In Komoot planen</span><Send className="h-4 w-4 text-primary" /></a>}
                <a href={wikipediaUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-surface-container px-3 py-3 text-on-surface hover:bg-primary/15">
                  <span>{t(language, 'wikipedia')}</span><ExternalLink className="h-4 w-4 text-primary" />
                </a>
                <a href={`https://www.google.com/search?q=${encodeURIComponent(poi.name)}`} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-surface-container px-3 py-3 text-on-surface hover:bg-primary/15">
                  <span>{t(language, 'webSearch')} {poi.name}</span><ExternalLink className="h-4 w-4 text-primary" />
                </a>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="lg:col-span-12">
            <div className="glass-panel ghost-border rounded-2xl p-4 flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex items-center gap-4 px-2">
                <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary group transition-all">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-headline font-bold text-lg text-white uppercase tracking-tight">{t(language, 'locationDetails')}</div>
                  <div className="font-label text-[10px] text-on-surface-variant uppercase tracking-widest">{poi.lat.toFixed(4)}, {poi.lng.toFixed(4)}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 w-full md:w-auto">
                <button 
                  onClick={openRoute}
                  className="flex-1 md:flex-none px-12 py-4 rounded-full border-2 border-secondary text-secondary font-headline font-bold text-xs tracking-widest uppercase hover:bg-secondary/10 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {t(language, 'route')}
                </button>
                <button onClick={openInfo} className="flex-1 md:flex-none px-8 py-4 rounded-full soul-gradient text-on-primary font-headline font-bold text-xs tracking-widest uppercase shadow-lg shadow-primary/20 hover:brightness-110 transition-all active:scale-95 flex items-center justify-center gap-2">
                  <ExternalLink className="w-4 h-4" />
                  {t(language, 'googleMaps')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
