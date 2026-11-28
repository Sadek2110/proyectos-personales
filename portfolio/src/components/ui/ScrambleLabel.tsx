import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../../utils/device';

gsap.registerPlugin(ScrollTrigger);

const GLYPHS = '_/01#[]·:';

interface ScrambleLabelProps {
  text: string;
  className?: string;
  immediate?: boolean;
  delay?: number;
  durationMs?: number;
}

export function ScrambleLabel({
  text,
  className = '',
  immediate = false,
  delay = 0,
  durationMs = 550,
}: ScrambleLabelProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) {
      setDisplay(text);
      return;
    }

    let rafId = 0;
    let delayTimer = 0;
    let started = false;

    const runDecode = () => {
      if (started) return;
      started = true;
      const startTime = performance.now();
      const length = text.length;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / durationMs, 1);
        const revealedCount = Math.floor(t * length);

        let next = '';
        for (let i = 0; i < length; i++) {
          const ch = text[i];
          if (ch === ' ' || ch === '/' || ch === '·') {
            next += ch;
          } else if (i < revealedCount) {
            next += ch;
          } else {
            next += GLYPHS[(i + Math.floor(elapsed / 38)) % GLYPHS.length];
          }
        }
        setDisplay(next);

        if (t < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          setDisplay(text);
        }
      };

      rafId = requestAnimationFrame(step);
    };

    if (immediate) {
      delayTimer = window.setTimeout(runDecode, delay * 1000);
      return () => {
        window.clearTimeout(delayTimer);
        cancelAnimationFrame(rafId);
      };
    }

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        delayTimer = window.setTimeout(runDecode, delay * 1000);
      },
    });

    return () => {
      trigger.kill();
      window.clearTimeout(delayTimer);
      cancelAnimationFrame(rafId);
    };
  }, [text, immediate, delay, durationMs]);

  return (
    <span ref={ref} aria-label={text} className={className}>
      <span aria-hidden="true">{display}</span>
    </span>
  );
}
