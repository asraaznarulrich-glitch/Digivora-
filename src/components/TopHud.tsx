import React from 'react';
import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Cloud,
  CloudFog,
  CloudRain,
  Compass,
  HardHat,
  MapPin,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MARKET_TRENDS, URBAN_EVENTS, WEATHER_LABELS, getXpForNextLevel } from '../data/catalog';
import { formatCoins } from '../services/economy';
import {
  ActiveModal,
  DistrictId,
  HubSection,
  LiveEnvironmentInfo,
  MarketTrendId,
  UrbanEventId,
} from '../types/game';

interface TopHudProps {
  balance: number;
  totalNetProfit: number;
  reputation: number;
  totalPopulation: number;
  activeConstructingCount: number;
  maxConcurrentProjects: number;
  pendingOffersCount: number;
  marketTrend: MarketTrendId;
  activeUrbanEventId: UrbanEventId | null;
  liveEnv: LiveEnvironmentInfo;
  level: number;
  xp: number;
  claimableMissionsCount: number;
  isMuted: boolean;
  saveStatus: 'saved' | 'saving';
  onToggleMute: () => void;
  onResetCamera: () => void;
  onOpenHub: (tab: HubSection) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onSelectDistrict: (districtId: DistrictId) => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  balance,
  totalNetProfit,
  reputation,
  totalPopulation,
  activeConstructingCount,
  maxConcurrentProjects,
  pendingOffersCount,
  marketTrend,
  activeUrbanEventId,
  liveEnv,
  level,
  xp,
  claimableMissionsCount,
  isMuted,
  saveStatus,
  onToggleMute,
  onResetCamera,
  onOpenHub,
  onOpenModal,
  onSelectDistrict,
}) => {
  const nextXp = getXpForNextLevel(level);
  const xpPct = Math.min(100, Math.round((xp / nextXp) * 100));
  const trendInfo = MARKET_TRENDS[marketTrend];
  const urbanEvent = activeUrbanEventId ? URBAN_EVENTS[activeUrbanEventId] : null;

  const WeatherIcon =
    liveEnv.weather === 'rain'
      ? CloudRain
      : liveEnv.weather === 'fog'
        ? CloudFog
        : liveEnv.weather === 'cloudy'
          ? Cloud
          : liveEnv.nightFactor > 0.6
            ? Moon
            : Sun;

  return (
    <header className="fixed top-0 left-0 right-0 z-20 p-2 sm:p-3.5 pointer-events-none">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        {/* Left: Capital, Net Profit, Capacity, Reputation, Population, Environment & Level */}
        <div className="flex items-center gap-2 sm:gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#0A1628]/95 px-2.5 sm:px-3 py-1.5 sm:py-2 shadow-xl pointer-events-auto">
          {/* Capital */}
          <div className="flex items-center gap-2 pr-2 sm:pr-3 border-r border-white/15">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <circle cx="12" cy="12" r="10" fill="#D4AF37" stroke="#FEF08A" strokeWidth="1.5" />
              <text x="12" y="16" textAnchor="middle" fill="#081221" fontSize="11" fontWeight="800" fontFamily="Outfit">
                D
              </text>
            </svg>
            <div className="leading-tight">
              <div className="text-[10px] font-medium text-slate-400">Capital</div>
              <div className="font-mono-nums text-sm sm:text-base font-bold text-[#F5C451] whitespace-nowrap">
                {formatCoins(balance)}
              </div>
            </div>
          </div>

          {/* Net Profit */}
          <div className="pr-2 sm:pr-3 border-r border-white/15 leading-tight">
            <div className="text-[10px] font-medium text-slate-400">Bénéfice</div>
            <div
              className={`font-mono-nums text-xs sm:text-sm font-semibold whitespace-nowrap ${
                totalNetProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {totalNetProfit >= 0 ? '+' : ''}
              {formatCoins(totalNetProfit)}
            </div>
          </div>

          {/* Concurrent Constructions, Reputation & City Population */}
          <div className="hidden md:flex items-center gap-3 pr-3 border-r border-white/15 leading-tight">
            <div>
              <div className="text-[10px] font-medium text-slate-400">Chantiers</div>
              <div className="font-mono-nums text-xs font-semibold text-white whitespace-nowrap flex items-center gap-1">
                <HardHat className="h-3 w-3 text-[#F5C451]" />
                <span>
                  {activeConstructingCount}/{maxConcurrentProjects}
                </span>
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-slate-400">Réputation</div>
              <div className="font-mono-nums text-xs font-semibold text-emerald-300 whitespace-nowrap flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" />
                <span>{reputation}</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-slate-400">Habitants</div>
              <div className="font-mono-nums text-xs font-semibold text-sky-200 whitespace-nowrap flex items-center gap-1">
                <Users className="h-3 w-3 text-sky-400" />
                <span>{totalPopulation.toLocaleString('fr-FR')}</span>
              </div>
            </div>
          </div>

          {/* Market Pulse & Weather */}
          <div
            className="hidden xl:flex items-center gap-3 pr-3 border-r border-white/15 leading-tight"
            title={trendInfo.description}
          >
            <div className="flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <div>
                <div className="text-[10px] font-medium text-slate-400">Marché</div>
                <div className="text-xs font-semibold text-sky-300 whitespace-nowrap">
                  {trendInfo.label}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 pl-2.5 border-l border-white/10">
              <WeatherIcon className="h-3.5 w-3.5 text-[#F5C451] shrink-0" />
              <div>
                <div className="text-[10px] font-medium text-slate-400">{liveEnv.timeLabel}</div>
                <div className="text-xs font-semibold text-slate-200 whitespace-nowrap">
                  {WEATHER_LABELS[liveEnv.weather]}
                </div>
              </div>
            </div>
          </div>

          {/* Developer Level & XP */}
          <div className="min-w-[70px] sm:min-w-[96px] leading-tight">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-white">Niv {level}</span>
              <span className="font-mono-nums text-[10px] text-slate-400">{xpPct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-[#D4AF37] transition-all duration-200"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          {/* Save Status */}
          <div
            className="hidden lg:flex items-center gap-1 pl-2 border-l border-white/15 text-xs text-slate-300 whitespace-nowrap"
            title="Progression sauvegardée automatiquement localement"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>{saveStatus === 'saving' ? 'Sauvegarde…' : 'Sauvé'}</span>
          </div>
        </div>

        {/* Right: Quick Hub Shortcuts + Utility Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 rounded-xl border border-white/15 bg-[#0A1628]/95 p-1.5 shadow-xl pointer-events-auto">
          <button
            type="button"
            onClick={() => onOpenHub('terrains')}
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#13243E] hover:bg-[#1B3152] px-2.5 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            title="Terrains & Quartiers"
            aria-label="Terrains"
          >
            <MapPin className="h-4 w-4 text-emerald-400" />
            <span className="hidden md:inline">Terrains</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenHub('market')}
            className="relative flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#13243E] hover:bg-[#1B3152] px-2.5 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            title="Marché Immobilier & Négociations"
            aria-label="Marché immobilier"
          >
            <Store className="h-4 w-4 text-[#F5C451]" />
            <span className="hidden sm:inline">Marché</span>
            {pendingOffersCount > 0 && (
              <span className="rounded bg-[#D4AF37] px-1.5 py-0.5 font-mono-nums text-[10px] font-bold text-[#081221]">
                {pendingOffersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenHub('finances')}
            className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#13243E] hover:bg-[#1B3152] px-2.5 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            title="Gestion d’entreprise, Employés & Finances"
            aria-label="Entreprise"
          >
            <Briefcase className="h-4 w-4 text-sky-400" />
            <span className="hidden sm:inline">Entreprise</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenHub('missions')}
            className="relative flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#13243E] hover:bg-[#1B3152] px-2.5 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            title="Missions & Contrats"
            aria-label="Missions"
          >
            <ClipboardList className="h-4 w-4 text-[#F5C451]" />
            <span className="hidden lg:inline">Missions</span>
            {claimableMissionsCount > 0 && (
              <span className="rounded bg-emerald-500 px-1.5 py-0.5 font-mono-nums text-[10px] font-bold text-[#081221]">
                {claimableMissionsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg bg-[#13243E] hover:bg-[#1B3152] text-slate-200 transition-colors cursor-pointer"
            title="Recentrer la caméra"
            aria-label="Recentrer la caméra"
          >
            <Compass className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg bg-[#13243E] hover:bg-[#1B3152] text-slate-200 transition-colors cursor-pointer"
            title={isMuted ? 'Activer le son' : 'Couper le son'}
            aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-slate-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#F5C451]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg bg-[#13243E] hover:bg-[#1B3152] text-slate-200 transition-colors cursor-pointer"
            title="Paramètres & Sauvegarde"
            aria-label="Paramètres"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Compact Live Urban Event Strip */}
      {urbanEvent && (
        <div className="mx-auto mt-1.5 flex max-w-7xl justify-start">
          <button
            type="button"
            onClick={() => {
              if (urbanEvent.affectedDistrictId) {
                onSelectDistrict(urbanEvent.affectedDistrictId);
              }
            }}
            className="pointer-events-auto flex items-center gap-2 rounded-lg border border-[#D4AF37]/45 bg-[#0A1628]/92 hover:bg-[#13243E] px-2.5 py-1 text-[11px] text-slate-200 shadow-lg transition-colors cursor-pointer"
            title={urbanEvent.description}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#F5C451] shrink-0" />
            <span className="font-bold text-[#F5C451] whitespace-nowrap">{urbanEvent.title}</span>
            <span className="hidden sm:inline text-slate-300 truncate max-w-[340px]">
              {urbanEvent.description}
            </span>
          </button>
        </div>
      )}
    </header>
  );
};

