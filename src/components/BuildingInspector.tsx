import React, { useState } from 'react';
import { ArrowUpCircle, Coins, Trash2, Users, X } from 'lucide-react';
import {
  BUILDING_BY_TYPE,
  BUILDING_CATALOG,
  PLOT_BY_ID,
  getSellRefund,
  getUpgradeCost,
} from '../data/catalog';
import { computeBuildingRates, formatCoins } from '../services/economy';
import { BuildingType, PlacedBuilding } from '../types/game';

interface BuildingInspectorProps {
  selectedPlotId: string | null;
  building: PlacedBuilding | null;
  balance: number;
  playerLevel: number;
  synergyMultiplier: number;
  onClose: () => void;
  onBuild: (plotId: string, type: BuildingType) => void;
  onCollectBuilding: (buildingId: string) => void;
  onUpgradeBuilding: (buildingId: string) => void;
  onDemolishBuilding: (buildingId: string) => void;
}

export const BuildingInspector: React.FC<BuildingInspectorProps> = ({
  selectedPlotId,
  building,
  balance,
  playerLevel,
  synergyMultiplier,
  onClose,
  onBuild,
  onCollectBuilding,
  onUpgradeBuilding,
  onDemolishBuilding,
}) => {
  const [confirmDemolish, setConfirmDemolish] = useState(false);

  if (!selectedPlotId) return null;
  const plot = PLOT_BY_ID[selectedPlotId];
  if (!plot) return null;

  // Empty Plot Card
  if (!building) {
    return (
      <aside className="fixed top-20 right-3 sm:right-4 z-20 w-[min(320px,calc(100vw-24px))] rounded-2xl border border-[#D4AF37]/45 bg-[#F8FAFC] text-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <div className="text-[11px] font-semibold text-slate-500">{plot.district}</div>
            <h2 className="font-display text-base font-bold text-[#0A1628]">Open City Plot</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
            aria-label="Close Plot Inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3 space-y-2 max-h-[46vh] overflow-y-auto digivora-scroll">
          <p className="text-xs text-slate-600 px-1">
            Select a business below or from the bottom dock to build on this plot.
          </p>
          {BUILDING_CATALOG.map((item) => {
            const locked = playerLevel < item.unlockLevel;
            const affordable = balance >= item.cost;
            return (
              <button
                key={item.type}
                type="button"
                disabled={locked || !affordable}
                onClick={() => onBuild(plot.id, item.type)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors min-h-[44px] ${
                  locked || !affordable
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'border-slate-200 bg-white hover:border-[#D4AF37] hover:bg-amber-50/50 cursor-pointer'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="truncate text-xs font-bold text-[#0A1628]">{item.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {locked ? `Unlocks at Level ${item.unlockLevel}` : `+${item.basePassiveIncome}/s · ${item.category}`}
                  </div>
                </div>
                <span
                  className={`font-mono-nums text-xs font-bold whitespace-nowrap ${
                    locked ? 'text-slate-400' : affordable ? 'text-[#B8860B]' : 'text-rose-600'
                  }`}
                >
                  {formatCoins(item.cost)}
                </span>
              </button>
            );
          })}
        </div>
      </aside>
    );
  }

  // Occupied Building Inspector & Upgrade Menu
  const cat = BUILDING_BY_TYPE[building.type];
  const rates = computeBuildingRates(building, synergyMultiplier);
  const isMaxLevel = building.level >= cat.maxLevel;
  const upgradeCost = getUpgradeCost(building.type, building.level);
  const canUpgrade = !isMaxLevel && balance >= upgradeCost;
  const nextRates = !isMaxLevel
    ? computeBuildingRates({ ...building, level: building.level + 1 }, synergyMultiplier)
    : null;
  const vaultPct = Math.min(100, Math.round((building.storedRevenue / rates.vaultCapacity) * 100));
  const refund = getSellRefund(building.type, building.level);

  return (
    <aside className="fixed top-20 right-3 sm:right-4 z-20 w-[min(330px,calc(100vw-24px))] rounded-2xl border border-[#D4AF37]/50 bg-[#F8FAFC] text-slate-900 shadow-2xl">
      <div className="flex items-start justify-between border-b border-slate-200 bg-[#0A1628] text-white rounded-t-2xl px-4 py-3">
        <div>
          <div className="text-[11px] text-amber-300/90">
            {cat.category} · {plot.district}
          </div>
          <h2 className="font-display text-base font-bold">
            {cat.name} <span className="text-[#F5C451] font-mono-nums">Lv {building.level}</span>
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfirmDemolish(false);
            onClose();
          }}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Close Building Inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 space-y-3.5">
        {/* Live Metrics */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="text-[11px] text-slate-500">Passive Income</div>
            <div className="font-mono-nums text-sm font-bold text-emerald-600">
              +{formatCoins(rates.passivePerSec)}/s
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="text-[11px] text-slate-500">
              {cat.populationBonus > 0 ? 'Residents' : 'Lifetime Earned'}
            </div>
            <div className="font-mono-nums text-sm font-bold text-[#0A1628] flex items-center gap-1">
              {cat.populationBonus > 0 ? (
                <>
                  <Users className="h-3.5 w-3.5 text-sky-600" />
                  <span>{cat.populationBonus * building.level}</span>
                </>
              ) : (
                <span>{formatCoins(building.totalEarned)}</span>
              )}
            </div>
          </div>
        </div>

        {/* Revenue Vault Collection */}
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Revenue Vault</span>
            <span className="font-mono-nums font-bold text-[#B8860B]">
              {formatCoins(building.storedRevenue)} / {formatCoins(rates.vaultCapacity)}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-[#D4AF37] transition-all duration-200"
              style={{ width: `${vaultPct}%` }}
            />
          </div>
          <button
            type="button"
            disabled={building.storedRevenue < 1}
            onClick={() => onCollectBuilding(building.id)}
            className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] disabled:bg-slate-200 disabled:text-slate-400 text-[#081221] font-bold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Coins className="h-4 w-4" />
            <span>
              {building.storedRevenue >= 1
                ? `Collect ${formatCoins(building.storedRevenue)} Coins`
                : 'Generating Revenue...'}
            </span>
          </button>
        </div>

        {/* Upgrade Section */}
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">
              {isMaxLevel ? 'Maximum Level Reached' : `Upgrade to Level ${building.level + 1}`}
            </span>
            {!isMaxLevel && nextRates && (
              <span className="font-mono-nums font-semibold text-emerald-600">
                +{formatCoins(nextRates.passivePerSec - rates.passivePerSec)}/s
              </span>
            )}
          </div>

          {!isMaxLevel && (
            <button
              type="button"
              disabled={!canUpgrade}
              onClick={() => onUpgradeBuilding(building.id)}
              className="mt-2 flex min-h-[42px] w-full items-center justify-between rounded-lg bg-[#0A1628] hover:bg-[#152946] disabled:bg-slate-200 disabled:text-slate-400 px-3.5 text-xs font-bold text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-1.5">
                <ArrowUpCircle className="h-4 w-4 text-[#F5C451]" />
                <span>Upgrade Property</span>
              </span>
              <span className="font-mono-nums text-[#F5C451]">{formatCoins(upgradeCost)}</span>
            </button>
          )}
        </div>

        {/* Demolish / Sell Option (2-step inline confirmation) */}
        {!confirmDemolish ? (
          <button
            type="button"
            onClick={() => setConfirmDemolish(true)}
            className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-medium text-slate-600 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Demolish (+{formatCoins(refund)} Refund)</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmDemolish(false);
                onDemolishBuilding(building.id);
              }}
              className="flex-1 min-h-[38px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              Confirm (+{formatCoins(refund)})
            </button>
            <button
              type="button"
              onClick={() => setConfirmDemolish(false)}
              className="px-3 min-h-[38px] rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Keep
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
