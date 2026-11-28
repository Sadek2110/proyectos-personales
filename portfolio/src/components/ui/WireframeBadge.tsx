import { useEffect, useState } from 'react';
import {
  experienceState,
  subscribeWireframe,
  toggleWireframeMode,
} from '../../store/experienceState';
import { playClickPulse } from '../../utils/audio';

export function WireframeBadge() {
  const [active, setActive] = useState(experienceState.wireframe);

  useEffect(() => {
    return subscribeWireframe(() => setActive(experienceState.wireframe));
  }, []);

  if (!active) return null;

  return (
    <div className="fixed bottom-5 right-5 md:right-8 z-40 flex items-center gap-3 rounded-full border border-[#c6f277]/50 bg-[#10110f]/95 px-4 py-2 backdrop-blur-md">
      <span className="h-2 w-2 animate-pulse motion-reduce:animate-none rounded-full bg-[#c6f277]" />
      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#c6f277]">
        MAPA DE ONDAS · ACTIVO
      </span>
      <button
        type="button"
        onClick={() => {
          playClickPulse();
          toggleWireframeMode();
        }}
        className="rounded-full border border-[#c6f277]/35 px-2 py-0.5 font-mono text-[10px] text-[#f0f0e8] hover:bg-[#c6f277] hover:text-[#182510] transition-colors"
      >
        [W] SALIR
      </button>
    </div>
  );
}
