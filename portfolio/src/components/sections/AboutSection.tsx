import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ABOUT_DATA } from '../../data/portfolioData';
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

gsap.registerPlugin(ScrollTrigger);

export function AboutSection() {
  const [activeStep, setActiveStep] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);
  const studioFrameRef = useRef<HTMLElement>(null);
  const studioImgRef = useRef<HTMLImageElement>(null);
  const bioRef = useRef<HTMLDivElement>(null);
  const activePanelRef = useRef<HTMLDivElement>(null);

  const currentStep = ABOUT_DATA.workflow[activeStep];

  // Smooth step detail transition when switching 01..04
  useEffect(() => {
    const panel = activePanelRef.current;
    if (!panel || prefersReducedMotion()) return;
    gsap.fromTo(
      panel,
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out', overwrite: 'auto' }
    );
  }, [activeStep]);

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

      if (studioFrameRef.current) {
        gsap.fromTo(
          studioFrameRef.current,
          { opacity: 0, y: 22, scale: 0.975 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 1.05,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      if (studioFrameRef.current && studioImgRef.current) {
        gsap.fromTo(
          studioImgRef.current,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: studioFrameRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          }
        );
      }

      if (bioRef.current) {
        gsap.fromTo(
          bioRef.current.children,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      const workflowStrip = section.querySelector('.workflow-strip');
      if (workflowStrip) {
        gsap.fromTo(
          workflowStrip,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.95,
            delay: 0.14,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      gsap.fromTo(
        '.workflow-step-tab',
        { opacity: 0, y: 22 },
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.workflow-strip',
            start: 'top 90%',
            once: true,
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="sobre-mi"
      ref={sectionRef}
      className="relative flex lg:min-h-screen items-center px-5 py-20 md:px-10 lg:py-24 lg:px-14 xl:pr-24"
    >
      <div
        aria-hidden="true"
        className="content-reading-vignette pointer-events-none absolute inset-0 -z-10"
      />

      <div className="mx-auto w-full max-w-7xl space-y-6 lg:space-y-7">
        {/* Compact Top Header Bar: Eyebrow + Inline Metadata Strip */}
        <div>
          <div
            ref={dividerRef}
            className="mb-5 h-px w-full bg-gradient-to-r from-[#c6f277]/60 via-[#f0f0e8]/15 to-transparent"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ScrambleLabel
              text={ABOUT_DATA.eyebrow}
              className="micro-label block text-[#c6f277]"
            />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#a7aaa0]">
              <span>CEUTA, ESPAÑA</span>
              <span className="text-[#f0f0e8]/20">·</span>
              <span className="text-[#c6f277]">DAW 2026</span>
              <span className="hidden sm:inline text-[#f0f0e8]/20">·</span>
              <span className="hidden sm:inline text-[#f0f0e8]/85">WEB · AUTOMATIZACIÓN · IA</span>
            </div>
          </div>
        </div>

        {/* Single-Viewport Editorial Grid: Photo Left (4 cols) + Story & Interactive Process Right (8 cols) */}
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          {/* Left: Clean Full-Height Parallax Photo */}
          <figure
            ref={studioFrameRef}
            className="group relative h-64 sm:h-72 lg:h-auto lg:min-h-[420px] lg:max-h-[500px] lg:col-span-4 overflow-hidden rounded-2xl border border-[#f0f0e8]/10 bg-[#0d100c]"
          >
            <img
              ref={studioImgRef}
              src="/media/studio-ceuta.jpg"
              alt="Escritorio oscuro con un monitor mostrando código y una ventana con vistas nocturnas a la costa"
              loading="lazy"
              decoding="async"
              className="h-full w-full scale-[1.14] object-cover brightness-90 transition-all duration-700 ease-out group-hover:brightness-100 will-change-transform"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090c0a]/85 via-transparent to-transparent"
            />
            <figcaption className="absolute inset-x-4 bottom-3.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#f0f0e8]/80">
              <span>Sadek Ben Jouda</span>
              <span className="text-[#c6f277]">Ceuta, España</span>
            </figcaption>
          </figure>

          {/* Right: Compact Headline + 2-Col Bio + Horizontal Interactive 4-Step Process */}
          <div className="lg:col-span-8 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <RevealText
                as="h2"
                mode="words"
                lines={['Programo apps web', 'y automatizo tareas.']}
                className="font-editorial text-[clamp(2.25rem,4.8vw,4rem)] font-extrabold leading-[1.04] text-[#f0f0e8]"
              />

              <div ref={bioRef} className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
                <p className="text-sm md:text-[15px] leading-relaxed text-[#f0f0e8]/90">
                  {ABOUT_DATA.bioParagraph1}
                </p>
                <p className="text-sm md:text-[15px] leading-relaxed text-[#b5c1a7]">
                  {ABOUT_DATA.bioParagraph2}
                </p>
              </div>
            </div>

            {/* Horizontal 4-Step Interactive Process Strip + Unified Detail Box */}
            <div className="workflow-strip space-y-3">
              <div className="flex items-center justify-between">
                <span className="micro-label text-[#a7aaa0]">CÓMO ABORDO UN PROYECTO</span>
                <span className="font-mono text-[11px] text-[#c6f277]">
                  {currentStep.step} / 04
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Fases de un proyecto"
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
              >
                {ABOUT_DATA.workflow.map((item, idx) => {
                  const isActive = activeStep === idx;
                  return (
                    <SpotlightCard
                      key={item.step}
                      as="button"
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        playClickPulse();
                        setActiveStep(idx);
                      }}
                      onMouseEnter={() => {
                        playHoverTick();
                        setActiveStep(idx);
                        setCursor('pointer');
                        setProjectHover('#c6f277', idx + 1);
                      }}
                      onMouseLeave={() => {
                        resetCursor();
                        setProjectHover(null, 0);
                      }}
                      className={`workflow-step-tab rounded-xl border px-4 py-3 text-left transition-all duration-300 md:backdrop-blur-md ${
                        isActive
                          ? 'border-[#c6f277]/60 bg-[#161c14]/95'
                          : 'border-[#f0f0e8]/10 bg-[#121511]/90 hover:border-[#c6f277]/35'
                      }`}
                    >
                      <span
                        className={`block font-mono text-[11px] font-semibold ${
                          isActive ? 'text-[#c6f277]' : 'text-[#a7aaa0]'
                        }`}
                      >
                        {item.step}
                      </span>
                      <span className="mt-1 block font-editorial text-base md:text-lg font-bold text-[#f0f0e8]">
                        {item.title}
                      </span>
                    </SpotlightCard>
                  );
                })}
              </div>

              {/* Active Step Description Panel */}
              <div className="rounded-2xl border border-[#f0f0e8]/10 bg-[#121511]/90 px-5 py-4 md:backdrop-blur-md">
                <div
                  ref={activePanelRef}
                  className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-4"
                >
                  <span className="shrink-0 font-mono text-xs font-semibold text-[#c6f277]">
                    {currentStep.step} · {currentStep.title.toUpperCase()}
                  </span>
                  <p className="text-sm leading-relaxed text-[#b5c1a7]">
                    {currentStep.description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
