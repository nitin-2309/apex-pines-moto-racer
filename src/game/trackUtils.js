import * as THREE from 'three';
import { TRACK_CONTROL_POINTS, TRACK_HALF_WIDTH, PUDDLE_CONFIGS } from './constants';

export const TRACK_CURVE = new THREE.CatmullRomCurve3(TRACK_CONTROL_POINTS, true, 'catmullrom', 0.5);
export const TRACK_LENGTH = TRACK_CURVE.getLength();

const SAMPLE_COUNT = 1000;
export const TRACK_SAMPLES = [];

const UP = new THREE.Vector3(0, 1, 0);

for (let i = 0; i < SAMPLE_COUNT; i++) {
  const t = i / SAMPLE_COUNT;
  const point = TRACK_CURVE.getPointAt(t);
  const tangent = TRACK_CURVE.getTangentAt(t).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
  const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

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
 * Fast nearest track sample lookup.
 */
export function getNearestTrackInfo(x, z, hintT = null) {
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintT !== null && hintT >= 0 && hintT <= 1) {
    const centerIdx = Math.floor(hintT * SAMPLE_COUNT) % SAMPLE_COUNT;
    const windowSize = 70;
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

  if (hintT === null || bestDistSq > 1000) {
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
    slope: sample.tangent.y,
  };
}

function mountainNoise(x, z) {
  return (
    Math.sin(x * 0.011) * Math.cos(z * 0.01) * 18.0 +
    Math.sin(x * 0.024 + z * 0.021) * 8.5 +
    Math.cos(x * 0.055 - z * 0.048) * 3.2
  );
}

/**
 * Computes Himalayan mountain terrain height at (x, z).
 * Conforms smoothly to the winding mountain road, with steep cliffs on one side,
 * deep valleys on the other, and massive rising mountain ranges in the distance.
 */
export function getTerrainHeight(x, z) {
  let minDistSq = Infinity;
  let nearestY = 0;
  let nearestSample = TRACK_SAMPLES[0];

  for (let i = 0; i < SAMPLE_COUNT; i += 6) {
    const s = TRACK_SAMPLES[i];
    const p = s.point;
    const dx = x - p.x;
    const dz = z - p.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDistSq) {
      minDistSq = dSq;
      nearestY = p.y;
      nearestSample = s;
    }
  }

  const dist = Math.sqrt(minDistSq);
  const roadEdge = TRACK_HALF_WIDTH + 1.8;

  // Deep mountain river valley depression on the west side
  const riverDx = x - -145;
  const riverDz = z - -25;
  const riverDist = Math.sqrt(riverDx * riverDx + riverDz * riverDz);
  if (riverDist < 62 && dist > roadEdge + 4) {
    const riverBlend = Math.max(0, 1 - riverDist / 62);
    return -5.5 * riverBlend + nearestY * (1 - riverBlend) * 0.25;
  }

  if (dist <= roadEdge) {
    return nearestY - 0.12;
  }

  const blend = Math.min(1, (dist - roadEdge) / 34);
  const smoothBlend = blend * blend * (3 - 2 * blend);

  // Asymmetric cliff / valley feel: one side rises into rocky cliff, other drops into valley
  const sideSign =
    (x - nearestSample.point.x) * nearestSample.right.x +
    (z - nearestSample.point.z) * nearestSample.right.z;
  const cliffOrValley = sideSign > 0 ? Math.min(24, (dist - roadEdge) * 0.45) : -Math.min(16, (dist - roadEdge) * 0.28);

  // Massive outer Himalayan mountain ridges
  const radialDist = Math.sqrt((x - 130) * (x - 130) + (z - 10) * (z - 10));
  const outerRidge = Math.max(0, (radialDist - 290) * 0.42);

  const terrainOffset = mountainNoise(x, z) + cliffOrValley * (1 - smoothBlend * 0.35) + outerRidge;
  return nearestY + terrainOffset * smoothBlend;
}

export function getPuddleWorldData() {
  return PUDDLE_CONFIGS.map((puddle, idx) => {
    const point = TRACK_CURVE.getPointAt(puddle.t);
    const tangent = TRACK_CURVE.getTangentAt(puddle.t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
    const pos = point.clone().addScaledVector(right, puddle.offset);
    pos.y += 0.032;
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
 * Weathered Himalayan mountain asphalt road texture:
 * Cracks, tar patch repairs, faded broken center line, potholes, and gravel/dirt edges.
 */
export function createRoadTexture(wetness = 0.5) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Weathered mountain asphalt base
  ctx.fillStyle = wetness > 0.7 ? '#262a2e' : '#35393e';
  ctx.fillRect(0, 0, 512, 512);

  // Aggregate stone & grit grain
  for (let i = 0; i < 22000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 34 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Dark asphalt patch repairs
  for (let i = 0; i < 7; i++) {
    const px = 90 + Math.random() * 300;
    const py = Math.random() * 450;
    const pw = 35 + Math.random() * 65;
    const ph = 40 + Math.random() * 80;
    ctx.fillStyle = `rgba(24, 26, 29, ${0.55 + wetness * 0.2})`;
    ctx.fillRect(px, py, pw, ph);
  }

  // Small cracks & tar lines
  ctx.strokeStyle = 'rgba(18, 19, 22, 0.75)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    let cx = 60 + Math.random() * 392;
    let cy = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 28;
      cy += 10 + Math.random() * 20;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Occasional small potholes / worn spots
  for (let i = 0; i < 5; i++) {
    const x = 80 + Math.random() * 352;
    const y = Math.random() * 512;
    const r = 6 + Math.random() * 10;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, 'rgba(14, 15, 17, 0.85)');
    grad.addColorStop(0.7, 'rgba(42, 36, 30, 0.5)');
    grad.addColorStop(1, 'rgba(42, 36, 30, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faded broken center line (worn out in places)
  ctx.fillStyle = 'rgba(224, 206, 150, 0.42)';
  for (let y = 24; y < 512; y += 128) {
    if (Math.random() > 0.2) {
      ctx.fillRect(252, y, 8, 44);
    }
  }

  // Dirt, dust, and gravel accumulation along road edges
  const leftDirt = ctx.createLinearGradient(0, 0, 72, 0);
  leftDirt.addColorStop(0, 'rgba(84, 70, 52, 0.95)');
  leftDirt.addColorStop(0.5, 'rgba(74, 62, 48, 0.55)');
  leftDirt.addColorStop(1, 'rgba(74, 62, 48, 0)');
  ctx.fillStyle = leftDirt;
  ctx.fillRect(0, 0, 72, 512);

  const rightDirt = ctx.createLinearGradient(440, 0, 512, 0);
  rightDirt.addColorStop(0, 'rgba(74, 62, 48, 0)');
  rightDirt.addColorStop(0.5, 'rgba(74, 62, 48, 0.55)');
  rightDirt.addColorStop(1, 'rgba(84, 70, 52, 0.95)');
  ctx.fillStyle = rightDirt;
  ctx.fillRect(440, 0, 72, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 110);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Himalayan rocky alpine soil & mountain grass texture
 */
export function createGroundTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3d4432';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 22000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rRoll = Math.random();
    if (rRoll < 0.45) {
      // Mountain rock & slate grey-brown
      const v = 64 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgb(${v + 6},${v + 2},${v - 4})`;
    } else if (rRoll < 0.8) {
      // Alpine moss & pine grass
      const r = 46 + Math.floor(Math.random() * 34);
      const g = 64 + Math.floor(Math.random() * 42);
      const b = 32 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
    } else {
      // Dry earth & gravel
      const r = 88 + Math.floor(Math.random() * 34);
      const g = 74 + Math.floor(Math.random() * 26);
      const b = 56 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
    }
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(48, 48);
  return tex;
}

/**
 * Himalayan deodar/cedar bark texture
 */
export function createBarkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#382b22';
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    const w = 2 + Math.random() * 5;
    const h = 18 + Math.random() * 52;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(22, 17, 13, 0.58)' : 'rgba(78, 62, 48, 0.45)';
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
