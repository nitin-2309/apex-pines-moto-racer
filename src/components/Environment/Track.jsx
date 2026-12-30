import React, { useMemo } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import {
  TRACK_CURVE,
  TRACK_SAMPLES,
  PUDDLES,
  createRoadTexture,
  createCheckeredTexture,
} from '../../game/trackUtils';
import { ROAD_WIDTH, TRACK_HALF_WIDTH, WALL_OFFSET } from '../../game/constants';

export default function Track({ wetness = 1.0 }) {
  const roadTexture = useMemo(() => createRoadTexture(wetness), [wetness]);
  const checkeredTexture = useMemo(() => createCheckeredTexture(), []);

  // Build continuous closed ribbon geometry for the asphalt road + shoulder curbs
  const { roadGeometry, leftCurbGeometry, rightCurbGeometry } = useMemo(() => {
    const segments = 500;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    const leftCurbPos = [];
    const rightCurbPos = [];
    const curbIndices = [];

    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= segments; i++) {
      const t = (i % segments) / segments;
      const point = TRACK_CURVE.getPointAt(t);
      const tangent = TRACK_CURVE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

      const leftEdge = point.clone().addScaledVector(right, -TRACK_HALF_WIDTH);
      const rightEdge = point.clone().addScaledVector(right, TRACK_HALF_WIDTH);

      positions.push(leftEdge.x, leftEdge.y + 0.02, leftEdge.z);
      positions.push(rightEdge.x, rightEdge.y + 0.02, rightEdge.z);

      normals.push(normal.x, normal.y, normal.z);
      normals.push(normal.x, normal.y, normal.z);

      const v = i / segments;
      uvs.push(0, v);
      uvs.push(1, v);

      // Shoulder curbs / gravel verges
      const leftOuter = point.clone().addScaledVector(right, -(WALL_OFFSET + 0.6));
      const rightOuter = point.clone().addScaledVector(right, WALL_OFFSET + 0.6);

      leftCurbPos.push(leftOuter.x, leftOuter.y - 0.04, leftOuter.z);
      leftCurbPos.push(leftEdge.x, leftEdge.y + 0.015, leftEdge.z);

      rightCurbPos.push(rightEdge.x, rightEdge.y + 0.015, rightEdge.z);
      rightCurbPos.push(rightOuter.x, rightOuter.y - 0.04, rightOuter.z);

      if (i < segments) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);

        curbIndices.push(base, base + 1, base + 2);
        curbIndices.push(base + 1, base + 3, base + 2);
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    rGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    rGeo.setIndex(indices);
    rGeo.computeVertexNormals();

    const lCurb = new THREE.BufferGeometry();
    lCurb.setAttribute('position', new THREE.Float32BufferAttribute(leftCurbPos, 3));
    lCurb.setIndex(curbIndices);
    lCurb.computeVertexNormals();

    const rCurb = new THREE.BufferGeometry();
    rCurb.setAttribute('position', new THREE.Float32BufferAttribute(rightCurbPos, 3));
    rCurb.setIndex(curbIndices);
    rCurb.computeVertexNormals();

    return { roadGeometry: rGeo, leftCurbGeometry: lCurb, rightCurbGeometry: rCurb };
  }, []);

  // Guardrail posts & sharp-turn rally chevron markers
  const { postData, chevronData } = useMemo(() => {
    const posts = [];
    const chevrons = [];
    for (let i = 0; i < TRACK_SAMPLES.length; i += 6) {
      const s = TRACK_SAMPLES[i];
      if (s.curvature > 0.075 || i % 18 === 0) {
        const leftPos = s.point.clone().addScaledVector(s.right, -(WALL_OFFSET + 0.15));
        const rightPos = s.point.clone().addScaledVector(s.right, WALL_OFFSET + 0.15);
        posts.push({ pos: leftPos, rotY: Math.atan2(s.tangent.x, s.tangent.z) });
        posts.push({ pos: rightPos, rotY: Math.atan2(s.tangent.x, s.tangent.z) });
      }
      // Sharp U-turn / hairpin chevron boards
      if (s.curvature > 0.135 && i % 12 === 0) {
        const nextSample = TRACK_SAMPLES[(i + 8) % TRACK_SAMPLES.length];
        const turnCross = s.tangent.x * nextSample.tangent.z - s.tangent.z * nextSample.tangent.x;
        const outsideSide = turnCross > 0 ? -1 : 1;
        const signPos = s.point.clone().addScaledVector(s.right, outsideSide * (WALL_OFFSET + 0.8));
        chevrons.push({
          pos: signPos,
          rotY: Math.atan2(s.tangent.x, s.tangent.z),
        });
      }
    }
    return { postData: posts, chevronData: chevrons };
  }, []);

  // Start / Finish Gantry transform at t = 0
  const startTransform = useMemo(() => {
    const p = TRACK_CURVE.getPointAt(0);
    const tan = TRACK_CURVE.getTangentAt(0).normalize();
    const rotY = Math.atan2(tan.x, tan.z);
    return { position: [p.x, p.y, p.z], rotationY: rotY };
  }, []);

  return (
    <group>
      {/* Muddy Forest Trail Surface */}
      <mesh geometry={roadGeometry} receiveShadow>
        <meshStandardMaterial
          map={roadTexture}
          roughness={wetness > 0.7 ? 0.32 : 0.58}
          metalness={wetness > 0.7 ? 0.22 : 0.1}
          envMapIntensity={wetness > 0.7 ? 1.5 : 0.9}
        />
      </mesh>

      {/* Muddy Gravel Shoulders */}
      <mesh geometry={leftCurbGeometry} receiveShadow>
        <meshStandardMaterial color="#382c21" roughness={0.95} />
      </mesh>
      <mesh geometry={rightCurbGeometry} receiveShadow>
        <meshStandardMaterial color="#382c21" roughness={0.95} />
      </mesh>

      {/* Trackside Wooden/Reflective Marker Posts */}
      {postData.map((post, idx) => (
        <group
          key={idx}
          position={[post.pos.x, post.pos.y + 0.45, post.pos.z]}
          rotation={[0, post.rotY, 0]}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.95, 0.16]} />
            <meshStandardMaterial color="#4a3828" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.18, 0.14, 0.18]} />
            <meshStandardMaterial
              color="#ff8800"
              emissive="#ff5500"
              emissiveIntensity={0.6}
            />
          </mesh>
        </group>
      ))}

      {/* Sharp U-Turn Rally Chevron Signs */}
      {chevronData.map((c, idx) => (
        <group
          key={`chev-${idx}`}
          position={[c.pos.x, c.pos.y + 1.25, c.pos.z]}
          rotation={[0, c.rotY, 0]}
        >
          <mesh position={[0, -0.55, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 1.3, 6]} />
            <meshStandardMaterial color="#333840" metalness={0.6} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[1.15, 0.72, 0.08]} />
            <meshStandardMaterial color="#f5b800" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <boxGeometry args={[0.75, 0.18, 0.02]} />
            <meshStandardMaterial color="#141416" />
          </mesh>
        </group>
      ))}

      {/* Start / Finish Gantry */}
      <group
        position={startTransform.position}
        rotation={[0, startTransform.rotationY, 0]}
      >
        {/* Checkered Start Line Strip on Road */}
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[ROAD_WIDTH - 0.6, 2.6]} />
          <meshStandardMaterial map={checkeredTexture} roughness={0.5} />
        </mesh>

        {/* Left Pillar */}
        <mesh position={[-TRACK_HALF_WIDTH - 1.1, 3.6, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.34, 7.4, 12]} />
          <meshStandardMaterial color="#22262c" metalness={0.6} roughness={0.35} />
        </mesh>

        {/* Right Pillar */}
        <mesh position={[TRACK_HALF_WIDTH + 1.1, 3.6, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.34, 7.4, 12]} />
          <meshStandardMaterial color="#22262c" metalness={0.6} roughness={0.35} />
        </mesh>

        {/* Overhead Banner */}
        <mesh position={[0, 6.7, 0]} castShadow>
          <boxGeometry args={[ROAD_WIDTH + 2.8, 1.5, 0.5]} />
          <meshStandardMaterial color="#181b20" metalness={0.5} roughness={0.4} />
        </mesh>

        {/* Checkered Banner Front & Back */}
        <mesh position={[0, 6.7, 0.27]}>
          <planeGeometry args={[ROAD_WIDTH + 2.2, 1.1]} />
          <meshStandardMaterial map={checkeredTexture} />
        </mesh>
        <mesh position={[0, 6.7, -0.27]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[ROAD_WIDTH + 2.2, 1.1]} />
          <meshStandardMaterial map={checkeredTexture} />
        </mesh>

        {/* Gantry Accent Lights */}
        <mesh position={[-4.5, 5.9, 0]}>
          <sphereGeometry args={[0.18, 10, 10]} />
          <meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={2} />
        </mesh>
        <mesh position={[4.5, 5.9, 0]}>
          <sphereGeometry args={[0.18, 10, 10]} />
          <meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={2} />
        </mesh>
      </group>

      {/* Reflective Muddy Water Puddles */}
      {PUDDLES.map((puddle) => (
        <mesh
          key={puddle.id}
          position={[puddle.position.x, puddle.position.y, puddle.position.z]}
          rotation={[-Math.PI / 2, 0, puddle.rotationY]}
          receiveShadow
        >
          <circleGeometry args={[puddle.radius, 22]} />
          <meshStandardMaterial
            color="#2b383d"
            roughness={0.03}
            metalness={0.94}
            envMapIntensity={2.6}
          />
        </mesh>
      ))}

      {/* Roadside Forest Lake with Planar Reflection */}
      <mesh position={[-115, -0.35, -30]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[46, 36]} />
        <MeshReflectorMaterial
          resolution={192}
          mixBlur={0.25}
          mixStrength={1.6}
          roughness={0.06}
          color="#1e3846"
          metalness={0.88}
          mirror={0.82}
        />
      </mesh>
    </group>
  );
}
