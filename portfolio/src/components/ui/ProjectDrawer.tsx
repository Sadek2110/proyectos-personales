import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Box,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  MoveHorizontal,
  X,
} from 'lucide-react';
import type { ProjectItem } from '../../data/portfolioData';
import { ProjectStage3D } from '../../experience/showcase/ProjectStage3D';
import { pauseSmoothScroll, resumeSmoothScroll } from '../../utils/smoothScroll';
import { playClickPulse, playHoverTick } from '../../utils/audio';
import { resetCursor, setCursor, setProjectHover } from '../../store/experienceState';

interface ProjectDrawerProps {
  project: ProjectItem | null;
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
}

export function ProjectDrawer({ project, onClose, onNavigate }: ProjectDrawerProps) {
  const [stageMode, setStageMode] = useState<'3d' | 'architecture'>('3d');
  const [isOrbiting, setIsOrbiting] = useState(false);

  // Reset stage view whenever switching projects
  useEffect(() => {
    setStageMode('3d');
    setIsOrbiting(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    pauseSmoothScroll();
    setProjectHover(project.accentHex, project.morphPreset);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate('next');
      if (e.key === 'ArrowLeft') onNavigate('prev');
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      resumeSmoothScroll();
      setProjectHover(null, 0);
    };
  }, [project, onClose, onNavigate]);

  if (!project) return null;

  const nodeMap = new Map(project.schematic.nodes.map((n) => [n.id, n]));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha del proyecto ${project.name}`}
      className="fixed inset-0 z-[90] flex flex-col bg-[#0b0e0a] text-[#f0f0e8] lg:flex-row"
    >
      {/* LEFT HALF (50%): Interactive 3D Project Stage (or Full Architectural SVG Schematic) */}
      <div className="relative flex h-[310px] sm:h-[360px] w-full shrink-0 flex-col border-b border-[#f0f0e8]/10 bg-[#070907] lg:h-full lg:w-1/2 lg:border-b-0 lg:border-r">
        {/* Top Overlay Controls on 3D Stage */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between p-4 md:p-6">
          <div
            role="tablist"
            aria-label="Modo de visualización del proyecto"
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-[#f0f0e8]/15 bg-[#121611]/90 p-1 backdrop-blur-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={stageMode === '3d'}
              onClick={() => {
                playClickPulse();
                setStageMode('3d');
              }}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pointer');
              }}
              onMouseLeave={resetCursor}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                stageMode === '3d'
                  ? 'bg-[#c6f277] font-semibold text-[#182510]'
                  : 'text-[#b5c1a7] hover:text-[#f0f0e8]'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>Vista 3D</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stageMode === 'architecture'}
              onClick={() => {
                playClickPulse();
                setStageMode('architecture');
              }}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pointer');
              }}
              onMouseLeave={resetCursor}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                stageMode === 'architecture'
                  ? 'bg-[#c6f277] font-semibold text-[#182510]'
                  : 'text-[#b5c1a7] hover:text-[#f0f0e8]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Arquitectura</span>
            </button>
          </div>

          <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.16em] text-[#a7aaa0]">
            {project.category}
          </span>
        </div>

        {/* Main Interactive Stage Area */}
        {stageMode === '3d' ? (
          <div
            onPointerDown={() => setIsOrbiting(true)}
            onPointerUp={() => setIsOrbiting(false)}
            onPointerLeave={() => {
              setIsOrbiting(false);
              resetCursor();
            }}
            onMouseEnter={() => setCursor('pill', 'GIRAR 3D')}
            className="h-full w-full cursor-grab active:cursor-grabbing"
          >
            <ProjectStage3D project={project} />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center p-6 pt-20 md:p-12">
            <svg
              key={project.id}
              viewBox="0 0 420 162"
              className="max-h-full w-full max-w-2xl"
              role="img"
              aria-label={`Esquema de arquitectura de ${project.name}`}
            >
              <defs>
                <pattern
                  id={`grid-${project.id}`}
                  width="20"
                  height="20"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 20 0 L 0 0 0 20"
                    fill="none"
                    stroke="rgba(240,240,232,0.05)"
                    strokeWidth="0.7"
                  />
                </pattern>
              </defs>

              <rect width="420" height="162" rx="10" fill={`url(#grid-${project.id})`} />

              {project.schematic.edges.map((edge, idx) => {
                const from = nodeMap.get(edge.from);
                const to = nodeMap.get(edge.to);
                if (!from || !to) return null;
                const midX = (from.x + to.x) / 2;
                const d = `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
                const delayClass =
                  idx === 1
                    ? 'schematic-path-delay-1'
                    : idx >= 2
                      ? 'schematic-path-delay-2'
                      : '';
                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke="rgba(198,242,119,0.2)"
                      strokeWidth="1.5"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={project.accentHex}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      className={`schematic-path ${delayClass}`}
                    />
                  </g>
                );
              })}

              {project.schematic.nodes.map((node) => (
                <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                  <rect
                    x="-52"
                    y="-22"
                    width="104"
                    height="44"
                    rx="9"
                    fill="#161b14"
                    stroke={project.accentHex}
                    strokeOpacity="0.6"
                    strokeWidth="1.1"
                  />
                  <circle cx="-40" cy="-10" r="2.6" fill={project.accentHex} />
                  <text
                    x="0"
                    y="-2"
                    textAnchor="middle"
                    fill="#f0f0e8"
                    fontSize="9.5"
                    fontFamily="Manrope, sans-serif"
                    fontWeight="700"
                  >
                    {node.label}
                  </text>
                  <text
                    x="0"
                    y="12"
                    textAnchor="middle"
                    fill="#a7aaa0"
                    fontSize="7.4"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {node.sublabel}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}

        {/* Bottom Interactive Stage Indicator */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-5 py-4 md:px-6">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] backdrop-blur-md transition-colors ${
              stageMode === '3d' && isOrbiting
                ? 'border-[#c6f277]/70 bg-[#c6f277]/15 text-[#c6f277]'
                : 'border-[#f0f0e8]/15 bg-[#121611]/85 text-[#d4dec8]'
            }`}
          >
            <MoveHorizontal className="h-3.5 w-3.5 text-[#c6f277]" />
            <span>
              {stageMode === '3d'
                ? isOrbiting
                  ? 'Girando vista 3D'
                  : 'Arrastra para girar 360°'
                : 'Diagrama de componentes'}
            </span>
          </span>
          <span className="font-mono text-xs font-semibold text-[#c6f277]">
            {project.index} / 06
          </span>
        </div>
      </div>

      {/* RIGHT HALF (50%): Editorial Project Information Panel */}
      <div
        data-lenis-prevent
        className="flex flex-1 flex-col overflow-y-auto bg-[#121611] lg:h-full lg:w-1/2"
      >
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#f0f0e8]/10 bg-[#121611]/95 px-6 py-4 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-[#c6f277]">{project.index} / PROYECTO</span>
            <span className="rounded-full border border-[#c6f277]/30 bg-[#c6f277]/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#c6f277]">
              {project.status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playClickPulse();
                onNavigate('prev');
              }}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pointer');
              }}
              onMouseLeave={resetCursor}
              aria-label="Proyecto anterior"
              className="rounded-full border border-[#f0f0e8]/15 p-2 text-[#a7aaa0] hover:border-[#c6f277]/60 hover:text-[#c6f277] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                playClickPulse();
                onNavigate('next');
              }}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pointer');
              }}
              onMouseLeave={resetCursor}
              aria-label="Proyecto siguiente"
              className="rounded-full border border-[#f0f0e8]/15 p-2 text-[#a7aaa0] hover:border-[#c6f277]/60 hover:text-[#c6f277] transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                playClickPulse();
                onClose();
              }}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pointer');
              }}
              onMouseLeave={resetCursor}
              aria-label="Cerrar ficha del proyecto"
              className="ml-1 rounded-full border border-[#f0f0e8]/15 p-2 text-[#f0f0e8] hover:border-[#c6f277] hover:bg-[#c6f277] hover:text-[#182510] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Editorial Body */}
        <div className="flex flex-1 flex-col justify-between gap-7 px-6 py-7 md:px-10 md:py-9">
          <div className="space-y-7">
            <div className="space-y-3">
              <p className="micro-label text-[#c6f277]">{project.eyebrow}</p>
              <h3 className="font-editorial text-4xl md:text-5xl font-extrabold leading-[1.06] text-[#f0f0e8]">
                {project.name}
              </h3>
              <p className="text-lg md:text-xl leading-relaxed text-[#f0f0e8]/90">
                {project.summary}
              </p>
            </div>

            <div className="space-y-2.5 border-t border-[#f0f0e8]/15 pt-6">
              <h4 className="micro-label text-[#c6f277]">CÓMO ESTÁ CONSTRUIDO</h4>
              <p className="text-base md:text-[17px] leading-relaxed text-[#d4dec8]">
                {project.details}
              </p>
            </div>

            <div className="rounded-2xl border border-[#f0f0e8]/15 bg-[#161b14]/90 p-5">
              <p className="micro-label mb-2 text-[#b5c1a7]">ALCANCE Y CONTEXTO</p>
              <p className="text-sm md:text-[15px] leading-relaxed text-[#f0f0e8]/90">
                {project.scopeNote}
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="micro-label text-[#c6f277]">TECNOLOGÍAS</h4>
              <div className="flex flex-wrap gap-2">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full border border-[#c6f277]/30 bg-[#161b14] px-4 py-2 font-mono text-xs md:text-[13px] text-[#f0f0e8]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Footer CTA */}
          <div className="flex flex-col gap-3 border-t border-[#f0f0e8]/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <a
              href={project.github}
              target="_blank"
              rel="noreferrer"
              onClick={() => playClickPulse()}
              onMouseEnter={() => {
                playHoverTick();
                setCursor('pill', 'GITHUB');
              }}
              onMouseLeave={resetCursor}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#c6f277] px-6 py-3.5 text-sm md:text-base font-bold text-[#182510] hover:bg-[#d8ff91] transition-colors"
            >
              <span>Ver código en GitHub</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>

            <a
              href={project.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 font-mono text-xs md:text-sm text-[#d4dec8] hover:text-[#c6f277] transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              <span>{project.github.replace('https://', '')}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
