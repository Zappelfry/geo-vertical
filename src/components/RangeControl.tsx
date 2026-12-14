import { SlidersHorizontal } from 'lucide-react';

interface RangeControlProps {
  minKm: number;
  maxKm: number;
  onMinChange: (value: number) => void;
  onMaxChange: (value: number) => void;
}

const formatKm = (value: number) => value === 0 ? '0 km' : `${value.toFixed(value % 1 === 0 ? 0 : 1)} km`;

export function RangeControl({ minKm, maxKm, onMinChange, onMaxChange }: RangeControlProps) {
  return (
    <section className="glass-panel ghost-border rounded-2xl px-4 py-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-2 font-headline text-[10px] font-bold uppercase tracking-widest text-primary"><SlidersHorizontal className="h-4 w-4" /> Entfernung</span>
        <span className="font-label text-[10px] text-on-surface-variant">{formatKm(minKm)} – {formatKm(maxKm)}</span>
      </div>
      <label className="grid grid-cols-[2.5rem_1fr_3.5rem] items-center gap-2 text-[10px] text-on-surface-variant">
        <span>Von</span>
        <input type="range" min="0" max="50" step="0.5" value={minKm} onChange={(event) => onMinChange(Number(event.target.value))} className="accent-secondary" />
        <output>{formatKm(minKm)}</output>
      </label>
      <label className="mt-2 grid grid-cols-[2.5rem_1fr_3.5rem] items-center gap-2 text-[10px] text-on-surface-variant">
        <span>Bis</span>
        <input type="range" min="0" max="50" step="0.5" value={maxKm} onChange={(event) => onMaxChange(Number(event.target.value))} className="accent-primary" />
        <output>{formatKm(maxKm)}</output>
      </label>
    </section>
  );
}
