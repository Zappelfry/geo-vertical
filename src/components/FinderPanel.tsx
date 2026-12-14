import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { Crosshair, Search, Upload } from 'lucide-react';
import { POI, calculateDistance } from '../constants';
import { findPlaceGlobally } from '../services/locationService';
import { t } from '../i18n';

type SortMode = 'name-asc' | 'name-desc' | 'distance-asc' | 'distance-desc';

interface FinderPanelProps {
  userLocation: { lat: number; lng: number };
  places: POI[];
  activePlaceIds: string[];
  twoWayIds: string[];
  onAdd: (poi: POI) => void;
  onActivate: (poi: POI) => void;
  onToggleTwoWay: (id: string) => void;
  onRemove: (id: string) => void;
  onImport: (pois: POI[]) => void;
  onClose: () => void;
  language: string;
}

export function FinderPanel({ userLocation, places, activePlaceIds, twoWayIds, onAdd, onActivate, onToggleTwoWay, onRemove, onImport, onClose, language }: FinderPanelProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [results, setResults] = useState<POI[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('name-asc');

  const savedPlaces = useMemo(() => places
    .filter((place) => place.name.toLocaleLowerCase('de').includes(filter.toLocaleLowerCase('de')))
    .sort((a, b) => {
      if (sortMode.startsWith('name')) return sortMode === 'name-asc' ? a.name.localeCompare(b.name, 'de') : b.name.localeCompare(a.name, 'de');
      const distanceA = calculateDistance(userLocation, a) - calculateDistance(userLocation, b);
      return sortMode === 'distance-asc' ? distanceA : -distanceA;
    }), [places, filter, sortMode, userLocation]);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    setIsSearching(true);
    setError('');
    try {
      const foundPlaces = await findPlaceGlobally(query.trim());
      setResults(foundPlaces);
      // Der erste Treffer wird direkt zum aktiven Finder-Ziel; bei Mehrdeutigkeit kann er unten ersetzt werden.
      if (foundPlaces[0]) onAdd(foundPlaces[0]);
    } catch {
      setResults([]);
      setError('Der Ort konnte gerade nicht gefunden werden.');
    } finally {
      setIsSearching(false);
    }
  };
  const importFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const xml = String(reader.result || '');
      const doc = new DOMParser().parseFromString(xml, 'text/xml');
      const nodes = [...doc.querySelectorAll('wpt, placemark')];
      const imported = nodes.flatMap((node, index) => {
        const lat = Number(node.getAttribute('lat') || node.querySelector('coordinates')?.textContent?.trim().split(',')[1]);
        const lng = Number(node.getAttribute('lon') || node.querySelector('coordinates')?.textContent?.trim().split(',')[0]);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
        const name = node.querySelector('name')?.textContent?.trim() || `Importiertes Ziel ${index + 1}`;
        return [{ id: `import-${file.name}-${index}-${lat}-${lng}`, name, category: 'Finder', lat, lng, description: `Import aus ${file.name}` }];
      });
      if (imported.length) onImport(imported);
      else setError('Die Datei enthält keine lesbaren Wegpunkte. Unterstützt werden GPX-Wegpunkte und KML-Placemarks.');
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background px-6 py-7">
      <header className="text-center"><Crosshair className="mx-auto h-8 w-8 text-primary" /><h2 className="mt-3 font-headline text-3xl font-bold text-on-background">Finder</h2><p className="mt-2 text-sm text-on-surface-variant">{t(language, 'finderIntro')}</p></header>
      <form onSubmit={search} className="mt-6 flex gap-2 rounded-2xl border border-primary/20 bg-surface-container p-3"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t(language, 'finderPlaceholder')} className="min-w-0 flex-1 bg-transparent px-2 text-sm text-on-surface outline-none placeholder:text-on-surface-variant" /><button type="submit" disabled={!query.trim() || isSearching} className="rounded-xl bg-primary px-4 text-on-primary disabled:opacity-50" aria-label={t(language, 'results')}><Search className={`h-5 w-5 ${isSearching ? 'animate-spin' : ''}`} /></button></form><p className="mt-2 text-xs text-on-surface-variant">Zum Beispiel: Auckland, McDonald's, Restaurant Peppino, 52.5163, 13.3777 oder ein Plus Code.</p>
      <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 px-3 py-2 text-xs text-primary hover:bg-primary/10"><Upload className="h-4 w-4" />{t(language, 'importFile')}<input type="file" accept=".gpx,.kml,application/gpx+xml,application/vnd.google-earth.kml+xml" onChange={importFile} className="hidden" /></label>
      {error && <p className="mt-3 text-sm text-error">{error}</p>}
      {results.length > 0 && <section className="mt-4"><p className="mb-2 font-label text-[10px] font-bold uppercase tracking-widest text-secondary">{t(language, 'results')}</p>{results.map((poi) => <button key={poi.id} onClick={() => onAdd(poi)} className="mb-2 block w-full rounded-xl border border-white/10 bg-surface-container p-3 text-left hover:border-primary/40"><span className="block font-headline font-bold text-on-surface">{poi.name}</span><span className="block text-xs text-on-surface-variant">{poi.description}</span></button>)}</section>}
      <section className="mt-4 flex min-h-0 flex-1 flex-col"><div className="flex items-center gap-2"><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder={t(language, 'savedFilter')} className="min-w-0 flex-1 rounded-xl bg-surface-container px-3 py-2 text-sm text-on-surface outline-none" /><select value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)} className="rounded-xl bg-surface-container px-2 py-2 text-xs text-on-surface" aria-label="Sortierung"><option value="name-asc">Name ↑</option><option value="name-desc">Name ↓</option><option value="distance-asc">Entfernung ↑</option><option value="distance-desc">Entfernung ↓</option></select></div><p className="mb-2 mt-4 font-label text-[10px] font-bold uppercase tracking-widest text-secondary">{t(language, 'twoDirections')}</p><div className="min-h-0 flex-1 overflow-y-auto">{savedPlaces.map((poi) => { const distance = calculateDistance(userLocation, poi) / 1000; const active = activePlaceIds.includes(poi.id); return <div key={poi.id} onContextMenu={(event) => { event.preventDefault(); if (window.confirm(`Eintrag „${poi.name}“ löschen?`)) onRemove(poi.id); }} className={`mb-2 flex items-center gap-2 rounded-xl border p-3 ${active ? 'border-primary bg-primary/10' : 'border-white/10 bg-surface-container'}`}><button onClick={() => onActivate(poi)} className="min-w-0 flex-1 text-left"><span className="block truncate font-headline font-bold text-on-surface">{poi.name}</span><span className="block text-xs text-on-surface-variant">{distance.toFixed(1)} km · {poi.description}</span></button><label className="flex shrink-0 flex-col items-center gap-1 text-[9px] text-on-surface-variant"><input type="checkbox" checked={twoWayIds.includes(poi.id)} onChange={() => onToggleTwoWay(poi.id)} className="h-5 w-5 accent-primary" /><span>2×</span></label></div>; })}</div></section>
      <button onClick={onClose} className="mt-4 w-full rounded-full soul-gradient py-4 font-headline text-xs font-bold uppercase tracking-widest text-on-primary">{t(language, 'toExplore')}</button>
    </div>
  );
}
