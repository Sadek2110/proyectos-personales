import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { experienceState, setActiveBeat } from '../store/experienceState';
import { prefersReducedMotion } from './device';

gsap.registerPlugin(ScrollTrigger);

let lenisInstance: Lenis | null = null;
let activeGlideTween: gsap.core.Tween | null = null;
let activeTargetY: number | null = null;
let glideLockedUntil = 0;

const SECTION_IDS = ['inicio', 'sobre-mi', 'proyectos', 'enfoque', 'contacto'] as const;
const ENFOQUE_TRIGGER_ID = 'enfoque-route';
const ENFOQUE_CHECKPOINTS = 4;

export function getLenis(): Lenis | null {
  return lenisInstance;
}

/** Sync global scroll progress, velocity, active section beat & Contact lime zone */
function syncExperienceScrollState(currentY: number, frameDeltaY = 0) {
  const vh = window.innerHeight || 900;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  const progress = Math.max(0, Math.min(1, currentY / maxScroll));

  experienceState.progress = Number.isFinite(progress) ? progress : 0;
  experienceState.velocity = Number.isFinite(frameDeltaY) ? frameDeltaY : 0;

  const probeY = vh * 0.42;
  let beat = 0;

  for (let i = 0; i < SECTION_IDS.length; i++) {
    const el = document.getElementById(SECTION_IDS[i]);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.top <= probeY) {
      beat = i;
    }
  }

  const contactEl = document.getElementById('contacto');
  const contactAtTop = contactEl ? contactEl.getBoundingClientRect().top <= 88 : progress > 0.88;
  experienceState.isContactZone = contactAtTop;
  if (contactAtTop) {
    beat = 4;
  }

  setActiveBeat(beat);
}

/** Compute the vertically centered scroll Y for a section so the entire section fits in one glance */
function getCenteredSectionY(el: HTMLElement): number {
  const scrollY = window.scrollY || window.pageYOffset || 0;
  const vh = window.innerHeight || 900;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
  const rect = el.getBoundingClientRect();
  const absTop = rect.top + scrollY;
  const centeredY = absTop + (rect.height - vh) * 0.5;
  return Math.max(0, Math.min(maxScroll, Math.round(centeredY)));
}

/**
 * Single authoritative silky GSAP scroll glide engine.
 * Works identically going DOWN and going UP with zero conflict against Lenis wheel handlers.
 */
export function smoothGlideToY(targetY: number, duration = 1.7) {
  const vh = window.innerHeight || 900;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
  const clampedTarget = Math.max(0, Math.min(maxScroll, Math.round(targetY)));

  if (activeGlideTween) {
    activeGlideTween.kill();
    activeGlideTween = null;
  }

  const startY = window.scrollY || window.pageYOffset || 0;
  activeTargetY = clampedTarget;

  if (prefersReducedMotion() || Math.abs(clampedTarget - startY) < 2) {
    if (lenisInstance) {
      lenisInstance.scrollTo(clampedTarget, { immediate: true, force: true });
    } else {
      window.scrollTo(0, clampedTarget);
    }
    ScrollTrigger.update();
    syncExperienceScrollState(clampedTarget, 0);
    return;
  }

  // Lock wheel input for the glide duration so trackpad momentum never double-skips or cancels
  glideLockedUntil = performance.now() + Math.round(duration * 1000) + 120;

  const proxy = { y: startY };
  let prevY = startY;

  activeGlideTween = gsap.to(proxy, {
    y: clampedTarget,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => {
      const nextY = proxy.y;
      const dy = nextY - prevY;
      prevY = nextY;

      if (lenisInstance) {
        lenisInstance.scrollTo(nextY, { immediate: true, force: true });
      } else {
        window.scrollTo(0, nextY);
      }
      ScrollTrigger.update();
      syncExperienceScrollState(nextY, dy);
    },
    onComplete: () => {
      activeGlideTween = null;
      if (lenisInstance) {
        lenisInstance.scrollTo(clampedTarget, { immediate: true, force: true });
      } else {
        window.scrollTo(0, clampedTarget);
      }
      ScrollTrigger.update();
      syncExperienceScrollState(clampedTarget, 0);
    },
  });
}

export function markProgrammaticScroll(durationMs = 1800) {
  glideLockedUntil = Math.max(glideLockedUntil, performance.now() + durationMs);
}

export function scrollToSection(id: string) {
  const target = document.getElementById(id);
  if (!target) return;

  if (id === 'enfoque') {
    const st = ScrollTrigger.getById(ENFOQUE_TRIGGER_ID);
    if (st) {
      smoothGlideToY(st.start + 2, 1.75);
      return;
    }
  }

  const targetY = id === 'inicio' ? 0 : getCenteredSectionY(target);
  smoothGlideToY(targetY, 1.75);
}

export function pauseSmoothScroll() {
  experienceState.isModalOpen = true;
  if (activeGlideTween) {
    activeGlideTween.kill();
    activeGlideTween = null;
  }
  lenisInstance?.stop();
}

export function resumeSmoothScroll() {
  experienceState.isModalOpen = false;
  lenisInstance?.start();
}

/**
 * Compute ordered centered mandatory snap stops across all 5 sections,
 * including all 4 maritime checkpoints inside pinned section #enfoque.
 */
function getSnapTargets(): number[] {
  const enfoqueTrigger = ScrollTrigger.getById(ENFOQUE_TRIGGER_ID);
  const stops: number[] = [];

  for (const id of SECTION_IDS) {
    if (id === 'enfoque' && enfoqueTrigger) {
      const span = Math.max(0, enfoqueTrigger.end - enfoqueTrigger.start);
      for (let cp = 0; cp < ENFOQUE_CHECKPOINTS; cp++) {
        const ratio = cp / (ENFOQUE_CHECKPOINTS - 1);
        const rawY = enfoqueTrigger.start + span * ratio;
        const clamped = Math.min(
          Math.max(rawY, enfoqueTrigger.start + 2),
          Math.max(enfoqueTrigger.start + 2, enfoqueTrigger.end - 2)
        );
        stops.push(Math.round(clamped));
      }
      continue;
    }

    const el = document.getElementById(id);
    if (!el) continue;
    stops.push(id === 'inicio' ? 0 : getCenteredSectionY(el));
  }

  stops.sort((a, b) => a - b);
  const clean: number[] = [];
  for (const y of stops) {
    if (clean.length === 0 || Math.abs(y - clean[clean.length - 1]) > 12) {
      clean.push(y);
    }
  }
  return clean;
}

/** Allow native internal scrolling inside modals/drawers */
function isInsideScrollableChild(target: EventTarget | null): boolean {
  let node = target as HTMLElement | null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 4) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

export function initSmoothScroll(): () => void {
  const reduced = prefersReducedMotion();
  const lenis = new Lenis({
    duration: reduced ? 0.01 : 1.5,
    easing: (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    smoothWheel: !reduced,
    touchMultiplier: 1.35,
  });

  lenisInstance = lenis;

  let wheelAccum = 0;
  let wheelResetTimer: number | null = null;
  let settleTimer: number | null = null;

  const isDesktopGuidedActive = () =>
    !reduced &&
    window.innerWidth >= 1024 &&
    !experienceState.isModalOpen;

  const findNearestIndex = (stops: number[], currentY: number): number => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < stops.length; i++) {
      const d = Math.abs(stops[i] - currentY);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  // Capture-phase wheel listener runs BEFORE Lenis so Lenis NEVER cancels or jolts our slow cinematic glide
  const onWheelCapture = (e: WheelEvent) => {
    if (!isDesktopGuidedActive()) return;
    if (e.ctrlKey || e.metaKey) return;
    if (isInsideScrollableChild(e.target)) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const now = performance.now();
    if (now < glideLockedUntil || activeGlideTween) {
      wheelAccum = 0;
      return;
    }

    wheelAccum += e.deltaY;
    if (wheelResetTimer !== null) window.clearTimeout(wheelResetTimer);
    wheelResetTimer = window.setTimeout(() => {
      wheelAccum = 0;
    }, 160);

    if (Math.abs(wheelAccum) < 28) return;

    const stops = getSnapTargets();
    if (stops.length < 2) return;

    const currentY = window.scrollY || window.pageYOffset || 0;
    const baseY =
      activeTargetY !== null && Math.abs(currentY - activeTargetY) < 60
        ? activeTargetY
        : currentY;
    const currentIdx = findNearestIndex(stops, baseY);
    const direction = wheelAccum > 0 ? 1 : -1;
    const nextIdx = Math.max(0, Math.min(stops.length - 1, currentIdx + direction));

    wheelAccum = 0;

    if (nextIdx === currentIdx && Math.abs(stops[currentIdx] - currentY) < 8) {
      return;
    }

    // Slow, clearly visible silky glide (1.75s between full sections, 1.55s between boat checkpoints)
    const isCheckpointMove = Math.abs(stops[nextIdx] - stops[currentIdx]) > 920;
    smoothGlideToY(stops[nextIdx], isCheckpointMove ? 1.65 : 1.75);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!isDesktopGuidedActive()) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return;
    }

    let dir: 1 | -1 | 0 = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
    else return;

    e.preventDefault();
    if (performance.now() < glideLockedUntil || activeGlideTween) return;

    const stops = getSnapTargets();
    if (stops.length < 2) return;
    const currentY = window.scrollY || window.pageYOffset || 0;
    const currentIdx = findNearestIndex(stops, currentY);
    const nextIdx = Math.max(0, Math.min(stops.length - 1, currentIdx + dir));
    if (nextIdx !== currentIdx) {
      smoothGlideToY(stops[nextIdx], 1.7);
    }
  };

  // If user drags the native scrollbar manually, gently center onto nearest section on release
  const scheduleScrollbarSettle = () => {
    if (settleTimer !== null) window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      if (!isDesktopGuidedActive()) return;
      if (activeGlideTween || performance.now() < glideLockedUntil) return;
      const stops = getSnapTargets();
      if (stops.length < 2) return;
      const currentY = window.scrollY || window.pageYOffset || 0;
      const nearestIdx = findNearestIndex(stops, currentY);
      if (Math.abs(stops[nearestIdx] - currentY) > 14) {
        smoothGlideToY(stops[nearestIdx], 1.15);
      }
    }, 280);
  };

  lenis.on('scroll', (e: { scroll: number; velocity: number }) => {
    if (activeGlideTween) return;
    ScrollTrigger.update();
    syncExperienceScrollState(e.scroll, e.velocity);
    if (isDesktopGuidedActive() && performance.now() >= glideLockedUntil) {
      scheduleScrollbarSettle();
    }
  });

  const tick = (time: number) => {
    lenis.raf(time * 1000);
  };

  // Capture: true guarantees our handler intercepts wheel BEFORE Lenis's internal listener
  window.addEventListener('wheel', onWheelCapture, { passive: false, capture: true });
  window.addEventListener('keydown', onKeyDown);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  syncExperienceScrollState(window.scrollY || 0, 0);

  return () => {
    if (activeGlideTween) {
      activeGlideTween.kill();
      activeGlideTween = null;
    }
    if (wheelResetTimer !== null) window.clearTimeout(wheelResetTimer);
    if (settleTimer !== null) window.clearTimeout(settleTimer);
    window.removeEventListener('wheel', onWheelCapture, { capture: true });
    window.removeEventListener('keydown', onKeyDown);
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenisInstance = null;
  };
}
