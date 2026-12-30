import React, { useMemo } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import {
  TRACK_CURVE,
  PUDDLES,
  createRoadTexture,
} from '../../game/trackUtils';
import { TRACK_HALF_WIDTH } from '../../game/constants';

export default function Track({ wetness = 0.45 }) {
  const roadTexture = useMemo(() => createRoadTexture(wetness), [wetness]);

  // Continuous winding mountain road with organic irregular edges & 900 segments for crisp hairpins
  const { roadGeometry, shoulderLeftGeo, shoulderRightGeo } = useMemo(() => {
    const segments = 900;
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

      // Organic irregular mountain-road edges (erosion, rock encroachment, widening at hairpins)
      const leftJitter = Math.sin(i * 0.37) * 0.28 + Math.cos(i * 0.91) * 0.14;
      const rightJitter = Math.cos(i * 0.43) * 0.28 + Math.sin(i * 0.83) * 0.14;
      const leftW = TRACK_HALF_WIDTH + leftJitter;
      const rightW = TRACK_HALF_WIDTH + rightJitter;

      const leftEdge = point.clone().addScaledVector(right, -leftW);
      const rightEdge = point.clone().addScaledVector(right, rightW);

      positions.push(leftEdge.x, leftEdge.y + 0.025, leftEdge.z);
      positions.push(rightEdge.x, rightEdge.y + 0.025, rightEdge.z);

      normals.push(normal.x, normal.y, normal.z);
      normals.push(normal.x, normal.y, normal.z);

      const v = i / segments;
      uvs.push(0, v);
      uvs.push(1, v);

      // Irregular dirt/gravel erosion embankment skirts embedding road into terrain (zero gaps)
      const leftOuter = point.clone().addScaledVector(right, -(leftW + 3.2 + Math.sin(i * 0.5) * 0.45));
      const rightOuter = point.clone().addScaledVector(right, rightW + 3.2 + Math.cos(i * 0.6) * 0.45);

      sLeftPos.push(leftOuter.x, leftOuter.y - 1.15, leftOuter.z);
      sLeftPos.push(leftEdge.x, leftEdge.y + 0.015, leftEdge.z);

      sRightPos.push(rightEdge.x, rightEdge.y + 0.015, rightEdge.z);
      sRightPos.push(rightOuter.x, rightOuter.y - 1.15, rightOuter.z);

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

  return (
    <group>
      {/* Weathered Mountain Road Surface */}
      <mesh geometry={roadGeometry} receiveShadow>
        <meshStandardMaterial
          map={roadTexture}
          roughness={wetness > 0.7 ? 0.24 : 0.74}
          metalness={wetness > 0.7 ? 0.28 : 0.05}
          envMapIntensity={wetness > 0.7 ? 1.4 : 0.65}
        />
      </mesh>

      {/* Natural Eroded Gravel & Dirt Verges */}
      <mesh geometry={shoulderLeftGeo} receiveShadow>
        <meshStandardMaterial color="#54483a" roughness={0.96} />
      </mesh>
      <mesh geometry={shoulderRightGeo} receiveShadow>
        <meshStandardMaterial color="#54483a" roughness={0.96} />
      </mesh>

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

      {/* Natural Mountain River Stream in the Deep Valley Below */}
      <mesh position={[-145, -11.5, -25]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[58, 40]} />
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
