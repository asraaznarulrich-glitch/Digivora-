import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BuildDock } from './components/BuildDock';
import { BuildingInspector } from './components/BuildingInspector';
import {
  CityViewport,
  CityViewportHandle,
  DraftPropertyPreview,
} from './components/CityViewport';
import { CompanyHubModal } from './components/CompanyHubModal';
import { DistrictInspector } from './components/DistrictInspector';
import { ManagementModals } from './components/ManagementModals';
import { PropertyStudioModal } from './components/PropertyStudioModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { TutorialOverlay } from './components/TutorialOverlay';
import {
  ACHIEVEMENTS,
  CITY_PLOTS,
  COMPANY_UPGRADES,
  DAILY_MISSIONS,
  DEFAULT_CUSTOMIZATION,
  FACADE_STYLES,
  FINISH_TIERS,
  GRID_SNAP_STEP,
  LISTING_STRATEGIES,
  MARKET_TRENDS,
  MISSIONS,
  PAYROLL_CYCLE_MS,
  PLOT_BY_ID,
  PROPERTY_BY_TYPE,
  PROPERTY_CATALOG,
  STARTING_CAPITAL,
  URBAN_EVENTS,
} from './data/catalog';
import { audioEngine } from './services/audio';
import {
  applyXpAndLevelUp,
  clampOffsetsToPlot,
  computeCityDistrictStats,
  computeCompanyEffects,
  computeDynamicPlotPrice,
  computeEstimatedValueForProject,
  computeProjectFinancials,
  countClaimableMissions,
  evaluateCounterOffer,
  evaluateNewAchievements,
  formatCoins,
  generateBuyerOffer,
  getCandidateByTemplate,
  getDailyMissionProgress,
  getMissionProgress,
  getPlotProximityBonusPct,
  getUpgradeCost,
  isPlotUnlocked,
  validateBuildingPlacement,
} from './services/economy';
import {
  clearSaveState,
  createInitialSaveState,
  exportSaveBackupJson,
  getTodayDateKey,
  importSaveBackupJson,
  loadSaveState,
  persistSaveState,
  refreshDailyIfNeeded,
} from './services/storage';
import {
  ActiveModal,
  AudioSettings,
  CompanyUpgradeId,
  CompletedSaleRecord,
  DistrictId,
  FinanceCategory,
  FinanceRecord,
  FinanceSummaryState,
  GameScreenState,
  GameSettings,
  HiredEmployee,
  HubSection,
  ListingStrategy,
  LiveEnvironmentInfo,
  MarketTrendId,
  PropertyCustomization,
  PropertyProject,
  PropertyType,
  SaveState,
  ToastNotice,
  UrbanEventId,
} from './types/game';

const MARKET_TREND_CYCLE: MarketTrendId[] = [
  'balanced',
  'residential_boom',
  'commercial_surge',
  'luxury_rally',
];

const URBAN_EVENT_CYCLE: UrbanEventId[] = [
  'tourism_festival',
  'business_summit',
  'green_subsidy',
  'demographic_boom',
  'heritage_showcase',
];

function appendFinanceRecord(
  summary: FinanceSummaryState,
  ledger: FinanceRecord[],
  category: FinanceCategory,
  label: string,
  amount: number,
): { financeSummary: FinanceSummaryState; financeLedger: FinanceRecord[] } {
  const nextSummary = { ...summary };
  const abs = Math.abs(Math.round(amount));
  if (category === 'terrain') {
    if (amount < 0) nextSummary.landSpent += abs;
  } else if (category === 'materiaux') {
    if (amount < 0) nextSummary.materialsSpent += abs;
  } else if (category === 'main_oeuvre') {
    if (amount < 0) nextSummary.laborSpent += abs;
  } else if (category === 'entretien') {
    if (amount < 0) nextSummary.maintenanceSpent += abs;
  } else if (category === 'ameliorations') {
    if (amount < 0) nextSummary.upgradesSpent += abs;
  } else if (category === 'vente') {
    if (amount > 0) nextSummary.salesRevenue += abs;
  } else if (category === 'mission') {
    if (amount > 0) nextSummary.missionRevenue += abs;
  }

  const record: FinanceRecord = {
    id: `fin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    category,
    label,
    amount: Math.round(amount),
    timestamp: Date.now(),
  };

  return {
    financeSummary: nextSummary,
    financeLedger: [record, ...ledger].slice(0, 60),
  };
}

export default function App() {
  const viewportRef = useRef<CityViewportHandle | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [hasExistingSave, setHasExistingSave] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>(() => createInitialSaveState());
  const [screenState, setScreenState] = useState<GameScreenState>('title');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [hubSection, setHubSection] = useState<HubSection>('construction');
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [selectedDistrictId, setSelectedDistrictId] = useState<DistrictId | null>(null);
  const [liveEnv, setLiveEnv] = useState<LiveEnvironmentInfo>({
    weather: 'sunny',
    timeLabel: 'Journée',
    nightFactor: 0,
  });
  const [draftType, setDraftType] = useState<PropertyType>('house');
  const [draftCustom, setDraftCustom] = useState<PropertyCustomization>(() => ({
    ...DEFAULT_CUSTOMIZATION,
  }));
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isMoveMode, setIsMoveMode] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [studioProjectId, setStudioProjectId] = useState<string | null>(null);

  const saveStateRef = useRef(saveState);
  saveStateRef.current = saveState;

  const lastOfferSpawnRef = useRef<Map<string, number>>(new Map());
  const stage2NotifiedRef = useRef<Set<string>>(new Set());
  const txLockRef = useRef<Set<string>>(new Set());

  const acquireTxLock = useCallback((key: string, ttlMs = 450): boolean => {
    if (txLockRef.current.has(key)) return false;
    txLockRef.current.add(key);
    window.setTimeout(() => txLockRef.current.delete(key), ttlMs);
    return true;
  }, []);

  const pushToast = useCallback(
    (title: string, subtitle: string, tone: ToastNotice['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, subtitle, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    [],
  );

  // Initialize from localStorage on mount
  useEffect(() => {
    const loaded = loadSaveState();
    setSaveState(loaded.state);
    setHasExistingSave(loaded.hasExistingSave);
    audioEngine.updateSettings(loaded.state.audio);
    setIsReady(true);

    if (loaded.error) {
      pushToast('Information stockage', loaded.error, 'info');
    }

    return () => {
      audioEngine.dispose();
    };
  }, [pushToast]);

  const companyEffects = useMemo(
    () => computeCompanyEffects(saveState),
    [saveState],
  );

  const districtStats = useMemo(
    () => computeCityDistrictStats(saveState),
    [saveState],
  );

  const totalCityPopulation = useMemo(
    () =>
      (Object.keys(districtStats) as DistrictId[]).reduce(
        (sum, did) => sum + districtStats[did].population,
        0,
      ),
    [districtStats],
  );

  const unlockedPlotIds = useMemo(
    () =>
      CITY_PLOTS.filter((p) => isPlotUnlocked(p, saveState)).map((p) => p.id),
    [saveState],
  );

  const claimableMissionsCount = useMemo(
    () => countClaimableMissions(saveState),
    [saveState],
  );

  const activeConstructingCount = useMemo(
    () => saveState.projects.filter((p) => p.status === 'constructing').length,
    [saveState.projects],
  );

  const selectedProject = useMemo(
    () => saveState.projects.find((p) => p.plotId === selectedPlotId) ?? null,
    [saveState.projects, selectedPlotId],
  );

  const selectedPlotIsOwned = Boolean(
    selectedPlotId && saveState.ownedPlotIds.includes(selectedPlotId),
  );

  const selectedPlotIsUnlocked = useMemo(() => {
    if (!selectedPlotId) return false;
    const plot = PLOT_BY_ID[selectedPlotId];
    return plot ? isPlotUnlocked(plot, saveState) : false;
  }, [selectedPlotId, saveState]);

  const selectedPlotDynamicPrice = useMemo(() => {
    if (!selectedPlotId) return 0;
    const plot = PLOT_BY_ID[selectedPlotId];
    return plot
      ? computeDynamicPlotPrice(
          plot,
          saveState.projects,
          saveState.salesHistory,
          saveState.urbanEventId,
        )
      : 0;
  }, [selectedPlotId, saveState.projects, saveState.salesHistory, saveState.urbanEventId]);

  const selectedPlotProximityPct = useMemo(() => {
    if (!selectedPlotId) return 0;
    const plot = PLOT_BY_ID[selectedPlotId];
    return plot ? getPlotProximityBonusPct(plot, saveState.projects) : 0;
  }, [selectedPlotId, saveState.projects]);

  const draftPreview: DraftPropertyPreview | null = useMemo(() => {
    if (
      screenState !== 'playing' ||
      !selectedPlotId ||
      !selectedPlotIsOwned ||
      selectedProject !== null
    ) {
      return null;
    }
    return {
      plotId: selectedPlotId,
      type: draftType,
      customization: draftCustom,
    };
  }, [screenState, selectedPlotId, selectedPlotIsOwned, selectedProject, draftType, draftCustom]);

  const placementValidation = useMemo(() => {
    if (!draftPreview) return null;
    const plot = PLOT_BY_ID[draftPreview.plotId];
    if (!plot) return null;
    return validateBuildingPlacement(plot, draftPreview.type, draftPreview.customization);
  }, [draftPreview]);

  const pendingOffersCount = useMemo(
    () =>
      saveState.projects.reduce(
        (sum, p) => (p.status === 'listed' ? sum + p.offers.length : sum),
        0,
      ),
    [saveState.projects],
  );

  const triggerSave = useCallback((nextState: SaveState) => {
    setSaveStatus('saving');
    persistSaveState(nextState);
    window.setTimeout(() => setSaveStatus('saved'), 320);
  }, []);

  // Periodic auto-save + immediate flush on tab hide / close
  useEffect(() => {
    if (screenState !== 'playing') return;
    const flush = () => persistSaveState(saveStateRef.current);
    const onVisChange = () => {
      if (document.hidden) flush();
    };
    const timer = window.setInterval(flush, 4000);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisChange);
      flush();
    };
  }, [screenState]);

  const applyProgression = useCallback(
    (state: SaveState, addedXp: number): SaveState => {
      const result = applyXpAndLevelUp(state.level, state.xp, addedXp);
      if (result.leveledUp) {
        audioEngine.playLevelUp();
        const unlocked = PROPERTY_CATALOG.filter(
          (p) => p.unlockLevel > state.level && p.unlockLevel <= result.level,
        );
        const unlockMsg =
          unlocked.length > 0
            ? `Débloqué : ${unlocked.map((u) => u.name).join(', ')}`
            : 'Nouvelles parcelles et finitions accessibles !';
        pushToast(`Niveau ${result.level} atteint`, unlockMsg, 'gold');
      }
      return {
        ...state,
        level: result.level,
        xp: result.xp,
      };
    },
    [pushToast],
  );

  const checkAchievementsAndNotify = useCallback(
    (state: SaveState): SaveState => {
      const newAchs = evaluateNewAchievements(state);
      if (newAchs.length === 0) return state;
      newAchs.forEach((id) => {
        const ach = ACHIEVEMENTS.find((a) => a.id === id);
        if (ach) pushToast('Succès débloqué', ach.title, 'gold');
      });
      return {
        ...state,
        unlockedAchievements: [...state.unlockedAchievements, ...newAchs],
      };
    },
    [pushToast],
  );

  // Simulation Loop (Construction, Buyer Offers, Market Pulse & Payroll/Maintenance Cycle)
  useEffect(() => {
    if (!isReady || screenState !== 'playing') return;
    let lastPerf = performance.now();

    const interval = window.setInterval(() => {
      const nowPerf = performance.now();
      const dt = Math.min((nowPerf - lastPerf) / 1000, 0.5);
      lastPerf = nowPerf;
      const nowMs = Date.now();

      setSaveState((prev) => {
        let changed = false;
        let nextState = prev;
        let xpEarnedThisTick = 0;
        let repEarnedThisTick = 0;
        let completedCount = 0;

        const effects = computeCompanyEffects(prev);
        const liveDistrictStats = computeCityDistrictStats(prev);

        // 1. Rotate Market Trend every ~90s
        if (nowMs - prev.marketTrendUpdatedAt > 90000) {
          const idx = MARKET_TREND_CYCLE.indexOf(prev.marketTrend);
          const nextTrend = MARKET_TREND_CYCLE[(idx + 1) % MARKET_TREND_CYCLE.length];
          nextState = {
            ...nextState,
            marketTrend: nextTrend,
            marketTrendUpdatedAt: nowMs,
          };
          changed = true;
          pushToast('Tendance du marché', MARKET_TRENDS[nextTrend].label, 'info');
        }

        // 1b. Rotate Urban Event every ~78s
        if (nowMs - prev.urbanEventUpdatedAt > 78000) {
          const curIdx = prev.urbanEventId ? URBAN_EVENT_CYCLE.indexOf(prev.urbanEventId) : -1;
          const nextEventId = URBAN_EVENT_CYCLE[(curIdx + 1) % URBAN_EVENT_CYCLE.length];
          nextState = {
            ...nextState,
            urbanEventId: nextEventId,
            urbanEventUpdatedAt: nowMs,
          };
          changed = true;
          const evt = URBAN_EVENTS[nextEventId];
          pushToast(`Événement : ${evt.title}`, evt.description, 'gold');
        }

        // 2. Periodic Payroll & Property Maintenance Cycle (every 45s)
        if (nowMs - prev.lastPayrollAt >= PAYROLL_CYCLE_MS) {
          const totalDue = effects.cyclePayrollCost + effects.cycleMaintenanceCost;
          if (totalDue > 0) {
            const paid = Math.min(nextState.balance, totalDue);
            let finSum = nextState.financeSummary;
            let ledger = nextState.financeLedger;
            if (effects.cyclePayrollCost > 0 && paid > 0) {
              const laborPaid = Math.min(paid, effects.cyclePayrollCost);
              const res = appendFinanceRecord(
                finSum,
                ledger,
                'main_oeuvre',
                `Salaires équipe (${prev.employees.length})`,
                -laborPaid,
              );
              finSum = res.financeSummary;
              ledger = res.financeLedger;
            }
            const maintPaid = Math.max(0, paid - effects.cyclePayrollCost);
            if (maintPaid > 0) {
              const res = appendFinanceRecord(
                finSum,
                ledger,
                'entretien',
                `Entretien parcelles (${prev.ownedPlotIds.length})`,
                -maintPaid,
              );
              finSum = res.financeSummary;
              ledger = res.financeLedger;
            }
            nextState = {
              ...nextState,
              balance: Math.max(0, nextState.balance - paid),
              financeSummary: finSum,
              financeLedger: ledger,
              lastPayrollAt: nowMs,
            };
          } else {
            nextState = { ...nextState, lastPayrollAt: nowMs };
          }
          changed = true;
        }

        // 3. Active Constructions & Listed Property Offers
        if (prev.projects.length > 0) {
          const updatedProjects = prev.projects.map((p) => {
            if (p.status === 'constructing') {
              const plot = PLOT_BY_ID[p.plotId];
              const fin = plot
                ? computeProjectFinancials(
                    p.type,
                    p.customization,
                    plot,
                    nextState.marketTrend,
                    effects,
                    nextState.reputation,
                    p.landPaid,
                    nextState.urbanEventId,
                    liveDistrictStats,
                  )
                : null;
              const duration = fin ? fin.buildDurationSeconds : 14;
              const speedMult = p.speedBoosted ? 2.5 : 1;
              const deltaPct = (100 / duration) * speedMult * dt;

              if (!p.stage2Funded && p.progress >= 50) {
                return p;
              }

              const cap = p.stage2Funded ? 100 : 50;
              const nextProg = Math.min(cap, p.progress + deltaPct);

              if (nextProg !== p.progress) {
                changed = true;
                if (!p.stage2Funded && nextProg >= 50 && !stage2NotifiedRef.current.has(p.id)) {
                  stage2NotifiedRef.current.add(p.id);
                  const cat = PROPERTY_BY_TYPE[p.type];
                  pushToast(
                    'Phase 2 requise (50%)',
                    `${cat.name} en attente des fonds pour terminer.`,
                    'info',
                  );
                }

                if (p.stage2Funded && nextProg >= 100) {
                  const cat = PROPERTY_BY_TYPE[p.type];
                  const finishDef = FINISH_TIERS[p.customization.finishTier];
                  xpEarnedThisTick += cat.xpOnComplete;
                  repEarnedThisTick += Math.round(finishDef.repGain * effects.reputationMultiplier);
                  completedCount += 1;
                  audioEngine.playUpgrade();
                  pushToast(
                    'Construction terminée !',
                    `${cat.name} livré et prêt à mettre en vente.`,
                    'emerald',
                  );
                  return {
                    ...p,
                    status: 'completed' as const,
                    progress: 100,
                    completedAt: nowMs,
                  };
                }

                return { ...p, progress: nextProg };
              }
              return p;
            }

            if (p.status === 'listed') {
              const validOffers = p.offers.filter((o) => o.expiresAt > nowMs);
              const expiredAny = validOffers.length !== p.offers.length;
              let nextOffers = validOffers;

              const strategy = LISTING_STRATEGIES[p.listingStrategy];
              const evtOfferSpeedMult = nextState.urbanEventId
                ? Math.max(0.7, 1 - URBAN_EVENTS[nextState.urbanEventId].offerSpeedBonusPct / 100)
                : 1;
              const lastSpawn = lastOfferSpawnRef.current.get(p.id) ?? p.listedAt ?? nowMs;
              const intervalMs =
                strategy.offerIntervalSec * effects.offerIntervalMult * evtOfferSpeedMult * 1000;
              const firstOfferWait = p.offers.length === 0 ? 2100 : intervalMs;

              if (nextOffers.length < 3 && nowMs - lastSpawn >= firstOfferWait) {
                const newOffer = generateBuyerOffer(
                  p,
                  nextState.marketTrend,
                  effects,
                  nextState.reputation,
                  nextState.urbanEventId,
                  liveDistrictStats,
                );
                nextOffers = [...nextOffers, newOffer];
                lastOfferSpawnRef.current.set(p.id, nowMs);
                changed = true;
                const cat = PROPERTY_BY_TYPE[p.type];
                pushToast(
                  `Nouvelle offre · ${cat.name}`,
                  `${newOffer.buyerName} propose ${formatCoins(newOffer.offerPrice)} Coins`,
                  'gold',
                );
              } else if (expiredAny) {
                changed = true;
              }

              if (changed) {
                return { ...p, offers: nextOffers };
              }
            }

            return p;
          });

          if (changed) {
            nextState = {
              ...nextState,
              projects: updatedProjects,
              reputation: nextState.reputation + repEarnedThisTick,
              stats: {
                ...nextState.stats,
                propertiesCompleted: nextState.stats.propertiesCompleted + completedCount,
              },
            };
          }
        }

        if (!changed) return prev;

        if (xpEarnedThisTick > 0) {
          nextState = applyProgression(nextState, xpEarnedThisTick);
        }
        nextState = checkAchievementsAndNotify(nextState);
        if (completedCount > 0 && !prev.tutorialCompleted) {
          setTutorialStep((s) => (s === 2 ? 3 : s));
        }
        return nextState;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, [isReady, screenState, pushToast, applyProgression, checkAchievementsAndNotify]);

  // Actions
  const handleStartGame = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClick();
    setScreenState('playing');
  }, []);

  const handleNewGame = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClick();
    clearSaveState();
    const fresh = createInitialSaveState();
    fresh.audio = saveStateRef.current.audio;
    setSaveState(fresh);
    setHasExistingSave(false);
    setSelectedPlotId(null);
    setSelectedDistrictId(null);
    setTutorialStep(0);
    lastOfferSpawnRef.current.clear();
    stage2NotifiedRef.current.clear();
    txLockRef.current.clear();
    triggerSave(fresh);
    setScreenState('playing');
    pushToast('Nouvelle société créée', `Capital initial : ${formatCoins(STARTING_CAPITAL)} Coins`, 'info');
  }, [pushToast, triggerSave]);

  const handleOpenHub = useCallback((tab: HubSection) => {
    audioEngine.unlock();
    audioEngine.playClick();
    setHubSection(tab);
    setActiveModal('hub');
  }, []);

  const handleBuyLand = useCallback(
    (plotId: string) => {
      if (!acquireTxLock(`buy_land_${plotId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const plot = PLOT_BY_ID[plotId];
      if (!plot || current.ownedPlotIds.includes(plotId)) return;

      if (!isPlotUnlocked(plot, current)) {
        audioEngine.playError();
        pushToast(
          'Quartier verrouillé',
          `Requis : Niveau ${plot.unlockLevel} et ${plot.unlockReputation} pts de réputation.`,
          'info',
        );
        return;
      }

      const dynamicPrice = computeDynamicPlotPrice(
        plot,
        current.projects,
        current.salesHistory,
        current.urbanEventId,
      );
      if (current.balance < dynamicPrice) {
        audioEngine.playError();
        pushToast('Capital insuffisant', `Cette parcelle coûte ${formatCoins(dynamicPrice)} Coins.`, 'info');
        return;
      }

      const finLog = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'terrain',
        `Achat terrain · ${plot.district} #${plot.index + 1}`,
        -dynamicPrice,
      );

      let nextState: SaveState = {
        ...current,
        balance: current.balance - dynamicPrice,
        ownedPlotIds: [...current.ownedPlotIds, plotId],
        financeSummary: finLog.financeSummary,
        financeLedger: finLog.financeLedger,
        stats: {
          ...current.stats,
          totalLandBought: current.stats.totalLandBought + dynamicPrice,
        },
      };
      nextState = applyProgression(nextState, 40);
      nextState = checkAchievementsAndNotify(nextState);

      audioEngine.playBuild();
      setSaveState(nextState);
      triggerSave(nextState);
      if (!current.tutorialCompleted) {
        setTutorialStep((s) => (s === 0 ? 1 : s));
      }
      pushToast('Terrain acquis', `${plot.district} · Parcelle #${plot.index + 1}`, 'emerald');
    },
    [acquireTxLock, applyProgression, checkAchievementsAndNotify, pushToast, triggerSave],
  );

  const handleSellEmptyLand = useCallback(
    (plotId: string) => {
      if (!acquireTxLock(`sell_land_${plotId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const plot = PLOT_BY_ID[plotId];
      if (!plot || !current.ownedPlotIds.includes(plotId)) return;
      if (current.projects.some((p) => p.plotId === plotId)) return;

      const dynamicPrice = computeDynamicPlotPrice(
        plot,
        current.projects,
        current.salesHistory,
        current.urbanEventId,
      );
      const refund = Math.round(dynamicPrice * 0.85);
      const finLog = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'vente',
        `Revente terrain nu · ${plot.district} #${plot.index + 1}`,
        refund,
      );

      const nextState: SaveState = {
        ...current,
        balance: current.balance + refund,
        ownedPlotIds: current.ownedPlotIds.filter((id) => id !== plotId),
        financeSummary: finLog.financeSummary,
        financeLedger: finLog.financeLedger,
      };
      audioEngine.playClick();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast('Terrain revendu', `+${formatCoins(refund)} Coins crédités`, 'info');
    },
    [acquireTxLock, pushToast, triggerSave],
  );

  const handleChangeDraftType = useCallback(
    (type: PropertyType) => {
      audioEngine.unlock();
      audioEngine.playClick();
      const cat = PROPERTY_BY_TYPE[type];
      setDraftType(type);
      setDraftCustom((prev) => {
        const next = { ...prev, floors: cat.defaultFloors };
        if (selectedPlotId) {
          const plot = PLOT_BY_ID[selectedPlotId];
          if (plot) {
            const clamped = clampOffsetsToPlot(plot, type, next, next.offsetX, next.offsetZ);
            next.offsetX = clamped.offsetX;
            next.offsetZ = clamped.offsetZ;
          }
        }
        return next;
      });
    },
    [selectedPlotId],
  );

  const handleChangeDraftCustom = useCallback((patch: Partial<PropertyCustomization>) => {
    audioEngine.unlock();
    audioEngine.playClick();
    setDraftCustom((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleMoveDraftOffset = useCallback(
    (plotId: string, desiredX: number, desiredZ: number) => {
      const plot = PLOT_BY_ID[plotId];
      if (!plot) return;
      setDraftCustom((prev) => {
        const clamped = clampOffsetsToPlot(plot, draftType, prev, desiredX, desiredZ);
        if (clamped.offsetX === prev.offsetX && clamped.offsetZ === prev.offsetZ) {
          return prev;
        }
        return { ...prev, offsetX: clamped.offsetX, offsetZ: clamped.offsetZ };
      });
    },
    [draftType],
  );

  const handleMoveDraftStep = useCallback(
    (dx: number, dz: number) => {
      if (!selectedPlotId) return;
      const plot = PLOT_BY_ID[selectedPlotId];
      if (!plot) return;
      audioEngine.unlock();
      audioEngine.playClick();
      setDraftCustom((prev) => {
        const clamped = clampOffsetsToPlot(
          plot,
          draftType,
          prev,
          prev.offsetX + dx * GRID_SNAP_STEP,
          prev.offsetZ + dz * GRID_SNAP_STEP,
        );
        return { ...prev, offsetX: clamped.offsetX, offsetZ: clamped.offsetZ };
      });
    },
    [selectedPlotId, draftType],
  );

  const handleCenterDraft = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClick();
    setDraftCustom((prev) => ({ ...prev, offsetX: 0, offsetZ: 0 }));
  }, []);

  const handleCancelPlacement = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClick();
    setIsMoveMode(false);
    setDraftCustom((prev) => ({ ...prev, offsetX: 0, offsetZ: 0 }));
    setSelectedPlotId(null);
  }, []);

  const handleStartConstruction = useCallback(
    (plotId: string) => {
      if (!acquireTxLock(`build_${plotId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const plot = PLOT_BY_ID[plotId];
      if (!plot || !current.ownedPlotIds.includes(plotId)) return;
      if (current.projects.some((p) => p.plotId === plotId)) return;

      const effects = computeCompanyEffects(current);
      const constructingCount = current.projects.filter((p) => p.status === 'constructing').length;
      if (constructingCount >= effects.maxConcurrentProjects) {
        audioEngine.playError();
        pushToast(
          'Capacité chantiers atteinte',
          `Maximum ${effects.maxConcurrentProjects} chantier(s) simultané(s). Recrutez un Ingénieur ou achetez une licence.`,
          'info',
        );
        return;
      }

      const cat = PROPERTY_BY_TYPE[draftType];
      if (current.level < cat.unlockLevel) {
        audioEngine.playError();
        pushToast('Plan verrouillé', `Atteignez le Niveau ${cat.unlockLevel} pour ${cat.name}.`, 'info');
        return;
      }

      const styleDef = FACADE_STYLES[draftCustom.facadeStyle];
      const finishDef = FINISH_TIERS[draftCustom.finishTier];
      if (current.level < styleDef.unlockLevel || current.level < finishDef.unlockLevel) {
        audioEngine.playError();
        pushToast('Style ou finition verrouillé', 'Montez de niveau pour débloquer cette option.', 'info');
        return;
      }

      const validation = validateBuildingPlacement(plot, draftType, draftCustom);
      if (!validation.valid) {
        audioEngine.playError();
        pushToast('Emplacement invalide', validation.reason || 'Ajustez la taille ou la position.', 'info');
        return;
      }

      const liveDistStats = computeCityDistrictStats(current);
      const dynLandPrice = computeDynamicPlotPrice(
        plot,
        current.projects,
        current.salesHistory,
        current.urbanEventId,
      );
      const fin = computeProjectFinancials(
        draftType,
        draftCustom,
        plot,
        current.marketTrend,
        effects,
        current.reputation,
        dynLandPrice,
        current.urbanEventId,
        liveDistStats,
      );
      if (current.balance < fin.stage1Cost) {
        audioEngine.playError();
        pushToast(
          'Capital insuffisant',
          `Phase 1 requiert ${formatCoins(fin.stage1Cost)} Coins.`,
          'info',
        );
        return;
      }

      const stage1Mat = Math.round(fin.materialsCost * 0.5);
      const stage1Lab = fin.stage1Cost - stage1Mat;

      const log1 = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'materiaux',
        `Matériaux Phase 1 · ${cat.name}`,
        -stage1Mat,
      );
      const log2 = appendFinanceRecord(
        log1.financeSummary,
        log1.financeLedger,
        'main_oeuvre',
        `Main-d’œuvre Phase 1 · ${cat.name}`,
        -stage1Lab,
      );

      const newProject: PropertyProject = {
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        plotId,
        type: draftType,
        customization: { ...draftCustom },
        status: 'constructing',
        landPaid: dynLandPrice,
        materialsCost: fin.materialsCost,
        laborCost: fin.laborCost,
        totalBudget: fin.constructionBudget,
        paidBudget: fin.stage1Cost,
        stage2Funded: false,
        progress: 4,
        speedBoosted: false,
        startedAt: Date.now(),
        completedAt: null,
        listedAt: null,
        listingStrategy: 'market',
        askingPrice: fin.estimatedMarketValue,
        offers: [],
      };

      const baseDaily = refreshDailyIfNeeded(current.daily);
      let nextState: SaveState = {
        ...current,
        balance: current.balance - fin.stage1Cost,
        projects: [...current.projects, newProject],
        financeSummary: log2.financeSummary,
        financeLedger: log2.financeLedger,
        daily: {
          ...baseDaily,
          constructionsStarted: baseDaily.constructionsStarted + 1,
        },
        stats: {
          ...current.stats,
          totalConstructionSpent: current.stats.totalConstructionSpent + fin.stage1Cost,
        },
      };
      nextState = applyProgression(nextState, 45);
      nextState = checkAchievementsAndNotify(nextState);

      audioEngine.playBuild();
      setIsMoveMode(false);
      setSaveState(nextState);
      triggerSave(nextState);
      if (!current.tutorialCompleted) {
        setTutorialStep((s) => (s === 1 ? 2 : s));
      }
      pushToast('Chantier démarré', `${cat.name} Phase 1 lancée (-${formatCoins(fin.stage1Cost)})`, 'emerald');
    },
    [acquireTxLock, draftType, draftCustom, applyProgression, checkAchievementsAndNotify, pushToast, triggerSave],
  );

  const handleCancelConstruction = useCallback(
    (projectId: string) => {
      if (!acquireTxLock(`cancel_${projectId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const proj = current.projects.find((p) => p.id === projectId);
      if (!proj || proj.status !== 'constructing') return;

      const refund = Math.round(proj.paidBudget * 0.65);
      const cat = PROPERTY_BY_TYPE[proj.type];
      const finLog = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'mission',
        `Remboursement chantier · ${cat.name}`,
        refund,
      );

      const nextState: SaveState = {
        ...current,
        balance: current.balance + refund,
        projects: current.projects.filter((p) => p.id !== projectId),
        financeSummary: finLog.financeSummary,
        financeLedger: finLog.financeLedger,
      };
      lastOfferSpawnRef.current.delete(projectId);
      stage2NotifiedRef.current.delete(projectId);

      audioEngine.playClick();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast('Chantier annulé', `+${formatCoins(refund)} Coins récupérés.`, 'info');
    },
    [acquireTxLock, pushToast, triggerSave],
  );

  const handleFundStage2 = useCallback(
    (projectId: string) => {
      if (!acquireTxLock(`stage2_${projectId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const proj = current.projects.find((p) => p.id === projectId);
      if (!proj || proj.stage2Funded) return;

      const remaining = Math.max(0, proj.totalBudget - proj.paidBudget);
      if (current.balance < remaining) {
        audioEngine.playError();
        pushToast('Capital insuffisant', `Phase 2 requiert ${formatCoins(remaining)} Coins.`, 'info');
        return;
      }

      const cat = PROPERTY_BY_TYPE[proj.type];
      const matRem = Math.round(remaining * 0.62);
      const labRem = remaining - matRem;
      const log1 = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'materiaux',
        `Matériaux Phase 2 · ${cat.name}`,
        -matRem,
      );
      const log2 = appendFinanceRecord(
        log1.financeSummary,
        log1.financeLedger,
        'main_oeuvre',
        `Main-d’œuvre Phase 2 · ${cat.name}`,
        -labRem,
      );

      const nextState: SaveState = {
        ...current,
        balance: current.balance - remaining,
        projects: current.projects.map((p) =>
          p.id === projectId ? { ...p, paidBudget: p.totalBudget, stage2Funded: true } : p,
        ),
        financeSummary: log2.financeSummary,
        financeLedger: log2.financeLedger,
        stats: {
          ...current.stats,
          totalConstructionSpent: current.stats.totalConstructionSpent + remaining,
        },
      };

      audioEngine.playUpgrade();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast('Phase 2 financée', 'Finitions et toiture en cours !', 'emerald');
    },
    [acquireTxLock, pushToast, triggerSave],
  );

  const handleSpeedBoost = useCallback(
    (projectId: string) => {
      if (!acquireTxLock(`boost_${projectId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const proj = current.projects.find((p) => p.id === projectId);
      if (!proj || proj.speedBoosted) return;

      const cat = PROPERTY_BY_TYPE[proj.type];
      const cost = Math.max(500, Math.round(cat.baseConstructionCost * 0.08));
      if (current.balance < cost) {
        audioEngine.playError();
        pushToast('Capital insuffisant', `Équipe Express : ${formatCoins(cost)} Coins.`, 'info');
        return;
      }

      const log = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'main_oeuvre',
        `Équipe Express ×2.5 · ${cat.name}`,
        -cost,
      );

      const nextState: SaveState = {
        ...current,
        balance: current.balance - cost,
        projects: current.projects.map((p) =>
          p.id === projectId ? { ...p, speedBoosted: true } : p,
        ),
        financeSummary: log.financeSummary,
        financeLedger: log.financeLedger,
        stats: {
          ...current.stats,
          totalConstructionSpent: current.stats.totalConstructionSpent + cost,
        },
      };

      audioEngine.playUpgrade();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast('Équipe Express engagée', 'Vitesse de construction multipliée par 2,5 !', 'gold');
    },
    [acquireTxLock, pushToast, triggerSave],
  );

  const handleRotateProject = useCallback(
    (projectId: string, delta: 1 | -1) => {
      audioEngine.unlock();
      audioEngine.playClick();
      setSaveState((prev) => {
        const next: SaveState = {
          ...prev,
          projects: prev.projects.map((p) => {
            if (p.id !== projectId) return p;
            const nextSteps = (((p.customization.rotationSteps + delta + 4) % 4) as
              | 0
              | 1
              | 2
              | 3);
            return {
              ...p,
              customization: { ...p.customization, rotationSteps: nextSteps },
            };
          }),
        };
        triggerSave(next);
        return next;
      });
    },
    [triggerSave],
  );

  const handleStudioPurchase = useCallback((projectId: string, amount: number, label: string): boolean => {
    if (!Number.isFinite(amount) || amount <= 0 || !acquireTxLock(`studio_${projectId}_${label}`, 250)) return false;
    const current = saveStateRef.current;
    const project = current.projects.find((p) => p.id === projectId);
    const cost = Math.round(amount);
    if (!project || project.status !== 'completed' || current.balance < cost) return false;
    const log = appendFinanceRecord(current.financeSummary, current.financeLedger, 'materiaux', label, -cost);
    const next: SaveState = {
      ...current,
      balance: current.balance - cost,
      projects: current.projects.map((p) => p.id === projectId
        ? { ...p, totalBudget: p.totalBudget + cost, paidBudget: p.paidBudget + cost }
        : p),
      financeSummary: log.financeSummary,
      financeLedger: log.financeLedger,
      stats: { ...current.stats, totalConstructionSpent: current.stats.totalConstructionSpent + cost },
    };
    setSaveState(next);
    triggerSave(next);
    pushToast('Aménagement acheté', `-${formatCoins(cost)} Coins · ${label}`, 'emerald');
    return true;
  }, [acquireTxLock, pushToast, triggerSave]);

  const handleRefurbishProject = useCallback(
    (projectId: string, patch: Partial<PropertyCustomization>) => {
      if (!acquireTxLock(`refurb_${projectId}`, 250)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const proj = current.projects.find((p) => p.id === projectId);
      if (!proj || proj.status !== 'completed') return;

      const cat = PROPERTY_BY_TYPE[proj.type];
      if (patch.finishTier) {
        const targetTier = FINISH_TIERS[patch.finishTier];
        if (current.level < targetTier.unlockLevel) {
          audioEngine.playError();
          pushToast('Finition verrouillée', `Débloque au Niveau ${targetTier.unlockLevel}.`, 'info');
          return;
        }
      }

      const upgradeCost =
        patch.finishTier && patch.finishTier !== proj.customization.finishTier
          ? Math.round(cat.baseConstructionCost * 0.18)
          : 0;

      if (current.balance < upgradeCost) {
        audioEngine.playError();
        pushToast('Capital insuffisant', `Rénovation : ${formatCoins(upgradeCost)} Coins.`, 'info');
        return;
      }

      const finLog =
        upgradeCost > 0
          ? appendFinanceRecord(
              current.financeSummary,
              current.financeLedger,
              'materiaux',
              `Rénovation finitions · ${cat.name}`,
              -upgradeCost,
            )
          : {
              financeSummary: current.financeSummary,
              financeLedger: current.financeLedger,
            };

      const nextState: SaveState = {
        ...current,
        balance: current.balance - upgradeCost,
        projects: current.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                totalBudget: p.totalBudget + upgradeCost,
                paidBudget: p.paidBudget + upgradeCost,
                customization: { ...p.customization, ...patch },
              }
            : p,
        ),
        financeSummary: finLog.financeSummary,
        financeLedger: finLog.financeLedger,
        stats: {
          ...current.stats,
          totalConstructionSpent: current.stats.totalConstructionSpent + upgradeCost,
        },
      };

      audioEngine.playUpgrade();
      setSaveState(nextState);
      triggerSave(nextState);
      if (upgradeCost > 0) {
        pushToast('Finition améliorée', `Bien valorisé (-${formatCoins(upgradeCost)} Coins)`, 'emerald');
      }
    },
    [acquireTxLock, pushToast, triggerSave],
  );

  const handleListProperty = useCallback(
    (projectId: string, strategy: ListingStrategy) => {
      if (!acquireTxLock(`list_${projectId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const proj = current.projects.find((p) => p.id === projectId);
      if (!proj || proj.status !== 'completed') return;

      const effects = computeCompanyEffects(current);
      const liveDistStats = computeCityDistrictStats(current);
      const appraisal = computeEstimatedValueForProject(
        proj,
        current.marketTrend,
        effects,
        current.reputation,
        current.urbanEventId,
        liveDistStats,
      );
      const askingPrice =
        Math.round((appraisal * LISTING_STRATEGIES[strategy].askMult) / 100) * 100;
      const now = Date.now();
      lastOfferSpawnRef.current.set(projectId, now);

      const nextState: SaveState = {
        ...current,
        projects: current.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                status: 'listed',
                listedAt: now,
                listingStrategy: strategy,
                askingPrice,
                offers: [],
              }
            : p,
        ),
      };

      audioEngine.playClick();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast(
        'Bien mis en vente',
        `Prix affiché : ${formatCoins(askingPrice)} Coins · Attente d’offres`,
        'gold',
      );
    },
    [acquireTxLock, pushToast, triggerSave],
  );

  const handleDelistProperty = useCallback(
    (projectId: string) => {
      audioEngine.unlock();
      audioEngine.playClick();
      setSaveState((prev) => {
        const next: SaveState = {
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectId ? { ...p, status: 'completed', offers: [] } : p,
          ),
        };
        triggerSave(next);
        return next;
      });
    },
    [triggerSave],
  );

  const finalizePropertySale = useCallback(
    (projectId: string, offerId: string, overridePrice?: number) => {
      if (!acquireTxLock(`sell_${projectId}_${offerId}`, 900)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const proj = current.projects.find((p) => p.id === projectId);
      if (!proj || proj.status !== 'listed') return;

      const offer = proj.offers.find((o) => o.id === offerId);
      if (!offer) return;

      const finalPrice = overridePrice ?? offer.offerPrice;
      const cat = PROPERTY_BY_TYPE[proj.type];
      const totalInvested = proj.landPaid + proj.paidBudget;
      const netProfit = finalPrice - totalInvested;
      const roiPct = totalInvested > 0 ? Math.round((netProfit / totalInvested) * 100) : 0;

      const saleRecord: CompletedSaleRecord = {
        id: `sale_${Date.now()}`,
        plotId: proj.plotId,
        propertyType: proj.type,
        propertyName: cat.name,
        buyerName: offer.buyerName,
        totalInvested,
        salePrice: finalPrice,
        netProfit,
        roiPct,
        soldAt: Date.now(),
      };

      const finLog = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'vente',
        `Vente ${cat.name} à ${offer.buyerName}`,
        finalPrice,
      );

      const effects = computeCompanyEffects(current);
      const repBonus =
        (netProfit > 0 ? 5 : 1) +
        Math.round(FINISH_TIERS[proj.customization.finishTier].repGain * 0.4 * effects.reputationMultiplier);

      const baseDaily = refreshDailyIfNeeded(current.daily);
      let nextState: SaveState = {
        ...current,
        balance: current.balance + finalPrice,
        reputation: current.reputation + repBonus,
        ownedPlotIds: current.ownedPlotIds.filter((id) => id !== proj.plotId),
        projects: current.projects.filter((p) => p.id !== projectId),
        salesHistory: [saleRecord, ...current.salesHistory].slice(0, 60),
        financeSummary: finLog.financeSummary,
        financeLedger: finLog.financeLedger,
        daily: {
          ...baseDaily,
          propertiesSold: baseDaily.propertiesSold + 1,
          profitEarned: baseDaily.profitEarned + Math.max(0, netProfit),
        },
        stats: {
          ...current.stats,
          totalGrossSales: current.stats.totalGrossSales + finalPrice,
          totalNetProfit: current.stats.totalNetProfit + netProfit,
          propertiesSold: current.stats.propertiesSold + 1,
          bestFlipProfit: Math.max(current.stats.bestFlipProfit, netProfit),
        },
      };

      nextState = applyProgression(nextState, cat.xpOnSell);
      nextState = checkAchievementsAndNotify(nextState);

      audioEngine.playCollect();
      viewportRef.current?.spawnCoinBurst(proj.plotId, `+${formatCoins(finalPrice)}`);
      lastOfferSpawnRef.current.delete(projectId);
      stage2NotifiedRef.current.delete(projectId);
      setSaveState(nextState);
      triggerSave(nextState);
      if (!current.tutorialCompleted) {
        setTutorialStep(3);
      }
      pushToast(
        `Vendu à ${offer.buyerName} !`,
        `+${formatCoins(finalPrice)} Coins (${netProfit >= 0 ? '+' : ''}${formatCoins(netProfit)} net · +${repBonus} Rép)`,
        'gold',
      );
    },
    [acquireTxLock, applyProgression, checkAchievementsAndNotify, pushToast, triggerSave],
  );

  const handleAcceptOffer = useCallback(
    (projectId: string, offerId: string) => {
      finalizePropertySale(projectId, offerId);
    },
    [finalizePropertySale],
  );

  const handleNegotiateOffer = useCallback(
    (projectId: string, offerId: string, counterPrice: number) => {
      if (!acquireTxLock(`neg_${offerId}`, 350)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const proj = current.projects.find((p) => p.id === projectId);
      if (!proj || proj.status !== 'listed') return;

      const offer = proj.offers.find((o) => o.id === offerId);
      if (!offer) return;

      const effects = computeCompanyEffects(current);
      const evaluation = evaluateCounterOffer(offer, counterPrice, effects);

      if (evaluation.outcome === 'accepted') {
        finalizePropertySale(projectId, offerId, evaluation.nextOfferPrice);
        return;
      }

      if (evaluation.outcome === 'rejected') {
        audioEngine.playError();
        setSaveState((prev) => {
          const next: SaveState = {
            ...prev,
            projects: prev.projects.map((p) =>
              p.id === projectId
                ? { ...p, offers: p.offers.filter((o) => o.id !== offerId) }
                : p,
            ),
          };
          triggerSave(next);
          return next;
        });
        pushToast('Négociation rompue', evaluation.note, 'info');
        return;
      }

      audioEngine.playClick();
      setSaveState((prev) => {
        const next: SaveState = {
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  offers: p.offers.map((o) =>
                    o.id === offerId
                      ? {
                          ...o,
                          offerPrice: evaluation.nextOfferPrice,
                          counterAttempts: o.counterAttempts + 1,
                          lastBuyerNote: evaluation.note,
                          expiresAt: Math.max(o.expiresAt, Date.now() + 30000),
                        }
                      : o,
                  ),
                }
              : p,
          ),
        };
        triggerSave(next);
        return next;
      });
      pushToast('Contre-proposition reçue', evaluation.note, 'emerald');
    },
    [acquireTxLock, finalizePropertySale, pushToast, triggerSave],
  );

  const handleRejectOffer = useCallback(
    (projectId: string, offerId: string) => {
      audioEngine.unlock();
      audioEngine.playClick();
      setSaveState((prev) => {
        const next: SaveState = {
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectId
              ? { ...p, offers: p.offers.filter((o) => o.id !== offerId) }
              : p,
          ),
        };
        triggerSave(next);
        return next;
      });
    },
    [triggerSave],
  );

  const handleHireEmployee = useCallback(
    (templateId: string) => {
      if (!acquireTxLock(`hire_${templateId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const cand = getCandidateByTemplate(templateId);
      if (!cand) return;
      if (current.employees.some((e) => e.templateId === templateId)) return;

      if (current.reputation < cand.unlockReputation) {
        audioEngine.playError();
        pushToast(
          'Réputation insuffisante',
          `${cand.name} requiert ${cand.unlockReputation} pts de réputation.`,
          'info',
        );
        return;
      }

      if (current.balance < cand.hireCost) {
        audioEngine.playError();
        pushToast('Capital insuffisant', `Recrutement : ${formatCoins(cand.hireCost)} Coins.`, 'info');
        return;
      }

      const newEmp: HiredEmployee = {
        id: `emp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        templateId: cand.templateId,
        name: cand.name,
        role: cand.role,
        level: 1,
        salaryPerCycle: cand.salaryPerCycle,
        hiredAt: Date.now(),
      };

      const finLog = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'main_oeuvre',
        `Recrutement · ${cand.name}`,
        -cand.hireCost,
      );

      let nextState: SaveState = {
        ...current,
        balance: current.balance - cand.hireCost,
        employees: [...current.employees, newEmp],
        financeSummary: finLog.financeSummary,
        financeLedger: finLog.financeLedger,
      };
      nextState = checkAchievementsAndNotify(nextState);

      audioEngine.playUpgrade();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast('Collaborateur recruté', `${cand.name} (${cand.bonusLabel})`, 'emerald');
    },
    [acquireTxLock, checkAchievementsAndNotify, pushToast, triggerSave],
  );

  const handleFireEmployee = useCallback(
    (employeeId: string) => {
      if (!acquireTxLock(`fire_${employeeId}`)) return;
      audioEngine.unlock();
      audioEngine.playClick();
      const current = saveStateRef.current;
      const target = current.employees.find((e) => e.id === employeeId);
      if (!target) return;

      const nextState: SaveState = {
        ...current,
        employees: current.employees.filter((e) => e.id !== employeeId),
      };
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast('Contrat terminé', `${target.name} a quitté la société.`, 'info');
    },
    [acquireTxLock, pushToast, triggerSave],
  );

  const handleSettlePayroll = useCallback(() => {
    if (!acquireTxLock('payroll_manual')) return;
    audioEngine.unlock();
    const current = saveStateRef.current;
    const effects = computeCompanyEffects(current);
    const due = effects.cyclePayrollCost;
    if (due <= 0) return;

    if (current.balance < due) {
      audioEngine.playError();
      pushToast('Capital insuffisant', `Masse salariale : ${formatCoins(due)} Coins.`, 'info');
      return;
    }

    const finLog = appendFinanceRecord(
      current.financeSummary,
      current.financeLedger,
      'main_oeuvre',
      `Paie manuelle (${current.employees.length} employés)`,
      -due,
    );

    const nextState: SaveState = {
      ...current,
      balance: current.balance - due,
      reputation: current.reputation + 2,
      financeSummary: finLog.financeSummary,
      financeLedger: finLog.financeLedger,
      lastPayrollAt: Date.now(),
    };
    audioEngine.playClick();
    setSaveState(nextState);
    triggerSave(nextState);
    pushToast('Paie versée', `-${formatCoins(due)} Coins · Moral équipe +2 Rép`, 'emerald');
  }, [acquireTxLock, pushToast, triggerSave]);

  const handlePurchaseUpgrade = useCallback(
    (upgradeId: CompanyUpgradeId) => {
      if (!acquireTxLock(`upg_${upgradeId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const def = COMPANY_UPGRADES[upgradeId];
      const curLevel = current.companyUpgrades[upgradeId] || 0;
      if (curLevel >= def.maxLevel) return;

      const cost = getUpgradeCost(upgradeId, curLevel);
      if (current.balance < cost) {
        audioEngine.playError();
        pushToast('Capital insuffisant', `${def.name} requiert ${formatCoins(cost)} Coins.`, 'info');
        return;
      }

      const finLog = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'ameliorations',
        `${def.name} (Niv ${curLevel + 1})`,
        -cost,
      );

      const nextState: SaveState = {
        ...current,
        balance: current.balance - cost,
        companyUpgrades: {
          ...current.companyUpgrades,
          [upgradeId]: curLevel + 1,
        },
        financeSummary: finLog.financeSummary,
        financeLedger: finLog.financeLedger,
      };
      audioEngine.playUpgrade();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast('Amélioration acquise', `${def.name} Niveau ${curLevel + 1}`, 'gold');
    },
    [acquireTxLock, pushToast, triggerSave],
  );

  const handleUpdateCompanyName = useCallback(
    (name: string) => {
      const clean = name.trim().slice(0, 32);
      if (!clean) return;
      audioEngine.unlock();
      audioEngine.playClick();
      setSaveState((prev) => {
        const next = { ...prev, companyName: clean };
        triggerSave(next);
        return next;
      });
      pushToast('Société renommée', clean, 'emerald');
    },
    [pushToast, triggerSave],
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      if (!acquireTxLock(`claim_m_${missionId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const mission = MISSIONS.find((m) => m.id === missionId);
      if (!mission || current.claimedMissions.includes(missionId)) return;

      const prog = getMissionProgress(mission, current);
      if (!prog.completed) return;

      const finLog = appendFinanceRecord(
        current.financeSummary,
        current.financeLedger,
        'mission',
        `Contrat · ${mission.title}`,
        mission.rewardCoins,
      );

      let nextState: SaveState = {
        ...current,
        balance: current.balance + mission.rewardCoins,
        reputation: current.reputation + mission.rewardReputation,
        claimedMissions: [...current.claimedMissions, missionId],
        financeSummary: finLog.financeSummary,
        financeLedger: finLog.financeLedger,
      };
      nextState = applyProgression(nextState, mission.rewardXp);
      nextState = checkAchievementsAndNotify(nextState);

      audioEngine.playLevelUp();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast(
        'Prime de contrat reçue',
        `+${formatCoins(mission.rewardCoins)} Coins · +${mission.rewardXp} XP · +${mission.rewardReputation} Rép`,
        'gold',
      );
    },
    [acquireTxLock, applyProgression, checkAchievementsAndNotify, pushToast, triggerSave],
  );

  const handleClaimDailyMission = useCallback(
    (dailyId: string) => {
      if (!acquireTxLock(`claim_dm_${dailyId}`)) return;
      audioEngine.unlock();
      const current = saveStateRef.current;
      const dailyMission = DAILY_MISSIONS.find((d) => d.id === dailyId);
      const freshDaily = refreshDailyIfNeeded(current.daily);
      if (!dailyMission || freshDaily.claimedIds.includes(dailyId)) return;

      const hydrated: SaveState = { ...current, daily: freshDaily };
      const prog = getDailyMissionProgress(dailyMission, hydrated);
      if (!prog.completed) return;

      const finLog = appendFinanceRecord(
        hydrated.financeSummary,
        hydrated.financeLedger,
        'mission',
        `Contrat quotidien · ${dailyMission.title}`,
        dailyMission.rewardCoins,
      );

      let nextState: SaveState = {
        ...hydrated,
        balance: hydrated.balance + dailyMission.rewardCoins,
        financeSummary: finLog.financeSummary,
        financeLedger: finLog.financeLedger,
        daily: {
          ...freshDaily,
          claimedIds: [...freshDaily.claimedIds, dailyId],
        },
      };
      nextState = applyProgression(nextState, dailyMission.rewardXp);
      nextState = checkAchievementsAndNotify(nextState);

      audioEngine.playLevelUp();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast(
        'Contrat quotidien validé',
        `+${formatCoins(dailyMission.rewardCoins)} Coins · +${dailyMission.rewardXp} XP`,
        'gold',
      );
    },
    [acquireTxLock, applyProgression, checkAchievementsAndNotify, pushToast, triggerSave],
  );

  const handleTutorialNext = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClick();
    if (tutorialStep >= 3) {
      setSaveState((prev) => {
        const next = { ...prev, tutorialCompleted: true };
        triggerSave(next);
        return next;
      });
      pushToast('Guide terminé', 'Développez votre empire immobilier sur Digivora !', 'emerald');
    } else {
      setTutorialStep((s) => s + 1);
    }
  }, [tutorialStep, pushToast, triggerSave]);

  const handleTutorialSkip = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClick();
    setSaveState((prev) => {
      const next = { ...prev, tutorialCompleted: true };
      triggerSave(next);
      return next;
    });
  }, [triggerSave]);

  const handleReplayTutorial = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClick();
    setActiveModal('none');
    setTutorialStep(0);
    setSaveState((prev) => {
      const next = { ...prev, tutorialCompleted: false };
      triggerSave(next);
      return next;
    });
  }, [triggerSave]);

  const handleSelectPlot = useCallback((plotId: string | null) => {
    audioEngine.unlock();
    audioEngine.playClick();
    setIsMoveMode(false);
    setSelectedPlotId(plotId);
    if (plotId) setSelectedDistrictId(null);
  }, []);

  const handleSelectDistrict = useCallback((districtId: DistrictId | null) => {
    audioEngine.unlock();
    audioEngine.playClick();
    setIsMoveMode(false);
    setSelectedDistrictId(districtId);
    if (districtId) {
      setSelectedPlotId(null);
      viewportRef.current?.focusDistrict(districtId);
    }
  }, []);

  const handleFocusPlot = useCallback((plotId: string) => {
    audioEngine.unlock();
    audioEngine.playClick();
    setIsMoveMode(false);
    setSelectedDistrictId(null);
    setSelectedPlotId(plotId);
    viewportRef.current?.focusPlot(plotId);
  }, []);

  const handleFocusDistrict = useCallback((districtId: DistrictId) => {
    audioEngine.unlock();
    audioEngine.playClick();
    setIsMoveMode(false);
    setSelectedPlotId(null);
    setSelectedDistrictId(districtId);
    viewportRef.current?.focusDistrict(districtId);
  }, []);

  const handleUpdateAudio = useCallback(
    (patch: Partial<AudioSettings>) => {
      audioEngine.unlock();
      setSaveState((prev) => {
        const nextAudio = { ...prev.audio, ...patch };
        audioEngine.updateSettings(nextAudio);
        const next = { ...prev, audio: nextAudio };
        triggerSave(next);
        return next;
      });
    },
    [triggerSave],
  );

  const handleUpdateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      setSaveState((prev) => {
        const next = {
          ...prev,
          settings: { ...prev.settings, ...patch },
        };
        triggerSave(next);
        return next;
      });
    },
    [triggerSave],
  );

  const handleToggleMute = useCallback(() => {
    const isCurrentlyMuted =
      !saveStateRef.current.audio.musicEnabled && !saveStateRef.current.audio.sfxEnabled;
    handleUpdateAudio({
      musicEnabled: isCurrentlyMuted,
      sfxEnabled: isCurrentlyMuted,
    });
  }, [handleUpdateAudio]);

  const handleExportSave = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClick();
    const json = exportSaveBackupJson(saveStateRef.current);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `digivora-tycoon-sauvegarde-${getTodayDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast('Sauvegarde exportée', 'Fichier JSON signé téléchargé.', 'emerald');
  }, [pushToast]);

  const handleImportSave = useCallback(
    (rawJson: string) => {
      audioEngine.unlock();
      const result = importSaveBackupJson(rawJson);
      if (!result.state) {
        audioEngine.playError();
        pushToast('Import refusé', result.error || 'Fichier de sauvegarde invalide.', 'info');
        return;
      }
      audioEngine.updateSettings(result.state.audio);
      setSaveState(result.state);
      setHasExistingSave(true);
      setSelectedPlotId(null);
      setActiveModal('none');
      viewportRef.current?.resetCamera();
      pushToast('Sauvegarde restaurée', 'Données vérifiées et chargées.', 'emerald');
    },
    [pushToast],
  );

  const handleResetPortfolio = useCallback(() => {
    clearSaveState();
    const fresh = createInitialSaveState();
    fresh.audio = saveStateRef.current.audio;
    setSaveState(fresh);
    setHasExistingSave(false);
    setSelectedPlotId(null);
    setSelectedDistrictId(null);
    setActiveModal('none');
    setTutorialStep(0);
    lastOfferSpawnRef.current.clear();
    stage2NotifiedRef.current.clear();
    txLockRef.current.clear();
    triggerSave(fresh);
    viewportRef.current?.resetCamera();
    pushToast('Partie réinitialisée', `Nouveau départ avec ${formatCoins(STARTING_CAPITAL)} Coins.`, 'info');
  }, [pushToast, triggerSave]);

  // Keyboard shortcuts
  useEffect(() => {
    if (screenState !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeModal !== 'none') {
          setActiveModal('none');
        } else if (isMoveMode) {
          setIsMoveMode(false);
        } else if (selectedPlotId) {
          setSelectedPlotId(null);
        } else if (selectedDistrictId) {
          setSelectedDistrictId(null);
        }
        return;
      }
      if (activeModal !== 'none') return;

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
        return;
      }

      if (draftPreview) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          handleMoveDraftStep(-1, 0);
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          handleMoveDraftStep(1, 0);
        } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          handleMoveDraftStep(0, -1);
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          e.preventDefault();
          handleMoveDraftStep(0, 1);
        } else if (e.key === 'r' || e.key === 'R') {
          handleChangeDraftCustom({
            rotationSteps: (((draftCustom.rotationSteps + 1) % 4) as 0 | 1 | 2 | 3),
          });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screenState,
    activeModal,
    selectedPlotId,
    selectedDistrictId,
    isMoveMode,
    draftPreview,
    draftCustom.rotationSteps,
    handleMoveDraftStep,
    handleChangeDraftCustom,
  ]);

  if (!isReady) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#081221] text-white">
        <div className="text-center">
          <div className="font-display text-2xl font-bold tracking-wide text-[#F5C451]">
            DIGIVORA TYCOON
          </div>
          <div className="mt-2 text-sm text-slate-300">Chargement de l’empire immobilier…</div>
        </div>
      </div>
    );
  }

  const isMuted = !saveState.audio.musicEnabled && !saveState.audio.sfxEnabled;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#081221]">
      <CityViewport
        ref={viewportRef}
        screenState={screenState}
        ownedPlotIds={saveState.ownedPlotIds}
        unlockedPlotIds={unlockedPlotIds}
        projects={saveState.projects}
        draftPreview={draftPreview}
        placementValid={placementValidation ? placementValidation.valid : true}
        isMoveMode={isMoveMode}
        selectedPlotId={selectedPlotId}
        selectedDistrictId={selectedDistrictId}
        districtStats={districtStats}
        activeUrbanEventId={saveState.urbanEventId}
        daylightMode={saveState.settings.daylightMode}
        dayNightCycle={saveState.settings.dayNightCycle}
        weatherMode={saveState.settings.weatherMode}
        graphicsQuality={saveState.settings.graphicsQuality}
        showFloatingBadges={saveState.settings.showFloatingBadges}
        onSelectPlot={handleSelectPlot}
        onSelectDistrict={handleSelectDistrict}
        onMoveDraftOffset={handleMoveDraftOffset}
        onEnvironmentUpdate={setLiveEnv}
      />

      {screenState === 'title' && (
        <TitleScreen
          hasExistingSave={hasExistingSave}
          savedBalance={saveState.balance}
          savedLevel={saveState.level}
          savedPlotsCount={saveState.ownedPlotIds.length}
          savedSoldCount={saveState.stats.propertiesSold}
          onStartGame={handleStartGame}
          onNewGame={handleNewGame}
        />
      )}

      {screenState === 'playing' && (
        <>
          <TopHud
            balance={saveState.balance}
            totalNetProfit={saveState.stats.totalNetProfit}
            reputation={saveState.reputation}
            totalPopulation={totalCityPopulation}
            activeConstructingCount={activeConstructingCount}
            maxConcurrentProjects={companyEffects.maxConcurrentProjects}
            pendingOffersCount={pendingOffersCount}
            marketTrend={saveState.marketTrend}
            activeUrbanEventId={saveState.urbanEventId}
            liveEnv={liveEnv}
            level={saveState.level}
            xp={saveState.xp}
            claimableMissionsCount={claimableMissionsCount}
            isMuted={isMuted}
            saveStatus={saveStatus}
            onToggleMute={handleToggleMute}
            onResetCamera={() => viewportRef.current?.resetCamera()}
            onOpenHub={handleOpenHub}
            onOpenModal={setActiveModal}
            onSelectDistrict={handleFocusDistrict}
          />

          <BuildingInspector
            selectedPlotId={selectedPlotId}
            isOwned={selectedPlotIsOwned}
            isUnlocked={selectedPlotIsUnlocked}
            dynamicLandPrice={selectedPlotDynamicPrice}
            proximityBonusPct={selectedPlotProximityPct}
            project={selectedProject}
            draftType={draftType}
            draftCustom={draftCustom}
            placementValidation={placementValidation}
            isMoveMode={isMoveMode}
            balance={saveState.balance}
            playerLevel={saveState.level}
            reputation={saveState.reputation}
            activeConstructingCount={activeConstructingCount}
            companyEffects={companyEffects}
            marketTrend={saveState.marketTrend}
            urbanEventId={saveState.urbanEventId}
            districtStats={districtStats}
            onClose={() => {
              setIsMoveMode(false);
              setSelectedPlotId(null);
            }}
            onBuyLand={handleBuyLand}
            onSellEmptyLand={handleSellEmptyLand}
            onChangeDraftType={handleChangeDraftType}
            onChangeDraftCustom={handleChangeDraftCustom}
            onToggleMoveMode={() => setIsMoveMode((m) => !m)}
            onMoveDraftStep={handleMoveDraftStep}
            onCenterDraft={handleCenterDraft}
            onCancelPlacement={handleCancelPlacement}
            onStartConstruction={handleStartConstruction}
            onCancelConstruction={handleCancelConstruction}
            onFundStage2={handleFundStage2}
            onSpeedBoost={handleSpeedBoost}
            onRotateProject={handleRotateProject}
            onRefurbishProject={handleRefurbishProject}
            onListProperty={handleListProperty}
            onDelistProperty={handleDelistProperty}
            onAcceptOffer={handleAcceptOffer}
            onRejectOffer={handleRejectOffer}
            onNegotiateOffer={handleNegotiateOffer}
          />

          {selectedProject?.status === 'completed' && (
            <button
              type="button"
              onClick={() => setStudioProjectId(selectedProject.id)}
              className="fixed bottom-24 left-3 z-30 flex min-h-11 items-center gap-2 rounded-xl border border-[#D4AF37]/70 bg-[#0A1628] px-4 text-xs font-extrabold text-[#F5C451] shadow-xl hover:bg-[#142744]"
            >
              <span>✦</span> Studio déco 3D
            </button>
          )}

          {!selectedPlotId && (
            <DistrictInspector
              districtId={selectedDistrictId}
              districtStats={districtStats}
              activeUrbanEventId={saveState.urbanEventId}
              saveState={saveState}
              onClose={() => setSelectedDistrictId(null)}
              onFocusDistrict={handleFocusDistrict}
              onFocusPlot={handleFocusPlot}
            />
          )}

          <BuildDock
            balance={saveState.balance}
            playerLevel={saveState.level}
            ownedPlotIds={saveState.ownedPlotIds}
            projects={saveState.projects}
            selectedPlotId={selectedPlotId}
            selectedDraftType={draftType}
            marketTrend={saveState.marketTrend}
            dockCollapsed={dockCollapsed}
            isPlacingOnOwnedPlot={Boolean(draftPreview)}
            isMoveMode={isMoveMode}
            canConfirmPlacement={Boolean(
              draftPreview &&
                activeConstructingCount < companyEffects.maxConcurrentProjects &&
                (placementValidation?.valid ?? true) &&
                saveState.level >= PROPERTY_BY_TYPE[draftType].unlockLevel &&
                saveState.balance >=
                  computeProjectFinancials(
                    draftType,
                    draftCustom,
                    PLOT_BY_ID[draftPreview.plotId],
                    saveState.marketTrend,
                    companyEffects,
                    saveState.reputation,
                    selectedPlotDynamicPrice,
                    saveState.urbanEventId,
                    districtStats,
                  ).stage1Cost,
            )}
            onToggleCollapse={() => setDockCollapsed((c) => !c)}
            onSelectBlueprint={(type) => {
              handleChangeDraftType(type);
              if (!selectedPlotId || !selectedPlotIsOwned || selectedProject !== null) {
                const projectPlots = new Set(saveState.projects.map((p) => p.plotId));
                const emptyOwned = saveState.ownedPlotIds.find((id) => !projectPlots.has(id));
                if (emptyOwned) {
                  setSelectedDistrictId(null);
                  setSelectedPlotId(emptyOwned);
                  viewportRef.current?.focusPlot(emptyOwned);
                } else {
                  pushToast(
                    'Sélectionnez un terrain',
                    'Achetez d’abord une parcelle disponible pour lancer votre projet.',
                    'info',
                  );
                }
              }
            }}
            onFocusPlot={handleFocusPlot}
            onZoomIn={() => viewportRef.current?.zoomCamera(0.82)}
            onZoomOut={() => viewportRef.current?.zoomCamera(1.22)}
            onRotateLeft={() => viewportRef.current?.rotateCamera(-Math.PI / 4)}
            onRotateRight={() => viewportRef.current?.rotateCamera(Math.PI / 4)}
            onToggleMoveMode={() => setIsMoveMode((m) => !m)}
            onMoveDraftStep={handleMoveDraftStep}
            onRotateDraftLeft={() =>
              handleChangeDraftCustom({
                rotationSteps: (((draftCustom.rotationSteps + 3) % 4) as 0 | 1 | 2 | 3),
              })
            }
            onRotateDraftRight={() =>
              handleChangeDraftCustom({
                rotationSteps: (((draftCustom.rotationSteps + 1) % 4) as 0 | 1 | 2 | 3),
              })
            }
            onConfirmPlacement={() => {
              if (draftPreview) handleStartConstruction(draftPreview.plotId);
            }}
            onCancelPlacement={handleCancelPlacement}
          />

          <CompanyHubModal
            isOpen={activeModal === 'hub'}
            activeTab={hubSection}
            saveState={saveState}
            companyEffects={companyEffects}
            districtStats={districtStats}
            unlockedPlotIds={unlockedPlotIds}
            onChangeTab={setHubSection}
            onClose={() => setActiveModal('none')}
            onFocusPlot={handleFocusPlot}
            onFocusDistrict={handleFocusDistrict}
            onBuyLand={handleBuyLand}
            onFundStage2={handleFundStage2}
            onSpeedBoost={handleSpeedBoost}
            onListProperty={handleListProperty}
            onAcceptOffer={handleAcceptOffer}
            onRejectOffer={handleRejectOffer}
            onNegotiateOffer={handleNegotiateOffer}
            onHireEmployee={handleHireEmployee}
            onFireEmployee={handleFireEmployee}
            onSettlePayroll={handleSettlePayroll}
            onPurchaseUpgrade={handlePurchaseUpgrade}
            onClaimMission={handleClaimMission}
            onClaimDailyMission={handleClaimDailyMission}
            onUpdateCompanyName={handleUpdateCompanyName}
          />

          <ManagementModals
            activeModal={activeModal}
            saveState={saveState}
            onClose={() => setActiveModal('none')}
            onUpdateAudio={handleUpdateAudio}
            onUpdateSettings={handleUpdateSettings}
            onReplayTutorial={handleReplayTutorial}
            onExportSave={handleExportSave}
            onImportSave={handleImportSave}
            onResetPortfolio={handleResetPortfolio}
          />

          {!saveState.tutorialCompleted && activeModal === 'none' && (
            <TutorialOverlay
              step={tutorialStep}
              ownedPlotsCount={saveState.ownedPlotIds.length}
              activeProjectsCount={saveState.projects.length}
              propertiesSoldCount={saveState.stats.propertiesSold}
              onNext={handleTutorialNext}
              onSkip={handleTutorialSkip}
            />
          )}
        </>
      )}

      {studioProjectId && (() => {
        const studioProject = saveState.projects.find((p) => p.id === studioProjectId);
        if (!studioProject || studioProject.status !== 'completed') return null;
        return (
          <PropertyStudioModal
            projectId={studioProject.id}
            propertyName={PROPERTY_BY_TYPE[studioProject.type].name}
            balance={saveState.balance}
            onCharge={(amount, label) => handleStudioPurchase(studioProject.id, amount, label)}
            onClose={() => setStudioProjectId(null)}
          />
        );
      })()}

      <OfflineIndicator />

      {/* Non-intrusive Toast Feed */}
      <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1.5 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-xl border px-4 py-2 text-center shadow-xl ${
              toast.tone === 'gold'
                ? 'border-[#F5C451] bg-[#0A1628]/96 text-white'
                : toast.tone === 'emerald'
                  ? 'border-emerald-400/70 bg-[#0A1628]/96 text-white'
                  : 'border-white/20 bg-[#0A1628]/96 text-slate-100'
            }`}
          >
            <div className="font-display text-xs font-bold text-[#F5C451]">{toast.title}</div>
            <div className="text-[11px] text-slate-200">{toast.subtitle}</div>
          </div>
        ))}
      </div>
    </main>
  );
}
