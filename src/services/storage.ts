import {
  ACHIEVEMENTS,
  COLOR_THEMES,
  COMPANY_UPGRADES,
  DAILY_MISSIONS,
  DEFAULT_CUSTOMIZATION,
  EMPLOYEE_CANDIDATES,
  FACADE_STYLES,
  FINISH_TIERS,
  LISTING_STRATEGIES,
  MARKET_TRENDS,
  MISSIONS,
  PLOT_BY_ID,
  PROPERTY_BY_TYPE,
  SAVE_VERSION,
  STARTING_CAPITAL,
  URBAN_EVENTS,
} from '../data/catalog';
import {
  BuyerOffer,
  ColorThemeId,
  CompanyUpgradeId,
  CompletedSaleRecord,
  DailyProgressState,
  EmployeeRole,
  FacadeStyleId,
  FinanceCategory,
  FinanceRecord,
  FinishTierId,
  GameSettings,
  GraphicsQuality,
  HiredEmployee,
  ListingStrategy,
  MarketTrendId,
  PropertyCustomization,
  PropertyProject,
  PropertyStatus,
  PropertyType,
  SaveState,
  UrbanEventId,
  WeatherSetting,
} from '../types/game';

const STORAGE_KEY = 'digivora_tycoon_save_v1';
const ENVELOPE_SCHEMA_VERSION = 3;
const MAX_SAFE_COINS = 1_000_000_000_000;

export interface SaveEnvelope {
  schemaVersion: number;
  checksum: string;
  updatedAt: number;
  data: SaveState;
}

const VALID_PROPERTY_TYPES = new Set<string>(Object.keys(PROPERTY_BY_TYPE));
const VALID_COLOR_THEMES = new Set<string>(Object.keys(COLOR_THEMES));
const VALID_FACADE_STYLES = new Set<string>(Object.keys(FACADE_STYLES));
const VALID_FINISH_TIERS = new Set<string>(Object.keys(FINISH_TIERS));
const VALID_STRATEGIES = new Set<string>(Object.keys(LISTING_STRATEGIES));
const VALID_TRENDS = new Set<string>(Object.keys(MARKET_TRENDS));
const VALID_URBAN_EVENTS = new Set<string>(Object.keys(URBAN_EVENTS));
const VALID_STATUSES = new Set<string>(['constructing', 'completed', 'listed']);
const VALID_MISSION_IDS = new Set<string>(MISSIONS.map((m) => m.id));
const VALID_DAILY_IDS = new Set<string>(DAILY_MISSIONS.map((d) => d.id));
const VALID_ACHIEVEMENT_IDS = new Set<string>(ACHIEVEMENTS.map((a) => a.id));
const VALID_LIGHT_MODES = new Set<GameSettings['daylightMode']>(['golden', 'midday', 'twilight']);
const VALID_WEATHER_MODES = new Set<WeatherSetting>(['auto', 'sunny', 'cloudy', 'rain', 'fog']);
const VALID_QUALITY_MODES = new Set<GraphicsQuality>(['low', 'medium', 'high']);
const VALID_ROLES = new Set<string>(['architect', 'worker', 'engineer', 'commercial']);
const VALID_FINANCE_CATS = new Set<string>([
  'terrain',
  'materiaux',
  'main_oeuvre',
  'entretien',
  'ameliorations',
  'vente',
  'mission',
]);

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createInitialDailyState(): DailyProgressState {
  return {
    dateKey: getTodayDateKey(),
    constructionsStarted: 0,
    propertiesSold: 0,
    profitEarned: 0,
    claimedIds: [],
  };
}

export function createInitialSaveState(): SaveState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    companyName: 'Digivora Immobilier',
    balance: STARTING_CAPITAL,
    level: 1,
    xp: 0,
    reputation: 0,
    ownedPlotIds: [],
    projects: [],
    salesHistory: [],
    employees: [],
    companyUpgrades: {
      logistics_fleet: 0,
      bulk_materials: 0,
      concurrent_slots: 0,
      quality_iso: 0,
    },
    financeSummary: {
      landSpent: 0,
      materialsSpent: 0,
      laborSpent: 0,
      maintenanceSpent: 0,
      upgradesSpent: 0,
      salesRevenue: 0,
      missionRevenue: 0,
    },
    financeLedger: [],
    lastPayrollAt: now,
    marketTrend: 'balanced',
    marketTrendUpdatedAt: now,
    urbanEventId: null,
    urbanEventUpdatedAt: now,
    claimedMissions: [],
    unlockedAchievements: [],
    daily: createInitialDailyState(),
    stats: {
      totalLandBought: 0,
      totalConstructionSpent: 0,
      totalGrossSales: 0,
      totalNetProfit: 0,
      propertiesCompleted: 0,
      propertiesSold: 0,
      bestFlipProfit: 0,
    },
    tutorialCompleted: false,
    audio: {
      musicEnabled: true,
      sfxEnabled: true,
      musicVolume: 0.35,
      sfxVolume: 0.65,
    },
    settings: {
      showFloatingBadges: true,
      daylightMode: 'golden',
      dayNightCycle: true,
      weatherMode: 'auto',
      graphicsQuality: 'medium',
    },
    lastSavedAt: now,
  };
}

export function refreshDailyIfNeeded(daily: DailyProgressState): DailyProgressState {
  const today = getTodayDateKey();
  if (daily.dateKey !== today) {
    return createInitialDailyState();
  }
  return daily;
}

function clampFinite(value: unknown, fallback: number, min = 0, max = MAX_SAFE_COINS): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function clampInt(value: unknown, fallback: number, min = 0, max = MAX_SAFE_COINS): number {
  return Math.floor(clampFinite(value, fallback, min, max));
}

function uniqueValidStrings(list: unknown, allowedSet: Set<string>): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (typeof item === 'string' && allowedSet.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function sanitizeCustomization(raw: unknown, propertyType?: PropertyType): PropertyCustomization {
  const defaultFloors = propertyType
    ? PROPERTY_BY_TYPE[propertyType].defaultFloors
    : DEFAULT_CUSTOMIZATION.floors;
  const minFloors = propertyType ? PROPERTY_BY_TYPE[propertyType].minFloors : 1;
  const maxFloors = propertyType ? PROPERTY_BY_TYPE[propertyType].maxFloors : 9;

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_CUSTOMIZATION, floors: defaultFloors };
  }
  const c = raw as Record<string, unknown>;
  const widthScale = clampFinite(c.widthScale, DEFAULT_CUSTOMIZATION.widthScale, 0.65, 1.15);
  const depthScale = clampFinite(c.depthScale, widthScale, 0.65, 1.15);
  const floors = clampInt(c.floors, defaultFloors, minFloors, maxFloors);
  const heightScale = clampFinite(c.heightScale, DEFAULT_CUSTOMIZATION.heightScale, 0.85, 1.4);
  const colorTheme =
    typeof c.colorTheme === 'string' && VALID_COLOR_THEMES.has(c.colorTheme)
      ? (c.colorTheme as ColorThemeId)
      : DEFAULT_CUSTOMIZATION.colorTheme;
  const facadeStyle =
    typeof c.facadeStyle === 'string' && VALID_FACADE_STYLES.has(c.facadeStyle)
      ? (c.facadeStyle as FacadeStyleId)
      : DEFAULT_CUSTOMIZATION.facadeStyle;
  const finishTier =
    typeof c.finishTier === 'string' && VALID_FINISH_TIERS.has(c.finishTier)
      ? (c.finishTier as FinishTierId)
      : DEFAULT_CUSTOMIZATION.finishTier;
  const rotationSteps =
    c.rotationSteps === 1 || c.rotationSteps === 2 || c.rotationSteps === 3
      ? c.rotationSteps
      : 0;
  const offsetX = clampFinite(c.offsetX, 0, -1.6, 1.6);
  const offsetZ = clampFinite(c.offsetZ, 0, -1.6, 1.6);

  return {
    widthScale: Number(widthScale.toFixed(2)),
    depthScale: Number(depthScale.toFixed(2)),
    floors,
    heightScale: Number(heightScale.toFixed(2)),
    colorTheme,
    facadeStyle,
    finishTier,
    rotationSteps,
    offsetX: Number(offsetX.toFixed(3)),
    offsetZ: Number(offsetZ.toFixed(3)),
  };
}

function sanitizeOffers(raw: unknown): BuyerOffer[] {
  if (!Array.isArray(raw)) return [];
  const out: BuyerOffer[] = [];
  for (const entry of raw.slice(0, 6)) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
    const o = entry as Record<string, unknown>;
    if (typeof o.id !== 'string' || typeof o.buyerName !== 'string') continue;
    const offerPrice = clampInt(o.offerPrice, 0, 100, MAX_SAFE_COINS);
    if (offerPrice <= 0) continue;
    out.push({
      id: o.id.slice(0, 64),
      buyerName: o.buyerName.slice(0, 64),
      buyerProfile: typeof o.buyerProfile === 'string' ? o.buyerProfile.slice(0, 80) : 'Acheteur',
      maxBudget: clampInt(o.maxBudget, Math.round(offerPrice * 1.12), offerPrice, MAX_SAFE_COINS),
      preferredCategories: Array.isArray(o.preferredCategories)
        ? (o.preferredCategories.slice(0, 4) as BuyerOffer['preferredCategories'])
        : ['Residential'],
      preferredStyle:
        typeof o.preferredStyle === 'string' && VALID_FACADE_STYLES.has(o.preferredStyle)
          ? (o.preferredStyle as FacadeStyleId)
          : undefined,
      offerPrice,
      counterAttempts: clampInt(o.counterAttempts, 0, 0, 5),
      lastBuyerNote: typeof o.lastBuyerNote === 'string' ? o.lastBuyerNote.slice(0, 120) : undefined,
      createdAt: clampInt(o.createdAt, Date.now()),
      expiresAt: clampInt(o.expiresAt, Date.now() + 45000),
    });
  }
  return out;
}

function sanitizeEmployees(raw: unknown): HiredEmployee[] {
  if (!Array.isArray(raw)) return [];
  const out: HiredEmployee[] = [];
  const validTemplates = new Set(EMPLOYEE_CANDIDATES.map((c) => c.templateId));
  const seenTemplateIds = new Set<string>();

  for (const entry of raw.slice(0, 16)) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
    const e = entry as Record<string, unknown>;
    if (typeof e.templateId !== 'string' || !validTemplates.has(e.templateId)) continue;
    if (seenTemplateIds.has(e.templateId)) continue;
    if (typeof e.role !== 'string' || !VALID_ROLES.has(e.role)) continue;

    seenTemplateIds.add(e.templateId);
    const candidate = EMPLOYEE_CANDIDATES.find((c) => c.templateId === e.templateId)!;
    out.push({
      id: typeof e.id === 'string' ? e.id.slice(0, 64) : `emp_${e.templateId}`,
      templateId: e.templateId,
      name: typeof e.name === 'string' ? e.name.slice(0, 48) : candidate.name,
      role: e.role as EmployeeRole,
      level: clampInt(e.level, 1, 1, 10),
      salaryPerCycle: clampInt(e.salaryPerCycle, candidate.salaryPerCycle, 50, 50000),
      hiredAt: clampInt(e.hiredAt, Date.now()),
    });
  }
  return out;
}

function sanitizeLedger(raw: unknown): FinanceRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: FinanceRecord[] = [];
  for (const entry of raw.slice(0, 80)) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
    const f = entry as Record<string, unknown>;
    if (typeof f.category !== 'string' || !VALID_FINANCE_CATS.has(f.category)) continue;
    out.push({
      id: typeof f.id === 'string' ? f.id.slice(0, 64) : `fin_${out.length}`,
      category: f.category as FinanceCategory,
      label: typeof f.label === 'string' ? f.label.slice(0, 90) : 'Opération',
      amount: clampFinite(f.amount, 0, -MAX_SAFE_COINS, MAX_SAFE_COINS),
      timestamp: clampInt(f.timestamp, Date.now()),
    });
  }
  return out;
}

export function computeSaveChecksum(data: SaveState): string {
  const serialized = JSON.stringify(data);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < serialized.length; i++) {
    const c = serialized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function sanitizeSaveState(raw: unknown): SaveState | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null;
  }
  const parsed = raw as Record<string, unknown>;
  if (typeof parsed.balance !== 'number' || !Number.isFinite(parsed.balance)) {
    return null;
  }

  const base = createInitialSaveState();

  // Seamless migration from legacy v1 city-builder save
  if (Array.isArray(parsed.buildings) && !Array.isArray(parsed.projects)) {
    const rawAudio =
      typeof parsed.audio === 'object' && parsed.audio !== null
        ? (parsed.audio as Record<string, unknown>)
        : {};
    const rawSettings =
      typeof parsed.settings === 'object' && parsed.settings !== null
        ? (parsed.settings as Record<string, unknown>)
        : {};

    return {
      ...base,
      balance: Math.max(STARTING_CAPITAL, Math.round(clampFinite(parsed.balance, STARTING_CAPITAL))),
      level: clampInt(parsed.level, 1, 1, 999),
      audio: {
        musicEnabled:
          typeof rawAudio.musicEnabled === 'boolean'
            ? rawAudio.musicEnabled
            : base.audio.musicEnabled,
        sfxEnabled:
          typeof rawAudio.sfxEnabled === 'boolean' ? rawAudio.sfxEnabled : base.audio.sfxEnabled,
        musicVolume: clampFinite(rawAudio.musicVolume, base.audio.musicVolume, 0, 1),
        sfxVolume: clampFinite(rawAudio.sfxVolume, base.audio.sfxVolume, 0, 1),
      },
      settings: {
        showFloatingBadges:
          typeof rawSettings.showFloatingBadges === 'boolean'
            ? rawSettings.showFloatingBadges
            : base.settings.showFloatingBadges,
        daylightMode:
          typeof rawSettings.daylightMode === 'string' &&
          VALID_LIGHT_MODES.has(rawSettings.daylightMode as GameSettings['daylightMode'])
            ? (rawSettings.daylightMode as GameSettings['daylightMode'])
            : base.settings.daylightMode,
        dayNightCycle:
          typeof rawSettings.dayNightCycle === 'boolean'
            ? rawSettings.dayNightCycle
            : base.settings.dayNightCycle,
        weatherMode: base.settings.weatherMode,
        graphicsQuality: base.settings.graphicsQuality,
      },
    };
  }

  const ownedPlotIds = uniqueValidStrings(parsed.ownedPlotIds, new Set(Object.keys(PLOT_BY_ID)));
  const ownedSet = new Set(ownedPlotIds);

  const seenProjectPlots = new Set<string>();
  const projects: PropertyProject[] = [];
  if (Array.isArray(parsed.projects)) {
    for (const entry of parsed.projects) {
      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
      const p = entry as Record<string, unknown>;
      if (typeof p.plotId !== 'string' || !PLOT_BY_ID[p.plotId]) continue;
      if (seenProjectPlots.has(p.plotId)) continue;
      if (typeof p.type !== 'string' || !VALID_PROPERTY_TYPES.has(p.type)) continue;

      seenProjectPlots.add(p.plotId);
      if (!ownedSet.has(p.plotId)) {
        ownedPlotIds.push(p.plotId);
        ownedSet.add(p.plotId);
      }

      const status =
        typeof p.status === 'string' && VALID_STATUSES.has(p.status)
          ? (p.status as PropertyStatus)
          : 'constructing';
      const strategy =
        typeof p.listingStrategy === 'string' && VALID_STRATEGIES.has(p.listingStrategy)
          ? (p.listingStrategy as ListingStrategy)
          : 'market';
      const totalBudget = clampInt(
        p.totalBudget,
        PROPERTY_BY_TYPE[p.type as PropertyType].baseConstructionCost,
        100,
      );

      projects.push({
        id:
          typeof p.id === 'string' && p.id.length > 0 && p.id.length <= 64
            ? p.id
            : `proj_${p.plotId}`,
        plotId: p.plotId,
        type: p.type as PropertyType,
        customization: sanitizeCustomization(p.customization, p.type as PropertyType),
        status,
        landPaid: clampInt(p.landPaid, PLOT_BY_ID[p.plotId].landPrice),
        materialsCost: clampInt(p.materialsCost, Math.round(totalBudget * 0.62)),
        laborCost: clampInt(p.laborCost, Math.round(totalBudget * 0.38)),
        totalBudget,
        paidBudget: clampInt(p.paidBudget, 0),
        stage2Funded: Boolean(p.stage2Funded),
        progress: clampFinite(p.progress, 0, 0, 100),
        speedBoosted: Boolean(p.speedBoosted),
        startedAt: clampInt(p.startedAt, Date.now()),
        completedAt: typeof p.completedAt === 'number' ? clampInt(p.completedAt, Date.now()) : null,
        listedAt: typeof p.listedAt === 'number' ? clampInt(p.listedAt, Date.now()) : null,
        listingStrategy: strategy,
        askingPrice: clampInt(p.askingPrice, 0),
        offers: sanitizeOffers(p.offers),
      });
    }
  }

  const salesHistory: CompletedSaleRecord[] = [];
  if (Array.isArray(parsed.salesHistory)) {
    for (const entry of parsed.salesHistory.slice(0, 60)) {
      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
      const s = entry as Record<string, unknown>;
      if (typeof s.propertyType !== 'string' || !VALID_PROPERTY_TYPES.has(s.propertyType)) continue;
      salesHistory.push({
        id: typeof s.id === 'string' ? s.id.slice(0, 64) : `sale_${salesHistory.length}`,
        plotId: typeof s.plotId === 'string' ? s.plotId.slice(0, 32) : 'plot-nw-1',
        propertyType: s.propertyType as PropertyType,
        propertyName:
          typeof s.propertyName === 'string'
            ? s.propertyName.slice(0, 64)
            : PROPERTY_BY_TYPE[s.propertyType as PropertyType].name,
        buyerName: typeof s.buyerName === 'string' ? s.buyerName.slice(0, 64) : 'Acheteur',
        totalInvested: clampInt(s.totalInvested, 0),
        salePrice: clampInt(s.salePrice, 0),
        netProfit: clampFinite(s.netProfit, 0, -MAX_SAFE_COINS, MAX_SAFE_COINS),
        roiPct: clampFinite(s.roiPct, 0, -100, 10000),
        soldAt: clampInt(s.soldAt, Date.now()),
      });
    }
  }

  const rawUpgrades =
    typeof parsed.companyUpgrades === 'object' && parsed.companyUpgrades !== null
      ? (parsed.companyUpgrades as Record<string, unknown>)
      : {};

  const companyUpgrades: Record<CompanyUpgradeId, number> = {
    logistics_fleet: clampInt(rawUpgrades.logistics_fleet, 0, 0, COMPANY_UPGRADES.logistics_fleet.maxLevel),
    bulk_materials: clampInt(rawUpgrades.bulk_materials, 0, 0, COMPANY_UPGRADES.bulk_materials.maxLevel),
    concurrent_slots: clampInt(rawUpgrades.concurrent_slots, 0, 0, COMPANY_UPGRADES.concurrent_slots.maxLevel),
    quality_iso: clampInt(rawUpgrades.quality_iso, 0, 0, COMPANY_UPGRADES.quality_iso.maxLevel),
  };

  const rawStats =
    typeof parsed.stats === 'object' && parsed.stats !== null && !Array.isArray(parsed.stats)
      ? (parsed.stats as Record<string, unknown>)
      : {};

  const rawFinSum =
    typeof parsed.financeSummary === 'object' && parsed.financeSummary !== null
      ? (parsed.financeSummary as Record<string, unknown>)
      : {};

  const totalLandBought = clampInt(rawStats.totalLandBought, 0);
  const totalConstructionSpent = clampInt(rawStats.totalConstructionSpent, 0);
  const totalGrossSales = clampInt(rawStats.totalGrossSales, 0);

  const rawDaily =
    typeof parsed.daily === 'object' && parsed.daily !== null && !Array.isArray(parsed.daily)
      ? (parsed.daily as Record<string, unknown>)
      : {};

  const dailyCandidate: DailyProgressState = {
    dateKey:
      typeof rawDaily.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDaily.dateKey)
        ? rawDaily.dateKey
        : getTodayDateKey(),
    constructionsStarted: clampInt(rawDaily.constructionsStarted, 0),
    propertiesSold: clampInt(rawDaily.propertiesSold, 0),
    profitEarned: clampFinite(rawDaily.profitEarned, 0, -MAX_SAFE_COINS, MAX_SAFE_COINS),
    claimedIds: uniqueValidStrings(rawDaily.claimedIds, VALID_DAILY_IDS),
  };

  const rawAudio =
    typeof parsed.audio === 'object' && parsed.audio !== null && !Array.isArray(parsed.audio)
      ? (parsed.audio as Record<string, unknown>)
      : {};

  const rawSettings =
    typeof parsed.settings === 'object' &&
    parsed.settings !== null &&
    !Array.isArray(parsed.settings)
      ? (parsed.settings as Record<string, unknown>)
      : {};

  const daylightMode =
    typeof rawSettings.daylightMode === 'string' &&
    VALID_LIGHT_MODES.has(rawSettings.daylightMode as GameSettings['daylightMode'])
      ? (rawSettings.daylightMode as GameSettings['daylightMode'])
      : base.settings.daylightMode;

  const weatherMode =
    typeof rawSettings.weatherMode === 'string' &&
    VALID_WEATHER_MODES.has(rawSettings.weatherMode as WeatherSetting)
      ? (rawSettings.weatherMode as WeatherSetting)
      : base.settings.weatherMode;

  const graphicsQuality =
    typeof rawSettings.graphicsQuality === 'string' &&
    VALID_QUALITY_MODES.has(rawSettings.graphicsQuality as GraphicsQuality)
      ? (rawSettings.graphicsQuality as GraphicsQuality)
      : base.settings.graphicsQuality;

  const marketTrend =
    typeof parsed.marketTrend === 'string' && VALID_TRENDS.has(parsed.marketTrend)
      ? (parsed.marketTrend as MarketTrendId)
      : 'balanced';

  const urbanEventId =
    typeof parsed.urbanEventId === 'string' && VALID_URBAN_EVENTS.has(parsed.urbanEventId)
      ? (parsed.urbanEventId as UrbanEventId)
      : null;

  return {
    version: SAVE_VERSION,
    companyName:
      typeof parsed.companyName === 'string' && parsed.companyName.trim().length > 0
        ? parsed.companyName.trim().slice(0, 32)
        : base.companyName,
    balance: clampFinite(parsed.balance, base.balance),
    level: clampInt(parsed.level, 1, 1, 999),
    xp: clampInt(parsed.xp, 0),
    reputation: clampInt(parsed.reputation, salesHistory.length * 10 + projects.length * 4),
    ownedPlotIds,
    projects,
    salesHistory,
    employees: sanitizeEmployees(parsed.employees),
    companyUpgrades,
    financeSummary: {
      landSpent: clampInt(rawFinSum.landSpent, totalLandBought),
      materialsSpent: clampInt(rawFinSum.materialsSpent, Math.round(totalConstructionSpent * 0.62)),
      laborSpent: clampInt(rawFinSum.laborSpent, Math.round(totalConstructionSpent * 0.38)),
      maintenanceSpent: clampInt(rawFinSum.maintenanceSpent, 0),
      upgradesSpent: clampInt(rawFinSum.upgradesSpent, 0),
      salesRevenue: clampInt(rawFinSum.salesRevenue, totalGrossSales),
      missionRevenue: clampInt(rawFinSum.missionRevenue, 0),
    },
    financeLedger: sanitizeLedger(parsed.financeLedger),
    lastPayrollAt: clampInt(parsed.lastPayrollAt, Date.now()),
    marketTrend,
    marketTrendUpdatedAt: clampInt(parsed.marketTrendUpdatedAt, Date.now()),
    urbanEventId,
    urbanEventUpdatedAt: clampInt(parsed.urbanEventUpdatedAt, Date.now()),
    claimedMissions: uniqueValidStrings(parsed.claimedMissions, VALID_MISSION_IDS),
    unlockedAchievements: uniqueValidStrings(parsed.unlockedAchievements, VALID_ACHIEVEMENT_IDS),
    daily: refreshDailyIfNeeded(dailyCandidate),
    stats: {
      totalLandBought,
      totalConstructionSpent,
      totalGrossSales,
      totalNetProfit: clampFinite(rawStats.totalNetProfit, 0, -MAX_SAFE_COINS, MAX_SAFE_COINS),
      propertiesCompleted: clampInt(rawStats.propertiesCompleted, 0),
      propertiesSold: clampInt(rawStats.propertiesSold, salesHistory.length),
      bestFlipProfit: clampFinite(rawStats.bestFlipProfit, 0, -MAX_SAFE_COINS, MAX_SAFE_COINS),
    },
    tutorialCompleted:
      typeof parsed.tutorialCompleted === 'boolean'
        ? parsed.tutorialCompleted
        : ownedPlotIds.length > 0 || salesHistory.length > 0,
    audio: {
      musicEnabled:
        typeof rawAudio.musicEnabled === 'boolean'
          ? rawAudio.musicEnabled
          : base.audio.musicEnabled,
      sfxEnabled:
        typeof rawAudio.sfxEnabled === 'boolean' ? rawAudio.sfxEnabled : base.audio.sfxEnabled,
      musicVolume: clampFinite(rawAudio.musicVolume, base.audio.musicVolume, 0, 1),
      sfxVolume: clampFinite(rawAudio.sfxVolume, base.audio.sfxVolume, 0, 1),
    },
    settings: {
      showFloatingBadges:
        typeof rawSettings.showFloatingBadges === 'boolean'
          ? rawSettings.showFloatingBadges
          : base.settings.showFloatingBadges,
      daylightMode,
      dayNightCycle:
        typeof rawSettings.dayNightCycle === 'boolean'
          ? rawSettings.dayNightCycle
          : base.settings.dayNightCycle,
      weatherMode,
      graphicsQuality,
    },
    lastSavedAt: clampInt(parsed.lastSavedAt, Date.now()),
  };
}

export function createSaveEnvelope(state: SaveState): SaveEnvelope {
  const clean = sanitizeSaveState(state) ?? createInitialSaveState();
  const stamped: SaveState = { ...clean, lastSavedAt: Date.now() };
  return {
    schemaVersion: ENVELOPE_SCHEMA_VERSION,
    checksum: computeSaveChecksum(stamped),
    updatedAt: stamped.lastSavedAt,
    data: stamped,
  };
}

function unwrapAndValidate(parsed: unknown): {
  state: SaveState | null;
  integrityWarning: string | null;
} {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { state: null, integrityWarning: null };
  }
  const obj = parsed as Record<string, unknown>;

  if (
    (obj.schemaVersion === ENVELOPE_SCHEMA_VERSION || obj.schemaVersion === 2) &&
    obj.data &&
    typeof obj.checksum === 'string'
  ) {
    const sanitized = sanitizeSaveState(obj.data);
    if (!sanitized) return { state: null, integrityWarning: null };

    const rawData = obj.data as SaveState;
    const expected = computeSaveChecksum(rawData);
    if (expected !== obj.checksum) {
      return {
        state: sanitized,
        integrityWarning: 'Données vérifiées et assainies automatiquement.',
      };
    }
    return { state: sanitized, integrityWarning: null };
  }

  const legacySanitized = sanitizeSaveState(obj);
  return { state: legacySanitized, integrityWarning: null };
}

export function loadSaveState(): { state: SaveState; hasExistingSave: boolean; error: string | null } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createInitialSaveState(), hasExistingSave: false, error: null };
    }
    const parsed: unknown = JSON.parse(raw);
    const { state, integrityWarning } = unwrapAndValidate(parsed);
    if (!state) {
      return {
        state: createInitialSaveState(),
        hasExistingSave: false,
        error: 'Sauvegarde invalide détectée ; nouveau profil initialisé.',
      };
    }

    return {
      state,
      hasExistingSave:
        state.ownedPlotIds.length > 0 ||
        state.projects.length > 0 ||
        state.stats.propertiesSold > 0 ||
        state.employees.length > 0 ||
        state.level > 1,
      error: integrityWarning,
    };
  } catch {
    return {
      state: createInitialSaveState(),
      hasExistingSave: false,
      error: 'Accès localStorage limité ; progression maintenue en session.',
    };
  }
}

export function persistSaveState(state: SaveState): boolean {
  try {
    const envelope = createSaveEnvelope(state);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function exportSaveBackupJson(state: SaveState): string {
  const envelope = createSaveEnvelope(state);
  return JSON.stringify(envelope, null, 2);
}

export function importSaveBackupJson(rawJson: string): {
  state: SaveState | null;
  error: string | null;
} {
  try {
    if (rawJson.length > 512 * 1024) {
      return { state: null, error: 'Le fichier dépasse la limite autorisée (512 Ko).' };
    }
    const parsed: unknown = JSON.parse(rawJson);
    const { state, integrityWarning } = unwrapAndValidate(parsed);
    if (!state) {
      return { state: null, error: 'Format de sauvegarde DIGIVORA TYCOON invalide.' };
    }
    if (integrityWarning) {
      return {
        state: null,
        error: 'Échec de vérification de la somme de contrôle.',
      };
    }
    persistSaveState(state);
    return { state, error: null };
  } catch {
    return { state: null, error: 'Impossible de lire le fichier JSON.' };
  }
}

export function clearSaveState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}
