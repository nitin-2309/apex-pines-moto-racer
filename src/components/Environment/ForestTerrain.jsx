import React, { useMemo, useRef, useLayoutEffect } from 'react';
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
  const barkTexture = useMemo(() => createBarkTexture(), []);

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

  const { trees, rocks, bushes, grass } = useMemo(() => {
    const rand = mulberry32(4219);
    const treeList = [];
    const rockList = [];
    const bushList = [];
    const grassList = [];

    // 1. Tall moss-bark trees hugging both sides of the narrow dirt path
    for (let i = 0; i < TRACK_SAMPLES.length; i += 2) {
      const s = TRACK_SAMPLES[i];
      for (const side of [-1, 1]) {
        if (rand() < 0.9) {
          const dist = WALL_OFFSET + 1.2 + rand() * 3.5;
          const x = s.point.x + s.right.x * side * dist + (rand() - 0.5) * 1.6;
          const z = s.point.z + s.right.z * side * dist + (rand() - 0.5) * 1.6;
          if (!isNearTrack(x, z, WALL_OFFSET + 1.0) && !isInsideLake(x, z)) {
            treeList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.9 + rand() * 0.75,
              rotY: rand() * Math.PI * 2,
              leanX: (rand() - 0.5) * 0.14,
              leanZ: (rand() - 0.5) * 0.14,
              hueShift: rand(),
            });
          }
        }
        if (rand() < 0.76) {
          const dist = WALL_OFFSET + 7.0 + rand() * 18;
          const x = s.point.x + s.right.x * side * dist + (rand() - 0.5) * 5;
          const z = s.point.z + s.right.z * side * dist + (rand() - 0.5) * 5;
          if (!isNearTrack(x, z, WALL_OFFSET + 2.5) && !isInsideLake(x, z)) {
            treeList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 1.05 + rand() * 0.9,
              rotY: rand() * Math.PI * 2,
              leanX: (rand() - 0.5) * 0.12,
              leanZ: (rand() - 0.5) * 0.12,
              hueShift: rand(),
            });
          }
        }
      }

      // Mossy boulders & bright forest ferns lining the path
      if (i % 2 === 0) {
        const side = rand() > 0.5 ? 1 : -1;
        const dist = WALL_OFFSET + 0.5 + rand() * 5.0;
        const x = s.point.x + s.right.x * side * dist;
        const z = s.point.z + s.right.z * side * dist;
        if (!isNearTrack(x, z, WALL_OFFSET + 0.35) && !isInsideLake(x, z)) {
          if (rand() > 0.32) {
            bushList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.65 + rand() * 0.95,
              hueShift: rand(),
            });
          } else {
            rockList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.55 + rand() * 0.85,
              rotY: rand() * Math.PI * 2,
              hueShift: rand(),
            });
          }
        }
      }

      // Bright green moss/fern tufts along path edge
      for (let g = 0; g < 2; g++) {
        const side = rand() > 0.5 ? 1 : -1;
        const dist = WALL_OFFSET + 0.3 + rand() * 3.8;
        const x = s.point.x + s.right.x * side * dist;
        const z = s.point.z + s.right.z * side * dist;
        if (!isInsideLake(x, z)) {
          grassList.push({
            x,
            y: getTerrainHeight(x, z),
            z,
            scale: 0.7 + rand() * 0.9,
            rotY: rand() * Math.PI,
          });
        }
      }
    }

    // 2. Background forest trees across the valley
    for (let i = 0; i < 280; i++) {
      const x = -220 + rand() * 600;
      const z = -260 + rand() * 560;
      if (!isNearTrack(x, z, WALL_OFFSET + 5.5) && !isInsideLake(x, z)) {
        treeList.push({
          x,
          y: getTerrainHeight(x, z),
          z,
          scale: 1.1 + rand() * 1.1,
          rotY: rand() * Math.PI * 2,
          leanX: (rand() - 0.5) * 0.1,
          leanZ: (rand() - 0.5) * 0.1,
          hueShift: rand(),
        });
      }
    }

    return { trees: treeList, rocks: rockList, bushes: bushList, grass: grassList };
  }, []);

  const trunkRef = useRef();
  const canopyLowRef = useRef();
  const canopyTopRef = useRef();
  const rockRef = useRef();
  const bushRef = useRef();
  const grassRef = useRef();

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    trees.forEach((t, i) => {
      // Tall natural tree trunk with slight organic lean
      dummy.position.set(t.x, t.y + 6.5 * t.scale, t.z);
      dummy.rotation.set(t.leanX, t.rotY, t.leanZ);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkRef.current.setMatrixAt(i, dummy.matrix);

      // Overhead sunlit leaf canopy (lower broad crown)
      dummy.position.set(t.x + t.leanZ * 4, t.y + 12.2 * t.scale, t.z - t.leanX * 4);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scale * 1.35, t.scale * 0.85, t.scale * 1.35);
      dummy.updateMatrix();
      canopyLowRef.current.setMatrixAt(i, dummy.matrix);

      // Upper sunlit leaf crown
      dummy.position.set(t.x + t.leanZ * 5, t.y + 15.2 * t.scale, t.z - t.leanX * 5);
      dummy.scale.set(t.scale * 1.05, t.scale * 0.8, t.scale * 1.05);
      dummy.updateMatrix();
      canopyTopRef.current.setMatrixAt(i, dummy.matrix);

      // Sunlit forest canopy greens (warm lime-green to rich emerald)
      color.setHSL(0.23 + t.hueShift * 0.06, 0.56, 0.34 + t.hueShift * 0.14);
      canopyLowRef.current.setColorAt(i, color);
      color.offsetHSL(-0.01, 0.04, 0.07);
      canopyTopRef.current.setColorAt(i, color);
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;
    canopyLowRef.current.instanceMatrix.needsUpdate = true;
    canopyTopRef.current.instanceMatrix.needsUpdate = true;
    if (canopyLowRef.current.instanceColor) canopyLowRef.current.instanceColor.needsUpdate = true;
    if (canopyTopRef.current.instanceColor) canopyTopRef.current.instanceColor.needsUpdate = true;

    rocks.forEach((r, i) => {
      dummy.position.set(r.x, r.y + 0.28 * r.scale, r.z);
      dummy.rotation.set(0.2, r.rotY, 0.1);
      dummy.scale.set(r.scale * 1.25, r.scale * 0.8, r.scale);
      dummy.updateMatrix();
      rockRef.current.setMatrixAt(i, dummy.matrix);
      // Moss-tinted forest rocks
      color.setHSL(0.22, 0.18 + r.hueShift * 0.15, 0.3 + r.hueShift * 0.12);
      rockRef.current.setColorAt(i, color);
    });
    rockRef.current.instanceMatrix.needsUpdate = true;
    if (rockRef.current.instanceColor) rockRef.current.instanceColor.needsUpdate = true;

    bushes.forEach((b, i) => {
      dummy.position.set(b.x, b.y + 0.42 * b.scale, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.scale * 1.3, b.scale * 0.72, b.scale * 1.3);
      dummy.updateMatrix();
      bushRef.current.setMatrixAt(i, dummy.matrix);
      // Bright sunlit moss mounds & ferns
      color.setHSL(0.22 + b.hueShift * 0.05, 0.58, 0.34 + b.hueShift * 0.14);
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
      {/* Mossy Forest Floor Terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          map={groundTexture}
          roughness={wetness > 0.7 ? 0.65 : 0.9}
          metalness={0.03}
        />
      </mesh>

      {/* Tall Bark-Textured Forest Trunks */}
      <instancedMesh
        ref={trunkRef}
        args={[null, null, trees.length]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.32, 0.56, 13.5, 8]} />
        <meshStandardMaterial map={barkTexture} roughness={0.94} />
      </instancedMesh>

      {/* Broad Sunlit Overhead Leaf Canopy */}
      <instancedMesh
        ref={canopyLowRef}
        args={[null, null, trees.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[3.4, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.82} />
      </instancedMesh>

      <instancedMesh
        ref={canopyTopRef}
        args={[null, null, trees.length]}
        castShadow
      >
        <dodecahedronGeometry args={[2.7, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.8} />
      </instancedMesh>

      {/* Moss-Covered Forest Rocks */}
      <instancedMesh
        ref={rockRef}
        args={[null, null, rocks.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[0.9, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={0.88} />
      </instancedMesh>

      {/* Lush Moss Mounds & Ferns */}
      <instancedMesh
        ref={bushRef}
        args={[null, null, bushes.length]}
        castShadow
        receiveShadow
      >
        <icosahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} />
      </instancedMesh>

      {/* Bright Grass & Fern Tufts */}
      <instancedMesh ref={grassRef} args={[null, null, grass.length]}>
        <coneGeometry args={[0.38, 0.75, 4]} />
        <meshStandardMaterial color="#588f24" roughness={0.88} />
      </instancedMesh>

      {/* Distant Mountain Silhouette Ring */}
      {mountains.map((m, idx) => (
        <mesh
          key={idx}
          position={[m.x, m.height * 0.42 - 8, m.z]}
          rotation={[0, m.rotY, 0]}
        >
          <coneGeometry args={[m.radius, m.height, 6]} />
          <meshStandardMaterial color="#2b3f36" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
