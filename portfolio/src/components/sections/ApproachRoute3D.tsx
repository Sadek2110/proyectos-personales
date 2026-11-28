import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface ProjectedPoint {
  x: number;
  y: number;
  visible: boolean;
  depth: number;
}

export interface ApproachRoute3DProps {
  /** Continuous normalized scroll progress 0..1 along the 4 checkpoints */
  progressRef: React.MutableRefObject<number>;
  /** Whether the section is currently visible in the viewport (pauses rendering offscreen) */
  isVisible: boolean;
  /** Zero-GC callback receiving projected screen coordinates (px) and damped progress 0..1 */
  onProject?: (
    checkpoints: ProjectedPoint[],
    traveler: ProjectedPoint,
    smoothProgress: number
  ) => void;
}

/** Clean nocturnal sea-mist background color for section 04 */
export const ROUTE_BG_HEX = '#0e1411';

/**
 * Exact normalized spline positions (u in 0..1) for the 4 checkpoints.
 * Uniformly spaced so scroll progress = i/3 lands dead-center on checkpoint i.
 */
export const CHECKPOINT_US = [0.13, 0.38, 0.63, 0.88] as const;

const WATER_Y = 0.0;
const PATH_Y = 0.12;

/**
 * Pronounced winding S-curve gliding cleanly along the calm nocturnal sea.
 */
function buildWindingCurve(): THREE.CatmullRomCurve3 {
  const controlPoints = [
    new THREE.Vector3(0.8, PATH_Y, 11.0),
    new THREE.Vector3(-2.6, PATH_Y, 3.0),
    new THREE.Vector3(-4.0, PATH_Y, -5.0), // ~CP 01 (left bend)
    new THREE.Vector3(-0.2, PATH_Y, -14.0),
    new THREE.Vector3(4.2, PATH_Y, -23.0), // ~CP 02 (right bend)
    new THREE.Vector3(0.2, PATH_Y, -32.0),
    new THREE.Vector3(-4.2, PATH_Y, -41.0), // ~CP 03 (left bend)
    new THREE.Vector3(-0.2, PATH_Y, -50.0),
    new THREE.Vector3(4.0, PATH_Y, -59.0), // ~CP 04 (right bend)
    new THREE.Vector3(0.4, PATH_Y, -70.0),
    new THREE.Vector3(-1.8, PATH_Y, -82.0),
  ];
  return new THREE.CatmullRomCurve3(controlPoints, false, 'catmullrom', 0.45);
}

/** Build sculpted sailboat hull geometry pointing toward +Z (local forward) */
function buildBoatHullGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Top-down silhouette in XY (extruded vertically, then rotated to XZ)
  shape.moveTo(0, 1.35); // Pointed bow (+Z after rotation)
  shape.quadraticCurveTo(0.62, 0.55, 0.56, -0.55);
  shape.quadraticCurveTo(0.48, -1.05, 0.32, -1.18);
  shape.lineTo(-0.32, -1.18);
  shape.quadraticCurveTo(-0.48, -1.05, -0.56, -0.55);
  shape.quadraticCurveTo(-0.62, 0.55, 0, 1.35);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 16,
  });
  // Rotate so extrusion height goes along +Y and bow points along +Z
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.36, 0);
  geo.computeVertexNormals();
  return geo;
}

/** Build gracefully billowing curved main sail geometry */
function buildSailGeometry(width: number, height: number, curveDepth: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 6, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); // -w/2..+w/2
    const y = pos.getY(i); // -h/2..+h/2
    const nx = (x + width * 0.5) / width; // 0 (mast edge) -> 1 (trailing edge)
    const ny = (y + height * 0.5) / height; // 0 (bottom) -> 1 (top)
    // Taper into classic triangular jib/mainsail silhouette
    const taperedX = nx * (1 - ny * 0.88) * width;
    // Gentle wind-filled belly curve
    const belly = Math.sin(nx * Math.PI) * Math.sin(ny * Math.PI) * curveDepth;
    pos.setXYZ(i, belly, ny * height, -taperedX);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build tapered sea-plant / kelp frond geometry (clamped ny to prevent Float32 NaN in Math.pow) */
function buildKelpLeafGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.46, 2.35, 2, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ny = Math.max(0, Math.min(1, (y + 1.175) / 2.35));
    const widthProfile = Math.sin(Math.pow(ny, 0.72) * Math.PI);
    const bendZ = Math.pow(ny, 1.8) * 0.48;
    pos.setXYZ(i, x * widthProfile, ny * 2.35, bendZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build sleek stylized fish geometry (body + forked tail facing +Z) */
function buildFishGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Side profile in XY, extruded thinly along Z then rotated so nose faces +Z
  shape.moveTo(0.62, 0.0); // Nose
  shape.quadraticCurveTo(0.26, 0.24, -0.22, 0.14);
  shape.lineTo(-0.56, 0.24); // Upper tail fin
  shape.lineTo(-0.42, 0.0); // Tail notch
  shape.lineTo(-0.56, -0.24); // Lower tail fin
  shape.lineTo(-0.22, -0.14);
  shape.quadraticCurveTo(0.26, -0.24, 0.62, 0.0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.06);
  // Rotate so fish swims forward along +Z and stands upright in Y
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

const SEA_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SEA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCamPos;
  uniform vec3 uTravelPos;
  uniform vec2 uCP0;
  uniform vec2 uCP1;
  uniform vec2 uCP2;
  uniform vec2 uCP3;
  varying vec3 vWorldPos;

  vec3 seaNormal(vec2 p, float t) {
    float dx = 0.0;
    float dz = 0.0;

    float w1 = p.x * 0.26 + p.y * 0.18 + t * 0.55;
    float c1 = cos(w1) * 0.032;
    dx += c1 * 0.26;
    dz += c1 * 0.18;

    float w2 = -p.x * 0.40 + p.y * 0.32 - t * 0.70;
    float c2 = cos(w2) * 0.022;
    dx += c2 * -0.40;
    dz += c2 * 0.32;

    float w3 = p.x * 0.82 + p.y * 0.60 + t * 1.02;
    float c3 = cos(w3) * 0.011;
    dx += c3 * 0.82;
    dz += c3 * 0.60;

    float w4 = -p.x * 1.12 - p.y * 0.76 + t * 0.88;
    float c4 = cos(w4) * 0.008;
    dx += c4 * -1.12;
    dz += c4 * -0.76;

    return normalize(vec3(-dx, 1.0, -dz));
  }

  float buoyRipple(vec2 p, vec2 cp, float t) {
    float d = length(p - cp);
    float ring = sin(d * 3.6 - t * 2.2) * 0.5 + 0.5;
    float env = exp(-d * 0.42) * smoothstep(0.85, 2.0, d);
    float pool = exp(-d * d * 0.15);
    return pool * 0.25 + ring * env * 0.14;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    vec3 N = seaNormal(p, uTime);
    vec3 V = normalize(uCamPos - vWorldPos);

    vec3 L = normalize(vec3(-0.22, 0.35, -0.9));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 40.0);
    float broadSpec = pow(max(dot(N, H), 0.0), 8.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);

    vec3 deepWater = vec3(0.036, 0.064, 0.056);
    vec3 skyReflect = vec3(0.105, 0.168, 0.140);
    vec3 mistColor = vec3(0.0549, 0.0784, 0.0667); // #0e1411

    vec3 col = mix(deepWater, skyReflect, fresnel * 0.75 + broadSpec * 0.25);
    col += vec3(0.55, 0.72, 0.58) * spec * 0.22;

    // Expanding water ripples & warm lantern reflection around the sailing boat
    float dBoat = length(p - uTravelPos.xz);
    float boatRing = (sin(dBoat * 4.5 - uTime * 3.4) * 0.5 + 0.5) * exp(-dBoat * 0.42) * smoothstep(0.5, 1.5, dBoat);
    float boatGlow = exp(-dBoat * dBoat * 0.065);

    // Subtle ripples & light glow around each floating lifebuoy
    float cpGlow =
      buoyRipple(p, uCP0, uTime) +
      buoyRipple(p, uCP1, uTime) +
      buoyRipple(p, uCP2, uTime) +
      buoyRipple(p, uCP3, uTime);

    vec3 limeTint = vec3(0.776, 0.949, 0.467);
    col += limeTint * (boatGlow * 0.20 + boatRing * 0.16 + cpGlow * 0.22);

    float distCam = length(uCamPos - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(distCam * 0.0148, 2.0));
    col = mix(col, mistColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

const ROAD_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Continuous silky luminous sea-route path with depth gradient — zero dashes or dots */
const ROAD_FRAGMENT_SHADER = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float along = vUv.x;
    float traveled = 1.0 - smoothstep(uProgress - 0.014, uProgress + 0.01, along);
    float flow = sin(along * 24.0 - uTime * 1.8) * 0.07 + 0.93;
    float headPulse = exp(-pow((along - uProgress) * 24.0, 2.0));
    float endFade = smoothstep(0.0, 0.035, along) * smoothstep(1.0, 0.91, along);

    // Rich emerald-teal to vibrant acid-lime gradient guiding the eye toward the sailboat
    float trailGrad = clamp(along / max(uProgress, 0.05), 0.0, 1.0);
    vec3 traveledCol = mix(vec3(0.32, 0.72, 0.50), vec3(0.776, 0.949, 0.467), smoothstep(0.1, 0.95, trailGrad));
    vec3 aheadCol = vec3(0.36, 0.56, 0.46) * flow;
    vec3 hotTip = vec3(0.95, 1.0, 0.86);

    vec3 col = mix(aheadCol, traveledCol, traveled);
    col = mix(col, hotTip, headPulse * 0.72);

    float alpha = mix(0.42, 0.96, traveled) * endFade;
    gl_FragColor = vec4(col, alpha);
  }
`;

const ROAD_REFLECTION_FRAGMENT_SHADER = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float along = vUv.x;
    float across = abs(vUv.y - 0.5) * 2.0;
    float traveled = 1.0 - smoothstep(uProgress - 0.02, uProgress + 0.02, along);
    float headPulse = exp(-pow((along - uProgress) * 16.0, 2.0));
    float endFade = smoothstep(0.0, 0.04, along) * smoothstep(1.0, 0.90, along);

    float shimmer =
      0.72 +
      0.16 * sin(along * 110.0 + uTime * 1.9 + across * 5.0) +
      0.12 * cos(along * 65.0 - uTime * 1.4 - across * 8.0);

    float coreFade = pow(clamp(1.0 - across, 0.0, 1.0), 2.1);

    vec3 col = mix(vec3(0.45, 0.62, 0.48), vec3(0.776, 0.949, 0.467), clamp(traveled + headPulse, 0.0, 1.0));
    float alpha = (0.08 + traveled * 0.19 + headPulse * 0.22) * coreFade * shimmer * endFade;
    gl_FragColor = vec4(col, alpha);
  }
`;

function buildGroundRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  halfWidth: number,
  yOffset: number
): THREE.BufferGeometry {
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    curve.getPointAt(u, pt);
    curve.getTangentAt(u, tangent).normalize();
    side.crossVectors(tangent, up).normalize();

    const vIdx = i * 2;
    positions[vIdx * 3] = pt.x - side.x * halfWidth;
    positions[vIdx * 3 + 1] = yOffset;
    positions[vIdx * 3 + 2] = pt.z - side.z * halfWidth;

    positions[(vIdx + 1) * 3] = pt.x + side.x * halfWidth;
    positions[(vIdx + 1) * 3 + 1] = yOffset;
    positions[(vIdx + 1) * 3 + 2] = pt.z + side.z * halfWidth;

    uvs[vIdx * 2] = u;
    uvs[vIdx * 2 + 1] = 0;
    uvs[(vIdx + 1) * 2] = u;
    uvs[(vIdx + 1) * 2 + 1] = 1;

    if (i < segments) {
      const a = vIdx;
      const b = vIdx + 1;
      const c = vIdx + 2;
      const d = vIdx + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Ambient marine environment data (coastal stones, kelp clusters, swimming fish schools) */
interface PlantCluster {
  x: number;
  z: number;
  scale: number;
  phase: number;
  blades: number;
  hasRock: boolean;
}

/** Sparse minimalist coastal accents (only 5 subtle spots across the entire sea) */
const PLANT_CLUSTERS: PlantCluster[] = [
  { x: -9.8, z: -4.5, scale: 0.62, phase: 0.2, blades: 3, hasRock: true },
  { x: 9.8, z: -21.5, scale: 0.68, phase: 1.1, blades: 2, hasRock: true },
  { x: -9.6, z: -39.5, scale: 0.64, phase: 2.0, blades: 3, hasRock: true },
  { x: 9.4, z: -57.5, scale: 0.62, phase: 0.8, blades: 2, hasRock: true },
  { x: -6.8, z: -67.0, scale: 0.56, phase: 2.6, blades: 2, hasRock: false },
];

interface JumpingFishSpec {
  x: number;
  z: number;
  heading: number;
  period: number;
  jumpDuration: number;
  phase: number;
  scale: number;
  arcHeight: number;
  arcLength: number;
  tint: string;
}

/** 6 small delicate fish that stay hidden underwater and leap gracefully in occasional arcs */
const FISH_SPECS: JumpingFishSpec[] = [
  { x: -7.2, z: -9.5, heading: 0.6, period: 8.2, jumpDuration: 1.35, phase: 1.2, scale: 0.62, arcHeight: 1.25, arcLength: 2.2, tint: '#8ad8b8' },
  { x: 2.6, z: -15.5, heading: -2.4, period: 9.6, jumpDuration: 1.3, phase: 4.8, scale: 0.56, arcHeight: 1.15, arcLength: 2.0, tint: '#b8ec8a' },
  { x: 7.4, z: -27.5, heading: -1.1, period: 8.8, jumpDuration: 1.4, phase: 2.6, scale: 0.60, arcHeight: 1.3, arcLength: 2.3, tint: '#7fd1ae' },
  { x: -2.8, z: -35.5, heading: 1.4, period: 10.2, jumpDuration: 1.3, phase: 6.9, scale: 0.55, arcHeight: 1.15, arcLength: 2.0, tint: '#c6f277' },
  { x: -7.4, z: -46.5, heading: 0.8, period: 9.0, jumpDuration: 1.35, phase: 3.9, scale: 0.60, arcHeight: 1.25, arcLength: 2.2, tint: '#8ad8b8' },
  { x: 7.0, z: -62.5, heading: -1.8, period: 8.6, jumpDuration: 1.3, phase: 5.5, scale: 0.56, arcHeight: 1.2, arcLength: 2.1, tint: '#b8ec8a' },
];

interface RouteSceneProps {
  progressRef: React.MutableRefObject<number>;
  isVisible: boolean;
  onProject?: (
    checkpoints: ProjectedPoint[],
    traveler: ProjectedPoint,
    smoothProgress: number
  ) => void;
}

function RouteScene({ progressRef, isVisible, onProject }: RouteSceneProps) {
  const { camera, size } = useThree();

  const curve = useMemo(() => buildWindingCurve(), []);
  const checkpointPositions = useMemo(
    () => CHECKPOINT_US.map((u) => curve.getPointAt(u)),
    [curve]
  );
  // Moor each lifebuoy neatly alongside the sailing lane (outer side of each bend) so the sailboat glides right past without clipping
  const buoyPositions = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    return CHECKPOINT_US.map((u, idx) => {
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      // Place minimalist miniature lifebuoy neatly beside each bend
      const sideSign = idx % 2 === 0 ? -1 : 1;
      return pt.clone().addScaledVector(right, sideSign * 1.15);
    });
  }, [curve]);

  // Geometries & materials (disposed cleanly on unmount)
  const resources = useMemo(() => {
    const seaGeo = new THREE.PlaneGeometry(190, 210, 1, 1);
    const seaMat = new THREE.ShaderMaterial({
      vertexShader: SEA_VERTEX_SHADER,
      fragmentShader: SEA_FRAGMENT_SHADER,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uCamPos: { value: new THREE.Vector3(2.9, 9.2, 11.5) },
        uTravelPos: { value: new THREE.Vector3(-4, 0, -5) },
        uCP0: { value: new THREE.Vector2(buoyPositions[0].x, buoyPositions[0].z) },
        uCP1: { value: new THREE.Vector2(buoyPositions[1].x, buoyPositions[1].z) },
        uCP2: { value: new THREE.Vector2(buoyPositions[2].x, buoyPositions[2].z) },
        uCP3: { value: new THREE.Vector2(buoyPositions[3].x, buoyPositions[3].z) },
      },
    });

    const tubeGeo = new THREE.TubeGeometry(curve, 280, 0.095, 12, false);
    const tubeMat = new THREE.ShaderMaterial({
      vertexShader: ROAD_VERTEX_SHADER,
      fragmentShader: ROAD_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uProgress: { value: CHECKPOINT_US[0] },
        uTime: { value: 0 },
      },
    });

    const reflectionRibbonGeo = buildGroundRibbonGeometry(curve, 260, 1.25, WATER_Y + 0.02);
    const reflectionRibbonMat = new THREE.ShaderMaterial({
      vertexShader: ROAD_VERTEX_SHADER,
      fragmentShader: ROAD_REFLECTION_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uProgress: { value: CHECKPOINT_US[0] },
        uTime: { value: 0 },
      },
    });

    // Boat geometries
    const hullGeo = buildBoatHullGeometry();
    const deckGeo = new THREE.BoxGeometry(0.62, 0.12, 1.45);
    const cabinGeo = new THREE.BoxGeometry(0.46, 0.24, 0.62);
    const mastGeo = new THREE.CylinderGeometry(0.032, 0.044, 2.25, 10);
    const boomGeo = new THREE.CylinderGeometry(0.02, 0.024, 1.15, 8);
    const mainSailGeo = buildSailGeometry(1.12, 1.85, 0.24);
    const jibSailGeo = buildSailGeometry(0.68, 1.38, 0.14);
    const lanternGeo = new THREE.SphereGeometry(0.11, 14, 14);
    const pennantGeo = new THREE.ConeGeometry(0.12, 0.42, 3);
    const shadowDiscGeo = new THREE.CircleGeometry(1.18, 32);
    const lilyPadGeo = new THREE.CircleGeometry(0.42, 22, 0.25, Math.PI * 1.85);
    const splashRingGeo = new THREE.RingGeometry(0.22, 0.34, 28);

    // Lifebuoy (flotador) geometries
    const buoyTorusGeo = new THREE.TorusGeometry(0.95, 0.25, 18, 44);
    const buoyStripeGeo = new THREE.TorusGeometry(0.95, 0.262, 14, 12, Math.PI * 0.2);
    const buoyRopeGeo = new THREE.TorusGeometry(1.24, 0.026, 8, 40);
    const buoyBeaconGeo = new THREE.SphereGeometry(0.16, 16, 16);

    // Marine life geometries (kelp fronds, coastal stones, swimming fish)
    const kelpGeo = buildKelpLeafGeometry();
    const rockGeo = new THREE.DodecahedronGeometry(0.85, 1);
    const fishGeo = buildFishGeometry();

    // Shared materials (richer maritime contrast: warm teak deck, ivory sails, soft water contact shadows)
    const hullMat = new THREE.MeshStandardMaterial({
      color: '#1b2c25',
      roughness: 0.42,
      metalness: 0.18,
    });
    const deckMat = new THREE.MeshStandardMaterial({
      color: '#8f6b47',
      roughness: 0.58,
      metalness: 0.06,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      color: '#040806',
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    const lilyPadMat = new THREE.MeshStandardMaterial({
      color: '#316244',
      emissive: '#183623',
      emissiveIntensity: 0.28,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const trimLimeMat = new THREE.MeshStandardMaterial({
      color: '#c6f277',
      emissive: '#6a8f34',
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    const mastMat = new THREE.MeshStandardMaterial({
      color: '#d8decb',
      roughness: 0.5,
      metalness: 0.2,
    });
    const sailMat = new THREE.MeshStandardMaterial({
      color: '#f0f3e8',
      emissive: '#a6cc68',
      emissiveIntensity: 0.18,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const jibMat = new THREE.MeshStandardMaterial({
      color: '#d9f0a3',
      emissive: '#89ba46',
      emissiveIntensity: 0.24,
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    const lanternMat = new THREE.MeshBasicMaterial({ color: '#f3ffca' });

    const buoyBodyMat = new THREE.MeshStandardMaterial({
      color: '#e8eee0',
      roughness: 0.42,
      metalness: 0.06,
    });
    const buoyRopeMat = new THREE.MeshStandardMaterial({
      color: '#7c8c72',
      roughness: 0.8,
    });
    const buoyStripeMats = [0, 1, 2, 3].map(
      () =>
        new THREE.MeshStandardMaterial({
          color: '#c6f277',
          emissive: '#86ba3b',
          emissiveIntensity: 0.4,
          roughness: 0.35,
        })
    );

    const kelpMatDark = new THREE.MeshStandardMaterial({
      color: '#214532',
      emissive: '#10291c',
      emissiveIntensity: 0.35,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const kelpMatAccent = new THREE.MeshStandardMaterial({
      color: '#4f8550',
      emissive: '#356634',
      emissiveIntensity: 0.3,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const rockMat = new THREE.MeshStandardMaterial({
      color: '#19241e',
      roughness: 0.85,
      metalness: 0.08,
    });

    return {
      seaGeo,
      seaMat,
      tubeGeo,
      tubeMat,
      reflectionRibbonGeo,
      reflectionRibbonMat,
      hullGeo,
      deckGeo,
      cabinGeo,
      mastGeo,
      boomGeo,
      mainSailGeo,
      jibSailGeo,
      lanternGeo,
      pennantGeo,
      shadowDiscGeo,
      lilyPadGeo,
      splashRingGeo,
      buoyTorusGeo,
      buoyStripeGeo,
      buoyRopeGeo,
      buoyBeaconGeo,
      kelpGeo,
      rockGeo,
      fishGeo,
      hullMat,
      deckMat,
      shadowMat,
      lilyPadMat,
      trimLimeMat,
      mastMat,
      sailMat,
      jibMat,
      lanternMat,
      buoyBodyMat,
      buoyRopeMat,
      buoyStripeMats,
      kelpMatDark,
      kelpMatAccent,
      rockMat,
    };
  }, [curve, buoyPositions]);

  useEffect(() => {
    return () => {
      Object.values(resources).forEach((res) => {
        if (Array.isArray(res)) {
          res.forEach((m) => m.dispose());
        } else if ('dispose' in res && typeof res.dispose === 'function') {
          res.dispose();
        }
      });
    };
  }, [resources]);

  // Refs for animated objects (Zero React state in useFrame)
  const boatGroupRef = useRef<THREE.Group>(null);
  const boatSailRef = useRef<THREE.Group>(null);
  const buoyGroupRefs = useRef<Array<THREE.Group | null>>([null, null, null, null]);
  const buoyBeaconRefs = useRef<Array<THREE.Mesh | null>>([null, null, null, null]);
  const plantGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const fishRefs = useRef<Array<THREE.Mesh | null>>([]);
  const splashRingRefs = useRef<Array<THREE.Mesh | null>>([]);

  // Zero-GC pre-allocated working vectors & damped state
  const stateRef = useRef({
    smoothProgress: 0,
    boatYaw: Math.PI,
    travelPt: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    lookAheadPt: new THREE.Vector3(),
    camTargetPos: new THREE.Vector3(),
    camLookPos: new THREE.Vector3(),
    projVec: new THREE.Vector3(),
    projectedCPs: [
      { x: 0, y: 0, visible: false, depth: 0 },
      { x: 0, y: 0, visible: false, depth: 0 },
      { x: 0, y: 0, visible: false, depth: 0 },
      { x: 0, y: 0, visible: false, depth: 0 },
    ] as ProjectedPoint[],
    projectedTraveler: { x: 0, y: 0, visible: false, depth: 0 } as ProjectedPoint,
  });

  // Cosine framing pan: keeps entire waterway & moored lifebuoys cleanly clear of alternating side cards
  const computeSideOffset = (progress: number) => Math.cos(progress * 3 * Math.PI) * 3.55;

  useEffect(() => {
    const s = stateRef.current;
    const u0 = CHECKPOINT_US[0];
    curve.getPointAt(u0, s.travelPt);
    curve.getTangentAt(u0, s.tangent).normalize();
    s.boatYaw = Math.atan2(s.tangent.x, s.tangent.z);

    const sideOffset = computeSideOffset(0);
    camera.position.set(sideOffset, 9.2, s.travelPt.z + 16.5);
    camera.lookAt(sideOffset * 0.78, 0.1, s.travelPt.z - 13.5);
  }, [camera, curve]);

  useFrame((rootState, delta) => {
    if (!isVisible) return;

    const dt = Math.min(delta, 0.05);
    const s = stateRef.current;
    const elapsed = rootState.clock.elapsedTime;

    // Frame-rate-independent exponential damping along the winding sea curve
    const targetProgress = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const dampFactor = 1 - Math.exp(-7.2 * dt);
    const prevProgress = s.smoothProgress;
    s.smoothProgress += (targetProgress - s.smoothProgress) * dampFactor;
    const travelVelocity = (s.smoothProgress - prevProgress) / Math.max(dt, 0.001);

    const u = THREE.MathUtils.lerp(CHECKPOINT_US[0], CHECKPOINT_US[3], s.smoothProgress);
    curve.getPointAt(u, s.travelPt);
    curve.getTangentAt(u, s.tangent).normalize();
    curve.getPointAt(Math.min(0.99, u + 0.18), s.lookAheadPt);

    // Update sea & winding path shaders
    resources.seaMat.uniforms.uTime.value = elapsed;
    resources.seaMat.uniforms.uTravelPos.value.copy(s.travelPt);
    resources.tubeMat.uniforms.uProgress.value = u;
    resources.tubeMat.uniforms.uTime.value = elapsed;
    resources.reflectionRibbonMat.uniforms.uProgress.value = u;
    resources.reflectionRibbonMat.uniforms.uTime.value = elapsed;

    // Elevated 3/4 aerial camera panning smoothly opposite to the active side card
    const sideOffset = computeSideOffset(s.smoothProgress);
    s.camTargetPos.set(sideOffset, 9.2, s.travelPt.z + 16.5);
    const camDamp = 1 - Math.exp(-5.4 * dt);
    camera.position.lerp(s.camTargetPos, camDamp);

    s.camLookPos.set(
      THREE.MathUtils.lerp(sideOffset * 0.82, s.lookAheadPt.x * 0.12 + sideOffset * 0.74, 0.4),
      0.1,
      s.travelPt.z - 13.5
    );
    camera.lookAt(s.camLookPos);
    camera.updateMatrixWorld();

    resources.seaMat.uniforms.uCamPos.value.copy(camera.position);

    // Steer & animate the sailboat along the winding sea curve
    if (boatGroupRef.current) {
      const targetYaw = Math.atan2(s.tangent.x, s.tangent.z);
      // Shortest angular difference so the boat turns naturally through S-bends
      let yawDiff = targetYaw - s.boatYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      s.boatYaw += yawDiff * (1 - Math.exp(-8.5 * dt));

      const bob = Math.sin(elapsed * 2.5) * 0.06;
      const roll = Math.sin(elapsed * 1.9) * 0.065 - yawDiff * 0.25;
      const pitch = Math.cos(elapsed * 2.2) * 0.045 - THREE.MathUtils.clamp(travelVelocity * 0.08, -0.09, 0.09);

      boatGroupRef.current.position.set(s.travelPt.x, 0.06 + bob, s.travelPt.z);
      boatGroupRef.current.rotation.set(pitch, s.boatYaw, roll);
    }

    // Gentle wind billow on the sails
    if (boatSailRef.current) {
      boatSailRef.current.rotation.y = Math.sin(elapsed * 1.7) * 0.08;
    }

    // Bob & glow the 4 floating lifebuoy checkpoints on the waves
    for (let i = 0; i < 4; i++) {
      const cpU = CHECKPOINT_US[i];
      const distU = Math.abs(u - cpU);
      const isReached = u >= cpU - 0.02;
      const proximity = Math.max(0, 1 - distU / 0.14);

      const buoy = buoyGroupRefs.current[i];
      if (buoy) {
        const buoyBob = Math.sin(elapsed * 1.9 + i * 1.55) * 0.04;
        buoy.position.y = 0.06 + buoyBob;
        buoy.rotation.x = Math.cos(elapsed * 1.4 + i) * 0.055;
        buoy.rotation.z = Math.sin(elapsed * 1.6 + i * 1.2) * 0.055;
        buoy.rotation.y = elapsed * 0.16 * (i % 2 === 0 ? 1 : -1);
        const sScale = 0.64 * (1 + proximity * 0.14);
        buoy.scale.set(sScale, sScale, sScale);
      }

      const stripeMat = resources.buoyStripeMats[i];
      if (stripeMat) {
        stripeMat.emissiveIntensity = 0.22 + (isReached ? 0.35 : 0) + proximity * 0.55;
      }

      const beacon = buoyBeaconRefs.current[i];
      if (beacon) {
        const pulse = 0.85 + proximity * 0.5 + Math.sin(elapsed * 3.0 + i) * 0.12;
        beacon.scale.setScalar(pulse);
      }
    }

    // Sway coastal kelp / sea-plant clusters gently in the current
    for (let i = 0; i < PLANT_CLUSTERS.length; i++) {
      const plant = plantGroupRefs.current[i];
      if (!plant) continue;
      const spec = PLANT_CLUSTERS[i];
      plant.rotation.z = Math.sin(elapsed * 1.25 + spec.phase) * 0.09;
      plant.rotation.x = Math.cos(elapsed * 1.05 + spec.phase * 1.3) * 0.06;
    }

    // Occasional graceful parabolic fish leaps (hidden underwater most of the time for pure minimalism)
    for (let i = 0; i < FISH_SPECS.length; i++) {
      const fish = fishRefs.current[i];
      const splash = splashRingRefs.current[i];
      if (!fish) continue;
      const f = FISH_SPECS[i];
      const cycle = (elapsed + f.phase) % f.period;

      if (cycle <= f.jumpDuration) {
        const p = cycle / f.jumpDuration; // 0 (breach) -> 0.5 (apex) -> 1 (dive back under)
        const along = (p - 0.5) * f.arcLength;
        const fx = f.x + Math.sin(f.heading) * along;
        const fz = f.z + Math.cos(f.heading) * along;
        const fy = -0.28 + Math.sin(p * Math.PI) * f.arcHeight;
        // Nose tilts up while rising and dives cleanly downward on descent
        const pitch = -Math.cos(p * Math.PI) * 0.92;
        const tailWiggle = Math.sin(elapsed * 16.0 + f.phase) * 0.08;

        fish.visible = true;
        fish.position.set(fx, fy, fz);
        fish.rotation.set(pitch, f.heading + tailWiggle, 0);
      } else {
        fish.visible = false;
      }

      // Subtle expanding water ripple ring on entry/breach that fades gently away
      if (splash) {
        const splashWindow = f.jumpDuration + 1.1;
        if (cycle <= splashWindow) {
          const sp = cycle <= f.jumpDuration * 0.5
            ? cycle / (f.jumpDuration * 0.5)
            : Math.max(0, (cycle - f.jumpDuration * 0.85) / 1.25);
          const isDive = cycle > f.jumpDuration * 0.85;
          const anchorOffset = isDive ? f.arcLength * 0.5 : -f.arcLength * 0.5;
          const sx = f.x + Math.sin(f.heading) * anchorOffset;
          const sz = f.z + Math.cos(f.heading) * anchorOffset;
          const mat = splash.material as THREE.MeshBasicMaterial;
          if (sp > 0 && sp < 1) {
            splash.visible = true;
            splash.position.set(sx, 0.03, sz);
            const rScale = 0.6 + sp * 2.2;
            splash.scale.set(rScale, rScale, 1);
            mat.opacity = (1 - sp) * 0.42;
          } else {
            splash.visible = false;
          }
        } else {
          splash.visible = false;
        }
      }
    }

    // Project 3D lifebuoy checkpoints & pass smoothProgress to drive silky side-card transitions
    if (onProject) {
      for (let i = 0; i < 4; i++) {
        const cp = buoyPositions[i];
        s.projVec.set(cp.x, 0.36, cp.z);
        s.projVec.project(camera);
        const inFront = s.projVec.z < 1 && s.projVec.z > -1;
        const sx = (s.projVec.x * 0.5 + 0.5) * size.width;
        const sy = (-s.projVec.y * 0.5 + 0.5) * size.height;
        const target = s.projectedCPs[i];
        target.x = sx;
        target.y = sy;
        target.visible =
          inFront && sx > 20 && sx < size.width - 20 && sy > size.height * 0.16 && sy < size.height * 0.9;
        target.depth = s.projVec.z;
      }

      s.projVec.set(s.travelPt.x, 0.55, s.travelPt.z);
      s.projVec.project(camera);
      s.projectedTraveler.x = (s.projVec.x * 0.5 + 0.5) * size.width;
      s.projectedTraveler.y = (-s.projVec.y * 0.5 + 0.5) * size.height;
      s.projectedTraveler.visible = s.projVec.z < 1 && s.projVec.z > -1;
      s.projectedTraveler.depth = s.projVec.z;

      onProject(s.projectedCPs, s.projectedTraveler, s.smoothProgress);
    }
  });

  return (
    <>
      <color attach="background" args={[ROUTE_BG_HEX]} />
      <fogExp2 attach="fog" args={[ROUTE_BG_HEX, 0.011]} />

      {/* Clean maritime 3-point lighting so the sailboat, lifebuoys, fish & plants have rich depth */}
      <ambientLight intensity={0.72} color="#c8d8cc" />
      <hemisphereLight args={['#d9f0c2', '#122019', 0.85]} />
      <directionalLight position={[14, 24, 18]} intensity={1.35} color="#f5f8eb" />
      <directionalLight position={[-16, 10, -28]} intensity={0.75} color="#9be082" />

      {/* Calm nocturnal sea surface */}
      <mesh
        geometry={resources.seaGeo}
        material={resources.seaMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, WATER_Y, -34]}
      />

      {/* Shimmering liquid reflection ribbon under the sea route */}
      <mesh geometry={resources.reflectionRibbonGeo} material={resources.reflectionRibbonMat} />

      {/* Continuous sleek luminous sea path */}
      <mesh geometry={resources.tubeGeo} material={resources.tubeMat} />

      {/* 4 Floating Lifebuoys (Flotadores) moored alongside each bend of the sea route */}
      {buoyPositions.map((pos, idx) => (
        <group
          key={idx}
          ref={(el) => {
            buoyGroupRefs.current[idx] = el;
          }}
          position={[pos.x, 0.08, pos.z]}
        >
          {/* Subtle water contact shadow right beneath the floating lifebuoy */}
          <mesh
            geometry={resources.shadowDiscGeo}
            material={resources.shadowMat}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0.12, -0.055, -0.1]}
          />

          {/* Main ivory lifebuoy ring lying flat on the water */}
          <mesh
            geometry={resources.buoyTorusGeo}
            material={resources.buoyBodyMat}
            rotation={[Math.PI / 2, 0, 0]}
          />

          {/* 4 Iconic nautical acid-lime lifebuoy stripes at 0°, 90°, 180°, 270° */}
          {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((rot, sIdx) => (
            <mesh
              key={sIdx}
              geometry={resources.buoyStripeGeo}
              material={resources.buoyStripeMats[idx]}
              rotation={[Math.PI / 2, 0, rot - Math.PI * 0.1]}
            />
          ))}

          {/* Outer grab-rope loop around the lifebuoy */}
          <mesh
            geometry={resources.buoyRopeGeo}
            material={resources.buoyRopeMat}
            rotation={[Math.PI / 2, 0, 0]}
          />

          {/* Subtle glowing buoy lantern core floating at center */}
          <mesh
            ref={(el) => {
              buoyBeaconRefs.current[idx] = el;
            }}
            geometry={resources.buoyBeaconGeo}
            material={resources.lanternMat}
            position={[0, 0.18, 0]}
          />
        </group>
      ))}

      {/* Sculpted Minimalist Miniature Sailboat (Barco) sailing smoothly along the winding path */}
      <group
        ref={boatGroupRef}
        position={[checkpointPositions[0].x, 0.06, checkpointPositions[0].z]}
        scale={0.62}
      >
        {/* Subtle contact shadow on the water beneath the boat hull */}
        <mesh
          geometry={resources.shadowDiscGeo}
          material={resources.shadowMat}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0.14, -0.03, -0.08]}
          scale={[0.85, 1.38, 1]}
        />

        {/* Tapered dark hull */}
        <mesh geometry={resources.hullGeo} material={resources.hullMat} />

        {/* Subtle acid-lime waterline trim ring */}
        <mesh
          geometry={resources.deckGeo}
          material={resources.trimLimeMat}
          position={[0, 0.42, -0.05]}
          scale={[1.05, 0.35, 1.05]}
        />

        {/* Deck & tiny cabin */}
        <mesh geometry={resources.deckGeo} material={resources.deckMat} position={[0, 0.44, -0.08]} />
        <mesh geometry={resources.cabinGeo} material={resources.hullMat} position={[0, 0.58, -0.32]} />

        {/* Mast & billowing sails */}
        <group ref={boatSailRef} position={[0, 0.45, 0.05]}>
          <mesh geometry={resources.mastGeo} material={resources.mastMat} position={[0, 1.12, 0]} />
          <mesh
            geometry={resources.boomGeo}
            material={resources.mastMat}
            rotation={[Math.PI / 2, 0, 0]}
            position={[0, 0.35, -0.56]}
          />
          {/* Main ivory sail */}
          <mesh
            geometry={resources.mainSailGeo}
            material={resources.sailMat}
            position={[0, 0.34, -0.04]}
          />
          {/* Fore lime-tinted jib sail */}
          <mesh
            geometry={resources.jibSailGeo}
            material={resources.jibMat}
            rotation={[0, Math.PI, 0]}
            position={[0, 0.38, 0.06]}
          />
          {/* Masthead acid-lime pennant flag */}
          <mesh
            geometry={resources.pennantGeo}
            material={resources.trimLimeMat}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 2.22, -0.22]}
          />
        </group>

        {/* Warm bow lantern */}
        <mesh geometry={resources.lanternGeo} material={resources.lanternMat} position={[0, 0.56, 1.12]} />
      </group>

      {/* Ambient Marine Flora & Coastal Rocks framing the outer lagoon pockets */}
      {PLANT_CLUSTERS.map((cluster, cIdx) => (
        <group key={`flora-${cIdx}`} position={[cluster.x, 0, cluster.z]} scale={cluster.scale}>
          {cluster.hasRock && (
            <>
              <mesh
                geometry={resources.rockGeo}
                material={resources.rockMat}
                position={[0.35, -0.18, -0.25]}
                scale={[1.15, 0.42, 0.95]}
                rotation={[0.2, cluster.phase, 0.1]}
              />
              <mesh
                geometry={resources.lilyPadGeo}
                material={resources.lilyPadMat}
                rotation={[-Math.PI / 2, 0, cluster.phase]}
                position={[-0.72, 0.035, 0.48]}
              />
            </>
          )}
          <group
            ref={(el) => {
              plantGroupRefs.current[cIdx] = el;
            }}
          >
            {Array.from({ length: cluster.blades }).map((_, bIdx) => {
              const angle = (bIdx / cluster.blades) * Math.PI * 2 + cluster.phase;
              const radius = 0.25 + (bIdx % 2) * 0.22;
              const hScale = 0.72 + (bIdx % 3) * 0.24;
              return (
                <mesh
                  key={bIdx}
                  geometry={resources.kelpGeo}
                  material={bIdx % 2 === 0 ? resources.kelpMatDark : resources.kelpMatAccent}
                  position={[Math.cos(angle) * radius, -0.45, Math.sin(angle) * radius]}
                  rotation={[0.12, angle, 0.08]}
                  scale={[1, hScale, 1]}
                />
              );
            })}
          </group>
        </group>
      ))}

      {/* Occasional Leaping Fish & Subtle Water Splash Ripples */}
      {FISH_SPECS.map((fish, fIdx) => (
        <group key={`fish-${fIdx}`}>
          <mesh
            ref={(el) => {
              fishRefs.current[fIdx] = el;
            }}
            geometry={resources.fishGeo}
            position={[fish.x, -0.4, fish.z]}
            scale={fish.scale}
            visible={false}
          >
            <meshStandardMaterial
              color={fish.tint}
              emissive={fish.tint}
              emissiveIntensity={0.45}
              roughness={0.32}
            />
          </mesh>
          <mesh
            ref={(el) => {
              splashRingRefs.current[fIdx] = el;
            }}
            geometry={resources.splashRingGeo}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[fish.x, 0.03, fish.z]}
            visible={false}
          >
            <meshBasicMaterial
              color="#c6f277"
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </>
  );
}

export function ApproachRoute3D({ progressRef, isVisible, onProject }: ApproachRoute3DProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-0">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 42, near: 0.2, far: 160, position: [2.9, 9.2, 11.5] }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        frameloop={isVisible ? 'always' : 'demand'}
      >
        <RouteScene progressRef={progressRef} isVisible={isVisible} onProject={onProject} />
      </Canvas>
    </div>
  );
}
