import { useState } from 'react';
import { ONBOARDING_DEFERRED_KEY, ONBOARDING_STATUS_KEY, ONBOARDING_STEP_KEY, tourSteps, type TourPhase } from './tourSteps';

function initialPhase(): TourPhase | null {
  try {
    const savedStep = window.sessionStorage.getItem(ONBOARDING_STEP_KEY);
    const step = savedStep === null ? -1 : Number(savedStep);
    if (Number.isInteger(step) && step >= 0 && step < tourSteps.length) return step;
    const status = window.localStorage.getItem(ONBOARDING_STATUS_KEY);
    if (status === 'completed' || status === 'skipped' || window.sessionStorage.getItem(ONBOARDING_DEFERRED_KEY)) {
      return null;
    }
  } catch {
    // The tour can still run when the browser blocks persistent storage.
  }
  return 'welcome';
}

function rememberStep(step: number | null) {
  try {
    if (step === null) window.sessionStorage.removeItem(ONBOARDING_STEP_KEY);
    else window.sessionStorage.setItem(ONBOARDING_STEP_KEY, String(step));
  } catch { /* Storage is optional. */ }
}

export function useOnboardingTour() {
  const [phase, setPhase] = useState(initialPhase);
  const step = typeof phase === 'number' ? tourSteps[phase] : undefined;

  const goToStep = (index: number) => {
    rememberStep(index);
    setPhase(index);
  };

  const saveOutcome = (outcome: 'completed' | 'skipped') => {
    rememberStep(null);
    try { window.localStorage.setItem(ONBOARDING_STATUS_KEY, outcome); } catch { /* Storage is optional. */ }
  };

  const defer = () => {
    try { window.sessionStorage.setItem(ONBOARDING_DEFERRED_KEY, 'true'); } catch { /* Storage is optional. */ }
    setPhase(null);
  };

  const skip = () => {
    saveOutcome('skipped');
    setPhase(null);
  };

  const next = () => {
    if (typeof phase !== 'number') return;
    if (phase === tourSteps.length - 1) {
      saveOutcome('completed');
      setPhase('complete');
    } else {
      goToStep(phase + 1);
    }
  };

  return {
    phase,
    step,
    open: () => setPhase('welcome'),
    start: () => goToStep(0),
    back: () => { if (typeof phase === 'number' && phase > 0) goToStep(phase - 1); },
    next,
    defer,
    skip,
    close: () => {
      if (phase === 'welcome') defer();
      else if (phase === 'complete') setPhase(null);
      else skip();
    },
  };
}
