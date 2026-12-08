import {
  ACHIEVEMENTS,
  BUYER_PROFILES,
  CITY_PLOTS,
  COLOR_THEMES,
  COMPANY_UPGRADES,
  CONSTRUCTION_STAGES,
  DAILY_MISSIONS,
  DISTRICTS,
  DISTRICT_CENTERS,
  EMPLOYEE_CANDIDATES,
  FACADE_STYLES,
  FINISH_TIERS,
  GRID_SNAP_STEP,
  LISTING_STRATEGIES,
  MARKET_TRENDS,
  MISSIONS,
  PLOT_BY_ID,
  PLOT_SAFE_HALF_EXTENT,
  PROPERTY_BY_TYPE,
  REPUTATION_TIERS,
  URBAN_EVENTS,
  WORLD_TO_METERS,
  ZONE_INFO,
  getXpForNextLevel,
} from '../data/catalog';
import {
  BuyerOffer,
  CompanyUpgradeId,
  CompletedSaleRecord,
  ConstructionStage,
  DailyMissionDefinition,
  DistrictDynamicStats,
  DistrictId,
  MarketTrendId,
  MissionDefinition,
  PlotDefinition,
  PropertyCustomization,
  PropertyProject,
  PropertyType,
  SaveState,
  UrbanEventId,
} from '../types/game';

export interface CompanyEffects {
  maxConcurrentProjects: number;
  buildSpeedMultiplier: number;
  materialDiscountPct: number;
  valueBonusPct: number;
  reputationMultiplier: number;
  negotiationSuccessBonus: number;
  offerIntervalMult: number;
  buyerBudgetBoostPct: number;
  cyclePayrollCost: number;
  cycleMaintenanceCost: number;
}

export interface ProjectFinancials {
  materialsCost: number;
  laborCost: number;
  constructionBudget: number;
  stage1Cost: number;
  stage2Cost: number;
  buildDurationSeconds: number;
  estimatedMarketValue: number;
  zoneSynergyActive: boolean;
  zoneSynergyPct: number;
  totalProjectedInvestment: number;
  projectedNetProfit: number;
  projectedRoiPct: number;
  finishUpcharge: number;
}

export interface BuildingFootprintInfo {
  localW: number;
  localD: number;
  worldHalfW: number;
  worldHalfD: number;
  widthMeters: number;
  depthMeters: number;
  heightMeters: number;
}

export interface PlacementValidationResult {
  valid: boolean;
  reason: string | null;
  footprint: BuildingFootprintInfo;
  maxOffsetX: number;
  maxOffsetZ: number;
}

export function snapToPlotGrid(value: number): number {
  const snapped = Math.round(value / GRID_SNAP_STEP) * GRID_SNAP_STEP;
  return Math.abs(snapped) < 0.001 ? 0 : Number(snapped.toFixed(3));
}

export function computeBuildingFootprint(
  type: PropertyType,
  custom: PropertyCustomization,
  plotFacingAngle = 0,
): BuildingFootprintInfo {
  const cat = PROPERTY_BY_TYPE[type];
  const localW = cat.baseFootprintW * custom.widthScale;
  const localD = cat.baseFootprintD * custom.depthScale;

  const totalAngle = plotFacingAngle + custom.rotationSteps * (Math.PI / 2);
  const cosA = Math.abs(Math.cos(totalAngle));
  const sinA = Math.abs(Math.sin(totalAngle));

  const worldW = localW * cosA + localD * sinA;
  const worldD = localW * sinA + localD * cosA;

  const floors = Math.max(cat.minFloors, Math.min(cat.maxFloors, custom.floors));
  const heightMeters = Math.round(floors * 3.4 * custom.heightScale * 10) / 10;

  return {
    localW,
    localD,
    worldHalfW: worldW / 2,
    worldHalfD: worldD / 2,
    widthMeters: Math.round(localW * WORLD_TO_METERS * 10) / 10,
    depthMeters: Math.round(localD * WORLD_TO_METERS * 10) / 10,
    heightMeters,
  };
}

export function validateBuildingPlacement(
  plot: PlotDefinition,
  type: PropertyType,
  custom: PropertyCustomization,
): PlacementValidationResult {
  const footprint = computeBuildingFootprint(type, custom, plot.facingAngle);
  const maxOffsetX = Math.max(0, PLOT_SAFE_HALF_EXTENT - footprint.worldHalfW);
  const maxOffsetZ = Math.max(0, PLOT_SAFE_HALF_EXTENT - footprint.worldHalfD);

  if (footprint.worldHalfW > PLOT_SAFE_HALF_EXTENT || footprint.worldHalfD > PLOT_SAFE_HALF_EXTENT) {
    return {
      valid: false,
      reason: 'Dimensions supérieures à la taille du terrain.',
      footprint,
      maxOffsetX,
      maxOffsetZ,
    };
  }

  const eps = 0.02;
  if (Math.abs(custom.offsetX) > maxOffsetX + eps || Math.abs(custom.offsetZ) > maxOffsetZ + eps) {
    return {
      valid: false,
      reason: 'Le bâtiment dépasse la bordure. Recentrez-le.',
      footprint,
      maxOffsetX,
      maxOffsetZ,
    };
  }

  return {
    valid: true,
    reason: null,
    footprint,
    maxOffsetX,
    maxOffsetZ,
  };
}

export function clampOffsetsToPlot(
  plot: PlotDefinition,
  type: PropertyType,
  custom: PropertyCustomization,
  desiredX: number,
  desiredZ: number,
): { offsetX: number; offsetZ: number } {
  const footprint = computeBuildingFootprint(type, custom, plot.facingAngle);
  const maxOffsetX = Math.max(0, PLOT_SAFE_HALF_EXTENT - footprint.worldHalfW);
  const maxOffsetZ = Math.max(0, PLOT_SAFE_HALF_EXTENT - footprint.worldHalfD);

  let sx = snapToPlotGrid(desiredX);
  let sz = snapToPlotGrid(desiredZ);

  if (Math.abs(sx) > maxOffsetX + 0.01) {
    const signX = sx >= 0 ? 1 : -1;
    sx = signX * Math.floor((maxOffsetX + 0.005) / GRID_SNAP_STEP) * GRID_SNAP_STEP;
  }
  if (Math.abs(sz) > maxOffsetZ + 0.01) {
    const signZ = sz >= 0 ? 1 : -1;
    sz = signZ * Math.floor((maxOffsetZ + 0.005) / GRID_SNAP_STEP) * GRID_SNAP_STEP;
  }

  return {
    offsetX: Number(sx.toFixed(3)),
    offsetZ: Number(sz.toFixed(3)),
  };
}

export function getConstructionStageInfo(progress: number): {
  stage: ConstructionStage;
  index: number;
  label: string;
} {
  for (let i = CONSTRUCTION_STAGES.length - 1; i >= 0; i--) {
    if (progress >= CONSTRUCTION_STAGES[i].minProgress) {
      return CONSTRUCTION_STAGES[i];
    }
  }
  return CONSTRUCTION_STAGES[0];
}

export function getReputationTier(reputation: number): {
  title: string;
  buyerBudgetBonusPct: number;
  nextTierMinRep: number | null;
} {
  let active = REPUTATION_TIERS[0];
  let nextMin: number | null = null;

  for (let i = 0; i < REPUTATION_TIERS.length; i++) {
    if (reputation >= REPUTATION_TIERS[i].minRep) {
      active = REPUTATION_TIERS[i];
      nextMin = REPUTATION_TIERS[i + 1] ? REPUTATION_TIERS[i + 1].minRep : null;
    }
  }

  return {
    title: active.title,
    buyerBudgetBonusPct: active.buyerBudgetBonusPct,
    nextTierMinRep: nextMin,
  };
}

export function computeCompanyEffects(state: Pick<SaveState, 'employees' | 'companyUpgrades' | 'ownedPlotIds' | 'projects'>): CompanyEffects {
  let workerSpeedBonus = 0;
  let engineerDiscount = 0;
  let engineerSlots = 0;
  let architectValueBonus = 0;
  let architectRepBonus = 0;
  let commercialNegBonus = 0;
  let commercialCount = 0;
  let commercialBudgetBoost = 0;
  let cyclePayrollCost = 0;

  for (const emp of state.employees) {
    cyclePayrollCost += emp.salaryPerCycle;
    const isSenior = emp.templateId.endsWith('_2');
    if (emp.role === 'worker') {
      workerSpeedBonus += isSenior ? 0.24 : 0.18;
    } else if (emp.role === 'engineer') {
      engineerDiscount += isSenior ? 0.10 : 0.07;
      engineerSlots += 1;
    } else if (emp.role === 'architect') {
      architectValueBonus += isSenior ? 0.10 : 0.06;
      architectRepBonus += isSenior ? 0.25 : 0.15;
    } else if (emp.role === 'commercial') {
      commercialCount += 1;
      commercialNegBonus += isSenior ? 0.18 : 0.12;
      commercialBudgetBoost += isSenior ? 0.04 : 0.01;
    }
  }

  const logisticsLv = state.companyUpgrades.logistics_fleet || 0;
  const materialsLv = state.companyUpgrades.bulk_materials || 0;
  const slotsLv = state.companyUpgrades.concurrent_slots || 0;
  const qualityLv = state.companyUpgrades.quality_iso || 0;

  return {
    maxConcurrentProjects: 1 + engineerSlots + slotsLv,
    buildSpeedMultiplier: 1 + workerSpeedBonus + logisticsLv * 0.20,
    materialDiscountPct: Math.min(0.45, engineerDiscount + materialsLv * 0.06),
    valueBonusPct: architectValueBonus + qualityLv * 0.06,
    reputationMultiplier: 1 + architectRepBonus + qualityLv * 0.15,
    negotiationSuccessBonus: Math.min(0.35, commercialNegBonus),
    offerIntervalMult: Math.max(0.55, 1 - commercialCount * 0.14),
    buyerBudgetBoostPct: commercialBudgetBoost,
    cyclePayrollCost,
    cycleMaintenanceCost: state.ownedPlotIds.length * 60 + state.projects.length * 90,
  };
}

export function getUpgradeCost(upgradeId: CompanyUpgradeId, currentLevel: number): number {
  const def = COMPANY_UPGRADES[upgradeId];
  return Math.round((def.baseCost * Math.pow(def.costMultiplier, currentLevel)) / 100) * 100;
}

export function isPlotUnlocked(
  plot: PlotDefinition,
  state: Pick<SaveState, 'level' | 'reputation' | 'ownedPlotIds' | 'projects'>,
): boolean {
  if (state.ownedPlotIds.includes(plot.id)) return true;
  if (state.projects.some((p) => p.plotId === plot.id)) return true;
  return state.level >= plot.unlockLevel && state.reputation >= plot.unlockReputation;
}

export function getPlotProximityBonusPct(
  plot: PlotDefinition,
  projects: PropertyProject[],
): number {
  let bonus = 0;
  for (const p of projects) {
    if (p.plotId === plot.id || p.status === 'constructing') continue;
    const pPlot = PLOT_BY_ID[p.plotId];
    if (!pPlot) continue;
    const dist = Math.hypot(pPlot.worldX - plot.worldX, pPlot.worldZ - plot.worldZ);
    if (dist > 14.5) continue;
    const falloff = 1 - dist / 14.5;
    const tierWeight =
      p.customization.finishTier === 'luxury'
        ? 14
        : p.customization.finishTier === 'executive'
          ? 9
          : 5;
    const commercialWeight =
      p.type === 'shopping_center' || p.type === 'hotel' || p.type === 'office' ? 5 : 1;
    bonus += (tierWeight + commercialWeight) * falloff;
  }
  return Math.min(35, Math.round(bonus));
}

export function computeDynamicPlotPrice(
  plot: PlotDefinition,
  projects: PropertyProject[],
  salesHistory: CompletedSaleRecord[],
  urbanEventId?: UrbanEventId | null,
): number {
  let districtActivity = 0;
  for (const p of projects) {
    const pPlot = PLOT_BY_ID[p.plotId];
    if (pPlot && pPlot.districtId === plot.districtId && p.status !== 'constructing') {
      districtActivity += p.customization.finishTier === 'luxury' ? 1.6 : 1.0;
    }
  }
  for (const s of salesHistory) {
    const sPlot = PLOT_BY_ID[s.plotId];
    if (sPlot && sPlot.districtId === plot.districtId) {
      districtActivity += 1.0;
    }
  }

  const proximityPct = getPlotProximityBonusPct(plot, projects);
  const eventInfo = urbanEventId ? URBAN_EVENTS[urbanEventId] : null;
  const eventLandMult = eventInfo
    ? 1 +
      eventInfo.landValueBoostPct / 100 +
      (eventInfo.affectedDistrictId === plot.districtId ? 0.05 : 0)
    : 1;

  const growthMult = Math.min(1.65, 1 + districtActivity * 0.045) * (1 + proximityPct / 100) * eventLandMult;
  return Math.round((plot.landPrice * growthMult) / 100) * 100;
}

const PROPERTY_POP_WEIGHT: Record<PropertyType, number> = {
  house: 16,
  duplex: 32,
  villa: 24,
  apartment: 95,
  office: 115,
  shopping_center: 145,
  hotel: 185,
};

export function computeCityDistrictStats(
  state: Pick<SaveState, 'ownedPlotIds' | 'projects' | 'salesHistory' | 'urbanEventId'>,
): Record<DistrictId, DistrictDynamicStats> {
  const ownedSet = new Set(state.ownedPlotIds);
  const districtIds = Object.keys(DISTRICTS) as DistrictId[];
  const result = {} as Record<DistrictId, DistrictDynamicStats>;
  const eventInfo = state.urbanEventId ? URBAN_EVENTS[state.urbanEventId] : null;

  for (const did of districtIds) {
    const def = DISTRICTS[did];
    const center = DISTRICT_CENTERS[did];
    const plotsInDistrict = CITY_PLOTS.filter((p) => p.districtId === did);

    let ownedCount = 0;
    let builtCount = 0;
    let soldCount = 0;
    let pop = center.basePopulation;
    let devPoints = 0;
    let activity = def.zoneType === 'commercial' ? 35 : def.zoneType === 'touristic' ? 25 : 18;
    let totalDynPrice = 0;
    let totalBasePrice = 0;

    for (const plot of plotsInDistrict) {
      if (ownedSet.has(plot.id)) {
        ownedCount += 1;
        devPoints += 8;
      }
      totalBasePrice += plot.landPrice;
      totalDynPrice += computeDynamicPlotPrice(
        plot,
        state.projects,
        state.salesHistory,
        state.urbanEventId,
      );
    }

    for (const p of state.projects) {
      const pPlot = PLOT_BY_ID[p.plotId];
      if (!pPlot || pPlot.districtId !== did) continue;
      if (p.status === 'constructing') {
        devPoints += 6;
        pop += Math.round(PROPERTY_POP_WEIGHT[p.type] * 0.2);
      } else {
        builtCount += 1;
        const finishMult =
          p.customization.finishTier === 'luxury'
            ? 1.45
            : p.customization.finishTier === 'executive'
              ? 1.2
              : 1;
        pop += Math.round(PROPERTY_POP_WEIGHT[p.type] * finishMult);
        devPoints += p.customization.finishTier === 'luxury' ? 22 : p.customization.finishTier === 'executive' ? 16 : 12;
        activity += p.type === 'shopping_center' || p.type === 'office' ? 18 : 10;
      }
    }

    for (const s of state.salesHistory) {
      const sPlot = PLOT_BY_ID[s.plotId];
      if (!sPlot || sPlot.districtId !== did) continue;
      soldCount += 1;
      pop += Math.round(PROPERTY_POP_WEIGHT[s.propertyType] * 0.55);
      devPoints += 14;
      activity += s.propertyType === 'shopping_center' || s.propertyType === 'office' ? 12 : 7;
    }

    if (eventInfo && eventInfo.affectedDistrictId === did) {
      activity += 20;
      pop = Math.round(pop * 1.12);
    }

    const developmentProgressPct = Math.min(100, Math.round(devPoints));
    const developmentLevel =
      devPoints >= 85 ? 5 : devPoints >= 60 ? 4 : devPoints >= 38 ? 3 : devPoints >= 18 ? 2 : 1;
    const landValueMultiplier =
      totalBasePrice > 0 ? Number((totalDynPrice / totalBasePrice).toFixed(2)) : 1;
    const avgPlotPrice =
      plotsInDistrict.length > 0 ? Math.round(totalDynPrice / plotsInDistrict.length / 100) * 100 : 0;

    result[did] = {
      districtId: did,
      name: def.name,
      zoneType: def.zoneType,
      population: pop,
      developmentLevel,
      developmentProgressPct,
      landValueMultiplier,
      activityScore: Math.min(100, Math.round(activity)),
      builtCount,
      soldCount,
      ownedCount,
      totalPlots: plotsInDistrict.length,
      avgPlotPrice,
    };
  }

  return result;
}

export function computeCustomizationMultipliers(
  type: PropertyType,
  customization: PropertyCustomization,
): {
  costMult: number;
  valueMult: number;
  durationMult: number;
} {
  const cat = PROPERTY_BY_TYPE[type];
  const width = customization.widthScale;
  const depth = customization.depthScale;
  const floorsRatio = customization.floors / Math.max(1, cat.defaultFloors);
  const height = customization.heightScale;

  const color = COLOR_THEMES[customization.colorTheme];
  const facade = FACADE_STYLES[customization.facadeStyle];
  const finish = FINISH_TIERS[customization.finishTier];

  const footprintAreaMult = Math.pow(width * depth, 0.56);
  const verticalMult = Math.pow(floorsRatio, 0.72) * (0.65 + height * 0.35);
  const sizeCostMult = footprintAreaMult * verticalMult;
  const sizeValueMult =
    Math.pow(width * depth, 0.52) * Math.pow(floorsRatio, 0.76) * (0.62 + height * 0.42);
  const colorValueMult = 1 + color.valueBonusPct / 100;

  return {
    costMult: sizeCostMult * facade.costMult * finish.costMult,
    valueMult: sizeValueMult * facade.valueMult * finish.valueMult * colorValueMult,
    durationMult: 0.72 + floorsRatio * 0.25 + height * 0.14 + (finish.costMult - 1) * 0.35,
  };
}

export function computeProjectFinancials(
  type: PropertyType,
  customization: PropertyCustomization,
  plot: PlotDefinition,
  marketTrend: MarketTrendId,
  companyEffects?: CompanyEffects,
  reputation = 0,
  effectiveLandPrice?: number,
  urbanEventId?: UrbanEventId | null,
  districtStats?: Record<DistrictId, DistrictDynamicStats>,
): ProjectFinancials {
  const item = PROPERTY_BY_TYPE[type];
  const mults = computeCustomizationMultipliers(type, customization);
  const trendInfo = MARKET_TRENDS[marketTrend];
  const eventInfo = urbanEventId ? URBAN_EVENTS[urbanEventId] : null;
  const trendBoost =
    1 +
    (trendInfo.categoryBoosts[item.category] ?? 0) +
    (eventInfo ? (eventInfo.categoryBoosts[item.category] ?? 0) + eventInfo.propertyValueBoostPct / 100 : 0) +
    (eventInfo && eventInfo.affectedDistrictId === plot.districtId ? 0.06 : 0);

  const rawCost = item.baseConstructionCost * mults.costMult;
  const materialDiscount = Math.min(
    0.55,
    (companyEffects?.materialDiscountPct ?? 0) + (eventInfo ? eventInfo.materialDiscountPct : 0),
  );
  const materialsCost = Math.round((rawCost * 0.62 * (1 - materialDiscount)) / 50) * 50;
  const laborCost = Math.round((rawCost * 0.38) / 50) * 50;
  const constructionBudget = materialsCost + laborCost;

  const stage1Cost = Math.round(constructionBudget * 0.5);
  const stage2Cost = constructionBudget - stage1Cost;
  const speedMult = companyEffects?.buildSpeedMultiplier ?? 1;
  const buildDurationSeconds = Math.max(
    6,
    Math.round((item.baseBuildSeconds * mults.durationMult) / speedMult),
  );

  const zoneInfo = ZONE_INFO[plot.zoneType];
  const zoneSynergyActive = zoneInfo.synergyTypes.includes(type);
  const zoneSynergyPct = zoneSynergyActive ? zoneInfo.synergyBonusPct : 0;

  const repTier = getReputationTier(reputation);
  const qualityValueMult = 1 + (companyEffects?.valueBonusPct ?? 0);
  const repValueMult = 1 + repTier.buyerBudgetBonusPct / 100;
  const zoneMult = 1 + zoneSynergyPct / 100;
  const devLevel = districtStats ? districtStats[plot.districtId]?.developmentLevel ?? 1 : 1;
  const districtDevMult = 1 + (devLevel - 1) * 0.04;

  const estimatedMarketValue =
    Math.round(
      (item.baseMarketValue *
        mults.valueMult *
        plot.prestigeMultiplier *
        trendBoost *
        qualityValueMult *
        repValueMult *
        zoneMult *
        districtDevMult) /
        100,
    ) * 100;

  const landCostBasis = effectiveLandPrice ?? plot.landPrice;
  const totalProjectedInvestment = landCostBasis + constructionBudget;
  const projectedNetProfit = estimatedMarketValue - totalProjectedInvestment;
  const projectedRoiPct =
    totalProjectedInvestment > 0
      ? Math.round((projectedNetProfit / totalProjectedInvestment) * 100)
      : 0;

  return {
    materialsCost,
    laborCost,
    constructionBudget,
    stage1Cost,
    stage2Cost,
    buildDurationSeconds,
    estimatedMarketValue,
    zoneSynergyActive,
    zoneSynergyPct,
    totalProjectedInvestment,
    projectedNetProfit,
    projectedRoiPct,
    finishUpcharge: constructionBudget - item.baseConstructionCost,
  };
}

export function computeEstimatedValueForProject(
  project: PropertyProject,
  marketTrend: MarketTrendId,
  companyEffects?: CompanyEffects,
  reputation = 0,
  urbanEventId?: UrbanEventId | null,
  districtStats?: Record<DistrictId, DistrictDynamicStats>,
): number {
  const plot = PLOT_BY_ID[project.plotId];
  if (!plot) return project.totalBudget * 1.4;
  return computeProjectFinancials(
    project.type,
    project.customization,
    plot,
    marketTrend,
    companyEffects,
    reputation,
    project.landPaid,
    urbanEventId,
    districtStats,
  ).estimatedMarketValue;
}

export function generateBuyerOffer(
  project: PropertyProject,
  marketTrend: MarketTrendId,
  companyEffects?: CompanyEffects,
  reputation = 0,
  urbanEventId?: UrbanEventId | null,
  districtStats?: Record<DistrictId, DistrictDynamicStats>,
): BuyerOffer {
  const appraisal = computeEstimatedValueForProject(
    project,
    marketTrend,
    companyEffects,
    reputation,
    urbanEventId,
    districtStats,
  );
  const cat = PROPERTY_BY_TYPE[project.type];
  const strategy = LISTING_STRATEGIES[project.listingStrategy];

  // Prefer matching buyer profiles when available
  const matching = BUYER_PROFILES.filter((b) => b.preferredCategories.includes(cat.category));
  const pool = matching.length > 0 && Math.random() < 0.72 ? matching : BUYER_PROFILES;
  const buyer = pool[Math.floor(Math.random() * pool.length)];

  const styleMatchBonus =
    buyer.preferredStyle === project.customization.facadeStyle ? 1.03 : 1.0;
  const budgetBoost = 1 + (companyEffects?.buyerBudgetBoostPct ?? 0);

  const variance = 0.94 + Math.random() * 0.13;
  const strategyAdj =
    project.listingStrategy === 'quick'
      ? 0.94 + Math.random() * 0.05
      : project.listingStrategy === 'premium'
        ? 1.03 + Math.random() * 0.11
        : 0.97 + Math.random() * 0.09;

  const rawOffer =
    appraisal * strategyAdj * (0.5 + buyer.bias * 0.5) * variance * styleMatchBonus;
  const offerPrice = Math.max(
    Math.round(appraisal * 0.88),
    Math.round(rawOffer / 100) * 100,
  );
  const anchoredOffer =
    project.askingPrice > 0
      ? Math.round((offerPrice * 0.65 + project.askingPrice * strategy.askMult * 0.35) / 100) * 100
      : offerPrice;

  const finalOfferPrice = Math.max(offerPrice, anchoredOffer);
  const maxBudget =
    Math.round(
      (Math.max(finalOfferPrice * 1.06, appraisal * buyer.budgetMult * styleMatchBonus * budgetBoost)) /
        100,
    ) * 100;

  const now = Date.now();
  return {
    id: `offer_${now}_${Math.random().toString(36).slice(2, 6)}`,
    buyerName: buyer.name,
    buyerProfile: buyer.profile,
    maxBudget,
    preferredCategories: buyer.preferredCategories,
    preferredStyle: buyer.preferredStyle,
    offerPrice: finalOfferPrice,
    counterAttempts: 0,
    createdAt: now,
    expiresAt: now + 55000,
  };
}

export function evaluateCounterOffer(
  offer: BuyerOffer,
  counterPrice: number,
  companyEffects: CompanyEffects,
): {
  outcome: 'accepted' | 'countered' | 'rejected';
  nextOfferPrice: number;
  note: string;
} {
  const cleanCounter = Math.round(counterPrice / 100) * 100;
  if (cleanCounter <= offer.offerPrice) {
    return {
      outcome: 'accepted',
      nextOfferPrice: cleanCounter,
      note: `${offer.buyerName} a immédiatement accepté votre proposition.`,
    };
  }

  const ceiling = offer.maxBudget * (1 + companyEffects.negotiationSuccessBonus * 0.55);

  // Too greedy or out of budget patience
  if (cleanCounter > ceiling * 1.08 || offer.counterAttempts >= 2) {
    return {
      outcome: 'rejected',
      nextOfferPrice: offer.offerPrice,
      note: `${offer.buyerName} dépasse son budget maximum et se retire des négociations.`,
    };
  }

  // Within comfortable budget -> high chance to accept
  if (cleanCounter <= offer.maxBudget * 0.98) {
    return {
      outcome: 'accepted',
      nextOfferPrice: cleanCounter,
      note: `${offer.buyerName} accepte votre contre-offre à ${formatCoins(cleanCounter)} !`,
    };
  }

  // Between 98% and ceiling -> split the difference OR accept with commercial skill
  const acceptRoll = Math.random() < 0.45 + companyEffects.negotiationSuccessBonus;
  if (acceptRoll && cleanCounter <= ceiling) {
    return {
      outcome: 'accepted',
      nextOfferPrice: cleanCounter,
      note: `Votre négociation réussit ! ${offer.buyerName} valide ${formatCoins(cleanCounter)}.`,
    };
  }

  const midpoint =
    Math.round(((offer.offerPrice + Math.min(cleanCounter, offer.maxBudget)) * 0.52) / 100) * 100;
  const improved = Math.max(offer.offerPrice + 100, Math.min(cleanCounter, midpoint));

  return {
    outcome: 'countered',
    nextOfferPrice: improved,
    note: `${offer.buyerName} relève son offre à ${formatCoins(improved)} (offre révisée).`,
  };
}

export function applyXpAndLevelUp(
  currentLevel: number,
  currentXp: number,
  addedXp: number,
): { level: number; xp: number; leveledUp: boolean; levelsGained: number } {
  let level = currentLevel;
  let xp = currentXp + addedXp;
  let levelsGained = 0;

  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    levelsGained += 1;
  }

  return {
    level,
    xp,
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

export function getMissionProgress(
  mission: MissionDefinition,
  state: SaveState,
): { current: number; target: number; completed: boolean; claimed: boolean } {
  const claimed = state.claimedMissions.includes(mission.id);
  let current = 0;

  switch (mission.targetType) {
    case 'plots_owned':
      current = Math.max(state.ownedPlotIds.length, state.stats.propertiesSold > 0 ? 1 : 0);
      break;
    case 'properties_built':
      current = state.stats.propertiesCompleted;
      break;
    case 'properties_sold':
      current = state.stats.propertiesSold;
      break;
    case 'property_type_sold':
      current = state.salesHistory.filter(
        (s) => s.propertyType === mission.requiredPropertyType,
      ).length;
      break;
    case 'total_profit':
      current = Math.floor(state.stats.totalNetProfit);
      break;
    case 'luxury_built':
      current = state.projects.filter(
        (p) => p.status !== 'constructing' && p.customization.finishTier === 'luxury',
      ).length;
      if (state.unlockedAchievements.includes('ach_luxury_spec')) {
        current = Math.max(current, 1);
      }
      break;
    case 'employees_hired':
      current = state.employees.length;
      break;
    case 'reputation_points':
      current = state.reputation;
      break;
    case 'player_level':
      current = state.level;
      break;
  }

  return {
    current: Math.min(current, mission.targetValue),
    target: mission.targetValue,
    completed: current >= mission.targetValue,
    claimed,
  };
}

export function getDailyMissionProgress(
  dailyMission: DailyMissionDefinition,
  state: SaveState,
): { current: number; target: number; completed: boolean; claimed: boolean } {
  const claimed = state.daily.claimedIds.includes(dailyMission.id);
  const rawVal = state.daily[dailyMission.metric];
  return {
    current: Math.min(Math.floor(rawVal), dailyMission.targetValue),
    target: dailyMission.targetValue,
    completed: rawVal >= dailyMission.targetValue,
    claimed,
  };
}

export function evaluateNewAchievements(state: SaveState): string[] {
  const newlyUnlocked: string[] = [];
  const has = (id: string) => state.unlockedAchievements.includes(id);

  if (
    !has('ach_landowner') &&
    (state.ownedPlotIds.length >= 1 || state.stats.propertiesSold >= 1)
  ) {
    newlyUnlocked.push('ach_landowner');
  }
  if (!has('ach_first_flip') && state.stats.propertiesSold >= 1) {
    newlyUnlocked.push('ach_first_flip');
  }
  if (!has('ach_serial_dev') && state.stats.propertiesSold >= 5) {
    newlyUnlocked.push('ach_serial_dev');
  }
  if (!has('ach_team_builder') && state.employees.length >= 3) {
    newlyUnlocked.push('ach_team_builder');
  }
  if (!has('ach_profit_50k') && state.stats.totalNetProfit >= 50000) {
    newlyUnlocked.push('ach_profit_50k');
  }
  if (!has('ach_profit_250k') && state.stats.totalNetProfit >= 250000) {
    newlyUnlocked.push('ach_profit_250k');
  }
  if (!has('ach_portfolio_4') && state.ownedPlotIds.length >= 4) {
    newlyUnlocked.push('ach_portfolio_4');
  }
  if (
    !has('ach_luxury_spec') &&
    state.projects.some(
      (p) => p.status !== 'constructing' && p.customization.finishTier === 'luxury',
    )
  ) {
    newlyUnlocked.push('ach_luxury_spec');
  }
  if (
    !has('ach_commercial_deal') &&
    state.salesHistory.some(
      (s) => s.propertyType === 'office' || s.propertyType === 'shopping_center',
    )
  ) {
    newlyUnlocked.push('ach_commercial_deal');
  }
  if (
    !has('ach_hotel_crown') &&
    state.salesHistory.some((s) => s.propertyType === 'hotel')
  ) {
    newlyUnlocked.push('ach_hotel_crown');
  }
  if (!has('ach_million_sales') && state.stats.totalGrossSales >= 1_000_000) {
    newlyUnlocked.push('ach_million_sales');
  }

  return newlyUnlocked.filter((id) => ACHIEVEMENTS.some((a) => a.id === id));
}

export function countClaimableMissions(state: SaveState): number {
  let count = 0;
  for (const m of MISSIONS) {
    const prog = getMissionProgress(m, state);
    if (prog.completed && !prog.claimed) {
      count += 1;
    }
  }
  for (const dm of DAILY_MISSIONS) {
    const prog = getDailyMissionProgress(dm, state);
    if (prog.completed && !prog.claimed) {
      count += 1;
    }
  }
  return count;
}

export function formatCoins(value: number): string {
  const n = Math.round(value);
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(2)}M`;
  }
  return `${sign}${abs.toLocaleString('fr-FR')}`;
}

export function getCandidateByTemplate(templateId: string) {
  return EMPLOYEE_CANDIDATES.find((c) => c.templateId === templateId) ?? null;
}
