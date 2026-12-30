import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  TRACK_SAMPLES,
  getTerrainHeight,
  createGroundTexture,
  createBarkTexture,
} from '../../game/trackUtils';
import { WALL_OFFSET } from '../../game/constants';

function mulberry32(seed) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isNearTrack(x, z, minDist) {
  const minDistSq = minDist * minDist;
  for (let i = 0; i < TRACK_SAMPLES.length; i += 3) {
    const p = TRACK_SAMPLES[i].point;
    const dx = x - p.x;
    const dz = z - p.z;
    if (dx * dx + dz * dz < minDistSq) return true;
  }
  return false;
}

function isInsideRiver(x, z) {
  const dx = x - -145;
  const dz = z - -25;
  return dx * dx + dz * dz < 60 * 60;
}

function Waterfall() {
  const streamRef = useRef();
  const mistRef = useRef();

  const mistPositions = useMemo(() => {
    const arr = new Float32Array(60 * 3);
    for (let i = 0; i < 60; i++) {
      arr[i * 3 + 0] = (Math.random() - 0.5) * 6;
      arr[i * 3 + 1] = Math.random() * 4;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    return arr;
  }, []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (streamRef.current) {
      streamRef.current.material.opacity = 0.68 + Math.sin(state.clock.elapsedTime * 6) * 0.08;
    }
    if (mistRef.current) {
      const pos = mistRef.current.geometry.attributes.position.array;
      for (let i = 0; i < 60; i++) {
        pos[i * 3 + 1] += dt * 1.8;
        if (pos[i * 3 + 1] > 4.5) {
          pos[i * 3 + 1] = 0.1;
          pos[i * 3 + 0] = (Math.random() - 0.5) * 6;
        }
      }
      mistRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  // Perched on rocky cliff overlooking the valley descent
  return (
    <group position={[92, 16, 212]} rotation={[0, -0.6, 0]}>
      {/* Rocky Cliff Backing */}
      <mesh position={[0, 12, -3]} castShadow receiveShadow>
        <dodecahedronGeometry args={[14, 1]} />
        <meshStandardMaterial color="#57595c" roughness={0.95} />
      </mesh>
      {/* Cascading Water Ribbon */}
      <mesh ref={streamRef} position={[0, 11, 4.5]} rotation={[0.18, 0, 0]}>
        <planeGeometry args={[4.2, 26]} />
        <meshStandardMaterial
          color="#d8eef8"
          transparent
          opacity={0.72}
          roughness={0.1}
          metalness={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Waterfall Base Pool */}
      <mesh position={[0, -1.2, 7.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7.5, 20]} />
        <meshStandardMaterial color="#2a4b5c" roughness={0.08} metalness={0.85} />
      </mesh>
      {/* Rising Mist Spray */}
      <points ref={mistRef} position={[0, -0.5, 7]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={60}
            array={mistPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial color="#eaf5fa" size={0.9} transparent opacity={0.45} depthWrite={false} />
      </points>
    </group>
  );
}

function MountainHouses() {
  const houses = useMemo(
    () => [
      { x: -18, z: 95, rotY: 0.45, scale: 1.0 },
      { x: -29, z: 108, rotY: 0.72, scale: 0.85 },
      { x: 162, z: -132, rotY: -0.9, scale: 0.95 },
    ],
    []
  );

  return (
    <group>
      {houses.map((h, i) => {
        const y = getTerrainHeight(h.x, h.z);
        return (
          <group
            key={i}
            position={[h.x, y, h.z]}
            rotation={[0, h.rotY, 0]}
            scale={[h.scale, h.scale, h.scale]}
          >
            {/* Stone Foundation & Walls */}
            <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
              <boxGeometry args={[6.2, 3.6, 5.0]} />
              <meshStandardMaterial color="#8c8376" roughness={0.92} />
            </mesh>
            {/* Timber Balcony Band */}
            <mesh position={[0, 2.2, 2.55]} castShadow>
              <boxGeometry args={[6.4, 0.35, 0.6]} />
              <meshStandardMaterial color="#4a3525" roughness={0.88} />
            </mesh>
            {/* Pitched Slate Roof */}
            <mesh position={[0, 4.7, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[4.9, 2.6, 4]} />
              <meshStandardMaterial color="#3c424a" roughness={0.85} />
            </mesh>
            {/* Warm Window Glow */}
            <mesh position={[1.4, 1.9, 2.52]}>
              <planeGeometry args={[0.9, 1.0]} />
              <meshStandardMaterial
                color="#ffd699"
                emissive="#ffaa44"
                emissiveIntensity={0.9}
              />
            </mesh>
            <mesh position={[-1.4, 1.9, 2.52]}>
              <planeGeometry args={[0.9, 1.0]} />
              <meshStandardMaterial
                color="#ffd699"
                emissive="#ffaa44"
                emissiveIntensity={0.9}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export default function ForestTerrain({ wetness = 0.45 }) {
  const groundTexture = useMemo(() => createGroundTexture(), []);
  const barkTexture = useMemo(() => createBarkTexture(), []);

  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1150, 1150, 104, 104);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 125;
      const z = pos.getZ(i) + 0;
      pos.setX(i, x);
      pos.setZ(i, z);
      pos.setY(i, getTerrainHeight(x, z));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const { trees, rocks, bushes, grass, logs } = useMemo(() => {
    const rand = mulberry32(7331);
    const treeList = [];
    const rockList = [];
    const bushList = [];
    const grassList = [];
    const logList = [];

    // 1. Himalayan deodar/pine forest along mountain slopes (exposing high cliff views)
    for (let i = 0; i < TRACK_SAMPLES.length; i += 4) {
      const s = TRACK_SAMPLES[i];
      for (const side of [-1, 1]) {
        // Expose steep cliff views down into the valley on high mountain sections
        if (side === -1 && s.point.y > 26 && rand() < 0.72) continue;

        if (rand() < 0.8) {
          const dist = WALL_OFFSET + 2.6 + rand() * 9.0;
          const x = s.point.x + s.right.x * side * dist + (rand() - 0.5) * 3.5;
          const z = s.point.z + s.right.z * side * dist + (rand() - 0.5) * 3.5;
          if (!isNearTrack(x, z, WALL_OFFSET + 2.2) && !isInsideRiver(x, z)) {
            treeList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.85 + rand() * 1.15,
              widthScale: 0.8 + rand() * 0.45,
              rotY: rand() * Math.PI * 2,
              leanX: (rand() - 0.5) * 0.1,
              leanZ: (rand() - 0.5) * 0.1,
              hueShift: rand(),
            });
          }
        }
        if (rand() < 0.65) {
          const dist = WALL_OFFSET + 13 + rand() * 26;
          const x = s.point.x + s.right.x * side * dist + (rand() - 0.5) * 6;
          const z = s.point.z + s.right.z * side * dist + (rand() - 0.5) * 6;
          if (!isNearTrack(x, z, WALL_OFFSET + 3.5) && !isInsideRiver(x, z)) {
            treeList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 1.0 + rand() * 1.2,
              widthScale: 0.85 + rand() * 0.4,
              rotY: rand() * Math.PI * 2,
              leanX: (rand() - 0.5) * 0.08,
              leanZ: (rand() - 0.5) * 0.08,
              hueShift: rand(),
            });
          }
        }
      }

      // Roadside boulders, loose stones & mountain scrub
      if (i % 4 === 0) {
        const side = rand() > 0.5 ? 1 : -1;
        const dist = WALL_OFFSET + 0.9 + rand() * 7.5;
        const x = s.point.x + s.right.x * side * dist;
        const z = s.point.z + s.right.z * side * dist;
        if (!isNearTrack(x, z, WALL_OFFSET + 0.65) && !isInsideRiver(x, z)) {
          if (rand() > 0.42) {
            rockList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.55 + rand() * 1.7,
              rotY: rand() * Math.PI * 2,
              hueShift: rand(),
            });
          } else {
            bushList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.55 + rand() * 0.95,
              hueShift: rand(),
            });
          }
        }
      }

      // Occasional fallen branches / logs in the forest
      if (i % 24 === 0 && rand() > 0.3) {
        const side = rand() > 0.5 ? 1 : -1;
        const dist = WALL_OFFSET + 2.2 + rand() * 6.0;
        const x = s.point.x + s.right.x * side * dist;
        const z = s.point.z + s.right.z * side * dist;
        if (!isNearTrack(x, z, WALL_OFFSET + 1.5) && !isInsideRiver(x, z)) {
          logList.push({
            x,
            y: getTerrainHeight(x, z) + 0.14,
            z,
            rotY: rand() * Math.PI,
            scale: 0.8 + rand() * 0.9,
          });
        }
      }

      // Roadside mountain grass tufts
      const gSide = rand() > 0.5 ? 1 : -1;
      const gDist = WALL_OFFSET + 0.35 + rand() * 4.5;
      const gx = s.point.x + s.right.x * gSide * gDist;
      const gz = s.point.z + s.right.z * gSide * gDist;
      if (!isInsideRiver(gx, gz)) {
        grassList.push({
          x: gx,
          y: getTerrainHeight(gx, gz),
          z: gz,
          scale: 0.65 + rand() * 0.85,
          rotY: rand() * Math.PI,
        });
      }
    }

    // 2. Valley & hillside deodar trees
    for (let i = 0; i < 240; i++) {
      const x = -260 + rand() * 780;
      const z = -340 + rand() * 720;
      if (!isNearTrack(x, z, WALL_OFFSET + 7.5) && !isInsideRiver(x, z)) {
        treeList.push({
          x,
          y: getTerrainHeight(x, z),
          z,
          scale: 1.0 + rand() * 1.35,
          widthScale: 0.85 + rand() * 0.4,
          rotY: rand() * Math.PI * 2,
          leanX: (rand() - 0.5) * 0.08,
          leanZ: (rand() - 0.5) * 0.08,
          hueShift: rand(),
        });
      }
    }

    return { trees: treeList, rocks: rockList, bushes: bushList, grass: grassList, logs: logList };
  }, []);

  const trunkRef = useRef();
  const foliageLowRef = useRef();
  const foliageMidRef = useRef();
  const foliageTopRef = useRef();
  const rockRef = useRef();
  const bushRef = useRef();
  const grassRef = useRef();
  const logRef = useRef();

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    trees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 3.2 * t.scale, t.z);
      dummy.rotation.set(t.leanX, t.rotY, t.leanZ);
      dummy.scale.set(t.scale * t.widthScale, t.scale, t.scale * t.widthScale);
      dummy.updateMatrix();
      trunkRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 6.4 * t.scale, t.z);
      dummy.scale.set(t.scale * t.widthScale, t.scale, t.scale * t.widthScale);
      dummy.updateMatrix();
      foliageLowRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 9.4 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.82 * t.widthScale, t.scale * 0.9, t.scale * 0.82 * t.widthScale);
      dummy.updateMatrix();
      foliageMidRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 12.0 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.6 * t.widthScale, t.scale * 0.8, t.scale * 0.6 * t.widthScale);
      dummy.updateMatrix();
      foliageTopRef.current.setMatrixAt(i, dummy.matrix);

      color.setHSL(0.28 + t.hueShift * 0.05, 0.28 + t.hueShift * 0.1, 0.14 + t.hueShift * 0.08);
      foliageLowRef.current.setColorAt(i, color);
      color.offsetHSL(0, 0.02, 0.03);
      foliageMidRef.current.setColorAt(i, color);
      color.offsetHSL(0, 0.02, 0.03);
      foliageTopRef.current.setColorAt(i, color);
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;
    foliageLowRef.current.instanceMatrix.needsUpdate = true;
    foliageMidRef.current.instanceMatrix.needsUpdate = true;
    foliageTopRef.current.instanceMatrix.needsUpdate = true;
    if (foliageLowRef.current.instanceColor) foliageLowRef.current.instanceColor.needsUpdate = true;
    if (foliageMidRef.current.instanceColor) foliageMidRef.current.instanceColor.needsUpdate = true;
    if (foliageTopRef.current.instanceColor) foliageTopRef.current.instanceColor.needsUpdate = true;

    rocks.forEach((r, i) => {
      dummy.position.set(r.x, r.y + 0.35 * r.scale, r.z);
      dummy.rotation.set(0.2, r.rotY, 0.1);
      dummy.scale.set(r.scale * 1.35, r.scale * 0.9, r.scale);
      dummy.updateMatrix();
      rockRef.current.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.08, 0.06, 0.28 + r.hueShift * 0.15);
      rockRef.current.setColorAt(i, color);
    });
    rockRef.current.instanceMatrix.needsUpdate = true;
    if (rockRef.current.instanceColor) rockRef.current.instanceColor.needsUpdate = true;

    bushes.forEach((b, i) => {
      dummy.position.set(b.x, b.y + 0.4 * b.scale, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.scale * 1.25, b.scale * 0.75, b.scale * 1.25);
      dummy.updateMatrix();
      bushRef.current.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.26 + b.hueShift * 0.06, 0.3, 0.2 + b.hueShift * 0.08);
      bushRef.current.setColorAt(i, color);
    });
    bushRef.current.instanceMatrix.needsUpdate = true;
    if (bushRef.current.instanceColor) bushRef.current.instanceColor.needsUpdate = true;

    grass.forEach((g, i) => {
      dummy.position.set(g.x, g.y + 0.24 * g.scale, g.z);
      dummy.rotation.set(0, g.rotY, 0);
      dummy.scale.set(g.scale, g.scale, g.scale);
      dummy.updateMatrix();
      grassRef.current.setMatrixAt(i, dummy.matrix);
    });
    grassRef.current.instanceMatrix.needsUpdate = true;

    logs.forEach((l, i) => {
      dummy.position.set(l.x, l.y, l.z);
      dummy.rotation.set(0, l.rotY, Math.PI / 2);
      dummy.scale.set(l.scale, l.scale, l.scale);
      dummy.updateMatrix();
      logRef.current.setMatrixAt(i, dummy.matrix);
    });
    logRef.current.instanceMatrix.needsUpdate = true;
  }, [trees, rocks, bushes, grass, logs]);

  // Subtle mountain wind sway on roadside grass
  useFrame((state) => {
    if (grassRef.current) {
      grassRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.4) * 0.004;
    }
  });

  // Massive snow-capped Himalayan peaks ringing the horizon
  const mountains = useMemo(() => {
    const peaks = [];
    const count = 24;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const dist = 460 + (i % 3) * 65;
      const x = 130 + Math.cos(angle) * dist;
      const z = 10 + Math.sin(angle) * dist;
      const height = 140 + (i % 4) * 45;
      const radius = 145 + (i % 3) * 38;
      peaks.push({ x, z, height, radius, rotY: angle });
    }
    return peaks;
  }, []);

  return (
    <group>
      {/* Himalayan Mountain Terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          map={groundTexture}
          roughness={wetness > 0.7 ? 0.65 : 0.92}
          metalness={0.03}
        />
      </mesh>

      {/* Deodar / Pine Forest */}
      <instancedMesh
        ref={trunkRef}
        args={[null, null, trees.length]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.28, 0.48, 6.8, 7]} />
        <meshStandardMaterial map={barkTexture} roughness={0.95} />
      </instancedMesh>

      <instancedMesh
        ref={foliageLowRef}
        args={[null, null, trees.length]}
        castShadow
        receiveShadow
      >
        <coneGeometry args={[2.9, 5.4, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.88} />
      </instancedMesh>

      <instancedMesh
        ref={foliageMidRef}
        args={[null, null, trees.length]}
        castShadow
        receiveShadow
      >
        <coneGeometry args={[2.4, 4.8, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} />
      </instancedMesh>

      <instancedMesh
        ref={foliageTopRef}
        args={[null, null, trees.length]}
        castShadow
      >
        <coneGeometry args={[1.8, 4.2, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </instancedMesh>

      {/* Mountain Boulders & Scrub */}
      <instancedMesh
        ref={rockRef}
        args={[null, null, rocks.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[0.9, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>

      <instancedMesh
        ref={bushRef}
        args={[null, null, bushes.length]}
        castShadow
        receiveShadow
      >
        <icosahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>

      <instancedMesh ref={grassRef} args={[null, null, grass.length]}>
        <coneGeometry args={[0.32, 0.65, 4]} />
        <meshStandardMaterial color="#4a5d32" roughness={0.9} />
      </instancedMesh>

      {/* Fallen Forest Branches & Logs */}
      <instancedMesh ref={logRef} args={[null, null, logs.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.19, 3.2, 7]} />
        <meshStandardMaterial map={barkTexture} roughness={0.95} />
      </instancedMesh>

      {/* Massive Snow-Capped Himalayan Peaks */}
      {mountains.map((m, idx) => (
        <group key={idx} position={[m.x, m.height * 0.42 - 14, m.z]} rotation={[0, m.rotY, 0]}>
          <mesh>
            <coneGeometry args={[m.radius, m.height, 7]} />
            <meshStandardMaterial color="#3c454e" roughness={0.95} />
          </mesh>
          {/* Snow Cap */}
          <mesh position={[0, m.height * 0.34, 0]}>
            <coneGeometry args={[m.radius * 0.34, m.height * 0.34, 7]} />
            <meshStandardMaterial color="#eef4f8" roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Cliff Waterfall & Isolated Mountain Houses */}
      <Waterfall />
      <MountainHouses />
    </group>
  );
}
