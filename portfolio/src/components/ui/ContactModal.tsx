import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail, Phone, Send, X } from 'lucide-react';
import { PORTFOLIO_IDENTITY } from '../../data/portfolioData';
import { pauseSmoothScroll, resumeSmoothScroll } from '../../utils/smoothScroll';
import { playClickPulse, playConfirmChime } from '../../utils/audio';

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

export function ContactModal({ open, onClose }: ContactModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    pauseSmoothScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      resumeSmoothScroll();
    };
  }, [open, onClose]);

  if (!open) return null;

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playConfirmChime();
    const subject = encodeURIComponent(
      name.trim()
        ? `Contacto desde portfolio — ${name.trim()}`
        : 'Contacto desde portfolio'
    );
    const body = encodeURIComponent(
      `Nombre: ${name.trim() || 'No indicado'}\nCorreo: ${email.trim() || 'No indicado'}\n\nMensaje:\n${message.trim()}`
    );
    window.location.href = `mailto:${PORTFOLIO_IDENTITY.email}?subject=${subject}&body=${body}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Formulario de contacto"
      className="fixed inset-0 z-[95] flex justify-end"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#10110f]/75 backdrop-blur-md"
      />

      <div
        data-lenis-prevent
        className="relative z-10 flex h-full w-full max-w-lg flex-col justify-between overflow-y-auto border-l border-[#c6f277]/20 bg-[#141712] p-6 md:p-9 text-[#f0f0e8] shadow-2xl"
      >
        <div>
          <div className="flex items-center justify-between border-b border-[#f0f0e8]/10 pb-5">
            <div>
              <p className="micro-label text-[#c6f277]">05 / CONTACTO DIRECTO</p>
              <h3 className="mt-1 font-editorial text-3xl font-extrabold text-[#f0f0e8]">
                Escríbeme.
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                playClickPulse();
                onClose();
              }}
              aria-label="Cerrar panel de contacto"
              className="rounded-full border border-[#f0f0e8]/15 p-2 text-[#f0f0e8] hover:border-[#c6f277] hover:bg-[#c6f277] hover:text-[#182510] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#b5c1a7]">
            Copia mi dirección o rellena el formulario para abrir el borrador en tu aplicación
            de correo. Abajo tienes también mi teléfono y GitHub.
          </p>

          {/* One-click copy email banner */}
          <div className="mt-6 flex items-center justify-between rounded-xl border border-[#c6f277]/25 bg-[#181c15] px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail className="h-4 w-4 shrink-0 text-[#c6f277]" />
              <span className="truncate font-mono text-xs text-[#f0f0e8]">
                {PORTFOLIO_IDENTITY.email}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label="Copiar correo electrónico"
              className="ml-3 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#c6f277]/15 px-3 py-1 font-mono text-[11px] font-medium text-[#c6f277] hover:bg-[#c6f277] hover:text-[#182510] transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>

          {/* Composer form */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="contact-name"
                className="micro-label mb-2 block text-[#a7aaa0]"
              >
                Tu nombre
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nombre y, si quieres, empresa o equipo"
                className="w-full rounded-xl border border-[#f0f0e8]/15 bg-[#10110f] px-4 py-3 text-sm text-[#f0f0e8] placeholder:text-[#a7aaa0]/60 focus:border-[#c6f277] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="micro-label mb-2 block text-[#a7aaa0]"
              >
                Tu correo
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@dominio.com"
                className="w-full rounded-xl border border-[#f0f0e8]/15 bg-[#10110f] px-4 py-3 text-sm text-[#f0f0e8] placeholder:text-[#a7aaa0]/60 focus:border-[#c6f277] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="micro-label mb-2 block text-[#a7aaa0]"
              >
                Mensaje
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Indica brevemente el proyecto, la tarea a automatizar o el puesto."
                className="w-full resize-none rounded-xl border border-[#f0f0e8]/15 bg-[#10110f] px-4 py-3 text-sm text-[#f0f0e8] placeholder:text-[#a7aaa0]/60 focus:border-[#c6f277] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c6f277] px-6 py-3.5 text-sm font-bold text-[#182510] hover:bg-[#d8ff91] transition-colors"
            >
              <Send className="h-4 w-4" />
              <span>Abrir borrador en mi correo</span>
            </button>
          </form>
        </div>

        {/* Direct footer channels */}
        <div className="mt-8 space-y-2 border-t border-[#f0f0e8]/10 pt-5 text-xs font-mono text-[#a7aaa0]">
          <a
            href={PORTFOLIO_IDENTITY.phoneHref}
            aria-label={`Llamar al ${PORTFOLIO_IDENTITY.phone}`}
            className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-[#181c15] hover:text-[#c6f277] transition-colors"
          >
            <span className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5" />
              {PORTFOLIO_IDENTITY.phone}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={PORTFOLIO_IDENTITY.github}
            target="_blank"
            rel="noreferrer"
            aria-label="Abrir perfil de GitHub en una pestaña nueva"
            className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-[#181c15] hover:text-[#c6f277] transition-colors"
          >
            <span>github.com/Sadek2110</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
