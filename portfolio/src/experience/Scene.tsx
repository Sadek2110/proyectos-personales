import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { setExperienceReady } from '../store/experienceState';
import { WaterExperience } from './water/WaterExperience';

export function Scene({
  isMobile,
  reducedMotion,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const { gl, scene, camera } = useThree();
  const compiledRef = useRef(false);

  // Pre-compile nocturnal water shaders before lifting preloader curtain
  useEffect(() => {
    if (compiledRef.current) return;
    const id = requestAnimationFrame(() => {
      try {
        gl.compile(scene, camera);
      } catch {
        // Ignore compile warnings on edge drivers
      }
      compiledRef.current = true;
      setExperienceReady(true);
    });
    return () => cancelAnimationFrame(id);
  }, [gl, scene, camera]);

  return (
    <>
      <color attach="background" args={['#06090a']} />
      <WaterExperience isMobile={isMobile} reducedMotion={reducedMotion} />
    </>
  );
}
