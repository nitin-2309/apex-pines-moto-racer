import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import MotorcycleModel from '../Motorcycle/MotorcycleModel';
import { TRACK_CURVE, getNearestTrackInfo, PUDDLES } from '../../game/trackUtils';
import {
  PLAYER_CONFIG,
  WALL_OFFSET,
  TRACK_HALF_WIDTH,
  TOTAL_LAPS,
} from '../../game/constants';

const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export default function PlayerBike({
  gamePhase,
  weather,
  raceStateRef,
  resetSignal,
}) {
  const groupRef = useRef();
  const { camera } = useThree();

  // Visual animation refs passed to MotorcycleModel
  const wheelRotRef = useRef(0);
  const steerRef = useRef(0);
  const leanRef = useRef(0);
  const brakeRef = useRef(false);
  const pitchRef = useRef(0);

  // Physics state ref (mutated in useFrame for 60fps stability)
  const physRef = useRef({
    pos: new THREE.Vector3(),
    yaw: 0,
    speed: 0,
    steerInput: 0,
    t: 0,
    lap: 1,
    maxCheckpoint: 0,
    finished: false,
    finishTime: 0,
  });

  // Keyboard state
  const keysRef = useRef({
    left: false,
    right: false,
    accel: false,
    reverse: false,
  });

  // Reset player to starting grid position
  useEffect(() => {
    const startT = 0.992; // Just behind start line
    const p = TRACK_CURVE.getPointAt(startT);
    const tan = TRACK_CURVE.getTangentAt(startT).normalize();
    const right = new THREE.Vector3().crossVectors(tan, _up).normalize();

    const startPos = p.clone().addScaledVector(right, 0.85);
    const startYaw = Math.atan2(-tan.x, -tan.z); // Model faces -Z

    physRef.current = {
      pos: startPos,
      yaw: startYaw,
      speed: 0,
      steerInput: 0,
      t: startT,
      lap: 1,
      maxCheckpoint: 0,
      finished: false,
      finishTime: 0,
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

    // Snap camera behind player on reset
    const backDir = new THREE.Vector3(Math.sin(startYaw), 0, Math.cos(startYaw));
    camera.position
      .copy(startPos)
      .addScaledVector(backDir, 6.2)
      .add(new THREE.Vector3(0, 2.8, 0));
    camera.lookAt(startPos.x, startPos.y + 1.1, startPos.z);

    if (raceStateRef.current) {
      raceStateRef.current.racers.player = {
        id: 'player',
        name: PLAYER_CONFIG.name,
        color: PLAYER_CONFIG.color,
        lap: 1,
        t: startT,
        totalProgress: -0.008,
        speed: 0,
        finished: false,
        finishTime: null,
        pos: startPos.clone(),
      };
    }
  }, [resetSignal, camera, raceStateRef]);

  // Keyboard listeners with scroll prevention
  useEffect(() => {
    const preventKeys = new Set([
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Space',
      ' ',
    ]);

    const onKeyDown = (e) => {
      if (preventKeys.has(e.code) || preventKeys.has(e.key)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowLeft') keysRef.current.left = true;
      if (e.code === 'ArrowRight') keysRef.current.right = true;
      if (e.code === 'Space') keysRef.current.accel = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        keysRef.current.reverse = true;
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'ArrowLeft') keysRef.current.left = false;
      if (e.code === 'ArrowRight') keysRef.current.right = false;
      if (e.code === 'Space') keysRef.current.accel = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        keysRef.current.reverse = false;
      }
    };

    const onBlur = () => {
      keysRef.current = { left: false, right: false, accel: false, reverse: false };
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const phys = physRef.current;

    // Gentle orbit camera on title menu
    if (gamePhase === 'menu') {
      const time = performance.now() * 0.00035;
      const focus = phys.pos;
      camera.position.set(
        focus.x + Math.sin(time) * 6.5,
        focus.y + 2.6,
        focus.z + Math.cos(time) * 6.5
      );
      camera.lookAt(focus.x, focus.y + 0.9, focus.z);
      return;
    }

    if (gamePhase === 'paused') return;

    const canControl = gamePhase === 'racing' && !phys.finished;
    const keys = keysRef.current;
    const grip = weather.gripMultiplier;

    // Puddle detection
    let inPuddle = false;
    for (let i = 0; i < PUDDLES.length; i++) {
      const pud = PUDDLES[i];
      const dx = phys.pos.x - pud.position.x;
      const dz = phys.pos.z - pud.position.z;
      if (dx * dx + dz * dz < pud.radius * pud.radius) {
        inPuddle = true;
        break;
      }
    }
    const effectiveGrip = inPuddle ? grip * 0.78 : grip;

    // Acceleration, braking & reverse
    const maxForwardSpeed = 52.0 * (inPuddle ? 0.92 : 1.0);
    const maxReverseSpeed = -12.0;
    let targetPitch = 0;
    let isBraking = false;

    if (canControl) {
      if (keys.accel) {
        const accelForce = (32.0 - Math.max(0, phys.speed) * 0.36) * effectiveGrip;
        phys.speed = Math.min(maxForwardSpeed, phys.speed + accelForce * dt);
        targetPitch = 0.05;
      } else if (keys.reverse) {
        if (phys.speed > 0.5) {
          // Braking hard
          phys.speed = Math.max(0, phys.speed - 38.0 * effectiveGrip * dt);
          isBraking = true;
          targetPitch = -0.065;
        } else {
          // Reverse gear
          phys.speed = Math.max(maxReverseSpeed, phys.speed - 14.0 * dt);
          isBraking = true;
        }
      } else {
        // Natural rolling resistance & aero drag
        const drag = 6.5 + Math.abs(phys.speed) * 0.12;
        if (phys.speed > 0) {
          phys.speed = Math.max(0, phys.speed - drag * dt);
        } else if (phys.speed < 0) {
          phys.speed = Math.min(0, phys.speed + drag * dt);
        }
      }

      // Smooth steering
      const targetSteer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      phys.steerInput = THREE.MathUtils.lerp(phys.steerInput, targetSteer, dt * 8.5);
    } else {
      // Coast to a stop on finish or countdown
      phys.speed = THREE.MathUtils.lerp(phys.speed, 0, dt * 2.0);
      phys.steerInput = THREE.MathUtils.lerp(phys.steerInput, 0, dt * 6.0);
    }

    // Apply steering to yaw (speed-sensitive)
    const speedFactor = Math.min(1, Math.abs(phys.speed) / 9.0);
    const reverseSign = phys.speed >= -0.1 ? 1 : -1;
    const turnRate = 2.05 * effectiveGrip * speedFactor * reverseSign;
    phys.yaw += phys.steerInput * turnRate * dt;

    // Move forward along -Z local axis rotated by yaw
    const forwardX = -Math.sin(phys.yaw);
    const forwardZ = -Math.cos(phys.yaw);
    phys.pos.x += forwardX * phys.speed * dt;
    phys.pos.z += forwardZ * phys.speed * dt;

    // Track constraint, elevation, & tree/guardrail collision
    const trackInfo = getNearestTrackInfo(phys.pos.x, phys.pos.z, phys.t);
    phys.pos.y = trackInfo.roadHeight;

    // Off-road shoulder slowdown
    if (trackInfo.distFromCenter > TRACK_HALF_WIDTH) {
      phys.speed *= 1 - 0.65 * dt;
    }

    // Hard boundary collision against guardrails & forest trees
    if (trackInfo.distFromCenter > WALL_OFFSET) {
      const sign = trackInfo.lateralOffset > 0 ? 1 : -1;
      const clampedOffset = sign * WALL_OFFSET;
      phys.pos.x = trackInfo.sample.point.x + trackInfo.sample.right.x * clampedOffset;
      phys.pos.z = trackInfo.sample.point.z + trackInfo.sample.right.z * clampedOffset;

      // Deflect speed & gently align yaw with track tangent
      phys.speed *= 0.68;
      const trackYaw = Math.atan2(-trackInfo.sample.tangent.x, -trackInfo.sample.tangent.z);
      let diff = trackYaw - phys.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      phys.yaw += diff * 0.35;
    }

    // Lap & checkpoint tracking
    const prevT = phys.t;
    const newT = trackInfo.t;

    if (newT > 0.25 && newT < 0.75) {
      phys.maxCheckpoint = Math.max(phys.maxCheckpoint, 1);
    }
    if (newT >= 0.75 && phys.maxCheckpoint === 1) {
      phys.maxCheckpoint = 2;
    }

    // Crossed start/finish line forward (from ~0.95 to ~0.05)
    if (prevT > 0.85 && newT < 0.15) {
      if (phys.maxCheckpoint === 2) {
        if (phys.lap >= TOTAL_LAPS) {
          phys.finished = true;
          phys.finishTime = raceStateRef.current.elapsedTime;
        } else {
          phys.lap += 1;
          phys.maxCheckpoint = 0;
        }
      }
    }
    phys.t = newT;

    // Update visual animation refs
    wheelRotRef.current -= phys.speed * dt * 2.8;
    steerRef.current = phys.steerInput;
    const targetLean = phys.steerInput * 0.48 * Math.min(1, Math.abs(phys.speed) / 14);
    leanRef.current = THREE.MathUtils.lerp(leanRef.current, targetLean, dt * 8.0);
    brakeRef.current = isBraking;
    pitchRef.current = THREE.MathUtils.lerp(pitchRef.current, targetPitch, dt * 7.0);

    // Sync group transform & bike slope pitch
    if (groupRef.current) {
      groupRef.current.position.copy(phys.pos);
      groupRef.current.rotation.set(0, phys.yaw, 0);
      const modelGroup = groupRef.current.children[0];
      if (modelGroup?.userData?.updateVisuals) {
        modelGroup.userData.updateVisuals();
      }
    }

    // Update shared race state for HUD, AI awareness & puddle splash particles
    if (raceStateRef.current) {
      const progress =
        phys.t > 0.9 && phys.lap === 1 && phys.maxCheckpoint === 0
          ? phys.t - 1
          : phys.lap - 1 + phys.t;

      raceStateRef.current.racers.player = {
        id: 'player',
        name: PLAYER_CONFIG.name,
        color: PLAYER_CONFIG.color,
        lap: phys.lap,
        t: phys.t,
        totalProgress: phys.finished ? TOTAL_LAPS + 1 : progress,
        speed: Math.abs(phys.speed),
        finished: phys.finished,
        finishTime: phys.finishTime,
        pos: phys.pos.clone(),
      };
      raceStateRef.current.playerInPuddle = inPuddle && Math.abs(phys.speed) > 6;
      raceStateRef.current.playerPos.copy(phys.pos);
      raceStateRef.current.playerSpeed = phys.speed;
    }

    // === THIRD-PERSON CHASE CAMERA ===
    const speedNorm = Math.min(1, Math.abs(phys.speed) / 52);
    const camDist = 5.3 + speedNorm * 1.1;
    const camHeight = 2.4 + speedNorm * 0.22;

    // Slight turn-in lag so the player sees the lean angle cinematically
    const camYaw = phys.yaw - leanRef.current * 0.28;
    _camTargetPos.set(
      phys.pos.x + Math.sin(camYaw) * camDist,
      phys.pos.y + camHeight,
      phys.pos.z + Math.cos(camYaw) * camDist
    );

    camera.position.lerp(_camTargetPos, 1 - Math.exp(-10.5 * dt));

    _camLookAt.set(
      phys.pos.x - Math.sin(phys.yaw) * 7.2,
      phys.pos.y + 1.15,
      phys.pos.z - Math.cos(phys.yaw) * 7.2
    );
    camera.lookAt(_camLookAt);

    // Dynamic FOV for sense of speed
    const targetFov = 62 + speedNorm * 18;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 5);
      camera.updateProjectionMatrix();
    }
  });

  return (
    <group ref={groupRef}>
      <MotorcycleModel
        color={PLAYER_CONFIG.color}
        helmetColor={PLAYER_CONFIG.helmetColor}
        suitColor={PLAYER_CONFIG.suitColor}
        isPlayer={true}
        headlightIntensity={weather.headlightIntensity}
        wheelRotRef={wheelRotRef}
        steerRef={steerRef}
        leanRef={leanRef}
        brakeRef={brakeRef}
        pitchRef={pitchRef}
      />
    </group>
  );
}
