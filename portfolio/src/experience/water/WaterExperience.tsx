import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { experienceState } from '../../store/experienceState';
import { clamp, damp } from '../../utils/math';
import {
  fallbackWaterFragmentShader,
  waterDisplayFragmentShader,
  waterDropFragmentShader,
  waterStepFragmentShader,
  waterVertexShader,
} from './waterShaders';

interface DoubleFBO {
  read: THREE.WebGLRenderTarget;
  write: THREE.WebGLRenderTarget;
  swap: () => void;
  dispose: () => void;
}

function createFBO(
  width: number,
  height: number,
  type: THREE.TextureDataType,
  filter: THREE.MagnificationTextureFilter
): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(width, height, {
    type,
    format: THREE.RGBAFormat,
    minFilter: filter,
    magFilter: filter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
  });
}

function createDoubleFBO(
  width: number,
  height: number,
  type: THREE.TextureDataType,
  filter: THREE.MagnificationTextureFilter
): DoubleFBO {
  const fbo: DoubleFBO = {
    read: createFBO(width, height, type, filter),
    write: createFBO(width, height, type, filter),
    swap() {
      const tmp = fbo.read;
      fbo.read = fbo.write;
      fbo.write = tmp;
    },
    dispose() {
      fbo.read.dispose();
      fbo.write.dispose();
    },
  };
  return fbo;
}

function detectFloatFBOFormat(gl: THREE.WebGLRenderer): {
  supported: boolean;
  type: THREE.TextureDataType;
  filter: THREE.MagnificationTextureFilter;
} {
  const ctx = gl.getContext();
  const isWebGL2 = gl.capabilities.isWebGL2;

  const hasHalfFloat = isWebGL2
    ? Boolean(
        gl.extensions.get('EXT_color_buffer_float') ||
          gl.extensions.get('EXT_color_buffer_half_float')
      )
    : Boolean(
        gl.extensions.get('OES_texture_half_float') &&
          gl.extensions.get('EXT_color_buffer_half_float')
      );

  const hasLinearHalfFloat = isWebGL2
    ? true
    : Boolean(gl.extensions.get('OES_texture_half_float_linear'));

  const probe = (
    type: THREE.TextureDataType,
    filter: THREE.MagnificationTextureFilter
  ): boolean => {
    const rt = createFBO(4, 4, type, filter);
    try {
      gl.setRenderTarget(rt);
      const ok = ctx.checkFramebufferStatus(ctx.FRAMEBUFFER) === ctx.FRAMEBUFFER_COMPLETE;
      gl.setRenderTarget(null);
      rt.dispose();
      return ok;
    } catch {
      gl.setRenderTarget(null);
      rt.dispose();
      return false;
    }
  };

  if (hasHalfFloat) {
    const filter = hasLinearHalfFloat ? THREE.LinearFilter : THREE.NearestFilter;
    if (probe(THREE.HalfFloatType, filter)) {
      return { supported: true, type: THREE.HalfFloatType, filter };
    }
  }

  if (isWebGL2 && gl.extensions.get('EXT_color_buffer_float')) {
    const filter = gl.extensions.get('OES_texture_float_linear')
      ? THREE.LinearFilter
      : THREE.NearestFilter;
    if (probe(THREE.FloatType, filter)) {
      return { supported: true, type: THREE.FloatType, filter };
    }
  }

  return { supported: false, type: THREE.UnsignedByteType, filter: THREE.LinearFilter };
}

// Preallocated Zero-GC helpers
const _targetAccent = new THREE.Color('#c6f277');
const _currentAccent = new THREE.Color('#c6f277');

interface QueuedDrop {
  x: number;
  y: number;
  radius: number;
  strength: number;
}

const FIXED_STEP = 1 / 60;

export function WaterExperience({
  isMobile,
  reducedMotion,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const { gl, size } = useThree();

  const fboCaps = useMemo(() => detectFloatFBOFormat(gl), [gl]);
  const useWaveFBO = fboCaps.supported && !reducedMotion;

  // Aspect-bucketed resolution keeps physical texels 1:1 square so ripples are razor-sharp circles
  const aspectBucket = Math.round(clamp(size.width / Math.max(size.height, 1), 0.45, 2.4) * 4) / 4;

  // Mutable queues & accumulators (zero React re-renders, Zero-GC)
  const pointerRef = useRef({
    x: 0.65,
    y: 0.5,
    prevX: 0.65,
    prevY: 0.5,
    initialized: false,
    moved: false,
  });

  const pendingDropsRef = useRef<QueuedDrop[]>([]);
  const accumulatorRef = useRef(0);
  const nextRainRef = useRef(1.9);
  const openingInjectedRef = useRef(0);
  const scrollRippleCooldownRef = useRef(0);
  const smoothFocusDim = useRef(1.0);
  const smoothWire = useRef(0.0);
  const fallbackCursor = useRef(0);
  const elapsedRef = useRef(0);

  const simResources = useMemo(() => {
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const simScene = new THREE.Scene();
    const simMesh = new THREE.Mesh(quadGeo);
    simMesh.frustumCulled = false;
    simScene.add(simMesh);

    // Square physical texels matching screen aspect while staying strictly within 256² / 160² budget
    const baseRes = isMobile ? 160 : 256;
    const simW = Math.max(96, Math.round(baseRes * Math.sqrt(aspectBucket)));
    const simH = Math.max(96, Math.round(baseRes / Math.sqrt(aspectBucket)));
    const texelSize = new THREE.Vector2(1 / simW, 1 / simH);

    const heightfield = useWaveFBO
      ? createDoubleFBO(simW, simH, fboCaps.type, fboCaps.filter)
      : null;

    const dropMat = new THREE.ShaderMaterial({
      vertexShader: waterVertexShader,
      fragmentShader: waterDropFragmentShader,
      uniforms: {
        uHeightfield: { value: null },
        uCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uRadius: { value: 0.03 },
        uStrength: { value: 0.25 },
        uAspect: { value: aspectBucket },
      },
      depthTest: false,
      depthWrite: false,
    });

    const stepMat = new THREE.ShaderMaterial({
      vertexShader: waterVertexShader,
      fragmentShader: waterStepFragmentShader,
      uniforms: {
        uHeightfield: { value: null },
        uTexelSize: { value: texelSize.clone() },
      },
      depthTest: false,
      depthWrite: false,
    });

    const displayMat = new THREE.ShaderMaterial({
      vertexShader: waterVertexShader,
      fragmentShader: waterDisplayFragmentShader,
      uniforms: {
        uHeightfield: { value: heightfield?.read.texture ?? null },
        uTexelSize: { value: texelSize.clone() },
        uResolution: { value: new THREE.Vector2(1280, 720) },
        uTime: { value: 0 },
        uFocusDim: { value: 1.0 },
        uWireframe: { value: 0.0 },
        uAccentColor: { value: new THREE.Color('#c6f277') },
      },
      depthTest: false,
      depthWrite: false,
    });

    const fallbackRipples = Array.from({ length: 16 }, () => new THREE.Vector4(0.5, 0.5, -10, 0));
    const fallbackMat = new THREE.ShaderMaterial({
      vertexShader: waterVertexShader,
      fragmentShader: fallbackWaterFragmentShader,
      uniforms: {
        uResolution: { value: new THREE.Vector2(1280, 720) },
        uTime: { value: 0 },
        uFocusDim: { value: 1.0 },
        uWireframe: { value: 0.0 },
        uReduced: { value: reducedMotion ? 1.0 : 0.0 },
        uAccentColor: { value: new THREE.Color('#c6f277') },
        uRipples: { value: fallbackRipples },
      },
      depthTest: false,
      depthWrite: false,
    });

    return {
      quadGeo,
      orthoCam,
      simScene,
      simMesh,
      heightfield,
      dropMat,
      stepMat,
      displayMat,
      fallbackMat,
      fallbackRipples,
    };
  }, [isMobile, reducedMotion, useWaveFBO, aspectBucket, fboCaps.type, fboCaps.filter]);

  // Strict GPU disposal on unmount or resolution bucket change
  useEffect(() => {
    return () => {
      simResources.heightfield?.dispose();
      simResources.dropMat.dispose();
      simResources.stepMat.dispose();
      simResources.displayMat.dispose();
      simResources.fallbackMat.dispose();
      simResources.quadGeo.dispose();
    };
  }, [simResources]);

  // Global mouse/touch wake + pebble splash click listeners
  useEffect(() => {
    const toUv = (clientX: number, clientY: number) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      return {
        x: clamp(clientX / w, 0, 1),
        y: clamp(1 - clientY / h, 0, 1),
      };
    };

    const handleMove = (clientX: number, clientY: number) => {
      const { x, y } = toUv(clientX, clientY);
      const p = pointerRef.current;
      if (!p.initialized) {
        p.x = x;
        p.y = y;
        p.prevX = x;
        p.prevY = y;
        p.initialized = true;
        return;
      }
      p.x = x;
      p.y = y;
      p.moved = true;
    };

    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) handleMove(t.clientX, t.clientY);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotion) return;
      const { x, y } = toUv(e.clientX, e.clientY);
      // Deep, wide physical pebble splash sending dramatic concentric waves across the sea
      if (pendingDropsRef.current.length < 16) {
        pendingDropsRef.current.push({
          x,
          y,
          radius: isMobile ? 0.055 : 0.042,
          strength: -0.62,
        });
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isMobile, reducedMotion]);

  useFrame((state, rawDelta) => {
    // Pause background water FBO simulation while a fullscreen modal/3D showcase is open
    if (experienceState.isModalOpen) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    elapsedRef.current = t;
    const progress = clamp(experienceState.progress, 0, 1);
    const aspect = size.width / Math.max(size.height, 1);

    // Smoothly interpolate hovered project accent tint & focus attenuation
    _targetAccent.set(experienceState.targetAccentHex || '#c6f277');
    _currentAccent.lerp(_targetAccent, 1 - Math.exp(-4.5 * dt));

    // Smart Focus Attenuation: 1.0 on Hero -> 0.62 in reading sections so copy stays effortless to read
    let targetFocus = 1.0;
    if (progress >= 0.14 && progress < 0.86) {
      targetFocus = 0.62 + experienceState.hoverIntensity * 0.15;
    } else if (progress >= 0.86) {
      targetFocus = 0.35;
    }
    smoothFocusDim.current = damp(smoothFocusDim.current, targetFocus, 3.6, dt);
    smoothWire.current = damp(smoothWire.current, experienceState.wireframe ? 1.0 : 0.0, 9.0, dt);

    const p = pointerRef.current;
    const queue = pendingDropsRef.current;

    // 1. Opening poetic Hero drops (2 delicate concentric ripples immediately alive on load)
    if (!reducedMotion) {
      if (openingInjectedRef.current === 0 && t > 0.15) {
        openingInjectedRef.current = 1;
        queue.push({ x: 0.72, y: 0.56, radius: 0.036, strength: -0.45 });
      } else if (openingInjectedRef.current === 1 && t > 0.75) {
        openingInjectedRef.current = 2;
        queue.push({ x: 0.62, y: 0.38, radius: 0.03, strength: -0.34 });
      }

      // 2. Ambient Nocturnal Raindrops every 2.2 - 3.4s at calm peripheral coordinates
      nextRainRef.current -= dt;
      if (nextRainRef.current <= 0) {
        nextRainRef.current = 2.2 + Math.random() * 1.2;
        // Bias toward right/upper-peripheral calm ocean space so it never crowds body text
        const rx = Math.random() > 0.32 ? 0.64 + Math.random() * 0.3 : 0.08 + Math.random() * 0.22;
        const ry = 0.16 + Math.random() * 0.72;
        queue.push({ x: rx, y: ry, radius: 0.025, strength: -0.24 });
      }

      // 3. Scroll-Induced Coastal Tidal Ripples along flanks
      scrollRippleCooldownRef.current = Math.max(0, scrollRippleCooldownRef.current - dt);
      const scrollVel = experienceState.velocity;
      if (Math.abs(scrollVel) > 0.35 && scrollRippleCooldownRef.current <= 0) {
        scrollRippleCooldownRef.current = 0.11;
        const mag = clamp(Math.abs(scrollVel) * 0.026, 0.12, 0.34);
        const sideX = Math.sin(t * 7.3) > 0 ? 0.88 + Math.random() * 0.07 : 0.06 + Math.random() * 0.07;
        const flankY = clamp(0.5 + Math.sin(t * 2.4 + progress * 6.0) * 0.32, 0.14, 0.86);
        queue.push({ x: sideX, y: flankY, radius: 0.03, strength: -mag });
      }
    }

    // Analytical Fallback or Reduced Motion Mode
    if (!useWaveFBO || !simResources.heightfield) {
      const ripples = simResources.fallbackRipples;
      const pushAnalytical = (x: number, y: number, amp: number) => {
        const slot = fallbackCursor.current % ripples.length;
        fallbackCursor.current++;
        ripples[slot].set(x, y, t, amp);
      };

      if (!reducedMotion) {
        if (p.moved) {
          const dist = Math.hypot((p.x - p.prevX) * aspect, p.y - p.prevY);
          if (dist > 0.015) {
            pushAnalytical(p.x, p.y, clamp(dist * 6.5, 0.35, 1.0));
            p.prevX = p.x;
            p.prevY = p.y;
          }
          p.moved = false;
        }
        while (queue.length > 0) {
          const d = queue.pop()!;
          pushAnalytical(d.x, d.y, Math.abs(d.strength) * 1.4);
        }
      } else {
        queue.length = 0;
        p.moved = false;
      }

      simResources.fallbackMat.uniforms.uResolution.value.set(size.width, size.height);
      simResources.fallbackMat.uniforms.uTime.value = t;
      simResources.fallbackMat.uniforms.uFocusDim.value = smoothFocusDim.current;
      simResources.fallbackMat.uniforms.uWireframe.value = smoothWire.current;
      simResources.fallbackMat.uniforms.uReduced.value = reducedMotion ? 1.0 : 0.0;
      simResources.fallbackMat.uniforms.uAccentColor.value.copy(_currentAccent);
      return;
    }

    const { orthoCam, simScene, simMesh, heightfield, dropMat, stepMat, displayMat } = simResources;

    const blit = (target: THREE.WebGLRenderTarget, mat: THREE.ShaderMaterial) => {
      simMesh.material = mat;
      gl.setRenderTarget(target);
      gl.render(simScene, orthoCam);
    };

    const injectDrop = (x: number, y: number, radius: number, strength: number) => {
      dropMat.uniforms.uHeightfield.value = heightfield.read.texture;
      dropMat.uniforms.uCenter.value.set(x, y);
      dropMat.uniforms.uRadius.value = radius;
      dropMat.uniforms.uStrength.value = strength;
      dropMat.uniforms.uAspect.value = aspect;
      blit(heightfield.write, dropMat);
      heightfield.swap();
    };

    // 4. Continuous Sub-Stepped Kelvin Wake along cursor movement (up to 6 interpolated steps!)
    if (p.moved) {
      const dx = p.x - p.prevX;
      const dy = p.y - p.prevY;
      const dist = Math.hypot(dx * aspect, dy);

      if (dist > 0.0012) {
        const stepSize = 0.014;
        const steps = Math.min(6, Math.max(1, Math.ceil(dist / stepSize)));
        const wakeStrength = -clamp(0.14 + dist * 2.2, 0.14, 0.34) / Math.sqrt(steps);
        const wakeRadius = isMobile ? 0.03 : 0.022;

        for (let s = 1; s <= steps; s++) {
          const f = s / steps;
          injectDrop(p.prevX + dx * f, p.prevY + dy * f, wakeRadius, wakeStrength);
        }
      }

      p.prevX = p.x;
      p.prevY = p.y;
      p.moved = false;
    }

    // Inject queued clicks, opening drops, raindrops & scroll ripples
    while (queue.length > 0) {
      const d = queue.pop()!;
      injectDrop(d.x, d.y, d.radius, d.strength);
    }

    // 5. Fixed-Timestep 60Hz Wave Physics Integration (identical ripple speed on 60/120/144Hz)
    accumulatorRef.current = Math.min(accumulatorRef.current + dt, FIXED_STEP * 2.2);
    let subSteps = 0;
    while (accumulatorRef.current >= FIXED_STEP && subSteps < 2) {
      stepMat.uniforms.uHeightfield.value = heightfield.read.texture;
      blit(heightfield.write, stepMat);
      heightfield.swap();
      accumulatorRef.current -= FIXED_STEP;
      subSteps++;
    }

    // Restore default screen framebuffer for R3F display pass
    gl.setRenderTarget(null);

    // Update nocturnal sea display shader uniforms
    displayMat.uniforms.uHeightfield.value = heightfield.read.texture;
    displayMat.uniforms.uResolution.value.set(size.width, size.height);
    displayMat.uniforms.uTime.value = t;
    displayMat.uniforms.uFocusDim.value = smoothFocusDim.current;
    displayMat.uniforms.uWireframe.value = smoothWire.current;
    displayMat.uniforms.uAccentColor.value.copy(_currentAccent);
  });

  return (
    <mesh
      geometry={simResources.quadGeo}
      material={useWaveFBO ? simResources.displayMat : simResources.fallbackMat}
      frustumCulled={false}
    />
  );
}
