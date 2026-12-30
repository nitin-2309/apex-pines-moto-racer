import React, { useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import {
  TRACK_SAMPLES,
  getTerrainHeight,
  createGroundTexture,
} from '../../game/trackUtils';
import { WALL_OFFSET } from '../../game/constants';

// Deterministic PRNG for consistent forest layout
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
  for (let i = 0; i < TRACK_SAMPLES.length; i += 2) {
    const p = TRACK_SAMPLES[i].point;
    const dx = x - p.x;
    const dz = z - p.z;
    if (dx * dx + dz * dz < minDistSq) return true;
  }
  return false;
}

function isInsideLake(x, z) {
  const dx = x - -115;
  const dz = z - -30;
  return dx * dx + dz * dz < 49 * 49;
}

export default function ForestTerrain({ wetness = 1.0 }) {
  const groundTexture = useMemo(() => createGroundTexture(), []);

  // Build displaced terrain geometry
  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(820, 820, 72, 72);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 85;
      const z = pos.getZ(i) + 5;
      pos.setX(i, x);
      pos.setZ(i, z);
      pos.setY(i, getTerrainHeight(x, z));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Generate deterministic transforms for trees, rocks, bushes, and grass
  const { trees, rocks, bushes, grass } = useMemo(() => {
    const rand = mulberry32(4219);
    const treeList = [];
    const rockList = [];
    const bushList = [];
    const grassList = [];

    // 1. Dense tree corridor lining both sides of the track
    for (let i = 0; i < TRACK_SAMPLES.length; i += 2) {
      const s = TRACK_SAMPLES[i];
      for (const side of [-1, 1]) {
        // Inner tree row (tight along single-track dirt trail)
        if (rand() < 0.88) {
          const dist = WALL_OFFSET + 1.5 + rand() * 3.8;
          const x = s.point.x + s.right.x * side * dist + (rand() - 0.5) * 1.8;
          const z = s.point.z + s.right.z * side * dist + (rand() - 0.5) * 1.8;
          if (!isNearTrack(x, z, WALL_OFFSET + 1.3) && !isInsideLake(x, z)) {
            treeList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.95 + rand() * 0.85,
              rotY: rand() * Math.PI * 2,
              hueShift: rand(),
            });
          }
        }
        // Second deeper tree row
        if (rand() < 0.72) {
          const dist = WALL_OFFSET + 8.5 + rand() * 18;
          const x = s.point.x + s.right.x * side * dist + (rand() - 0.5) * 5;
          const z = s.point.z + s.right.z * side * dist + (rand() - 0.5) * 5;
          if (!isNearTrack(x, z, WALL_OFFSET + 3.0) && !isInsideLake(x, z)) {
            treeList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 1.1 + rand() * 0.95,
              rotY: rand() * Math.PI * 2,
              hueShift: rand(),
            });
          }
        }
      }

      // Roadside bushes & rocks
      if (i % 2 === 0) {
        const side = rand() > 0.5 ? 1 : -1;
        const dist = WALL_OFFSET + 1.1 + rand() * 6.0;
        const x = s.point.x + s.right.x * side * dist;
        const z = s.point.z + s.right.z * side * dist;
        if (!isNearTrack(x, z, WALL_OFFSET + 0.85) && !isInsideLake(x, z)) {
          if (rand() > 0.35) {
            bushList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.7 + rand() * 0.95,
              hueShift: rand(),
            });
          } else {
            rockList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.55 + rand() * 0.9,
              rotY: rand() * Math.PI * 2,
              hueShift: rand(),
            });
          }
        }
      }

      // Grass tufts along track edges
      for (let g = 0; g < 2; g++) {
        const side = rand() > 0.5 ? 1 : -1;
        const dist = WALL_OFFSET + 0.65 + rand() * 4.5;
        const x = s.point.x + s.right.x * side * dist;
        const z = s.point.z + s.right.z * side * dist;
        if (!isInsideLake(x, z)) {
          grassList.push({
            x,
            y: getTerrainHeight(x, z),
            z,
            scale: 0.7 + rand() * 0.85,
            rotY: rand() * Math.PI,
          });
        }
      }
    }

    // 2. Scatter additional background forest trees across the valley
    for (let i = 0; i < 280; i++) {
      const x = -220 + rand() * 600;
      const z = -260 + rand() * 560;
      if (!isNearTrack(x, z, WALL_OFFSET + 6.5) && !isInsideLake(x, z)) {
        treeList.push({
          x,
          y: getTerrainHeight(x, z),
          z,
          scale: 1.1 + rand() * 1.15,
          rotY: rand() * Math.PI * 2,
          hueShift: rand(),
        });
      }
    }

    return { trees: treeList, rocks: rockList, bushes: bushList, grass: grassList };
  }, []);

  const trunkRef = useRef();
  const foliageLowRef = useRef();
  const foliageMidRef = useRef();
  const foliageTopRef = useRef();
  const rockRef = useRef();
  const bushRef = useRef();
  const grassRef = useRef();

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    trees.forEach((t, i) => {
      // Trunk
      dummy.position.set(t.x, t.y + 2.2 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkRef.current.setMatrixAt(i, dummy.matrix);

      // Lower pine cone
      dummy.position.set(t.x, t.y + 5.0 * t.scale, t.z);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      foliageLowRef.current.setMatrixAt(i, dummy.matrix);

      // Mid pine cone
      dummy.position.set(t.x, t.y + 7.4 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.82, t.scale * 0.9, t.scale * 0.82);
      dummy.updateMatrix();
      foliageMidRef.current.setMatrixAt(i, dummy.matrix);

      // Top pine cone
      dummy.position.set(t.x, t.y + 9.6 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.6, t.scale * 0.8, t.scale * 0.6);
      dummy.updateMatrix();
      foliageTopRef.current.setMatrixAt(i, dummy.matrix);

      // Natural pine color variation (deep forest green -> sunlit olive pine)
      color.setHSL(0.28 + t.hueShift * 0.06, 0.36 + t.hueShift * 0.14, 0.16 + t.hueShift * 0.1);
      foliageLowRef.current.setColorAt(i, color);
      color.offsetHSL(0, 0.02, 0.03);
      foliageMidRef.current.setColorAt(i, color);
      color.offsetHSL(0, 0.02, 0.04);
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
      dummy.position.set(r.x, r.y + 0.3 * r.scale, r.z);
      dummy.rotation.set(0.2, r.rotY, 0.1);
      dummy.scale.set(r.scale * 1.2, r.scale * 0.85, r.scale);
      dummy.updateMatrix();
      rockRef.current.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.08, 0.08, 0.28 + r.hueShift * 0.16);
      rockRef.current.setColorAt(i, color);
    });
    rockRef.current.instanceMatrix.needsUpdate = true;
    if (rockRef.current.instanceColor) rockRef.current.instanceColor.needsUpdate = true;

    bushes.forEach((b, i) => {
      dummy.position.set(b.x, b.y + 0.45 * b.scale, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.scale * 1.2, b.scale * 0.8, b.scale * 1.2);
      dummy.updateMatrix();
      bushRef.current.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.25 + b.hueShift * 0.08, 0.42, 0.22 + b.hueShift * 0.1);
      bushRef.current.setColorAt(i, color);
    });
    bushRef.current.instanceMatrix.needsUpdate = true;
    if (bushRef.current.instanceColor) bushRef.current.instanceColor.needsUpdate = true;

    grass.forEach((g, i) => {
      dummy.position.set(g.x, g.y + 0.25 * g.scale, g.z);
      dummy.rotation.set(0, g.rotY, 0);
      dummy.scale.set(g.scale, g.scale, g.scale);
      dummy.updateMatrix();
      grassRef.current.setMatrixAt(i, dummy.matrix);
    });
    grassRef.current.instanceMatrix.needsUpdate = true;
  }, [trees, rocks, bushes, grass]);

  // Distant mountain peaks around the perimeter
  const mountains = useMemo(() => {
    const peaks = [];
    const count = 22;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const dist = 330 + (i % 3) * 45;
      const x = 85 + Math.cos(angle) * dist;
      const z = 5 + Math.sin(angle) * dist;
      const height = 65 + (i % 4) * 28;
      const radius = 85 + (i % 3) * 25;
      peaks.push({ x, z, height, radius, rotY: angle });
    }
    return peaks;
  }, []);

  return (
    <group>
      {/* Terrain Mesh */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          map={groundTexture}
          roughness={wetness > 0.5 ? 0.65 : 0.92}
          metalness={0.04}
        />
      </mesh>

      {/* Instanced Pine Trees */}
      <instancedMesh
        ref={trunkRef}
        args={[null, null, trees.length]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.28, 0.42, 4.6, 7]} />
        <meshStandardMaterial color="#3b281c" roughness={0.95} />
      </instancedMesh>

      <instancedMesh
        ref={foliageLowRef}
        args={[null, null, trees.length]}
        castShadow
        receiveShadow
      >
        <coneGeometry args={[2.5, 4.8, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.88} />
      </instancedMesh>

      <instancedMesh
        ref={foliageMidRef}
        args={[null, null, trees.length]}
        castShadow
        receiveShadow
      >
        <coneGeometry args={[2.2, 4.4, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </instancedMesh>

      <instancedMesh
        ref={foliageTopRef}
        args={[null, null, trees.length]}
        castShadow
        receiveShadow
      >
        <coneGeometry args={[1.8, 3.8, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </instancedMesh>

      {/* Instanced Rocks */}
      <instancedMesh
        ref={rockRef}
        args={[null, null, rocks.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[0.9, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </instancedMesh>

      {/* Instanced Bushes */}
      <instancedMesh
        ref={bushRef}
        args={[null, null, bushes.length]}
        castShadow
        receiveShadow
      >
        <icosahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>

      {/* Instanced Grass Tufts */}
      <instancedMesh ref={grassRef} args={[null, null, grass.length]}>
        <coneGeometry args={[0.35, 0.7, 4]} />
        <meshStandardMaterial color="#2c5925" roughness={0.9} />
      </instancedMesh>

      {/* Distant Mountain Silhouette Ring */}
      {mountains.map((m, idx) => (
        <mesh
          key={idx}
          position={[m.x, m.height * 0.42 - 8, m.z]}
          rotation={[0, m.rotY, 0]}
        >
          <coneGeometry args={[m.radius, m.height, 6]} />
          <meshStandardMaterial color="#1c2730" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
