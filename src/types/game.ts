export type PropertyType =
  | 'house'
  | 'duplex'
  | 'villa'
  | 'apartment'
  | 'office'
  | 'shopping_center'
  | 'hotel';

export type PropertyCategory = 'Residential' | 'Multi-Family' | 'Commercial' | 'Retail' | 'Hospitality';

export type ZoneType = 'residential' | 'commercial' | 'industrial' | 'touristic';

export type DistrictId = 'north_residential' | 'east_commercial' | 'west_industrial' | 'south_touristic';

export type WeatherType = 'sunny' | 'cloudy' | 'rain' | 'fog';

export type WeatherSetting = 'auto' | WeatherType;

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type UrbanEventId =
  | 'tourism_festival'
  | 'business_summit'
  | 'green_subsidy'
  | 'demographic_boom'
  | 'heritage_showcase';

export type ColorThemeId =
  | 'ivory'
  | 'charcoal'
  | 'terracotta'
  | 'coastal_blue'
  | 'emerald_sage'
  | 'champagne_gold';

export type FacadeStyleId = 'modern_glass' | 'classic_brick' | 'timber_nordic' | 'art_deco';

export type FinishTierId = 'standard' | 'executive' | 'luxury';

export type ListingStrategy = 'quick' | 'market' | 'premium';

export type PropertyStatus = 'constructing' | 'completed' | 'listed';

export type ConstructionStage =
  | 'foundation'
  | 'ground_floor'
  | 'upper_floors'
  | 'roof'
  | 'finishing';

export type EmployeeRole = 'architect' | 'worker' | 'engineer' | 'commercial';

export type CompanyUpgradeId =
  | 'logistics_fleet'
  | 'bulk_materials'
  | 'concurrent_slots'
  | 'quality_iso';

export type FinanceCategory =
  | 'terrain'
  | 'materiaux'
  | 'main_oeuvre'
  | 'entretien'
  | 'ameliorations'
  | 'vente'
  | 'mission';

export interface PropertyCustomization {
  widthScale: number; // 0.65 .. 1.15
  depthScale: number; // 0.65 .. 1.15
  floors: number; // 1 .. 9
  heightScale: number; // 0.85 .. 1.4
  colorTheme: ColorThemeId;
  facadeStyle: FacadeStyleId;
  finishTier: FinishTierId;
  rotationSteps: 0 | 1 | 2 | 3; // 0°, 90°, 180°, 270°
  offsetX: number; // Grid-snapped local X offset within plot
  offsetZ: number; // Grid-snapped local Z offset within plot
}

export interface PropertyCatalogItem {
  type: PropertyType;
  name: string;
  category: PropertyCategory;
  description: string;
  unlockLevel: number;
  baseConstructionCost: number;
  baseBuildSeconds: number;
  baseMarketValue: number;
  maxFinishTier: FinishTierId;
  minFloors: number;
  maxFloors: number;
  defaultFloors: number;
  baseFootprintW: number;
  baseFootprintD: number;
  xpOnComplete: number;
  xpOnSell: number;
}

export interface PlotDefinition {
  id: string;
  index: number;
  gridX: number;
  gridZ: number;
  worldX: number;
  worldZ: number;
  lotWidthM: number;
  lotDepthM: number;
  districtId: DistrictId;
  district: string;
  zoneType: ZoneType;
  unlockLevel: number;
  unlockReputation: number;
  facingAngle: number;
  landPrice: number;
  prestigeMultiplier: number; // 1.00 .. 1.42
}

export interface BuyerOffer {
  id: string;
  buyerName: string;
  buyerProfile: string;
  maxBudget: number;
  preferredCategories: PropertyCategory[];
  preferredStyle?: FacadeStyleId;
  offerPrice: number;
  counterAttempts: number;
  lastBuyerNote?: string;
  createdAt: number;
  expiresAt: number;
}

export interface PropertyProject {
  id: string;
  plotId: string;
  type: PropertyType;
  customization: PropertyCustomization;
  status: PropertyStatus;
  landPaid: number;
  materialsCost: number;
  laborCost: number;
  totalBudget: number;
  paidBudget: number;
  stage2Funded: boolean;
  progress: number; // 0..100
  speedBoosted: boolean;
  startedAt: number;
  completedAt: number | null;
  listedAt: number | null;
  listingStrategy: ListingStrategy;
  askingPrice: number;
  offers: BuyerOffer[];
}

export interface CompletedSaleRecord {
  id: string;
  plotId: string;
  propertyType: PropertyType;
  propertyName: string;
  buyerName: string;
  totalInvested: number;
  salePrice: number;
  netProfit: number;
  roiPct: number;
  soldAt: number;
}

export interface HiredEmployee {
  id: string;
  templateId: string;
  name: string;
  role: EmployeeRole;
  level: number;
  salaryPerCycle: number;
  hiredAt: number;
}

export interface EmployeeCandidate {
  templateId: string;
  name: string;
  role: EmployeeRole;
  specialty: string;
  hireCost: number;
  salaryPerCycle: number;
  unlockReputation: number;
  bonusLabel: string;
}

export interface FinanceRecord {
  id: string;
  category: FinanceCategory;
  label: string;
  amount: number; // positive = income, negative = expense
  timestamp: number;
}

export interface FinanceSummaryState {
  landSpent: number;
  materialsSpent: number;
  laborSpent: number;
  maintenanceSpent: number;
  upgradesSpent: number;
  salesRevenue: number;
  missionRevenue: number;
}

export type MarketTrendId =
  | 'balanced'
  | 'residential_boom'
  | 'commercial_surge'
  | 'luxury_rally';

export interface MarketTrendInfo {
  id: MarketTrendId;
  label: string;
  description: string;
  categoryBoosts: Partial<Record<PropertyCategory, number>>;
}

export interface UrbanEventInfo {
  id: UrbanEventId;
  title: string;
  description: string;
  affectedDistrictId?: DistrictId;
  propertyValueBoostPct: number;
  categoryBoosts: Partial<Record<PropertyCategory, number>>;
  materialDiscountPct: number;
  landValueBoostPct: number;
  offerSpeedBonusPct: number;
}

export interface DistrictDynamicStats {
  districtId: DistrictId;
  name: string;
  zoneType: ZoneType;
  population: number;
  developmentLevel: number;
  developmentProgressPct: number;
  landValueMultiplier: number;
  activityScore: number;
  builtCount: number;
  soldCount: number;
  ownedCount: number;
  totalPlots: number;
  avgPlotPrice: number;
}

export interface LiveEnvironmentInfo {
  weather: WeatherType;
  timeLabel: string;
  nightFactor: number;
}

export interface MissionDefinition {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  rewardReputation: number;
  targetType:
    | 'plots_owned'
    | 'properties_built'
    | 'properties_sold'
    | 'property_type_sold'
    | 'total_profit'
    | 'luxury_built'
    | 'employees_hired'
    | 'reputation_points'
    | 'player_level';
  requiredPropertyType?: PropertyType;
  targetValue: number;
}

export interface DailyMissionDefinition {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  metric: 'constructionsStarted' | 'propertiesSold' | 'profitEarned';
  targetValue: number;
}

export interface DailyProgressState {
  dateKey: string; // YYYY-MM-DD
  constructionsStarted: number;
  propertiesSold: number;
  profitEarned: number;
  claimedIds: string[];
}

export interface RealEstateStatisticsState {
  totalLandBought: number;
  totalConstructionSpent: number;
  totalGrossSales: number;
  totalNetProfit: number;
  propertiesCompleted: number;
  propertiesSold: number;
  bestFlipProfit: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
}

export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export interface GameSettings {
  showFloatingBadges: boolean;
  daylightMode: 'golden' | 'midday' | 'twilight';
  dayNightCycle: boolean;
  weatherMode: WeatherSetting;
  graphicsQuality: GraphicsQuality;
}

export interface SaveState {
  version: number;
  companyName: string;
  balance: number;
  level: number;
  xp: number;
  reputation: number;
  ownedPlotIds: string[];
  projects: PropertyProject[];
  salesHistory: CompletedSaleRecord[];
  employees: HiredEmployee[];
  companyUpgrades: Record<CompanyUpgradeId, number>;
  financeSummary: FinanceSummaryState;
  financeLedger: FinanceRecord[];
  lastPayrollAt: number;
  marketTrend: MarketTrendId;
  marketTrendUpdatedAt: number;
  urbanEventId: UrbanEventId | null;
  urbanEventUpdatedAt: number;
  claimedMissions: string[];
  unlockedAchievements: string[];
  daily: DailyProgressState;
  stats: RealEstateStatisticsState;
  tutorialCompleted: boolean;
  audio: AudioSettings;
  settings: GameSettings;
  lastSavedAt: number;
}

export type GameScreenState = 'title' | 'playing';
export type HubSection =
  | 'construction'
  | 'terrains'
  | 'market'
  | 'employees'
  | 'finances'
  | 'missions'
  | 'profile';
export type ActiveModal = 'none' | 'hub' | 'settings' | 'pause';

export interface ToastNotice {
  id: string;
  title: string;
  subtitle: string;
  tone: 'gold' | 'emerald' | 'info';
}
