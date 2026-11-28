import { useEffect, useState } from 'react';
import { Menu, Terminal, VolumeX, X, ArrowUpRight } from 'lucide-react';
import { PORTFOLIO_IDENTITY } from '../../data/portfolioData';
import {
  experienceState,
  resetCursor,
  setCursor,
  setMutedState,
  subscribeBeat,
  subscribeMute,
} from '../../store/experienceState';
import {
  pauseSmoothScroll,
  resumeSmoothScroll,
  scrollToSection,
} from '../../utils/smoothScroll';
import { playClickPulse, playHoverTick, playToggleSound } from '../../utils/audio';

interface NavbarProps {
  onOpenTerminal: () => void;
  onOpenContact: () => void;
}

const NAV_LINKS = [
  { id: 'sobre-mi', label: 'Sobre mí', code: '02', beat: 1 },
  { id: 'proyectos', label: 'Proyectos', code: '03', beat: 2 },
  { id: 'enfoque', label: 'Enfoque', code: '04', beat: 3 },
];

export function Navbar({ onOpenTerminal, onOpenContact }: NavbarProps) {
  const [activeBeat, setActiveBeat] = useState(experienceState.activeBeat);
  const [inLimeZone, setInLimeZone] = useState(experienceState.isContactZone);
  const [isMuted, setIsMuted] = useState(experienceState.isMuted);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const syncZone = () => {
      setActiveBeat(experienceState.activeBeat);
      const contactEl = document.getElementById('contacto');
      const atTop = contactEl
        ? contactEl.getBoundingClientRect().top <= 88
        : experienceState.isContactZone;
      setInLimeZone(atTop);
    };

    const u1 = subscribeBeat(syncZone);
    const u2 = subscribeMute(() => setIsMuted(experienceState.isMuted));
    window.addEventListener('scroll', syncZone, { passive: true });
    window.addEventListener('resize', syncZone, { passive: true });
    syncZone();

    return () => {
      u1();
      u2();
      window.removeEventListener('scroll', syncZone);
      window.removeEventListener('resize', syncZone);
    };
  }, []);

  // Lock/unlock Lenis smooth scroll & Escape key when mobile drawer opens/closes
  useEffect(() => {
    if (!mobileOpen) return;
    pauseSmoothScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      resumeSmoothScroll();
    };
  }, [mobileOpen]);

  const handleToggleAudio = () => {
    const nextMuted = !isMuted;
    setMutedState(nextMuted);
    playToggleSound(!nextMuted);
  };

  const handleNavClick = (id: string) => {
    playClickPulse();
    setMobileOpen(false);
    scrollToSection(id);
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 px-4 pt-4 md:px-8 md:pt-5 pointer-events-none">
        <nav
          aria-label="Navegación principal"
          data-cursor-surface={inLimeZone ? 'lime' : 'dark'}
          className={`pointer-events-auto mx-auto flex max-w-7xl items-center justify-between rounded-full px-4 py-2.5 md:px-6 transition-all duration-300 ${
            inLimeZone
              ? 'bg-[#c6f277]/90 border border-[#182510]/20 text-[#182510] backdrop-blur-xl shadow-[0_10px_32px_rgba(24,37,16,0.12)]'
              : 'glass-panel text-[#f0f0e8]'
          }`}
        >
          {/* Left: Monogram + Location */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleNavClick('inicio')}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pointer');
              }}
              onMouseLeave={resetCursor}
              className={`font-display text-lg md:text-xl font-extrabold tracking-tight transition-colors ${
                inLimeZone
                  ? 'text-[#182510] hover:text-[#263d17]'
                  : 'text-[#f0f0e8] hover:text-[#c6f277]'
              }`}
            >
              s/b
              <span className={inLimeZone ? 'text-[#263d17]' : 'text-[#c6f277]'}>.</span>
            </button>

            <div
              className={`hidden sm:flex items-center gap-2 border-l pl-4 ${
                inLimeZone ? 'border-[#182510]/20' : 'border-[#f0f0e8]/15'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  inLimeZone ? 'bg-[#182510]' : 'bg-[#c6f277]'
                }`}
              />
              <span
                className={`font-mono text-[11px] uppercase tracking-[0.14em] ${
                  inLimeZone ? 'text-[#263d17]' : 'text-[#b5c1a7]'
                }`}
              >
                {PORTFOLIO_IDENTITY.locationShort}
              </span>
            </div>
          </div>

          {/* Center: Section Links */}
          <ul className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const isActive = activeBeat === link.beat && !inLimeZone;
              return (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => handleNavClick(link.id)}
                    onMouseEnter={() => {
                      playHoverTick();
                      setCursor('pointer');
                    }}
                    onMouseLeave={resetCursor}
                    className={`group flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all ${
                      inLimeZone
                        ? 'text-[#182510]/80 hover:text-[#182510] hover:bg-[#182510]/10'
                        : isActive
                          ? 'bg-[#c6f277]/15 text-[#c6f277]'
                          : 'text-[#f0f0e8]/80 hover:text-[#f0f0e8] hover:bg-[#f0f0e8]/5'
                    }`}
                  >
                    <span>{link.label}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        inLimeZone
                          ? 'text-[#263d17]/75 group-hover:text-[#182510]'
                          : 'text-[#a7aaa0] group-hover:text-[#c6f277]'
                      }`}
                    >
                      {link.code}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Right: Terminal, SFX, Hablemos CTA, Mobile Drawer Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playClickPulse();
                onOpenTerminal();
              }}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pill', 'EJECUTAR');
              }}
              onMouseLeave={resetCursor}
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] tracking-[0.06em] transition-colors ${
                inLimeZone
                  ? 'border-[#182510]/25 bg-[#182510]/5 text-[#182510] hover:bg-[#182510]/15'
                  : 'border-[#f0f0e8]/15 bg-[#10110f]/60 text-[#b5c1a7] hover:border-[#c6f277]/60 hover:text-[#c6f277]'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Terminal</span>
            </button>

            <button
              type="button"
              onClick={handleToggleAudio}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pointer');
              }}
              onMouseLeave={resetCursor}
              aria-label={isMuted ? 'Activar sonido ambiente y SFX' : 'Silenciar sonido ambiente y SFX'}
              title={isMuted ? 'Activar SFX + ambiente' : 'Silenciar SFX + ambiente'}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                inLimeZone
                  ? !isMuted
                    ? 'border-[#182510] bg-[#182510]/15 text-[#182510]'
                    : 'border-[#182510]/25 bg-[#182510]/5 text-[#263d17] hover:text-[#182510]'
                  : !isMuted
                    ? 'border-[#c6f277]/60 bg-[#c6f277]/15 text-[#c6f277]'
                    : 'border-[#f0f0e8]/15 bg-[#10110f]/50 text-[#a7aaa0] hover:text-[#f0f0e8]'
              }`}
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <span aria-hidden="true" className="inline-flex h-3.5 items-end gap-[2px]">
                  {[
                    { delay: '0ms', duration: '0.78s' },
                    { delay: '180ms', duration: '0.62s' },
                    { delay: '90ms', duration: '0.92s' },
                    { delay: '260ms', duration: '0.71s' },
                  ].map((bar, i) => (
                    <span
                      key={i}
                      className={`eq-bar w-[2px] h-full rounded-full ${
                        inLimeZone ? 'bg-[#182510]' : 'bg-[#c6f277]'
                      }`}
                      style={{ animationDelay: bar.delay, animationDuration: bar.duration }}
                    />
                  ))}
                </span>
              )}
              <span className="hidden md:inline">SFX</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClickPulse();
                onOpenContact();
              }}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pill', 'ABRIR');
              }}
              onMouseLeave={resetCursor}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs md:text-sm font-semibold transition-colors ${
                inLimeZone
                  ? 'bg-[#182510] text-[#c6f277] hover:bg-[#263d17]'
                  : 'bg-[#c6f277] text-[#182510] hover:bg-[#d8ff91]'
              }`}
            >
              <span>Hablemos</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                playClickPulse();
                setMobileOpen((v) => !v);
              }}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
              className={`inline-flex lg:hidden items-center justify-center rounded-full border p-2 transition-colors ${
                inLimeZone
                  ? 'border-[#182510]/30 text-[#182510] hover:bg-[#182510]/10'
                  : 'border-[#f0f0e8]/15 text-[#f0f0e8] hover:border-[#c6f277]'
              }`}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>
      </header>

      {/* Clean Mobile Drawer Menu */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación móvil"
          data-lenis-prevent
          className="fixed inset-0 z-40 lg:hidden bg-[#10110f]/95 backdrop-blur-lg"
        >
          <div className="flex h-full flex-col justify-between overflow-y-auto px-6 pt-28 pb-10">
            <div className="space-y-4">
              <p className="micro-label text-[#c6f277]">NAVEGACIÓN</p>
              <div className="flex flex-col divide-y divide-[#f0f0e8]/10 border-y border-[#f0f0e8]/10">
                {[
                  { id: 'inicio', label: 'Inicio', code: '01' },
                  ...NAV_LINKS,
                  { id: 'contacto', label: 'Hablemos', code: '05' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className="flex items-center justify-between py-5 text-left"
                  >
                    <span className="font-editorial text-3xl font-bold text-[#f0f0e8]">
                      {item.label}
                    </span>
                    <span className="font-mono text-xs text-[#c6f277]">{item.code}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 pt-6">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenTerminal();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#c6f277]/40 bg-[#181c15] py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-[#c6f277]"
              >
                <Terminal className="h-4 w-4" aria-hidden="true" />
                <span>Abrir Terminal</span>
              </button>

              <div className="flex items-center justify-between text-xs font-mono text-[#a7aaa0]">
                <span>{PORTFOLIO_IDENTITY.locationEdu}</span>
                <a
                  href={PORTFOLIO_IDENTITY.github}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#c6f277] underline underline-offset-4"
                >
                  GitHub ↗
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
