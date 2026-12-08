import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Building,
  Building2,
  Castle,
  Check,
  ChevronDown,
  ChevronUp,
  Home,
  Hotel,
  Lock,
  MapPin,
  Move,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  Store,
  TrendingUp,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MARKET_TRENDS,
  PLOT_BY_ID,
  PROPERTY_BY_TYPE,
  PROPERTY_CATALOG,
} from '../data/catalog';
import { formatCoins, getConstructionStageInfo } from '../services/economy';
import { MarketTrendId, PropertyProject, PropertyType } from '../types/game';

interface BuildDockProps {
  balance: number;
  playerLevel: number;
  ownedPlotIds: string[];
  projects: PropertyProject[];
  selectedPlotId: string | null;
  selectedDraftType: PropertyType;
  marketTrend: MarketTrendId;
  dockCollapsed: boolean;
  isPlacingOnOwnedPlot: boolean;
  isMoveMode: boolean;
  canConfirmPlacement: boolean;
  onToggleCollapse: () => void;
  onSelectBlueprint: (type: PropertyType) => void;
  onFocusPlot: (plotId: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onToggleMoveMode: () => void;
  onMoveDraftStep: (dx: number, dz: number) => void;
  onRotateDraftLeft: () => void;
  onRotateDraftRight: () => void;
  onConfirmPlacement: () => void;
  onCancelPlacement: () => void;
}

const PROPERTY_ICONS: Record<PropertyType, React.FC<{ className?: string }>> = {
  house: Home,
  duplex: Building,
  villa: Castle,
  apartment: Building2,
  office: Store,
  shopping_center: ShoppingBag,
  hotel: Hotel,
};

export const BuildDock: React.FC<BuildDockProps> = ({
  balance,
  playerLevel,
  ownedPlotIds,
  projects,
  selectedPlotId,
  selectedDraftType,
  marketTrend,
  dockCollapsed,
  isPlacingOnOwnedPlot,
  isMoveMode,
  canConfirmPlacement,
  onToggleCollapse,
  onSelectBlueprint,
  onFocusPlot,
  onZoomIn,
  onZoomOut,
  onRotateLeft,
  onRotateRight,
  onToggleMoveMode,
  onMoveDraftStep,
  onRotateDraftLeft,
  onRotateDraftRight,
  onConfirmPlacement,
  onCancelPlacement,
}) => {
  const trendInfo = MARKET_TRENDS[marketTrend];
  const projectByPlot = new Map(projects.map((p) => [p.plotId, p]));

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] pointer-events-none flex flex-col items-center">
      {/* Touch Placement Controls when placing on an owned plot */}
      {isPlacingOnOwnedPlot && (
        <div className="mb-1.5 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/60 bg-[#0A1628]/96 px-2.5 py-1.5 shadow-2xl pointer-events-auto">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onMoveDraftStep(-1, 0)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#13243E] text-slate-100 hover:border-[#F5C451] cursor-pointer"
              title="Déplacer à gauche"
              aria-label="Déplacer à gauche"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onMoveDraftStep(0, -1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#13243E] text-slate-100 hover:border-[#F5C451] cursor-pointer"
              title="Déplacer au fond"
              aria-label="Déplacer au fond"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onMoveDraftStep(0, 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#13243E] text-slate-100 hover:border-[#F5C451] cursor-pointer"
              title="Déplacer devant"
              aria-label="Déplacer devant"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onMoveDraftStep(1, 0)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#13243E] text-slate-100 hover:border-[#F5C451] cursor-pointer"
              title="Déplacer à droite"
              aria-label="Déplacer à droite"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMoveMode}
            className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold cursor-pointer ${
              isMoveMode
                ? 'border-[#F5C451] bg-[#D4AF37] text-[#081221]'
                : 'border-white/15 bg-[#13243E] text-slate-200 hover:text-white'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            <span>{isMoveMode ? 'Glisser actif' : 'Déplacer'}</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRotateDraftLeft}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#13243E] text-slate-100 hover:text-[#F5C451] cursor-pointer"
              title="Pivoter -90°"
              aria-label="Pivoter à gauche"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRotateDraftRight}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#13243E] text-slate-100 hover:text-[#F5C451] cursor-pointer"
              title="Pivoter +90°"
              aria-label="Pivoter à droite"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canConfirmPlacement}
              onClick={onConfirmPlacement}
              className="flex h-8 items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 px-2.5 text-[11px] font-bold text-white cursor-pointer disabled:cursor-not-allowed"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Confirmer</span>
            </button>
            <button
              type="button"
              onClick={onCancelPlacement}
              className="flex h-8 items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-950/80 hover:bg-rose-900 px-2.5 text-[11px] font-bold text-rose-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Annuler</span>
            </button>
          </div>
        </div>
      )}

      {/* Camera & Dock Toggle Strip */}
      <div className="mb-1.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pointer-events-auto">
        <div
          className="hidden sm:flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-[#0A1628]/94 px-3 py-1.5 text-xs font-semibold text-sky-300 shadow-lg"
          title={trendInfo.description}
        >
          <TrendingUp className="h-3.5 w-3.5 text-sky-400" />
          <span>{trendInfo.label}</span>
        </div>

        <div className="flex items-center rounded-lg border border-white/15 bg-[#0A1628]/94 p-0.5 shadow-lg">
          <button
            type="button"
            onClick={onRotateLeft}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 hover:bg-[#13243E] hover:text-[#F5C451] transition-colors cursor-pointer"
            title="Tourner caméra à gauche"
            aria-label="Tourner caméra à gauche"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRotateRight}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 hover:bg-[#13243E] hover:text-[#F5C451] transition-colors cursor-pointer"
            title="Tourner caméra à droite"
            aria-label="Tourner caméra à droite"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <div className="mx-0.5 h-4 w-px bg-white/15" />
          <button
            type="button"
            onClick={onZoomIn}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 hover:bg-[#13243E] hover:text-[#F5C451] transition-colors cursor-pointer"
            title="Zoomer"
            aria-label="Zoomer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 hover:bg-[#13243E] hover:text-[#F5C451] transition-colors cursor-pointer"
            title="Dézoomer"
            aria-label="Dézoomer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0A1628]/94 hover:bg-[#13243E] px-3 py-1 text-xs font-medium text-slate-200 shadow-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-[#F5C451]" />
              <span>Plans & Parcelles</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-[#F5C451]" />
              <span>Masquer</span>
            </>
          )}
        </button>
      </div>

      {/* Collapsible Dock */}
      {!dockCollapsed && (
        <div className="w-full rounded-2xl border border-[#D4AF37]/35 bg-[#0A1628]/95 p-2.5 sm:p-3 shadow-2xl pointer-events-auto space-y-2">
          {ownedPlotIds.length > 0 ? (
            <div className="digivora-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-400 pr-1">
                Mes terrains :
              </span>
              {ownedPlotIds.map((pid) => {
                const plot = PLOT_BY_ID[pid];
                const proj = projectByPlot.get(pid);
                const isSelected = selectedPlotId === pid;
                let statusLabel = 'Terrain nu';
                let badgeTone = 'border-emerald-400/40 bg-emerald-950/50 text-emerald-200';

                if (proj) {
                  const cat = PROPERTY_BY_TYPE[proj.type];
                  if (proj.status === 'constructing') {
                    const needsStage2 = proj.progress >= 49.5 && !proj.stage2Funded;
                    const st = getConstructionStageInfo(proj.progress);
                    statusLabel = needsStage2
                      ? `${cat.name} · Phase 2`
                      : `${cat.name} · ${st.label} (${Math.round(proj.progress)}%)`;
                    badgeTone = 'border-amber-400/50 bg-amber-950/40 text-amber-200';
                  } else if (proj.status === 'completed') {
                    statusLabel = `${cat.name} · Prêt à vendre`;
                    badgeTone = 'border-sky-400/50 bg-sky-950/50 text-sky-200';
                  } else {
                    statusLabel =
                      proj.offers.length > 0
                        ? `${cat.name} · ${proj.offers.length} Offre${proj.offers.length > 1 ? 's' : ''}`
                        : `${cat.name} · En vente`;
                    badgeTone = 'border-[#F5C451] bg-[#2D230B] text-[#FEF08A]';
                  }
                } else if (plot) {
                  statusLabel = `${plot.district.split(' ')[0]} #${plot.index + 1} · Nu`;
                }

                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onFocusPlot(pid)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#F5C451] bg-[#162B4B] text-white'
                        : badgeTone
                    }`}
                  >
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>{statusLabel}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg bg-[#13243E] px-3 py-1.5 text-xs text-amber-200">
              Touchez un terrain avec un panneau vert dans la ville 3D (ou ouvrez l’onglet <strong className="text-emerald-300">Terrains</strong>) pour acheter votre première parcelle.
            </div>
          )}

          <div className="digivora-scroll flex items-stretch gap-2 overflow-x-auto pb-1">
            {PROPERTY_CATALOG.map((item) => {
              const Icon = PROPERTY_ICONS[item.type];
              const isLocked = playerLevel < item.unlockLevel;
              const stage1Min = Math.round(item.baseConstructionCost * 0.5);
              const canAffordStage1 = balance >= stage1Min;
              const isSelected = selectedDraftType === item.type;

              return (
                <button
                  key={item.type}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) onSelectBlueprint(item.type);
                  }}
                  className={`group relative flex min-w-[144px] sm:min-w-[152px] flex-1 flex-col justify-between rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                    isLocked
                      ? 'border-white/10 bg-[#0D1A2E] opacity-60 cursor-not-allowed'
                      : isSelected
                        ? 'border-[#F5C451] bg-[#162B4B] shadow-md'
                        : 'border-white/12 bg-[#102038] hover:border-[#D4AF37]/60 hover:bg-[#142846]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isLocked
                          ? 'bg-slate-800 text-slate-400'
                          : isSelected
                            ? 'bg-[#D4AF37] text-[#081221]'
                            : 'bg-[#1B3152] text-[#F5C451]'
                      }`}
                    >
                      {isLocked ? <Lock className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                    </div>
                    <span className="text-[10px] font-medium text-emerald-300 whitespace-nowrap font-mono-nums">
                      {isLocked ? `Niv ${item.unlockLevel}` : `Est. ${formatCoins(item.baseMarketValue)}`}
                    </span>
                  </div>

                  <div className="mt-2">
                    <div className="truncate text-xs font-bold text-white">{item.name}</div>
                    <div className="mt-0.5 flex items-center justify-between text-[11px] font-mono-nums">
                      <span className={canAffordStage1 && !isLocked ? 'font-semibold text-[#F5C451]' : 'text-rose-400'}>
                        Coût {formatCoins(item.baseConstructionCost)}
                      </span>
                      <span className="text-[10px] text-slate-400">{item.category}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
