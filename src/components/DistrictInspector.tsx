import React from 'react';
import {
  Building2,
  Compass,
  Lock,
  MapPin,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  CITY_PLOTS,
  DISTRICTS,
  PROPERTY_BY_TYPE,
  URBAN_EVENTS,
  ZONE_INFO,
} from '../data/catalog';
import {
  computeDynamicPlotPrice,
  formatCoins,
  getPlotProximityBonusPct,
  isPlotUnlocked,
} from '../services/economy';
import {
  DistrictDynamicStats,
  DistrictId,
  SaveState,
  UrbanEventId,
} from '../types/game';

interface DistrictInspectorProps {
  districtId: DistrictId | null;
  districtStats: Record<DistrictId, DistrictDynamicStats>;
  activeUrbanEventId: UrbanEventId | null;
  saveState: SaveState;
  onClose: () => void;
  onFocusDistrict: (districtId: DistrictId) => void;
  onFocusPlot: (plotId: string) => void;
}

export const DistrictInspector: React.FC<DistrictInspectorProps> = ({
  districtId,
  districtStats,
  activeUrbanEventId,
  saveState,
  onClose,
  onFocusDistrict,
  onFocusPlot,
}) => {
  if (!districtId) return null;
  const dist = DISTRICTS[districtId];
  const stats = districtStats[districtId];
  if (!dist || !stats) return null;

  const zone = ZONE_INFO[dist.zoneType];
  const distPlots = CITY_PLOTS.filter((p) => p.districtId === districtId);
  const ownedSet = new Set(saveState.ownedPlotIds);
  const projectByPlot = new Map(saveState.projects.map((p) => [p.plotId, p]));
  const activeEvent = activeUrbanEventId ? URBAN_EVENTS[activeUrbanEventId] : null;
  const isEventTargeted = activeEvent?.affectedDistrictId === districtId;
  const landBonusPct = Math.round((stats.landValueMultiplier - 1) * 100);

  return (
    <aside className="fixed top-20 right-3 sm:right-4 z-20 w-[min(365px,calc(100vw-24px))] max-h-[calc(100vh-155px)] flex flex-col rounded-2xl border border-[#D4AF37]/55 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden">
      <div className="flex items-start justify-between bg-[#0A1628] text-white px-4 py-3 shrink-0">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
            <span
              className="inline-block h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: zone.badgeColor }}
            />
            <span>{zone.label} · Quartier</span>
          </div>
          <h2 className="font-display text-base font-bold">{dist.name}</h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Fermer la fiche quartier"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3.5 space-y-3 overflow-y-auto digivora-scroll">
        {/* Core Urban Metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="flex items-center gap-1 text-[10px] text-slate-500">
              <Users className="h-3 w-3 text-sky-600" />
              <span>Population</span>
            </div>
            <div className="font-mono-nums text-sm font-bold text-[#0A1628] mt-0.5">
              {stats.population.toLocaleString('fr-FR')}
            </div>
            <div className="text-[10px] text-slate-400">habitants</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="flex items-center gap-1 text-[10px] text-slate-500">
              <TrendingUp className="h-3 w-3 text-emerald-600" />
              <span>Foncier</span>
            </div>
            <div className="font-mono-nums text-sm font-bold text-emerald-600 mt-0.5">
              +{landBonusPct}%
            </div>
            <div className="text-[10px] text-slate-400 font-mono-nums">
              ×{stats.landValueMultiplier.toFixed(2)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="flex items-center gap-1 text-[10px] text-slate-500">
              <Building2 className="h-3 w-3 text-[#B8860B]" />
              <span>Niveau</span>
            </div>
            <div className="font-mono-nums text-sm font-bold text-[#B8860B] mt-0.5">
              {stats.developmentLevel} / 5
            </div>
            <div className="text-[10px] text-slate-400 font-mono-nums">
              {stats.builtCount}/{stats.totalPlots} bâtis
            </div>
          </div>
        </div>

        {/* Development Progress & Urban Activity */}
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#0A1628]">Développement du quartier</span>
            <span className="font-mono-nums font-bold text-[#B8860B]">
              {stats.developmentProgressPct}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#D4AF37] transition-all duration-300"
              style={{ width: `${stats.developmentProgressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-600 pt-0.5">
            <span>
              Activité urbaine : <strong className="font-mono-nums text-[#0A1628]">{stats.activityScore}%</strong>
            </span>
            <span>
              Moy. terrain : <strong className="font-mono-nums text-[#B8860B]">{formatCoins(stats.avgPlotPrice)}</strong>
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
          <div className="font-bold text-[#0A1628]">Synergie sectorielle</div>
          <div className="text-slate-600 mt-0.5">{zone.description}</div>
        </div>

        {activeEvent && (
          <div
            className={`rounded-xl border px-3 py-2.5 text-[11px] space-y-0.5 ${
              isEventTargeted
                ? 'border-[#D4AF37] bg-amber-50 text-[#0A1628]'
                : 'border-sky-200 bg-sky-50/70 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold">
              <Sparkles className="h-3.5 w-3.5 text-[#B8860B] shrink-0" />
              <span>
                Événement : {activeEvent.title}
                {isEventTargeted ? ' · Quartier prioritaire' : ''}
              </span>
            </div>
            <div className="text-slate-600">{activeEvent.description}</div>
          </div>
        )}

        <button
          type="button"
          onClick={() => onFocusDistrict(districtId)}
          className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0A1628] hover:bg-[#13243E] text-xs font-bold text-[#F5C451] cursor-pointer whitespace-nowrap"
        >
          <Compass className="h-4 w-4" />
          <span>Centrer sur {dist.name}</span>
        </button>

        {/* Plots List */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
            <span>Parcelles du secteur ({distPlots.length})</span>
          </div>
          {distPlots.map((plot) => {
            const owned = ownedSet.has(plot.id);
            const unlocked = isPlotUnlocked(plot, saveState);
            const proj = projectByPlot.get(plot.id);
            const dynPrice = computeDynamicPlotPrice(
              plot,
              saveState.projects,
              saveState.salesHistory,
              saveState.urbanEventId,
            );
            const proxPct = getPlotProximityBonusPct(plot, saveState.projects);

            return (
              <button
                key={plot.id}
                type="button"
                onClick={() => onFocusPlot(plot.id)}
                className="w-full rounded-xl border border-slate-200 bg-white hover:border-[#D4AF37] px-3 py-2 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0A1628] truncate">
                    Parcelle #{plot.index + 1} · {plot.lotWidthM}×{plot.lotDepthM}m
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    {proj
                      ? `${PROPERTY_BY_TYPE[proj.type].name} (${proj.status === 'constructing' ? `${Math.round(proj.progress)}%` : proj.status === 'listed' ? 'En vente' : 'Terminé'})`
                      : owned
                        ? 'Terrain possédé · Prêt à bâtir'
                        : unlocked
                          ? `À vendre${proxPct > 0 ? ` · +${proxPct}% proximité` : ''}`
                          : `Verrouillé (Niv ${plot.unlockLevel})`}
                  </div>
                </div>
                <div className="shrink-0 text-right font-mono-nums">
                  {!unlocked && !owned ? (
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                  ) : (
                    <span className="text-xs font-bold text-[#B8860B]">
                      {formatCoins(dynPrice)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
