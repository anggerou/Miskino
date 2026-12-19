import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Button, Card, Icon, ProgressBar } from '../../components/ui';
import { useDataStore } from '../../stores/useDataStore';

const SLIDES = [
  {
    title: 'Log any expense in under 5 seconds',
    description: 'Tap, type the amount, pick a category, and you are done. No messy forms or clutter.',
    preview: (
      <Card variant="hero" className="w-full max-w-[290px] flex flex-col gap-md text-left">
        <div className="flex items-center justify-between">
          <span className="text-label-md text-dark-card-muted">Tap · Voice · Scan</span>
          <span className="w-8 h-8 rounded-full bg-primary text-on-primary inline-flex items-center justify-center">
            <Icon name="add" size={18} strokeWidth={2.5} />
          </span>
        </div>
        <p className="font-display text-display-lg-mobile tabular-nums">-Rp 35.000</p>
        <div className="flex items-center gap-sm">
          <span className="px-md py-1 rounded-full bg-primary text-on-primary text-label-sm font-label inline-flex items-center gap-1">
            <Icon name="restaurant" size={14} /> Food
          </span>
          <span className="px-md py-1 rounded-full bg-dark-surface-secondary text-white text-label-sm font-label">
            Lunch at warung
          </span>
        </div>
      </Card>
    ),
  },
  {
    title: 'Know what is left at a glance',
    description: 'Friendly monthly budgets show how much you can still spend in plain, everyday words.',
    preview: (
      <Card variant="secondary" className="w-full max-w-[290px] flex flex-col gap-md text-left">
        <div className="flex items-center justify-between">
          <span className="font-title text-title-md inline-flex items-center gap-xs">
            <Icon name="restaurant" size={18} /> Food
          </span>
          <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
            73% used
          </span>
        </div>
        <ProgressBar value={73} ariaLabel="Example budget" trackClassName="bg-light-surface dark:bg-dark-surface" />
        <p className="text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          You have Rp 250.000 left
        </p>
      </Card>
    ),
  },
  {
    title: 'Calm habits that stick',
    description: 'See where your money goes each month and split bills fairly without spreadsheets.',
    preview: (
      <Card variant="secondary" className="w-full max-w-[290px] flex flex-col gap-md text-left">
        <div className="flex items-center justify-between">
          <span className="font-title text-title-md">This week</span>
          <span className="px-md py-0.5 rounded-full bg-light-income-surface text-light-on-income-surface text-label-sm font-label">
            12% less
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5 items-end h-20">
          {[45, 30, 78, 25, 62, 16, 16].map((h, i) => (
            <div
              key={i}
              className={`w-full rounded-full ${i < 5 ? 'bg-primary' : 'bg-light-outline dark:bg-dark-outline'}`}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </Card>
    ),
  },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const updateSettings = useDataStore((s) => s.updateSettings);
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const isLast = index === SLIDES.length - 1;

  const handleSkip = async () => {
    await updateSettings({ onboardingCompleted: true }).catch(() => {});
    navigate('/', { replace: true });
  };

  const handleNext = () => {
    if (isLast) navigate('/onboarding/setup');
    else setIndex((i) => i + 1);
  };

  return (
    <div
      className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-xl"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (dx < -45 && index < SLIDES.length - 1) setIndex((i) => i + 1);
        if (dx > 45 && index > 0) setIndex((i) => i - 1);
        touchStartX.current = null;
      }}
    >
      <header className="flex items-center justify-between">
        <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Miskino
        </span>
        <button
          type="button"
          onClick={handleSkip}
          className="min-h-[48px] px-lg rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted"
        >
          Skip
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center gap-2xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -24 }}
            transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
            className="flex flex-col items-center gap-2xl w-full"
          >
            {SLIDES[index].preview}
            <div className="flex flex-col gap-sm max-w-[310px]">
              <h1 className="font-headline text-headline-lg-mobile">{SLIDES[index].title}</h1>
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                {SLIDES[index].description}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center justify-center gap-sm" role="tablist" aria-label="Onboarding slides">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Slide ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2.5 rounded-full transition-all duration-state-change ${
                i === index ? 'w-8 bg-dark-card dark:bg-primary' : 'w-2.5 bg-light-outline dark:bg-dark-outline'
              }`}
            />
          ))}
        </div>
      </main>

      <footer className="pb-xs">
        <Button fullWidth size="lg" onClick={handleNext}>
          {isLast ? 'Get started' : 'Continue'}
        </Button>
      </footer>
    </div>
  );
}
