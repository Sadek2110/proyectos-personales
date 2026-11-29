import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PORTFOLIO_IDENTITY } from '../../data/portfolioData';
import { MagneticButton } from '../ui/MagneticButton';
import { ScrambleLabel } from '../ui/ScrambleLabel';
import { scrollToSection } from '../../utils/smoothScroll';
import { prefersReducedMotion } from '../../utils/device';
import {
  resetCursor,
  setCursor,
  setProjectHover,
} from '../../store/experienceState';
import { playClickPulse, playHoverTick } from '../../utils/audio';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  ready: boolean;
  onOpenContact: () => void;
  onOpenTerminal: () => void;
}

export function HeroSection({ ready, onOpenContact, onOpenTerminal }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const topLineRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const headlineWrapRef = useRef<HTMLHeadingElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);

  // 1. Orchestrated Hero Reveal Timeline triggered as soon as Preloader lifts
  useEffect(() => {
    if (!ready || !sectionRef.current) return;

    const reduced = prefersReducedMotion();
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set(
          [
            topLineRef.current,
            eyebrowRef.current,
            line1Ref.current,
            line2Ref.current,
            metaRef.current?.children ?? [],
            bottomBarRef.current,
          ],
          { opacity: 1, y: 0, yPercent: 0, scaleX: 1, rotateZ: 0, skewY: 0 }
        );
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

      tl.fromTo(
        topLineRef.current,
        { scaleX: 0, transformOrigin: 'left center', opacity: 0.4 },
        { scaleX: 1, opacity: 1, duration: 0.72 },
        0
      )
        .fromTo(
          eyebrowRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.55 },
          0.08
        )
        .fromTo(
          [line1Ref.current, line2Ref.current],
          {
            yPercent: 115,
            rotateZ: 1.5,
            skewY: 3,
            opacity: 0.001,
            transformOrigin: 'left bottom',
          },
          {
            yPercent: 0,
            rotateZ: 0,
            skewY: 0,
            opacity: 1,
            duration: 0.88,
            stagger: 0.09,
          },
          0.12
        )
        .fromTo(
          metaRef.current?.children ?? [],
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.68, stagger: 0.08, ease: 'power3.out' },
          0.34
        )
        .fromTo(
          bottomBarRef.current,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.62, ease: 'power3.out' },
          0.42
        );
    }, sectionRef);

    return () => ctx.revert();
  }, [ready]);

  // 2. Scrubbed Cinematic Hero Scroll-Out Choreography
  useEffect(() => {
    if (!ready || !sectionRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const scrubTl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
        },
      });

      scrubTl
        .to(line1Ref.current, { x: -64, y: -36, ease: 'none' }, 0)
        .to(line2Ref.current, { x: 64, y: -24, ease: 'none' }, 0)
        .to(
          headlineWrapRef.current,
          { scale: 0.94, opacity: 0, ease: 'none' },
          0.08
        )
        .to(
          [eyebrowRef.current, metaRef.current],
          { y: -56, opacity: 0, ease: 'none' },
          0.05
        )
        .to(bottomBarRef.current, { opacity: 0, y: -20, ease: 'none' }, 0.12);
    }, sectionRef);

    return () => ctx.revert();
  }, [ready]);

  return (
    <section
      id="inicio"
      ref={sectionRef}
      className="relative flex min-h-screen flex-col justify-between px-5 pt-28 pb-10 md:px-10 lg:px-14 xl:pr-24"
    >
      {/* Top editorial hairline metadata */}
      <div className="mx-auto w-full max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <span className="micro-label text-[#b5c1a7]">{PORTFOLIO_IDENTITY.toplineLeft}</span>
          <span className="micro-label text-[#c6f277]">{PORTFOLIO_IDENTITY.toplineRight}</span>
        </div>
        <div
          ref={topLineRef}
          className="h-px w-full bg-gradient-to-r from-[#c6f277]/45 via-[#f0f0e8]/15 to-transparent opacity-0"
        />
      </div>

      {/* Main Hero Display — clean, confident editorial framing over night water */}
      <div className="mx-auto my-auto w-full max-w-7xl py-12">
        <div className="max-w-4xl space-y-7">
          <div ref={eyebrowRef} className="flex items-center gap-3 opacity-0">
            <span aria-hidden="true" className="h-px w-7 bg-[#c6f277]" />
            {ready ? (
              <ScrambleLabel
                text={PORTFOLIO_IDENTITY.eyebrow}
                immediate
                delay={0.08}
                className="micro-label text-[#c6f277]"
              />
            ) : (
              <span className="micro-label text-[#c6f277]">{PORTFOLIO_IDENTITY.eyebrow}</span>
            )}
          </div>

          <h1
            ref={headlineWrapRef}
            className="font-editorial text-[clamp(3.3rem,9.2vw,7.8rem)] font-extrabold leading-[0.88] text-[#f0f0e8] will-change-transform select-none"
          >
            <span className="block overflow-hidden pb-[0.06em]">
              <span ref={line1Ref} className="block opacity-0 will-change-transform">
                SADEK BEN
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <span ref={line2Ref} className="block opacity-0 will-change-transform">
                JOUDA<span className="text-[#c6f277]">.</span>
              </span>
            </span>
          </h1>

          <div ref={metaRef} className="space-y-8 will-change-transform">
            <p className="max-w-xl text-lg md:text-2xl font-normal leading-snug text-[#f0f0e8]/90 opacity-0">
              {PORTFOLIO_IDENTITY.heroLead}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 opacity-0">
              <MagneticButton
                onClick={() => scrollToSection('proyectos')}
                cursorLabel="PROYECTOS"
                className="gap-2.5 rounded-full bg-[#c6f277] px-7 py-4 text-sm md:text-base font-bold text-[#182510] hover:bg-[#d8ff91] transition-colors"
              >
                <span>Ver proyectos</span>
                <ArrowDown className="h-4 w-4" />
              </MagneticButton>

              <MagneticButton
                onClick={onOpenContact}
                cursorLabel="CONTACTO"
                ariaLabel="Abrir formulario de contacto"
                className="gap-2 rounded-full border border-[#f0f0e8]/20 bg-[#10110f]/75 px-6 py-4 text-sm md:text-base font-semibold text-[#f0f0e8] backdrop-blur-md hover:border-[#c6f277]/60 hover:text-[#c6f277] transition-colors"
              >
                <span>Enviar mensaje</span>
                <ArrowUpRight className="h-4 w-4" />
              </MagneticButton>

              <button
                type="button"
                aria-label="Abrir terminal interactiva"
                onClick={() => {
                  playClickPulse();
                  onOpenTerminal();
                }}
                onMouseEnter={() => {
                  playHoverTick();
                  setCursor('pill', 'ABRIR');
                  setProjectHover('#d8ff91', 3);
                }}
                onMouseLeave={() => {
                  resetCursor();
                  setProjectHover(null, 0);
                }}
                className="rounded-full border border-[#f0f0e8]/15 bg-[#10110f]/75 px-4 py-4 font-mono text-xs text-[#b5c1a7] hover:border-[#c6f277]/50 hover:text-[#c6f277] transition-colors"
              >
                &gt;_ Abrir terminal
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Hero Metadata Bar */}
      <div
        ref={bottomBarRef}
        className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-[#f0f0e8]/10 pt-5 opacity-0"
      >
        <div className="flex items-center gap-3">
          <span className="micro-label text-[#f0f0e8]">{PORTFOLIO_IDENTITY.locationEdu}</span>
          <span className="hidden sm:inline text-[#f0f0e8]/25">/</span>
          <span className="hidden sm:inline micro-label text-[#a7aaa0]">
            01 / INICIO
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            playClickPulse();
            scrollToSection('sobre-mi');
          }}
          onMouseEnter={() => {
            playHoverTick();
            setCursor('pointer');
          }}
          onMouseLeave={resetCursor}
          className="group flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#b5c1a7] hover:text-[#c6f277] transition-colors"
        >
          <span>Bajar a Sobre mí</span>
          <ArrowDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-1" />
        </button>
      </div>
    </section>
  );
}
