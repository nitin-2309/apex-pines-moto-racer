import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import * as THREE from 'three';

function RainSystem({ count }) {
  const { camera } = useThree();
  const linesRef = useRef();

  const { positions, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 6);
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
      } else if (playerInPuddle && Math.random() < 0.5) {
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
        color="#c4b59d"
        size={0.22}
        transparent
        opacity={0.8}
        depthWrite={false}
      />
    </points>
  );
}

function DirtKickupSystem({ raceStateRef }) {
  const count = 80;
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
    const { playerPos, playerSpeed } = raceStateRef.current;
    const isMovingFast = playerSpeed > 10;

    for (let i = 0; i < count; i++) {
      if (particles.life[i] > 0) {
        particles.life[i] -= dt * 2.8;
        particles.vel[i].y -= 9.5 * dt;
        arr[i * 3 + 0] += particles.vel[i].x * dt;
        arr[i * 3 + 1] += particles.vel[i].y * dt;
        arr[i * 3 + 2] += particles.vel[i].z * dt;
      } else if (isMovingFast && Math.random() < 0.35) {
        particles.life[i] = 0.35 + Math.random() * 0.3;
        arr[i * 3 + 0] = playerPos.x + (Math.random() - 0.5) * 0.35;
        arr[i * 3 + 1] = playerPos.y + 0.18;
        arr[i * 3 + 2] = playerPos.z + (Math.random() - 0.5) * 0.35;
        particles.vel[i].set(
          (Math.random() - 0.5) * 2.4,
          1.4 + Math.random() * 2.2,
          (Math.random() - 0.5) * 2.4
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
        color="#6b4f35"
        size={0.2}
        transparent
        opacity={0.78}
        depthWrite={false}
      />
    </points>
  );
}

function SunbeamsSystem({ raceStateRef, enabled }) {
  const groupRef = useRef();
  const beamOffsets = useMemo(
    () => [
      { x: -6, z: -18, s: 1.0 },
      { x: 7, z: -32, s: 1.3 },
      { x: -4, z: -48, s: 1.1 },
      { x: 9, z: -12, s: 0.9 },
    ],
    []
  );

  useFrame(() => {
    if (!groupRef.current || !raceStateRef.current || !enabled) return;
    const p = raceStateRef.current.playerPos;
    groupRef.current.position.set(p.x, p.y, p.z);
  });

  if (!enabled) return null;

  return (
    <group ref={groupRef}>
      {beamOffsets.map((b, i) => (
        <mesh
          key={i}
          position={[b.x, 9, b.z]}
          rotation={[0.28, 0.15, -0.32]}
        >
          <cylinderGeometry args={[0.8 * b.s, 3.6 * b.s, 22, 10, 1, true]} />
          <meshBasicMaterial
            color="#fff6c9"
            transparent
            opacity={0.075}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function WeatherAndLighting({ weather, raceStateRef }) {
  const sunLightRef = useRef();
  const sunTargetRef = useRef();

  useEffect(() => {
    if (sunLightRef.current && sunTargetRef.current) {
      sunLightRef.current.target = sunTargetRef.current;
    }
  }, []);

  // Follow the player with a focused shadow frustum for razor-sharp tree & bike shadows
  useFrame(() => {
    if (!sunLightRef.current || !sunTargetRef.current || !raceStateRef.current) return;
    const p = raceStateRef.current.playerPos;
    sunTargetRef.current.position.set(p.x, p.y, p.z);
    sunLightRef.current.position.set(p.x + 55, p.y + 75, p.z + 40);
  });

  return (
    <>
      <color attach="background" args={[weather.skyColor]} />
      <fogExp2 attach="fog" args={[weather.fogColor, weather.fogDensity]} />

      {/* Realistic Daytime Sky */}
      {weather.isDay && (
        <Sky
          distance={4500}
          sunPosition={[110, 75, 80]}
          inclination={0.49}
          azimuth={0.25}
          turbidity={4.5}
          rayleigh={1.2}
        />
      )}

      {/* Natural Hemisphere Ambient Light */}
      <hemisphereLight
        args={[weather.sunColor, '#3b5820', weather.ambientIntensity]}
      />

      {/* Focused Directional Sun Light casting crisp tree & rider shadows */}
      <directionalLight
        ref={sunLightRef}
        position={[55, 75, 40]}
        intensity={weather.sunIntensity}
        color={weather.sunColor}
        castShadow
        shadow-mapSize-width={1536}
        shadow-mapSize-height={1536}
        shadow-camera-near={10}
        shadow-camera-far={240}
        shadow-camera-left={-72}
        shadow-camera-right={72}
        shadow-camera-top={72}
        shadow-camera-bottom={-72}
        shadow-bias={-0.0004}
      />
      <object3D ref={sunTargetRef} position={[0, 0, 0]} />

      {/* Lightweight environment map for realistic puddle, visor & metal reflections */}
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={weather.isDay ? 2.4 : 1.5}
          color={weather.sunColor}
          scale={[50, 20, 1]}
          position={[0, 25, -25]}
          rotation={[Math.PI / 3, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={weather.isDay ? 1.4 : 0.8}
          color={weather.isDay ? '#8fc7f0' : '#2c4a34'}
          scale={[70, 25, 1]}
          position={[0, 10, 30]}
          rotation={[0, Math.PI, 0]}
        />
      </Environment>

      {/* Sunlight Shafts, Rain, Muddy Puddle Splash & Rear-Tire Dirt Kick-up */}
      <SunbeamsSystem raceStateRef={raceStateRef} enabled={Boolean(weather.isDay)} />
      <RainSystem count={weather.rainCount} />
      <PuddleSplashSystem raceStateRef={raceStateRef} />
      <DirtKickupSystem raceStateRef={raceStateRef} />
    </>
  );
}
