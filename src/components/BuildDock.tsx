import React from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Coins,
  Cpu,
  Home,
  Hotel,
  Landmark,
  Lock,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  Store,
  UtensilsCrossed,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BUILDING_CATALOG } from '../data/catalog';
import { formatCoins } from '../services/economy';
import { BuildingType } from '../types/game';

interface BuildDockProps {
  balance: number;
  playerLevel: number;
  selectedBlueprint: BuildingType | null;
  selectedPlotIsEmpty: boolean;
  totalPendingVault: number;
  dockCollapsed: boolean;
  onToggleCollapse: () => void;
  onSelectBlueprint: (type: BuildingType | null) => void;
  onBuildOnSelectedPlot: (type: BuildingType) => void;
  onCollectAll: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
}

const BUILDING_ICONS: Record<BuildingType, React.FC<{ className?: string }>> = {
  shop: Store,
  residential: Home,
  restaurant: UtensilsCrossed,
  office: Building2,
  supermarket: ShoppingBag,
  hotel: Hotel,
  tech_campus: Cpu,
  landmark_tower: Landmark,
};

export const BuildDock: React.FC<BuildDockProps> = ({
  balance,
  playerLevel,
  selectedBlueprint,
  selectedPlotIsEmpty,
  totalPendingVault,
  dockCollapsed,
  onToggleCollapse,
  onSelectBlueprint,
  onBuildOnSelectedPlot,
  onCollectAll,
  onZoomIn,
  onZoomOut,
  onRotateLeft,
  onRotateRight,
}) => {
  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] pointer-events-none flex flex-col items-center">
      {/* Top Edge Controls: Collect All + Camera Quick Controls + Collapse Toggle */}
      <div className="mb-1.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pointer-events-auto">
        {totalPendingVault >= 15 && (
          <button
            type="button"
            onClick={onCollectAll}
            className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#FEF08A]/60 bg-[#D4AF37] hover:bg-[#F5C451] active:scale-[0.98] px-3.5 py-1.5 text-xs font-bold text-[#081221] shadow-lg transition-all cursor-pointer whitespace-nowrap"
          >
            <Coins className="h-3.5 w-3.5" />
            <span>Collect All (+{formatCoins(totalPendingVault)})</span>
          </button>
        )}

        <div className="flex items-center rounded-lg border border-white/15 bg-[#0A1628]/94 p-0.5 shadow-lg">
          <button
            type="button"
            onClick={onRotateLeft}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 hover:bg-[#13243E] hover:text-[#F5C451] transition-colors cursor-pointer"
            title="Rotate Camera Left"
            aria-label="Rotate Camera Left"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRotateRight}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 hover:bg-[#13243E] hover:text-[#F5C451] transition-colors cursor-pointer"
            title="Rotate Camera Right"
            aria-label="Rotate Camera Right"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <div className="mx-0.5 h-4 w-px bg-white/15" />
          <button
            type="button"
            onClick={onZoomIn}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 hover:bg-[#13243E] hover:text-[#F5C451] transition-colors cursor-pointer"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 hover:bg-[#13243E] hover:text-[#F5C451] transition-colors cursor-pointer"
            title="Zoom Out"
            aria-label="Zoom Out"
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
              <span>Build Menu</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-[#F5C451]" />
              <span>Hide Menu</span>
            </>
          )}
        </button>
      </div>

      {/* Collapsible Horizontal Construction Catalog */}
      {!dockCollapsed && (
        <div className="w-full rounded-2xl border border-[#D4AF37]/35 bg-[#0A1628]/95 p-2.5 sm:p-3 shadow-2xl pointer-events-auto">
          {selectedBlueprint && !selectedPlotIsEmpty && (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-[#13243E] px-3 py-1.5 text-xs text-amber-200">
              <span>Tap any open plot pad in the 3D city to place your building.</span>
              <button
                type="button"
                onClick={() => onSelectBlueprint(null)}
                className="ml-3 font-semibold text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}

          <div className="digivora-scroll flex items-stretch gap-2 overflow-x-auto pb-1">
            {BUILDING_CATALOG.map((item) => {
              const Icon = BUILDING_ICONS[item.type];
              const isLocked = playerLevel < item.unlockLevel;
              const canAfford = balance >= item.cost;
              const isSelected = selectedBlueprint === item.type;

              return (
                <button
                  key={item.type}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (isLocked) return;
                    if (selectedPlotIsEmpty) {
                      onBuildOnSelectedPlot(item.type);
                    } else {
                      onSelectBlueprint(isSelected ? null : item.type);
                    }
                  }}
                  className={`group relative flex min-w-[138px] sm:min-w-[146px] flex-1 flex-col justify-between rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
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
                    <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap">
                      {isLocked ? `Lv ${item.unlockLevel}` : `+${item.basePassiveIncome}/s`}
                    </span>
                  </div>

                  <div className="mt-2">
                    <div className="truncate text-xs font-bold text-white">{item.name}</div>
                    <div className="mt-0.5 flex items-center justify-between text-[11px] font-mono-nums">
                      <span className={canAfford && !isLocked ? 'font-semibold text-[#F5C451]' : 'text-rose-400'}>
                        {formatCoins(item.cost)}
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
