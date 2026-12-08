import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, X } from 'lucide-react';

interface TutorialOverlayProps {
  step: number; // 0..3
  ownedPlotsCount: number;
  activeProjectsCount: number;
  propertiesSoldCount: number;
  onNext: () => void;
  onSkip: () => void;
}

const STEPS = [
  {
    title: '1. Inspecter & Acheter un terrain',
    body: 'Touchez une parcelle marquée d’un panneau vert dans la ville 3D (ou via l’onglet Terrains) pour voir sa zone, ses dimensions (24m × 24m) et l’acheter.',
  },
  {
    title: '2. Configurer, Placer & Lancer',
    body: 'Choisissez votre projet, ajustez largeur, profondeur, étages et style architectural, positionnez-le sur la grille et confirmez le chantier.',
  },
  {
    title: '3. Gérer l’équipe & les Finances',
    body: 'Suivez les 5 étapes en 3D, libérez la Phase 2 à 50% et recrutez architectes, ouvriers, ingénieurs et commerciaux dans le menu Entreprise.',
  },
  {
    title: '4. Vendre & Négocier au Marché',
    body: 'Mettez vos biens terminés en vente, comparez les acheteurs virtuels, négociez une contre-offre ou acceptez pour encaisser vos bénéfices !',
  },
];

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  step,
  ownedPlotsCount,
  activeProjectsCount,
  propertiesSoldCount,
  onNext,
  onSkip,
}) => {
  const safeStep = Math.max(0, Math.min(STEPS.length - 1, step));
  const current = STEPS[safeStep];
  const isLast = safeStep === STEPS.length - 1;

  const stepReadyHint =
    safeStep === 0 && ownedPlotsCount > 0
      ? 'Parfait ! Vous possédez un terrain — configurez votre bâtiment.'
      : safeStep === 1 && activeProjectsCount > 0
        ? 'Chantier lancé ! Suivez sa progression en 3D.'
        : safeStep === 3 && propertiesSoldCount > 0
          ? 'Première vente conclue ! Réinvestissez vos profits.'
          : null;

  return (
    <aside className="fixed top-20 left-3 sm:left-4 z-20 w-[min(340px,calc(100vw-24px))] rounded-2xl border border-[#D4AF37]/60 bg-[#0A1628]/96 text-white shadow-2xl pointer-events-auto">
      <div className="flex items-center justify-between border-b border-white/15 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#F5C451]">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Guide Promoteur · Étape {safeStep + 1} / {STEPS.length}</span>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          title="Fermer le guide"
          aria-label="Fermer le guide"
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

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[34px] px-2 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
          >
            Passer
          </button>

          <button
            type="button"
            onClick={onNext}
            className="flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] px-4 text-xs font-bold text-[#081221] transition-colors cursor-pointer"
          >
            <span>{isLast ? 'Terminer' : 'Suivant'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
