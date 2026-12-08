import React, { useState } from 'react';
import { Award, CheckCircle2, ClipboardList, RotateCcw, Settings, Volume2, X } from 'lucide-react';
import { ACHIEVEMENTS, MISSIONS } from '../data/catalog';
import { formatCoins, getMissionProgress } from '../services/economy';
import { ActiveModal, AudioSettings, GameSettings, SaveState } from '../types/game';

interface ManagementModalsProps {
  activeModal: ActiveModal;
  saveState: SaveState;
  incomePerSec: number;
  onClose: () => void;
  onClaimMission: (missionId: string) => void;
  onUpdateAudio: (next: Partial<AudioSettings>) => void;
  onUpdateSettings: (next: Partial<GameSettings>) => void;
  onResetCity: () => void;
}

export const ManagementModals: React.FC<ManagementModalsProps> = ({
  activeModal,
  saveState,
  incomePerSec,
  onClose,
  onClaimMission,
  onUpdateAudio,
  onUpdateSettings,
  onResetCity,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  if (activeModal === 'none') return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040B16]/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/50 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between bg-[#0A1628] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            {activeModal === 'missions' && <ClipboardList className="h-5 w-5 text-[#F5C451]" />}
            {activeModal === 'achievements' && <Award className="h-5 w-5 text-[#F5C451]" />}
            {(activeModal === 'settings' || activeModal === 'pause') && (
              <Settings className="h-5 w-5 text-[#F5C451]" />
            )}
            <h2 className="font-display text-lg font-bold">
              {activeModal === 'missions' && 'City Missions'}
              {activeModal === 'achievements' && 'Tycoon Milestones'}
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

        {/* Missions Content */}
        {activeModal === 'missions' && (
          <div className="max-h-[70vh] overflow-y-auto p-4 sm:p-5 space-y-3 digivora-scroll">
            {MISSIONS.map((mission) => {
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

            {/* Save Reset */}
            <section className="pt-1">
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
