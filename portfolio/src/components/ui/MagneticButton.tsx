import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion, isTouchDevice } from '../../utils/device';
import { playClickPulse, playHoverTick } from '../../utils/audio';
import { resetCursor, setCursor } from '../../store/experienceState';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
  onClick?: () => void;
  href?: string;
  target?: string;
  rel?: string;
  cursorLabel?: string;
  ariaLabel?: string;
  type?: 'button' | 'submit';
}

export function MagneticButton({
  children,
  className = '',
  strength = 0.28,
  onClick,
  href,
  target,
  rel,
  cursorLabel,
  ariaLabel,
  type = 'button',
}: MagneticButtonProps) {
  const ref = useRef<HTMLElement>(null);
  const quickXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickYRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || isTouchDevice()) return;

    const ctx = gsap.context(() => {
      quickXRef.current = gsap.quickTo(el, 'x', { duration: 0.36, ease: 'power3.out' });
      quickYRef.current = gsap.quickTo(el, 'y', { duration: 0.36, ease: 'power3.out' });
    }, el);

    return () => {
      quickXRef.current = null;
      quickYRef.current = null;
      ctx.revert();
    };
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el || !quickXRef.current || !quickYRef.current) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * strength;
    const y = (e.clientY - rect.top - rect.height / 2) * strength;
    quickXRef.current(x);
    quickYRef.current(y);
  };

  const handleEnter = () => {
    playHoverTick();
    if (cursorLabel) {
      setCursor('pill', cursorLabel);
    } else {
      setCursor('pointer');
    }
  };

  const handleLeave = () => {
    resetCursor();
    if (!ref.current || prefersReducedMotion()) return;
    gsap.to(ref.current, {
      x: 0,
      y: 0,
      duration: 0.65,
      ease: 'elastic.out(1, 0.42)',
      overwrite: 'auto',
    });
  };

  const handleClick = () => {
    playClickPulse();
    onClick?.();
  };

  if (href) {
    return (
      <a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={href}
        target={target}
        rel={rel}
        aria-label={ariaLabel}
        onMouseMove={handleMove}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onClick={handleClick}
        className={`inline-flex items-center justify-center will-change-transform ${className}`}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type={type}
      aria-label={ariaLabel}
      onMouseMove={handleMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onClick={handleClick}
      className={`inline-flex items-center justify-center will-change-transform ${className}`}
    >
      {children}
    </button>
  );
}
