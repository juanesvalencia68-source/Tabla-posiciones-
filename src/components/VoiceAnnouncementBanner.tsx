import React, { useEffect, memo } from 'react';
import { Volume2, X } from 'lucide-react';

export interface VoiceAnnouncementData {
  id: string;
  message: string;
  timestamp: number;
}

interface VoiceAnnouncementBannerProps {
  announcement: VoiceAnnouncementData | null;
  onDismiss: () => void;
}

export const VoiceAnnouncementBanner: React.FC<VoiceAnnouncementBannerProps> = memo(
  ({ announcement, onDismiss }) => {
    useEffect(() => {
      if (!announcement) return;
      const timer = setTimeout(() => {
        onDismiss();
      }, 5000);
      return () => clearTimeout(timer);
    }, [announcement, onDismiss]);

    if (!announcement) return null;

    return (
      <div
        className="fixed inset-0 z-[65] flex items-center justify-center p-4 sm:p-8 bg-slate-950/70 pointer-events-none select-none"
        role="status"
        aria-live="assertive"
      >
        <div
          key={announcement.id}
          className="animate-tv-modal pointer-events-auto relative w-full max-w-2xl bg-slate-900 border-2 border-fuchsia-400 rounded-3xl overflow-hidden"
        >
          {/* Top Accent Strip */}
          <div className="px-6 py-2.5 flex items-center justify-between bg-fuchsia-950/70 border-b border-fuchsia-400/40">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-black uppercase tracking-widest text-fuchsia-200">
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-fuchsia-300" />
              <span>Anuncio en Vivo · Retención y Conversión</span>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Cerrar anuncio"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Center Callout */}
          <div className="px-6 py-8 sm:px-10 sm:py-10 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-fuchsia-500/20 border-2 border-fuchsia-400/60 flex items-center justify-center text-fuchsia-300">
              <Volume2 className="w-9 h-9 sm:w-11 sm:h-11" />
            </div>

            <h2 className="text-3xl sm:text-5xl xl:text-6xl font-black text-white tracking-tight leading-tight">
              {announcement.message}
            </h2>

            <p className="text-sm sm:text-base font-bold text-amber-300 uppercase tracking-wider">
              ¡Vamos equipo, a darlo todo!
            </p>
          </div>
        </div>
      </div>
    );
  }
);

VoiceAnnouncementBanner.displayName = 'VoiceAnnouncementBanner';
