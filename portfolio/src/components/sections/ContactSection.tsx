import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Github, Mail, Phone } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PORTFOLIO_IDENTITY } from '../../data/portfolioData';
import { RevealText } from '../ui/RevealText';
import { ScrambleLabel } from '../ui/ScrambleLabel';
import { MagneticButton } from '../ui/MagneticButton';
import { playClickPulse, playConfirmChime, playHoverTick } from '../../utils/audio';
import { resetCursor, setCursor } from '../../store/experienceState';
import { scrollToSection } from '../../utils/smoothScroll';
import { prefersReducedMotion } from '../../utils/device';

gsap.registerPlugin(ScrollTrigger);

interface ContactSectionProps {
  onOpenContact: () => void;
}

export function ContactSection({ onOpenContact }: ContactSectionProps) {
  const [copied, setCopied] = useState(false);
  const outerRef = useRef<HTMLElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const ctaWrapRef = useRef<HTMLDivElement>(null);
  const channelsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const portal = portalRef.current;
    if (!outer || !portal || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // Smooth portal expansion into full-bleed single-screen acid-lime finale
      gsap.fromTo(
        portal,
        {
          scale: 0.94,
          borderRadius: '36px',
          y: 36,
          transformOrigin: 'center top',
        },
        {
          scale: 1,
          borderRadius: '0px',
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: outer,
            start: 'top 95%',
            end: 'top 18%',
            scrub: 0.7,
          },
        }
      );

      // Silky calm entrance for the primary Hablemos circular CTA
      if (ctaWrapRef.current) {
        gsap.fromTo(
          ctaWrapRef.current,
          { scale: 0.92, opacity: 0, y: 20 },
          {
            scale: 1,
            opacity: 1,
            y: 0,
            duration: 1.0,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: outer,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      // Soft staggered contact channel cards reveal
      if (channelsRef.current) {
        gsap.fromTo(
          channelsRef.current.children,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.88,
            stagger: 0.09,
            delay: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: outer,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }
    }, outer);

    return () => ctx.revert();
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO_IDENTITY.email);
      playConfirmChime();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback noop
    }
  };

  return (
    <section
      id="contacto"
      ref={outerRef}
      data-cursor-surface="lime"
      className="relative z-20"
    >
      <div
        ref={portalRef}
        className="flex min-h-screen lg:h-screen w-full flex-col justify-between bg-[#c6f277] px-5 pt-24 pb-7 text-[#182510] md:px-10 lg:px-14 xl:pr-24 will-change-transform shadow-[0_-30px_90px_rgba(198,242,119,0.16)]"
      >
        <div className="mx-auto flex h-full w-full max-w-7xl flex-col justify-between gap-6">
          {/* Top chapter line */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#182510]/20 pb-4">
            <ScrambleLabel
              text="05 / CONTACTO"
              className="micro-label text-[#263d17] font-semibold"
            />
            <span className="micro-label text-[#263d17]">{PORTFOLIO_IDENTITY.locationEdu}</span>
          </div>

          {/* Center Hero Finale + Prominent Magnetic Circular CTA */}
          <div className="grid flex-1 grid-cols-1 items-center gap-8 py-4 lg:grid-cols-12 lg:py-0">
            <div className="lg:col-span-7 space-y-4">
              <RevealText
                as="h2"
                mode="words"
                lines={['¿Tienes un puesto', 'o un proyecto?']}
                className="font-editorial text-[clamp(2.4rem,5.2vw,4.6rem)] font-extrabold leading-[1.04] text-[#182510]"
              />
              <p className="max-w-xl text-base md:text-lg leading-relaxed text-[#263d17]">
                Para desarrollar una web, automatizar un proceso o incorporarme a tu equipo:
                escríbeme con los detalles y lo vemos.
              </p>
            </div>

            <div ref={ctaWrapRef} className="lg:col-span-5 flex lg:justify-end lg:pr-4">
              <div className="relative flex items-center justify-center p-4">
                {/* Outer architectural halo ring giving strong visual gravity to the primary CTA */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border border-[#182510]/30"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2 rounded-full border border-[#182510]/15"
                />
                <div data-cursor-surface="dark" className="relative rounded-full">
                  <MagneticButton
                    onClick={onOpenContact}
                    strength={0.35}
                    cursorLabel="ESCRIBIR"
                    ariaLabel="Abrir formulario para escribir a Sadek"
                    className="group relative flex h-52 w-52 xl:h-64 xl:w-64 flex-col items-center justify-center gap-2.5 rounded-full bg-[#182510] text-[#c6f277] shadow-[0_32px_85px_rgba(24,37,16,0.36)] ring-2 ring-[#182510] hover:bg-[#1f3114] hover:scale-[1.02] transition-all duration-300"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c6f277]/35 bg-[#c6f277]/10 px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#c6f277]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#c6f277]" />
                      ABRIR FORMULARIO
                    </span>
                    <span className="font-editorial text-3xl xl:text-4xl font-extrabold tracking-tight text-[#f0f0e8]">
                      Escribir
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#c6f277] text-[#182510] transition-transform duration-300 group-hover:scale-110">
                      <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </MagneticButton>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Block: Direct Contact Channels + Footer Motto */}
          <div className="space-y-6">
            <div
              ref={channelsRef}
              className="grid grid-cols-1 gap-3.5 border-t border-[#182510]/20 pt-6 md:grid-cols-3"
            >
              {/* Email card */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#182510]/15 bg-[#182510]/[0.05] p-4 lg:p-5 transition-colors hover:bg-[#182510]/[0.09]">
                <div className="flex items-center justify-between">
                  <span className="micro-label text-[#263d17]">CORREO ELECTRÓNICO</span>
                  <Mail className="h-4 w-4 text-[#182510]" />
                </div>
                <div className="mt-3.5 flex items-center justify-between gap-2">
                  <a
                    href={`mailto:${PORTFOLIO_IDENTITY.email}`}
                    onClick={() => playClickPulse()}
                    onMouseEnter={() => {
                      playHoverTick();
                      setCursor('pill', 'CORREO');
                    }}
                    onMouseLeave={resetCursor}
                    className="truncate font-display text-base lg:text-lg font-bold text-[#182510] underline-offset-4 hover:underline"
                  >
                    {PORTFOLIO_IDENTITY.email}
                  </a>
                  <button
                    type="button"
                    data-cursor-surface="dark"
                    onClick={handleCopyEmail}
                    onMouseEnter={() => {
                      playHoverTick();
                      setCursor('pointer');
                    }}
                    onMouseLeave={resetCursor}
                    aria-label="Copiar correo electrónico"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#182510] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#c6f277] hover:bg-[#263d17] transition-colors"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {/* Phone card */}
              <a
                href={PORTFOLIO_IDENTITY.phoneHref}
                aria-label={`Llamar al ${PORTFOLIO_IDENTITY.phone}`}
                onClick={() => playClickPulse()}
                onMouseEnter={() => {
                  playHoverTick();
                  setCursor('pill', 'LLAMAR');
                }}
                onMouseLeave={resetCursor}
                className="group flex flex-col justify-between rounded-2xl border border-[#182510]/15 bg-[#182510]/[0.05] p-4 lg:p-5 transition-colors hover:bg-[#182510]/[0.09]"
              >
                <div className="flex items-center justify-between">
                  <span className="micro-label text-[#263d17]">TELÉFONO</span>
                  <Phone className="h-4 w-4 text-[#182510]" />
                </div>
                <div className="mt-3.5 flex items-center justify-between">
                  <span className="font-display text-base lg:text-lg font-bold text-[#182510]">
                    {PORTFOLIO_IDENTITY.phone}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#182510] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </a>

              {/* GitHub card */}
              <a
                href={PORTFOLIO_IDENTITY.github}
                target="_blank"
                rel="noreferrer"
                aria-label="Abrir perfil de GitHub en una pestaña nueva"
                onClick={() => playClickPulse()}
                onMouseEnter={() => {
                  playHoverTick();
                  setCursor('pill', 'GITHUB');
                }}
                onMouseLeave={resetCursor}
                className="group flex flex-col justify-between rounded-2xl border border-[#182510]/15 bg-[#182510]/[0.05] p-4 lg:p-5 transition-colors hover:bg-[#182510]/[0.09]"
              >
                <div className="flex items-center justify-between">
                  <span className="micro-label text-[#263d17]">REPOSITORIOS</span>
                  <Github className="h-4 w-4 text-[#182510]" />
                </div>
                <div className="mt-3.5 flex items-center justify-between">
                  <span className="font-display text-base lg:text-lg font-bold text-[#182510]">
                    github.com/Sadek2110
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#182510] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </a>
            </div>

            {/* Footer Motto */}
            <footer className="flex flex-col items-start justify-between gap-3 border-t border-[#182510]/20 pt-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Volver al inicio"
                  onClick={() => {
                    playClickPulse();
                    scrollToSection('inicio');
                  }}
                  onMouseEnter={() => {
                    playHoverTick();
                    setCursor('pointer');
                  }}
                  onMouseLeave={resetCursor}
                  className="font-display text-xl font-extrabold tracking-tight text-[#182510]"
                >
                  s/b.
                </button>
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#263d17]">
                  {PORTFOLIO_IDENTITY.footerMotto}
                </span>
              </div>

              <span className="font-mono text-xs text-[#263d17]">
                © {new Date().getFullYear()} {PORTFOLIO_IDENTITY.fullName}
              </span>
            </footer>
          </div>
        </div>
      </div>
    </section>
  );
}
