import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Coins,
  Compass,
  HardHat,
  Lock,
  MapPin,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Store,
  Tag,
  TrendingUp,
  User,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  CITY_PLOTS,
  COMPANY_UPGRADES,
  CONSTRUCTION_STAGES,
  DAILY_MISSIONS,
  DISTRICTS,
  EMPLOYEE_CANDIDATES,
  EMPLOYEE_ROLES,
  LISTING_STRATEGIES,
  MARKET_TRENDS,
  MISSIONS,
  PLOT_BY_ID,
  PROPERTY_BY_TYPE,
  PROPERTY_CATALOG,
  ZONE_INFO,
  getXpForNextLevel,
} from '../data/catalog';
import {
  CompanyEffects,
  computeDynamicPlotPrice,
  computeEstimatedValueForProject,
  formatCoins,
  getConstructionStageInfo,
  getDailyMissionProgress,
  getMissionProgress,
  getPlotProximityBonusPct,
  getReputationTier,
  getUpgradeCost,
  isPlotUnlocked,
} from '../services/economy';
import {
  CompanyUpgradeId,
  DistrictDynamicStats,
  DistrictId,
  HubSection,
  ListingStrategy,
  SaveState,
} from '../types/game';

interface CompanyHubModalProps {
  isOpen: boolean;
  activeTab: HubSection;
  saveState: SaveState;
  companyEffects: CompanyEffects;
  districtStats: Record<DistrictId, DistrictDynamicStats>;
  unlockedPlotIds: string[];
  onChangeTab: (tab: HubSection) => void;
  onClose: () => void;
  onFocusPlot: (plotId: string) => void;
  onFocusDistrict: (districtId: DistrictId) => void;
  onBuyLand: (plotId: string) => void;
  onFundStage2: (projectId: string) => void;
  onSpeedBoost: (projectId: string) => void;
  onListProperty: (projectId: string, strategy: ListingStrategy) => void;
  onAcceptOffer: (projectId: string, offerId: string) => void;
  onRejectOffer: (projectId: string, offerId: string) => void;
  onNegotiateOffer: (projectId: string, offerId: string, counterPrice: number) => void;
  onHireEmployee: (templateId: string) => void;
  onFireEmployee: (employeeId: string) => void;
  onSettlePayroll: () => void;
  onPurchaseUpgrade: (upgradeId: CompanyUpgradeId) => void;
  onClaimMission: (missionId: string) => void;
  onClaimDailyMission: (dailyId: string) => void;
  onUpdateCompanyName: (name: string) => void;
}

const HUB_TABS: Array<{
  id: HubSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'construction', label: 'Construction', icon: HardHat },
  { id: 'terrains', label: 'Terrains', icon: MapPin },
  { id: 'market', label: 'Marché immobilier', icon: Store },
  { id: 'employees', label: 'Employés', icon: Users },
  { id: 'finances', label: 'Finances', icon: Wallet },
  { id: 'missions', label: 'Missions', icon: ClipboardList },
  { id: 'profile', label: 'Profil', icon: User },
];

export const CompanyHubModal: React.FC<CompanyHubModalProps> = ({
  isOpen,
  activeTab,
  saveState,
  companyEffects,
  districtStats,
  unlockedPlotIds,
  onChangeTab,
  onClose,
  onFocusPlot,
  onFocusDistrict,
  onBuyLand,
  onFundStage2,
  onSpeedBoost,
  onListProperty,
  onAcceptOffer,
  onRejectOffer,
  onNegotiateOffer,
  onHireEmployee,
  onFireEmployee,
  onSettlePayroll,
  onPurchaseUpgrade,
  onClaimMission,
  onClaimDailyMission,
  onUpdateCompanyName,
}) => {
  const [districtFilter, setDistrictFilter] = useState<'all' | DistrictId>('all');
  const [missionSubTab, setMissionSubTab] = useState<'daily' | 'career'>('daily');
  const [strategyByProject, setStrategyByProject] = useState<Record<string, ListingStrategy>>({});
  const [negotiateOfferId, setNegotiateOfferId] = useState<string | null>(null);
  const [counterDraft, setCounterDraft] = useState<number>(0);
  const [companyDraft, setCompanyDraft] = useState(saveState.companyName);

  const unlockedSet = useMemo(() => new Set(unlockedPlotIds), [unlockedPlotIds]);
  const ownedSet = useMemo(() => new Set(saveState.ownedPlotIds), [saveState.ownedPlotIds]);
  const projectByPlot = useMemo(
    () => new Map(saveState.projects.map((p) => [p.plotId, p])),
    [saveState.projects],
  );

  if (!isOpen) return null;

  const repTier = getReputationTier(saveState.reputation);
  const nextXp = getXpForNextLevel(saveState.level);
  const xpPct = Math.min(100, Math.round((saveState.xp / nextXp) * 100));

  const constructingProjects = saveState.projects.filter((p) => p.status === 'constructing');
  const completedProjects = saveState.projects.filter((p) => p.status === 'completed');
  const listedProjects = saveState.projects.filter((p) => p.status === 'listed');
  const emptyOwnedPlots = saveState.ownedPlotIds.filter((pid) => !projectByPlot.has(pid));

  const totalPendingOffers = listedProjects.reduce((sum, p) => sum + p.offers.length, 0);

  const fin = saveState.financeSummary;
  const totalExpenses =
    fin.landSpent +
    fin.materialsSpent +
    fin.laborSpent +
    fin.maintenanceSpent +
    fin.upgradesSpent;
  const totalRevenue = fin.salesRevenue + fin.missionRevenue;
  const operatingNet = totalRevenue - totalExpenses;

  const filteredPlots =
    districtFilter === 'all'
      ? CITY_PLOTS
      : CITY_PLOTS.filter((p) => p.districtId === districtFilter);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040B16]/80 p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-4xl max-h-[90vh] flex-col rounded-2xl border border-[#D4AF37]/55 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Company Banner */}
        <div className="flex items-center justify-between bg-[#0A1628] px-4 py-3 sm:px-5 text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37] text-[#081221]">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold truncate">
                  {saveState.companyName}
                </h2>
                <span className="hidden sm:inline rounded bg-[#152946] border border-[#D4AF37]/40 px-2 py-0.5 text-[10px] font-bold text-[#F5C451]">
                  {repTier.title}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-300 font-mono-nums">
                <span>Capital : <strong className="text-[#F5C451]">{formatCoins(saveState.balance)}</strong></span>
                <span>Chantiers : <strong className="text-white">{constructingProjects.length}/{companyEffects.maxConcurrentProjects}</strong></span>
                <span>Réputation : <strong className="text-emerald-300">{saveState.reputation}</strong></span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Fermer le centre de gestion"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 7-Section Navigation Tabs */}
        <div className="digivora-scroll flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-100 px-3 py-2 shrink-0">
          {HUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const badge =
              tab.id === 'market' && totalPendingOffers > 0
                ? totalPendingOffers
                : tab.id === 'construction' && constructingProjects.length > 0
                  ? constructingProjects.length
                  : null;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0A1628] text-[#F5C451] shadow-sm'
                    : 'bg-white/70 text-slate-700 hover:bg-white hover:text-[#0A1628]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {badge !== null && (
                  <span className="ml-0.5 rounded bg-[#D4AF37] px-1.5 py-0.5 font-mono-nums text-[10px] font-bold text-[#081221]">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 digivora-scroll">
          {/* 1. CONSTRUCTION */}
          {activeTab === 'construction' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Capacité chantiers</div>
                  <div className="font-mono-nums text-base font-bold text-[#0A1628]">
                    {constructingProjects.length} / {companyEffects.maxConcurrentProjects}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Vitesse équipe</div>
                  <div className="font-mono-nums text-base font-bold text-emerald-600">
                    ×{companyEffects.buildSpeedMultiplier.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Remise matériaux</div>
                  <div className="font-mono-nums text-base font-bold text-[#B8860B]">
                    -{Math.round(companyEffects.materialDiscountPct * 100)}%
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Terrains libres</div>
                  <div className="font-mono-nums text-base font-bold text-[#0A1628]">
                    {emptyOwnedPlots.length}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[#0A1628] mb-2">
                  Chantiers en cours ({constructingProjects.length})
                </h3>
                {constructingProjects.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-xs text-slate-500">
                    Aucun chantier actif. Sélectionnez un de vos terrains nus ci-dessous ou cliquez sur une parcelle possédée en 3D.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {constructingProjects.map((proj) => {
                      const cat = PROPERTY_BY_TYPE[proj.type];
                      const plot = PLOT_BY_ID[proj.plotId];
                      const st = getConstructionStageInfo(proj.progress);
                      const waitingStage2 = !proj.stage2Funded && proj.progress >= 49.5;
                      const stage2Cost = Math.max(0, proj.totalBudget - proj.paidBudget);
                      const boostCost = Math.max(500, Math.round(cat.baseConstructionCost * 0.08));

                      return (
                        <div
                          key={proj.id}
                          className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-bold text-[#0A1628]">
                                {cat.name} · {proj.customization.floors} étages
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {plot ? `${plot.district} · Parcelle #${plot.index + 1}` : proj.plotId} · Étape {st.index}/5 : {st.label}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono-nums text-sm font-bold text-[#B8860B]">
                                {Math.round(proj.progress)}%
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  onFocusPlot(proj.plotId);
                                  onClose();
                                }}
                                className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-[#0A1628] cursor-pointer"
                              >
                                Voir 3D
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-5 gap-1">
                            {CONSTRUCTION_STAGES.map((stage) => {
                              const done = proj.progress >= stage.maxProgress;
                              const active =
                                proj.progress >= stage.minProgress && proj.progress < stage.maxProgress;
                              return (
                                <div key={stage.stage} className="space-y-1">
                                  <div
                                    className={`h-2 rounded-full ${
                                      done
                                        ? 'bg-emerald-500'
                                        : active
                                          ? waitingStage2
                                            ? 'bg-amber-500'
                                            : 'bg-[#D4AF37]'
                                          : 'bg-slate-200'
                                    }`}
                                  />
                                  <div className="text-[10px] truncate text-center text-slate-500 font-medium">
                                    {stage.label}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {!proj.stage2Funded && (
                              <button
                                type="button"
                                disabled={saveState.balance < stage2Cost}
                                onClick={() => onFundStage2(proj.id)}
                                className="flex min-h-[36px] items-center gap-2 rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] disabled:bg-slate-200 disabled:text-slate-400 px-3 text-xs font-bold text-[#081221] cursor-pointer disabled:cursor-not-allowed"
                              >
                                <span>Libérer Phase 2</span>
                                <span className="font-mono-nums">{formatCoins(stage2Cost)}</span>
                              </button>
                            )}
                            {!proj.speedBoosted && (
                              <button
                                type="button"
                                disabled={saveState.balance < boostCost}
                                onClick={() => onSpeedBoost(proj.id)}
                                className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-[#D4AF37] disabled:opacity-50 px-3 text-xs font-bold text-[#0A1628] cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Zap className="h-3.5 w-3.5 text-[#B8860B]" />
                                <span>Équipe Express ({formatCoins(boostCost)})</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[#0A1628] mb-2">
                  Terrains possédés prêts à bâtir ({emptyOwnedPlots.length})
                </h3>
                {emptyOwnedPlots.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 flex items-center justify-between gap-3">
                    <span>Aucun terrain nu en stock.</span>
                    <button
                      type="button"
                      onClick={() => onChangeTab('terrains')}
                      className="rounded-lg bg-[#0A1628] px-3 py-1.5 text-xs font-bold text-[#F5C451] cursor-pointer"
                    >
                      Explorer les Terrains
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {emptyOwnedPlots.map((pid) => {
                      const plot = PLOT_BY_ID[pid];
                      if (!plot) return null;
                      const zone = ZONE_INFO[plot.zoneType];
                      return (
                        <div
                          key={pid}
                          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-white p-3"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#0A1628]">
                              Parcelle #{plot.index + 1} · {plot.district}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {zone.label} · {plot.lotWidthM}m × {plot.lotDepthM}m
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onFocusPlot(pid);
                              onClose();
                            }}
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                          >
                            Construire
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. TERRAINS */}
          {activeTab === 'terrains' && (
            <div className="space-y-4">
              {/* District Filters */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDistrictFilter('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    districtFilter === 'all'
                      ? 'bg-[#0A1628] text-[#F5C451]'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Tous les quartiers ({CITY_PLOTS.length})
                </button>
                {(Object.keys(DISTRICTS) as DistrictId[]).map((did) => {
                  const d = DISTRICTS[did];
                  const active = districtFilter === did;
                  return (
                    <button
                      key={did}
                      type="button"
                      onClick={() => setDistrictFilter(did)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        active
                          ? 'bg-[#0A1628] text-[#F5C451]'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {d.name}
                    </button>
                  );
                })}
              </div>

              {/* District Evolution & Synergy Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(DISTRICTS) as DistrictId[]).map((did) => {
                  const d = DISTRICTS[did];
                  const z = ZONE_INFO[d.zoneType];
                  const stat = districtStats[did];
                  const distUnlocked =
                    saveState.level >= d.unlockLevel && saveState.reputation >= d.unlockReputation;
                  const landGainPct = stat ? Math.round((stat.landValueMultiplier - 1) * 100) : 0;
                  return (
                    <div
                      key={did}
                      className="rounded-xl border border-slate-200 bg-white p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: z.badgeColor }}
                            />
                            <span className="text-xs font-bold text-[#0A1628]">{d.name}</span>
                            <span className="text-[10px] font-semibold text-slate-500">
                              {z.label}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-600">{z.description}</p>
                        </div>
                        {!distUnlocked && (
                          <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Niv {d.unlockLevel} · Rép {d.unlockReputation}
                          </span>
                        )}
                      </div>

                      {stat && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px]">
                          <div className="flex items-center gap-2.5 font-mono-nums text-slate-600">
                            <span>
                              Pop. <strong className="text-[#0A1628]">{stat.population}</strong>
                            </span>
                            <span>
                              Niv. <strong className="text-[#B8860B]">{stat.developmentLevel}/5</strong>
                            </span>
                            <span className="text-emerald-700 font-semibold">
                              +{landGainPct}% foncier
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onFocusDistrict(did);
                              onClose();
                            }}
                            className="rounded-lg bg-[#0A1628] hover:bg-[#13243E] px-2.5 py-1 text-[11px] font-bold text-[#F5C451] cursor-pointer whitespace-nowrap"
                          >
                            Inspecter
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Parcel Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredPlots.map((plot) => {
                  const isOwned = ownedSet.has(plot.id);
                  const isUnlocked =
                    unlockedSet.has(plot.id) || isPlotUnlocked(plot, saveState);
                  const proj = projectByPlot.get(plot.id);
                  const dynamicPrice = computeDynamicPlotPrice(
                    plot,
                    saveState.projects,
                    saveState.salesHistory,
                    saveState.urbanEventId,
                  );
                  const proxPct = getPlotProximityBonusPct(plot, saveState.projects);
                  const zone = ZONE_INFO[plot.zoneType];
                  const appreciationPct = Math.round(((dynamicPrice / plot.landPrice) - 1) * 100);
                  const canAfford = saveState.balance >= dynamicPrice;

                  return (
                    <div
                      key={plot.id}
                      className={`rounded-xl border p-3.5 space-y-2.5 ${
                        isOwned
                          ? 'border-emerald-300 bg-emerald-50/40'
                          : !isUnlocked
                            ? 'border-slate-200 bg-slate-100/80 opacity-80'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: zone.badgeColor }}
                            />
                            <span className="font-display text-sm font-bold text-[#0A1628]">
                              Parcelle #{plot.index + 1} · {plot.district}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {zone.label} · {plot.lotWidthM}m × {plot.lotDepthM}m · Prestige ×{plot.prestigeMultiplier.toFixed(2)}
                          </div>
                        </div>

                        <div className="text-right font-mono-nums shrink-0">
                          <div className="text-xs font-bold text-[#B8860B]">
                            {formatCoins(dynamicPrice)} Coins
                          </div>
                          {(proxPct > 0 || appreciationPct > 0) && (
                            <div className="text-[10px] font-semibold text-emerald-700">
                              {proxPct > 0
                                ? `+${proxPct}% proximité`
                                : `+${appreciationPct}% cote quartier`}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onFocusPlot(plot.id);
                            onClose();
                          }}
                          className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 text-xs font-semibold text-[#0A1628] cursor-pointer"
                        >
                          <Compass className="h-3.5 w-3.5 text-[#B8860B]" />
                          <span>Centrer 3D</span>
                        </button>

                        {proj ? (
                          <span className="rounded-lg bg-[#0A1628] px-3 py-1.5 text-[11px] font-bold text-[#F5C451]">
                            {PROPERTY_BY_TYPE[proj.type].name} ({proj.status === 'constructing' ? `${Math.round(proj.progress)}%` : proj.status === 'listed' ? 'En vente' : 'Terminé'})
                          </span>
                        ) : isOwned ? (
                          <button
                            type="button"
                            onClick={() => {
                              onFocusPlot(plot.id);
                              onClose();
                            }}
                            className="min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 text-xs font-bold text-white cursor-pointer"
                          >
                            Construire ici
                          </button>
                        ) : !isUnlocked ? (
                          <span className="flex items-center gap-1 rounded-lg bg-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600">
                            <Lock className="h-3.5 w-3.5" />
                            <span>Niv {plot.unlockLevel} · Rép {plot.unlockReputation}</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyLand(plot.id)}
                            className="min-h-[34px] rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] disabled:bg-slate-200 disabled:text-slate-400 px-3.5 text-xs font-bold text-[#081221] cursor-pointer disabled:cursor-not-allowed"
                          >
                            {canAfford ? 'Acheter terrain' : 'Capital insuffisant'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. MARCHÉ IMMOBILIER */}
          {activeTab === 'market' && (
            <div className="space-y-4">
              {/* Market Pulse Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-sky-700" />
                  <div>
                    <div className="text-xs font-bold text-[#0A1628]">
                      Tendance actuelle : {MARKET_TRENDS[saveState.marketTrend].label}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {MARKET_TRENDS[saveState.marketTrend].description}
                    </div>
                  </div>
                </div>
                <div className="text-xs font-semibold text-slate-700 font-mono-nums">
                  Bonus réputation acheteurs : +{repTier.buyerBudgetBonusPct}%
                </div>
              </div>

              {/* Completed Ready To List */}
              {completedProjects.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-[#0A1628]">
                    Biens terminés prêts à la mise en vente ({completedProjects.length})
                  </h3>
                  {completedProjects.map((proj) => {
                    const cat = PROPERTY_BY_TYPE[proj.type];
                    const plot = PLOT_BY_ID[proj.plotId];
                    const estValue = computeEstimatedValueForProject(
                      proj,
                      saveState.marketTrend,
                      companyEffects,
                      saveState.reputation,
                      saveState.urbanEventId,
                      districtStats,
                    );
                    const strat = strategyByProject[proj.id] ?? 'market';
                    const askPrice =
                      Math.round((estValue * LISTING_STRATEGIES[strat].askMult) / 100) * 100;
                    const invested = proj.landPaid + proj.paidBudget;
                    const estProfit = askPrice - invested;

                    return (
                      <div
                        key={proj.id}
                        className="rounded-xl border border-emerald-300 bg-white p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-[#0A1628]">
                              {cat.name} · {proj.customization.floors} étages
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {plot?.district} · Investi : {formatCoins(invested)} · Estimé :{' '}
                              <strong className="text-emerald-700">{formatCoins(estValue)}</strong>
                            </div>
                          </div>
                          <span className="font-mono-nums text-xs font-bold text-emerald-700">
                            Profit visé : {estProfit >= 0 ? '+' : ''}
                            {formatCoins(estProfit)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={strat}
                            onChange={(e) =>
                              setStrategyByProject((prev) => ({
                                ...prev,
                                [proj.id]: e.target.value as ListingStrategy,
                              }))
                            }
                            className="flex-1 min-w-[180px] min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-[#0A1628]"
                          >
                            {(Object.keys(LISTING_STRATEGIES) as ListingStrategy[]).map((sid) => (
                              <option key={sid} value={sid}>
                                {LISTING_STRATEGIES[sid].label}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => onListProperty(proj.id, strat)}
                            className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] px-4 text-xs font-bold text-[#081221] cursor-pointer"
                          >
                            <Tag className="h-3.5 w-3.5" />
                            <span>Mettre en vente ({formatCoins(askPrice)})</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Active Listings & Buyer Negotiation */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#0A1628]">
                  Annonces actives & Négociations ({listedProjects.length})
                </h3>
                {listedProjects.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-xs text-slate-500">
                    Aucun bien en vente actuellement. Terminez un chantier puis publiez votre annonce pour recevoir des offres d’acheteurs.
                  </div>
                ) : (
                  listedProjects.map((proj) => {
                    const cat = PROPERTY_BY_TYPE[proj.type];
                    const plot = PLOT_BY_ID[proj.plotId];
                    const invested = proj.landPaid + proj.paidBudget;

                    return (
                      <div
                        key={proj.id}
                        className="rounded-xl border border-[#D4AF37]/60 bg-white p-3.5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                          <div>
                            <div className="text-sm font-bold text-[#0A1628]">
                              {cat.name} · {plot?.district}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Prix demandé : <strong className="text-[#B8860B]">{formatCoins(proj.askingPrice)}</strong> · Coût investi : {formatCoins(invested)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onFocusPlot(proj.plotId);
                              onClose();
                            }}
                            className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#0A1628] cursor-pointer"
                          >
                            Voir 3D
                          </button>
                        </div>

                        {proj.offers.length === 0 ? (
                          <div className="text-xs text-slate-500 italic py-1">
                            Recherche d’acheteurs en cours… Les prochaines offres apparaîtront ici automatiquement.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {proj.offers.map((offer) => {
                              const profit = offer.offerPrice - invested;
                              const roi = invested > 0 ? Math.round((profit / invested) * 100) : 0;
                              const isNegOpen = negotiateOfferId === offer.id;
                              const minCounter = offer.offerPrice + 100;
                              const maxCounter = Math.round((offer.offerPrice * 1.28) / 100) * 100;

                              return (
                                <div
                                  key={offer.id}
                                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A1628]">
                                        <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>{offer.buyerName}</span>
                                        {offer.preferredCategories.includes(cat.category) && (
                                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-800">
                                            Cible idéale
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[11px] text-slate-500">
                                        {offer.buyerProfile} · Essais négo : {offer.counterAttempts}/2
                                      </div>
                                      {offer.lastBuyerNote && (
                                        <div className="mt-1 text-[11px] font-medium text-sky-700">
                                          « {offer.lastBuyerNote} »
                                        </div>
                                      )}
                                    </div>

                                    <div className="text-right font-mono-nums">
                                      <div className="text-sm font-extrabold text-[#B8860B]">
                                        {formatCoins(offer.offerPrice)} Coins
                                      </div>
                                      <div
                                        className={`text-[11px] font-bold ${
                                          profit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                        }`}
                                      >
                                        {profit >= 0 ? '+' : ''}
                                        {formatCoins(profit)} ({roi}% ROI)
                                      </div>
                                    </div>
                                  </div>

                                  {isNegOpen && (
                                    <div className="rounded-lg border border-amber-300 bg-white p-2.5 space-y-2">
                                      <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-slate-700">
                                          Contre-offre proposée :
                                        </span>
                                        <span className="font-mono-nums font-bold text-[#0A1628]">
                                          {formatCoins(counterDraft)} Coins
                                        </span>
                                      </div>
                                      <input
                                        type="range"
                                        min={minCounter}
                                        max={maxCounter}
                                        step={100}
                                        value={Math.min(maxCounter, Math.max(minCounter, counterDraft))}
                                        onChange={(e) => setCounterDraft(Number(e.target.value))}
                                        className="w-full accent-[#D4AF37] cursor-pointer"
                                      />
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setCounterDraft(
                                              Math.round((offer.offerPrice * 1.05) / 100) * 100,
                                            )
                                          }
                                          className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                                        >
                                          +5%
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setCounterDraft(
                                              Math.round((offer.offerPrice * 1.1) / 100) * 100,
                                            )
                                          }
                                          className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                                        >
                                          +10%
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onNegotiateOffer(proj.id, offer.id, counterDraft);
                                            setNegotiateOfferId(null);
                                          }}
                                          className="ml-auto rounded-lg bg-[#0A1628] px-3 py-1.5 text-xs font-bold text-[#F5C451] cursor-pointer"
                                        >
                                          Envoyer contre-offre
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => onAcceptOffer(proj.id, offer.id)}
                                      className="flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 text-xs font-bold text-white cursor-pointer"
                                    >
                                      <Coins className="h-3.5 w-3.5" />
                                      <span>Accepter & Vendre</span>
                                    </button>
                                    {offer.counterAttempts < 2 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (isNegOpen) {
                                            setNegotiateOfferId(null);
                                          } else {
                                            setNegotiateOfferId(offer.id);
                                            setCounterDraft(
                                              Math.round((offer.offerPrice * 1.07) / 100) * 100,
                                            );
                                          }
                                        }}
                                        className="min-h-[36px] flex items-center gap-1 rounded-lg border border-amber-400 bg-amber-50 hover:bg-amber-100 px-3 text-xs font-bold text-[#0A1628] cursor-pointer"
                                      >
                                        <MessageSquare className="h-3.5 w-3.5 text-[#B8860B]" />
                                        <span>{isNegOpen ? 'Fermer' : 'Négocier'}</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => onRejectOffer(proj.id, offer.id)}
                                      className="min-h-[36px] rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 px-3 text-xs font-semibold text-slate-600 cursor-pointer"
                                    >
                                      Refuser
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Sales History */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <h3 className="font-display text-sm font-bold text-[#0A1628] mb-2">
                  Historique des ventes ({saveState.salesHistory.length})
                </h3>
                {saveState.salesHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2 text-center">
                    Aucune vente conclue pour le moment.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {saveState.salesHistory.slice(0, 15).map((sale) => (
                      <div key={sale.id} className="flex items-center justify-between py-2 text-xs">
                        <div>
                          <div className="font-bold text-[#0A1628]">{sale.propertyName}</div>
                          <div className="text-[11px] text-slate-500">
                            Acheteur : {sale.buyerName} · Coût : {formatCoins(sale.totalInvested)}
                          </div>
                        </div>
                        <div className="text-right font-mono-nums">
                          <div className="font-bold text-[#B8860B]">
                            {formatCoins(sale.salePrice)} Coins
                          </div>
                          <div
                            className={`text-[11px] font-bold ${
                              sale.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {sale.netProfit >= 0 ? '+' : ''}
                            {formatCoins(sale.netProfit)} ({sale.roiPct}% ROI)
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. EMPLOYÉS */}
          {activeTab === 'employees' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#D4AF37]/40 bg-amber-50/60 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 text-xs">
                  <div className="font-bold text-[#0A1628]">
                    Effectif : {saveState.employees.length} collaborateur(s) · Masse salariale :{' '}
                    <span className="font-mono-nums text-[#B8860B]">
                      {formatCoins(companyEffects.cyclePayrollCost)} / cycle
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Bonus cumulés : Vitesse ×{companyEffects.buildSpeedMultiplier.toFixed(2)} · Remise matériaux -
                    {Math.round(companyEffects.materialDiscountPct * 100)}% · Chantiers max {companyEffects.maxConcurrentProjects} · Succès négo +
                    {Math.round(companyEffects.negotiationSuccessBonus * 100)}%
                  </div>
                </div>
                {companyEffects.cyclePayrollCost > 0 && (
                  <button
                    type="button"
                    disabled={saveState.balance < companyEffects.cyclePayrollCost}
                    onClick={onSettlePayroll}
                    className="min-h-[36px] rounded-lg bg-[#0A1628] hover:bg-[#13243E] disabled:opacity-50 px-3.5 text-xs font-bold text-[#F5C451] cursor-pointer disabled:cursor-not-allowed"
                  >
                    Verser paie ({formatCoins(companyEffects.cyclePayrollCost)})
                  </button>
                )}
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[#0A1628] mb-2">
                  Équipe actuelle ({saveState.employees.length})
                </h3>
                {saveState.employees.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500">
                    Vous travaillez seul pour l’instant. Recrutez des architectes, ouvriers, ingénieurs ou commerciaux ci-dessous !
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {saveState.employees.map((emp) => {
                      const roleInfo = EMPLOYEE_ROLES[emp.role];
                      const cand = EMPLOYEE_CANDIDATES.find((c) => c.templateId === emp.templateId);
                      return (
                        <div
                          key={emp.id}
                          className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: roleInfo.color }}
                              />
                              <span className="text-xs font-bold text-[#0A1628]">{emp.name}</span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                {roleInfo.label}
                              </span>
                            </div>
                            <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                              {cand ? cand.bonusLabel : roleInfo.effectSummary}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono-nums">
                              Salaire : {formatCoins(emp.salaryPerCycle)} Coins / cycle
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onFireEmployee(emp.id)}
                            className="rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer"
                          >
                            Licencier
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[#0A1628] mb-2">
                  Recrutement disponible
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {EMPLOYEE_CANDIDATES.map((cand) => {
                    const roleInfo = EMPLOYEE_ROLES[cand.role];
                    const alreadyHired = saveState.employees.some(
                      (e) => e.templateId === cand.templateId,
                    );
                    const repLocked = saveState.reputation < cand.unlockReputation;
                    const canAfford = saveState.balance >= cand.hireCost;

                    return (
                      <div
                        key={cand.templateId}
                        className={`rounded-xl border p-3.5 space-y-2 ${
                          alreadyHired
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: roleInfo.color }}
                              />
                              <span className="text-xs font-bold text-[#0A1628]">{cand.name}</span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                {roleInfo.label}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{cand.specialty}</div>
                          </div>
                          <span className="font-mono-nums text-[11px] font-bold text-[#B8860B]">
                            {formatCoins(cand.salaryPerCycle)}/cycle
                          </span>
                        </div>

                        <div className="text-[11px] font-semibold text-emerald-700">
                          {cand.bonusLabel}
                        </div>

                        {alreadyHired ? (
                          <div className="flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>En poste dans votre société</span>
                          </div>
                        ) : repLocked ? (
                          <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                            <Lock className="h-3.5 w-3.5" />
                            <span>Requiert {cand.unlockReputation} de Réputation</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onHireEmployee(cand.templateId)}
                            className="flex min-h-[36px] w-full items-center justify-between rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] disabled:bg-slate-200 disabled:text-slate-400 px-3 text-xs font-bold text-[#081221] cursor-pointer disabled:cursor-not-allowed"
                          >
                            <span className="flex items-center gap-1.5">
                              <UserPlus className="h-3.5 w-3.5" />
                              <span>Recruter</span>
                            </span>
                            <span className="font-mono-nums">{formatCoins(cand.hireCost)} Coins</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. FINANCES */}
          {activeTab === 'finances' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Solde disponible</div>
                  <div className="font-mono-nums text-base font-bold text-[#B8860B]">
                    {formatCoins(saveState.balance)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Revenus totaux</div>
                  <div className="font-mono-nums text-base font-bold text-emerald-600">
                    +{formatCoins(totalRevenue)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Dépenses totales</div>
                  <div className="font-mono-nums text-base font-bold text-rose-600">
                    -{formatCoins(totalExpenses)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Flux net cumulé</div>
                  <div
                    className={`font-mono-nums text-base font-bold ${
                      operatingNet >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {operatingNet >= 0 ? '+' : ''}
                    {formatCoins(operatingNet)}
                  </div>
                </div>
              </div>

              {/* Cost Breakdown */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <h3 className="font-display text-sm font-bold text-[#0A1628] mb-2.5">
                  Répartition des coûts & revenus
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">Terrains</div>
                    <div className="font-mono-nums font-bold text-[#0A1628]">
                      -{formatCoins(fin.landSpent)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">Matériaux BTP</div>
                    <div className="font-mono-nums font-bold text-[#0A1628]">
                      -{formatCoins(fin.materialsSpent)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">Main-d’œuvre & Salaires</div>
                    <div className="font-mono-nums font-bold text-[#0A1628]">
                      -{formatCoins(fin.laborSpent)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">Entretien parcelles</div>
                    <div className="font-mono-nums font-bold text-[#0A1628]">
                      -{formatCoins(fin.maintenanceSpent)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">Améliorations société</div>
                    <div className="font-mono-nums font-bold text-[#0A1628]">
                      -{formatCoins(fin.upgradesSpent)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-2.5">
                    <div className="text-emerald-700">Ventes & Primes</div>
                    <div className="font-mono-nums font-bold text-emerald-700">
                      +{formatCoins(totalRevenue)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Company Upgrades */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#0A1628] mb-2">
                  Améliorations de l’entreprise
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(COMPANY_UPGRADES) as CompanyUpgradeId[]).map((uid) => {
                    const upg = COMPANY_UPGRADES[uid];
                    const curLevel = saveState.companyUpgrades[uid] || 0;
                    const maxed = curLevel >= upg.maxLevel;
                    const cost = getUpgradeCost(uid, curLevel);
                    const canAfford = !maxed && saveState.balance >= cost;

                    return (
                      <div
                        key={uid}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-[#0A1628]">{upg.name}</div>
                            <div className="text-[11px] text-slate-500">{upg.description}</div>
                          </div>
                          <span className="shrink-0 rounded bg-[#0A1628] px-2 py-0.5 font-mono-nums text-[10px] font-bold text-[#F5C451]">
                            Niv {curLevel}/{upg.maxLevel}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-emerald-700">
                          {upg.bonusPerLevelLabel}
                        </div>
                        {maxed ? (
                          <div className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Niveau maximum atteint</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onPurchaseUpgrade(uid)}
                            className="flex min-h-[36px] w-full items-center justify-between rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] disabled:bg-slate-200 disabled:text-slate-400 px-3 text-xs font-bold text-[#081221] cursor-pointer disabled:cursor-not-allowed"
                          >
                            <span className="flex items-center gap-1.5">
                              <Rocket className="h-3.5 w-3.5" />
                              <span>Améliorer (Niv {curLevel + 1})</span>
                            </span>
                            <span className="font-mono-nums">{formatCoins(cost)} Coins</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Finance Ledger */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <h3 className="font-display text-sm font-bold text-[#0A1628] mb-2">
                  Journal financier récent
                </h3>
                {saveState.financeLedger.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-2">
                    Les opérations (terrains, matériaux, salaires, ventes) apparaîtront ici.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {saveState.financeLedger.slice(0, 15).map((rec) => (
                      <div key={rec.id} className="flex items-center justify-between py-2 text-xs">
                        <div>
                          <div className="font-semibold text-[#0A1628]">{rec.label}</div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            {rec.category}
                          </div>
                        </div>
                        <span
                          className={`font-mono-nums font-bold ${
                            rec.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {rec.amount >= 0 ? '+' : ''}
                          {formatCoins(rec.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. MISSIONS */}
          {activeTab === 'missions' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMissionSubTab('daily')}
                  className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    missionSubTab === 'daily'
                      ? 'bg-[#0A1628] text-[#F5C451]'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Contrats Quotidiens</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMissionSubTab('career')}
                  className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    missionSubTab === 'career'
                      ? 'bg-[#0A1628] text-[#F5C451]'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>Objectifs de Carrière</span>
                </button>
              </div>

              {missionSubTab === 'daily' &&
                DAILY_MISSIONS.map((dm) => {
                  const prog = getDailyMissionProgress(dm, saveState);
                  const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));
                  return (
                    <div
                      key={dm.id}
                      className={`rounded-xl border p-3.5 ${
                        prog.claimed
                          ? 'border-emerald-200 bg-emerald-50/50'
                          : prog.completed
                            ? 'border-[#D4AF37] bg-amber-50/60'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-display text-sm font-bold text-[#0A1628]">{dm.title}</h4>
                          <p className="text-xs text-slate-600">{dm.description}</p>
                        </div>
                        <div className="text-right font-mono-nums text-xs shrink-0">
                          <div className="font-bold text-[#B8860B]">+{formatCoins(dm.rewardCoins)}</div>
                          <div className="text-[11px] text-slate-500">+{dm.rewardXp} XP</div>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={`h-full rounded-full ${prog.completed ? 'bg-emerald-500' : 'bg-[#0A1628]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-1 font-mono-nums text-[11px] text-slate-500">
                            {formatCoins(prog.current)} / {formatCoins(prog.target)}
                          </div>
                        </div>
                        {prog.claimed ? (
                          <span className="text-xs font-bold text-emerald-700">Réclamé</span>
                        ) : prog.completed ? (
                          <button
                            type="button"
                            onClick={() => onClaimDailyMission(dm.id)}
                            className="min-h-[36px] rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] px-3.5 text-xs font-bold text-[#081221] cursor-pointer"
                          >
                            Réclamer
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">En cours</span>
                        )}
                      </div>
                    </div>
                  );
                })}

              {missionSubTab === 'career' &&
                MISSIONS.map((mission) => {
                  const prog = getMissionProgress(mission, saveState);
                  const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));
                  return (
                    <div
                      key={mission.id}
                      className={`rounded-xl border p-3.5 ${
                        prog.claimed
                          ? 'border-emerald-200 bg-emerald-50/50'
                          : prog.completed
                            ? 'border-[#D4AF37] bg-amber-50/60'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-display text-sm font-bold text-[#0A1628]">
                            {mission.title}
                          </h4>
                          <p className="text-xs text-slate-600">{mission.description}</p>
                        </div>
                        <div className="text-right font-mono-nums text-xs shrink-0">
                          <div className="font-bold text-[#B8860B]">
                            +{formatCoins(mission.rewardCoins)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            +{mission.rewardXp} XP · +{mission.rewardReputation} Rép
                          </div>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={`h-full rounded-full ${prog.completed ? 'bg-emerald-500' : 'bg-[#0A1628]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-1 font-mono-nums text-[11px] text-slate-500">
                            {prog.current} / {prog.target}
                          </div>
                        </div>
                        {prog.claimed ? (
                          <span className="text-xs font-bold text-emerald-700">Réclamé</span>
                        ) : prog.completed ? (
                          <button
                            type="button"
                            onClick={() => onClaimMission(mission.id)}
                            className="min-h-[36px] rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] px-3.5 text-xs font-bold text-[#081221] cursor-pointer"
                          >
                            Réclamer
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">En cours</span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* 7. PROFIL */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              {/* Company Identity & Rename */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-500">Identité du Groupe</div>
                    <div className="font-display text-base font-bold text-[#0A1628]">
                      {saveState.companyName}
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#0A1628] px-3 py-1 text-xs font-bold text-[#F5C451]">
                    {repTier.title}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={32}
                    value={companyDraft}
                    onChange={(e) => setCompanyDraft(e.target.value)}
                    placeholder="Nom de votre société..."
                    className="flex-1 min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#0A1628]"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateCompanyName(companyDraft)}
                    className="min-h-[38px] rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] px-3.5 text-xs font-bold text-[#081221] cursor-pointer"
                  >
                    Renommer
                  </button>
                </div>
              </div>

              {/* Level, XP & Reputation Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#0A1628]">Niveau Promoteur {saveState.level}</span>
                    <span className="font-mono-nums text-slate-500">
                      {formatCoins(saveState.xp)} / {formatCoins(nextXp)} XP ({xpPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-[#D4AF37]" style={{ width: `${xpPct}%` }} />
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Bâtiments débloqués :{' '}
                    {PROPERTY_CATALOG.filter((p) => p.unlockLevel <= saveState.level).length} /{' '}
                    {PROPERTY_CATALOG.length}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1 text-[#0A1628]">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      <span>Réputation : {saveState.reputation} pts</span>
                    </span>
                    <span className="text-emerald-700">
                      +{repTier.buyerBudgetBonusPct}% budgets acheteurs
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {repTier.nextTierMinRep
                      ? `Prochain rang à ${repTier.nextTierMinRep} points de réputation.`
                      : 'Rang maximal d’Empire Urbain atteint !'}
                  </div>
                </div>
              </div>

              {/* Portfolio Key Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Bâtiments livrés</div>
                  <div className="font-mono-nums text-base font-bold text-[#0A1628]">
                    {saveState.stats.propertiesCompleted}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Biens vendus</div>
                  <div className="font-mono-nums text-base font-bold text-[#0A1628]">
                    {saveState.stats.propertiesSold}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Meilleur bénéfice</div>
                  <div className="font-mono-nums text-base font-bold text-emerald-600">
                    +{formatCoins(saveState.stats.bestFlipProfit)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Parcelles détenues</div>
                  <div className="font-mono-nums text-base font-bold text-[#0A1628]">
                    {saveState.ownedPlotIds.length} / {CITY_PLOTS.length}
                  </div>
                </div>
              </div>

              {/* Achievements / Milestones */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#0A1628]">
                  <span className="flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-[#B8860B]" />
                    <span>Trophées & Succès de l’entreprise</span>
                  </span>
                  <span className="font-mono-nums">
                    {saveState.unlockedAchievements.length} / {ACHIEVEMENTS.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const unlocked = saveState.unlockedAchievements.includes(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`flex items-center justify-between rounded-lg border p-2.5 ${
                          unlocked
                            ? 'border-[#D4AF37]/60 bg-amber-50/50'
                            : 'border-slate-200 bg-slate-50 opacity-70'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-[#0A1628]">{ach.title}</div>
                          <div className="text-[11px] text-slate-600">{ach.description}</div>
                        </div>
                        {unlocked ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
