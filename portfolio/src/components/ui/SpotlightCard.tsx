import { useRef, type ReactNode } from 'react';
import { isTouchDevice, prefersReducedMotion } from '../../utils/device';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  accentHex?: string;
  as?: 'div' | 'article' | 'button';
  type?: 'button' | 'submit';
  role?: string;
  'aria-selected'?: boolean;
  tabIndex?: number;
  onClick?: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function SpotlightCard({
  children,
  className = '',
  accentHex = '#c6f277',
  as: Tag = 'div',
  type,
  role,
  'aria-selected': ariaSelected,
  tabIndex,
  onClick,
  onKeyDown,
  onMouseEnter,
  onMouseLeave,
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el || isTouchDevice() || prefersReducedMotion()) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <Tag
      ref={cardRef as never}
      type={Tag === 'button' ? (type ?? 'button') : undefined}
      role={role}
      aria-selected={ariaSelected}
      tabIndex={tabIndex}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onMouseMove={handleMouseMove}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{ '--spotlight-color': accentHex } as React.CSSProperties}
      className={`spotlight-card group relative overflow-hidden ${className}`}
    >
      {/* Subtle mouse-following surface + border sheen (zero React re-renders) */}
      <span aria-hidden="true" className="spotlight-surface pointer-events-none absolute inset-0 rounded-[inherit]" />
      <span aria-hidden="true" className="spotlight-border pointer-events-none absolute inset-0 rounded-[inherit]" />
      <div className="relative z-10 h-full">{children}</div>
    </Tag>
  );
}
