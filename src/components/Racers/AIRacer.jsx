import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import MotorcycleModel from '../Motorcycle/MotorcycleModel';
import { TRACK_CURVE, TRACK_LENGTH, getNearestTrackInfo } from '../../game/trackUtils';
import { TOTAL_LAPS, TRACK_HALF_WIDTH } from '../../game/constants';

const _up = new THREE.Vector3(0, 1, 0);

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
    targetLane: config.laneOffset,
    speed: 0,
    yaw: 0,
    lap: 1,
    finished: false,
    finishTime: null,
    pos: new THREE.Vector3(),
    passedHalfway: false,
  });

  // Reset AI racer to starting grid
  useEffect(() => {
    const gridRowOffset = config.startOrder * 0.0045;
    const startT = (0.992 - gridRowOffset + 1) % 1;
    const p = TRACK_CURVE.getPointAt(startT);
    const tan = TRACK_CURVE.getTangentAt(startT).normalize();
    const right = new THREE.Vector3().crossVectors(tan, _up).normalize();
    const startPos = p.clone().addScaledVector(right, config.laneOffset);
    const startYaw = Math.atan2(-tan.x, -tan.z);

    aiRef.current = {
      t: startT,
      laneOffset: config.laneOffset,
      targetLane: config.laneOffset,
      speed: 0,
      yaw: startYaw,
      lap: 1,
      finished: false,
      finishTime: null,
      pos: startPos.clone(),
      passedHalfway: false,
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

    // Look ahead on the track for curvature & target point
    const lookAheadT = (ai.t + 0.025) % 1;
    const lookAheadInfo = getNearestTrackInfo(
      TRACK_CURVE.getPointAt(lookAheadT).x,
      TRACK_CURVE.getPointAt(lookAheadT).z,
      lookAheadT
    );

    // Dynamic target speed based on upcoming curve, weather grip & competitive rubber-banding
    const curveSlowdown = Math.min(0.28, lookAheadInfo.sample.curvature * 1.15);
    const paceWave = Math.sin(time * 0.8 + config.startOrder * 2.1) * 1.5;

    // Competitive rubber-banding so AI stays in a tight battle with the player
    const playerProgress = raceStateRef.current?.racers?.player?.totalProgress ?? 0;
    const aiProgress = ai.lap - 1 + ai.t;
    const gap = playerProgress - aiProgress;
    const rubberBand = THREE.MathUtils.clamp(gap * 14.0, -3.5, 4.5);

    let targetSpeed =
      (config.baseSpeed + paceWave + rubberBand) *
      (1 - curveSlowdown * (1.05 - config.cornerSkill * 0.35)) *
      weather.gripMultiplier;

    if (ai.finished) {
      targetSpeed = 14; // Cool-down lap cruise
    }

    // Avoidance / overtaking logic against all other racers
    let avoidShift = 0;
    if (raceStateRef.current?.racers) {
      const others = Object.values(raceStateRef.current.racers);
      for (let i = 0; i < others.length; i++) {
        const other = others[i];
        if (!other || other.id === config.id || !other.pos) continue;
        const dist = ai.pos.distanceTo(other.pos);
        if (dist < 6.0) {
          // Determine relative side and steer away
          const p = TRACK_CURVE.getPointAt(ai.t);
          const tan = TRACK_CURVE.getTangentAt(ai.t).normalize();
          const right = new THREE.Vector3().crossVectors(tan, _up).normalize();
          const toOther = new THREE.Vector3().subVectors(other.pos, ai.pos);
          const lateralDiff = toOther.dot(right);
          const forwardDiff = toOther.dot(tan);

          if (forwardDiff > -1.0 && forwardDiff < 5.5) {
            avoidShift += lateralDiff > 0 ? -1.1 : 1.1;
            if (Math.abs(lateralDiff) < 0.9 && forwardDiff > 0) {
              targetSpeed *= 0.9;
            }
          }
        }
      }
    }

    const desiredLane = THREE.MathUtils.clamp(
      config.laneOffset + avoidShift,
      -(TRACK_HALF_WIDTH - 0.55),
      TRACK_HALF_WIDTH - 0.55
    );
    ai.laneOffset = THREE.MathUtils.lerp(ai.laneOffset, desiredLane, dt * 2.4);

    // Smooth acceleration / braking
    const prevSpeed = ai.speed;
    const accelRate = targetSpeed > ai.speed ? 16.0 : 24.0;
    ai.speed = THREE.MathUtils.lerp(ai.speed, targetSpeed, Math.min(1, dt * (accelRate / 12)));
    const isBraking = ai.speed < prevSpeed - 0.12;

    // Advance along spline
    const prevT = ai.t;
    const deltaT = (ai.speed * dt) / TRACK_LENGTH;
    ai.t = (ai.t + deltaT) % 1;

    if (ai.t > 0.35 && ai.t < 0.75) {
      ai.passedHalfway = true;
    }

    // Lap completion check
    if (prevT > 0.85 && ai.t < 0.15 && ai.passedHalfway && !ai.finished) {
      if (ai.lap >= TOTAL_LAPS) {
        ai.finished = true;
        ai.finishTime = raceStateRef.current.elapsedTime;
      } else {
        ai.lap += 1;
        ai.passedHalfway = false;
      }
    }

    // Compute world position & heading
    const point = TRACK_CURVE.getPointAt(ai.t);
    const tangent = TRACK_CURVE.getTangentAt(ai.t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, _up).normalize();

    ai.pos.copy(point).addScaledVector(right, ai.laneOffset);
    const targetYaw = Math.atan2(-tangent.x, -tangent.z);

    let yawDiff = targetYaw - ai.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    ai.yaw += yawDiff * Math.min(1, dt * 8.0);

    // Visual animations
    wheelRotRef.current -= ai.speed * dt * 2.8;
    const leanTarget = THREE.MathUtils.clamp(yawDiff * 3.2, -0.46, 0.46);
    leanRef.current = THREE.MathUtils.lerp(leanRef.current, leanTarget, dt * 7.5);
    steerRef.current = THREE.MathUtils.clamp(yawDiff * 1.8, -0.6, 0.6);
    brakeRef.current = isBraking;
    pitchRef.current = isBraking ? -0.04 : 0.025;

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
        ai.t > 0.9 && ai.lap === 1 && !ai.passedHalfway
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
