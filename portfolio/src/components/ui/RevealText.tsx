import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/device';

interface RevealTextProps {
  lines: string[];
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
  mode?: 'lines' | 'words';
  className?: string;
  lineClassName?: string;
  delay?: number;
  immediate?: boolean;
}

export function RevealText({
  lines,
  as: Tag = 'h2',
  mode = 'words',
  className = '',
  lineClassName = '',
  delay = 0,
  immediate = false,
}: RevealTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const nodes = el.querySelectorAll('.reveal-token-inner');
    if (prefersReducedMotion()) {
      gsap.set(nodes, { yPercent: 0, rotateZ: 0, skewY: 0, opacity: 1 });
      return;
    }

    let revealed = false;
    let observer: IntersectionObserver | null = null;

    const ctx = gsap.context(() => {
      gsap.set(nodes, {
        yPercent: 115,
        rotateZ: 1.5,
        skewY: 3,
        opacity: 0.001,
        transformOrigin: 'left bottom',
      });

      const playReveal = () => {
        if (revealed) return;
        revealed = true;
        gsap.to(nodes, {
          yPercent: 0,
          rotateZ: 0,
          skewY: 0,
          opacity: 1,
          duration: mode === 'words' ? 0.88 : 0.98,
          stagger: mode === 'words' ? 0.045 : 0.075,
          delay,
          ease: 'power4.out',
          overwrite: 'auto',
        });
      };

      if (immediate) {
        playReveal();
      } else {
        // Native IntersectionObserver is immune to dynamic image/filter/portal height shifts
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                playReveal();
                observer?.disconnect();
                break;
              }
            }
          },
          { threshold: 0.05, rootMargin: '0px 0px -4% 0px' }
        );
        observer.observe(el);
      }
    }, el);

    return () => {
      observer?.disconnect();
      ctx.revert();
    };
  }, [delay, immediate, lines.length, mode]);

  return (
    <Tag ref={containerRef as never} className={className}>
      {lines.map((line, i) => {
        if (mode === 'lines') {
          return (
            <span
              key={`${line}-${i}`}
              className="block overflow-hidden pt-[0.08em] pb-[0.24em] -mb-[0.18em] px-[0.08em] -mx-[0.08em]"
            >
              <span
                className={`reveal-token-inner block will-change-transform ${lineClassName}`}
              >
                {line}
              </span>
            </span>
          );
        }

        const words = line.split(' ');
        return (
          <span key={`${line}-${i}`} className="block leading-[inherit]">
            {words.map((word, wIdx) => (
              <span
                key={`${word}-${wIdx}`}
                className="inline-block overflow-hidden align-bottom pt-[0.08em] pb-[0.24em] -mb-[0.18em] pl-[0.03em] pr-[0.14em] -ml-[0.03em] mr-[0.14em] last:-mr-[0.14em]"
              >
                <span
                  className={`reveal-token-inner inline-block will-change-transform ${lineClassName}`}
                >
                  {word}
                </span>
              </span>
            ))}
          </span>
        );
      })}
    </Tag>
  );
}
