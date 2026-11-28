import gsap from 'gsap';
import { experienceState } from '../store/experienceState';
import { clamp, damp } from './math';

let audioCtx: AudioContext | null = null;

// Generative atmospheric D-minor 9th ambient synth pad state
interface AmbientRig {
  masterGain: GainNode;
  filter: BiquadFilterNode;
  oscillators: OscillatorNode[];
  lfo: OscillatorNode;
  isActive: boolean;
}

let ambientRig: AmbientRig | null = null;
let tickerAttached = false;
let visibilityAttached = false;
let smoothCutoff = 340;

function getOrCreateContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function ensureContext(): AudioContext | null {
  if (experienceState.isMuted) return null;
  return getOrCreateContext();
}

function ensureAmbientRig(ctx: AudioContext): AmbientRig {
  if (ambientRig) return ambientRig;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(340, ctx.currentTime);
  filter.Q.setValueAtTime(1.15, ctx.currentTime);

  // Subtle breathing LFO gently undulating the lowpass cutoff
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.085, ctx.currentTime);
  lfoGain.gain.setValueAtTime(55, ctx.currentTime);
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();

  // Warm D-minor 9th atmospheric drone voices (D2, A2, C3, E3, F3 with slight detune)
  const voices: Array<{ freq: number; type: OscillatorType; detune: number; gain: number }> = [
    { freq: 73.42, type: 'sine', detune: -4, gain: 0.34 }, // D2
    { freq: 110.0, type: 'triangle', detune: 3, gain: 0.16 }, // A2
    { freq: 130.81, type: 'sine', detune: -6, gain: 0.14 }, // C3 (m7)
    { freq: 164.81, type: 'sine', detune: 5, gain: 0.14 }, // E3 (9th)
    { freq: 174.61, type: 'triangle', detune: -2, gain: 0.11 }, // F3 (m3)
  ];

  const oscillators: OscillatorNode[] = [];
  voices.forEach((v) => {
    const osc = ctx.createOscillator();
    const voiceGain = ctx.createGain();
    osc.type = v.type;
    osc.frequency.setValueAtTime(v.freq, ctx.currentTime);
    osc.detune.setValueAtTime(v.detune, ctx.currentTime);
    voiceGain.gain.setValueAtTime(v.gain, ctx.currentTime);
    osc.connect(voiceGain);
    voiceGain.connect(filter);
    osc.start();
    oscillators.push(osc);
  });

  filter.connect(masterGain);
  masterGain.connect(ctx.destination);

  ambientRig = {
    masterGain,
    filter,
    oscillators,
    lfo,
    isActive: false,
  };

  if (!tickerAttached) {
    tickerAttached = true;
    gsap.ticker.add((_time: number, deltaMs: number) => {
      if (!ambientRig || !ambientRig.isActive || !audioCtx || document.hidden) return;
      const dt = Math.min(deltaMs / 1000, 0.05);
      const velBoost = clamp(Math.abs(experienceState.velocity) * 14, 0, 220);
      const progressWarmth = experienceState.progress * 90;
      const targetCutoff = 310 + progressWarmth + velBoost;
      smoothCutoff = damp(smoothCutoff, targetCutoff, 3.2, dt);
      ambientRig.filter.frequency.setTargetAtTime(smoothCutoff, audioCtx.currentTime, 0.12);
    });
  }

  if (!visibilityAttached && typeof document !== 'undefined') {
    visibilityAttached = true;
    document.addEventListener('visibilitychange', () => {
      if (!ambientRig || !audioCtx) return;
      const now = audioCtx.currentTime;
      if (document.hidden) {
        ambientRig.masterGain.gain.cancelScheduledValues(now);
        ambientRig.masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
      } else if (!experienceState.isMuted) {
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        ambientRig.masterGain.gain.cancelScheduledValues(now);
        ambientRig.masterGain.gain.setTargetAtTime(0.024, now, 0.35);
      }
    });
  }

  return ambientRig;
}

export function syncAmbientSoundscape(enabled: boolean) {
  if (typeof window === 'undefined') return;
  if (enabled) {
    const ctx = getOrCreateContext();
    if (!ctx) return;
    const rig = ensureAmbientRig(ctx);
    rig.isActive = true;
    const now = ctx.currentTime;
    rig.masterGain.gain.cancelScheduledValues(now);
    rig.masterGain.gain.setValueAtTime(Math.max(rig.masterGain.gain.value, 0.0001), now);
    // Smooth 1.2s atmospheric fade-in, max gain strictly capped at 0.025
    rig.masterGain.gain.linearRampToValueAtTime(0.024, now + 1.2);
  } else if (ambientRig && audioCtx) {
    ambientRig.isActive = false;
    const now = audioCtx.currentTime;
    ambientRig.masterGain.gain.cancelScheduledValues(now);
    ambientRig.masterGain.gain.setValueAtTime(Math.max(ambientRig.masterGain.gain.value, 0.0001), now);
    ambientRig.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
  }
}

export function playHoverTick() {
  const ctx = ensureContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(310, now + 0.045);

  gain.gain.setValueAtTime(0.022, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}

export function playClickPulse() {
  const ctx = ensureContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(380, now);
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.06);

  gain.gain.setValueAtTime(0.036, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.085);
}

export function playConfirmChime() {
  const ctx = ensureContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const freqs = [440, 659.25];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.055;
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.026, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.17);
  });
}

export function playToggleSound(enabled: boolean) {
  const ctx = getOrCreateContext();
  if (!ctx) return;

  syncAmbientSoundscape(enabled);

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(enabled ? 360 : 520, now);
  osc.frequency.exponentialRampToValueAtTime(enabled ? 680 : 280, now + 0.09);

  gain.gain.setValueAtTime(0.03, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}
