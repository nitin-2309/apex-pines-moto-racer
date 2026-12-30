import * as THREE from 'three';
import {
  TRACK_CURVE,
  getNearestTrackInfo,
  getTerrainHeight,
  PUDDLES,
} from './trackUtils';
import { TRACK_HALF_WIDTH } from './constants';

const _up = new THREE.Vector3(0, 1, 0);

/**
 * Samples the true 3D ground height, surface normal, slope steepness, and surface type
 * at any world (x, z) coordinate with smooth road-to-terrain blending.
 */
export function sampleWorldGround(x, z, hintT = null, hintY = null) {
  const trackInfo = getNearestTrackInfo(x, z, hintT, hintY);
  const terrainY = getTerrainHeight(x, z);

  const onAsphalt = trackInfo.distFromCenter <= TRACK_HALF_WIDTH + 0.45;
  const onGravelShoulder =
    !onAsphalt && trackInfo.distFromCenter <= TRACK_HALF_WIDTH + 2.8;

  // Compute terrain normal via central finite differences
  const eps = 1.4;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);

  const terrainNormal = new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();

  if (onAsphalt) {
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
    // Smoothly blend road height into terrain height across the 2.35m shoulder (no sudden step!)
    const blend = (trackInfo.distFromCenter - (TRACK_HALF_WIDTH + 0.45)) / 2.35;
    const smoothBlend = blend * blend * (3 - 2 * blend);
    const groundY = THREE.MathUtils.lerp(trackInfo.roadHeight, terrainY, smoothBlend);
    return {
      groundY,
      normal: terrainNormal,
      slope: trackInfo.slope * (1 - smoothBlend),
      steepness: Math.acos(THREE.MathUtils.clamp(terrainNormal.y, -1, 1)),
      surfaceType: 'gravel',
      trackInfo,
    };
  }

  const steepness = Math.acos(THREE.MathUtils.clamp(terrainNormal.y, -1, 1));
  const surfaceType = steepness > 0.72 ? 'cliff' : 'grass'; // > ~41 deg is steep cliff

  return {
    groundY: terrainY,
    normal: terrainNormal,
    slope: 0,
    steepness,
    surfaceType,
    trackInfo,
  };
}

export function getCheckpointTransform(t) {
  const safeT = ((t % 1) + 1) % 1;
  const p = TRACK_CURVE.getPointAt(safeT);
  const tan = TRACK_CURVE.getTangentAt(safeT).normalize();
  const right = new THREE.Vector3().crossVectors(tan, _up).normalize();
  const pos = p.clone().addScaledVector(right, 0.8);
  const yaw = Math.atan2(-tan.x, -tan.z);
  return { pos, yaw, t: safeT };
}
