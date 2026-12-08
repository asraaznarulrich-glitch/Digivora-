import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BuildDock } from './components/BuildDock';
import { BuildingInspector } from './components/BuildingInspector';
import { CityViewport, CityViewportHandle } from './components/CityViewport';
import { ManagementModals } from './components/ManagementModals';
import { OfflineIndicator } from './components/PWAInstallButton';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { TutorialOverlay } from './components/TutorialOverlay';
import {
  ACHIEVEMENTS,
  BUILDING_BY_TYPE,
  BUILDING_CATALOG,
  DAILY_MISSIONS,
  MISSIONS,
  getSellRefund,
  getUpgradeCost,
} from './data/catalog';
import { audioEngine } from './services/audio';
import {
  applyXpAndLevelUp,
  computeBuildingRates,
  computeCityMetrics,
  computeSynergyMultiplier,
  countClaimableMissions,
  evaluateNewAchievements,
  formatCoins,
  getDailyMissionProgress,
  getMissionProgress,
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
  BuildingType,
  GameScreenState,
  GameSettings,
  PlacedBuilding,
  SaveState,
  ToastNotice,
} from './types/game';

export default function App() {
  const viewportRef = useRef<CityViewportHandle | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [hasExistingSave, setHasExistingSave] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>(() => createInitialSaveState());
  const [screenState, setScreenState] = useState<GameScreenState>('title');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [selectedBlueprint, setSelectedBlueprint] = useState<BuildingType | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const saveStateRef = useRef(saveState);
  saveStateRef.current = saveState;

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
      pushToast('Storage Notice', loaded.error, 'info');
    }

    return () => {
      audioEngine.dispose();
    };
  }, [pushToast]);

  // Derived city metrics
  const metrics = useMemo(() => computeCityMetrics(saveState.buildings), [saveState.buildings]);
  const claimableMissionsCount = useMemo(
    () => countClaimableMissions(saveState, metrics.totalIncomePerSec),
    [saveState, metrics.totalIncomePerSec],
  );

  const selectedBuilding = useMemo(
    () => saveState.buildings.find((b) => b.plotId === selectedPlotId) || null,
    [saveState.buildings, selectedPlotId],
  );

  const selectedPlotIsEmpty = Boolean(selectedPlotId && !selectedBuilding);

  // Save helper with crisp status indicator
  const triggerSave = useCallback((nextState: SaveState) => {
    setSaveStatus('saving');
    persistSaveState(nextState);
    window.setTimeout(() => setSaveStatus('saved'), 320);
  }, []);

  // Periodic auto-save + immediate flush on mobile tab switch / pagehide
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

  // Passive Income + Vault Generation Tick (250ms cadence)
  useEffect(() => {
    if (!isReady || screenState !== 'playing') return;
    let lastTime = performance.now();

    const interval = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.5);
      lastTime = now;

      setSaveState((prev) => {
        if (prev.buildings.length === 0) return prev;
        const baseDaily = refreshDailyIfNeeded(prev.daily);
        const synergy = computeSynergyMultiplier(prev.buildings);
        let passiveDelta = 0;
        let currentIncomePerSec = 0;
        let autoCollectedCoins = 0;
        let autoCollectedCount = 0;

        const nextBuildings = prev.buildings.map((b) => {
          const cat = BUILDING_BY_TYPE[b.type];
          const rates = computeBuildingRates(b, synergy);
          currentIncomePerSec += rates.passivePerSec;
          passiveDelta += rates.passivePerSec * dt;

          const vaultRatePerSec = rates.vaultPayout / cat.vaultCycleSeconds;
          let stored = Math.min(rates.vaultCapacity, b.storedRevenue + vaultRatePerSec * dt);
          let cycle = (b.cycleProgress + dt / cat.vaultCycleSeconds) % 1;
          let earned = b.totalEarned + rates.passivePerSec * dt;

          if (prev.settings.autoCollect && stored >= rates.vaultCapacity) {
            const amt = Math.floor(stored);
            autoCollectedCoins += amt;
            earned += amt;
            stored = 0;
            autoCollectedCount += 1;
            viewportRef.current?.spawnCoinBurst(b.plotId, `+${formatCoins(amt)}`);
          }

          return {
            ...b,
            storedRevenue: stored,
            cycleProgress: cycle,
            totalEarned: earned,
          };
        });

        const totalDelta = passiveDelta + autoCollectedCoins;
        const nextState: SaveState = {
          ...prev,
          balance: prev.balance + totalDelta,
          totalCoinsEarned: prev.totalCoinsEarned + totalDelta,
          totalCollections: prev.totalCollections + autoCollectedCount,
          daily: {
            ...baseDaily,
            collections: baseDaily.collections + autoCollectedCount,
            coinsEarned: baseDaily.coinsEarned + totalDelta,
          },
          stats: {
            ...prev.stats,
            peakIncomePerSec: Math.max(prev.stats.peakIncomePerSec, currentIncomePerSec),
          },
          buildings: nextBuildings,
        };

        const newAchs = evaluateNewAchievements(nextState, currentIncomePerSec);
        if (newAchs.length > 0) {
          nextState.unlockedAchievements = [...nextState.unlockedAchievements, ...newAchs];
          newAchs.forEach((id) => {
            const ach = ACHIEVEMENTS.find((a) => a.id === id);
            if (ach) pushToast('Milestone Unlocked', ach.title, 'gold');
          });
        }

        return nextState;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, [isReady, screenState, pushToast]);

  // Helper to apply XP & notify on level up + newly unlocked buildings
  const applyProgression = useCallback(
    (state: SaveState, addedXp: number): SaveState => {
      const result = applyXpAndLevelUp(state.level, state.xp, addedXp);
      if (result.leveledUp) {
        audioEngine.playLevelUp();
        const unlocked = BUILDING_CATALOG.filter(
          (b) => b.unlockLevel > state.level && b.unlockLevel <= result.level,
        );
        const unlockMsg =
          unlocked.length > 0
            ? `Unlocked: ${unlocked.map((u) => u.name).join(', ')}`
            : 'City prestige increased!';
        pushToast(`Level ${result.level} Reached`, unlockMsg, 'gold');
      }
      return {
        ...state,
        level: result.level,
        xp: result.xp,
      };
    },
    [pushToast],
  );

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
    setSelectedBlueprint(null);
    setTutorialStep(0);
    triggerSave(fresh);
    setScreenState('playing');
    pushToast('New City Founded', 'Starting capital: 10,000 Coins', 'info');
  }, [pushToast, triggerSave]);

  const handleBuildOnPlot = useCallback(
    (plotId: string, type: BuildingType) => {
      audioEngine.unlock();
      const cat = BUILDING_BY_TYPE[type];
      const current = saveStateRef.current;

      if (current.buildings.some((b) => b.plotId === plotId)) {
        audioEngine.playError();
        pushToast('Plot Occupied', 'Select an open plot to construct.', 'info');
        return;
      }
      if (current.level < cat.unlockLevel) {
        audioEngine.playError();
        pushToast('Locked Building', `Reach Level ${cat.unlockLevel} to unlock ${cat.name}.`, 'info');
        return;
      }
      if (current.balance < cat.cost) {
        audioEngine.playError();
        pushToast('Insufficient Funds', `Need ${formatCoins(cat.cost)} Coins for ${cat.name}.`, 'info');
        return;
      }

      const newBuilding: PlacedBuilding = {
        id: `bld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        plotId,
        type,
        level: 1,
        builtAt: Date.now(),
        storedRevenue: 0,
        cycleProgress: 0,
        totalEarned: 0,
      };

      const baseDaily = refreshDailyIfNeeded(current.daily);
      const nextBuildings = [...current.buildings, newBuilding];
      const nextIncome = computeCityMetrics(nextBuildings).totalIncomePerSec;

      let nextState: SaveState = {
        ...current,
        balance: current.balance - cat.cost,
        buildings: nextBuildings,
        daily: {
          ...baseDaily,
          actions: baseDaily.actions + 1,
        },
        stats: {
          ...current.stats,
          totalBuildingsBuilt: current.stats.totalBuildingsBuilt + 1,
          totalSpent: current.stats.totalSpent + cat.cost,
          peakIncomePerSec: Math.max(current.stats.peakIncomePerSec, nextIncome),
        },
      };
      nextState = applyProgression(nextState, cat.xpOnBuild);

      const newAchs = evaluateNewAchievements(nextState, nextIncome);
      if (newAchs.length > 0) {
        nextState.unlockedAchievements = [...nextState.unlockedAchievements, ...newAchs];
        newAchs.forEach((id) => {
          const ach = ACHIEVEMENTS.find((a) => a.id === id);
          if (ach) pushToast('Milestone Unlocked', ach.title, 'gold');
        });
      }

      audioEngine.playBuild();
      setSaveState(nextState);
      triggerSave(nextState);
      setSelectedBlueprint(null);
      setSelectedPlotId(plotId);
      if (!current.tutorialCompleted) {
        setTutorialStep((prev) => (prev === 0 ? 1 : prev));
      }
      pushToast('Construction Complete', `${cat.name} built (+${cat.xpOnBuild} XP)`, 'emerald');
    },
    [applyProgression, pushToast, triggerSave],
  );

  const handleCollectBuilding = useCallback(
    (buildingId: string) => {
      audioEngine.unlock();
      const current = saveStateRef.current;
      const target = current.buildings.find((b) => b.id === buildingId);
      if (!target || target.storedRevenue < 1) return;

      const amount = Math.floor(target.storedRevenue);
      const xpGain = Math.max(8, Math.round(amount * 0.06));
      const baseDaily = refreshDailyIfNeeded(current.daily);
      const nextBuildings = current.buildings.map((b) =>
        b.id === buildingId
          ? { ...b, storedRevenue: 0, totalEarned: b.totalEarned + amount }
          : b,
      );
      const currentIncome = computeCityMetrics(nextBuildings).totalIncomePerSec;

      let nextState: SaveState = {
        ...current,
        balance: current.balance + amount,
        totalCoinsEarned: current.totalCoinsEarned + amount,
        totalCollections: current.totalCollections + 1,
        daily: {
          ...baseDaily,
          collections: baseDaily.collections + 1,
          coinsEarned: baseDaily.coinsEarned + amount,
        },
        buildings: nextBuildings,
      };
      nextState = applyProgression(nextState, xpGain);

      const newAchs = evaluateNewAchievements(nextState, currentIncome);
      if (newAchs.length > 0) {
        nextState.unlockedAchievements = [...nextState.unlockedAchievements, ...newAchs];
        newAchs.forEach((id) => {
          const ach = ACHIEVEMENTS.find((a) => a.id === id);
          if (ach) pushToast('Milestone Unlocked', ach.title, 'gold');
        });
      }

      audioEngine.playCollect();
      viewportRef.current?.spawnCoinBurst(target.plotId, `+${formatCoins(amount)}`);
      setSaveState(nextState);
      triggerSave(nextState);
      if (!current.tutorialCompleted) {
        setTutorialStep((prev) => (prev === 2 ? 3 : prev));
      }
      pushToast('Revenue Collected', `+${formatCoins(amount)} Coins (+${xpGain} XP)`, 'gold');
    },
    [applyProgression, pushToast, triggerSave],
  );

  const handleCollectAll = useCallback(() => {
    audioEngine.unlock();
    const current = saveStateRef.current;
    let totalCollected = 0;
    let collectCount = 0;

    const updatedBuildings = current.buildings.map((b) => {
      if (b.storedRevenue >= 1) {
        const amt = Math.floor(b.storedRevenue);
        totalCollected += amt;
        collectCount += 1;
        viewportRef.current?.spawnCoinBurst(b.plotId, `+${formatCoins(amt)}`);
        return { ...b, storedRevenue: 0, totalEarned: b.totalEarned + amt };
      }
      return b;
    });

    if (totalCollected < 1) return;
    const xpGain = Math.max(12, Math.round(totalCollected * 0.06));
    const baseDaily = refreshDailyIfNeeded(current.daily);
    const currentIncome = computeCityMetrics(updatedBuildings).totalIncomePerSec;

    let nextState: SaveState = {
      ...current,
      balance: current.balance + totalCollected,
      totalCoinsEarned: current.totalCoinsEarned + totalCollected,
      totalCollections: current.totalCollections + collectCount,
      daily: {
        ...baseDaily,
        collections: baseDaily.collections + collectCount,
        coinsEarned: baseDaily.coinsEarned + totalCollected,
      },
      buildings: updatedBuildings,
    };
    nextState = applyProgression(nextState, xpGain);

    const newAchs = evaluateNewAchievements(nextState, currentIncome);
    if (newAchs.length > 0) {
      nextState.unlockedAchievements = [...nextState.unlockedAchievements, ...newAchs];
      newAchs.forEach((id) => {
        const ach = ACHIEVEMENTS.find((a) => a.id === id);
        if (ach) pushToast('Milestone Unlocked', ach.title, 'gold');
      });
    }

    audioEngine.playCollect();
    setSaveState(nextState);
    triggerSave(nextState);
    if (!current.tutorialCompleted) {
      setTutorialStep((prev) => (prev === 2 ? 3 : prev));
    }
    pushToast('City Harvest Complete', `+${formatCoins(totalCollected)} Coins collected`, 'gold');
  }, [applyProgression, pushToast, triggerSave]);

  const handleUpgradeBuilding = useCallback(
    (buildingId: string) => {
      audioEngine.unlock();
      const current = saveStateRef.current;
      const target = current.buildings.find((b) => b.id === buildingId);
      if (!target) return;

      const cat = BUILDING_BY_TYPE[target.type];
      if (target.level >= cat.maxLevel) return;

      const cost = getUpgradeCost(target.type, target.level);
      if (current.balance < cost) {
        audioEngine.playError();
        pushToast('Insufficient Funds', `Upgrade requires ${formatCoins(cost)} Coins.`, 'info');
        return;
      }

      const xpGain = Math.round(cost * 0.06);
      const baseDaily = refreshDailyIfNeeded(current.daily);
      const nextBuildings = current.buildings.map((b) =>
        b.id === buildingId ? { ...b, level: b.level + 1 } : b,
      );
      const nextIncome = computeCityMetrics(nextBuildings).totalIncomePerSec;

      let nextState: SaveState = {
        ...current,
        balance: current.balance - cost,
        daily: {
          ...baseDaily,
          actions: baseDaily.actions + 1,
        },
        stats: {
          ...current.stats,
          totalUpgrades: current.stats.totalUpgrades + 1,
          totalSpent: current.stats.totalSpent + cost,
          peakIncomePerSec: Math.max(current.stats.peakIncomePerSec, nextIncome),
        },
        buildings: nextBuildings,
      };
      nextState = applyProgression(nextState, xpGain);

      const newAchs = evaluateNewAchievements(nextState, nextIncome);
      if (newAchs.length > 0) {
        nextState.unlockedAchievements = [...nextState.unlockedAchievements, ...newAchs];
        newAchs.forEach((id) => {
          const ach = ACHIEVEMENTS.find((a) => a.id === id);
          if (ach) pushToast('Milestone Unlocked', ach.title, 'gold');
        });
      }

      audioEngine.playUpgrade();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast(`${cat.name} Upgraded`, `Now Level ${target.level + 1} (+${xpGain} XP)`, 'emerald');
    },
    [applyProgression, pushToast, triggerSave],
  );

  const handleDemolishBuilding = useCallback(
    (buildingId: string) => {
      audioEngine.unlock();
      const current = saveStateRef.current;
      const target = current.buildings.find((b) => b.id === buildingId);
      if (!target) return;

      const refund = getSellRefund(target.type, target.level);
      const cat = BUILDING_BY_TYPE[target.type];

      const nextState: SaveState = {
        ...current,
        balance: current.balance + refund,
        buildings: current.buildings.filter((b) => b.id !== buildingId),
      };

      audioEngine.playClick();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast('Property Cleared', `${cat.name} demolished (+${formatCoins(refund)} refund)`, 'info');
    },
    [pushToast, triggerSave],
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      audioEngine.unlock();
      const current = saveStateRef.current;
      const mission = MISSIONS.find((m) => m.id === missionId);
      if (!mission || current.claimedMissions.includes(missionId)) return;

      const currentMetrics = computeCityMetrics(current.buildings);
      const prog = getMissionProgress(mission, current, currentMetrics.totalIncomePerSec);
      if (!prog.completed) return;

      const baseDaily = refreshDailyIfNeeded(current.daily);
      let nextState: SaveState = {
        ...current,
        balance: current.balance + mission.rewardCoins,
        totalCoinsEarned: current.totalCoinsEarned + mission.rewardCoins,
        claimedMissions: [...current.claimedMissions, missionId],
        daily: {
          ...baseDaily,
          coinsEarned: baseDaily.coinsEarned + mission.rewardCoins,
        },
      };
      nextState = applyProgression(nextState, mission.rewardXp);

      const newAchs = evaluateNewAchievements(nextState, currentMetrics.totalIncomePerSec);
      if (newAchs.length > 0) {
        nextState.unlockedAchievements = [...nextState.unlockedAchievements, ...newAchs];
        newAchs.forEach((id) => {
          const ach = ACHIEVEMENTS.find((a) => a.id === id);
          if (ach) pushToast('Milestone Unlocked', ach.title, 'gold');
        });
      }

      audioEngine.playLevelUp();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast(
        'Mission Reward Claimed',
        `+${formatCoins(mission.rewardCoins)} Coins · +${mission.rewardXp} XP`,
        'gold',
      );
    },
    [applyProgression, pushToast, triggerSave],
  );

  const handleClaimDailyMission = useCallback(
    (dailyId: string) => {
      audioEngine.unlock();
      const current = saveStateRef.current;
      const dailyMission = DAILY_MISSIONS.find((d) => d.id === dailyId);
      const freshDaily = refreshDailyIfNeeded(current.daily);
      if (!dailyMission || freshDaily.claimedIds.includes(dailyId)) return;

      const hydrated: SaveState = { ...current, daily: freshDaily };
      const prog = getDailyMissionProgress(dailyMission, hydrated);
      if (!prog.completed) return;

      const currentMetrics = computeCityMetrics(current.buildings);
      let nextState: SaveState = {
        ...hydrated,
        balance: hydrated.balance + dailyMission.rewardCoins,
        totalCoinsEarned: hydrated.totalCoinsEarned + dailyMission.rewardCoins,
        daily: {
          ...freshDaily,
          coinsEarned: freshDaily.coinsEarned + dailyMission.rewardCoins,
          claimedIds: [...freshDaily.claimedIds, dailyId],
        },
      };
      nextState = applyProgression(nextState, dailyMission.rewardXp);

      const newAchs = evaluateNewAchievements(nextState, currentMetrics.totalIncomePerSec);
      if (newAchs.length > 0) {
        nextState.unlockedAchievements = [...nextState.unlockedAchievements, ...newAchs];
        newAchs.forEach((id) => {
          const ach = ACHIEVEMENTS.find((a) => a.id === id);
          if (ach) pushToast('Milestone Unlocked', ach.title, 'gold');
        });
      }

      audioEngine.playLevelUp();
      setSaveState(nextState);
      triggerSave(nextState);
      pushToast(
        'Daily Contract Claimed',
        `+${formatCoins(dailyMission.rewardCoins)} Coins · +${dailyMission.rewardXp} XP`,
        'gold',
      );
    },
    [applyProgression, pushToast, triggerSave],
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
      pushToast('Guide Complete', 'Your city awaits your leadership!', 'emerald');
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

  const handleSelectPlot = useCallback(
    (plotId: string | null) => {
      audioEngine.unlock();
      if (!plotId) {
        setSelectedPlotId(null);
        return;
      }

      const existing = saveStateRef.current.buildings.find((b) => b.plotId === plotId);
      if (!existing && selectedBlueprint) {
        handleBuildOnPlot(plotId, selectedBlueprint);
        return;
      }

      if (existing && existing.storedRevenue >= 15) {
        handleCollectBuilding(existing.id);
      } else {
        audioEngine.playClick();
      }
      setSelectedPlotId(plotId);
    },
    [selectedBlueprint, handleBuildOnPlot, handleCollectBuilding],
  );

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
    const isCurrentlyMuted = !saveStateRef.current.audio.musicEnabled && !saveStateRef.current.audio.sfxEnabled;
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
    link.download = `digivora-tycoon-backup-${getTodayDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast('Backup Exported', 'Signed city save downloaded as JSON.', 'emerald');
  }, [pushToast]);

  const handleImportSave = useCallback(
    (rawJson: string) => {
      audioEngine.unlock();
      const result = importSaveBackupJson(rawJson);
      if (!result.state) {
        audioEngine.playError();
        pushToast('Import Rejected', result.error || 'Invalid save file.', 'info');
        return;
      }
      audioEngine.updateSettings(result.state.audio);
      setSaveState(result.state);
      setHasExistingSave(true);
      setSelectedPlotId(null);
      setSelectedBlueprint(null);
      setActiveModal('none');
      viewportRef.current?.resetCamera();
      pushToast('Backup Restored', 'City save verified and loaded.', 'emerald');
    },
    [pushToast],
  );

  const handleResetCity = useCallback(() => {
    clearSaveState();
    const fresh = createInitialSaveState();
    fresh.audio = saveStateRef.current.audio;
    setSaveState(fresh);
    setHasExistingSave(false);
    setSelectedPlotId(null);
    setSelectedBlueprint(null);
    setActiveModal('none');
    setTutorialStep(0);
    triggerSave(fresh);
    viewportRef.current?.resetCamera();
    pushToast('City Reset', 'Fresh plot with 10,000 Coins ready.', 'info');
  }, [pushToast, triggerSave]);

  // Global keyboard shortcuts during play
  useEffect(() => {
    if (screenState !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeModal !== 'none') {
          setActiveModal('none');
        } else if (selectedBlueprint) {
          setSelectedBlueprint(null);
        } else if (selectedPlotId) {
          setSelectedPlotId(null);
        }
      } else if ((e.key === 'h' || e.key === 'H') && activeModal === 'none') {
        setDockCollapsed((c) => !c);
      } else if ((e.key === 'c' || e.key === 'C') && activeModal === 'none') {
        handleCollectAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screenState, activeModal, selectedBlueprint, selectedPlotId, handleCollectAll]);

  if (!isReady) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#081221] text-white">
        <div className="text-center">
          <div className="font-display text-2xl font-bold tracking-wide text-[#F5C451]">
            DIGIVORA TYCOON
          </div>
          <div className="mt-2 text-sm text-slate-300">Loading city district...</div>
        </div>
      </div>
    );
  }

  const isMuted = !saveState.audio.musicEnabled && !saveState.audio.sfxEnabled;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#081221]">
      {/* Isolated Full-Viewport 3D City Canvas */}
      <CityViewport
        ref={viewportRef}
        screenState={screenState}
        buildings={saveState.buildings}
        selectedPlotId={selectedPlotId}
        daylightMode={saveState.settings.daylightMode}
        dayNightCycle={saveState.settings.dayNightCycle}
        showFloatingBadges={saveState.settings.showFloatingBadges}
        onSelectPlot={handleSelectPlot}
      />

      {/* Title Screen Overlay */}
      {screenState === 'title' && (
        <TitleScreen
          hasExistingSave={hasExistingSave}
          savedBalance={saveState.balance}
          savedLevel={saveState.level}
          savedBuildingsCount={saveState.buildings.length}
          onStartGame={handleStartGame}
          onNewGame={handleNewGame}
        />
      )}

      {/* Active Playing HUD */}
      {screenState === 'playing' && (
        <>
          <TopHud
            balance={saveState.balance}
            incomePerSec={metrics.totalIncomePerSec}
            synergyMultiplier={metrics.synergyMultiplier}
            level={saveState.level}
            xp={saveState.xp}
            claimableMissionsCount={claimableMissionsCount}
            isMuted={isMuted}
            saveStatus={saveStatus}
            onToggleMute={handleToggleMute}
            onResetCamera={() => viewportRef.current?.resetCamera()}
            onOpenModal={setActiveModal}
          />

          <BuildingInspector
            selectedPlotId={selectedPlotId}
            building={selectedBuilding}
            balance={saveState.balance}
            playerLevel={saveState.level}
            synergyMultiplier={metrics.synergyMultiplier}
            onClose={() => setSelectedPlotId(null)}
            onBuild={handleBuildOnPlot}
            onCollectBuilding={handleCollectBuilding}
            onUpgradeBuilding={handleUpgradeBuilding}
            onDemolishBuilding={handleDemolishBuilding}
          />

          <BuildDock
            balance={saveState.balance}
            playerLevel={saveState.level}
            selectedBlueprint={selectedBlueprint}
            selectedPlotIsEmpty={selectedPlotIsEmpty}
            totalPendingVault={metrics.totalPendingVault}
            dockCollapsed={dockCollapsed}
            onToggleCollapse={() => setDockCollapsed((c) => !c)}
            onSelectBlueprint={(type) => {
              audioEngine.unlock();
              audioEngine.playClick();
              setSelectedBlueprint(type);
            }}
            onBuildOnSelectedPlot={(type) => {
              if (selectedPlotId) {
                handleBuildOnPlot(selectedPlotId, type);
              }
            }}
            onCollectAll={handleCollectAll}
            onZoomIn={() => viewportRef.current?.zoomCamera(0.82)}
            onZoomOut={() => viewportRef.current?.zoomCamera(1.22)}
            onRotateLeft={() => viewportRef.current?.rotateCamera(-Math.PI / 4)}
            onRotateRight={() => viewportRef.current?.rotateCamera(Math.PI / 4)}
          />

          <ManagementModals
            activeModal={activeModal}
            saveState={saveState}
            incomePerSec={metrics.totalIncomePerSec}
            onClose={() => setActiveModal('none')}
            onClaimMission={handleClaimMission}
            onClaimDailyMission={handleClaimDailyMission}
            onUpdateAudio={handleUpdateAudio}
            onUpdateSettings={handleUpdateSettings}
            onReplayTutorial={handleReplayTutorial}
            onExportSave={handleExportSave}
            onImportSave={handleImportSave}
            onResetCity={handleResetCity}
          />

          {!saveState.tutorialCompleted && activeModal === 'none' && (
            <TutorialOverlay
              step={tutorialStep}
              buildingsCount={saveState.buildings.length}
              totalCollections={saveState.totalCollections}
              onNext={handleTutorialNext}
              onSkip={handleTutorialSkip}
            />
          )}
        </>
      )}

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
