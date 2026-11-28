import { useCallback, useEffect, useState } from 'react';
import { CanvasLayout } from './experience/CanvasLayout';
import { Preloader } from './components/ui/Preloader';
import { Navbar } from './components/ui/Navbar';
import { CustomCursor } from './components/ui/CustomCursor';
import { ProgressRail } from './components/ui/ProgressRail';
import { WireframeBadge } from './components/ui/WireframeBadge';
import { MotionBanner } from './components/ui/MotionBanner';
import { ProjectDrawer } from './components/ui/ProjectDrawer';
import { TerminalModal } from './components/ui/TerminalModal';
import { ContactModal } from './components/ui/ContactModal';
import { HeroSection } from './components/sections/HeroSection';
import { AboutSection } from './components/sections/AboutSection';
import { ProjectsSection } from './components/sections/ProjectsSection';
import { ApproachSection } from './components/sections/ApproachSection';
import { ContactSection } from './components/sections/ContactSection';
import { PROJECTS, type ProjectItem } from './data/portfolioData';
import { initSmoothScroll } from './utils/smoothScroll';
import { experienceState, toggleWireframeMode } from './store/experienceState';
import { playConfirmChime } from './utils/audio';

export function App() {
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  // Unified Lenis + GSAP ScrollTrigger ticker
  useEffect(() => {
    const cleanup = initSmoothScroll();
    return cleanup;
  }, []);

  // Global mouse tracking for 3D parallax + Easter Egg [W] Wireframe Telemetry shortcut
  useEffect(() => {
    const onPointerMove = (e: MouseEvent) => {
      experienceState.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      experienceState.mouseY = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isEditable) return;

      if (e.key === 'w' || e.key === 'W') {
        toggleWireframeMode();
        playConfirmChime();
      }
    };

    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleNavigateProject = useCallback((direction: 'prev' | 'next') => {
    setSelectedProject((current) => {
      if (!current) return null;
      const idx = PROJECTS.findIndex((p) => p.id === current.id);
      if (idx === -1) return current;
      const nextIdx =
        direction === 'next'
          ? (idx + 1) % PROJECTS.length
          : (idx - 1 + PROJECTS.length) % PROJECTS.length;
      return PROJECTS[nextIdx];
    });
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#06090a] text-[#f0f0e8]">
      {/* Persistent Fixed WebGL Night Water Physics Canvas */}
      <CanvasLayout />

      {/* Subtle Architectural Grid Overlay */}
      <div
        aria-hidden="true"
        className="arch-grid-overlay pointer-events-none fixed inset-0 z-[1] opacity-25"
      />

      {/* Preloader Curtain */}
      <Preloader onComplete={handlePreloaderComplete} />

      {/* Persistent Global Navigation & HUD */}
      <Navbar
        onOpenTerminal={() => setTerminalOpen(true)}
        onOpenContact={() => setContactOpen(true)}
      />
      <ProgressRail />
      <WireframeBadge />
      <MotionBanner />
      <CustomCursor />

      {/* Semantic Editorial Content Layer */}
      <main className="relative z-10">
        <HeroSection
          ready={preloaderDone}
          onOpenContact={() => setContactOpen(true)}
          onOpenTerminal={() => setTerminalOpen(true)}
        />
        <AboutSection />
        <ProjectsSection onSelectProject={(p) => setSelectedProject(p)} />
        <ApproachSection />
        <ContactSection onOpenContact={() => setContactOpen(true)} />
      </main>

      {/* Interactive Slide-Over Drawers & CLI Modal (Zero page reloads) */}
      <ProjectDrawer
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onNavigate={handleNavigateProject}
      />
      <TerminalModal open={terminalOpen} onClose={() => setTerminalOpen(false)} />
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}

export default App;
