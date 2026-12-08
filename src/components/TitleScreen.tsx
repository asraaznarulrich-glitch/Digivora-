import React, { useEffect } from 'react';
import { formatCoins } from '../services/economy';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  hasExistingSave: boolean;
  savedBalance: number;
  savedLevel: number;
  savedPlotsCount: number;
  savedSoldCount: number;
  onStartGame: () => void;
  onNewGame: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasExistingSave,
  savedBalance,
  savedLevel,
  savedPlotsCount,
  savedSoldCount,
  onStartGame,
  onNewGame,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartGame();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStartGame]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-between px-4 py-8 sm:py-12 pointer-events-none">
      <div className="w-full max-w-xl rounded-2xl border border-[#D4AF37]/45 bg-[#0A1628]/92 px-6 py-7 sm:px-9 sm:py-8 text-center shadow-2xl pointer-events-auto">
        <div className="mx-auto mb-4 flex items-center justify-center">
          <svg
            width="72"
            height="48"
            viewBox="0 0 72 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect x="6" y="22" width="12" height="22" rx="1.5" fill="#1E3A5F" stroke="#D4AF37" strokeWidth="1.5" />
            <rect x="22" y="10" width="14" height="34" rx="1.5" fill="#152946" stroke="#F5C451" strokeWidth="1.8" />
            <rect x="40" y="16" width="12" height="28" rx="1.5" fill="#1E3A5F" stroke="#D4AF37" strokeWidth="1.5" />
            <rect x="55" y="26" width="11" height="18" rx="1.5" fill="#152946" stroke="#D4AF37" strokeWidth="1.5" />
            <path d="M29 3L31 10H27L29 3Z" fill="#F5C451" />
            <line x1="2" y1="44" x2="70" y2="44" stroke="#D4AF37" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
          DIGIVORA <span className="text-[#F5C451]">TYCOON</span>
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-slate-300 max-w-md mx-auto">
          Achetez des terrains par quartier, concevez vos immeubles en 3D, recrutez votre équipe et négociez vos ventes immobilières.
        </p>

        {hasExistingSave && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-amber-200/90 font-mono-nums">
            <span>Entreprise sauvegardée</span>
            <span aria-hidden="true">·</span>
            <span>Niv {savedLevel}</span>
            <span aria-hidden="true">·</span>
            <span>{formatCoins(savedBalance)} Coins</span>
            <span aria-hidden="true">·</span>
            <span>{savedPlotsCount} Terrains</span>
            <span aria-hidden="true">·</span>
            <span>{savedSoldCount} Ventes</span>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartGame}
            className="w-full sm:w-auto min-h-[46px] px-8 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#F5C451] active:scale-[0.98] text-[#081221] font-display font-bold text-base tracking-wide shadow-lg transition-all cursor-pointer whitespace-nowrap"
          >
            {hasExistingSave ? 'Reprendre la partie' : 'Démarrer l’entreprise'}
          </button>

          {hasExistingSave && (
            <button
              type="button"
              onClick={onNewGame}
              className="w-full sm:w-auto min-h-[46px] px-5 py-3 rounded-xl border border-slate-500/50 bg-[#13243E] hover:bg-[#1B3152] text-slate-200 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Nouvelle société
            </button>
          )}

          <PWAInstallButton variant="title" />
        </div>
      </div>

      <div className="rounded-lg border border-white/15 bg-[#0A1628]/90 px-4 py-2 text-xs text-slate-300 text-center pointer-events-auto">
        Glisser : Orbite 360° · Clic droit / 2 doigts : Déplacer · Molette / Pincement : Zoom · Touchez un terrain pour construire
      </div>
    </div>
  );
};
