import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

function RainSystem({ count }) {
  const { camera } = useThree();
  const linesRef = useRef();

  const { positions, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 6); // 2 vertices per raindrop streak
    const spd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 90;
      const y = Math.random() * 40;
      const z = (Math.random() - 0.5) * 90;
      const len = 0.75 + Math.random() * 0.55;

      pos[i * 6 + 0] = x;
      pos[i * 6 + 1] = y;
      pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x - 0.12;
      pos[i * 6 + 4] = y - len;
      pos[i * 6 + 5] = z;

      spd[i] = 32 + Math.random() * 14;
    }
    return { positions: pos, speeds: spd };
  }, [count]);

  useFrame((_, rawDelta) => {
    if (!linesRef.current || count === 0) return;
    const dt = Math.min(rawDelta, 0.05);
    const attr = linesRef.current.geometry.attributes.position;
    const arr = attr.array;
    const cx = camera.position.x;
    const cy = camera.position.y;
    const cz = camera.position.z;

    for (let i = 0; i < count; i++) {
      const idx = i * 6;
      const dy = speeds[i] * dt;
      arr[idx + 1] -= dy;
      arr[idx + 4] -= dy;

      // Wrap raindrops around camera volume
      if (arr[idx + 1] < cy - 8) {
        const nx = cx + (Math.random() - 0.5) * 90;
        const ny = cy + 22 + Math.random() * 16;
        const nz = cz + (Math.random() - 0.5) * 90;
        const len = 0.8 + Math.random() * 0.5;
        arr[idx + 0] = nx;
        arr[idx + 1] = ny;
        arr[idx + 2] = nz;
        arr[idx + 3] = nx - 0.12;
        arr[idx + 4] = ny - len;
        arr[idx + 5] = nz;
      }
    }
    attr.needsUpdate = true;
  });

  if (count === 0) return null;

  return (
    <lineSegments ref={linesRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count * 2}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial
        color="#b8d4e8"
        transparent
        opacity={0.42}
        depthWrite={false}
      />
    </lineSegments>
  );
}

function PuddleSplashSystem({ raceStateRef }) {
  const count = 90;
  const pointsRef = useRef();

  const particles = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = [];
    const life = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] = -100;
      vel.push(new THREE.Vector3());
      life[i] = 0;
    }
    return { pos, vel, life };
  }, []);

  useFrame((_, rawDelta) => {
    if (!pointsRef.current || !raceStateRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const attr = pointsRef.current.geometry.attributes.position;
    const arr = attr.array;
    const { playerInPuddle, playerPos } = raceStateRef.current;

    for (let i = 0; i < count; i++) {
      if (particles.life[i] > 0) {
        particles.life[i] -= dt * 2.4;
        particles.vel[i].y -= 14.0 * dt;
        arr[i * 3 + 0] += particles.vel[i].x * dt;
        arr[i * 3 + 1] += particles.vel[i].y * dt;
        arr[i * 3 + 2] += particles.vel[i].z * dt;
      } else if (playerInPuddle && Math.random() < 0.45) {
        particles.life[i] = 0.5 + Math.random() * 0.4;
        arr[i * 3 + 0] = playerPos.x + (Math.random() - 0.5) * 0.5;
        arr[i * 3 + 1] = playerPos.y + 0.15;
        arr[i * 3 + 2] = playerPos.z + (Math.random() - 0.5) * 0.5;
        particles.vel[i].set(
          (Math.random() - 0.5) * 4.5,
          2.8 + Math.random() * 3.2,
          (Math.random() - 0.5) * 4.5
        );
      } else {
        arr[i * 3 + 1] = -100;
      }
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={particles.pos}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#d4ecff"
        size={0.18}
        transparent
        opacity={0.75}
        depthWrite={false}
      />
    </points>
  );
}

export default function WeatherAndLighting({ weather, raceStateRef }) {
  return (
    <>
      <color attach="background" args={[weather.skyColor]} />
      <fogExp2 attach="fog" args={[weather.fogColor, weather.fogDensity]} />

      {/* Natural Hemisphere Ambient Light */}
      <hemisphereLight
        args={[weather.sunColor, '#162218', weather.ambientIntensity]}
      />

      {/* Main Directional Sun / Moon Light with Shadows */}
      <directionalLight
        position={[110, 140, 80]}
        intensity={weather.sunIntensity}
        color={weather.sunColor}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={10}
        shadow-camera-far={480}
        shadow-camera-left={-220}
        shadow-camera-right={220}
        shadow-camera-top={220}
        shadow-camera-bottom={-220}
        shadow-bias={-0.0005}
      />

      {/* Lightweight procedural environment map for wet road & puddle reflections */}
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color={weather.sunColor}
          scale={[40, 15, 1]}
          position={[0, 20, -25]}
          rotation={[Math.PI / 3, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#2c4a34"
          scale={[60, 20, 1]}
          position={[0, 6, 30]}
          rotation={[0, Math.PI, 0]}
        />
      </Environment>

      {/* Rain & Puddle Splash Particles */}
      <RainSystem count={weather.rainCount} />
      <PuddleSplashSystem raceStateRef={raceStateRef} />
    </>
  );
}
