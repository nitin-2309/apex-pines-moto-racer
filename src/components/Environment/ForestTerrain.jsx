import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  TRACK_SAMPLES,
  getTerrainHeight,
  createGroundTexture,
  createBarkTexture,
  createPineFoliageTexture,
  createBroadleafTexture,
} from '../../game/trackUtils';
import { WALL_OFFSET } from '../../game/constants';
import { worldCollisionGrid } from '../../game/collisionSystem';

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

  return (
    <group position={[92, 16, 175]} rotation={[0, -0.6, 0]}>
      <mesh position={[0, 12, -3]} castShadow receiveShadow>
        <dodecahedronGeometry args={[14, 1]} />
        <meshStandardMaterial color="#55585b" roughness={0.95} />
      </mesh>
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
      <mesh position={[0, -1.2, 7.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7.5, 20]} />
        <meshStandardMaterial color="#2a4b5c" roughness={0.08} metalness={0.85} />
      </mesh>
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
      { x: -24, z: 85, rotY: 0.45, scale: 1.0 },
      { x: -35, z: 98, rotY: 0.72, scale: 0.85 },
      { x: 168, z: -98, rotY: -0.9, scale: 0.95 },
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
            <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
              <boxGeometry args={[6.2, 3.6, 5.0]} />
              <meshStandardMaterial color="#8c8376" roughness={0.92} />
            </mesh>
            <mesh position={[0, 2.2, 2.55]} castShadow>
              <boxGeometry args={[6.4, 0.35, 0.6]} />
              <meshStandardMaterial color="#4a3525" roughness={0.88} />
            </mesh>
            <mesh position={[0, 4.7, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[4.9, 2.6, 4]} />
              <meshStandardMaterial color="#3c424a" roughness={0.85} />
            </mesh>
            <mesh position={[1.4, 1.9, 2.52]}>
              <planeGeometry args={[0.9, 1.0]} />
              <meshStandardMaterial color="#ffd699" emissive="#ffaa44" emissiveIntensity={0.9} />
            </mesh>
            <mesh position={[-1.4, 1.9, 2.52]}>
              <planeGeometry args={[0.9, 1.0]} />
              <meshStandardMaterial color="#ffd699" emissive="#ffaa44" emissiveIntensity={0.9} />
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
  const pineFoliageTex = useMemo(() => createPineFoliageTexture(), []);
  const broadleafTex = useMemo(() => createBroadleafTexture(), []);

  // High-resolution continuous Himalayan mountain terrain mesh (no cone peaks!)
  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1050, 1050, 150, 150);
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

  const {
    pineTrees,
    broadleafTrees,
    branches,
    pineClusters,
    broadleafClusters,
    rocks,
    bushes,
    grass,
    logs,
    fallenLeaves,
  } = useMemo(() => {
    const rand = mulberry32(7331);
    const pTrees = [];
    const bTrees = [];
    const branchList = [];
    const pClusters = [];
    const bClusters = [];
    const rockList = [];
    const bushList = [];
    const grassList = [];
    const logList = [];
    const leafList = [];

    const addTree = (x, z, scale, widthScale, isBroadleaf) => {
      const y = getTerrainHeight(x, z);
      const leanX = (rand() - 0.5) * 0.1;
      const leanZ = (rand() - 0.5) * 0.1;
      const rotY = rand() * Math.PI * 2;
      const hueShift = rand();
      const trunkH = 9.5 * scale;

      const treeObj = { x, y, z, scale, widthScale, rotY, leanX, leanZ, hueShift };
      if (isBroadleaf) {
        bTrees.push(treeObj);
      } else {
        pTrees.push(treeObj);
      }

      // Generate 3D branches & 3D crossed foliage clusters along the upper trunk
      const branchCount = isBroadleaf ? 5 : 7;
      for (let b = 0; b < branchCount; b++) {
        const hFrac = 0.35 + (b / branchCount) * 0.62;
        const angle = rotY + b * 2.39996 + (rand() - 0.5) * 0.4; // Golden angle spiral
        const bLen = (isBroadleaf ? 2.6 : 2.8 * (1.15 - hFrac * 0.6)) * scale;
        const bx = x + Math.cos(angle) * (bLen * 0.45);
        const by = y + trunkH * hFrac;
        const bz = z + Math.sin(angle) * (bLen * 0.45);

        branchList.push({
          x: bx,
          y: by,
          z: bz,
          rotY: -angle,
          tilt: isBroadleaf ? 0.55 + rand() * 0.3 : 1.15 + rand() * 0.25,
          len: bLen,
          thick: 0.11 * scale * (1.2 - hFrac * 0.5),
        });

        // Two crossed 3D foliage cards per branch tip for volumetric 3D leaves/needles
        const tipX = x + Math.cos(angle) * (bLen * 0.78);
        const tipY = by + (isBroadleaf ? 0.7 : 0.15) * scale;
        const tipZ = z + Math.sin(angle) * (bLen * 0.78);
        const cSize = (isBroadleaf ? 3.2 : 3.4 * (1.15 - hFrac * 0.55)) * scale;

        const targetArr = isBroadleaf ? bClusters : pClusters;
        targetArr.push({ x: tipX, y: tipY, z: tipZ, rotY: angle, rotX: 0.2, size: cSize, hueShift });
        targetArr.push({
          x: tipX,
          y: tipY,
          z: tipZ,
          rotY: angle + Math.PI / 2,
          rotX: -0.2,
          size: cSize,
          hueShift,
        });
      }

      // Crown top cluster
      const topArr = isBroadleaf ? bClusters : pClusters;
      topArr.push({
        x,
        y: y + trunkH * 0.98,
        z,
        rotY: rotY,
        rotX: 0.15,
        size: 2.6 * scale,
        hueShift,
      });
      topArr.push({
        x,
        y: y + trunkH * 0.98,
        z,
        rotY: rotY + Math.PI / 2,
        rotX: -0.15,
        size: 2.6 * scale,
        hueShift,
      });
    };

    // 1. Dense forest corridor along mountain slopes (exposing occasional cliff overlooks)
    for (let i = 0; i < TRACK_SAMPLES.length; i += 4) {
      const s = TRACK_SAMPLES[i];
      for (const side of [-1, 1]) {
        if (side === -1 && s.point.y > 28 && rand() < 0.72) continue;

        if (rand() < 0.85) {
          const dist = WALL_OFFSET + 2.4 + rand() * 8.5;
          const x = s.point.x + s.right.x * side * dist + (rand() - 0.5) * 3.0;
          const z = s.point.z + s.right.z * side * dist + (rand() - 0.5) * 3.0;
          if (!isNearTrack(x, z, WALL_OFFSET + 2.0) && !isInsideRiver(x, z)) {
            addTree(x, z, 0.85 + rand() * 0.95, 0.85 + rand() * 0.35, rand() < 0.28);
          }
        }
        if (rand() < 0.65) {
          const dist = WALL_OFFSET + 12 + rand() * 22;
          const x = s.point.x + s.right.x * side * dist + (rand() - 0.5) * 5;
          const z = s.point.z + s.right.z * side * dist + (rand() - 0.5) * 5;
          if (!isNearTrack(x, z, WALL_OFFSET + 3.0) && !isInsideRiver(x, z)) {
            addTree(x, z, 1.0 + rand() * 1.1, 0.85 + rand() * 0.35, rand() < 0.22);
          }
        }
      }

      // Rocks, stones, and shrubs near the road
      if (i % 3 === 0) {
        const side = rand() > 0.5 ? 1 : -1;
        const dist = WALL_OFFSET + 0.85 + rand() * 7.0;
        const x = s.point.x + s.right.x * side * dist;
        const z = s.point.z + s.right.z * side * dist;
        if (!isNearTrack(x, z, WALL_OFFSET + 0.6) && !isInsideRiver(x, z)) {
          if (rand() > 0.45) {
            rockList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.55 + rand() * 1.45,
              rotY: rand() * Math.PI * 2,
              hueShift: rand(),
            });
          } else {
            bushList.push({
              x,
              y: getTerrainHeight(x, z),
              z,
              scale: 0.55 + rand() * 0.9,
              hueShift: rand(),
            });
          }
        }
      }

      // Fallen branches / logs
      if (i % 22 === 0 && rand() > 0.25) {
        const side = rand() > 0.5 ? 1 : -1;
        const dist = WALL_OFFSET + 1.8 + rand() * 5.5;
        const x = s.point.x + s.right.x * side * dist;
        const z = s.point.z + s.right.z * side * dist;
        if (!isNearTrack(x, z, WALL_OFFSET + 1.2) && !isInsideRiver(x, z)) {
          logList.push({
            x,
            y: getTerrainHeight(x, z) + 0.14,
            z,
            rotY: rand() * Math.PI,
            scale: 0.8 + rand() * 0.85,
          });
        }
      }

      // Wild grass tufts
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

      // Fallen leaves scattered along road edges & forest floor
      for (let lf = 0; lf < 2; lf++) {
        const lSide = rand() > 0.5 ? 1 : -1;
        const lDist = 1.6 + rand() * 6.0;
        const lx = s.point.x + s.right.x * lSide * lDist;
        const lz = s.point.z + s.right.z * lSide * lDist;
        leafList.push({
          x: lx,
          y: lDist < WALL_OFFSET ? s.point.y + 0.035 : getTerrainHeight(lx, lz) + 0.04,
          z: lz,
          rotY: rand() * Math.PI * 2,
          scale: 0.16 + rand() * 0.18,
          hueShift: rand(),
        });
      }
    }

    // 2. Background forest trees across hillsides
    for (let i = 0; i < 180; i++) {
      const x = -220 + rand() * 680;
      const z = -280 + rand() * 620;
      if (!isNearTrack(x, z, WALL_OFFSET + 7.5) && !isInsideRiver(x, z)) {
        addTree(x, z, 1.0 + rand() * 1.2, 0.85 + rand() * 0.35, rand() < 0.25);
      }
    }

    return {
      pineTrees: pTrees,
      broadleafTrees: bTrees,
      branches: branchList,
      pineClusters: pClusters,
      broadleafClusters: bClusters,
      rocks: rockList,
      bushes: bushList,
      grass: grassList,
      logs: logList,
      fallenLeaves: leafList,
    };
  }, []);

  const allTrees = useMemo(() => [...pineTrees, ...broadleafTrees], [pineTrees, broadleafTrees]);

  const trunkRef = useRef();
  const branchRef = useRef();
  const pineClusterRef = useRef();
  const broadleafClusterRef = useRef();
  const rockRef = useRef();
  const bushRef = useRef();
  const grassRef = useRef();
  const logRef = useRef();
  const leafRef = useRef();

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // Populate Spatial Collision Grid for trees & large rocks
    worldCollisionGrid.clear();

    allTrees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 4.7 * t.scale, t.z);
      dummy.rotation.set(t.leanX, t.rotY, t.leanZ);
      dummy.scale.set(t.scale * t.widthScale, t.scale, t.scale * t.widthScale);
      dummy.updateMatrix();
      trunkRef.current.setMatrixAt(i, dummy.matrix);
      worldCollisionGrid.insert(t.x, t.z, 0.42 * t.scale * t.widthScale, 'tree');
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;

    branches.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.rotY, b.tilt);
      dummy.scale.set(b.thick * 10, b.len, b.thick * 10);
      dummy.updateMatrix();
      branchRef.current.setMatrixAt(i, dummy.matrix);
    });
    branchRef.current.instanceMatrix.needsUpdate = true;

    pineClusters.forEach((c, i) => {
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(c.rotX, c.rotY, 0);
      dummy.scale.set(c.size, c.size, c.size);
      dummy.updateMatrix();
      pineClusterRef.current.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.28 + c.hueShift * 0.05, 0.32, 0.35 + c.hueShift * 0.16);
      pineClusterRef.current.setColorAt(i, color);
    });
    pineClusterRef.current.instanceMatrix.needsUpdate = true;
    if (pineClusterRef.current.instanceColor) pineClusterRef.current.instanceColor.needsUpdate = true;

    broadleafClusters.forEach((c, i) => {
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(c.rotX, c.rotY, 0);
      dummy.scale.set(c.size, c.size, c.size);
      dummy.updateMatrix();
      broadleafClusterRef.current.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.24 + c.hueShift * 0.07, 0.38, 0.38 + c.hueShift * 0.18);
      broadleafClusterRef.current.setColorAt(i, color);
    });
    broadleafClusterRef.current.instanceMatrix.needsUpdate = true;
    if (broadleafClusterRef.current.instanceColor) broadleafClusterRef.current.instanceColor.needsUpdate = true;

    rocks.forEach((r, i) => {
      dummy.position.set(r.x, r.y + 0.35 * r.scale, r.z);
      dummy.rotation.set(0.2, r.rotY, 0.1);
      dummy.scale.set(r.scale * 1.3, r.scale * 0.85, r.scale);
      dummy.updateMatrix();
      rockRef.current.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.08, 0.06, 0.3 + r.hueShift * 0.15);
      rockRef.current.setColorAt(i, color);
      if (r.scale > 0.85) {
        worldCollisionGrid.insert(r.x, r.z, 0.85 * r.scale, 'rock');
      }
    });
    rockRef.current.instanceMatrix.needsUpdate = true;
    if (rockRef.current.instanceColor) rockRef.current.instanceColor.needsUpdate = true;

    bushes.forEach((b, i) => {
      dummy.position.set(b.x, b.y + 0.4 * b.scale, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.scale * 1.25, b.scale * 0.75, b.scale * 1.25);
      dummy.updateMatrix();
      bushRef.current.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.26 + b.hueShift * 0.06, 0.32, 0.22 + b.hueShift * 0.1);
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

    fallenLeaves.forEach((lf, i) => {
      dummy.position.set(lf.x, lf.y, lf.z);
      dummy.rotation.set(-Math.PI / 2, 0, lf.rotY);
      dummy.scale.set(lf.scale, lf.scale * 0.65, lf.scale);
      dummy.updateMatrix();
      leafRef.current.setMatrixAt(i, dummy.matrix);
      // Mix of dry amber, russet brown, and damp olive leaves
      color.setHSL(0.08 + lf.hueShift * 0.1, 0.45, wetness > 0.7 ? 0.2 : 0.32);
      leafRef.current.setColorAt(i, color);
    });
    leafRef.current.instanceMatrix.needsUpdate = true;
    if (leafRef.current.instanceColor) leafRef.current.instanceColor.needsUpdate = true;
  }, [allTrees, branches, pineClusters, broadleafClusters, rocks, bushes, grass, logs, fallenLeaves, wetness]);

  // Subtle mountain wind sway on grass & foliage
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (grassRef.current) {
      grassRef.current.rotation.z = Math.sin(t * 1.6) * 0.004;
    }
    if (pineClusterRef.current) {
      pineClusterRef.current.rotation.z = Math.sin(t * 0.85) * 0.0025;
    }
    if (broadleafClusterRef.current) {
      broadleafClusterRef.current.rotation.z = Math.sin(t * 0.95 + 1.0) * 0.003;
    }
  });

  return (
    <group>
      {/* Continuous Himalayan Mountain Terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          map={groundTexture}
          roughness={wetness > 0.7 ? 0.65 : 0.92}
          metalness={0.03}
        />
      </mesh>

      {/* Real 3D Tree Trunks */}
      <instancedMesh ref={trunkRef} args={[null, null, allTrees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.42, 9.6, 8]} />
        <meshStandardMaterial map={barkTexture} roughness={0.95} />
      </instancedMesh>

      {/* Real 3D Tree Branches */}
      <instancedMesh ref={branchRef} args={[null, null, branches.length]} castShadow>
        <cylinderGeometry args={[0.04, 0.1, 1.0, 5]} />
        <meshStandardMaterial map={barkTexture} roughness={0.95} />
      </instancedMesh>

      {/* 3D Pine Needle Bough Clusters */}
      <instancedMesh ref={pineClusterRef} args={[null, null, pineClusters.length]} castShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={pineFoliageTex}
          alphaTest={0.38}
          side={THREE.DoubleSide}
          roughness={0.85}
        />
      </instancedMesh>

      {/* 3D Broadleaf Oak/Maple Foliage Clusters */}
      <instancedMesh ref={broadleafClusterRef} args={[null, null, broadleafClusters.length]} castShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={broadleafTex}
          alphaTest={0.38}
          side={THREE.DoubleSide}
          roughness={0.82}
        />
      </instancedMesh>

      {/* Rocks, Shrubs, Grass, Fallen Logs & Fallen Leaves */}
      <instancedMesh ref={rockRef} args={[null, null, rocks.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.9, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>

      <instancedMesh ref={bushRef} args={[null, null, bushes.length]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>

      <instancedMesh ref={grassRef} args={[null, null, grass.length]}>
        <coneGeometry args={[0.3, 0.65, 4]} />
        <meshStandardMaterial color="#4a5d32" roughness={0.9} />
      </instancedMesh>

      <instancedMesh ref={logRef} args={[null, null, logs.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.19, 3.2, 7]} />
        <meshStandardMaterial map={barkTexture} roughness={0.95} />
      </instancedMesh>

      <instancedMesh ref={leafRef} args={[null, null, fallenLeaves.length]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} side={THREE.DoubleSide} />
      </instancedMesh>

      <Waterfall />
      <MountainHouses />
    </group>
  );
}
