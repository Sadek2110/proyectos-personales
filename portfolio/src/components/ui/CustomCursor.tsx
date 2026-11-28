import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { subscribeCursor, type CursorState } from '../../store/experienceState';
import { isTouchDevice, prefersReducedMotion } from '../../utils/device';
import { damp } from '../../utils/math';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [cursorState, setCursorState] = useState<CursorState>({
    variant: 'default',
    label: '',
  });
  const [visible, setVisible] = useState(false);
  const [onLimeSurface, setOnLimeSurface] = useState(false);

  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef(false);
  const onLimeRef = useRef(false);

  useEffect(() => {
    if (isTouchDevice() || prefersReducedMotion()) return;
    setEnabled(true);
    document.body.classList.add('has-custom-cursor');

    const unsub = subscribeCursor((next) => setCursorState(next));

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;

    const syncSurfaceContrast = (x: number, y: number) => {
      const el = document.elementFromPoint(x, y) as HTMLElement | null;
      const surface = el?.closest<HTMLElement>('[data-cursor-surface]')?.dataset.cursorSurface;
      const nextOnLime = surface === 'lime';
      if (nextOnLime !== onLimeRef.current) {
        onLimeRef.current = nextOnLime;
        setOnLimeSurface(nextOnLime);
      }
    };

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }
      syncSurfaceContrast(targetX, targetY);
    };

    const onScroll = () => {
      if (visibleRef.current) {
        syncSurfaceContrast(targetX, targetY);
      }
    };

    const onLeave = () => {
      if (visibleRef.current) {
        visibleRef.current = false;
        setVisible(false);
      }
    };

    // Share unified GSAP ticker instead of spawning a separate RAF loop
    const tick = (_time: number, deltaTimeMs: number) => {
      if (document.hidden) return;
      const dt = Math.min(deltaTimeMs / 1000, 0.05);

      currentX = damp(currentX, targetX, 14, dt);
      currentY = damp(currentY, targetY, 14, dt);

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    gsap.ticker.add(tick);

    return () => {
      unsub();
      gsap.ticker.remove(tick);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mouseleave', onLeave);
      document.body.classList.remove('has-custom-cursor');
    };
  }, []);

  if (!enabled) return null;

  const isPill = cursorState.variant === 'pill' && Boolean(cursorState.label);
  const isPointer = cursorState.variant === 'pointer';

  const ringClasses = onLimeSurface
    ? isPill
      ? 'h-9 px-4 bg-[#182510] border-[#182510] text-[#c6f277] shadow-[0_10px_28px_rgba(24,37,16,0.32)]'
      : isPointer
        ? 'h-11 w-11 border-[#182510] bg-[#182510]/15'
        : 'h-7 w-7 border-[#182510]/70 bg-transparent'
    : isPill
      ? 'h-9 px-4 bg-[#c6f277] border-[#c6f277] text-[#182510] shadow-[0_0_24px_rgba(198,242,119,0.45)]'
      : isPointer
        ? 'h-11 w-11 border-[#c6f277] bg-[#c6f277]/15'
        : 'h-7 w-7 border-[#f0f0e8]/45 bg-transparent';

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[120] pointer-events-none transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Damped outer ring / contextual pill */}
      <div ref={ringRef} className="fixed top-0 left-0 will-change-transform">
        <div
          className={`flex items-center justify-center rounded-full border transition-all duration-300 ease-out ${ringClasses}`}
        >
          {isPill && (
            <span className="font-mono text-[10px] font-semibold tracking-[0.18em] uppercase whitespace-nowrap">
              {cursorState.label}
            </span>
          )}
        </div>
      </div>

      {/* Crisp center precision dot */}
      <div
        ref={dotRef}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-200 ${
          isPill ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className={`h-2 w-2 rounded-full transition-colors duration-200 ${
            onLimeSurface ? 'bg-[#182510]' : 'bg-[#c6f277]'
          }`}
        />
      </div>
    </div>
  );
}
