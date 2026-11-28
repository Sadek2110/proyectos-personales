const MOTION_STORAGE_KEY = 'sadek-motion-pref';

export type MotionOverride = 'full' | 'reduced' | null;

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(hover: none), (pointer: coarse)').matches;
}

export function isSystemReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getMotionOverride(): MotionOverride {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(MOTION_STORAGE_KEY);
    if (saved === 'full' || saved === 'reduced') return saved;
  } catch {
    // Ignore storage access restrictions
  }
  return null;
}

export function setMotionOverride(mode: MotionOverride): void {
  if (typeof window === 'undefined') return;
  try {
    if (mode === null) {
      window.localStorage.removeItem(MOTION_STORAGE_KEY);
      delete document.documentElement.dataset.motion;
    } else {
      window.localStorage.setItem(MOTION_STORAGE_KEY, mode);
      document.documentElement.dataset.motion = mode;
    }
  } catch {
    // Ignore storage access restrictions
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const override = getMotionOverride();
  if (override === 'full') {
    document.documentElement.dataset.motion = 'full';
    return false;
  }
  if (override === 'reduced') {
    document.documentElement.dataset.motion = 'reduced';
    return true;
  }
  return isSystemReducedMotion();
}

export function getClampedDpr(): number {
  if (typeof window === 'undefined') return 1;
  const cap = isMobileViewport() ? 1.5 : 2;
  return Math.min(window.devicePixelRatio || 1, cap);
}
