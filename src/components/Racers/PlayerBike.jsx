import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import MotorcycleModel from '../Motorcycle/MotorcycleModel';
import { TRACK_CURVE } from '../../game/trackUtils';
import {
  PLAYER_CONFIG,
  TRACK_HALF_WIDTH,
  TOTAL_LAPS,
} from '../../game/constants';
import {
  resolveStaticCollisions,
  resolveRiderCollisions,
} from '../../game/collisionSystem';
import {
  sampleWorldGround,
  getCheckpointTransform,
} from '../../game/vehiclePhysics';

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
    vel: new THREE.Vector3(),
    yaw: 0,
    speed: 0,
    steerInput: 0,
    t: 0.992,
    lap: 1,
    maxCheckpoint: 0,
    finished: false,
    finishTime: null,
    grounded: true,
    roadPitch: 0,
    suspBob: 0,
    airPitch: 0,
    airRoll: 0,
    crashed: false,
    crashTimer: 0,
    crashReason: '',
    surfaceType: 'asphalt',
    lastCheckpointT: 0.992,
  });

  const keysRef = useRef({
    left: false,
    right: false,
    accel: false,
    reverse: false,
  });

  useEffect(() => {
    const startT = 0.992;
    const p = TRACK_CURVE.getPointAt(startT);
    const tan = TRACK_CURVE.getTangentAt(startT).normalize();
    const right = new THREE.Vector3().crossVectors(tan, _up).normalize();

    const startPos = p.clone().addScaledVector(right, 0.9);
    const startYaw = Math.atan2(-tan.x, -tan.z);

    physRef.current = {
      pos: startPos.clone(),
      vel: new THREE.Vector3(),
      yaw: startYaw,
      speed: 0,
      steerInput: 0,
      t: startT,
      lap: 1,
      maxCheckpoint: 0,
      finished: false,
      finishTime: null,
      grounded: true,
      airTime: 0,
      fallStartY: startPos.y,
      roadPitch: 0,
      suspBob: 0,
      airPitch: 0,
      airRoll: 0,
      crashed: false,
      crashTimer: 0,
      crashReason: '',
      surfaceType: 'asphalt',
      lastCheckpointT: startT,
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
        color: '#ff9500',
        lap: 1,
        t: startT,
        totalProgress: -0.008,
        speed: 0,
        finished: false,
        finishTime: null,
        pos: startPos.clone(),
      };
      raceStateRef.current.playerCrashed = false;
      raceStateRef.current.crashReason = '';
      raceStateRef.current.surfaceType = 'asphalt';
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

    // Handle crash transition & checkpoint respawn
    if (phys.crashed) {
      phys.crashTimer -= dt;
      if (phys.crashTimer <= 0) {
        const cp = getCheckpointTransform(phys.lastCheckpointT);
        phys.pos.copy(cp.pos);
        phys.t = cp.t;
        phys.yaw = cp.yaw;
        phys.vel.set(0, 0, 0);
        phys.speed = 0;
        phys.steerInput = 0;
        phys.grounded = true;
        phys.airTime = 0;
        phys.fallStartY = cp.pos.y;
        phys.airPitch = 0;
        phys.airRoll = 0;
        phys.crashed = false;
        phys.crashReason = '';
      }
      if (raceStateRef.current) {
        raceStateRef.current.playerCrashed = phys.crashed;
        raceStateRef.current.crashReason = phys.crashReason;
      }
      _camTargetPos.set(phys.pos.x + 5, phys.pos.y + 3.2, phys.pos.z + 5);
      camera.position.lerp(_camTargetPos, 1 - Math.exp(-4 * dt));
      camera.lookAt(phys.pos.x, phys.pos.y + 0.6, phys.pos.z);
      return;
    }

    const canControl = gamePhase === 'racing' && !phys.finished;
    const keys = keysRef.current;
    const grip = weather.gripMultiplier;

    // Sample world ground (asphalt road, puddle, gravel shoulder, grass, or steep cliff)
    const ground = sampleWorldGround(phys.pos.x, phys.pos.z, phys.t, phys.pos.y);
    phys.surfaceType = ground.surfaceType;

    // Surface-specific grip & rolling drag
    let surfaceGrip = grip;
    let surfaceDrag = 3.8;
    if (ground.surfaceType === 'puddle') {
      surfaceGrip = grip * 0.78;
      surfaceDrag = 5.0;
    } else if (ground.surfaceType === 'gravel') {
      surfaceGrip = grip * 0.82;
      surfaceDrag = 5.5;
    } else if (ground.surfaceType === 'grass') {
      surfaceGrip = grip * 0.75;
      surfaceDrag = 7.2;
    } else if (ground.surfaceType === 'cliff') {
      surfaceGrip = grip * 0.35; // Loss of traction on steep rock cliffs
      surfaceDrag = 9.0;
    }

    // Update checkpoint when safely riding on the road
    if (
      phys.grounded &&
      (ground.surfaceType === 'asphalt' || ground.surfaceType === 'puddle') &&
      ground.trackInfo.distFromCenter <= TRACK_HALF_WIDTH
    ) {
      phys.lastCheckpointT = ground.trackInfo.t;
    }

    const slopeGravity = -ground.slope * 12.5;
    const uphillTorque =
      ground.slope > 0.05 ? Math.max(0.68, 1 - ground.slope * 1.1) : 1.0;

    const maxForwardSpeed =
      (ground.surfaceType === 'grass' ? 24.0 : 37.5) * uphillTorque * (ground.surfaceType === 'puddle' ? 0.92 : 1.0);
    const maxReverseSpeed = -7.5;
    let targetPitch = 0;
    let isBraking = false;

    if (canControl && phys.grounded) {
      if (keys.accel) {
        const accelForce =
          (18.0 * uphillTorque - Math.max(0, phys.speed) * 0.34) * surfaceGrip;
        phys.speed = Math.min(
          maxForwardSpeed,
          phys.speed + (accelForce + slopeGravity * 0.5) * dt
        );
        targetPitch = 0.035;
      } else if (keys.reverse) {
        if (phys.speed > 0.4) {
          phys.speed = Math.max(0, phys.speed - 28.0 * surfaceGrip * dt);
          isBraking = true;
          targetPitch = -0.05;
        } else {
          phys.speed = Math.max(maxReverseSpeed, phys.speed - 9.5 * dt);
          isBraking = true;
        }
      } else {
        const drag = surfaceDrag + Math.abs(phys.speed) * 0.09;
        phys.speed += slopeGravity * 0.4 * dt;
        if (phys.speed > 0) phys.speed = Math.max(0, phys.speed - drag * dt);
        else if (phys.speed < 0) phys.speed = Math.min(0, phys.speed + drag * dt);
      }

      const targetSteer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      phys.steerInput = THREE.MathUtils.lerp(phys.steerInput, targetSteer, dt * 6.2);
    } else if (!canControl && phys.grounded) {
      phys.speed = THREE.MathUtils.lerp(phys.speed, 0, dt * 2.0);
      phys.steerInput = THREE.MathUtils.lerp(phys.steerInput, 0, dt * 5.0);
    }

    // Steering (only effective when grounded)
    if (phys.grounded) {
      const speedFactor = Math.min(1, Math.abs(phys.speed) / 5.5);
      const speedNormTurn = Math.min(1, Math.abs(phys.speed) / 37.5);
      const reverseSign = phys.speed >= -0.1 ? 1 : -1;
      const turnRate =
        2.35 * (1.28 - 0.52 * speedNormTurn) * surfaceGrip * speedFactor * reverseSign;
      phys.yaw += phys.steerInput * turnRate * dt;
    }

    // 4-substep open-world 3D integration (NO invisible road boundaries!)
    const subSteps = 4;
    const subDt = dt / subSteps;
    let latestGround = ground;

    for (let step = 0; step < subSteps; step++) {
      const forwardX = -Math.sin(phys.yaw);
      const forwardZ = -Math.cos(phys.yaw);

      if (phys.grounded) {
        phys.vel.x = forwardX * phys.speed;
        phys.vel.z = forwardZ * phys.speed;
        // Steep cliff wall pushback only when riding directly into an unclimbable cliff face
        if (latestGround.surfaceType === 'cliff') {
          const intoCliff = forwardX * latestGround.normal.x + forwardZ * latestGround.normal.z;
          if (intoCliff < -0.2) {
            phys.vel.x += latestGround.normal.x * 5.0;
            phys.vel.z += latestGround.normal.z * 5.0;
            phys.speed *= 0.92;
          }
        }
      } else {
        // Free-fall gravity!
        phys.vel.y -= 22.0 * subDt;
      }

      phys.pos.x += phys.vel.x * subDt;
      phys.pos.y += phys.vel.y * subDt;
      phys.pos.z += phys.vel.z * subDt;

      latestGround = sampleWorldGround(phys.pos.x, phys.pos.z, phys.t, phys.pos.y);
      phys.t = latestGround.trackInfo.t;

      // Ground contact vs True Cliff Free Fall detection
      const heightAboveGround = phys.pos.y - latestGround.groundY;

      if (phys.grounded) {
        if (heightAboveGround <= 2.4) {
          // Normal road/slope contact (handles steep downhill grades smoothly without false free-fall!)
          phys.pos.y = latestGround.groundY;
          phys.vel.y = 0;
          phys.airTime = 0;
          phys.airPitch = THREE.MathUtils.lerp(phys.airPitch, 0, subDt * 10);
          phys.airRoll = THREE.MathUtils.lerp(phys.airRoll, 0, subDt * 10);
        } else {
          // Crossed a genuine steep cliff drop-off (> 2.4m drop) -> enter free fall!
          phys.grounded = false;
          phys.airTime = 0;
          phys.fallStartY = phys.pos.y;
          phys.vel.y = Math.sin(phys.roadPitch) * phys.speed * 0.4;
        }
      } else {
        // Currently airborne in free fall
        phys.airTime += subDt;
        phys.airPitch = Math.min(0.65, phys.airPitch + 0.75 * subDt);
        phys.airRoll += phys.steerInput * 0.8 * subDt;

        if (phys.pos.y <= latestGround.groundY + 0.15) {
          const dropHeight = phys.fallStartY - latestGround.groundY;
          if (phys.airTime > 0.65 && dropHeight > 7.5 && phys.vel.y < -20.0) {
            // Genuine major cliff impact crash
            phys.crashed = true;
            phys.crashTimer = 1.8;
            phys.crashReason = 'Crashed after falling off mountain cliff';
            phys.pos.y = latestGround.groundY;
            phys.vel.set(0, 0, 0);
            phys.speed = 0;
            break;
          }
          // Soft landing
          phys.pos.y = latestGround.groundY;
          phys.vel.y = 0;
          phys.grounded = true;
          phys.airTime = 0;
        }
      }

      // Deep valley out-of-bounds fall
      if (phys.pos.y < -35) {
        phys.crashed = true;
        phys.crashTimer = 1.8;
        phys.crashReason = 'Fell into deep mountain valley';
        break;
      }

      // Collide with trees & large boulders
      const staticRes = resolveStaticCollisions(phys.pos, phys.yaw, phys.speed, 0.55);
      phys.speed = staticRes.speed;
      phys.yaw = staticRes.yaw;

      // Collide with other racers
      phys.speed = resolveRiderCollisions(
        phys.pos,
        phys.speed,
        'player',
        raceStateRef.current?.racers,
        0.65
      );
    }

    // Lap & finish line progression (active racing system)
    if (gamePhase === 'racing' && !phys.finished) {
      const tNow = phys.t;
      if (tNow > 0.25 && tNow < 0.75) {
        phys.maxCheckpoint = Math.max(phys.maxCheckpoint, 1);
      }
      if (tNow >= 0.75 && phys.maxCheckpoint === 1) {
        phys.maxCheckpoint = 2;
      }
      if (tNow < 0.15 && phys.maxCheckpoint === 2) {
        if (phys.lap >= TOTAL_LAPS) {
          phys.finished = true;
          phys.finishTime = raceStateRef.current.elapsedTime;
        } else {
          phys.lap += 1;
          phys.maxCheckpoint = 0;
        }
      }
    }

    // Suspension response & visual transforms
    const bumpAmp =
      phys.surfaceType === 'grass' ? 0.032 : phys.surfaceType === 'gravel' ? 0.02 : 0.008;
    const roadBump =
      phys.grounded && Math.abs(phys.speed) > 2
        ? Math.sin(state.clock.elapsedTime * 18) * bumpAmp * Math.min(1, Math.abs(phys.speed) / 25)
        : 0;
    phys.suspBob = THREE.MathUtils.lerp(phys.suspBob, roadBump, dt * 12);

    const targetRoadPitch = Math.asin(THREE.MathUtils.clamp(latestGround.slope, -0.45, 0.45));
    phys.roadPitch = THREE.MathUtils.lerp(phys.roadPitch, targetRoadPitch, dt * 6);

    wheelRotRef.current -= phys.speed * dt * 2.8;
    steerRef.current = phys.steerInput;
    const targetLean = phys.grounded
      ? phys.steerInput * 0.4 * Math.min(1, Math.abs(phys.speed) / 14)
      : phys.airRoll;
    leanRef.current = THREE.MathUtils.lerp(leanRef.current, targetLean, dt * 6.5);
    brakeRef.current = isBraking;
    pitchRef.current = phys.grounded
      ? THREE.MathUtils.lerp(pitchRef.current, targetPitch + phys.roadPitch, dt * 6.5)
      : -phys.airPitch;

    if (groupRef.current) {
      groupRef.current.position.set(phys.pos.x, phys.pos.y + phys.suspBob, phys.pos.z);
      groupRef.current.rotation.set(0, phys.yaw, 0);
      const modelGroup = groupRef.current.children[0];
      if (modelGroup?.userData?.updateVisuals) {
        modelGroup.userData.updateVisuals();
      }
    }

    if (raceStateRef.current) {
      const progress =
        phys.t > 0.9 && phys.lap === 1 && phys.maxCheckpoint === 0
          ? phys.t - 1
          : phys.lap - 1 + phys.t;

      raceStateRef.current.racers.player = {
        id: 'player',
        name: PLAYER_CONFIG.name,
        color: '#ff9500',
        lap: phys.lap,
        t: phys.t,
        totalProgress: phys.finished ? TOTAL_LAPS + 1 : progress,
        speed: Math.abs(phys.speed),
        finished: phys.finished,
        finishTime: phys.finishTime,
        pos: phys.pos.clone(),
      };
      raceStateRef.current.playerInPuddle =
        phys.grounded && phys.surfaceType === 'puddle' && Math.abs(phys.speed) > 4;
      raceStateRef.current.playerPos.copy(phys.pos);
      raceStateRef.current.playerSpeed = phys.speed;
      raceStateRef.current.playerGear = computeGear(phys.speed);
      raceStateRef.current.playerCrashed = phys.crashed;
      raceStateRef.current.crashReason = phys.crashReason;
      raceStateRef.current.surfaceType = phys.surfaceType;
    }

    // === CINEMATIC / THIRD-PERSON MOUNTAIN CAMERA ===
    const speedNorm = Math.min(1, Math.abs(phys.speed) / 37.5);
    const camDist = cinematicCam ? 6.8 + speedNorm * 0.9 : 4.9 + speedNorm * 0.7;
    const camHeight = (cinematicCam ? 2.85 : 2.2) - latestGround.slope * 1.5;
    const microVib = phys.grounded
      ? Math.sin(state.clock.elapsedTime * 28) * 0.012 * speedNorm
      : 0;

    const camYaw = phys.yaw - leanRef.current * 0.22;
    _camTargetPos.set(
      phys.pos.x + Math.sin(camYaw) * camDist,
      phys.pos.y + camHeight + microVib,
      phys.pos.z + Math.cos(camYaw) * camDist
    );

    camera.position.lerp(_camTargetPos, 1 - Math.exp(-8.5 * dt));

    _camLookAt.set(
      phys.pos.x - Math.sin(phys.yaw) * 7.5,
      phys.pos.y + 1.15 + latestGround.slope * 2.0,
      phys.pos.z - Math.cos(phys.yaw) * 7.5
    );
    camera.lookAt(_camLookAt);

    const targetFov = (cinematicCam ? 68 : 58) + speedNorm * 10;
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
