import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Box, GitBranch, Layers, Server } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  PIPELINE_STAGES,
  TOOLBOX_GROUPS,
  TOPOLOGIES,
} from '../../data/portfolioData';
import { ScrambleLabel } from '../ui/ScrambleLabel';
import { SpotlightCard } from '../ui/SpotlightCard';
import {
  experienceState,
  resetCursor,
  setCursor,
} from '../../store/experienceState';
import { playClickPulse, playHoverTick } from '../../utils/audio';
import { prefersReducedMotion } from '../../utils/device';
import { smoothGlideToY } from '../../utils/smoothScroll';
import { ApproachRoute3D, type ProjectedPoint } from './ApproachRoute3D';

gsap.registerPlugin(ScrollTrigger);

const ROUTE_STOPS = [
  { code: '01', label: 'Código', subtitle: 'Git + GitHub', icon: GitBranch },
  { code: '02', label: 'Empaquetado', subtitle: 'Docker', icon: Box },
  { code: '03', label: 'Despliegue', subtitle: 'VPS + EasyPanel', icon: Server },
  { code: '04', label: 'Stack', subtitle: 'Herramientas', icon: Layers },
] as const;

const STAGE_BULLETS: Record<number, string[]> = {
  0: [
    'Ramas separadas para nuevas funciones o arreglos sin tocar la versión estable.',
    'Commits pequeños con mensajes concretos para localizar y revertir fallos rápido.',
    'README y variables de ejemplo para poner el proyecto en marcha sin adivinar pasos.',
  ],
  1: [
    'Dockerfile multi-stage y Docker Compose para levantar todos los servicios con un comando.',
    'Mismas versiones de Node, dependencias y base de datos en desarrollo y en el VPS.',
    'Navegadores de automatización (Playwright y Chromium) aislados sin ensuciar el sistema.',
  ],
};

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function ApproachSection() {
  const [topologyKey, setTopologyKey] = useState<'gymflow' | 'reservagym'>('gymflow');
  const [activeStop, setActiveStop] = useState(0);
  const [isSectionVisible, setIsSectionVisible] = useState(false);
  const [isPinnedDesktop, setIsPinnedDesktop] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024 && !prefersReducedMotion()
  );

  const sectionRef = useRef<HTMLElement>(null);
  const pinStageRef = useRef<HTMLDivElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);

  // Zero-React-re-render mutable scroll progress & DOM projection refs
  const routeProgressRef = useRef(0);
  const activeStopRef = useRef(0);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const pinBadgeRefs = useRef<Array<HTMLButtonElement | null>>([null, null, null, null]);
  const cardLayerRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);

  const activeTopology = TOPOLOGIES[topologyKey];

  const handleSwitchTopology = (key: 'gymflow' | 'reservagym') => {
    playClickPulse();
    setTopologyKey(key);
    experienceState.activeTopology = key;
  };

  // Pause WebGL sea canvas when section is offscreen (zero GPU waste on other sections)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsSectionVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        setIsSectionVisible(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: '250px 0px 250px 0px', threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Keep pinned desktop mode synced on resize
  useEffect(() => {
    const onResize = () => {
      const next = window.innerWidth >= 1024 && !prefersReducedMotion();
      setIsPinnedDesktop((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Scroll smoothly along the winding sea route to any checkpoint
  const jumpToStop = useCallback((stopIndex: number) => {
    playClickPulse();
    const st = triggerRef.current;
    if (!st) {
      setActiveStop(stopIndex);
      return;
    }
    const targetProgress = stopIndex / (ROUTE_STOPS.length - 1);
    const span = Math.max(0, st.end - st.start);
    const rawY = st.start + span * targetProgress;
    const targetY = Math.min(Math.max(rawY, st.start + 2), Math.max(st.start + 2, st.end - 2));
    smoothGlideToY(targetY, 1.6);
  }, []);

  // Direct DOM projection & silky scroll-coupled card choreography (Zero React re-renders per frame)
  const handleProject = useCallback(
    (checkpoints: ProjectedPoint[], _traveler: ProjectedPoint, smoothProgress: number) => {
      const routePos = smoothProgress * (ROUTE_STOPS.length - 1);
      const currentIdx = Math.max(0, Math.min(ROUTE_STOPS.length - 1, Math.round(routePos)));

      // 1. Position the 4 floating checkpoint pills beside their 3D water rings
      for (let i = 0; i < 4; i++) {
        const btn = pinBadgeRefs.current[i];
        const pt = checkpoints[i];
        if (!btn || !pt) continue;

        if (!pt.visible) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          continue;
        }

        const distSteps = Math.abs(i - currentIdx);
        const depthScale = Math.max(0.78, Math.min(1.04, 1.48 - pt.depth * 0.56));
        const isCurrent = i === currentIdx;
        const yOffset = isCurrent ? 26 : -22;
        // Shift non-active badges gently away from whichever side holds the active card so they never touch its edge
        const xOffset = isCurrent ? 0 : currentIdx % 2 === 0 ? -28 : 28;

        btn.style.transform = `translate3d(${(pt.x + xOffset).toFixed(1)}px, ${(pt.y + yOffset).toFixed(1)}px, 0) translate(-50%, -50%) scale(${depthScale.toFixed(3)})`;
        btn.style.opacity = isCurrent ? '1' : distSteps >= 2 ? '0.76' : '0.9';
        btn.style.pointerEvents = 'auto';
      }

      // 2. Silky continuous crossfade + gentle glide for all 4 mounted side cards
      for (let i = 0; i < 4; i++) {
        const cardEl = cardLayerRefs.current[i];
        if (!cardEl) continue;

        const delta = routePos - i; // 0 = centered on checkpoint i; <0 = approaching; >0 = leaving
        const absDelta = Math.abs(delta);

        // Comfortable plateau around each checkpoint (<=0.16), smooth ease fade across 0.16..0.52
        let vis = 0;
        if (absDelta <= 0.16) {
          vis = 1;
        } else if (absDelta < 0.52) {
          vis = 1 - smoothstep01((absDelta - 0.16) / 0.36);
        }

        if (vis <= 0.005) {
          cardEl.style.opacity = '0';
          cardEl.style.visibility = 'hidden';
          cardEl.style.pointerEvents = 'none';
          continue;
        }

        const fade = 1 - vis;
        const isRight = i % 2 === 0;
        const yShift = delta === 0 ? 0 : -Math.sign(delta) * fade * 28;
        const xShift = (isRight ? 1 : -1) * fade * 20;
        const scale = 0.96 + 0.04 * vis;
        const blurPx = fade * 3.5;

        cardEl.style.visibility = 'visible';
        cardEl.style.opacity = vis.toFixed(3);
        cardEl.style.transform = `translate3d(${xShift.toFixed(1)}px, ${yShift.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        cardEl.style.filter = blurPx > 0.12 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
        cardEl.style.pointerEvents = vis > 0.7 ? 'auto' : 'none';
        cardEl.style.zIndex = vis > 0.5 ? '35' : '30';
      }
    },
    []
  );

  // Pinned ScrollTrigger driving elevated aerial travel along the nocturnal sea route
  useEffect(() => {
    const section = sectionRef.current;
    const stage = pinStageRef.current;
    const divider = dividerRef.current;
    if (!section || !stage) return;

    const reduced = prefersReducedMotion();

    const ctx = gsap.context(() => {
      if (divider && !reduced) {
        gsap.fromTo(
          divider,
          { scaleX: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            duration: 1.0,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }

      if (!reduced) {
        const approachHeader = section.querySelector('.approach-header-reveal');
        if (approachHeader) {
          gsap.fromTo(
            approachHeader,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.95,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: section,
                start: 'top 80%',
                once: true,
              },
            }
          );
        }
      }

      if (!isPinnedDesktop) {
        triggerRef.current = null;
        return;
      }

      const updateScrollProgress = (progress: number) => {
        routeProgressRef.current = progress;

        const routePos = progress * (ROUTE_STOPS.length - 1);
        const nearest = Math.max(0, Math.min(ROUTE_STOPS.length - 1, Math.round(routePos)));

        if (nearest !== activeStopRef.current) {
          activeStopRef.current = nearest;
          setActiveStop(nearest);
        }
      };

      updateScrollProgress(0);

      triggerRef.current = ScrollTrigger.create({
        id: 'enfoque-route',
        trigger: section,
        pin: stage,
        start: 'top top',
        end: '+=320%',
        scrub: 0.55,
        anticipatePin: 1,
        onUpdate: (self) => {
          updateScrollProgress(self.progress);
        },
      });
    }, section);

    return () => {
      triggerRef.current = null;
      ctx.revert();
    };
  }, [isPinnedDesktop]);

  // Editorial side-mounted cards (each checkpoint floats cleanly on the side opposite its bend)
  const renderStationCard = (index: number) => {
    if (index === 0 || index === 1) {
      const stage = PIPELINE_STAGES[index];
      const Icon = ROUTE_STOPS[index].icon;
      const bullets = STAGE_BULLETS[index];
      return (
        <SpotlightCard className="w-full max-w-[480px] rounded-3xl border border-[#c6f277]/30 bg-[#131b16]/95 p-6 lg:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.62)] md:backdrop-blur-md">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#c6f277]/40 bg-[#c6f277]/10 text-[#c6f277]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="micro-label text-[#c6f277]">{stage.code}</span>
              </div>
              <span className="rounded-full border border-[#f0f0e8]/15 bg-[#0c110e] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#a7aaa0]">
                Paso 0{index + 1}
              </span>
            </div>

            <div>
              <h3 className="font-editorial text-2xl lg:text-3xl font-extrabold leading-[1.08] text-[#f0f0e8]">
                {stage.title}
              </h3>
              <p className="mt-2.5 text-sm lg:text-[15px] leading-relaxed text-[#d4dec8]">
                {stage.description}
              </p>
            </div>

            <div className="border-t border-[#f0f0e8]/10 pt-4 space-y-2.5">
              <span className="micro-label block text-[#a7aaa0]">EN LA PRÁCTICA</span>
              <ul className="space-y-2">
                {bullets.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-xs lg:text-sm leading-relaxed text-[#b5c1a7]"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c6f277]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </SpotlightCard>
      );
    }

    if (index === 2) {
      return (
        <SpotlightCard className="w-full max-w-[520px] rounded-3xl border border-[#c6f277]/30 bg-[#131b16]/95 p-5 lg:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.62)] md:backdrop-blur-md">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f0f0e8]/10 pb-3.5">
              <div className="space-y-0.5">
                <span className="micro-label block text-[#c6f277]">
                  03 / DESPLIEGUE · VPS + EASYPANEL
                </span>
                <h3 className="font-editorial text-xl lg:text-2xl font-extrabold leading-[1.08] text-[#f0f0e8]">
                  {activeTopology.name}
                </h3>
                <p className="text-xs text-[#b5c1a7]">{activeTopology.caption}</p>
              </div>

              <div className="flex items-center gap-1 rounded-full border border-[#f0f0e8]/15 bg-[#0c110e] p-1 shrink-0">
                {(['gymflow', 'reservagym'] as const).map((key) => {
                  const active = topologyKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSwitchTopology(key)}
                      onMouseEnter={() => {
                        playHoverTick();
                        setCursor('pointer');
                      }}
                      onMouseLeave={resetCursor}
                      className={`rounded-full px-3.5 py-1 font-mono text-[11px] transition-all ${
                        active
                          ? 'bg-[#c6f277] font-semibold text-[#182510]'
                          : 'text-[#b5c1a7] hover:text-[#f0f0e8]'
                      }`}
                    >
                      {TOPOLOGIES[key].name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {activeTopology.steps.map((step, idx) => (
                <div
                  key={`${activeTopology.id}-${step.code}`}
                  className="rounded-2xl border border-[#f0f0e8]/10 bg-[#0e1511]/90 p-3.5 transition-colors hover:border-[#c6f277]/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[#c6f277]">{step.code}</span>
                    {idx < activeTopology.steps.length - 1 && (
                      <ArrowRight className="h-3 w-3 text-[#c6f277]/55" />
                    )}
                  </div>
                  <p className="mt-1.5 font-editorial text-sm font-bold text-[#f0f0e8]">
                    {step.title}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#c6f277]">{step.tech}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#a7aaa0]">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </SpotlightCard>
      );
    }

    // Checkpoint 04: Caja de Herramientas
    return (
      <SpotlightCard className="w-full max-w-[500px] rounded-3xl border border-[#c6f277]/30 bg-[#131b16]/95 p-5 lg:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.62)] md:backdrop-blur-md">
        <div className="space-y-4">
          <div className="border-b border-[#f0f0e8]/10 pb-3">
            <span className="micro-label block text-[#c6f277]">04 / HERRAMIENTAS</span>
            <h3 className="mt-0.5 font-editorial text-xl lg:text-2xl font-extrabold leading-[1.08] text-[#f0f0e8]">
              Lo que uso en el día a día.
            </h3>
          </div>

          <div className="space-y-3">
            {TOOLBOX_GROUPS.map((group) => (
              <div
                key={group.title}
                className="rounded-2xl border border-[#f0f0e8]/10 bg-[#0e1511]/90 p-3.5"
              >
                <div className="flex items-center justify-between pb-2">
                  <h4 className="font-editorial text-sm font-bold text-[#f0f0e8]">
                    {group.title}
                  </h4>
                  <span className="font-mono text-[11px] text-[#c6f277]">{group.index}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((tool) => (
                    <span
                      key={tool}
                      onMouseEnter={() => playHoverTick()}
                      className="rounded-full border border-[#f0f0e8]/15 bg-[#131b16] px-2.5 py-0.5 font-mono text-[11px] text-[#f0f0e8]/90 transition-colors hover:border-[#c6f277]/60 hover:text-[#c6f277]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </SpotlightCard>
    );
  };

  return (
    <section
      id="enfoque"
      ref={sectionRef}
      className="relative bg-[#0e1411] border-y border-[#c6f277]/20"
    >
      {isPinnedDesktop ? (
        /* DESKTOP: Serene Nocturnal Sea Route · Continuous Luminous Winding Path + Silky Side Cards */
        <div
          ref={pinStageRef}
          className="relative flex h-screen w-full flex-col justify-between overflow-hidden bg-[#0e1411] px-10 pt-20 pb-6 lg:px-14 xl:pr-24"
        >
          {/* Full-Bleed Elevated 3D Nocturnal Sea & Continuous Winding Path Canvas */}
          <ApproachRoute3D
            progressRef={routeProgressRef}
            isVisible={isSectionVisible}
            onProject={handleProject}
          />

          {/* Soft atmospheric top veil so the section header reads cleanly above the sea horizon */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-44 bg-gradient-to-b from-[#0e1411] via-[#0e1411]/75 to-transparent"
          />

          {/* 3D-Projected Clickable Checkpoint Badges Along the Winding Sea Path */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {ROUTE_STOPS.map((stop, idx) => {
              const isCurrent = activeStop === idx;
              const isPassed = idx < activeStop;
              return (
                <button
                  key={stop.code}
                  ref={(el) => {
                    pinBadgeRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => jumpToStop(idx)}
                  onMouseEnter={() => {
                    playHoverTick();
                    setCursor('pointer');
                  }}
                  onMouseLeave={resetCursor}
                  style={{ opacity: 0, left: 0, top: 0 }}
                  className={`absolute flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] whitespace-nowrap transition-colors will-change-transform ${
                    isCurrent
                      ? 'border-[#c6f277] bg-[#162315]/95 text-[#c6f277] shadow-[0_0_24px_rgba(198,242,119,0.35)]'
                      : isPassed
                        ? 'border-[#c6f277]/40 bg-[#101813]/90 text-[#d4dec8] hover:border-[#c6f277]'
                        : 'border-[#f0f0e8]/20 bg-[#101813]/85 text-[#b5c1a7] hover:border-[#c6f277]/70 hover:text-[#f0f0e8]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isCurrent
                        ? 'bg-[#c6f277]'
                        : isPassed
                          ? 'bg-[#c6f277]/65'
                          : 'bg-[#f0f0e8]/35'
                    }`}
                  />
                  <span className="font-semibold">{stop.code}</span>
                  <span>{stop.label}</span>
                </button>
              );
            })}
          </div>

          {/* Compact Top Header Bar */}
          <div className="approach-header-reveal relative z-30 mx-auto w-full max-w-7xl">
            <div
              ref={dividerRef}
              className="mb-3 h-px w-full bg-gradient-to-r from-[#c6f277]/60 via-[#f0f0e8]/20 to-transparent"
            />
            <div>
              <ScrambleLabel
                text="04 / MÁS ALLÁ DEL LOCALHOST"
                className="micro-label block text-[#c6f277]"
              />
              <h2 className="mt-1 font-editorial text-[clamp(1.65rem,2.8vw,2.4rem)] font-extrabold leading-[1.06] text-[#f0f0e8]">
                Cómo llevo un proyecto al servidor.
              </h2>
            </div>
          </div>

          {/* Middle Stage: All 4 Side-Mounted Checkpoint Cards Mounted Simultaneously for Silky Scroll-Coupled Transitions */}
          <div className="relative z-30 mx-auto w-full max-w-7xl flex-1 pointer-events-none my-3">
            {ROUTE_STOPS.map((stop, idx) => {
              const isRight = idx % 2 === 0;
              return (
                <div
                  key={stop.code}
                  className={`absolute inset-0 flex items-center pointer-events-none ${
                    isRight ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    ref={(el) => {
                      cardLayerRefs.current[idx] = el;
                    }}
                    style={{
                      opacity: idx === 0 ? 1 : 0,
                      visibility: idx === 0 ? 'visible' : 'hidden',
                    }}
                    className="will-change-transform"
                  >
                    {renderStationCard(idx)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* MOBILE / REDUCED MOTION: Clean Compact Vertical Route (No Pin Trapping) */
        <div className="mx-auto max-w-7xl space-y-8 px-5 py-20 md:px-10">
          <div>
            <div
              ref={dividerRef}
              className="mb-5 h-px w-full bg-gradient-to-r from-[#c6f277]/60 via-[#f0f0e8]/20 to-transparent"
            />
            <ScrambleLabel
              text="04 / MÁS ALLÁ DEL LOCALHOST"
              className="micro-label block text-[#c6f277]"
            />
            <h2 className="mt-2 font-editorial text-[clamp(2rem,6vw,3.4rem)] font-extrabold leading-[1.06] text-[#f0f0e8]">
              Cómo llevo un proyecto al servidor.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {ROUTE_STOPS.map((stop, idx) => (
              <div key={stop.code} className="flex justify-center">
                {renderStationCard(idx)}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
