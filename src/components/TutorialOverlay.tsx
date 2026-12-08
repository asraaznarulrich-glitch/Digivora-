import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, X } from 'lucide-react';

interface TutorialOverlayProps {
  step: number; // 0..3
  buildingsCount: number;
  totalCollections: number;
  onNext: () => void;
  onSkip: () => void;
}

const STEPS = [
  {
    title: '1. Construct Your First Business',
    body: 'Tap any open plot pad in the 3D city (or select Small Shop from the Build Menu below) to place your first storefront.',
  },
  {
    title: '2. Grow Income & District Synergy',
    body: 'Every building generates passive coins each second. Build a Residential Block to add citizens and boost all nearby businesses by +6%.',
  },
  {
    title: '3. Collect Vaults & Upgrade Properties',
    body: 'Tap floating golden coins above rooftops (or Collect All) to harvest bonus vault cash, and tap any building to upgrade its income level.',
  },
  {
    title: '4. Complete Missions & Unlock Landmarks',
    body: 'Open Missions & Stats in the top bar to claim daily contracts, earn XP, and unlock high-yield skyscrapers up to the Digivora Spire.',
  },
];

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  step,
  buildingsCount,
  totalCollections,
  onNext,
  onSkip,
}) => {
  const safeStep = Math.max(0, Math.min(STEPS.length - 1, step));
  const current = STEPS[safeStep];
  const isLast = safeStep === STEPS.length - 1;

  // Contextual hint check for step 0 & 2
  const stepReadyHint =
    safeStep === 0 && buildingsCount > 0
      ? 'Great start! Your first building is earning income.'
      : safeStep === 2 && totalCollections > 0
        ? 'Revenue collected! Keep upgrading properties.'
        : null;

  return (
    <aside className="fixed top-20 left-3 sm:left-4 z-20 w-[min(340px,calc(100vw-24px))] rounded-2xl border border-[#D4AF37]/60 bg-[#0A1628]/96 text-white shadow-2xl pointer-events-auto">
      <div className="flex items-center justify-between border-b border-white/15 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#F5C451]">
          <BookOpen className="h-3.5 w-3.5" />
          <span>City Guide · Step {safeStep + 1} of {STEPS.length}</span>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          title="Skip Tutorial"
          aria-label="Skip Tutorial"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4">
        <h3 className="font-display text-sm font-bold text-white">{current.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{current.body}</p>

        {stepReadyHint && (
          <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>{stepReadyHint}</span>
          </div>
        )}

        {/* Step Dots */}
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[34px] px-2 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
          >
            Skip Guide
          </button>

          <button
            type="button"
            onClick={onNext}
            className="flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] px-4 text-xs font-bold text-[#081221] transition-colors cursor-pointer"
          >
            <span>{isLast ? 'Finish Guide' : 'Next Tip'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
