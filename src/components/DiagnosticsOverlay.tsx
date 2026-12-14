import { AlertCircle, CheckCircle2, XCircle, Info, ExternalLink, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DiagnosticsOverlayProps {
  gpsReady: boolean;
  apiKeyReady: boolean;
  poiCount: number;
  isOpen: boolean;
  onClose: () => void;
}

export function DiagnosticsOverlay({ gpsReady, apiKeyReady, poiCount, isOpen, onClose }: DiagnosticsOverlayProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-md flex items-center justify-center p-6"
        >
          <motion.div 
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            className="w-full max-w-md glass-panel border border-primary/20 rounded-3xl p-8 space-y-6"
          >
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <h2 className="font-headline font-black text-2xl text-white tracking-tight uppercase">System Diagnose</h2>
                <p className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold font-label">Status-Check der Geodaten-Anbindung</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full text-on-surface-variant">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* GPS Status */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${gpsReady ? 'bg-secondary/10 text-secondary' : 'bg-error/10 text-error'}`}>
                    {gpsReady ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                  </div>
                  <span className="font-headline text-xs font-bold text-white uppercase tracking-wider">GPS Signal</span>
                </div>
                <span className={`text-[10px] font-bold uppercase ${gpsReady ? 'text-secondary' : 'text-error'}`}>
                  {gpsReady ? 'Aktiv' : 'Suche Signal...'}
                </span>
              </div>

              {/* API Key Status */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${apiKeyReady ? 'bg-secondary/10 text-secondary' : 'bg-warning/10 text-warning'}`}>
                    {apiKeyReady ? <CheckCircle2 className="w-5 h-5" /> : <Info className="w-5 h-5" />}
                  </div>
                  <span className="font-headline text-xs font-bold text-white uppercase tracking-wider">Google Maps API</span>
                </div>
                <span className={`text-[10px] font-bold uppercase ${apiKeyReady ? 'text-secondary' : 'text-warning'}`}>
                  {apiKeyReady ? 'Verbunden' : 'Optional'}
                </span>
              </div>

              {/* POI Status */}
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${poiCount > 0 ? 'bg-primary/10 text-primary' : 'bg-white/5 text-on-surface-variant'}`}>
                    <Settings className="w-5 h-5" />
                  </div>
                  <span className="font-headline text-xs font-bold text-white uppercase tracking-wider">Gefundene Orte</span>
                </div>
                <span className="text-[10px] font-bold uppercase text-white">
                  {poiCount} Signale
                </span>
              </div>
            </div>

            {!apiKeyReady && (
              <div className="bg-primary/10 border border-primary/20 rounded-2xl p-5 space-y-3">
                <p className="text-xs text-on-background leading-relaxed">
                  <span className="text-primary font-bold">Hinweis:</span> Wir nutzen aktuell den Gemini KI-Suchdienst. Für <span className="underline italic">100% Präzision</span> an Ihrem Ort empfehlen wir einen eigenen Google Maps API Key.
                </p>
                <div className="flex flex-col gap-2">
                  <a 
                    href="https://console.cloud.google.com/google/maps-apis/api-list" 
                    target="_blank" 
                    rel="noreferrer" 
                    className="flex items-center justify-center gap-2 py-2 text-[10px] font-bold text-primary border border-primary/30 rounded-lg hover:bg-primary/5 uppercase tracking-widest"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Key in Google Cloud erstellen
                  </a>
                  <p className="text-[9px] text-on-surface-variant text-center italic">
                    (Wählen Sie dort "Maps JavaScript API" und "Places API")
                  </p>
                </div>
              </div>
            )}

            <button 
              onClick={onClose}
              className="w-full py-4 rounded-xl soul-gradient text-on-primary font-headline font-bold text-xs tracking-widest uppercase hover:brightness-110 transition-all active:scale-95 shadow-lg shadow-primary/20"
            >
              OK, Verstanden
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
