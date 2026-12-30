import React, { useMemo } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import {
  TRACK_CURVE,
  TRACK_SAMPLES,
  PUDDLES,
  createRoadTexture,
} from '../../game/trackUtils';
import { TRACK_HALF_WIDTH } from '../../game/constants';

export default function Track({ wetness = 0.45 }) {
  const roadTexture = useMemo(() => createRoadTexture(wetness), [wetness]);

  // Continuous winding mountain road with natural subtle width variations
  const { roadGeometry, shoulderLeftGeo, shoulderRightGeo } = useMemo(() => {
    const segments = 640;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    const sLeftPos = [];
    const sRightPos = [];
    const sIndices = [];

    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= segments; i++) {
      const t = (i % segments) / segments;
      const point = TRACK_CURVE.getPointAt(t);
      const tangent = TRACK_CURVE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

      // Natural width variation along mountain pass (narrower on steep climbs, wider on bends)
      const widthMod = 1.0 + Math.sin(t * Math.PI * 10) * 0.12;
      const halfW = TRACK_HALF_WIDTH * widthMod;

      const leftEdge = point.clone().addScaledVector(right, -halfW);
      const rightEdge = point.clone().addScaledVector(right, halfW);

      positions.push(leftEdge.x, leftEdge.y + 0.02, leftEdge.z);
      positions.push(rightEdge.x, rightEdge.y + 0.02, rightEdge.z);

      normals.push(normal.x, normal.y, normal.z);
      normals.push(normal.x, normal.y, normal.z);

      const v = i / segments;
      uvs.push(0, v);
      uvs.push(1, v);

      // Natural gravel/dirt shoulder verges
      const leftOuter = point.clone().addScaledVector(right, -(halfW + 1.6));
      const rightOuter = point.clone().addScaledVector(right, halfW + 1.6);

      sLeftPos.push(leftOuter.x, leftOuter.y - 0.12, leftOuter.z);
      sLeftPos.push(leftEdge.x, leftEdge.y + 0.015, leftEdge.z);

      sRightPos.push(rightEdge.x, rightEdge.y + 0.015, rightEdge.z);
      sRightPos.push(rightOuter.x, rightOuter.y - 0.12, rightOuter.z);

      if (i < segments) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);

        sIndices.push(base, base + 1, base + 2);
        sIndices.push(base + 1, base + 3, base + 2);
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    rGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    rGeo.setIndex(indices);
    rGeo.computeVertexNormals();

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(sLeftPos, 3));
    lGeo.setIndex(sIndices);
    lGeo.computeVertexNormals();

    const rShGeo = new THREE.BufferGeometry();
    rShGeo.setAttribute('position', new THREE.Float32BufferAttribute(sRightPos, 3));
    rShGeo.setIndex(sIndices);
    rShGeo.computeVertexNormals();

    return { roadGeometry: rGeo, shoulderLeftGeo: lGeo, shoulderRightGeo: rShGeo };
  }, []);

  // Occasional weathered stone/concrete parapet blocks on steep mountain drop-offs
  const parapetBlocks = useMemo(() => {
    const blocks = [];
    for (let i = 0; i < TRACK_SAMPLES.length; i += 8) {
      const s = TRACK_SAMPLES[i];
      if (s.point.y > 10 && (s.curvature > 0.08 || i % 16 === 0)) {
        const pos = s.point.clone().addScaledVector(s.right, -(TRACK_HALF_WIDTH + 0.75));
        blocks.push({
          pos,
          rotY: Math.atan2(s.tangent.x, s.tangent.z),
        });
      }
    }
    return blocks;
  }, []);

  return (
    <group>
      {/* Weathered Mountain Asphalt Road */}
      <mesh geometry={roadGeometry} receiveShadow>
        <meshStandardMaterial
          map={roadTexture}
          roughness={wetness > 0.7 ? 0.24 : 0.72}
          metalness={wetness > 0.7 ? 0.3 : 0.06}
          envMapIntensity={wetness > 0.7 ? 1.5 : 0.7}
        />
      </mesh>

      {/* Natural Gravel & Dirt Road Verges */}
      <mesh geometry={shoulderLeftGeo} receiveShadow>
        <meshStandardMaterial color="#524638" roughness={0.95} />
      </mesh>
      <mesh geometry={shoulderRightGeo} receiveShadow>
        <meshStandardMaterial color="#524638" roughness={0.95} />
      </mesh>

      {/* Weathered Mountain Stone Parapet Blocks on Cliff Edges */}
      {parapetBlocks.map((b, idx) => (
        <mesh
          key={idx}
          position={[b.pos.x, b.pos.y + 0.32, b.pos.z]}
          rotation={[0, b.rotY, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.38, 0.65, 1.35]} />
          <meshStandardMaterial color="#6e7173" roughness={0.9} />
        </mesh>
      ))}

      {/* Reflective Mountain Road Puddles */}
      {PUDDLES.map((puddle) => (
        <mesh
          key={puddle.id}
          position={[puddle.position.x, puddle.position.y, puddle.position.z]}
          rotation={[-Math.PI / 2, 0, puddle.rotationY]}
          receiveShadow
        >
          <circleGeometry args={[puddle.radius, 22]} />
          <meshStandardMaterial
            color="#22303a"
            roughness={0.03}
            metalness={0.94}
            envMapIntensity={2.4}
          />
        </mesh>
      ))}

      {/* Natural Mountain River Stream in the Valley Below with Planar Reflections */}
      <mesh position={[-145, -3.2, -25]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[56, 40]} />
        <MeshReflectorMaterial
          resolution={192}
          mixBlur={0.25}
          mixStrength={1.5}
          roughness={0.06}
          color="#24404d"
          metalness={0.86}
          mirror={0.8}
        />
      </mesh>
    </group>
  );
}
