import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import MotorcycleModel from '../Motorcycle/MotorcycleModel';
import { TRACK_CURVE, TRACK_LENGTH, getNearestTrackInfo } from '../../game/trackUtils';
import { TRACK_HALF_WIDTH } from '../../game/constants';
import { resolveRiderCollisions } from '../../game/collisionSystem';

const _up = new THREE.Vector3(0, 1, 0);

/**
 * Fellow Mountain Motorcyclist:
 * Rides naturally along the Himalayan road at moderate touring speeds,
 * slows down smoothly before sharp bends, maintains safe spacing around
 * the player and other riders, and never disappears into the distance.
 */
export default function AIRacer({
  config,
  gamePhase,
  weather,
  raceStateRef,
  resetSignal,
}) {
  const groupRef = useRef();
  const wheelRotRef = useRef(0);
  const steerRef = useRef(0);
  const leanRef = useRef(0);
  const brakeRef = useRef(false);
  const pitchRef = useRef(0);

  const aiRef = useRef({
    t: 0,
    laneOffset: config.laneOffset,
    speed: 0,
    yaw: 0,
    pos: new THREE.Vector3(),
  });

  useEffect(() => {
    const startT = (config.startOffsetT + 1) % 1;
    const p = TRACK_CURVE.getPointAt(startT);
    const tan = TRACK_CURVE.getTangentAt(startT).normalize();
    const right = new THREE.Vector3().crossVectors(tan, _up).normalize();
    const startPos = p.clone().addScaledVector(right, config.laneOffset);
    const startYaw = Math.atan2(-tan.x, -tan.z);

    aiRef.current = {
      t: startT,
      laneOffset: config.laneOffset,
      speed: 0,
      yaw: startYaw,
      pos: startPos.clone(),
    };

    wheelRotRef.current = 0;
    steerRef.current = 0;
    leanRef.current = 0;
    brakeRef.current = false;
    pitchRef.current = 0;

    if (groupRef.current) {
      groupRef.current.position.copy(startPos);
      groupRef.current.rotation.set(0, startYaw, 0);
    }

    if (raceStateRef.current) {
      raceStateRef.current.racers[config.id] = {
        id: config.id,
        name: config.name,
        t: startT,
        speed: 0,
        pos: startPos.clone(),
      };
    }
  }, [resetSignal, config, raceStateRef]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (gamePhase !== 'riding') return;

    const ai = aiRef.current;
    const time = state.clock.elapsedTime;

    const lookAheadT = (ai.t + 0.022) % 1;
    const lookAheadInfo = getNearestTrackInfo(
      TRACK_CURVE.getPointAt(lookAheadT).x,
      TRACK_CURVE.getPointAt(lookAheadT).z,
      lookAheadT
    );

    // Slow down noticeably before sharp mountain hairpin turns
    const curveSlowdown = Math.min(0.62, lookAheadInfo.sample.curvature * 1.85);

    // Stay in a relaxed group ride near the player's speed
    const player = raceStateRef.current?.racers?.player;
    const playerT = player?.t ?? 0;
    const playerSpeed = player?.speed ?? 0;

    let tDiff = playerT - ai.t;
    if (tDiff > 0.5) tDiff -= 1;
    if (tDiff < -0.5) tDiff += 1;

    const cruiseBase = Math.max(9.0, Math.min(26.0, playerSpeed > 3 ? playerSpeed * 0.96 : config.baseSpeed * 0.55));
    const paceAdjust = THREE.MathUtils.clamp(tDiff * 160.0, -7.0, 8.0);
    const gentleWave = Math.sin(time * 0.4 + config.laneOffset) * 0.9;

    let targetSpeed =
      (cruiseBase + paceAdjust + gentleWave) *
      (1 - curveSlowdown) *
      weather.gripMultiplier;

    if (playerSpeed < 1.2 && Math.abs(tDiff) < 0.012) {
      targetSpeed = Math.min(targetSpeed, 4.5);
    }

    // Safe spacing & collision avoidance with player and other riders
    let avoidShift = 0;
    if (raceStateRef.current?.racers) {
      const others = Object.values(raceStateRef.current.racers);
      for (let i = 0; i < others.length; i++) {
        const other = others[i];
        if (!other || other.id === config.id || !other.pos) continue;
        const dist = ai.pos.distanceTo(other.pos);
        if (dist < 6.5) {
          const tan = TRACK_CURVE.getTangentAt(ai.t).normalize();
          const right = new THREE.Vector3().crossVectors(tan, _up).normalize();
          const toOther = new THREE.Vector3().subVectors(other.pos, ai.pos);
          const lateralDiff = toOther.dot(right);
          const forwardDiff = toOther.dot(tan);

          if (forwardDiff > -1.5 && forwardDiff < 6.0) {
            avoidShift += lateralDiff > 0 ? -1.4 : 1.4;
            if (Math.abs(lateralDiff) < 1.4 && forwardDiff > 0) {
              targetSpeed *= 0.78; // Match pace politely instead of aggressive overtaking
            }
          }
        }
      }
    }

    const desiredLane = THREE.MathUtils.clamp(
      config.laneOffset + avoidShift,
      -(TRACK_HALF_WIDTH - 1.1),
      TRACK_HALF_WIDTH - 1.1
    );
    ai.laneOffset = THREE.MathUtils.lerp(ai.laneOffset, desiredLane, dt * 1.8);

    const prevSpeed = ai.speed;
    ai.speed = THREE.MathUtils.lerp(ai.speed, Math.max(0, targetSpeed), Math.min(1, dt * 1.6));
    const isBraking = ai.speed < prevSpeed - 0.08;

    const deltaT = (ai.speed * dt) / TRACK_LENGTH;
    ai.t = (ai.t + deltaT) % 1;

    const point = TRACK_CURVE.getPointAt(ai.t);
    const tangent = TRACK_CURVE.getTangentAt(ai.t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, _up).normalize();

    ai.pos.copy(point).addScaledVector(right, ai.laneOffset);
    ai.speed = resolveRiderCollisions(ai.pos, ai.speed, config.id, raceStateRef.current?.racers, 0.65);
    const targetYaw = Math.atan2(-tangent.x, -tangent.z);

    let yawDiff = targetYaw - ai.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    ai.yaw += yawDiff * Math.min(1, dt * 6.5);

    wheelRotRef.current -= ai.speed * dt * 2.8;
    const leanTarget = THREE.MathUtils.clamp(yawDiff * 2.4, -0.35, 0.35);
    leanRef.current = THREE.MathUtils.lerp(leanRef.current, leanTarget, dt * 6.0);
    steerRef.current = THREE.MathUtils.clamp(yawDiff * 1.5, -0.5, 0.5);
    brakeRef.current = isBraking;
    pitchRef.current = THREE.MathUtils.lerp(
      pitchRef.current,
      Math.asin(THREE.MathUtils.clamp(tangent.y, -0.4, 0.4)) + (isBraking ? -0.03 : 0.015),
      dt * 6.0
    );

    if (groupRef.current) {
      groupRef.current.position.copy(ai.pos);
      groupRef.current.rotation.set(0, ai.yaw, 0);
      const modelGroup = groupRef.current.children[0];
      if (modelGroup?.userData?.updateVisuals) {
        modelGroup.userData.updateVisuals();
      }
    }

    if (raceStateRef.current) {
      raceStateRef.current.racers[config.id] = {
        id: config.id,
        name: config.name,
        t: ai.t,
        speed: ai.speed,
        pos: ai.pos.clone(),
      };
    }
  });

  return (
    <group ref={groupRef}>
      <MotorcycleModel
        color={config.color}
        helmetColor={config.helmetColor}
        suitColor={config.suitColor}
        isPlayer={false}
        wheelRotRef={wheelRotRef}
        steerRef={steerRef}
        leanRef={leanRef}
        brakeRef={brakeRef}
        pitchRef={pitchRef}
      />
    </group>
  );
}
