import { useState } from 'react';
import { X } from 'lucide-react';
import {
  getMotionOverride,
  isSystemReducedMotion,
  setMotionOverride,
} from '../../utils/device';

export function MotionBanner() {
  const [dismissed, setDismissed] = useState(false);
  const showBanner =
    !dismissed && isSystemReducedMotion() && getMotionOverride() !== 'full';

  if (!showBanner) return null;

  const handleEnableFullMotion = () => {
    setMotionOverride('full');
    window.location.reload();
  };

  return (
    <div
      role="status"
      className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 w-[calc(100%-2rem)] max-w-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c6f277]/40 bg-[#10110f]/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#f0f0e8]">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#c6f277]" aria-hidden="true" />
          <span>
            Tu sistema tiene las animaciones desactivadas (
            <code className="font-mono text-[11px] text-[#c6f277]">
              reduced-motion
            </code>
            ).
          </span>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={handleEnableFullMotion}
            className="rounded-full bg-[#c6f277] px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#14200e] hover:bg-[#d7f896] transition-colors"
          >
            Activar modo 3D completo
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Cerrar aviso"
            className="rounded-full p-1 text-[#a7aaa0] hover:text-[#f0f0e8] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
