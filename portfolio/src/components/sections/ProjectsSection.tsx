import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Layers } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  PROJECTS,
  type ProjectCategory,
  type ProjectItem,
} from '../../data/portfolioData';
import { RevealText } from '../ui/RevealText';
import { ScrambleLabel } from '../ui/ScrambleLabel';
import { SpotlightCard } from '../ui/SpotlightCard';
import {
  resetCursor,
  setCursor,
  setProjectHover,
} from '../../store/experienceState';
import { playClickPulse, playHoverTick } from '../../utils/audio';
import { prefersReducedMotion } from '../../utils/device';
import { getLenis } from '../../utils/smoothScroll';

gsap.registerPlugin(ScrollTrigger);

interface ProjectsSectionProps {
  onSelectProject: (project: ProjectItem) => void;
}

const FILTER_TABS: Array<{ key: ProjectCategory; label: string; count: string }> = [
  { key: 'Todos', label: 'Todos', count: '06' },
  { key: 'Desarrollo web', label: 'Desarrollo web', count: '04' },
  { key: 'Automatización', label: 'Automatización', count: '02' },
];

// Organic resting offsets for cards piled underneath (alternating left/right so the pile is clearly visible)
const STACK_SLOTS = [
  { x: 0, y: 0, rot: 0, scale: 1, opacity: 1, z: 30 },
  { x: 38, y: 12, rot: 5.2, scale: 0.96, opacity: 0.94, z: 24 },
  { x: -34, y: 18, rot: -4.8, scale: 0.93, opacity: 0.88, z: 18 },
  { x: 54, y: 26, rot: 8.4, scale: 0.89, opacity: 0.78, z: 12 },
  { x: -48, y: 30, rot: -7.6, scale: 0.86, opacity: 0.68, z: 8 },
  { x: 22, y: 36, rot: 3.4, scale: 0.83, opacity: 0.56, z: 4 },
] as const;

function getSlotForDepth(depth: number) {
  return STACK_SLOTS[Math.min(depth, STACK_SLOTS.length - 1)];
}

export function ProjectsSection({ onSelectProject }: ProjectsSectionProps) {
  const [filter, setFilter] = useState<ProjectCategory>('Todos');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);
  const deckWrapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const prevIndexRef = useRef<number>(0);
  const prevFilterRef = useRef<ProjectCategory>('Todos');
  const lastDirRef = useRef<1 | -1>(1);
  const hoverTimerRef = useRef<number | null>(null);
  const activeTimelinesRef = useRef<gsap.core.Timeline[]>([]);

  const pointerStartRef = useRef<{ x: number; active: boolean; currentDx: number }>({
    x: 0,
    active: false,
    currentDx: 0,
  });
  const didSwipeRef = useRef(false);

  const filteredProjects = useMemo(() => {
    if (filter === 'Todos') return PROJECTS;
    return PROJECTS.filter((p) => p.category === filter);
  }, [filter]);

  const safeIndex = activeIndex % filteredProjects.length;
  const activeProject = filteredProjects[safeIndex] ?? filteredProjects[0];

  const selectIndex = useCallback(
    (nextIdx: number, directionHint?: 1 | -1) => {
      const len = filteredProjects.length;
      const normalized = ((nextIdx % len) + len) % len;
      if (normalized === safeIndex) return;
      if (directionHint) {
        lastDirRef.current = directionHint;
      } else {
        lastDirRef.current = normalized > safeIndex ? 1 : -1;
      }
      setActiveIndex(normalized);
    },
    [filteredProjects.length, safeIndex]
  );

  const handleNext = useCallback(() => {
    playClickPulse();
    selectIndex(safeIndex + 1, 1);
  }, [safeIndex, selectIndex]);

  const handlePrev = useCallback(() => {
    playClickPulse();
    selectIndex(safeIndex - 1, -1);
  }, [safeIndex, selectIndex]);

  const handleFilterChange = (nextFilter: ProjectCategory) => {
    playClickPulse();
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setFilter(nextFilter);
    setActiveIndex(0);
    requestAnimationFrame(() => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
    });
  };

  // Initial scroll reveal for divider & deck container
  useEffect(() => {
    const section = sectionRef.current;
    const divider = dividerRef.current;
    if (!section || !divider || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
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

      const headerBar = section.querySelector('.projects-header-reveal');
      if (headerBar) {
        gsap.fromTo(
          headerBar,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          }
        );
      }

      const leftCol = section.querySelector('.projects-left-reveal');
      if (leftCol) {
        gsap.fromTo(
          leftCol,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.95,
            delay: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          }
        );
      }

      if (deckWrapRef.current) {
        gsap.fromTo(
          deckWrapRef.current,
          { opacity: 0, y: 24, scale: 0.975 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 1.05,
            delay: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          }
        );
      }
    }, section);

    return () => ctx.revert();
  }, []);

  // Realistic two-stage physical card-pile animation:
  // Outgoing top card sweeps out to the side over the stack, drops zIndex, and tucks underneath;
  // Incoming card pulls slightly from the opposite side, lifts over the pile, and settles cleanly on top.
  useEffect(() => {
    // Kill any in-flight shuffle timelines cleanly before starting the new swap
    for (const tl of activeTimelinesRef.current) tl.kill();
    activeTimelinesRef.current = [];

    const len = filteredProjects.length;
    const filterChanged = prevFilterRef.current !== filter;
    const prevIdx = filterChanged ? safeIndex : prevIndexRef.current % len;
    const reduced = prefersReducedMotion();
    const dir = lastDirRef.current;

    filteredProjects.forEach((project, idx) => {
      const el = cardRefs.current[project.id];
      if (!el) return;

      const depth = (idx - safeIndex + len) % len;
      const target = getSlotForDepth(depth);

      // Instant placement on mount, filter switch, or reduced motion
      if (filterChanged || prevIdx === safeIndex || reduced) {
        gsap.set(el, {
          x: target.x,
          y: target.y,
          rotation: target.rot,
          scale: target.scale,
          opacity: target.opacity,
          zIndex: target.z,
        });
        return;
      }

      const isOutgoing = idx === prevIdx;
      const isIncoming = idx === safeIndex;

      if (isOutgoing) {
        // Stage 1: Lift & sweep card off the top of the pile to the side
        // Stage 2: Drop behind the deck and slide smoothly into its new resting spot in the pile
        const tl = gsap.timeline();
        tl.set(el, { zIndex: 42 })
          .to(el, {
            x: dir * 150,
            y: -20,
            rotation: dir * 11,
            scale: 0.96,
            opacity: 0.95,
            duration: 0.23,
            ease: 'power2.out',
          })
          .set(el, { zIndex: target.z })
          .to(el, {
            x: target.x,
            y: target.y,
            rotation: target.rot,
            scale: target.scale,
            opacity: target.opacity,
            duration: 0.38,
            ease: 'power3.inOut',
          });
        activeTimelinesRef.current.push(tl);
      } else if (isIncoming) {
        // Stage 1: Slide out slightly from underneath on the opposite side
        // Stage 2: Rise above the rest of the pile and settle cleanly at the front
        const tl = gsap.timeline();
        tl.to(el, {
          x: -dir * 72,
          y: -14,
          rotation: -dir * 6,
          scale: 0.98,
          opacity: 1,
          duration: 0.16,
          ease: 'power2.out',
        })
          .set(el, { zIndex: 36 })
          .to(el, {
            x: target.x,
            y: target.y,
            rotation: target.rot,
            scale: target.scale,
            opacity: target.opacity,
            duration: 0.42,
            ease: 'power3.out',
          });
        activeTimelinesRef.current.push(tl);
      } else {
        // Remaining cards in the pile shift subtly into their updated slots
        const tl = gsap.timeline();
        tl.to(el, {
          x: target.x,
          y: target.y,
          rotation: target.rot,
          scale: target.scale,
          opacity: target.opacity,
          zIndex: target.z,
          duration: 0.46,
          ease: 'power3.out',
        });
        activeTimelinesRef.current.push(tl);
      }
    });

    prevIndexRef.current = safeIndex;
    prevFilterRef.current = filter;

    return () => {
      if (hoverTimerRef.current) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, [filteredProjects, filter, safeIndex]);

  // Pointer drag/swipe on the top card (flat physical drag, zero 3D tilt)
  const onCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    pointerStartRef.current = { x: e.clientX, active: true, currentDx: 0 };
    didSwipeRef.current = false;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onCardPointerMove = (e: React.PointerEvent<HTMLDivElement>, projectId: string) => {
    if (!pointerStartRef.current.active) return;
    const dx = e.clientX - pointerStartRef.current.x;
    pointerStartRef.current.currentDx = dx;
    if (Math.abs(dx) > 8) didSwipeRef.current = true;

    const el = cardRefs.current[projectId];
    if (el) {
      gsap.set(el, {
        x: dx,
        y: -Math.min(Math.abs(dx) * 0.1, 18),
        rotation: dx * 0.055,
      });
    }
  };

  const onCardPointerEnd = (e: React.PointerEvent<HTMLDivElement>, projectId: string) => {
    if (!pointerStartRef.current.active) return;
    const dx = pointerStartRef.current.currentDx;
    pointerStartRef.current.active = false;
    pointerStartRef.current.currentDx = 0;
    setIsDragging(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture was already released
    }

    if (dx < -75) {
      selectIndex(safeIndex + 1, -1);
      playClickPulse();
    } else if (dx > 75) {
      selectIndex(safeIndex - 1, 1);
      playClickPulse();
    } else {
      // Snap back gently onto the top of the pile
      const el = cardRefs.current[projectId];
      if (el) {
        gsap.to(el, {
          x: 0,
          y: 0,
          rotation: 0,
          duration: 0.42,
          ease: 'elastic.out(1, 0.65)',
        });
      }
    }
  };

  return (
    <section
      id="proyectos"
      ref={sectionRef}
      className="relative flex lg:min-h-screen items-center px-5 py-16 md:px-10 lg:pt-20 lg:pb-10 xl:pt-24 xl:pb-12 lg:px-14 xl:pr-24"
    >
      <div
        aria-hidden="true"
        className="content-reading-vignette pointer-events-none absolute inset-0 -z-10"
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 xl:space-y-6">
        {/* Compact Top Header Bar: Eyebrow + Filter Pills */}
        <div>
          <div
            ref={dividerRef}
            className="mb-4 h-px w-full bg-gradient-to-r from-[#c6f277]/60 via-[#f0f0e8]/20 to-transparent"
          />
          <div className="projects-header-reveal flex flex-wrap items-center justify-between gap-4">
            <ScrambleLabel
              text="03 / PROYECTOS EN GITHUB"
              className="micro-label block text-[#c6f277]"
            />

            <div
              role="tablist"
              aria-label="Filtrar proyectos por categoría"
              className="flex flex-wrap items-center gap-1.5 rounded-full border border-[#f0f0e8]/15 bg-[#121511]/90 p-1 backdrop-blur-md"
            >
              {FILTER_TABS.map((tab) => {
                const active = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => handleFilterChange(tab.key)}
                    onMouseEnter={() => {
                      playHoverTick();
                      setCursor('pointer');
                    }}
                    onMouseLeave={resetCursor}
                    className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-300 ${
                      active
                        ? 'bg-[#c6f277] text-[#182510] font-bold'
                        : 'text-[#b5c1a7] hover:text-[#f0f0e8]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        active ? 'text-[#182510]/80' : 'text-[#a7aaa0]'
                      }`}
                    >
                      ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Single-Viewport 12-Col Layout: Hover Index Left (5 cols) + Physical Card Pile Right (7 cols) */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-8 xl:gap-10">
          {/* Left Column: Headline + Hover-to-Reveal Index + Controls */}
          <div className="projects-left-reveal lg:col-span-5 flex flex-col justify-between gap-4 xl:gap-6">
            <div className="space-y-2.5">
              <RevealText
                as="h2"
                mode="words"
                lines={['Qué he construido', 'y cómo está montado.']}
                className="font-editorial text-[clamp(2rem,3.6vw,3.3rem)] font-extrabold leading-[1.04] text-[#f0f0e8]"
              />
              <p className="text-sm leading-relaxed text-[#b5c1a7]">
                Pasa el cursor por un proyecto para subir su carta, arrastra la de arriba para
                cambiar o haz clic para abrir la ficha.
              </p>
            </div>

            {/* Interactive Project List: Hover pulls card to top; Click opens Drawer */}
            <div className="divide-y divide-[#f0f0e8]/10 border-y border-[#f0f0e8]/10">
              {filteredProjects.map((project, idx) => {
                const isCurrent = idx === safeIndex;
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      playClickPulse();
                      if (idx !== safeIndex) {
                        selectIndex(idx);
                      } else {
                        onSelectProject(project);
                      }
                    }}
                    onFocus={() => {
                      if (idx !== safeIndex) selectIndex(idx);
                    }}
                    onMouseEnter={() => {
                      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
                      hoverTimerRef.current = window.setTimeout(() => {
                        if (idx !== safeIndex) {
                          playHoverTick();
                          selectIndex(idx);
                        }
                      }, 40);
                      setCursor('pill', isCurrent ? 'ABRIR' : 'VER');
                      setProjectHover(project.accentHex, project.morphPreset);
                    }}
                    onMouseLeave={() => {
                      if (hoverTimerRef.current) {
                        window.clearTimeout(hoverTimerRef.current);
                        hoverTimerRef.current = null;
                      }
                      resetCursor();
                      setProjectHover(null, 0);
                    }}
                    className={`group flex w-full items-center justify-between gap-3 py-2 xl:py-2.5 text-left transition-colors ${
                      isCurrent ? 'text-[#f0f0e8]' : 'text-[#a7aaa0] hover:text-[#f0f0e8]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono text-[11px] font-semibold transition-colors ${
                          isCurrent ? 'text-[#c6f277]' : 'text-[#a7aaa0]/70 group-hover:text-[#c6f277]'
                        }`}
                      >
                        {project.index}
                      </span>
                      <span
                        className={`truncate font-editorial text-base font-bold transition-transform duration-300 ${
                          isCurrent ? 'translate-x-1.5 text-[#f0f0e8]' : 'group-hover:translate-x-1.5'
                        }`}
                      >
                        {project.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.12em] text-[#a7aaa0]">
                        {project.category}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                          isCurrent
                            ? 'bg-[#c6f277] scale-125'
                            : 'bg-[#f0f0e8]/20 group-hover:bg-[#c6f277]/60'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Deck Controls + Direct Case Study Button */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  onMouseEnter={() => {
                    playHoverTick();
                    setCursor('pointer');
                  }}
                  onMouseLeave={resetCursor}
                  aria-label="Proyecto anterior"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#f0f0e8]/15 bg-[#121511]/90 text-[#f0f0e8] hover:border-[#c6f277] hover:text-[#c6f277] transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[54px] text-center font-mono text-xs text-[#b5c1a7]">
                  <span className="text-[#c6f277] font-semibold">
                    {String(safeIndex + 1).padStart(2, '0')}
                  </span>{' '}
                  / {String(filteredProjects.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  onMouseEnter={() => {
                    playHoverTick();
                    setCursor('pointer');
                  }}
                  onMouseLeave={resetCursor}
                  aria-label="Proyecto siguiente"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#f0f0e8]/15 bg-[#121511]/90 text-[#f0f0e8] hover:border-[#c6f277] hover:text-[#c6f277] transition-colors"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  playClickPulse();
                  onSelectProject(activeProject);
                }}
                onMouseEnter={() => {
                  playHoverTick();
                  setCursor('pill', 'ABRIR');
                }}
                onMouseLeave={resetCursor}
                aria-label={`Abrir ficha completa de ${activeProject.name}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#c6f277] px-5 py-2.5 text-xs md:text-sm font-bold text-[#182510] hover:bg-[#d8ff91] transition-colors"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Ver ficha completa</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Right Column: Physical Fanned Pile of Cards (Flat crisp cards, zero 3D distortion) */}
          <div
            ref={deckWrapRef}
            tabIndex={0}
            aria-label="Tarjetas de proyectos. Usa las flechas izquierda o derecha para cambiar de proyecto y Enter para abrir su ficha."
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                handleNext();
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                handlePrev();
              } else if (e.key === 'Enter') {
                e.preventDefault();
                onSelectProject(activeProject);
              }
            }}
            className="lg:col-span-7 relative flex items-center justify-center py-4 lg:px-14 outline-none"
          >
            {/* Soft grounded table shadow underneath the pile */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 left-1/2 h-12 w-[82%] max-w-[490px] -translate-x-1/2 rounded-full bg-black/75 blur-2xl"
            />

            {/* Centered card stage with generous horizontal gutter so fanned cards underneath show clearly on BOTH sides */}
            <div className="relative h-[455px] sm:h-[475px] lg:h-[455px] xl:h-[495px] w-full max-w-[490px] select-none">
              {filteredProjects.map((project, idx) => {
                const depth = (idx - safeIndex + filteredProjects.length) % filteredProjects.length;
                const isFront = depth === 0;
                const slot = getSlotForDepth(depth);

                return (
                  <div
                    key={project.id}
                    ref={(node) => {
                      cardRefs.current[project.id] = node;
                    }}
                    onPointerDown={isFront ? onCardPointerDown : undefined}
                    onPointerMove={
                      isFront ? (e) => onCardPointerMove(e, project.id) : undefined
                    }
                    onPointerUp={
                      isFront ? (e) => onCardPointerEnd(e, project.id) : undefined
                    }
                    onPointerCancel={
                      isFront ? (e) => onCardPointerEnd(e, project.id) : undefined
                    }
                    onClick={() => {
                      if (isFront) {
                        if (didSwipeRef.current) {
                          didSwipeRef.current = false;
                          return;
                        }
                        playClickPulse();
                        onSelectProject(project);
                      } else {
                        playClickPulse();
                        selectIndex(idx);
                      }
                    }}
                    onMouseEnter={() => {
                      if (isFront) {
                        setCursor('pill', isDragging ? 'SUELTA' : 'ARRASTRA / ABRIR');
                        setProjectHover(project.accentHex, project.morphPreset);
                      } else {
                        setCursor('pointer');
                      }
                    }}
                    onMouseLeave={() => {
                      resetCursor();
                      setProjectHover(null, 0);
                    }}
                    style={{
                      zIndex: slot.z,
                      touchAction: isFront ? 'pan-y' : 'auto',
                    }}
                    className={`absolute inset-0 will-change-transform ${
                      isFront ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                    }`}
                  >
                    <SpotlightCard
                      as="article"
                      accentHex={project.accentHex}
                      className={`h-full rounded-3xl border p-5 transition-[border-color,box-shadow,filter] duration-300 ${
                        isFront
                          ? 'border-[#c6f277]/55 bg-[#141812] shadow-[0_26px_64px_rgba(0,0,0,0.72)]'
                          : 'border-[#f0f0e8]/25 bg-[#121611] shadow-[0_18px_42px_rgba(0,0,0,0.6)] brightness-90 hover:brightness-100 hover:border-[#c6f277]/45'
                      }`}
                    >
                      <div className="flex h-full flex-col justify-between gap-3">
                        <div className="min-h-0">
                          {/* Crisp Widescreen Cover */}
                          <div className="relative h-[195px] sm:h-[215px] lg:h-[205px] xl:h-[235px] w-full overflow-hidden rounded-2xl border border-[#f0f0e8]/15 bg-[#0b0e0a]">
                            <img
                              src={project.image}
                              alt={project.imageAlt}
                              draggable={false}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover brightness-95 transition-transform duration-500 ease-out group-hover:scale-105"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0e0a]/90 via-[#0b0e0a]/20 to-transparent"
                            />
                            <div className="absolute inset-x-3.5 bottom-3 flex items-center justify-between gap-2">
                              <span className="rounded-full border border-[#c6f277]/45 bg-[#0c0f0b]/90 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#c6f277]">
                                {project.index}
                              </span>
                              <span className="rounded-full border border-[#f0f0e8]/20 bg-[#0c0f0b]/90 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#f0f0e8]/90">
                                {project.status}
                              </span>
                            </div>
                          </div>

                          {/* Card Body */}
                          <div className="mt-3.5 flex items-baseline justify-between gap-3">
                            <div>
                              <p className="micro-label text-[#a7aaa0]">{project.eyebrow}</p>
                              <h3 className="mt-1 font-editorial text-2xl xl:text-[1.7rem] font-extrabold leading-tight text-[#f0f0e8] group-hover:text-[#c6f277] transition-colors">
                                {project.name}
                              </h3>
                            </div>
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#f0f0e8]/15 text-[#f0f0e8] group-hover:border-[#c6f277] group-hover:bg-[#c6f277] group-hover:text-[#182510] transition-all">
                              <ArrowUpRight className="h-4 w-4" />
                            </span>
                          </div>

                          <p className="mt-1.5 text-sm leading-relaxed text-[#b5c1a7] line-clamp-2">
                            {project.summary}
                          </p>
                        </div>

                        {/* Stack Pills */}
                        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#f0f0e8]/10 pt-3 shrink-0">
                          {project.stack.slice(0, 5).map((tech) => (
                            <span
                              key={tech}
                              className="rounded-full border border-[#f0f0e8]/15 bg-[#0b0d0a]/90 px-2.5 py-1 font-mono text-[10px] text-[#f0f0e8]/90"
                            >
                              {tech}
                            </span>
                          ))}
                          {project.stack.length > 5 && (
                            <span className="rounded-full border border-[#c6f277]/35 px-2.5 py-1 font-mono text-[10px] text-[#c6f277]">
                              +{project.stack.length - 5}
                            </span>
                          )}
                        </div>
                      </div>
                    </SpotlightCard>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
