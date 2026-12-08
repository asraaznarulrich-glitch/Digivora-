import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  RotateCcw,
  Settings,
  ShieldCheck,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { STARTING_CAPITAL } from '../data/catalog';
import { formatCoins } from '../services/economy';
import { commercialServices } from '../services/commercial/registry';
import { ActiveModal, AudioSettings, GameSettings, SaveState } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface ManagementModalsProps {
  activeModal: ActiveModal;
  saveState: SaveState;
  onClose: () => void;
  onUpdateAudio: (next: Partial<AudioSettings>) => void;
  onUpdateSettings: (next: Partial<GameSettings>) => void;
  onReplayTutorial: () => void;
  onExportSave: () => void;
  onImportSave: (rawJson: string) => void;
  onResetPortfolio: () => void;
}

export const ManagementModals: React.FC<ManagementModalsProps> = ({
  activeModal,
  saveState,
  onClose,
  onUpdateAudio,
  onUpdateSettings,
  onReplayTutorial,
  onExportSave,
  onImportSave,
  onResetPortfolio,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (activeModal !== 'settings' && activeModal !== 'pause') return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040B16]/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/50 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#0A1628] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-[#F5C451]" />
            <h2 className="font-display text-lg font-bold">Paramètres & Sauvegarde</h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Fermer les paramètres"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5 space-y-5 digivora-scroll">
          {/* Audio */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <Volume2 className="h-4 w-4 text-[#B8860B]" />
              <span>Audio & Musique</span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#0A1628]">Musique d’ambiance</span>
                <button
                  type="button"
                  onClick={() => onUpdateAudio({ musicEnabled: !saveState.audio.musicEnabled })}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                    saveState.audio.musicEnabled
                      ? 'bg-[#0A1628] text-[#F5C451]'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {saveState.audio.musicEnabled ? 'Activée' : 'Coupée'}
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
                aria-label="Volume musique"
              />

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-sm font-semibold text-[#0A1628]">Effets sonores</span>
                <button
                  type="button"
                  onClick={() => onUpdateAudio({ sfxEnabled: !saveState.audio.sfxEnabled })}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                    saveState.audio.sfxEnabled
                      ? 'bg-[#0A1628] text-[#F5C451]'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {saveState.audio.sfxEnabled ? 'Activés' : 'Coupés'}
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
                aria-label="Volume effets"
              />
            </div>
          </section>

          {/* Visuals & Day/Night */}
          <section className="space-y-3">
            <div className="text-xs font-bold text-slate-500">Visuels & Éclairage 3D</div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <div className="text-sm font-semibold text-[#0A1628]">Cycle Jour / Nuit dynamique</div>
                  <div className="text-xs text-slate-500">
                    Fait évoluer le ciel et les éclairages de la ville en continu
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
                  {saveState.settings.dayNightCycle ? 'Actif' : 'Inactif'}
                </button>
              </div>

              <div className={saveState.settings.dayNightCycle ? 'opacity-50' : ''}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-[#0A1628]">Ambiance fixe</span>
                  {saveState.settings.dayNightCycle && (
                    <span className="text-[11px] text-slate-500">Désactivé quand le cycle tourne</span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'golden', label: 'Dorée' },
                      { id: 'midday', label: 'Midi' },
                      { id: 'twilight', label: 'Crépuscule' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      disabled={saveState.settings.dayNightCycle}
                      onClick={() => onUpdateSettings({ daylightMode: mode.id })}
                      className={`min-h-[38px] rounded-lg border text-xs font-semibold transition-colors ${
                        saveState.settings.dayNightCycle
                          ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                          : saveState.settings.daylightMode === mode.id
                            ? 'border-[#D4AF37] bg-[#0A1628] text-[#F5C451] cursor-pointer'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-[#0A1628]">Météo dynamique 3D</span>
                  <span className="text-[11px] text-slate-500">Soleil, nuages, pluie, brouillard</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'sunny', label: 'Soleil' },
                      { id: 'cloudy', label: 'Nuages' },
                      { id: 'rain', label: 'Pluie' },
                      { id: 'fog', label: 'Brume' },
                    ] as const
                  ).map((wx) => (
                    <button
                      key={wx.id}
                      type="button"
                      onClick={() => onUpdateSettings({ weatherMode: wx.id })}
                      className={`min-h-[34px] rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                        saveState.settings.weatherMode === wx.id
                          ? 'border-[#D4AF37] bg-[#0A1628] text-[#F5C451]'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {wx.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-[#0A1628]">Qualité graphique</span>
                  <span className="text-[11px] text-slate-500">Optimisation mobile & GPU</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'low', label: 'Économie' },
                      { id: 'medium', label: 'Équilibrée' },
                      { id: 'high', label: 'Haute' },
                    ] as const
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onUpdateSettings({ graphicsQuality: q.id })}
                      className={`min-h-[36px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        saveState.settings.graphicsQuality === q.id
                          ? 'border-[#D4AF37] bg-[#0A1628] text-[#F5C451]'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div>
                  <div className="text-sm font-semibold text-[#0A1628]">Badges flottants 3D</div>
                  <div className="text-xs text-slate-500">
                    Affiche l’avancement des chantiers et les offres sur la carte
                  </div>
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
                  {saveState.settings.showFloatingBadges ? 'Affichés' : 'Masqués'}
                </button>
              </div>
            </div>
          </section>

          {/* Save Backup */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <ShieldCheck className="h-4 w-4 text-[#B8860B]" />
              <span>Sauvegarde & Intégrité</span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExportSave}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0A1628] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#B8860B]" />
                  <span>Exporter JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0A1628] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-[#B8860B]" />
                  <span>Importer JSON</span>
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
                  <span className="text-slate-500">Stockage local</span>
                  <span className="font-medium text-emerald-700">Coffre vérifié par checksum</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Sync Cloud</span>
                  <span className="font-medium text-slate-600">
                    {commercialServices.cloudSync.providerName}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Guide, PWA & Reset */}
          <section className="space-y-2.5 pt-1">
            <PWAInstallButton variant="settings" />

            <button
              type="button"
              onClick={onReplayTutorial}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-[#0A1628] cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[#B8860B]" />
              <span>Revoir le guide du promoteur</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Réinitialiser la partie</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetPortfolio();
                  }}
                  className="flex-1 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white cursor-pointer"
                >
                  Confirmer ({formatCoins(STARTING_CAPITAL)} Coins)
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-4 min-h-[42px] rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
