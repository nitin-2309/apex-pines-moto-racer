import * as THREE from 'three';
import {
  TRACK_CURVE,
  TRACK_SAMPLES,
  getNearestTrackInfo,
  getTerrainHeight,
  PUDDLES,
} from './trackUtils';
import { TRACK_HALF_WIDTH } from './constants';

const _up = new THREE.Vector3(0, 1, 0);

/**
 * Samples the true 3D ground height, surface normal, slope steepness, and surface type
 * at any world (x, z) coordinate — supporting seamless transition between the mountain road
 * and the surrounding open-world terrain (grass, gravel, steep slopes, and cliffs).
 */
export function sampleWorldGround(x, z, hintT = null) {
  const trackInfo = getNearestTrackInfo(x, z, hintT);
  const terrainY = getTerrainHeight(x, z);

  // Check if within the road or gravel shoulder corridor
  const onAsphalt = trackInfo.distFromCenter <= TRACK_HALF_WIDTH + 0.35;
  const onGravelShoulder =
    !onAsphalt && trackInfo.distFromCenter <= TRACK_HALF_WIDTH + 2.4;

  // Compute terrain normal via central finite differences
  const eps = 1.2;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);

  const terrainNormal = new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();

  if (onAsphalt) {
    // Check if inside a road puddle
    let inPuddle = false;
    for (let i = 0; i < PUDDLES.length; i++) {
      const pud = PUDDLES[i];
      const dx = x - pud.position.x;
      const dz = z - pud.position.z;
      if (dx * dx + dz * dz < pud.radius * pud.radius) {
        inPuddle = true;
        break;
      }
    }

    return {
      groundY: trackInfo.roadHeight,
      normal: trackInfo.sample.normal.clone(),
      slope: trackInfo.slope,
      steepness: Math.acos(THREE.MathUtils.clamp(trackInfo.sample.normal.y, -1, 1)),
      surfaceType: inPuddle ? 'puddle' : 'asphalt',
      trackInfo,
    };
  }

  if (onGravelShoulder) {
    // Blend road height smoothly into terrain height across the gravel shoulder
    const blend = (trackInfo.distFromCenter - (TRACK_HALF_WIDTH + 0.35)) / 2.05;
    const groundY = THREE.MathUtils.lerp(trackInfo.roadHeight, terrainY, blend * 0.65);
    return {
      groundY,
      normal: terrainNormal,
      slope: trackInfo.slope,
      steepness: Math.acos(THREE.MathUtils.clamp(terrainNormal.y, -1, 1)),
      surfaceType: 'gravel',
      trackInfo,
    };
  }

  // Open-world mountain terrain (grass, forest floor, accessible slopes, or steep cliffs)
  const steepness = Math.acos(THREE.MathUtils.clamp(terrainNormal.y, -1, 1));
  const surfaceType = steepness > 0.68 ? 'cliff' : 'grass'; // > ~39 deg is steep cliff

  return {
    groundY: terrainY,
    normal: terrainNormal,
    slope: 0,
    steepness,
    surfaceType,
    trackInfo,
  };
}

/**
 * Returns a valid checkpoint transform on the road at parameter t.
 */
export function getCheckpointTransform(t) {
  const safeT = ((t % 1) + 1) % 1;
  const p = TRACK_CURVE.getPointAt(safeT);
  const tan = TRACK_CURVE.getTangentAt(safeT).normalize();
  const right = new THREE.Vector3().crossVectors(tan, _up).normalize();
  const pos = p.clone().addScaledVector(right, 1.0);
  const yaw = Math.atan2(-tan.x, -tan.z);
  return { pos, yaw, t: safeT };
}
