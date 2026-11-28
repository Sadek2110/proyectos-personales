import { useEffect, useState } from 'react';
import { experienceState, subscribeReady } from '../../store/experienceState';
import { prefersReducedMotion } from '../../utils/device';

export function Preloader({ onComplete }: { onComplete: () => void }) {
  const [percent, setPercent] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const timeouts: number[] = [];
    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timeouts.push(id);
      return id;
    };

    const reduced = prefersReducedMotion();
    if (reduced) {
      setPercent(100);
      setExiting(true);
      schedule(() => {
        setHidden(true);
        onComplete();
      }, 180);
      return () => {
        timeouts.forEach((id) => window.clearTimeout(id));
      };
    }

    let current = 0;
    let readyFlag = experienceState.isReady;
    const unsub = subscribeReady(() => {
      readyFlag = experienceState.isReady;
    });

    // Fallback safety timer in case WebGL takes longer
    schedule(() => {
      readyFlag = true;
    }, 1500);

    const interval = window.setInterval(() => {
      const cap = readyFlag ? 100 : 88;
      const step = readyFlag ? 7 : 4;
      current = Math.min(cap, current + step);
      setPercent(current);

      if (current >= 100) {
        window.clearInterval(interval);
        schedule(() => {
          setExiting(true);
          schedule(() => {
            setHidden(true);
            onComplete();
          }, 620);
        }, 140);
      }
    }, 26);

    return () => {
      unsub();
      window.clearInterval(interval);
      timeouts.forEach((id) => window.clearTimeout(id));
    };
  }, [onComplete]);

  if (hidden) return null;

  return (
    <div
      aria-label="Cargando experiencia 3D"
      className={`fixed inset-0 z-[200] flex flex-col justify-between bg-[#10110f] px-6 py-8 md:px-12 md:py-10 transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] ${
        exiting ? '-translate-y-full pointer-events-none' : 'translate-y-0'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-display text-lg font-extrabold tracking-tight text-[#f0f0e8]">
          s/b<span className="text-[#c6f277]">.</span>
        </span>
        <span className="micro-label text-[#a7aaa0]">
          COMPILANDO SHADERS GLSL · CEUTA, ES
        </span>
      </div>

      <div className="my-auto flex flex-col gap-6">
        <div className="flex items-end justify-between border-b border-[#f0f0e8]/10 pb-4">
          <div className="space-y-1.5">
            <p className="micro-label text-[#c6f277]">CALIBRANDO FÍSICA DE AGUA WEBGL</p>
            <p className="font-display text-xl md:text-2xl font-semibold tracking-tight text-[#f0f0e8]">
              Sadek Ben Jouda Akil
            </p>
          </div>
          <span className="font-mono text-5xl md:text-7xl font-medium tracking-tighter text-[#f0f0e8] tabular-nums">
            {String(percent).padStart(2, '0')}
          </span>
        </div>

        <div className="h-[2px] w-full overflow-hidden bg-[#f0f0e8]/10">
          <div
            className="h-full bg-[#c6f277] transition-all duration-100 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-[#a7aaa0]">
        <span className="micro-label">UNA IDEA. MUCHAS POSIBILIDADES.</span>
        <span className="micro-label text-[#c6f277]">DAW 2026</span>
      </div>
    </div>
  );
}
