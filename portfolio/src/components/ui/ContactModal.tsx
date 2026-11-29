/// <reference types="vite/client" />
import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  Phone,
  Send,
  X,
} from 'lucide-react';
import { PORTFOLIO_IDENTITY } from '../../data/portfolioData';
import { pauseSmoothScroll, resumeSmoothScroll } from '../../utils/smoothScroll';
import { playClickPulse, playConfirmChime } from '../../utils/audio';

const CONTACT_WEBHOOK_URL =
  import.meta.env.VITE_CONTACT_WEBHOOK_URL ||
  'https://n8n.dksaa.com/webhook/portfolio-contacto';
const REQUEST_TIMEOUT_MS = 15000;

type SubmitStatus = 'idle' | 'sending' | 'sent' | 'error';

interface FieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

interface ContactWebhookResponse {
  ok?: boolean;
  error?: string;
  message?: string;
  details?: FieldErrors;
}

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

export function ContactModal({ open, onClose }: ContactModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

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

  useEffect(() => {
    if (!open && status !== 'sending') {
      setStatus('idle');
      setErrorMessage('');
      setFieldErrors({});
    }
  }, [open, status]);

  if (!open) return null;

  const isSending = status === 'sending';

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

  const handleResetToForm = () => {
    playClickPulse();
    setStatus('idle');
    setErrorMessage('');
    setFieldErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;

    setStatus('sending');
    setErrorMessage('');
    setFieldErrors({});

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(CONTACT_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          website,
          source: 'portfolio.dksaa.com',
        }),
        signal: controller.signal,
      });

      let data: ContactWebhookResponse | null = null;
      try {
        data = (await response.json()) as ContactWebhookResponse;
      } catch {
        data = null;
      }

      if (response.ok && data?.ok !== false) {
        playConfirmChime();
        setName('');
        setEmail('');
        setMessage('');
        setWebsite('');
        setStatus('sent');
        return;
      }

      if (response.status === 400) {
        setFieldErrors(data?.details ?? {});
        setErrorMessage(
          data?.message || 'Revisa tu nombre, correo y mensaje antes de enviarlo.'
        );
        setStatus('error');
        return;
      }

      setErrorMessage(
        data?.message ||
          'No se ha podido enviar el mensaje ahora mismo. Inténtalo de nuevo o escríbeme directamente por correo.'
      );
      setStatus('error');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setErrorMessage(
          'El envío está tardando más de la cuenta. Inténtalo de nuevo o escríbeme directamente por correo.'
        );
      } else {
        setErrorMessage(
          'No se ha podido conectar con el servidor ahora mismo. Inténtalo de nuevo o escríbeme directamente por correo.'
        );
      }
      setStatus('error');
    } finally {
      window.clearTimeout(timeoutId);
    }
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
            <h3 className="font-editorial text-3xl font-extrabold text-[#f0f0e8]">
              Háblame.
            </h3>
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
            Rellena el formulario y tu mensaje me llega directamente. Si prefieres escribirme por
            tu cuenta, copia mi correo o usa el teléfono y GitHub de abajo.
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

          {status === 'sent' ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-6 rounded-2xl border border-[#c6f277]/35 bg-[#181c15] p-6"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#c6f277]" />
                <div>
                  <p className="text-base font-semibold text-[#f0f0e8]">
                    Mensaje enviado. Te responderé pronto a tu correo.
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#b5c1a7]">
                    Si necesitas añadir algo más, puedes enviarme otro mensaje ahora o escribirme
                    directamente a {PORTFOLIO_IDENTITY.email}.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleResetToForm}
                  className="inline-flex flex-1 items-center justify-center rounded-full bg-[#c6f277] px-5 py-3 text-sm font-bold text-[#182510] hover:bg-[#d8ff91] transition-colors"
                >
                  Enviar otro mensaje
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClickPulse();
                    onClose();
                  }}
                  className="inline-flex items-center justify-center rounded-full border border-[#f0f0e8]/20 px-5 py-3 text-sm font-medium text-[#f0f0e8] hover:border-[#c6f277] hover:text-[#c6f277] transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Honeypot anti-spam field */}
              <div className="sr-only absolute -left-[9999px]" aria-hidden="true">
                <label htmlFor="contact-website">Sitio web</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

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
                  minLength={2}
                  maxLength={100}
                  disabled={isSending}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                  placeholder="Nombre y, si quieres, empresa o equipo"
                  className="w-full rounded-xl border border-[#f0f0e8]/15 bg-[#10110f] px-4 py-3 text-sm text-[#f0f0e8] placeholder:text-[#a7aaa0]/60 focus:border-[#c6f277] focus:outline-none disabled:opacity-60 transition-colors"
                />
                {fieldErrors.name && (
                  <p className="mt-1.5 text-xs text-red-300">{fieldErrors.name}</p>
                )}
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
                  maxLength={150}
                  disabled={isSending}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="nombre@dominio.com"
                  className="w-full rounded-xl border border-[#f0f0e8]/15 bg-[#10110f] px-4 py-3 text-sm text-[#f0f0e8] placeholder:text-[#a7aaa0]/60 focus:border-[#c6f277] focus:outline-none disabled:opacity-60 transition-colors"
                />
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs text-red-300">{fieldErrors.email}</p>
                )}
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
                  minLength={5}
                  maxLength={2000}
                  disabled={isSending}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (fieldErrors.message) {
                      setFieldErrors((prev) => ({ ...prev, message: undefined }));
                    }
                  }}
                  placeholder="Indica brevemente el proyecto, la tarea a automatizar o el puesto."
                  className="w-full resize-none rounded-xl border border-[#f0f0e8]/15 bg-[#10110f] px-4 py-3 text-sm text-[#f0f0e8] placeholder:text-[#a7aaa0]/60 focus:border-[#c6f277] focus:outline-none disabled:opacity-60 transition-colors"
                />
                {fieldErrors.message && (
                  <p className="mt-1.5 text-xs text-red-300">{fieldErrors.message}</p>
                )}
              </div>

              {status === 'error' && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="rounded-xl border border-red-400/35 bg-red-500/10 p-4 text-sm text-red-100"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                    <div className="space-y-2">
                      <p className="leading-relaxed">{errorMessage}</p>
                      <a
                        href={`mailto:${PORTFOLIO_IDENTITY.email}`}
                        className="inline-flex items-center gap-1 font-mono text-xs text-[#c6f277] underline underline-offset-4 hover:text-[#d8ff91] transition-colors"
                      >
                        <span>Escribir a {PORTFOLIO_IDENTITY.email}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isSending}
                aria-busy={isSending}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c6f277] px-6 py-3.5 text-sm font-bold text-[#182510] hover:bg-[#d8ff91] disabled:cursor-not-allowed disabled:opacity-70 transition-colors"
              >
                {isSending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Enviando…</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Enviar mensaje</span>
                  </>
                )}
              </button>
            </form>
          )}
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
