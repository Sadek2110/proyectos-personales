import { useEffect, useRef, useState } from 'react';
import { Terminal as TerminalIcon, X } from 'lucide-react';
import {
  ABOUT_DATA,
  PIPELINE_STAGES,
  PORTFOLIO_IDENTITY,
  PROJECTS,
  TOOLBOX_GROUPS,
} from '../../data/portfolioData';
import {
  experienceState,
  toggleWireframeMode,
} from '../../store/experienceState';
import { pauseSmoothScroll, resumeSmoothScroll } from '../../utils/smoothScroll';
import { playClickPulse, playConfirmChime } from '../../utils/audio';

interface TerminalModalProps {
  open: boolean;
  onClose: () => void;
}

interface LogLine {
  id: number;
  type: 'cmd' | 'out' | 'accent';
  text: string;
}

const QUICK_COMMANDS = ['help', 'about', 'projects', 'skills', 'infra', 'water', 'contact'];

export function TerminalModal({ open, onClose }: TerminalModalProps) {
  const [input, setInput] = useState('');
  const [logs, setLogs] = useState<LogLine[]>([
    {
      id: 1,
      type: 'accent',
      text: 's/b.os v2.6 — Terminal interactiva de Sadek Ben Jouda Akil (Ceuta, ES)',
    },
    {
      id: 2,
      type: 'out',
      text: 'Escribe "help" para ver los comandos disponibles o haz clic en un atajo inferior.',
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(3);

  useEffect(() => {
    if (!open) return;
    pauseSmoothScroll();
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      resumeSmoothScroll();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [logs]);

  if (!open) return null;

  const pushLines = (entries: Array<{ type: LogLine['type']; text: string }>) => {
    setLogs((prev) => [
      ...prev,
      ...entries.map((entry) => ({
        id: nextId.current++,
        ...entry,
      })),
    ]);
  };

  const executeCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    playClickPulse();

    if (cmd === 'clear') {
      setLogs([
        {
          id: nextId.current++,
          type: 'accent',
          text: 'Consola limpia. Escribe "help" para continuar.',
        },
      ]);
      return;
    }

    if (cmd === 'exit') {
      onClose();
      return;
    }

    const out: Array<{ type: LogLine['type']; text: string }> = [
      { type: 'cmd', text: `sadek@ceuta:~$ ${cmd}` },
    ];

    switch (cmd) {
      case 'help':
        out.push(
          { type: 'accent', text: 'COMANDOS DISPONIBLES:' },
          { type: 'out', text: '  about      -> Perfil, formación y enfoque profesional' },
          { type: 'out', text: '  projects   -> Listado real de los 6 proyectos seleccionados' },
          { type: 'out', text: '  skills     -> Caja de herramientas (Web, Automatización, Despliegue)' },
          { type: 'out', text: '  infra      -> Pipeline Git -> Docker -> VPS + EasyPanel' },
          { type: 'out', text: '  water      -> Activar/desactivar mapa de ondas batimétrico (alias: agua, wireframe)' },
          { type: 'out', text: '  contact    -> Email, teléfono y GitHub directos' },
          { type: 'out', text: '  clear      -> Limpiar salida | exit -> Cerrar terminal' }
        );
        break;

      case 'about':
        out.push(
          { type: 'accent', text: `${PORTFOLIO_IDENTITY.fullName} — ${PORTFOLIO_IDENTITY.locationEdu}` },
          { type: 'out', text: ABOUT_DATA.bioParagraph1 },
          { type: 'out', text: ABOUT_DATA.bioParagraph2 }
        );
        break;

      case 'projects':
        out.push({ type: 'accent', text: 'ARCHIVO SELECCIONADO (06):' });
        PROJECTS.forEach((p) => {
          out.push({
            type: 'out',
            text: `  [${p.index}] ${p.name} (${p.category}) — ${p.github}`,
          });
        });
        break;

      case 'skills':
        TOOLBOX_GROUPS.forEach((g) => {
          out.push({ type: 'accent', text: `${g.index} / ${g.title.toUpperCase()}:` });
          out.push({ type: 'out', text: `  ${g.items.join(' · ')}` });
        });
        break;

      case 'infra':
        out.push({ type: 'accent', text: 'MÁS ALLÁ DEL LOCALHOST:' });
        PIPELINE_STAGES.forEach((s) => {
          out.push({ type: 'out', text: `  ${s.code} [${s.title}] -> ${s.description}` });
        });
        break;

      case 'contact':
        out.push(
          { type: 'accent', text: 'CONTACTO DIRECTO:' },
          { type: 'out', text: `  Email:  ${PORTFOLIO_IDENTITY.email}` },
          { type: 'out', text: `  Tel:    ${PORTFOLIO_IDENTITY.phone}` },
          { type: 'out', text: `  GitHub: ${PORTFOLIO_IDENTITY.github}` }
        );
        break;

      case 'water':
      case 'agua':
      case 'wireframe': {
        toggleWireframeMode();
        playConfirmChime();
        const active = experienceState.wireframe;
        out.push({
          type: 'accent',
          text: active
            ? '✓ MAPA DE ONDAS BATIMÉTRICO ACTIVADO (atajo global: tecla W).'
            : '✓ MAPA DE ONDAS DESACTIVADO — restaurada superficie de agua nocturna.',
        });
        break;
      }

      default:
        out.push({
          type: 'out',
          text: `Comando no reconocido: "${cmd}". Escribe "help" para ver las opciones.`,
        });
        break;
    }

    pushLines(out);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(input);
    setInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Terminal interactiva"
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 md:p-6"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#10110f]/80 backdrop-blur-md"
      />

      <div
        data-lenis-prevent
        className="relative z-10 flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#c6f277]/30 bg-[#121510] shadow-[0_30px_90px_rgba(0,0,0,0.75)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f0f0e8]/10 bg-[#181c15] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <TerminalIcon className="h-4 w-4 text-[#c6f277]" />
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#f0f0e8]">
              sadek@ceuta: ~/portfolio-3d
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              playClickPulse();
              onClose();
            }}
            aria-label="Cerrar terminal"
            className="rounded-full p-1.5 text-[#a7aaa0] hover:bg-[#c6f277]/15 hover:text-[#c6f277] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Output area */}
        <div
          ref={bodyRef}
          className="h-80 overflow-y-auto px-5 py-4 font-mono text-xs md:text-[13px] leading-relaxed space-y-1.5"
        >
          {logs.map((line) => (
            <div
              key={line.id}
              className={
                line.type === 'cmd'
                  ? 'text-[#f0f0e8] pt-2 font-semibold'
                  : line.type === 'accent'
                    ? 'text-[#c6f277]'
                    : 'text-[#b5c1a7] whitespace-pre-wrap'
              }
            >
              {line.text}
            </div>
          ))}
        </div>

        {/* Quick Command Pills */}
        <div className="flex flex-wrap gap-1.5 border-t border-[#f0f0e8]/10 bg-[#151912] px-5 py-2.5">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => executeCommand(cmd)}
              className="rounded-full border border-[#f0f0e8]/15 bg-[#10110f] px-2.5 py-1 font-mono text-[11px] text-[#b5c1a7] hover:border-[#c6f277]/60 hover:text-[#c6f277] transition-colors"
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-[#f0f0e8]/10 bg-[#10110f] px-5 py-3.5"
        >
          <span className="font-mono text-xs text-[#c6f277]">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe un comando (ej: help, projects, wireframe)..."
            className="w-full bg-transparent font-mono text-xs md:text-sm text-[#f0f0e8] placeholder:text-[#a7aaa0]/60 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-[#c6f277] px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#182510] hover:bg-[#d8ff91] transition-colors"
          >
            Run
          </button>
        </form>
      </div>
    </div>
  );
}
