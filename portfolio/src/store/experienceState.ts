// Zero-GC mutable runtime state read inside R3F useFrame without triggering React re-renders.
// Discrete UI state changes (wireframe, beat, ready, cursor, mute) use lightweight subscribers.

export type CursorVariant = 'default' | 'pointer' | 'pill';

export interface CursorState {
  variant: CursorVariant;
  label: string;
}

export const experienceState = {
  progress: 0, // 0.0 -> 1.0 normalized scroll progress
  velocity: 0, // current scroll velocity
  mouseX: 0, // normalized [-1, 1]
  mouseY: 0, // normalized [-1, 1]
  activeBeat: 0, // 0..4 (Hero, About, Projects, Approach, Contact)
  isReady: false, // true after shaders compiled
  isMuted: true, // muted by default until user enables audio
  wireframe: false, // easter egg telemetry wireframe mode
  hoverIntensity: 0, // 0..1 when hovering project cards or core triggers
  targetAccentHex: '#c6f277', // dynamically tinted per hovered project / chapter
  morphPreset: 0, // 0..6 geometric morph signature per hovered project
  activeTopology: 'gymflow' as 'gymflow' | 'reservagym',
  isContactZone: false, // true when lime contact finale dominates viewport
  isModalOpen: false, // pauses lenis when drawer/modal open
};

type Listener = () => void;

const listeners = {
  wireframe: new Set<Listener>(),
  beat: new Set<Listener>(),
  ready: new Set<Listener>(),
  mute: new Set<Listener>(),
  cursor: new Set<(c: CursorState) => void>(),
};

let currentCursor: CursorState = { variant: 'default', label: '' };

export function setWireframeMode(value: boolean) {
  if (experienceState.wireframe === value) return;
  experienceState.wireframe = value;
  listeners.wireframe.forEach((fn) => fn());
}

export function toggleWireframeMode() {
  setWireframeMode(!experienceState.wireframe);
}

export function subscribeWireframe(fn: Listener) {
  listeners.wireframe.add(fn);
  return () => {
    listeners.wireframe.delete(fn);
  };
}

export function setActiveBeat(beat: number) {
  if (experienceState.activeBeat === beat) return;
  experienceState.activeBeat = beat;
  listeners.beat.forEach((fn) => fn());
}

export function subscribeBeat(fn: Listener) {
  listeners.beat.add(fn);
  return () => {
    listeners.beat.delete(fn);
  };
}

export function setExperienceReady(ready: boolean) {
  if (experienceState.isReady === ready) return;
  experienceState.isReady = ready;
  listeners.ready.forEach((fn) => fn());
}

export function subscribeReady(fn: Listener) {
  listeners.ready.add(fn);
  return () => {
    listeners.ready.delete(fn);
  };
}

export function setMutedState(muted: boolean) {
  if (experienceState.isMuted === muted) return;
  experienceState.isMuted = muted;
  listeners.mute.forEach((fn) => fn());
}

export function subscribeMute(fn: Listener) {
  listeners.mute.add(fn);
  return () => {
    listeners.mute.delete(fn);
  };
}

export function setCursor(variant: CursorVariant, label = '') {
  if (currentCursor.variant === variant && currentCursor.label === label) return;
  currentCursor = { variant, label };
  listeners.cursor.forEach((fn) => fn(currentCursor));
}

export function resetCursor() {
  setCursor('default', '');
}

export function subscribeCursor(fn: (c: CursorState) => void) {
  listeners.cursor.add(fn);
  return () => {
    listeners.cursor.delete(fn);
  };
}

export function setProjectHover(accentHex: string | null, morphPreset = 0) {
  if (accentHex) {
    experienceState.targetAccentHex = accentHex;
    experienceState.hoverIntensity = 1;
    experienceState.morphPreset = morphPreset;
  } else {
    experienceState.targetAccentHex = '#c6f277';
    experienceState.hoverIntensity = 0;
    experienceState.morphPreset = 0;
  }
}
