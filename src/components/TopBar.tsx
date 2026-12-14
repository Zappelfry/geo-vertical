
import { Menu, ShieldAlert, ShieldCheck } from 'lucide-react';

interface TopBarProps {
  onDiagnosticsToggle: () => void;
  apiKeyReady: boolean;
}

export function TopBar({ onDiagnosticsToggle, apiKeyReady }: TopBarProps) {
  return (
    <header className="z-50 bg-background/60 backdrop-blur-xl border-b border-white/15 flex justify-between items-center w-full px-6 py-4 shadow-[0_0_20px_rgba(0,218,243,0.08)]">
      <div className="flex items-center gap-3">
        <Menu 
          onClick={onDiagnosticsToggle}
          className="text-primary w-5 h-5 cursor-pointer active:scale-95 transition-transform" 
        />
        <h1 className="font-headline font-black text-primary tracking-tighter text-sm">G(e)o Vertical</h1>
      </div>
      <div className="flex items-center gap-4">
        <button 
          onClick={onDiagnosticsToggle}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all ${apiKeyReady ? 'border-primary/30 text-primary bg-primary/5' : 'border-error/30 text-error bg-error/5 pulse-subtle'}`}
        >
          {apiKeyReady ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
          <span className="font-headline text-[8px] font-bold uppercase tracking-wider">{apiKeyReady ? 'API OK' : 'No API'}</span>
        </button>
      </div>
    </header>
  );
}
