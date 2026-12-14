
import { Compass, Radar, Crosshair, Settings } from 'lucide-react';
import { AppState } from '../types';

interface BottomNavProps {
  currentView: AppState['view'];
  setView: (view: AppState['view']) => void;
  onExplore: () => void;
  language?: string;
}

export function BottomNav({ currentView, setView, onExplore, language = 'English' }: BottomNavProps) {
  const labels: Record<string, string[]> = { English: ['Explore', 'Radar', 'Finder', 'Settings'], Deutsch: ['Erkunden', 'Radar', 'Finder', 'Einstellungen'], Französisch: ['Explorer', 'Radar', 'Trouver', 'Réglages'], Spanisch: ['Explorar', 'Radar', 'Buscador', 'Ajustes'], Japanisch: ['探索', 'レーダー', '検索', '設定'], Portugiesisch: ['Explorar', 'Radar', 'Localizar', 'Definições'] };
  const copy = labels[language] || labels.English;
  const items = [
    { id: 'AR' as const, label: copy[0], icon: Compass },
    { id: 'Map' as const, label: copy[1], icon: Radar },
    { id: 'Finder' as const, label: copy[2], icon: Crosshair },
    { id: 'Settings' as const, label: copy[3], icon: Settings },
  ];

  return (
    <nav className="z-50 bg-background/80 backdrop-blur-2xl border-t border-white/15 fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pt-3 pb-8 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] rounded-t-[1.5rem]">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = currentView === item.id;
        
        return (
          <div 
            key={item.id}
            onClick={() => {
              if (item.id === 'AR') { onExplore(); setView('AR'); }
              else if (item.id === 'Finder') setView('Finder');
              else if (item.id === 'Settings') setView('Settings');
              else if (item.id === 'Map') setView('Map');
            }}
            className={`flex flex-col items-center justify-center transition-all active:scale-90 duration-200 cursor-pointer px-4 py-1 rounded-xl ${
              isActive ? 'text-primary bg-primary/10' : 'text-on-surface-variant hover:text-secondary'
            }`}
          >
            <Icon className="w-5 h-5 mb-1" />
            <span className="font-body text-[10px] font-semibold tracking-wide">{item.label}</span>
          </div>
        );
      })}
    </nav>
  );
}
