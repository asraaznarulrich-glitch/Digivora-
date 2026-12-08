import React, { useState } from 'react';
import { Download, Share, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'title' | 'settings';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'title' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'settings'
            ? 'flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-[#0A1628] hover:bg-[#152946] text-xs font-bold text-[#F5C451] transition-colors cursor-pointer'
            : 'w-full sm:w-auto min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#D4AF37]/50 bg-[#102038] hover:bg-[#183054] text-[#F5C451] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Installer l&apos;app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'settings'
              ? 'flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-[#0A1628] transition-colors cursor-pointer'
              : 'w-full sm:w-auto min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/20 bg-[#102038] hover:bg-[#183054] text-slate-200 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap'
          }
        >
          <Share className="h-4 w-4 text-[#F5C451] shrink-0" />
          <span>Installer sur iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#040B16]/80 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/50 bg-[#0A1628] p-5 text-left text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-base font-bold text-[#F5C451]">
                Installer DIGIVORA TYCOON
              </h3>
              <ol className="mt-3 space-y-2 text-xs text-slate-300 leading-relaxed list-decimal list-inside">
                <li>
                  Appuyez sur le bouton <strong className="text-white">Partager</strong> dans la barre Safari.
                </li>
                <li>
                  Faites défiler vers le bas et touchez <strong className="text-white">Sur l&apos;écran d&apos;accueil</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[40px] w-full rounded-xl bg-[#D4AF37] hover:bg-[#F5C451] text-xs font-bold text-[#081221] cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-30 flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#0A1628]/95 px-3 py-1.5 text-[11px] font-medium text-amber-200 shadow-lg pointer-events-none">
      <WifiOff className="h-3.5 w-3.5 text-[#F5C451] shrink-0" />
      <span>Mode hors ligne — Sauvegarde locale active</span>
    </div>
  );
};
