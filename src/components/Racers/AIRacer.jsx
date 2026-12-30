import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import MotorcycleModel from '../Motorcycle/MotorcycleModel';
import { TRACK_CURVE, TRACK_LENGTH, getNearestTrackInfo } from '../../game/trackUtils';
import { TRACK_HALF_WIDTH, TOTAL_LAPS } from '../../game/constants';
import { resolveRiderCollisions } from '../../game/collisionSystem';

const _up = new THREE.Vector3(0, 1, 0);

/**
 * Competitive Mountain AI Racer:
 * Navigates the winding Himalayan mountain route naturally, slows down
 * before tight 180-degree hairpins, avoids cliffs/collisions, and races competitively
 * without unrealistically disappearing into the distance.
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
    t: 0.992,
    laneOffset: config.laneOffset,
    speed: 0,
    yaw: 0,
    lap: 1,
    maxCheckpoint: 0,
    finished: false,
    finishTime: null,
    pos: new THREE.Vector3(),
  });

  useEffect(() => {
    const startT = (0.992 + (config.startOffsetT || 0) + 1) % 1;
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
      lap: 1,
      maxCheckpoint: 0,
      finished: false,
      finishTime: null,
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
        color: config.color,
        lap: 1,
        t: startT,
        totalProgress: startT - 1,
        speed: 0,
        finished: false,
        finishTime: null,
        pos: startPos.clone(),
      };
    }
  }, [resetSignal, config, raceStateRef]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (gamePhase !== 'racing' && gamePhase !== 'finished') return;

    const ai = aiRef.current;
    const time = state.clock.elapsedTime;

    const lookAheadT = (ai.t + 0.022) % 1;
    const lookAheadInfo = getNearestTrackInfo(
      TRACK_CURVE.getPointAt(lookAheadT).x,
      TRACK_CURVE.getPointAt(lookAheadT).z,
      lookAheadT
    );

    // Slow down noticeably before sharp hairpin turns
    const curveSlowdown = Math.min(0.58, lookAheadInfo.sample.curvature * 1.75);
    const paceWave = Math.sin(time * 0.65 + config.laneOffset * 2) * 1.4;

    let targetSpeed =
      (config.baseSpeed + paceWave) *
      (1 - curveSlowdown * (1.15 - (config.cornerSkill || 0.88) * 0.35)) *
      weather.gripMultiplier;

    if (ai.finished) {
      targetSpeed = 10;
    }

    // Safe spacing & collision avoidance
    let avoidShift = 0;
    if (raceStateRef.current?.racers) {
      const others = Object.values(raceStateRef.current.racers);
      for (let i = 0; i < others.length; i++) {
        const other = others[i];
        if (!other || other.id === config.id || !other.pos) continue;
        if (Math.abs(ai.pos.y - other.pos.y) > 2.5) continue;
        const dist = ai.pos.distanceTo(other.pos);
        if (dist < 5.5) {
          const tan = TRACK_CURVE.getTangentAt(ai.t).normalize();
          const right = new THREE.Vector3().crossVectors(tan, _up).normalize();
          const toOther = new THREE.Vector3().subVectors(other.pos, ai.pos);
          const lateralDiff = toOther.dot(right);
          const forwardDiff = toOther.dot(tan);

          if (forwardDiff > -1.0 && forwardDiff < 5.0) {
            avoidShift += lateralDiff > 0 ? -1.2 : 1.2;
            if (Math.abs(lateralDiff) < 1.1 && forwardDiff > 0) {
              targetSpeed *= 0.85;
            }
          }
        }
      }
    }

    const desiredLane = THREE.MathUtils.clamp(
      config.laneOffset + avoidShift,
      -(TRACK_HALF_WIDTH - 0.8),
      TRACK_HALF_WIDTH - 0.8
    );
    ai.laneOffset = THREE.MathUtils.lerp(ai.laneOffset, desiredLane, dt * 2.2);

    const prevSpeed = ai.speed;
    ai.speed = THREE.MathUtils.lerp(ai.speed, Math.max(0, targetSpeed), Math.min(1, dt * 2.0));
    const isBraking = ai.speed < prevSpeed - 0.08;

    const deltaT = (ai.speed * dt) / TRACK_LENGTH;
    ai.t = (ai.t + deltaT) % 1;

    if (ai.t > 0.25 && ai.t < 0.75) {
      ai.maxCheckpoint = Math.max(ai.maxCheckpoint, 1);
    }
    if (ai.t >= 0.75 && ai.maxCheckpoint === 1) {
      ai.maxCheckpoint = 2;
    }
    if (ai.t < 0.15 && ai.maxCheckpoint === 2 && !ai.finished) {
      if (ai.lap >= TOTAL_LAPS) {
        ai.finished = true;
        ai.finishTime = raceStateRef.current.elapsedTime;
      } else {
        ai.lap += 1;
        ai.maxCheckpoint = 0;
      }
    }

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
    const leanTarget = THREE.MathUtils.clamp(yawDiff * 2.6, -0.38, 0.38);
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
      const progress =
        ai.t > 0.9 && ai.lap === 1 && ai.maxCheckpoint === 0
          ? ai.t - 1
          : ai.lap - 1 + ai.t;

      raceStateRef.current.racers[config.id] = {
        id: config.id,
        name: config.name,
        color: config.color,
        lap: ai.lap,
        t: ai.t,
        totalProgress: ai.finished ? TOTAL_LAPS + 1 : progress,
        speed: ai.speed,
        finished: ai.finished,
        finishTime: ai.finishTime,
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
