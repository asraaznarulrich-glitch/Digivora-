import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Building2,
  Check,
  Clock,
  Coins,
  Crosshair,
  Hammer,
  Lock,
  Maximize2,
  MessageSquare,
  Move,
  Palette,
  RotateCcw,
  RotateCw,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  COLOR_THEMES,
  CONSTRUCTION_STAGES,
  FACADE_STYLES,
  FINISH_TIERS,
  LISTING_STRATEGIES,
  MARKET_TRENDS,
  PLOT_BY_ID,
  PROPERTY_BY_TYPE,
  PROPERTY_CATALOG,
  ZONE_INFO,
} from '../data/catalog';
import {
  CompanyEffects,
  PlacementValidationResult,
  computeEstimatedValueForProject,
  computeProjectFinancials,
  formatCoins,
  getConstructionStageInfo,
} from '../services/economy';
import {
  ColorThemeId,
  DistrictDynamicStats,
  DistrictId,
  FacadeStyleId,
  FinishTierId,
  ListingStrategy,
  MarketTrendId,
  PropertyCustomization,
  PropertyProject,
  PropertyType,
  UrbanEventId,
} from '../types/game';

interface BuildingInspectorProps {
  selectedPlotId: string | null;
  isOwned: boolean;
  isUnlocked: boolean;
  dynamicLandPrice: number;
  proximityBonusPct: number;
  project: PropertyProject | null;
  draftType: PropertyType;
  draftCustom: PropertyCustomization;
  placementValidation: PlacementValidationResult | null;
  isMoveMode: boolean;
  balance: number;
  playerLevel: number;
  reputation: number;
  activeConstructingCount: number;
  companyEffects: CompanyEffects;
  marketTrend: MarketTrendId;
  urbanEventId: UrbanEventId | null;
  districtStats: Record<DistrictId, DistrictDynamicStats>;
  onClose: () => void;
  onBuyLand: (plotId: string) => void;
  onSellEmptyLand: (plotId: string) => void;
  onChangeDraftType: (type: PropertyType) => void;
  onChangeDraftCustom: (patch: Partial<PropertyCustomization>) => void;
  onToggleMoveMode: () => void;
  onMoveDraftStep: (dx: number, dz: number) => void;
  onCenterDraft: () => void;
  onCancelPlacement: () => void;
  onStartConstruction: (plotId: string) => void;
  onCancelConstruction: (projectId: string) => void;
  onFundStage2: (projectId: string) => void;
  onSpeedBoost: (projectId: string) => void;
  onRotateProject: (projectId: string, delta: 1 | -1) => void;
  onRefurbishProject: (projectId: string, patch: Partial<PropertyCustomization>) => void;
  onListProperty: (projectId: string, strategy: ListingStrategy) => void;
  onDelistProperty: (projectId: string) => void;
  onAcceptOffer: (projectId: string, offerId: string) => void;
  onRejectOffer: (projectId: string, offerId: string) => void;
  onNegotiateOffer: (projectId: string, offerId: string, counterPrice: number) => void;
}

const HEIGHT_OPTIONS: Array<{ value: 0.85 | 1.0 | 1.2 | 1.4; label: string }> = [
  { value: 0.85, label: 'Bas' },
  { value: 1.0, label: 'Std' },
  { value: 1.2, label: 'Haut' },
  { value: 1.4, label: 'Max' },
];

export const BuildingInspector: React.FC<BuildingInspectorProps> = ({
  selectedPlotId,
  isOwned,
  isUnlocked,
  dynamicLandPrice,
  proximityBonusPct,
  project,
  draftType,
  draftCustom,
  placementValidation,
  isMoveMode,
  balance,
  playerLevel,
  reputation,
  activeConstructingCount,
  companyEffects,
  marketTrend,
  urbanEventId,
  districtStats,
  onClose,
  onBuyLand,
  onSellEmptyLand,
  onChangeDraftType,
  onChangeDraftCustom,
  onToggleMoveMode,
  onMoveDraftStep,
  onCenterDraft,
  onCancelPlacement,
  onStartConstruction,
  onCancelConstruction,
  onFundStage2,
  onSpeedBoost,
  onRotateProject,
  onRefurbishProject,
  onListProperty,
  onDelistProperty,
  onAcceptOffer,
  onRejectOffer,
  onNegotiateOffer,
}) => {
  const [confirmSellLand, setConfirmSellLand] = useState(false);
  const [confirmCancelBuild, setConfirmCancelBuild] = useState(false);
  const [listingStrategy, setListingStrategy] = useState<ListingStrategy>('market');
  const [negotiateOfferId, setNegotiateOfferId] = useState<string | null>(null);
  const [counterDraft, setCounterDraft] = useState<number>(0);

  if (!selectedPlotId) return null;
  const plot = PLOT_BY_ID[selectedPlotId];
  if (!plot) return null;

  const prestigePct = Math.round((plot.prestigeMultiplier - 1) * 100);
  const plotAreaSqm = plot.lotWidthM * plot.lotDepthM;
  const zoneInfo = ZONE_INFO[plot.zoneType];
  const appreciationPct = Math.round(((dynamicLandPrice / plot.landPrice) - 1) * 100);

  // CASE A: Unowned Land Parcel (Locked or For Sale)
  if (!isOwned && !project) {
    const canAffordLand = balance >= dynamicLandPrice;
    return (
      <aside className="fixed top-20 right-3 sm:right-4 z-20 w-[min(355px,calc(100vw-24px))] rounded-2xl border border-emerald-400/50 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between bg-[#0A1628] text-white px-4 py-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: zoneInfo.badgeColor }}
              />
              <span>
                {isUnlocked ? 'À vendre' : 'Zone verrouillée'} · {plot.district}
              </span>
            </div>
            <h2 className="font-display text-base font-bold">Parcelle #{plot.index + 1}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Fermer l’inspecteur"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
            <div className="font-bold text-[#0A1628]">{zoneInfo.label}</div>
            <div className="text-slate-600">{zoneInfo.description}</div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <div className="text-[10px] text-slate-500">Dimensions</div>
              <div className="font-mono-nums text-xs font-bold text-[#0A1628]">
                {plot.lotWidthM}m × {plot.lotDepthM}m
              </div>
              <div className="text-[10px] text-slate-400 font-mono-nums">{plotAreaSqm} m²</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <div className="text-[10px] text-slate-500">Prix foncier</div>
              <div className="font-mono-nums text-xs font-bold text-[#B8860B]">
                {formatCoins(dynamicLandPrice)}
              </div>
              <div className="text-[10px] text-emerald-600 font-mono-nums">
                {proximityBonusPct > 0
                  ? `+${proximityBonusPct}% proximité`
                  : appreciationPct > 0
                    ? `+${appreciationPct}% quartier`
                    : 'Base marché'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <div className="text-[10px] text-slate-500">Prestige</div>
              <div className="font-mono-nums text-xs font-bold text-emerald-600">
                {prestigePct > 0 ? `+${prestigePct}%` : 'Base 1.0x'}
              </div>
              <div className="text-[10px] text-slate-400">Revente</div>
            </div>
          </div>

          {!isUnlocked ? (
            <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
              <Lock className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Déblocage requis : Niveau {plot.unlockLevel} et {plot.unlockReputation} pts de réputation.
              </span>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canAffordLand}
              onClick={() => onBuyLand(plot.id)}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 px-4 text-xs font-bold text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span>{canAffordLand ? 'Acheter ce terrain' : 'Capital insuffisant'}</span>
              <span className="font-mono-nums">{formatCoins(dynamicLandPrice)} Coins</span>
            </button>
          )}
        </div>
      </aside>
    );
  }

  // CASE B: Owned Empty Land — Placement, Dimensions, Architectural Style & Construction Start
  if (isOwned && !project) {
    const item = PROPERTY_BY_TYPE[draftType];
    const isBlueprintUnlocked = playerLevel >= item.unlockLevel;
    const fin = computeProjectFinancials(
      draftType,
      draftCustom,
      plot,
      marketTrend,
      companyEffects,
      reputation,
      dynamicLandPrice,
      urbanEventId,
      districtStats,
    );
    const isPlacementValid = placementValidation ? placementValidation.valid : true;
    const capacityReached = activeConstructingCount >= companyEffects.maxConcurrentProjects;
    const canStart =
      isBlueprintUnlocked && !capacityReached && isPlacementValid && balance >= fin.stage1Cost;
    const landResale = Math.round(dynamicLandPrice * 0.85);
    const fp = placementValidation?.footprint;

    return (
      <aside className="fixed top-20 right-3 sm:right-4 z-20 w-[min(378px,calc(100vw-24px))] max-h-[calc(100vh-165px)] flex flex-col rounded-2xl border border-[#D4AF37]/55 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between bg-[#0A1628] text-white px-4 py-2.5 shrink-0">
          <div>
            <div className="text-[11px] text-emerald-300 font-semibold">
              Terrain {plot.lotWidthM}m × {plot.lotDepthM}m · {plot.district}
            </div>
            <h2 className="font-display text-sm sm:text-base font-bold">
              Placement & Architecture 3D
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmSellLand(false);
              onClose();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Fermer le configurateur"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3 space-y-2.5 overflow-y-auto digivora-scroll">
          {/* Validation & Metric Dimensions */}
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${
              isPlacementValid
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold">
              {isPlacementValid ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
              )}
              <span>
                {isPlacementValid
                  ? 'Emprise valide · Grille active'
                  : placementValidation?.reason || 'Hors limites du terrain'}
              </span>
            </div>
            {fp && (
              <span className="font-mono-nums text-[10px] font-semibold shrink-0">
                {fp.widthMeters}×{fp.depthMeters}m · {fp.heightMeters}m H
              </span>
            )}
          </div>

          {capacityReached && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
              Capacité chantiers atteinte ({activeConstructingCount}/{companyEffects.maxConcurrentProjects}). Recrutez un Ingénieur ou achetez la Licence Multi-Chantiers.
            </div>
          )}

          {fin.zoneSynergyActive && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 px-3 py-1.5 text-[11px] font-bold text-emerald-800">
              Synergie {zoneInfo.label} : +{fin.zoneSynergyPct}% sur la valeur de revente !
            </div>
          )}

          {/* Blueprint Selector */}
          <div>
            <div className="text-[11px] font-bold text-slate-600 mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-[#B8860B]" />
                <span>Projet de construction</span>
              </span>
              <span className="text-slate-400 font-normal">Aperçu 3D temps réel</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PROPERTY_CATALOG.map((cat) => {
                const locked = playerLevel < cat.unlockLevel;
                const active = draftType === cat.type;
                return (
                  <button
                    key={cat.type}
                    type="button"
                    disabled={locked}
                    onClick={() => onChangeDraftType(cat.type)}
                    className={`rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors ${
                      locked
                        ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        : active
                          ? 'border-[#D4AF37] bg-[#0A1628] text-[#F5C451] font-bold cursor-pointer'
                          : 'border-slate-200 bg-white hover:border-[#D4AF37]/70 text-slate-800 cursor-pointer'
                    }`}
                  >
                    <div className="truncate font-semibold">{cat.name}</div>
                    <div className="text-[10px] opacity-80 font-mono-nums">
                      {locked
                        ? `Débloque Niv ${cat.unlockLevel}`
                        : `Base ${formatCoins(cat.baseConstructionCost)}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dimensions & Floors */}
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <Maximize2 className="h-3.5 w-3.5 text-[#B8860B]" />
                <span>Dimensions du bâtiment</span>
              </span>
              <span className="font-mono-nums text-[10px] text-slate-500">
                Max {plot.lotWidthM}m × {plot.lotDepthM}m
              </span>
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-600 font-medium">Largeur</span>
                <span className="font-mono-nums font-bold text-[#0A1628]">
                  {fp ? `${fp.widthMeters}m` : `${Math.round(draftCustom.widthScale * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.15}
                step={0.05}
                value={draftCustom.widthScale}
                onChange={(e) => onChangeDraftCustom({ widthScale: Number(e.target.value) })}
                className="w-full accent-[#D4AF37] cursor-pointer h-1.5"
              />
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-600 font-medium">Profondeur</span>
                <span className="font-mono-nums font-bold text-[#0A1628]">
                  {fp ? `${fp.depthMeters}m` : `${Math.round(draftCustom.depthScale * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.15}
                step={0.05}
                value={draftCustom.depthScale}
                onChange={(e) => onChangeDraftCustom({ depthScale: Number(e.target.value) })}
                className="w-full accent-[#D4AF37] cursor-pointer h-1.5"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] pt-0.5">
              <span className="text-slate-600 font-medium">
                Étages ({item.minFloors}–{item.maxFloors})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={draftCustom.floors <= item.minFloors}
                  onClick={() =>
                    onChangeDraftCustom({
                      floors: Math.max(item.minFloors, draftCustom.floors - 1),
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="font-mono-nums font-bold text-[#0A1628] w-14 text-center">
                  {draftCustom.floors} {draftCustom.floors === 1 ? 'étage' : 'étages'}
                </span>
                <button
                  type="button"
                  disabled={draftCustom.floors >= item.maxFloors}
                  onClick={() =>
                    onChangeDraftCustom({
                      floors: Math.min(item.maxFloors, draftCustom.floors + 1),
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-1 text-[10px]">
              <span className="text-slate-600 font-medium w-14">Hauteur</span>
              <div className="grid grid-cols-4 gap-1 flex-1">
                {HEIGHT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeDraftCustom({ heightScale: opt.value })}
                    className={`rounded py-1 font-semibold transition-colors cursor-pointer ${
                      draftCustom.heightScale === opt.value
                        ? 'bg-[#0A1628] text-[#F5C451]'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Position & Rotate */}
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <Move className="h-3.5 w-3.5 text-[#B8860B]" />
                <span>Position & Rotation</span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onChangeDraftCustom({
                      rotationSteps: (((draftCustom.rotationSteps + 3) % 4) as 0 | 1 | 2 | 3),
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title="Pivoter -90°"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono-nums text-[10px] font-semibold text-slate-500 w-7 text-center">
                  {draftCustom.rotationSteps * 90}°
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeDraftCustom({
                      rotationSteps: (((draftCustom.rotationSteps + 1) % 4) as 0 | 1 | 2 | 3),
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title="Pivoter +90°"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onMoveDraftStep(-1, 0)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer"
                  aria-label="Déplacer à gauche"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveDraftStep(0, -1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer"
                  aria-label="Déplacer au fond"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onCenterDraft}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer"
                  title="Centrer"
                  aria-label="Centrer"
                >
                  <Crosshair className="h-3.5 w-3.5 text-[#B8860B]" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveDraftStep(0, 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer"
                  aria-label="Déplacer devant"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveDraftStep(1, 0)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer"
                  aria-label="Déplacer à droite"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleMoveMode}
                className={`flex-1 min-h-[32px] rounded-lg border px-2 text-[11px] font-bold transition-colors cursor-pointer ${
                  isMoveMode
                    ? 'border-[#D4AF37] bg-[#0A1628] text-[#F5C451]'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isMoveMode ? 'Glisser actif' : 'Glisser en 3D'}
              </button>
            </div>
          </div>

          {/* Color, Style & Finish */}
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2">
            <div>
              <div className="text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                <Palette className="h-3.5 w-3.5 text-[#B8860B]" />
                <span>Palette : {COLOR_THEMES[draftCustom.colorTheme].label}</span>
              </div>
              <div className="flex items-center gap-2">
                {(Object.keys(COLOR_THEMES) as ColorThemeId[]).map((cid) => {
                  const theme = COLOR_THEMES[cid];
                  const active = draftCustom.colorTheme === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onChangeDraftCustom({ colorTheme: cid })}
                      title={`${theme.label} (+${theme.valueBonusPct}% valeur)`}
                      className={`h-6 w-6 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                        active ? 'border-[#0A1628] scale-110 ring-2 ring-[#D4AF37]' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: theme.swatchCss }}
                    >
                      {active && <Check className="h-3 w-3 text-[#0A1628] drop-shadow" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-600 mb-1">Style architectural</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(FACADE_STYLES) as FacadeStyleId[]).map((fid) => {
                  const styleDef = FACADE_STYLES[fid];
                  const locked = playerLevel < styleDef.unlockLevel;
                  return (
                    <button
                      key={fid}
                      type="button"
                      disabled={locked}
                      onClick={() => onChangeDraftCustom({ facadeStyle: fid })}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] text-left transition-colors ${
                        locked
                          ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                          : draftCustom.facadeStyle === fid
                            ? 'border-[#D4AF37] bg-[#0A1628] text-[#F5C451] font-bold cursor-pointer'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer'
                      }`}
                    >
                      {styleDef.label} {locked ? `(Niv ${styleDef.unlockLevel})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-slate-600 mb-1">Gamme de finitions</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(FINISH_TIERS) as FinishTierId[]).map((tid) => {
                  const finishDef = FINISH_TIERS[tid];
                  const locked = playerLevel < finishDef.unlockLevel;
                  return (
                    <button
                      key={tid}
                      type="button"
                      disabled={locked}
                      onClick={() => onChangeDraftCustom({ finishTier: tid })}
                      className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-bold text-center transition-colors ${
                        locked
                          ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                          : draftCustom.finishTier === tid
                            ? 'border-[#D4AF37] bg-[#0A1628] text-[#F5C451] cursor-pointer'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer'
                      }`}
                    >
                      {locked ? `Niv ${finishDef.unlockLevel}` : tid === 'luxury' ? 'Luxe' : finishDef.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Financial Pro Forma */}
          <div className="rounded-xl border border-[#D4AF37]/40 bg-amber-50/60 p-2.5 space-y-1 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Matériaux / Main-d’œuvre</span>
              <span className="font-mono-nums font-semibold text-[#0A1628]">
                {formatCoins(fin.materialsCost)} / {formatCoins(fin.laborCost)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Estimation de vente</span>
              <span className="font-mono-nums font-bold text-[#0A1628]">
                {formatCoins(fin.estimatedMarketValue)}
              </span>
            </div>
            <div className="flex justify-between border-t border-amber-200 pt-1">
              <span className="font-semibold text-slate-700">Bénéfice net estimé</span>
              <span
                className={`font-mono-nums font-bold ${
                  fin.projectedNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {fin.projectedNetProfit >= 0 ? '+' : ''}
                {formatCoins(fin.projectedNetProfit)} ({fin.projectedRoiPct}% ROI)
              </span>
            </div>
          </div>

          {/* Confirm & Cancel */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancelPlacement}
              className="flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-3 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
              <span>Annuler</span>
            </button>

            <button
              type="button"
              disabled={!canStart}
              onClick={() => onStartConstruction(plot.id)}
              className="flex-1 flex min-h-[42px] items-center justify-between rounded-xl bg-[#D4AF37] hover:bg-[#F5C451] disabled:bg-slate-200 disabled:text-slate-400 px-3.5 text-xs font-bold text-[#081221] shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-1.5">
                <Hammer className="h-4 w-4" />
                <span>Lancer chantier</span>
              </span>
              <span className="font-mono-nums">{formatCoins(fin.stage1Cost)}</span>
            </button>
          </div>

          {!confirmSellLand ? (
            <button
              type="button"
              onClick={() => setConfirmSellLand(true)}
              className="flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-[11px] font-medium text-slate-600 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Revendre le terrain nu (+{formatCoins(landResale)})</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmSellLand(false);
                  onSellEmptyLand(plot.id);
                }}
                className="flex-1 min-h-[34px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirmer vente (+{formatCoins(landResale)})
              </button>
              <button
                type="button"
                onClick={() => setConfirmSellLand(false)}
                className="px-3 min-h-[34px] rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Garder
              </button>
            </div>
          )}
        </div>
      </aside>
    );
  }

  if (!project) return null;

  const cat = PROPERTY_BY_TYPE[project.type];
  const currentAppraisal = computeEstimatedValueForProject(
    project,
    marketTrend,
    companyEffects,
    reputation,
    urbanEventId,
    districtStats,
  );
  const totalProjectedInvested = project.landPaid + project.totalBudget;
  const stage2Remaining = Math.max(0, project.totalBudget - project.paidBudget);
  const boostCost = Math.max(500, Math.round(cat.baseConstructionCost * 0.08));

  // CASE C: Under Construction
  if (project.status === 'constructing') {
    const waitingForStage2 = !project.stage2Funded && project.progress >= 49.5;
    const canAffordStage2 = balance >= stage2Remaining;
    const canAffordBoost = balance >= boostCost;
    const activeStage = getConstructionStageInfo(project.progress);
    const refundAmount = Math.round(project.paidBudget * 0.65);

    return (
      <aside className="fixed top-20 right-3 sm:right-4 z-20 w-[min(360px,calc(100vw-24px))] max-h-[calc(100vh-165px)] flex flex-col rounded-2xl border border-[#D4AF37]/50 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between bg-[#0A1628] text-white px-4 py-3 shrink-0">
          <div>
            <div className="text-[11px] text-amber-300 font-semibold">
              Étape {activeStage.index}/5 · {activeStage.label}
            </div>
            <h2 className="font-display text-base font-bold">
              {cat.name} ({project.customization.floors} étages)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmCancelBuild(false);
              onClose();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Fermer l’inspecteur chantier"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto digivora-scroll">
          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                {waitingForStage2 ? 'Pause : Phase 2 requise (50%)' : activeStage.label}
              </span>
              <span className="font-mono-nums font-bold text-[#B8860B]">
                {Math.round(project.progress)}%
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1">
              {CONSTRUCTION_STAGES.map((st) => {
                const done = project.progress >= st.maxProgress;
                const current =
                  project.progress >= st.minProgress && project.progress < st.maxProgress;
                return (
                  <div key={st.stage} className="space-y-1">
                    <div
                      className={`h-2 rounded-full ${
                        done
                          ? 'bg-emerald-500'
                          : current
                            ? waitingForStage2
                              ? 'bg-amber-500'
                              : 'bg-[#D4AF37]'
                            : 'bg-slate-200'
                      }`}
                    />
                    <div
                      className={`text-[9px] truncate font-semibold text-center ${
                        done
                          ? 'text-emerald-700'
                          : current
                            ? 'text-[#0A1628]'
                            : 'text-slate-400'
                      }`}
                    >
                      {st.label.split(' ')[0]}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono-nums pt-0.5">
              <span>Payé : {formatCoins(project.paidBudget)}</span>
              <span>Budget : {formatCoins(project.totalBudget)}</span>
            </div>
          </div>

          {!project.stage2Funded && (
            <button
              type="button"
              disabled={!canAffordStage2}
              onClick={() => onFundStage2(project.id)}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl bg-[#D4AF37] hover:bg-[#F5C451] disabled:bg-slate-200 disabled:text-slate-400 px-4 text-xs font-bold text-[#081221] shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Libérer les fonds Phase 2</span>
              <span className="font-mono-nums">{formatCoins(stage2Remaining)}</span>
            </button>
          )}

          {!project.speedBoosted && (
            <button
              type="button"
              disabled={!canAffordBoost}
              onClick={() => onSpeedBoost(project.id)}
              className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-slate-200 bg-white hover:border-[#D4AF37] disabled:bg-slate-100 disabled:text-slate-400 px-3.5 text-xs font-bold text-[#0A1628] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-[#B8860B]" />
                <span>Équipe Express (Vitesse ×2.5)</span>
              </span>
              <span className="font-mono-nums text-[#B8860B]">{formatCoins(boostCost)}</span>
            </button>
          )}

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
            <span className="font-medium text-slate-600">Orienter le bâtiment</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onRotateProject(project.id, -1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                aria-label="Pivoter à gauche"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRotateProject(project.id, 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                aria-label="Pivoter à droite"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {!confirmCancelBuild ? (
            <button
              type="button"
              onClick={() => setConfirmCancelBuild(true)}
              className="flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Annuler le chantier</span>
            </button>
          ) : (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 space-y-2">
              <div className="text-[11px] font-semibold text-rose-800">
                Démolir le chantier et récupérer 65% des fonds ({formatCoins(refundAmount)} Coins) ?
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmCancelBuild(false);
                    onCancelConstruction(project.id);
                  }}
                  className="flex-1 min-h-[34px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Confirmer (+{formatCoins(refundAmount)})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancelBuild(false)}
                  className="px-3 min-h-[34px] rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Garder
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    );
  }

  // CASE D & E: Completed or Listed Property
  const projectedProfit = currentAppraisal - totalProjectedInvested;
  const projectedRoi =
    totalProjectedInvested > 0
      ? Math.round((projectedProfit / totalProjectedInvested) * 100)
      : 0;
  const askingForStrategy =
    Math.round((currentAppraisal * LISTING_STRATEGIES[listingStrategy].askMult) / 100) * 100;

  return (
    <aside className="fixed top-20 right-3 sm:right-4 z-20 w-[min(370px,calc(100vw-24px))] max-h-[calc(100vh-145px)] flex flex-col rounded-2xl border border-[#D4AF37]/55 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden">
      <div className="flex items-start justify-between bg-[#0A1628] text-white px-4 py-3 shrink-0">
        <div>
          <div className="text-[11px] font-semibold text-[#F5C451]">
            {project.status === 'listed' ? 'En vente sur le marché' : 'Construction terminée'} · {plot.district}
          </div>
          <h2 className="font-display text-base font-bold">
            {cat.name} · {project.customization.floors} étages
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Fermer la fiche bien"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3.5 space-y-3 overflow-y-auto digivora-scroll">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="text-[11px] text-slate-500">Coût total investi</div>
            <div className="font-mono-nums text-sm font-bold text-[#0A1628]">
              {formatCoins(totalProjectedInvested)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="text-[11px] text-slate-500">Estimation marché</div>
            <div className="font-mono-nums text-sm font-bold text-emerald-600">
              {formatCoins(currentAppraisal)}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 text-slate-600 font-medium">
            <TrendingUp className="h-3.5 w-3.5 text-sky-600" />
            <span>{MARKET_TRENDS[marketTrend].label}</span>
          </span>
          <span className="font-mono-nums font-bold text-emerald-700">
            Est. {projectedProfit >= 0 ? '+' : ''}
            {formatCoins(projectedProfit)} ({projectedRoi}%)
          </span>
        </div>

        {project.status === 'completed' && (
          <>
            <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Finitions & Orientation</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onRotateProject(project.id, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    aria-label="Pivoter à gauche"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRotateProject(project.id, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    aria-label="Pivoter à droite"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {(Object.keys(COLOR_THEMES) as ColorThemeId[]).map((cid) => {
                  const active = project.customization.colorTheme === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onRefurbishProject(project.id, { colorTheme: cid })}
                      title={`Repeindre ${COLOR_THEMES[cid].label}`}
                      className={`h-6 w-6 rounded-full border-2 cursor-pointer flex items-center justify-center ${
                        active ? 'border-[#0A1628] ring-2 ring-[#D4AF37]' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: COLOR_THEMES[cid].swatchCss }}
                    >
                      {active && <Check className="h-3 w-3 text-[#0A1628]" />}
                    </button>
                  );
                })}
              </div>

              {project.customization.finishTier !== 'luxury' && (
                <button
                  type="button"
                  onClick={() =>
                    onRefurbishProject(project.id, {
                      finishTier:
                        project.customization.finishTier === 'standard' ? 'executive' : 'luxury',
                    })
                  }
                  className="flex min-h-[36px] w-full items-center justify-between rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 text-xs font-bold text-[#0A1628] cursor-pointer"
                >
                  <span>
                    Améliorer vers{' '}
                    {project.customization.finishTier === 'standard' ? 'Exécutif' : 'Luxe Signature'}
                  </span>
                  <span className="font-mono-nums text-[#B8860B]">
                    +{formatCoins(Math.round(cat.baseConstructionCost * 0.18))}
                  </span>
                </button>
              )}
            </div>

            <div className="rounded-xl border border-[#D4AF37]/40 bg-white p-3 space-y-2.5">
              <div className="text-xs font-bold text-[#0A1628] flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-[#B8860B]" />
                <span>Stratégie de mise en vente</span>
              </div>
              <div className="space-y-1.5">
                {(Object.keys(LISTING_STRATEGIES) as ListingStrategy[]).map((sid) => {
                  const strat = LISTING_STRATEGIES[sid];
                  const active = listingStrategy === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setListingStrategy(sid)}
                      className={`w-full rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#0A1628] text-white'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{strat.label}</span>
                        <span className="font-mono-nums text-[#F5C451]">
                          {formatCoins(
                            Math.round((currentAppraisal * strat.askMult) / 100) * 100,
                          )}
                        </span>
                      </div>
                      <div
                        className={`text-[10px] mt-0.5 ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {strat.description}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onListProperty(project.id, listingStrategy)}
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl bg-[#D4AF37] hover:bg-[#F5C451] px-4 text-xs font-bold text-[#081221] shadow-sm cursor-pointer"
              >
                <span>Mettre le bien en vente</span>
                <span className="font-mono-nums">{formatCoins(askingForStrategy)}</span>
              </button>
            </div>
          </>
        )}

        {project.status === 'listed' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs px-0.5">
              <span className="font-bold text-[#0A1628]">
                Prix affiché :{' '}
                <span className="font-mono-nums text-[#B8860B]">
                  {formatCoins(project.askingPrice)}
                </span>
              </span>
              <span className="text-[11px] text-slate-500">
                {LISTING_STRATEGIES[project.listingStrategy].label}
              </span>
            </div>

            {project.offers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center space-y-1">
                <Clock className="h-5 w-5 text-amber-500 mx-auto" />
                <div className="text-xs font-bold text-slate-700">Recherche d’acheteurs…</div>
                <p className="text-[11px] text-slate-500">
                  Des investisseurs virtuels étudient votre bien. Leurs offres apparaîtront sous peu.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {project.offers.map((offer) => {
                  const netProfit = offer.offerPrice - totalProjectedInvested;
                  const roi =
                    totalProjectedInvested > 0
                      ? Math.round((netProfit / totalProjectedInvested) * 100)
                      : 0;
                  const secsLeft = Math.max(0, Math.ceil((offer.expiresAt - Date.now()) / 1000));
                  const isNegOpen = negotiateOfferId === offer.id;
                  const minCounter = offer.offerPrice + 100;
                  const maxCounter = Math.round((offer.offerPrice * 1.28) / 100) * 100;

                  return (
                    <div
                      key={offer.id}
                      className="rounded-xl border border-[#D4AF37]/60 bg-white p-3 shadow-sm space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A1628]">
                            <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                            <span>{offer.buyerName}</span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {offer.buyerProfile} · Essais : {offer.counterAttempts}/2
                          </div>
                          {offer.lastBuyerNote && (
                            <div className="mt-1 text-[11px] font-medium text-sky-700">
                              « {offer.lastBuyerNote} »
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="font-mono-nums text-sm font-extrabold text-[#B8860B]">
                            {formatCoins(offer.offerPrice)}
                          </div>
                          <div
                            className={`font-mono-nums text-[10px] font-bold ${
                              netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {netProfit >= 0 ? '+' : ''}
                            {formatCoins(netProfit)} ({roi}% ROI)
                          </div>
                        </div>
                      </div>

                      {isNegOpen && (
                        <div className="rounded-lg border border-amber-300 bg-amber-50/50 p-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-slate-700">Contre-offre :</span>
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
                            className="w-full accent-[#D4AF37] cursor-pointer h-1.5"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setCounterDraft(Math.round((offer.offerPrice * 1.05) / 100) * 100)
                              }
                              className="rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold cursor-pointer"
                            >
                              +5%
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setCounterDraft(Math.round((offer.offerPrice * 1.1) / 100) * 100)
                              }
                              className="rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold cursor-pointer"
                            >
                              +10%
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onNegotiateOffer(project.id, offer.id, counterDraft);
                                setNegotiateOfferId(null);
                              }}
                              className="ml-auto rounded-lg bg-[#0A1628] px-2.5 py-1 text-[11px] font-bold text-[#F5C451] cursor-pointer"
                            >
                              Proposer
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onAcceptOffer(project.id, offer.id)}
                          className="flex-1 min-h-[36px] flex items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2 text-white text-xs font-bold cursor-pointer"
                        >
                          <Coins className="h-3.5 w-3.5" />
                          <span>Vendre</span>
                        </button>
                        {offer.counterAttempts < 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isNegOpen) {
                                setNegotiateOfferId(null);
                              } else {
                                setNegotiateOfferId(offer.id);
                                setCounterDraft(Math.round((offer.offerPrice * 1.07) / 100) * 100);
                              }
                            }}
                            className="min-h-[36px] flex items-center gap-1 rounded-lg border border-amber-400 bg-amber-50 hover:bg-amber-100 px-2.5 text-xs font-bold text-[#0A1628] cursor-pointer"
                          >
                            <MessageSquare className="h-3.5 w-3.5 text-[#B8860B]" />
                            <span>Négocier</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRejectOffer(project.id, offer.id)}
                          className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-slate-600 cursor-pointer"
                        >
                          Refuser ({secsLeft}s)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => onDelistProperty(project.id)}
              className="flex min-h-[38px] w-full items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Retirer de la vente
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
