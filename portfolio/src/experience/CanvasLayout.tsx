import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Scene } from './Scene';
import { isMobileViewport, prefersReducedMotion } from '../utils/device';
import { setExperienceReady } from '../store/experienceState';

function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(ctx);
  } catch {
    return false;
  }
}

function StaticCanvasFallback() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none bg-[#06090a]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 76% 24%, rgba(216,235,212,0.08), transparent 44%), radial-gradient(circle at 26% 74%, rgba(10,18,17,0.85), transparent 58%)',
      }}
    />
  );
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onError: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return <StaticCanvasFallback />;
    }
    return this.props.children;
  }
}

export function CanvasLayout() {
  const [webglAvailable] = useState(() => hasWebGLSupport());
  const [isMobile, setIsMobile] = useState(() => isMobileViewport());
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());
  const [isTabHidden, setIsTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );
  const [contextLost, setContextLost] = useState(false);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!webglAvailable) {
      setExperienceReady(true);
    }
  }, [webglAvailable]);

  useEffect(() => {
    const handleResize = () => setIsMobile(isMobileViewport());
    const handleVisibility = () => setIsTabHidden(document.hidden);
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotion = () => setReducedMotion(prefersReducedMotion());

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);
    motionQuery.addEventListener('change', handleMotion);

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery.removeEventListener('change', handleMotion);
    };
  }, []);

  // Clean up WebGL context listeners on unmount
  useEffect(() => {
    return () => {
      const el = canvasElRef.current;
      if (el) {
        const lostHandler = (el as unknown as { __onLost?: EventListener }).__onLost;
        const restoredHandler = (el as unknown as { __onRestored?: EventListener }).__onRestored;
        if (lostHandler) el.removeEventListener('webglcontextlost', lostHandler);
        if (restoredHandler) el.removeEventListener('webglcontextrestored', restoredHandler);
      }
    };
  }, []);

  if (!webglAvailable || contextLost) {
    return <StaticCanvasFallback />;
  }

  return (
    <WebGLErrorBoundary
      onError={() => {
        setContextLost(true);
        setExperienceReady(true);
      }}
    >
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none select-none bg-[#06090a]"
      >
        <Canvas
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          frameloop={isTabHidden ? 'demand' : 'always'}
          orthographic
          camera={{ position: [0, 0, 1], zoom: 1, near: 0.1, far: 10 }}
          gl={{
            antialias: false,
            powerPreference: 'high-performance',
            alpha: false,
            depth: false,
            stencil: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
          onCreated={({ gl }) => {
            const domElement = gl.domElement;
            canvasElRef.current = domElement;

            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
              setExperienceReady(true);
            };
            const onRestored = () => {
              setContextLost(false);
            };

            (domElement as unknown as { __onLost?: EventListener }).__onLost = onLost;
            (domElement as unknown as { __onRestored?: EventListener }).__onRestored = onRestored;

            domElement.addEventListener('webglcontextlost', onLost, false);
            domElement.addEventListener('webglcontextrestored', onRestored, false);
          }}
        >
          <Scene isMobile={isMobile} reducedMotion={reducedMotion} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
