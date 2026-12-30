import * as THREE from 'three';
import { TRACK_CONTROL_POINTS, ROAD_WIDTH, TRACK_HALF_WIDTH, PUDDLE_CONFIGS } from './constants';

export const TRACK_CURVE = new THREE.CatmullRomCurve3(TRACK_CONTROL_POINTS, true, 'catmullrom', 0.5);
export const TRACK_LENGTH = TRACK_CURVE.getLength();

const SAMPLE_COUNT = 800;
export const TRACK_SAMPLES = [];

const UP = new THREE.Vector3(0, 1, 0);

for (let i = 0; i < SAMPLE_COUNT; i++) {
  const t = i / SAMPLE_COUNT;
  const point = TRACK_CURVE.getPointAt(t);
  const tangent = TRACK_CURVE.getTangentAt(t).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
  const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

  // Estimate horizontal curvature for AI cornering speed modulation
  const tPrev = (t - 0.01 + 1) % 1;
  const tNext = (t + 0.01) % 1;
  const tanPrev = TRACK_CURVE.getTangentAt(tPrev);
  const tanNext = TRACK_CURVE.getTangentAt(tNext);
  const curvature = tanPrev.distanceTo(tanNext);

  TRACK_SAMPLES.push({
    t,
    point,
    tangent,
    right,
    normal,
    curvature,
  });
}

/**
 * Fast nearest track sample lookup. If hintIndex is provided, searches a local window first,
 * falling back to full scan if far away.
 */
export function getNearestTrackInfo(x, z, hintT = null) {
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintT !== null && hintT >= 0 && hintT <= 1) {
    const centerIdx = Math.floor(hintT * SAMPLE_COUNT) % SAMPLE_COUNT;
    const windowSize = 60;
    for (let offset = -windowSize; offset <= windowSize; offset++) {
      const idx = (centerIdx + offset + SAMPLE_COUNT) % SAMPLE_COUNT;
      const p = TRACK_SAMPLES[idx].point;
      const dx = x - p.x;
      const dz = z - p.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = idx;
      }
    }
  }

  // Fallback full scan if no hint or distance is suspiciously large
  if (hintT === null || bestDistSq > 900) {
    bestDistSq = Infinity;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const p = TRACK_SAMPLES[i].point;
      const dx = x - p.x;
      const dz = z - p.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
  }

  const sample = TRACK_SAMPLES[bestIdx];
  const dx = x - sample.point.x;
  const dz = z - sample.point.z;
  const lateralOffset = dx * sample.right.x + dz * sample.right.z;
  const forwardOffset = dx * sample.tangent.x + dz * sample.tangent.z;
  const exactT = (sample.t + forwardOffset / TRACK_LENGTH + 1) % 1;

  return {
    index: bestIdx,
    t: exactT,
    sample,
    lateralOffset,
    distFromCenter: Math.abs(lateralOffset),
    roadHeight: sample.point.y + forwardOffset * sample.tangent.y,
  };
}

/**
 * Deterministic pseudo-noise for rolling hills & distant mountains
 */
function hashNoise(x, z) {
  return (
    Math.sin(x * 0.018) * Math.cos(z * 0.016) * 4.5 +
    Math.sin(x * 0.045 + z * 0.038) * 1.8 +
    Math.cos(x * 0.09 - z * 0.07) * 0.65
  );
}

/**
 * Computes terrain height at (x, z), smoothly flattening near the track road
 * and rising into forest hills and distant mountains further away.
 */
export function getTerrainHeight(x, z) {
  // Find nearest track point (coarse scan every 4th sample for terrain generation speed)
  let minDistSq = Infinity;
  let nearestY = 0;

  for (let i = 0; i < SAMPLE_COUNT; i += 6) {
    const p = TRACK_SAMPLES[i].point;
    const dx = x - p.x;
    const dz = z - p.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDistSq) {
      minDistSq = dSq;
      nearestY = p.y;
    }
  }

  const dist = Math.sqrt(minDistSq);
  const roadEdge = TRACK_HALF_WIDTH + 2.5;

  // Lake depression on the inner-west side around (-95, -50)
  const lakeDx = x - -115;
  const lakeDz = z - -30;
  const lakeDist = Math.sqrt(lakeDx * lakeDx + lakeDz * lakeDz);
  if (lakeDist < 48 && dist > roadEdge + 4) {
    const lakeBlend = Math.max(0, 1 - lakeDist / 48);
    return -1.8 * lakeBlend + nearestY * (1 - lakeBlend) * 0.2;
  }

  if (dist <= roadEdge) {
    return nearestY - 0.12; // Slightly below road surface to prevent z-fighting
  }

  const blend = Math.min(1, (dist - roadEdge) / 28);
  const smoothBlend = blend * blend * (3 - 2 * blend);

  // Distant mountain rim
  const radialDist = Math.sqrt((x - 85) * (x - 85) + (z - 5) * (z - 5));
  const mountainBoost = Math.max(0, (radialDist - 230) * 0.28);

  const hillOffset = hashNoise(x, z) + mountainBoost;
  return nearestY * (1 - smoothBlend * 0.5) + (nearestY + hillOffset) * smoothBlend;
}

/**
 * Precomputed puddle world transforms
 */
export function getPuddleWorldData() {
  return PUDDLE_CONFIGS.map((puddle, idx) => {
    const point = TRACK_CURVE.getPointAt(puddle.t);
    const tangent = TRACK_CURVE.getTangentAt(puddle.t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
    const pos = point.clone().addScaledVector(right, puddle.offset);
    pos.y += 0.035;
    const angle = Math.atan2(tangent.x, tangent.z);
    return {
      id: idx,
      position: pos,
      radius: puddle.radius,
      rotationY: angle,
      t: puddle.t,
      offset: puddle.offset,
    };
  });
}

export const PUDDLES = getPuddleWorldData();

/**
 * Procedural muddy forest rally road texture with tire ruts, wet mud sheen, and gravel grain
 */
export function createRoadTexture(wetness = 1.0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Rich earthy mud & packed dirt base
  ctx.fillStyle = wetness > 0.7 ? '#3b2b1e' : '#4f3a29';
  ctx.fillRect(0, 0, 512, 512);

  // Gravel, soil, and pebble grain
  for (let i = 0; i < 20000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const tone = Math.random();
    if (tone < 0.45) {
      const r = 42 + Math.floor(Math.random() * 28);
      const g = 30 + Math.floor(Math.random() * 20);
      const b = 20 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
    } else {
      const r = 74 + Math.floor(Math.random() * 34);
      const g = 55 + Math.floor(Math.random() * 26);
      const b = 38 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
    }
    ctx.fillRect(x, y, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }

  // Organic mud patches along the trail
  for (let i = 0; i < 36; i++) {
    const x = 40 + Math.random() * 432;
    const y = Math.random() * 512;
    const rx = 18 + Math.random() * 45;
    const ry = 28 + Math.random() * 65;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    grad.addColorStop(0, `rgba(28, 19, 12, ${0.55 + wetness * 0.25})`);
    grad.addColorStop(1, 'rgba(28, 19, 12, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Single central worn dirt-bike rut
  const centerRut = ctx.createLinearGradient(170, 0, 342, 0);
  centerRut.addColorStop(0, 'rgba(22,15,9,0)');
  centerRut.addColorStop(0.5, `rgba(18,12,7,${0.58 + wetness * 0.24})`);
  centerRut.addColorStop(1, 'rgba(22,15,9,0)');
  ctx.fillStyle = centerRut;
  ctx.fillRect(170, 0, 172, 512);

  // Soft mossy/grassy forest edges blending into terrain
  const leftShoulder = ctx.createLinearGradient(0, 0, 95, 0);
  leftShoulder.addColorStop(0, 'rgba(37, 61, 30, 0.98)');
  leftShoulder.addColorStop(0.6, 'rgba(37, 61, 30, 0.55)');
  leftShoulder.addColorStop(1, 'rgba(37, 61, 30, 0)');
  ctx.fillStyle = leftShoulder;
  ctx.fillRect(0, 0, 95, 512);

  const rightShoulder = ctx.createLinearGradient(417, 0, 512, 0);
  rightShoulder.addColorStop(0, 'rgba(37, 61, 30, 0)');
  rightShoulder.addColorStop(0.4, 'rgba(37, 61, 30, 0.55)');
  rightShoulder.addColorStop(1, 'rgba(37, 61, 30, 0.98)');
  ctx.fillStyle = rightShoulder;
  ctx.fillRect(417, 0, 95, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 80);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Procedural lush forest floor / moss & grass texture
 */
export function createGroundTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#253d1e';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 20000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 24 + Math.floor(Math.random() * 32);
    const g = 48 + Math.floor(Math.random() * 44);
    const b = 18 + Math.floor(Math.random() * 22);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  return tex;
}

/**
 * Checkered start/finish banner texture
 */
export function createCheckeredTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const size = 32;

  for (let y = 0; y < 128; y += size) {
    for (let x = 0; x < 512; x += size) {
      const isWhite = ((x / size) + (y / size)) % 2 === 0;
      ctx.fillStyle = isWhite ? '#f4f4f6' : '#151518';
      ctx.fillRect(x, y, size, size);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
