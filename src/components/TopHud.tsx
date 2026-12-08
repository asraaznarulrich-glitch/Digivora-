import React from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Compass,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getXpForNextLevel } from '../data/catalog';
import { formatCoins } from '../services/economy';
import { ActiveModal } from '../types/game';

interface TopHudProps {
  balance: number;
  incomePerSec: number;
  synergyMultiplier: number;
  level: number;
  xp: number;
  claimableMissionsCount: number;
  isMuted: boolean;
  saveStatus: 'saved' | 'saving';
  onToggleMute: () => void;
  onResetCamera: () => void;
  onOpenModal: (modal: ActiveModal) => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  balance,
  incomePerSec,
  synergyMultiplier,
  level,
  xp,
  claimableMissionsCount,
  isMuted,
  saveStatus,
  onToggleMute,
  onResetCamera,
  onOpenModal,
}) => {
  const nextXp = getXpForNextLevel(level);
  const xpPct = Math.min(100, Math.round((xp / nextXp) * 100));
  const synergyPct = Math.round((synergyMultiplier - 1) * 100);

  return (
    <header className="fixed top-0 left-0 right-0 z-20 p-2.5 sm:p-4 pointer-events-none">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        {/* Left: Core Financial & Level Readout */}
        <div className="flex items-center gap-2 sm:gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#0A1628]/94 px-3 py-2 shadow-xl pointer-events-auto">
          {/* Gold Coin Icon + Balance */}
          <div className="flex items-center gap-2 pr-2 sm:pr-3 border-r border-white/15">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <circle cx="12" cy="12" r="10" fill="#D4AF37" stroke="#FEF08A" strokeWidth="1.5" />
              <text x="12" y="16" textAnchor="middle" fill="#081221" fontSize="11" fontWeight="800" fontFamily="Outfit">
                D
              </text>
            </svg>
            <div className="leading-tight">
              <div className="text-[10px] font-medium text-slate-400">Balance</div>
              <div className="font-mono-nums text-sm sm:text-base font-bold text-[#F5C451] whitespace-nowrap">
                {formatCoins(balance)}
              </div>
            </div>
          </div>

          {/* Total Passive Income / sec */}
          <div className="pr-2 sm:pr-3 border-r border-white/15 leading-tight">
            <div className="text-[10px] font-medium text-slate-400">Income</div>
            <div className="flex items-baseline gap-1 font-mono-nums text-xs sm:text-sm font-semibold text-emerald-400 whitespace-nowrap">
              <span>+{formatCoins(incomePerSec)}/s</span>
              {synergyPct > 0 && (
                <span className="hidden md:inline text-[10px] text-sky-300">
                  (+{synergyPct}%)
                </span>
              )}
            </div>
          </div>

          {/* Level & XP Bar */}
          <div className="min-w-[82px] sm:min-w-[116px] leading-tight">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-white">Level {level}</span>
              <span className="font-mono-nums text-[10px] text-slate-400">{xpPct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-[#D4AF37] transition-transform duration-200 origin-left"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          {/* Static Save Progress Indicator (Desktop / Tablet) */}
          <div
            className="hidden lg:flex items-center gap-1.5 pl-2 border-l border-white/15 text-xs text-slate-300 whitespace-nowrap"
            title="Game progress automatically saved in local storage"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>{saveStatus === 'saving' ? 'Saving...' : 'Saved'}</span>
          </div>
        </div>

        {/* Right: Functional Action Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl border border-white/15 bg-[#0A1628]/94 p-1.5 shadow-xl pointer-events-auto">
          <button
            type="button"
            onClick={() => onOpenModal('missions')}
            className="relative flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#13243E] hover:bg-[#1B3152] px-2.5 sm:px-3 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            aria-label="Missions"
          >
            <ClipboardList className="h-4 w-4 text-[#F5C451]" />
            <span className="hidden sm:inline">Missions</span>
            {claimableMissionsCount > 0 && (
              <span className="ml-0.5 rounded bg-[#D4AF37] px-1.5 py-0.5 font-mono-nums text-[10px] font-bold text-[#081221]">
                {claimableMissionsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('achievements')}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#13243E] hover:bg-[#1B3152] px-2.5 sm:px-3 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            aria-label="Achievements"
          >
            <Award className="h-4 w-4 text-[#F5C451]" />
            <span className="hidden md:inline">Milestones</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('stats')}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#13243E] hover:bg-[#1B3152] px-2.5 sm:px-3 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            aria-label="Statistics Dashboard"
          >
            <BarChart3 className="h-4 w-4 text-[#F5C451]" />
            <span className="hidden md:inline">Stats</span>
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-[#13243E] hover:bg-[#1B3152] text-slate-200 transition-colors cursor-pointer"
            title="Reset Camera View"
            aria-label="Reset Camera View"
          >
            <Compass className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-[#13243E] hover:bg-[#1B3152] text-slate-200 transition-colors cursor-pointer"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-[#F5C451]" />}
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-[#13243E] hover:bg-[#1B3152] text-slate-200 transition-colors cursor-pointer"
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
