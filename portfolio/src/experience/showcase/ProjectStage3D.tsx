import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  OrbitControls,
  RoundedBox,
} from '@react-three/drei';
import * as THREE from 'three';
import type { ProjectItem } from '../../data/portfolioData';
import { isMobileViewport, prefersReducedMotion } from '../../utils/device';

interface ProjectStage3DProps {
  project: ProjectItem;
}

interface SculptureProps {
  accent: string;
  reducedMotion: boolean;
}

/* ============================================================================
 * 01. GYMFLOW AI — Sculpted Olympic Dumbbell + Kinetic Progress Rings
 * ========================================================================== */
function GymFlowSculpture({ accent, reducedMotion }: SculptureProps) {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const dumbbellRef = useRef<THREE.Group>(null);

  useFrame((state, rawDelta) => {
    if (reducedMotion) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    if (ring1Ref.current) ring1Ref.current.rotation.z += dt * 0.45;
    if (ring2Ref.current) ring2Ref.current.rotation.z -= dt * 0.3;
    if (dumbbellRef.current) dumbbellRef.current.rotation.y = Math.sin(t * 0.6) * 0.25;
  });

  const plates = [
    { x: -0.95, r: 0.72, w: 0.16 },
    { x: -1.16, r: 0.58, w: 0.14 },
    { x: -1.33, r: 0.44, w: 0.11 },
    { x: 0.95, r: 0.72, w: 0.16 },
    { x: 1.16, r: 0.58, w: 0.14 },
    { x: 1.33, r: 0.44, w: 0.11 },
  ];

  return (
    <group>
      {/* Angled Olympic Dumbbell */}
      <group ref={dumbbellRef} rotation={[0.18, 0.35, 0.32]}>
        {/* Machined Titanium Grip Bar */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 3.1, 28]} />
          <meshStandardMaterial color="#2b312a" metalness={0.92} roughness={0.22} />
        </mesh>

        {/* Center Knurled Grip Sleeve */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.125, 0.125, 1.32, 28]} />
          <meshStandardMaterial color="#181c17" metalness={0.8} roughness={0.55} />
        </mesh>

        {/* End Collars */}
        {[-1.46, 1.46].map((x, idx) => (
          <mesh key={idx} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.14, 0.14, 0.08, 20]} />
            <meshStandardMaterial
              color={accent}
              emissive={accent}
              emissiveIntensity={0.65}
              metalness={0.6}
              roughness={0.25}
            />
          </mesh>
        ))}

        {/* Stacked Octagonal/Machined Weight Plates + Glowing Trim */}
        {plates.map((p, i) => (
          <group key={i} position={[p.x, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[p.r, p.r, p.w, 8]} />
              <meshStandardMaterial color="#141813" metalness={0.86} roughness={0.28} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[p.r * 0.78, 0.014, 12, 8]} />
              <meshStandardMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={i === 0 || i === 3 ? 0.85 : 0.35}
                metalness={0.5}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Orbiting Progress Arc Rings */}
      <mesh ref={ring1Ref} rotation={[Math.PI * 0.38, 0.25, 0]}>
        <torusGeometry args={[1.95, 0.022, 16, 96, Math.PI * 1.45]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={0.9}
          metalness={0.4}
          roughness={0.2}
        />
      </mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI * 0.32, -0.35, 0.4]}>
        <torusGeometry args={[2.22, 0.012, 12, 96]} />
        <meshStandardMaterial color="#273124" metalness={0.88} roughness={0.25} />
      </mesh>
    </group>
  );
}

/* ============================================================================
 * 02. FASTPLAY — Sculpted Geometric Football + Architectural Pitch & Goal Arc
 * ========================================================================== */
function FastPlaySculpture({ accent, reducedMotion }: SculptureProps) {
  const ballRef = useRef<THREE.Group>(null);
  const pulseBallRef = useRef<THREE.Mesh>(null);

  const shotCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.3, -0.68, 0.6),
        new THREE.Vector3(-0.35, 0.08, 0.25),
        new THREE.Vector3(0.65, -0.18, -0.15),
        new THREE.Vector3(1.55, -0.52, -0.05),
      ]),
    []
  );

  const shotGeo = useMemo(() => new THREE.TubeGeometry(shotCurve, 48, 0.018, 8, false), [shotCurve]);

  useEffect(() => () => shotGeo.dispose(), [shotGeo]);

  useFrame((state, rawDelta) => {
    if (reducedMotion) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    if (ballRef.current) {
      ballRef.current.rotation.y += dt * 0.55;
      ballRef.current.rotation.x += dt * 0.22;
      ballRef.current.position.y = 0.38 + Math.sin(t * 1.8) * 0.1;
    }
    if (pulseBallRef.current) {
      const u = (t * 0.38) % 1;
      shotCurve.getPointAt(u, pulseBallRef.current.position);
    }
  });

  return (
    <group>
      {/* Floating Sculpted Football (machined dark panels + elevated seam cage + inner core glow) */}
      <group ref={ballRef} position={[0, 0.56, 0]}>
        <mesh>
          <icosahedronGeometry args={[0.66, 2]} />
          <meshStandardMaterial color="#18201b" metalness={0.72} roughness={0.22} />
        </mesh>
        <mesh scale={1.03}>
          <dodecahedronGeometry args={[0.66, 0]} />
          <meshStandardMaterial
            color="#0e1410"
            metalness={0.85}
            roughness={0.32}
            flatShading
          />
        </mesh>
        <mesh scale={1.045}>
          <icosahedronGeometry args={[0.66, 1]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={0.95}
            wireframe
          />
        </mesh>
      </group>

      {/* Architectural Miniature Stadium Pitch with Tiered Rim, Turf Inset & Corner Floodlights */}
      <group position={[0, -0.78, 0]}>
        {/* Outer Dark Brushed-Metal Stadium Base */}
        <RoundedBox args={[3.85, 0.22, 2.58]} radius={0.07} smoothness={4} position={[0, -0.05, 0]}>
          <meshStandardMaterial color="#111512" metalness={0.85} roughness={0.26} />
        </RoundedBox>

        {/* Raised Emerald Architectural Turf Deck */}
        <RoundedBox args={[3.48, 0.08, 2.22]} radius={0.03} smoothness={3} position={[0, 0.06, 0]}>
          <meshStandardMaterial color="#142d1e" metalness={0.22} roughness={0.58} />
        </RoundedBox>

        {/* Subtle Alternating Mowed Pitch Stripes */}
        {[-1.2, -0.6, 0, 0.6, 1.2].map((sx, idx) => (
          <mesh key={idx} position={[sx, 0.102, 0]}>
            <boxGeometry args={[0.3, 0.004, 2.12]} />
            <meshStandardMaterial color="#1a3b27" metalness={0.18} roughness={0.55} />
          </mesh>
        ))}

        {/* Raised Architectural Side Stands (Bleacher Tiers) */}
        {[-1.22, 1.22].map((sz, i) => (
          <RoundedBox key={i} args={[3.1, 0.18, 0.16]} radius={0.03} position={[0, 0.14, sz]}>
            <meshStandardMaterial color="#1a211c" metalness={0.82} roughness={0.28} />
          </RoundedBox>
        ))}

        {/* 4 Corner Stadium Floodlight Pylons */}
        {[
          [-1.78, -1.14],
          [1.78, -1.14],
          [-1.78, 1.14],
          [1.78, 1.14],
        ].map(([lx, lz], idx) => (
          <group key={idx} position={[lx, 0.42, lz]}>
            <mesh>
              <cylinderGeometry args={[0.022, 0.034, 0.72, 10]} />
              <meshStandardMaterial color="#252e28" metalness={0.88} roughness={0.24} />
            </mesh>
            <RoundedBox args={[0.16, 0.08, 0.08]} radius={0.02} position={[0, 0.36, 0]}>
              <meshStandardMaterial
                color="#fff6e0"
                emissive={accent}
                emissiveIntensity={1.25}
              />
            </RoundedBox>
          </group>
        ))}

        {/* Pitch Center Circle & Halfway Line */}
        <mesh position={[0, 0.106, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.36, 0.4, 48]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0, 0.106, 0]}>
          <boxGeometry args={[0.028, 0.008, 2.08]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
        </mesh>

        {/* Pitch Perimeter & Penalty Boxes */}
        <mesh position={[0, 0.106, 1.02]}>
          <boxGeometry args={[3.32, 0.008, 0.024]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[0, 0.106, -1.02]}>
          <boxGeometry args={[3.32, 0.008, 0.024]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.45} />
        </mesh>

        {/* 3D Extruded Goals with Back Depth Stanchions */}
        {[-1.58, 1.58].map((gx, i) => {
          const dir = gx < 0 ? -1 : 1;
          return (
            <group key={i} position={[gx, 0.28, 0]}>
              <mesh position={[0, 0, -0.36]}>
                <cylinderGeometry args={[0.024, 0.024, 0.44, 12]} />
                <meshStandardMaterial color="#e8f0e4" metalness={0.85} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0, 0.36]}>
                <cylinderGeometry args={[0.024, 0.024, 0.44, 12]} />
                <meshStandardMaterial color="#e8f0e4" metalness={0.85} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.024, 0.024, 0.74, 12]} />
                <meshStandardMaterial color="#e8f0e4" metalness={0.85} roughness={0.18} />
              </mesh>
              {/* Back Net Volume Block */}
              <RoundedBox
                args={[0.24, 0.38, 0.7]}
                radius={0.02}
                position={[dir * 0.12, 0, 0]}
              >
                <meshStandardMaterial
                  color="#1d2b22"
                  transparent
                  opacity={0.38}
                  metalness={0.4}
                  roughness={0.4}
                />
              </RoundedBox>
            </group>
          );
        })}

        {/* Tactical Player Pieces */}
        {[
          [-1.08, 0.2, 0.52],
          [-0.52, 0.2, -0.44],
          [0.44, 0.2, 0.58],
          [1.04, 0.2, -0.38],
        ].map(([x, y, z], idx) => (
          <group key={idx} position={[x, y, z]}>
            <mesh>
              <cylinderGeometry args={[0.08, 0.105, 0.16, 18]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? accent : '#2f3c33'}
                emissive={idx % 2 === 0 ? accent : '#000000'}
                emissiveIntensity={idx % 2 === 0 ? 0.5 : 0}
                metalness={0.65}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0, 0.13, 0]}>
              <sphereGeometry args={[0.065, 16, 16]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#f0f5ec' : '#586b5e'}
                metalness={0.5}
                roughness={0.25}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Luminous Shot Trajectory Arc + Animated Ball Pulse */}
      <mesh geometry={shotGeo}>
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.8} />
      </mesh>
      <mesh ref={pulseBallRef}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.45} />
      </mesh>
    </group>
  );
}

/* ============================================================================
 * 03. RESERVAGYM — Interlocking Automation Gears + Live Traveling Data Packets
 * ========================================================================== */
function GearWheel({
  radius,
  teeth,
  thickness,
  accent,
  highlight = false,
}: {
  radius: number;
  teeth: number;
  thickness: number;
  accent: string;
  highlight?: boolean;
}) {
  const angles = useMemo(
    () => Array.from({ length: teeth }, (_, i) => (i / teeth) * Math.PI * 2),
    [teeth]
  );

  return (
    <group>
      {/* Outer Machined Gear Rim */}
      <mesh>
        <torusGeometry args={[radius * 0.82, radius * 0.16, 14, 40]} />
        <meshStandardMaterial color="#171d16" metalness={0.88} roughness={0.24} />
      </mesh>
      {/* Inner Hub */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.32, radius * 0.32, thickness * 1.4, 24]} />
        <meshStandardMaterial
          color={highlight ? accent : '#222a20'}
          emissive={highlight ? accent : '#000000'}
          emissiveIntensity={highlight ? 0.55 : 0}
          metalness={0.8}
          roughness={0.25}
        />
      </mesh>
      {/* 4 Spokes */}
      {[0, Math.PI / 2].map((rot, idx) => (
        <mesh key={idx} rotation={[0, 0, rot]}>
          <boxGeometry args={[radius * 1.55, radius * 0.14, thickness * 0.85]} />
          <meshStandardMaterial color="#1b221a" metalness={0.85} roughness={0.28} />
        </mesh>
      ))}
      {/* Procedural Gear Teeth */}
      {angles.map((a, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(a) * radius, Math.sin(a) * radius, 0]}
          rotation={[0, 0, a]}
        >
          <boxGeometry args={[radius * 0.24, radius * 0.15, thickness]} />
          <meshStandardMaterial
            color="#1c241b"
            emissive={highlight ? accent : '#000000'}
            emissiveIntensity={highlight ? 0.18 : 0}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}

function ReservaGymSculpture({ accent, reducedMotion }: SculptureProps) {
  const gearMainRef = useRef<THREE.Group>(null);
  const gearTopRef = useRef<THREE.Group>(null);
  const gearBotRef = useRef<THREE.Group>(null);
  const packet1Ref = useRef<THREE.Mesh>(null);
  const packet2Ref = useRef<THREE.Mesh>(null);

  const cableCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-1.85, 0.35, 0.55),
          new THREE.Vector3(-0.75, 1.35, -0.35),
          new THREE.Vector3(1.15, 1.1, 0.45),
          new THREE.Vector3(1.85, -0.25, -0.35),
          new THREE.Vector3(0.55, -1.35, 0.45),
          new THREE.Vector3(-1.35, -1.05, -0.35),
        ],
        true
      ),
    []
  );

  const cableGeo = useMemo(
    () => new THREE.TubeGeometry(cableCurve, 96, 0.02, 10, true),
    [cableCurve]
  );

  useEffect(() => () => cableGeo.dispose(), [cableGeo]);

  useFrame((state, rawDelta) => {
    if (reducedMotion) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    if (gearMainRef.current) gearMainRef.current.rotation.z += dt * 0.55;
    if (gearTopRef.current) gearTopRef.current.rotation.z -= dt * 0.92;
    if (gearBotRef.current) gearBotRef.current.rotation.z -= dt * 0.78;
    if (packet1Ref.current) cableCurve.getPointAt((t * 0.22) % 1, packet1Ref.current.position);
    if (packet2Ref.current) cableCurve.getPointAt((t * 0.22 + 0.5) % 1, packet2Ref.current.position);
  });

  return (
    <group>
      {/* Interlocking Automation Gears */}
      <group ref={gearMainRef} position={[-0.22, -0.05, 0]}>
        <GearWheel radius={0.92} teeth={12} thickness={0.18} accent={accent} highlight />
      </group>
      <group ref={gearTopRef} position={[1.02, 0.72, 0.05]}>
        <GearWheel radius={0.56} teeth={8} thickness={0.16} accent={accent} />
      </group>
      <group ref={gearBotRef} position={[0.98, -0.78, -0.05]}>
        <GearWheel radius={0.62} teeth={9} thickness={0.16} accent={accent} />
      </group>

      {/* Closed Automation Webhook Loop + Live Traveling Data Packets */}
      <mesh geometry={cableGeo}>
        <meshStandardMaterial
          color="#263322"
          emissive={accent}
          emissiveIntensity={0.45}
          metalness={0.6}
          roughness={0.25}
        />
      </mesh>
      <mesh ref={packet1Ref}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.3} />
      </mesh>
      <mesh ref={packet2Ref}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.3} />
      </mesh>
    </group>
  );
}

/* ============================================================================
 * 04. SCRAPPERAUTO — Laser DOM Scanner + Extracted Floating Data Cubes
 * ========================================================================== */
function ScrapperAutoSculpture({ accent, reducedMotion }: SculptureProps) {
  const laserRef = useRef<THREE.Mesh>(null);
  const cubesRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (laserRef.current) {
      laserRef.current.position.y = Math.sin(t * 1.4) * 0.78;
    }
    if (cubesRef.current) {
      cubesRef.current.children.forEach((child, idx) => {
        child.position.y =
          ((idx % 3) - 1) * 0.42 + Math.sin(t * 1.6 + idx * 0.9) * 0.08;
        child.rotation.y = t * 0.5 + idx * 0.4;
      });
    }
  });

  return (
    <group>
      {/* Layered Exploded Webpage Wireframe Slabs */}
      <group position={[-0.45, 0, 0]} rotation={[0.08, 0.28, 0]}>
        {/* Back DOM Layer */}
        <RoundedBox args={[2.0, 2.15, 0.05]} radius={0.08} position={[0, 0, -0.35]}>
          <meshStandardMaterial color="#121814" metalness={0.82} roughness={0.28} />
        </RoundedBox>
        {/* Front Translucent Glass Layer */}
        <RoundedBox args={[2.0, 2.15, 0.04]} radius={0.08} position={[0, 0, 0.12]}>
          <meshStandardMaterial
            color="#1b241d"
            transparent
            opacity={0.42}
            metalness={0.7}
            roughness={0.18}
          />
        </RoundedBox>

        {/* Sculpted Webpage UI Bars inside the Frame */}
        <RoundedBox args={[1.62, 0.16, 0.04]} radius={0.03} position={[0, 0.78, 0.18]}>
          <meshStandardMaterial color="#253027" metalness={0.8} roughness={0.3} />
        </RoundedBox>
        <RoundedBox args={[0.92, 0.46, 0.05]} radius={0.04} position={[-0.35, 0.25, 0.22]}>
          <meshStandardMaterial color="#1a221c" metalness={0.8} roughness={0.28} />
        </RoundedBox>
        <RoundedBox args={[0.58, 0.46, 0.05]} radius={0.04} position={[0.52, 0.25, 0.22]}>
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={0.45}
            metalness={0.5}
            roughness={0.25}
          />
        </RoundedBox>
        {[-0.25, -0.48, -0.71].map((y, idx) => (
          <RoundedBox
            key={idx}
            args={[idx === 2 ? 1.1 : 1.56, 0.11, 0.04]}
            radius={0.025}
            position={[idx === 2 ? -0.23 : 0, y, 0.2]}
          >
            <meshStandardMaterial color="#222c24" metalness={0.78} roughness={0.3} />
          </RoundedBox>
        ))}

        {/* Sweeping Laser Extraction Beam */}
        <mesh ref={laserRef} position={[0, 0, 0.32]}>
          <boxGeometry args={[2.18, 0.032, 0.04]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.4} />
        </mesh>
      </group>

      {/* Structured Extracted 3D Data Blocks Floating to the Right */}
      <group ref={cubesRef} position={[1.28, 0, 0.22]}>
        {[
          [0, 0.42, 0],
          [0.42, 0, 0.2],
          [0, -0.42, -0.15],
          [0.44, 0.42, -0.22],
          [0.44, -0.42, 0.18],
        ].map(([x, y, z], i) => (
          <RoundedBox key={i} args={[0.24, 0.24, 0.24]} radius={0.04} position={[x, y, z]}>
            <meshStandardMaterial
              color={i % 2 === 0 ? accent : '#1a231c'}
              emissive={accent}
              emissiveIntensity={i % 2 === 0 ? 0.72 : 0.2}
              metalness={0.7}
              roughness={0.22}
            />
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}

/* ============================================================================
 * 05. QUIZJARDINERIA — Procedural 3D Botanical Plant in Geometric Terrarium
 * ========================================================================== */
function QuizJardineriaSculpture({ accent, reducedMotion }: SculptureProps) {
  const plantRef = useRef<THREE.Group>(null);
  const tilesRef = useRef<THREE.Group>(null);

  // Sculpted tapered botanical leaf geometry
  const leafGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.26, 0.22, 0.28, 0.68, 0, 1.05);
    shape.bezierCurveTo(-0.28, 0.68, -0.26, 0.22, 0, 0);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    geo.center();
    geo.translate(0, 0.5, 0);
    return geo;
  }, []);

  useEffect(() => () => leafGeo.dispose(), [leafGeo]);

  useFrame((state, rawDelta) => {
    if (reducedMotion) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    if (plantRef.current) {
      plantRef.current.rotation.y = Math.sin(t * 0.45) * 0.18;
    }
    if (tilesRef.current) {
      tilesRef.current.rotation.y += dt * 0.32;
    }
  });

  const leaves = [
    { angle: 0, tilt: 0.58, scale: 1.05, y: -0.25 },
    { angle: 2.399, tilt: 0.52, scale: 0.96, y: -0.05 },
    { angle: 4.798, tilt: 0.62, scale: 1.0, y: -0.18 },
    { angle: 1.199, tilt: 0.42, scale: 0.84, y: 0.18 },
    { angle: 3.598, tilt: 0.45, scale: 0.88, y: 0.12 },
    { angle: 5.997, tilt: 0.32, scale: 0.72, y: 0.34 },
  ];

  return (
    <group>
      {/* Faceted Dark Stone Planter Pedestal */}
      <mesh position={[0, -0.92, 0]}>
        <cylinderGeometry args={[0.78, 0.56, 0.68, 8]} />
        <meshStandardMaterial color="#151a15" metalness={0.72} roughness={0.35} flatShading />
      </mesh>
      <mesh position={[0, -0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.77, 0.02, 12, 8]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
      </mesh>

      {/* Procedural Botanical Stem & Golden-Angle Spiral Leaves */}
      <group ref={plantRef} position={[0, -0.35, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.045, 0.07, 1.1, 14]} />
          <meshStandardMaterial color="#1e2d1d" metalness={0.35} roughness={0.45} />
        </mesh>

        {leaves.map((leaf, i) => (
          <group key={i} position={[0, leaf.y, 0]} rotation={[0, leaf.angle, 0]}>
            <mesh
              geometry={leafGeo}
              rotation={[leaf.tilt, 0, 0]}
              scale={leaf.scale}
            >
              <meshStandardMaterial
                color={i % 2 === 0 ? '#1b3820' : '#234a26'}
                emissive={accent}
                emissiveIntensity={i === 5 ? 0.32 : 0.12}
                metalness={0.35}
                roughness={0.28}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Orbiting Floating Quiz Cards & Botanical Halo */}
      <group ref={tilesRef}>
        <mesh rotation={[Math.PI * 0.46, 0.12, 0]}>
          <torusGeometry args={[1.75, 0.014, 12, 80]} />
          <meshStandardMaterial color="#253425" metalness={0.85} roughness={0.25} />
        </mesh>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a, idx) => (
          <RoundedBox
            key={idx}
            args={[0.46, 0.32, 0.04]}
            radius={0.04}
            position={[Math.cos(a) * 1.75, Math.sin(a * 2) * 0.32, Math.sin(a) * 1.75]}
            rotation={[0, -a + Math.PI / 2, 0]}
          >
            <meshStandardMaterial
              color="#141b14"
              emissive={accent}
              emissiveIntensity={idx === 0 ? 0.45 : 0.15}
              metalness={0.78}
              roughness={0.22}
            />
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}

/* ============================================================================
 * 06. ALSA · GESTIÓN DE AGENCIAS — 3D Fast-Ferry Catamaran + Strait Route Arcs
 * ========================================================================== */
function AlsaMaritimeSculpture({ accent, reducedMotion }: SculptureProps) {
  const shipRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  const routeCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.7, -0.62, 0.35),
        new THREE.Vector3(-0.45, 0.72, 0.15),
        new THREE.Vector3(0.75, 0.55, -0.15),
        new THREE.Vector3(1.75, -0.62, -0.35),
      ]),
    []
  );

  const routeGeo = useMemo(
    () => new THREE.TubeGeometry(routeCurve, 56, 0.018, 8, false),
    [routeCurve]
  );

  useEffect(() => () => routeGeo.dispose(), [routeGeo]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (shipRef.current) {
      shipRef.current.position.y = -0.32 + Math.sin(t * 1.5) * 0.055;
      shipRef.current.rotation.z = Math.sin(t * 1.1) * 0.035;
      shipRef.current.rotation.x = Math.cos(t * 1.3) * 0.025;
    }
    if (pulseRef.current) {
      routeCurve.getPointAt((t * 0.26) % 1, pulseRef.current.position);
    }
  });

  return (
    <group>
      {/* Sculpted Minimalist Fast-Ferry Catamaran */}
      <group ref={shipRef} position={[0, -0.32, 0]} rotation={[0, -0.38, 0]}>
        {/* Twin Catamaran Hulls */}
        {[-0.36, 0.36].map((z, idx) => (
          <RoundedBox key={idx} args={[2.15, 0.22, 0.22]} radius={0.07} position={[0, -0.1, z]}>
            <meshStandardMaterial color="#141a18" metalness={0.85} roughness={0.25} />
          </RoundedBox>
        ))}

        {/* Main Deck Bridge Platform */}
        <RoundedBox args={[1.95, 0.24, 0.96]} radius={0.06} position={[-0.04, 0.1, 0]}>
          <meshStandardMaterial color="#1a221f" metalness={0.82} roughness={0.24} />
        </RoundedBox>

        {/* Upper Passenger Cabin */}
        <RoundedBox args={[1.25, 0.24, 0.74]} radius={0.06} position={[-0.18, 0.31, 0]}>
          <meshStandardMaterial color="#161d1b" metalness={0.85} roughness={0.22} />
        </RoundedBox>

        {/* Glowing Bridge Navigation Window Strip */}
        <RoundedBox args={[0.92, 0.07, 0.77]} radius={0.02} position={[0.02, 0.33, 0]}>
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.9} />
        </RoundedBox>

        {/* Sleek Radar Mast */}
        <mesh position={[-0.32, 0.56, 0]}>
          <cylinderGeometry args={[0.022, 0.032, 0.32, 12]} />
          <meshStandardMaterial color="#2a3531" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Concentric Maritime Radar Rings */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.68, 0]}>
        <torusGeometry args={[1.88, 0.015, 12, 96]} />
        <meshStandardMaterial
          color="#1f2d28"
          emissive={accent}
          emissiveIntensity={0.35}
          metalness={0.85}
          roughness={0.25}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.68, 0]}>
        <torusGeometry args={[1.25, 0.01, 10, 72]} />
        <meshStandardMaterial color="#23322d" metalness={0.85} roughness={0.3} />
      </mesh>

      {/* Twin Port Beacons (Ceuta <-> Algeciras) + Luminous Route Arc */}
      {[
        [-1.7, -0.62, 0.35],
        [1.75, -0.62, -0.35],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]}>
          <octahedronGeometry args={[0.1, 0]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.0} />
        </mesh>
      ))}
      <mesh geometry={routeGeo}>
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} />
      </mesh>
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.35} />
      </mesh>
    </group>
  );
}

function ActiveProjectSculpture({
  project,
  reducedMotion,
}: {
  project: ProjectItem;
  reducedMotion: boolean;
}) {
  const renderModel = () => {
    switch (project.id) {
      case 'gymflow-ai':
      case 'gymflow':
        return <GymFlowSculpture accent={project.accentHex} reducedMotion={reducedMotion} />;
      case 'fastplay':
        return <FastPlaySculpture accent={project.accentHex} reducedMotion={reducedMotion} />;
      case 'reservagym':
        return <ReservaGymSculpture accent={project.accentHex} reducedMotion={reducedMotion} />;
      case 'scrapperauto':
        return <ScrapperAutoSculpture accent={project.accentHex} reducedMotion={reducedMotion} />;
      case 'quizjardineria':
        return <QuizJardineriaSculpture accent={project.accentHex} reducedMotion={reducedMotion} />;
      case 'alsa-agencias':
      case 'alsa':
        return <AlsaMaritimeSculpture accent={project.accentHex} reducedMotion={reducedMotion} />;
      default:
        return <GymFlowSculpture accent={project.accentHex} reducedMotion={reducedMotion} />;
    }
  };

  return (
    <Float
      speed={reducedMotion ? 0 : 1.4}
      rotationIntensity={reducedMotion ? 0 : 0.14}
      floatIntensity={reducedMotion ? 0 : 0.24}
    >
      <group scale={0.74}>{renderModel()}</group>
    </Float>
  );
}

export function ProjectStage3D({ project }: ProjectStage3DProps) {
  const isMobile = isMobileViewport();
  const reducedMotion = prefersReducedMotion();

  return (
    <div className="relative h-full w-full bg-[radial-gradient(circle_at_50%_46%,rgba(34,54,28,0.42)_0%,rgba(6,8,7,1)_72%)]">
      <Canvas
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        camera={{ position: [0.4, 1.1, 6.1], fov: 36 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.28} />
        <directionalLight position={[5, 7, 5]} intensity={2.2} color="#fff7e8" />
        <directionalLight position={[-4, 2, 4]} intensity={0.75} color="#7eb89a" />
        <directionalLight
          position={[-5, 2.2, -4.5]}
          intensity={2.0}
          color={project.accentHex}
        />
        <pointLight position={[0, 1.2, 1.5]} intensity={1.1} distance={7} color={project.accentHex} />

        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.8}
            color="#fff8eb"
            scale={[5.5, 1.6, 1]}
            position={[2, 4.8, 2.5]}
            rotation={[Math.PI / 3, 0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={2.4}
            color={project.accentHex}
            scale={3.6}
            position={[-4.5, 1.2, -2.5]}
          />
        </Environment>

        {/* Subtle Machined Studio Turntable Ring Beneath Every Sculpture */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.24, 0]}>
          <ringGeometry args={[1.26, 1.29, 96]} />
          <meshBasicMaterial color={project.accentHex} transparent opacity={0.22} side={THREE.DoubleSide} />
        </mesh>

        <ActiveProjectSculpture
          key={`sculpture-${project.id}`}
          project={project}
          reducedMotion={reducedMotion}
        />

        <ContactShadows
          position={[0, -1.32, 0]}
          opacity={0.72}
          scale={7.2}
          blur={1.9}
          far={3.5}
          color="#000000"
        />

        <OrbitControls
          key={`controls-${project.id}`}
          enableZoom={false}
          enablePan={false}
          enableDamping
          dampingFactor={0.06}
          autoRotate={!reducedMotion}
          autoRotateSpeed={0.85}
          minPolarAngle={Math.PI * 0.22}
          maxPolarAngle={Math.PI * 0.65}
        />
      </Canvas>
    </div>
  );
}
