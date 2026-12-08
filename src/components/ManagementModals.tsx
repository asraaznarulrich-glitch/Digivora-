import React, { useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  RotateCcw,
  Settings,
  ShieldCheck,
  TrendingUp,
  Upload,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  BUILDING_BY_TYPE,
  BUILDING_CATALOG,
  CITY_PLOTS,
  DAILY_MISSIONS,
  MISSIONS,
  getXpForNextLevel,
} from '../data/catalog';
import {
  computeBuildingRates,
  computeCategoryBreakdown,
  computeCityMetrics,
  formatCoins,
  getDailyMissionProgress,
  getMissionProgress,
} from '../services/economy';
import { commercialServices } from '../services/commercial/registry';
import { ActiveModal, AudioSettings, GameSettings, SaveState } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface ManagementModalsProps {
  activeModal: ActiveModal;
  saveState: SaveState;
  incomePerSec: number;
  onClose: () => void;
  onClaimMission: (missionId: string) => void;
  onClaimDailyMission: (dailyId: string) => void;
  onUpdateAudio: (next: Partial<AudioSettings>) => void;
  onUpdateSettings: (next: Partial<GameSettings>) => void;
  onReplayTutorial: () => void;
  onExportSave: () => void;
  onImportSave: (rawJson: string) => void;
  onResetCity: () => void;
}

export const ManagementModals: React.FC<ManagementModalsProps> = ({
  activeModal,
  saveState,
  incomePerSec,
  onClose,
  onClaimMission,
  onClaimDailyMission,
  onUpdateAudio,
  onUpdateSettings,
  onReplayTutorial,
  onExportSave,
  onImportSave,
  onResetCity,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [missionTab, setMissionTab] = useState<'daily' | 'city'>('daily');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (activeModal === 'none') return null;

  const metrics = computeCityMetrics(saveState.buildings);
  const breakdown = computeCategoryBreakdown(saveState.buildings, metrics.synergyMultiplier);
  const nextXp = getXpForNextLevel(saveState.level);
  const xpPct = Math.min(100, Math.round((saveState.xp / nextXp) * 100));
  const nextUnlock = BUILDING_CATALOG.find((b) => b.unlockLevel > saveState.level);

  const sortedProperties = [...saveState.buildings]
    .map((b) => {
      const cat = BUILDING_BY_TYPE[b.type];
      const rates = computeBuildingRates(b, metrics.synergyMultiplier);
      return { b, cat, rates };
    })
    .sort((a, z) => z.rates.passivePerSec - a.rates.passivePerSec);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040B16]/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#D4AF37]/50 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between bg-[#0A1628] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            {activeModal === 'missions' && <ClipboardList className="h-5 w-5 text-[#F5C451]" />}
            {activeModal === 'achievements' && <Award className="h-5 w-5 text-[#F5C451]" />}
            {activeModal === 'stats' && <BarChart3 className="h-5 w-5 text-[#F5C451]" />}
            {(activeModal === 'settings' || activeModal === 'pause') && (
              <Settings className="h-5 w-5 text-[#F5C451]" />
            )}
            <h2 className="font-display text-lg font-bold">
              {activeModal === 'missions' && 'Missions & Daily Contracts'}
              {activeModal === 'achievements' && 'Tycoon Milestones'}
              {activeModal === 'stats' && 'City Statistics Dashboard'}
              {(activeModal === 'settings' || activeModal === 'pause') && 'City Settings'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Missions Content (Daily Contracts + City Progression) */}
        {activeModal === 'missions' && (
          <div className="flex flex-col max-h-[75vh]">
            <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-100 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setMissionTab('daily')}
                className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  missionTab === 'daily'
                    ? 'bg-[#0A1628] text-[#F5C451] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Daily Contracts</span>
              </button>
              <button
                type="button"
                onClick={() => setMissionTab('city')}
                className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  missionTab === 'city'
                    ? 'bg-[#0A1628] text-[#F5C451] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                <span>City Progression</span>
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-5 space-y-3 digivora-scroll">
              {missionTab === 'daily' && (
                <>
                  <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                    <span>Refreshes daily at midnight</span>
                    <span className="font-mono-nums">{saveState.daily.dateKey}</span>
                  </div>
                  {DAILY_MISSIONS.map((dm) => {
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
                            <h3 className="font-display text-sm font-bold text-[#0A1628]">
                              {dm.title}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-600">{dm.description}</p>
                          </div>
                          <div className="text-right font-mono-nums text-xs shrink-0">
                            <div className="font-bold text-[#B8860B]">
                              +{formatCoins(dm.rewardCoins)}
                            </div>
                            <div className="text-[11px] text-slate-500">+{dm.rewardXp} XP</div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="flex-1">
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  prog.completed ? 'bg-emerald-500' : 'bg-[#0A1628]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="mt-1 font-mono-nums text-[11px] text-slate-500">
                              {formatCoins(prog.current)} / {formatCoins(prog.target)}
                            </div>
                          </div>

                          {prog.claimed ? (
                            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Claimed</span>
                            </span>
                          ) : prog.completed ? (
                            <button
                              type="button"
                              onClick={() => onClaimDailyMission(dm.id)}
                              className="min-h-[38px] rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] px-3.5 text-xs font-bold text-[#081221] shadow-sm cursor-pointer whitespace-nowrap"
                            >
                              Claim Reward
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
                              In Progress
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              {missionTab === 'city' &&
                MISSIONS.map((mission) => {
                  const prog = getMissionProgress(mission, saveState, incomePerSec);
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
                          <h3 className="font-display text-sm font-bold text-[#0A1628]">
                            {mission.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-600">{mission.description}</p>
                        </div>
                        <div className="text-right font-mono-nums text-xs shrink-0">
                          <div className="font-bold text-[#B8860B]">
                            +{formatCoins(mission.rewardCoins)}
                          </div>
                          <div className="text-[11px] text-slate-500">+{mission.rewardXp} XP</div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={`h-full rounded-full transition-all ${
                                prog.completed ? 'bg-emerald-500' : 'bg-[#0A1628]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-1 font-mono-nums text-[11px] text-slate-500">
                            {prog.current} / {prog.target}
                          </div>
                        </div>

                        {prog.claimed ? (
                          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Claimed</span>
                          </span>
                        ) : prog.completed ? (
                          <button
                            type="button"
                            onClick={() => onClaimMission(mission.id)}
                            className="min-h-[38px] rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] px-3.5 text-xs font-bold text-[#081221] shadow-sm cursor-pointer whitespace-nowrap"
                          >
                            Claim Reward
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
                            In Progress
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Statistics Dashboard */}
        {activeModal === 'stats' && (
          <div className="max-h-[75vh] overflow-y-auto p-4 sm:p-5 space-y-4 digivora-scroll">
            {/* Key Performance Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-500">Lifetime Earned</div>
                <div className="mt-0.5 font-mono-nums text-base font-bold text-[#B8860B]">
                  {formatCoins(saveState.totalCoinsEarned)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-500">Current Income</div>
                <div className="mt-0.5 font-mono-nums text-base font-bold text-emerald-600">
                  +{formatCoins(metrics.totalIncomePerSec)}/s
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-500">Peak Income</div>
                <div className="mt-0.5 font-mono-nums text-base font-bold text-[#0A1628]">
                  +{formatCoins(Math.max(saveState.stats.peakIncomePerSec, metrics.totalIncomePerSec))}/s
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-500">Plots Developed</div>
                <div className="mt-0.5 font-mono-nums text-base font-bold text-[#0A1628]">
                  {saveState.buildings.length} / {CITY_PLOTS.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-500">Citizens & Synergy</div>
                <div className="mt-0.5 flex items-center gap-1 font-mono-nums text-base font-bold text-sky-700">
                  <Users className="h-4 w-4 shrink-0" />
                  <span>{metrics.totalPopulation}</span>
                  <span className="text-xs font-semibold text-slate-500">
                    (+{Math.round((metrics.synergyMultiplier - 1) * 100)}%)
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-500">Upgrades / Harvests</div>
                <div className="mt-0.5 font-mono-nums text-base font-bold text-[#0A1628]">
                  {saveState.stats.totalUpgrades} · {saveState.totalCollections}
                </div>
              </div>
            </div>

            {/* Level Progression & Next Unlock */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-[#0A1628]">
                  <TrendingUp className="h-4 w-4 text-[#B8860B]" />
                  <span>Mayor Level {saveState.level}</span>
                </span>
                <span className="font-mono-nums text-slate-500">
                  {formatCoins(saveState.xp)} / {formatCoins(nextXp)} XP ({xpPct}%)
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#D4AF37]"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <div className="mt-2 text-xs text-slate-600">
                {nextUnlock ? (
                  <span>
                    Next Unlock at Level {nextUnlock.unlockLevel}:{' '}
                    <strong className="text-[#0A1628]">{nextUnlock.name}</strong> ({formatCoins(nextUnlock.cost)} Coins)
                  </span>
                ) : (
                  <span className="text-emerald-700 font-semibold">
                    All architectural tiers unlocked! Keep upgrading properties to Level 5.
                  </span>
                )}
              </div>
            </div>

            {/* Income Breakdown by Category */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-slate-700">Revenue Share by Sector</div>
              {breakdown.map((slice) => (
                <div key={slice.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {slice.category} ({slice.count})
                    </span>
                    <span className="font-mono-nums font-semibold text-[#0A1628]">
                      +{formatCoins(slice.incomePerSec)}/s · {slice.sharePct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0A1628]"
                      style={{ width: `${slice.sharePct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Top Performing Properties */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-xs font-bold text-slate-700 mb-2">Top Earning Properties</div>
              {sortedProperties.length === 0 ? (
                <div className="py-3 text-center text-xs text-slate-500">
                  Construct buildings in the 3D city to see property performance.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {sortedProperties.slice(0, 5).map(({ b, cat, rates }) => (
                    <div key={b.id} className="flex items-center justify-between py-2 text-xs">
                      <div>
                        <span className="font-semibold text-[#0A1628]">{cat.name}</span>{' '}
                        <span className="font-mono-nums text-slate-500">Lv {b.level}</span>
                      </div>
                      <div className="text-right font-mono-nums">
                        <span className="font-bold text-emerald-600">
                          +{formatCoins(rates.passivePerSec)}/s
                        </span>
                        <span className="ml-2 text-slate-400">
                          ({formatCoins(b.totalEarned)} total)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Achievements Content */}
        {activeModal === 'achievements' && (
          <div className="max-h-[70vh] overflow-y-auto p-4 sm:p-5 space-y-2.5 digivora-scroll">
            <div className="flex items-center justify-between text-xs text-slate-600 pb-1">
              <span>Unlocked Milestones</span>
              <span className="font-mono-nums font-bold text-[#0A1628]">
                {saveState.unlockedAchievements.length} / {ACHIEVEMENTS.length}
              </span>
            </div>
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = saveState.unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`flex items-center justify-between rounded-xl border p-3.5 ${
                    unlocked
                      ? 'border-[#D4AF37]/60 bg-amber-50/60'
                      : 'border-slate-200 bg-white opacity-75'
                  }`}
                >
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0A1628]">
                      {ach.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">{ach.description}</p>
                  </div>
                  <div className="shrink-0 pl-3">
                    {unlocked ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <span className="text-xs font-medium text-slate-400">Locked</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Settings & Audio Controls */}
        {(activeModal === 'settings' || activeModal === 'pause') && (
          <div className="max-h-[75vh] overflow-y-auto p-5 space-y-5 digivora-scroll">
            {/* Audio Controls */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Volume2 className="h-4 w-4 text-[#B8860B]" />
                <span>Audio & Music</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0A1628]">Background Music</span>
                  <button
                    type="button"
                    onClick={() => onUpdateAudio({ musicEnabled: !saveState.audio.musicEnabled })}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                      saveState.audio.musicEnabled
                        ? 'bg-[#0A1628] text-[#F5C451]'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {saveState.audio.musicEnabled ? 'On' : 'Off'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={saveState.audio.musicVolume}
                  onChange={(e) => onUpdateAudio({ musicVolume: Number(e.target.value) })}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                  aria-label="Music Volume"
                />

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-sm font-semibold text-[#0A1628]">Sound Effects</span>
                  <button
                    type="button"
                    onClick={() => onUpdateAudio({ sfxEnabled: !saveState.audio.sfxEnabled })}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                      saveState.audio.sfxEnabled
                        ? 'bg-[#0A1628] text-[#F5C451]'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {saveState.audio.sfxEnabled ? 'On' : 'Off'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={saveState.audio.sfxVolume}
                  onChange={(e) => onUpdateAudio({ sfxVolume: Number(e.target.value) })}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                  aria-label="SFX Volume"
                />
              </div>
            </section>

            {/* City Atmosphere & Automation */}
            <section className="space-y-3">
              <div className="text-xs font-bold text-slate-500">Visuals & Gameplay</div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-[#0A1628]">Dynamic Day/Night Cycle</div>
                    <div className="text-xs text-slate-500">
                      Gradually shift sky and ambient lighting over time
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ dayNightCycle: !saveState.settings.dayNightCycle })
                    }
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                      saveState.settings.dayNightCycle
                        ? 'bg-[#0A1628] text-[#F5C451]'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {saveState.settings.dayNightCycle ? 'On' : 'Off'}
                  </button>
                </div>

                <div className={saveState.settings.dayNightCycle ? 'opacity-50' : ''}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-[#0A1628]">Static Lighting Preset</span>
                    {saveState.settings.dayNightCycle && (
                      <span className="text-[11px] text-slate-500">Disabled while cycle is On</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['golden', 'midday', 'twilight'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        disabled={saveState.settings.dayNightCycle}
                        onClick={() => onUpdateSettings({ daylightMode: mode })}
                        className={`min-h-[38px] rounded-lg border text-xs font-semibold capitalize transition-colors ${
                          saveState.settings.dayNightCycle
                            ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                            : saveState.settings.daylightMode === mode
                              ? 'border-[#D4AF37] bg-[#0A1628] text-[#F5C451] cursor-pointer'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-[#0A1628]">3D Revenue Coin Badges</div>
                    <div className="text-xs text-slate-500">Show floating coins above ready vaults</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ showFloatingBadges: !saveState.settings.showFloatingBadges })
                    }
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-bold cursor-pointer ${
                      saveState.settings.showFloatingBadges
                        ? 'bg-[#0A1628] text-[#F5C451]'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {saveState.settings.showFloatingBadges ? 'Shown' : 'Hidden'}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-[#0A1628]">Auto-Collect Vaults</div>
                    <div className="text-xs text-slate-500">Automatically harvest full property vaults</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ autoCollect: !saveState.settings.autoCollect })}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-bold cursor-pointer ${
                      saveState.settings.autoCollect
                        ? 'bg-[#0A1628] text-[#F5C451]'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {saveState.settings.autoCollect ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            </section>

            {/* Save Data Backup, PWA Install & Platform Architecture */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <ShieldCheck className="h-4 w-4 text-[#B8860B]" />
                <span>Save Integrity & App Services</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onExportSave}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0A1628] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#B8860B]" />
                    <span>Export Backup</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0A1628] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#B8860B]" />
                    <span>Import Backup</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          onImportSave(reader.result);
                        }
                      };
                      reader.readAsText(file);
                      e.target.value = '';
                    }}
                  />
                </div>

                <div className="space-y-1.5 border-t border-slate-100 pt-2.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Save Storage</span>
                    <span className="font-medium text-emerald-700">Checksummed Local Vault</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Cloud Sync</span>
                    <span className="font-medium text-slate-600">
                      {commercialServices.cloudSync.providerName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Monetization</span>
                    <span className="font-medium text-slate-600">Virtual Currency Only</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Guide, Install & Save Reset */}
            <section className="space-y-2.5 pt-1">
              <PWAInstallButton variant="settings" />

              <button
                type="button"
                onClick={onReplayTutorial}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-[#0A1628] cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#B8860B]" />
                <span>Replay New Player Guide</span>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset City Save Data</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetCity();
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white cursor-pointer"
                  >
                    Confirm Full Reset (10,000 Coins)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-4 min-h-[42px] rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
