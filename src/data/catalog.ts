import {
  AchievementDefinition,
  ColorThemeId,
  CompanyUpgradeId,
  ConstructionStage,
  DailyMissionDefinition,
  DistrictId,
  EmployeeCandidate,
  EmployeeRole,
  FacadeStyleId,
  FinishTierId,
  ListingStrategy,
  MarketTrendId,
  MarketTrendInfo,
  MissionDefinition,
  PlotDefinition,
  PropertyCatalogItem,
  PropertyCategory,
  PropertyCustomization,
  PropertyType,
  UrbanEventId,
  UrbanEventInfo,
  WeatherType,
  ZoneType,
} from '../types/game';

export const STARTING_CAPITAL = 25000;
export const SAVE_VERSION = 4;
export const PAYROLL_CYCLE_MS = 45000; // 45s operational cycle

// Plot & Grid Constants
export const PLOT_PAD_WORLD_SIZE = 4.56;
export const PLOT_SAFE_HALF_EXTENT = 2.16;
export const GRID_SNAP_STEP = 0.35;
export const WORLD_TO_METERS = 5.26;

export const DEFAULT_CUSTOMIZATION: PropertyCustomization = {
  widthScale: 0.9,
  depthScale: 0.9,
  floors: 2,
  heightScale: 1.0,
  colorTheme: 'ivory',
  facadeStyle: 'modern_glass',
  finishTier: 'standard',
  rotationSteps: 0,
  offsetX: 0,
  offsetZ: 0,
};

export const CONSTRUCTION_STAGES: Array<{
  stage: ConstructionStage;
  index: number;
  label: string;
  minProgress: number;
  maxProgress: number;
}> = [
  { stage: 'foundation', index: 1, label: 'Fondations', minProgress: 0, maxProgress: 20 },
  { stage: 'ground_floor', index: 2, label: 'Rez-de-chaussée', minProgress: 20, maxProgress: 40 },
  { stage: 'upper_floors', index: 3, label: 'Étages', minProgress: 40, maxProgress: 65 },
  { stage: 'roof', index: 4, label: 'Toiture', minProgress: 65, maxProgress: 85 },
  { stage: 'finishing', index: 5, label: 'Finitions', minProgress: 85, maxProgress: 100 },
];

export const ZONE_INFO: Record<
  ZoneType,
  {
    label: string;
    badgeColor: string;
    synergyTypes: PropertyType[];
    synergyBonusPct: number;
    description: string;
  }
> = {
  residential: {
    label: 'Zone Résidentielle',
    badgeColor: '#10b981',
    synergyTypes: ['house', 'duplex', 'apartment'],
    synergyBonusPct: 12,
    description: 'Idéale pour Maisons, Duplex et Immeubles (+12% valeur).',
  },
  commercial: {
    label: 'Zone Commerciale',
    badgeColor: '#0284c7',
    synergyTypes: ['office', 'shopping_center'],
    synergyBonusPct: 14,
    description: 'Prisée pour Bureaux et Centres Commerciaux (+14% valeur).',
  },
  industrial: {
    label: 'Zone Industrielle & Logistique',
    badgeColor: '#f59e0b',
    synergyTypes: ['shopping_center', 'office'],
    synergyBonusPct: 10,
    description: 'Grands entrepôts commerciaux et pôles d’affaires (+10% valeur).',
  },
  touristic: {
    label: 'Zone Touristique',
    badgeColor: '#ec4899',
    synergyTypes: ['villa', 'hotel'],
    synergyBonusPct: 15,
    description: 'Bordure prestige pour Villas de Luxe et Hôtels (+15% valeur).',
  },
};

export const DISTRICTS: Record<
  DistrictId,
  {
    name: string;
    zoneType: ZoneType;
    unlockLevel: number;
    unlockReputation: number;
    description: string;
  }
> = {
  north_residential: {
    name: 'Quartier Nord',
    zoneType: 'residential',
    unlockLevel: 1,
    unlockReputation: 0,
    description: 'Quartier résidentiel verdoyant proche du parc central.',
  },
  east_commercial: {
    name: 'Avenue Est',
    zoneType: 'commercial',
    unlockLevel: 1,
    unlockReputation: 0,
    description: 'Artère d’affaires et de commerces à forte fréquentation.',
  },
  west_industrial: {
    name: 'Parc Industriel Ouest',
    zoneType: 'industrial',
    unlockLevel: 2,
    unlockReputation: 15,
    description: 'Terrains spacieux dédiés aux pôles logistiques et grandes surfaces.',
  },
  south_touristic: {
    name: 'Riviera Sud',
    zoneType: 'touristic',
    unlockLevel: 3,
    unlockReputation: 35,
    description: 'Secteur touristique haut de gamme pour villas et hôtels.',
  },
};

export const DISTRICT_CENTERS: Record<
  DistrictId,
  {
    focusX: number;
    focusZ: number;
    totemX: number;
    totemZ: number;
    accentHex: number;
    basePopulation: number;
  }
> = {
  north_residential: {
    focusX: 0,
    focusZ: -12.1,
    totemX: -3.2,
    totemZ: -12.1,
    accentHex: 0x10b981,
    basePopulation: 180,
  },
  east_commercial: {
    focusX: 12.8,
    focusZ: 0,
    totemX: 12.1,
    totemZ: -3.2,
    accentHex: 0x0284c7,
    basePopulation: 240,
  },
  west_industrial: {
    focusX: -16.5,
    focusZ: 0,
    totemX: -12.1,
    totemZ: 3.2,
    accentHex: 0xf59e0b,
    basePopulation: 140,
  },
  south_touristic: {
    focusX: 3.5,
    focusZ: 12.1,
    totemX: 3.2,
    totemZ: 12.1,
    accentHex: 0xec4899,
    basePopulation: 160,
  },
};

export const WEATHER_LABELS: Record<WeatherType, string> = {
  sunny: 'Ensoleillé',
  cloudy: 'Nuageux',
  rain: 'Pluie',
  fog: 'Brouillard',
};

export const URBAN_EVENTS: Record<UrbanEventId, UrbanEventInfo> = {
  tourism_festival: {
    id: 'tourism_festival',
    title: 'Festival de la Riviera',
    description: 'Affluence touristique record : +14% valeur sur Villas, Hôtels & Riviera Sud.',
    affectedDistrictId: 'south_touristic',
    propertyValueBoostPct: 6,
    categoryBoosts: { Hospitality: 0.14, Residential: 0.06 },
    materialDiscountPct: 0,
    landValueBoostPct: 8,
    offerSpeedBonusPct: 18,
  },
  business_summit: {
    id: 'business_summit',
    title: 'Sommet Économique Digivora',
    description: 'Les investisseurs affluent : +15% valeur Bureaux & Commerces et offres plus rapides.',
    affectedDistrictId: 'east_commercial',
    propertyValueBoostPct: 5,
    categoryBoosts: { Commercial: 0.15, Retail: 0.12 },
    materialDiscountPct: 0,
    landValueBoostPct: 7,
    offerSpeedBonusPct: 22,
  },
  green_subsidy: {
    id: 'green_subsidy',
    title: 'Plan Ville Verte',
    description: 'Subvention municipale : -12% sur les matériaux & +10% valeur dans le Quartier Nord.',
    affectedDistrictId: 'north_residential',
    propertyValueBoostPct: 4,
    categoryBoosts: { Residential: 0.1, 'Multi-Family': 0.08 },
    materialDiscountPct: 0.12,
    landValueBoostPct: 4,
    offerSpeedBonusPct: 8,
  },
  demographic_boom: {
    id: 'demographic_boom',
    title: 'Essor Démographique',
    description: 'Nouveaux habitants en ville : demande accrue (+10% valeur) et offres rapides (+20%).',
    propertyValueBoostPct: 10,
    categoryBoosts: { Residential: 0.1, 'Multi-Family': 0.12 },
    materialDiscountPct: 0,
    landValueBoostPct: 10,
    offerSpeedBonusPct: 20,
  },
  heritage_showcase: {
    id: 'heritage_showcase',
    title: 'Semaine de l’Architecture',
    description: 'Valorisation des constructions de qualité : -8% matériaux & +12% sur tous les biens.',
    affectedDistrictId: 'west_industrial',
    propertyValueBoostPct: 12,
    categoryBoosts: {},
    materialDiscountPct: 0.08,
    landValueBoostPct: 6,
    offerSpeedBonusPct: 12,
  },
};

export const REPUTATION_TIERS: Array<{
  minRep: number;
  title: string;
  buyerBudgetBonusPct: number;
}> = [
  { minRep: 0, title: 'Promoteur Émergent', buyerBudgetBonusPct: 0 },
  { minRep: 20, title: 'Agence Reconnue', buyerBudgetBonusPct: 3 },
  { minRep: 60, title: 'Groupe Immobilier', buyerBudgetBonusPct: 6 },
  { minRep: 140, title: 'Constructeur d’Élite', buyerBudgetBonusPct: 10 },
  { minRep: 280, title: 'Empire Urbain', buyerBudgetBonusPct: 15 },
];

export const COLOR_THEMES: Record<
  ColorThemeId,
  { label: string; wallHex: number; trimHex: number; swatchCss: string; valueBonusPct: number }
> = {
  ivory: {
    label: 'Ivoire',
    wallHex: 0xf1ede4,
    trimHex: 0x1e3a5f,
    swatchCss: '#F1EDE4',
    valueBonusPct: 0,
  },
  charcoal: {
    label: 'Ardoise',
    wallHex: 0x3f4c5e,
    trimHex: 0xd4af37,
    swatchCss: '#3F4C5E',
    valueBonusPct: 4,
  },
  terracotta: {
    label: 'Terre Cuite',
    wallHex: 0xc97352,
    trimHex: 0x47332b,
    swatchCss: '#C97352',
    valueBonusPct: 3,
  },
  coastal_blue: {
    label: 'Azur',
    wallHex: 0x3b76a8,
    trimHex: 0xf8fafc,
    swatchCss: '#3B76A8',
    valueBonusPct: 4,
  },
  emerald_sage: {
    label: 'Sauge',
    wallHex: 0x3d7d63,
    trimHex: 0xe7e0d0,
    swatchCss: '#3D7D63',
    valueBonusPct: 5,
  },
  champagne_gold: {
    label: 'Champagne',
    wallHex: 0xd8c398,
    trimHex: 0x0f2038,
    swatchCss: '#D8C398',
    valueBonusPct: 7,
  },
};

export const FACADE_STYLES: Record<
  FacadeStyleId,
  { label: string; description: string; costMult: number; valueMult: number; unlockLevel: number }
> = {
  modern_glass: {
    label: 'Verre Moderne',
    description: 'Façade vitrée contemporaine & brise-soleil métalliques',
    costMult: 1.0,
    valueMult: 1.04,
    unlockLevel: 1,
  },
  classic_brick: {
    label: 'Brique Classique',
    description: 'Pilastres maçonnés chaleureux & baies encadrées',
    costMult: 0.96,
    valueMult: 1.0,
    unlockLevel: 1,
  },
  timber_nordic: {
    label: 'Bois Nordique',
    description: 'Bardage cèdre architectural & débords épurés',
    costMult: 1.06,
    valueMult: 1.09,
    unlockLevel: 2,
  },
  art_deco: {
    label: 'Art Déco Or',
    description: 'Colonnes cannelées & corniches dorées prestige',
    costMult: 1.14,
    valueMult: 1.18,
    unlockLevel: 3,
  },
};

export const FINISH_TIERS: Record<
  FinishTierId,
  {
    label: string;
    costMult: number;
    valueMult: number;
    repGain: number;
    unlockLevel: number;
    summary: string;
  }
> = {
  standard: {
    label: 'Standard',
    costMult: 1.0,
    valueMult: 1.0,
    repGain: 6,
    unlockLevel: 1,
    summary: 'Finitions soignées prêtes à habiter',
  },
  executive: {
    label: 'Exécutif',
    costMult: 1.18,
    valueMult: 1.24,
    repGain: 14,
    unlockLevel: 1,
    summary: 'Terrasse pierre, panneaux solaires & boiseries',
  },
  luxury: {
    label: 'Luxe Signature',
    costMult: 1.38,
    valueMult: 1.52,
    repGain: 26,
    unlockLevel: 2,
    summary: 'Couronne dorée, piscine/rooftop & matériaux nobles',
  },
};

export const LISTING_STRATEGIES: Record<
  ListingStrategy,
  { label: string; askMult: number; offerIntervalSec: number; description: string }
> = {
  quick: {
    label: 'Vente Rapide (-4%)',
    askMult: 0.96,
    offerIntervalSec: 4.5,
    description: 'Attire rapidement des acheteurs comptants',
  },
  market: {
    label: 'Prix du Marché (100%)',
    askMult: 1.0,
    offerIntervalSec: 7.0,
    description: 'Équilibre idéal entre délai et marge bénéficiaire',
  },
  premium: {
    label: 'Holding Premium (+12%)',
    askMult: 1.12,
    offerIntervalSec: 10.5,
    description: 'Prix ambitieux ciblant des investisseurs fortunés',
  },
};

export const PROPERTY_CATALOG: PropertyCatalogItem[] = [
  {
    type: 'house',
    name: 'Maison Moderne',
    category: 'Residential',
    description: 'Maison individuelle avec garage, jardin et toiture personnalisable.',
    unlockLevel: 1,
    baseConstructionCost: 7500,
    baseBuildSeconds: 14,
    baseMarketValue: 16500,
    maxFinishTier: 'luxury',
    minFloors: 1,
    maxFloors: 3,
    defaultFloors: 2,
    baseFootprintW: 2.75,
    baseFootprintD: 2.45,
    xpOnComplete: 110,
    xpOnSell: 180,
  },
  {
    type: 'duplex',
    name: 'Duplex Jumelé',
    category: 'Residential',
    description: 'Résidence bi-familiale symétrique à forte rentabilité.',
    unlockLevel: 1,
    baseConstructionCost: 13500,
    baseBuildSeconds: 18,
    baseMarketValue: 28000,
    maxFinishTier: 'luxury',
    minFloors: 1,
    maxFloors: 3,
    defaultFloors: 2,
    baseFootprintW: 3.15,
    baseFootprintD: 2.55,
    xpOnComplete: 180,
    xpOnSell: 290,
  },
  {
    type: 'villa',
    name: 'Villa de Luxe',
    category: 'Residential',
    description: 'Villa en porte-à-faux avec piscine intérieure et pergola.',
    unlockLevel: 2,
    baseConstructionCost: 26000,
    baseBuildSeconds: 22,
    baseMarketValue: 53000,
    maxFinishTier: 'luxury',
    minFloors: 1,
    maxFloors: 3,
    defaultFloors: 2,
    baseFootprintW: 3.35,
    baseFootprintD: 3.15,
    xpOnComplete: 320,
    xpOnSell: 520,
  },
  {
    type: 'apartment',
    name: 'Immeuble Résidentiel',
    category: 'Multi-Family',
    description: 'Copropriété multi-étages avec balcons vitrés et hall d’accueil.',
    unlockLevel: 3,
    baseConstructionCost: 48000,
    baseBuildSeconds: 28,
    baseMarketValue: 96000,
    maxFinishTier: 'luxury',
    minFloors: 2,
    maxFloors: 6,
    defaultFloors: 4,
    baseFootprintW: 3.25,
    baseFootprintD: 2.95,
    xpOnComplete: 560,
    xpOnSell: 880,
  },
  {
    type: 'office',
    name: 'Tour de Bureaux',
    category: 'Commercial',
    description: 'Immeuble tertiaire vitré recherché par les fonds institutionnels.',
    unlockLevel: 4,
    baseConstructionCost: 88000,
    baseBuildSeconds: 34,
    baseMarketValue: 174000,
    maxFinishTier: 'luxury',
    minFloors: 3,
    maxFloors: 8,
    defaultFloors: 5,
    baseFootprintW: 3.35,
    baseFootprintD: 3.35,
    xpOnComplete: 950,
    xpOnSell: 1450,
  },
  {
    type: 'shopping_center',
    name: 'Centre Commercial',
    category: 'Retail',
    description: 'Galerie marchande avec atrium vitré, totem lumineux et parking.',
    unlockLevel: 5,
    baseConstructionCost: 155000,
    baseBuildSeconds: 38,
    baseMarketValue: 305000,
    maxFinishTier: 'luxury',
    minFloors: 1,
    maxFloors: 3,
    defaultFloors: 2,
    baseFootprintW: 3.65,
    baseFootprintD: 3.45,
    xpOnComplete: 1600,
    xpOnSell: 2450,
  },
  {
    type: 'hotel',
    name: 'Grand Hôtel',
    category: 'Hospitality',
    description: 'Tour hôtelière emblématique avec piscine rooftop et sky lounge.',
    unlockLevel: 6,
    baseConstructionCost: 270000,
    baseBuildSeconds: 45,
    baseMarketValue: 535000,
    maxFinishTier: 'luxury',
    minFloors: 3,
    maxFloors: 9,
    defaultFloors: 6,
    baseFootprintW: 3.55,
    baseFootprintD: 3.45,
    xpOnComplete: 2800,
    xpOnSell: 4200,
  },
];

export const PROPERTY_BY_TYPE: Record<PropertyType, PropertyCatalogItem> =
  PROPERTY_CATALOG.reduce(
    (acc, item) => {
      acc[item.type] = item;
      return acc;
    },
    {} as Record<PropertyType, PropertyCatalogItem>,
  );

const PLOT_SPECS: Array<{
  id: string;
  gx: number;
  gz: number;
  wx: number;
  wz: number;
  districtId: DistrictId;
  unlockLevel: number;
  unlockReputation: number;
  facingAngle: number;
  landPrice: number;
  prestigeMultiplier: number;
}> = [
  // Quartier Nord (Résidentiel)
  { id: 'plot-nw-1', gx: -1, gz: -1, wx: -9.2, wz: -9.2, districtId: 'north_residential', unlockLevel: 1, unlockReputation: 0, facingAngle: 0, landPrice: 7500, prestigeMultiplier: 1.24 },
  { id: 'plot-nw-3', gx: -1, gz: -2, wx: -9.2, wz: -15.0, districtId: 'north_residential', unlockLevel: 1, unlockReputation: 0, facingAngle: Math.PI / 2, landPrice: 5200, prestigeMultiplier: 1.08 },
  { id: 'plot-ne-1', gx: 1, gz: -1, wx: 9.2, wz: -9.2, districtId: 'north_residential', unlockLevel: 2, unlockReputation: 10, facingAngle: 0, landPrice: 8200, prestigeMultiplier: 1.28 },
  { id: 'plot-ne-3', gx: 1, gz: -2, wx: 9.2, wz: -15.0, districtId: 'north_residential', unlockLevel: 1, unlockReputation: 0, facingAngle: -Math.PI / 2, landPrice: 6000, prestigeMultiplier: 1.14 },

  // Avenue Est (Commercial)
  { id: 'plot-ne-2', gx: 2, gz: -1, wx: 15.0, wz: -9.2, districtId: 'east_commercial', unlockLevel: 1, unlockReputation: 0, facingAngle: 0, landPrice: 5800, prestigeMultiplier: 1.12 },
  { id: 'plot-ne-4', gx: 2, gz: -2, wx: 15.0, wz: -15.0, districtId: 'east_commercial', unlockLevel: 1, unlockReputation: 0, facingAngle: Math.PI, landPrice: 4800, prestigeMultiplier: 1.06 },
  { id: 'plot-se-2', gx: 2, gz: 1, wx: 15.0, wz: 9.2, districtId: 'east_commercial', unlockLevel: 2, unlockReputation: 15, facingAngle: Math.PI, landPrice: 6400, prestigeMultiplier: 1.18 },
  { id: 'plot-se-4', gx: 2, gz: 2, wx: 15.0, wz: 15.0, districtId: 'east_commercial', unlockLevel: 1, unlockReputation: 0, facingAngle: 0, landPrice: 4600, prestigeMultiplier: 1.05 },

  // Parc Industriel Ouest (Industriel & Logistique)
  { id: 'plot-nw-2', gx: -2, gz: -1, wx: -15.0, wz: -9.2, districtId: 'west_industrial', unlockLevel: 1, unlockReputation: 0, facingAngle: 0, landPrice: 4500, prestigeMultiplier: 1.04 },
  { id: 'plot-nw-4', gx: -2, gz: -2, wx: -15.0, wz: -15.0, districtId: 'west_industrial', unlockLevel: 1, unlockReputation: 0, facingAngle: Math.PI, landPrice: 4000, prestigeMultiplier: 1.0 },
  { id: 'plot-sw-2', gx: -2, gz: 1, wx: -15.0, wz: 9.2, districtId: 'west_industrial', unlockLevel: 2, unlockReputation: 15, facingAngle: Math.PI, landPrice: 4400, prestigeMultiplier: 1.05 },
  { id: 'plot-sw-4', gx: -2, gz: 2, wx: -15.0, wz: 15.0, districtId: 'west_industrial', unlockLevel: 2, unlockReputation: 15, facingAngle: 0, landPrice: 3800, prestigeMultiplier: 1.02 },
  { id: 'plot-ind-1', gx: -3, gz: -1, wx: -24.4, wz: -9.2, districtId: 'west_industrial', unlockLevel: 3, unlockReputation: 25, facingAngle: Math.PI / 2, landPrice: 6900, prestigeMultiplier: 1.16 },
  { id: 'plot-ind-2', gx: -3, gz: 1, wx: -24.4, wz: 9.2, districtId: 'west_industrial', unlockLevel: 4, unlockReputation: 45, facingAngle: Math.PI / 2, landPrice: 7800, prestigeMultiplier: 1.2 },

  // Riviera Sud (Touristique)
  { id: 'plot-sw-1', gx: -1, gz: 1, wx: -9.2, wz: 9.2, districtId: 'south_touristic', unlockLevel: 2, unlockReputation: 20, facingAngle: Math.PI, landPrice: 7200, prestigeMultiplier: 1.22 },
  { id: 'plot-sw-3', gx: -1, gz: 2, wx: -9.2, wz: 15.0, districtId: 'south_touristic', unlockLevel: 3, unlockReputation: 35, facingAngle: Math.PI / 2, landPrice: 5400, prestigeMultiplier: 1.12 },
  { id: 'plot-se-1', gx: 1, gz: 1, wx: 9.2, wz: 9.2, districtId: 'south_touristic', unlockLevel: 3, unlockReputation: 35, facingAngle: Math.PI, landPrice: 8800, prestigeMultiplier: 1.32 },
  { id: 'plot-se-3', gx: 1, gz: 2, wx: 9.2, wz: 15.0, districtId: 'south_touristic', unlockLevel: 3, unlockReputation: 35, facingAngle: -Math.PI / 2, landPrice: 5900, prestigeMultiplier: 1.14 },
  { id: 'plot-tour-1', gx: 3, gz: -1, wx: 24.4, wz: -9.2, districtId: 'south_touristic', unlockLevel: 4, unlockReputation: 60, facingAngle: -Math.PI / 2, landPrice: 10500, prestigeMultiplier: 1.36 },
  { id: 'plot-tour-2', gx: 3, gz: 1, wx: 24.4, wz: 9.2, districtId: 'south_touristic', unlockLevel: 5, unlockReputation: 90, facingAngle: -Math.PI / 2, landPrice: 12400, prestigeMultiplier: 1.42 },
];

export const CITY_PLOTS: PlotDefinition[] = PLOT_SPECS.map((p, index) => {
  const dist = DISTRICTS[p.districtId];
  return {
    id: p.id,
    index,
    gridX: p.gx,
    gridZ: p.gz,
    worldX: p.wx,
    worldZ: p.wz,
    lotWidthM: 24,
    lotDepthM: 24,
    districtId: p.districtId,
    district: dist.name,
    zoneType: dist.zoneType,
    unlockLevel: p.unlockLevel,
    unlockReputation: p.unlockReputation,
    facingAngle: p.facingAngle,
    landPrice: p.landPrice,
    prestigeMultiplier: p.prestigeMultiplier,
  };
});

export const PLOT_BY_ID: Record<string, PlotDefinition> = CITY_PLOTS.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<string, PlotDefinition>,
);

export const EMPLOYEE_ROLES: Record<
  EmployeeRole,
  { label: string; effectSummary: string; color: string }
> = {
  architect: {
    label: 'Architecte',
    effectSummary: '+Valeur de revente & +Réputation',
    color: '#8b5cf6',
  },
  worker: {
    label: 'Ouvrier Qualifié',
    effectSummary: '+Vitesse de construction',
    color: '#f59e0b',
  },
  engineer: {
    label: 'Ingénieur BTP',
    effectSummary: '-Coût matériaux & +Capacité chantiers',
    color: '#0284c7',
  },
  commercial: {
    label: 'Agent Commercial',
    effectSummary: '+Offres rapides & +Succès négociation',
    color: '#10b981',
  },
};

export const EMPLOYEE_CANDIDATES: EmployeeCandidate[] = [
  {
    templateId: 'emp_worker_1',
    name: 'Karim Mansouri',
    role: 'worker',
    specialty: 'Chef d’équipe gros œuvre',
    hireCost: 2200,
    salaryPerCycle: 280,
    unlockReputation: 0,
    bonusLabel: '+18% vitesse chantier',
  },
  {
    templateId: 'emp_worker_2',
    name: 'Lucas Bernard',
    role: 'worker',
    specialty: 'Monteur structures rapides',
    hireCost: 4800,
    salaryPerCycle: 520,
    unlockReputation: 15,
    bonusLabel: '+24% vitesse chantier',
  },
  {
    templateId: 'emp_arch_1',
    name: 'Camille Laurent',
    role: 'architect',
    specialty: 'Design résidentiel durable',
    hireCost: 3400,
    salaryPerCycle: 420,
    unlockReputation: 0,
    bonusLabel: '+6% valeur & +15% réputation',
  },
  {
    templateId: 'emp_arch_2',
    name: 'Nadia El-Fassi',
    role: 'architect',
    specialty: 'Architecture prestige & hôtellerie',
    hireCost: 7600,
    salaryPerCycle: 820,
    unlockReputation: 35,
    bonusLabel: '+10% valeur & +25% réputation',
  },
  {
    templateId: 'emp_eng_1',
    name: 'Thomas Lefèvre',
    role: 'engineer',
    specialty: 'Optimisation matériaux & structure',
    hireCost: 4200,
    salaryPerCycle: 490,
    unlockReputation: 10,
    bonusLabel: '-7% matériaux & +1 chantier simultané',
  },
  {
    templateId: 'emp_eng_2',
    name: 'Inès Moreau',
    role: 'engineer',
    specialty: 'Direction grands projets BTP',
    hireCost: 9200,
    salaryPerCycle: 980,
    unlockReputation: 50,
    bonusLabel: '-10% matériaux & +1 chantier simultané',
  },
  {
    templateId: 'emp_comm_1',
    name: 'Julien Mercier',
    role: 'commercial',
    specialty: 'Négociateur ventes résidentielles',
    hireCost: 3200,
    salaryPerCycle: 390,
    unlockReputation: 0,
    bonusLabel: '+12% succès négo & offres plus rapides',
  },
  {
    templateId: 'emp_comm_2',
    name: 'Claire Fontaine',
    role: 'commercial',
    specialty: 'Courtière grands comptes & REIT',
    hireCost: 8400,
    salaryPerCycle: 880,
    unlockReputation: 40,
    bonusLabel: '+18% succès négo & +4% budgets acheteurs',
  },
];

export const COMPANY_UPGRADES: Record<
  CompanyUpgradeId,
  {
    id: CompanyUpgradeId;
    name: string;
    description: string;
    maxLevel: number;
    baseCost: number;
    costMultiplier: number;
    bonusPerLevelLabel: string;
  }
> = {
  logistics_fleet: {
    id: 'logistics_fleet',
    name: 'Flotte & Grues Modernes',
    description: 'Accélère la cadence de tous vos chantiers en cours.',
    maxLevel: 4,
    baseCost: 5500,
    costMultiplier: 1.85,
    bonusPerLevelLabel: '+20% vitesse de construction / niveau',
  },
  bulk_materials: {
    id: 'bulk_materials',
    name: 'Centrale d’Achats Matériaux',
    description: 'Négocie les tarifs de gros sur le béton, l’acier et le verre.',
    maxLevel: 4,
    baseCost: 6500,
    costMultiplier: 1.9,
    bonusPerLevelLabel: '-6% coût matériaux / niveau',
  },
  concurrent_slots: {
    id: 'concurrent_slots',
    name: 'Licence Multi-Chantiers',
    description: 'Augmente le nombre maximal de projets simultanés.',
    maxLevel: 4,
    baseCost: 8000,
    costMultiplier: 2.0,
    bonusPerLevelLabel: '+1 projet simultané / niveau',
  },
  quality_iso: {
    id: 'quality_iso',
    name: 'Label Qualité & Prestige',
    description: 'Valorise chaque bien livré et renforce votre réputation.',
    maxLevel: 4,
    baseCost: 7500,
    costMultiplier: 1.95,
    bonusPerLevelLabel: '+6% valeur revente & +15% réputation / niveau',
  },
};

export const MARKET_TRENDS: Record<MarketTrendId, MarketTrendInfo> = {
  balanced: {
    id: 'balanced',
    label: 'Marché Équilibré',
    description: 'Demande stable sur le résidentiel et le tertiaire.',
    categoryBoosts: {},
  },
  residential_boom: {
    id: 'residential_boom',
    label: 'Boom Résidentiel (+12%)',
    description: 'Forte demande pour Maisons, Duplex, Villas et Immeubles.',
    categoryBoosts: { Residential: 0.12, 'Multi-Family': 0.1 },
  },
  commercial_surge: {
    id: 'commercial_surge',
    label: 'Essor Commercial (+14%)',
    description: 'Les investisseurs surpayent Bureaux et Centres Commerciaux.',
    categoryBoosts: { Commercial: 0.14, Retail: 0.12 },
  },
  luxury_rally: {
    id: 'luxury_rally',
    label: 'Prestige & Tourisme (+15%)',
    description: 'Forte hausse sur le Luxe et l’Hôtellerie.',
    categoryBoosts: { Hospitality: 0.15, Residential: 0.08 },
  },
};

export const BUYER_PROFILES: Array<{
  name: string;
  profile: string;
  bias: number;
  budgetMult: number;
  preferredCategories: PropertyCategory[];
  preferredStyle?: FacadeStyleId;
}> = [
  {
    name: 'Elena Vance',
    profile: 'Acheteuse Comptant · Portefeuille Privé',
    bias: 1.02,
    budgetMult: 1.12,
    preferredCategories: ['Residential', 'Multi-Family'],
    preferredStyle: 'modern_glass',
  },
  {
    name: 'Horizon Capital REIT',
    profile: 'Fonds Immobilier Institutionnel',
    bias: 1.04,
    budgetMult: 1.16,
    preferredCategories: ['Commercial', 'Retail', 'Multi-Family'],
    preferredStyle: 'modern_glass',
  },
  {
    name: 'Marcus Sterling',
    profile: 'Cadre Dirigeant Pré-Approuvé',
    bias: 0.99,
    budgetMult: 1.09,
    preferredCategories: ['Residential'],
    preferredStyle: 'timber_nordic',
  },
  {
    name: 'Aurelia Estates',
    profile: 'Fonds Résidences de Luxe',
    bias: 1.06,
    budgetMult: 1.18,
    preferredCategories: ['Residential', 'Hospitality'],
    preferredStyle: 'art_deco',
  },
  {
    name: 'Clara & Liam Chen',
    profile: 'Famille Primo-Accédante',
    bias: 0.97,
    budgetMult: 1.05,
    preferredCategories: ['Residential'],
    preferredStyle: 'classic_brick',
  },
  {
    name: 'Nordic Venture Group',
    profile: 'Foncière Bureaux & Commerces',
    bias: 1.03,
    budgetMult: 1.14,
    preferredCategories: ['Commercial', 'Retail'],
    preferredStyle: 'timber_nordic',
  },
  {
    name: 'Sophia Al-Mansoor',
    profile: 'Investisseuse Comptant Express',
    bias: 1.07,
    budgetMult: 1.2,
    preferredCategories: ['Hospitality', 'Residential', 'Commercial'],
    preferredStyle: 'art_deco',
  },
  {
    name: 'Pacific Retail Trust',
    profile: 'Syndicat Rendement Commercial',
    bias: 1.01,
    budgetMult: 1.11,
    preferredCategories: ['Retail', 'Commercial'],
  },
];

export const DAILY_MISSIONS: DailyMissionDefinition[] = [
  {
    id: 'daily_projects',
    title: 'Chantiers du Jour',
    description: 'Lancer 2 projets de construction aujourd’hui.',
    rewardCoins: 3500,
    rewardXp: 160,
    metric: 'constructionsStarted',
    targetValue: 2,
  },
  {
    id: 'daily_closings',
    title: 'Ventes Quotidiennes',
    description: 'Vendre 2 biens immobiliers aujourd’hui.',
    rewardCoins: 6000,
    rewardXp: 240,
    metric: 'propertiesSold',
    targetValue: 2,
  },
  {
    id: 'daily_profit',
    title: 'Objectif Bénéfice',
    description: 'Réaliser 18 000 Coins de bénéfice net aujourd’hui.',
    rewardCoins: 8500,
    rewardXp: 320,
    metric: 'profitEarned',
    targetValue: 18000,
  },
];

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'm_first_land',
    title: 'Premier Terrain',
    description: 'Acheter votre première parcelle constructible en ville.',
    rewardCoins: 2000,
    rewardXp: 100,
    rewardReputation: 8,
    targetType: 'plots_owned',
    targetValue: 1,
  },
  {
    id: 'm_first_build',
    title: 'Première Pierre',
    description: 'Terminer la construction de votre premier bâtiment.',
    rewardCoins: 3000,
    rewardXp: 150,
    rewardReputation: 10,
    targetType: 'properties_built',
    targetValue: 1,
  },
  {
    id: 'm_first_sale',
    title: 'Première Vente',
    description: 'Mettre un bien sur le marché et conclure une vente.',
    rewardCoins: 4500,
    rewardXp: 220,
    rewardReputation: 12,
    targetType: 'properties_sold',
    targetValue: 1,
  },
  {
    id: 'm_hire_team',
    title: 'Équipe d’Entreprise',
    description: 'Recruter 2 employés pour accélérer votre société.',
    rewardCoins: 5500,
    rewardXp: 250,
    rewardReputation: 14,
    targetType: 'employees_hired',
    targetValue: 2,
  },
  {
    id: 'm_duplex_flip',
    title: 'Opération Duplex',
    description: 'Construire et vendre un Duplex Jumelé.',
    rewardCoins: 7000,
    rewardXp: 320,
    rewardReputation: 16,
    targetType: 'property_type_sold',
    requiredPropertyType: 'duplex',
    targetValue: 1,
  },
  {
    id: 'm_luxury_finish',
    title: 'Finition Prestige',
    description: 'Livrer un bien avec finition Luxe Signature.',
    rewardCoins: 10000,
    rewardXp: 420,
    rewardReputation: 20,
    targetType: 'luxury_built',
    targetValue: 1,
  },
  {
    id: 'm_villa_sale',
    title: 'Promoteur Riviera',
    description: 'Construire et vendre une Villa de Luxe.',
    rewardCoins: 14000,
    rewardXp: 580,
    rewardReputation: 24,
    targetType: 'property_type_sold',
    requiredPropertyType: 'villa',
    targetValue: 1,
  },
  {
    id: 'm_apartment_sale',
    title: 'Bâtisseur Urbain',
    description: 'Construire et vendre un Immeuble Résidentiel.',
    rewardCoins: 24000,
    rewardXp: 850,
    rewardReputation: 30,
    targetType: 'property_type_sold',
    requiredPropertyType: 'apartment',
    targetValue: 1,
  },
  {
    id: 'm_office_sale',
    title: 'Promoteur Tertiaire',
    description: 'Construire et vendre une Tour de Bureaux.',
    rewardCoins: 42000,
    rewardXp: 1350,
    rewardReputation: 40,
    targetType: 'property_type_sold',
    requiredPropertyType: 'office',
    targetValue: 1,
  },
  {
    id: 'm_shopping_sale',
    title: 'Magnat Commercial',
    description: 'Construire et vendre un Centre Commercial.',
    rewardCoins: 75000,
    rewardXp: 2200,
    rewardReputation: 55,
    targetType: 'property_type_sold',
    requiredPropertyType: 'shopping_center',
    targetValue: 1,
  },
  {
    id: 'm_hotel_sale',
    title: 'Légende Hôtelière',
    description: 'Construire et vendre un Grand Hôtel.',
    rewardCoins: 135000,
    rewardXp: 3600,
    rewardReputation: 80,
    targetType: 'property_type_sold',
    requiredPropertyType: 'hotel',
    targetValue: 1,
  },
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  { id: 'ach_landowner', title: 'Propriétaire Foncier', description: 'Acheter votre premier terrain.' },
  { id: 'ach_first_flip', title: 'Premier Bénéfice', description: 'Conclure votre première vente immobilière.' },
  { id: 'ach_serial_dev', title: 'Promoteur Actif', description: 'Vendre 5 biens immobiliers.' },
  { id: 'ach_team_builder', title: 'Direction Générale', description: 'Employer 3 collaborateurs ou plus.' },
  { id: 'ach_profit_50k', title: 'Cap des 50K', description: 'Cumuler 50 000 Coins de bénéfices nets.' },
  { id: 'ach_profit_250k', title: 'Magnat Immobilier', description: 'Cumuler 250 000 Coins de bénéfices nets.' },
  { id: 'ach_portfolio_4', title: 'Portefeuille Étendu', description: 'Détenir 4 terrains ou plus simultanément.' },
  { id: 'ach_luxury_spec', title: 'Architecte de Prestige', description: 'Livrer un projet en Luxe Signature.' },
  { id: 'ach_commercial_deal', title: 'Transaction Institutionnelle', description: 'Vendre une Tour de Bureaux ou un Centre Commercial.' },
  { id: 'ach_hotel_crown', title: 'Couronne Touristique', description: 'Vendre un Grand Hôtel à un investisseur.' },
  { id: 'ach_million_sales', title: 'Millionnaire du Béton', description: 'Atteindre 1 000 000 Coins de ventes brutes.' },
];

export function getXpForNextLevel(level: number): number {
  return Math.floor(240 * Math.pow(1.58, level - 1));
}
