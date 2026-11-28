import { useEffect, useState } from 'react';
import { CHAPTERS } from '../../data/portfolioData';
import {
  experienceState,
  resetCursor,
  setCursor,
  subscribeBeat,
} from '../../store/experienceState';
import { scrollToSection } from '../../utils/smoothScroll';
import { playClickPulse, playHoverTick } from '../../utils/audio';

export function ProgressRail() {
  const [activeBeat, setActiveBeat] = useState(experienceState.activeBeat);

  useEffect(() => {
    return subscribeBeat(() => setActiveBeat(experienceState.activeBeat));
  }, []);

  const isLime = activeBeat === 4;

  return (
    <aside
      aria-label="Indicador de capítulo"
      className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 xl:flex flex-col items-end gap-3"
    >
      {CHAPTERS.map((chap, idx) => {
        const active = activeBeat === idx;
        return (
          <button
            key={chap.id}
            type="button"
            onClick={() => {
              playClickPulse();
              scrollToSection(chap.id);
            }}
            onMouseEnter={() => {
              playHoverTick();
              setCursor('pointer');
            }}
            onMouseLeave={resetCursor}
            className="group flex items-center gap-2.5 py-0.5"
          >
            <span
              className={`font-mono text-[10px] uppercase tracking-[0.16em] opacity-0 group-hover:opacity-100 transition-all duration-300 ${
                active
                  ? isLime
                    ? 'text-[#182510] font-semibold'
                    : 'text-[#c6f277]'
                  : isLime
                    ? 'text-[#263d17]'
                    : 'text-[#a7aaa0]'
              }`}
            >
              {chap.code} · {chap.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                active
                  ? isLime
                    ? 'h-6 w-1.5 bg-[#182510]'
                    : 'h-6 w-1.5 bg-[#c6f277] shadow-[0_0_12px_rgba(198,242,119,0.7)]'
                  : isLime
                    ? 'h-1.5 w-1.5 bg-[#182510]/35 group-hover:bg-[#182510]'
                    : 'h-1.5 w-1.5 bg-[#f0f0e8]/30 group-hover:bg-[#c6f277]'
              }`}
            />
          </button>
        );
      })}
    </aside>
  );
}
