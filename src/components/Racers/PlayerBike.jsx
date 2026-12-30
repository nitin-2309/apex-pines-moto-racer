import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import MotorcycleModel from '../Motorcycle/MotorcycleModel';
import { TRACK_CURVE, getNearestTrackInfo, PUDDLES } from '../../game/trackUtils';
import {
  PLAYER_CONFIG,
  WALL_OFFSET,
  TRACK_HALF_WIDTH,
} from '../../game/constants';
import {
  resolveStaticCollisions,
  resolveRiderCollisions,
} from '../../game/collisionSystem';

const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function computeGear(speedMs) {
  const kmh = Math.abs(speedMs) * 3.6;
  if (speedMs < -0.5) return 'R';
  if (kmh < 2) return 'N';
  if (kmh < 28) return '1';
  if (kmh < 52) return '2';
  if (kmh < 78) return '3';
  if (kmh < 104) return '4';
  if (kmh < 128) return '5';
  return '6';
}

export default function PlayerBike({
  gamePhase,
  weather,
  cinematicCam,
  raceStateRef,
  resetSignal,
}) {
  const groupRef = useRef();
  const { camera } = useThree();

  const wheelRotRef = useRef(0);
  const steerRef = useRef(0);
  const leanRef = useRef(0);
  const brakeRef = useRef(false);
  const pitchRef = useRef(0);

  const physRef = useRef({
    pos: new THREE.Vector3(),
    yaw: 0,
    speed: 0,
    steerInput: 0,
    t: 0,
    roadPitch: 0,
    suspBob: 0,
  });

  const keysRef = useRef({
    left: false,
    right: false,
    accel: false,
    reverse: false,
  });

  useEffect(() => {
    const startT = 0.0;
    const p = TRACK_CURVE.getPointAt(startT);
    const tan = TRACK_CURVE.getTangentAt(startT).normalize();
    const right = new THREE.Vector3().crossVectors(tan, _up).normalize();

    const startPos = p.clone().addScaledVector(right, 1.3);
    const startYaw = Math.atan2(-tan.x, -tan.z);

    physRef.current = {
      pos: startPos,
      yaw: startYaw,
      speed: 0,
      steerInput: 0,
      t: startT,
      roadPitch: 0,
      suspBob: 0,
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

    const backDir = new THREE.Vector3(Math.sin(startYaw), 0, Math.cos(startYaw));
    camera.position
      .copy(startPos)
      .addScaledVector(backDir, 5.5)
      .add(new THREE.Vector3(0, 2.3, 0));
    camera.lookAt(startPos.x, startPos.y + 1.15, startPos.z);

    if (raceStateRef.current) {
      raceStateRef.current.racers.player = {
        id: 'player',
        name: PLAYER_CONFIG.name,
        t: startT,
        speed: 0,
        pos: startPos.clone(),
      };
    }
  }, [resetSignal, camera, raceStateRef]);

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

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const phys = physRef.current;

    if (gamePhase === 'menu') {
      const time = state.clock.elapsedTime * 0.22;
      const focus = phys.pos;
      camera.position.set(
        focus.x + Math.sin(time) * 6.2,
        focus.y + 2.2,
        focus.z + Math.cos(time) * 6.2
      );
      camera.lookAt(focus.x, focus.y + 0.95, focus.z);
      return;
    }

    if (gamePhase === 'paused') return;

    const canControl = gamePhase === 'riding';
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
    const effectiveGrip = inPuddle ? grip * 0.8 : grip;

    // Track info & mountain slope physics (uphill torque limitation + downhill pull)
    const currentTrack = getNearestTrackInfo(phys.pos.x, phys.pos.z, phys.t);
    const slopeGravity = -currentTrack.slope * 12.5;
    const uphillTorqueFactor = currentTrack.slope > 0.05 ? Math.max(0.68, 1 - currentTrack.slope * 1.1) : 1.0;

    const maxForwardSpeed = 36.0 * uphillTorqueFactor * (inPuddle ? 0.92 : 1.0);
    const maxReverseSpeed = -7.5;
    let targetPitch = 0;
    let isBraking = false;

    if (canControl) {
      if (keys.accel) {
        const accelForce = (17.0 * uphillTorqueFactor - Math.max(0, phys.speed) * 0.34) * effectiveGrip;
        phys.speed = Math.min(maxForwardSpeed, phys.speed + (accelForce + slopeGravity * 0.5) * dt);
        targetPitch = 0.032;
      } else if (keys.reverse) {
        if (phys.speed > 0.4) {
          phys.speed = Math.max(0, phys.speed - 28.0 * effectiveGrip * dt);
          isBraking = true;
          targetPitch = -0.048;
        } else {
          phys.speed = Math.max(maxReverseSpeed, phys.speed - 9.5 * dt);
          isBraking = true;
        }
      } else {
        const drag = 4.0 + Math.abs(phys.speed) * 0.09;
        phys.speed += slopeGravity * 0.4 * dt;
        if (phys.speed > 0) {
          phys.speed = Math.max(0, phys.speed - drag * dt);
        } else if (phys.speed < 0) {
          phys.speed = Math.min(0, phys.speed + drag * dt);
        }
      }

      // Smooth continuous steering
      const targetSteer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      phys.steerInput = THREE.MathUtils.lerp(phys.steerInput, targetSteer, dt * 6.2);
    }

    // Tight low-speed hairpin turning radius vs wide high-speed sweeping arc
    const speedFactor = Math.min(1, Math.abs(phys.speed) / 5.5);
    const speedNormTurn = Math.min(1, Math.abs(phys.speed) / 36.0);
    const reverseSign = phys.speed >= -0.1 ? 1 : -1;
    const turnRate = 2.35 * (1.28 - 0.52 * speedNormTurn) * effectiveGrip * speedFactor * reverseSign;
    phys.yaw += phys.steerInput * turnRate * dt;

    // 4-substep swept integration & continuous collision detection (prevents tunneling)
    const subSteps = 4;
    const subDt = dt / subSteps;
    let trackInfo = currentTrack;

    for (let step = 0; step < subSteps; step++) {
      const forwardX = -Math.sin(phys.yaw);
      const forwardZ = -Math.cos(phys.yaw);
      phys.pos.x += forwardX * phys.speed * subDt;
      phys.pos.z += forwardZ * phys.speed * subDt;

      trackInfo = getNearestTrackInfo(phys.pos.x, phys.pos.z, phys.t);
      phys.pos.y = trackInfo.roadHeight;
      phys.t = trackInfo.t;

      // Mountain cliff / road edge boundary containment
      if (trackInfo.distFromCenter > WALL_OFFSET) {
        const sign = trackInfo.lateralOffset > 0 ? 1 : -1;
        const clampedOffset = sign * WALL_OFFSET;
        phys.pos.x = trackInfo.sample.point.x + trackInfo.sample.right.x * clampedOffset;
        phys.pos.z = trackInfo.sample.point.z + trackInfo.sample.right.z * clampedOffset;

        phys.speed *= 0.82;
        const trackYaw = Math.atan2(-trackInfo.sample.tangent.x, -trackInfo.sample.tangent.z);
        let diff = trackYaw - phys.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        phys.yaw += diff * 0.25;
      }

      // Swept collision against trees & large rocks
      const staticRes = resolveStaticCollisions(phys.pos, phys.yaw, phys.speed, 0.55);
      phys.speed = staticRes.speed;
      phys.yaw = staticRes.yaw;

      // Rider-to-rider collision
      phys.speed = resolveRiderCollisions(
        phys.pos,
        phys.speed,
        'player',
        raceStateRef.current?.racers,
        0.65
      );
    }

    if (trackInfo.distFromCenter > TRACK_HALF_WIDTH) {
      phys.speed *= 1 - 0.55 * dt;
    }

    // Subtle suspension response to asphalt imperfections
    const roadBump =
      Math.abs(phys.speed) > 2
        ? Math.sin(state.clock.elapsedTime * 16) * 0.008 * Math.min(1, Math.abs(phys.speed) / 25)
        : 0;
    phys.suspBob = THREE.MathUtils.lerp(phys.suspBob, roadBump, dt * 12);

    // Realistic road pitch & natural lean
    const targetRoadPitch = Math.asin(THREE.MathUtils.clamp(trackInfo.slope, -0.4, 0.4));
    phys.roadPitch = THREE.MathUtils.lerp(phys.roadPitch, targetRoadPitch, dt * 6);

    wheelRotRef.current -= phys.speed * dt * 2.8;
    steerRef.current = phys.steerInput;
    const targetLean = phys.steerInput * 0.38 * Math.min(1, Math.abs(phys.speed) / 14);
    leanRef.current = THREE.MathUtils.lerp(leanRef.current, targetLean, dt * 6.5);
    brakeRef.current = isBraking;
    pitchRef.current = THREE.MathUtils.lerp(pitchRef.current, targetPitch + phys.roadPitch, dt * 6.5);

    if (groupRef.current) {
      groupRef.current.position.set(phys.pos.x, phys.pos.y + phys.suspBob, phys.pos.z);
      groupRef.current.rotation.set(0, phys.yaw, 0);
      const modelGroup = groupRef.current.children[0];
      if (modelGroup?.userData?.updateVisuals) {
        modelGroup.userData.updateVisuals();
      }
    }

    if (raceStateRef.current) {
      raceStateRef.current.racers.player = {
        id: 'player',
        name: PLAYER_CONFIG.name,
        t: phys.t,
        speed: Math.abs(phys.speed),
        pos: phys.pos.clone(),
      };
      raceStateRef.current.playerInPuddle = inPuddle && Math.abs(phys.speed) > 4;
      raceStateRef.current.playerPos.copy(phys.pos);
      raceStateRef.current.playerSpeed = phys.speed;
      raceStateRef.current.playerGear = computeGear(phys.speed);
    }

    // === CINEMATIC / THIRD-PERSON MOUNTAIN CAMERA ===
    const speedNorm = Math.min(1, Math.abs(phys.speed) / 36.0);
    const camDist = cinematicCam ? 6.8 + speedNorm * 0.9 : 4.8 + speedNorm * 0.7;
    const camHeight = (cinematicCam ? 2.85 : 2.15) - trackInfo.slope * 1.6;
    const microVib = Math.sin(state.clock.elapsedTime * 28) * 0.012 * speedNorm;

    const camYaw = phys.yaw - leanRef.current * 0.22;
    _camTargetPos.set(
      phys.pos.x + Math.sin(camYaw) * camDist,
      phys.pos.y + camHeight + microVib,
      phys.pos.z + Math.cos(camYaw) * camDist
    );

    camera.position.lerp(_camTargetPos, 1 - Math.exp(-8.0 * dt));

    _camLookAt.set(
      phys.pos.x - Math.sin(phys.yaw) * 8.0,
      phys.pos.y + 1.2 + trackInfo.slope * 2.2,
      phys.pos.z - Math.cos(phys.yaw) * 8.0
    );
    camera.lookAt(_camLookAt);

    const targetFov = (cinematicCam ? 68 : 56) + speedNorm * 10;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 4);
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
