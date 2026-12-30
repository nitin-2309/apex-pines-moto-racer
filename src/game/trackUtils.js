import * as THREE from 'three';
import { TRACK_CONTROL_POINTS, TRACK_HALF_WIDTH, PUDDLE_CONFIGS } from './constants';

export const TRACK_CURVE = new THREE.CatmullRomCurve3(TRACK_CONTROL_POINTS, true, 'catmullrom', 0.5);
export const TRACK_LENGTH = TRACK_CURVE.getLength();

const SAMPLE_COUNT = 1600;
export const TRACK_SAMPLES = [];

const UP = new THREE.Vector3(0, 1, 0);

for (let i = 0; i < SAMPLE_COUNT; i++) {
  const t = i / SAMPLE_COUNT;
  const point = TRACK_CURVE.getPointAt(t);
  const tangent = TRACK_CURVE.getTangentAt(t).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
  const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

  const tPrev = (t - 0.008 + 1) % 1;
  const tNext = (t + 0.008) % 1;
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
export function getNearestTrackInfo(x, z, hintT = null, hintY = null) {
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintT !== null && hintT >= 0 && hintT <= 1) {
    const centerIdx = Math.floor(hintT * SAMPLE_COUNT) % SAMPLE_COUNT;
    const windowSize = 85;
    for (let offset = -windowSize; offset <= windowSize; offset++) {
      const idx = (centerIdx + offset + SAMPLE_COUNT) % SAMPLE_COUNT;
      const p = TRACK_SAMPLES[idx].point;
      if (hintY !== null && Math.abs(p.y - hintY) > 16) continue;
      const dx = x - p.x;
      const dz = z - p.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = idx;
      }
    }
  }

  if (hintT === null || bestDistSq > 1200) {
    bestDistSq = Infinity;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const p = TRACK_SAMPLES[i].point;
      const dx = x - p.x;
      const dz = z - p.z;
      const yPenalty = hintY !== null ? Math.pow(Math.max(0, Math.abs(p.y - hintY) - 10), 2) * 4 : 0;
      const dSq = dx * dx + dz * dz + yPenalty;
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
  const exactPoint = TRACK_CURVE.getPointAt(exactT);

  return {
    index: bestIdx,
    t: exactT,
    sample,
    lateralOffset,
    distFromCenter: Math.abs(lateralOffset),
    roadHeight: exactPoint.y,
    slope: sample.tangent.y,
  };
}

function mountainNoise(x, z) {
  return (
    Math.sin(x * 0.012) * Math.cos(z * 0.011) * 32.0 +
    Math.sin(x * 0.026 + z * 0.022) * 14.0 +
    Math.cos(x * 0.058 - z * 0.05) * 5.2
  );
}

/**
 * Computes steep Himalayan mountain terrain height at (x, z).
 * Carves narrow road shelves into steep mountain slopes, with towering rock cliffs
 * above and deep valleys plunging far below the road.
 */
export function getTerrainHeight(x, z) {
  let minDistSq = Infinity;
  let nearestY = 0;
  let nearestSample = TRACK_SAMPLES[0];

  for (let i = 0; i < SAMPLE_COUNT; i += 3) {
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
  const roadEdge = TRACK_HALF_WIDTH + 3.0;

  // Deep mountain river gorge on the west side
  const riverDx = x - -145;
  const riverDz = z - -25;
  const riverDist = Math.sqrt(riverDx * riverDx + riverDz * riverDz);
  if (riverDist < 65 && dist > roadEdge + 4) {
    const riverBlend = Math.max(0, 1 - riverDist / 65);
    return -14.0 * riverBlend + nearestY * (1 - riverBlend) * 0.15;
  }

  if (dist <= roadEdge) {
    return nearestY - 0.38; // Always safely below spline road & embankment skirts
  }

  const blend = Math.min(1, (dist - roadEdge) / 24);
  const smoothBlend = blend * blend * (3 - 2 * blend);

  // Steep mountain cliff wall on one side, deep valley drop-off on the other
  const sideSign =
    (x - nearestSample.point.x) * nearestSample.right.x +
    (z - nearestSample.point.z) * nearestSample.right.z;
  const cliffOrValley =
    sideSign > 0
      ? Math.min(90, (dist - roadEdge) * 1.2)
      : -Math.min(72, (dist - roadEdge) * 0.9);

  // Continuous ridged mountain massif (no cone peaks needed)
  const radialDist = Math.sqrt((x - 125) * (x - 125) + (z - 0) * (z - 0));
  const ridgeWave = Math.abs(Math.sin(x * 0.008 + z * 0.007)) * 38;
  const outerRidge = Math.max(0, (radialDist - 240) * 0.68) + (radialDist > 210 ? ridgeWave : 0);

  const terrainOffset = mountainNoise(x, z) + cliffOrValley + outerRidge;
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

  // Irregular dirt, gravel, and loose-stone erosion encroaching on edges
  const leftDirt = ctx.createLinearGradient(0, 0, 96, 0);
  leftDirt.addColorStop(0, 'rgba(78, 66, 52, 0.98)');
  leftDirt.addColorStop(0.55, 'rgba(68, 58, 46, 0.68)');
  leftDirt.addColorStop(1, 'rgba(68, 58, 46, 0)');
  ctx.fillStyle = leftDirt;
  ctx.fillRect(0, 0, 96, 512);

  const rightDirt = ctx.createLinearGradient(416, 0, 512, 0);
  rightDirt.addColorStop(0, 'rgba(68, 58, 46, 0)');
  rightDirt.addColorStop(0.45, 'rgba(68, 58, 46, 0.68)');
  rightDirt.addColorStop(1, 'rgba(78, 66, 52, 0.98)');
  ctx.fillStyle = rightDirt;
  ctx.fillRect(416, 0, 96, 512);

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

/**
 * Alpha-cutout 3D pine/deodar needle bough texture
 */
export function createPineFoliageTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // Woody central twig
  ctx.strokeStyle = '#3d2c1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 250);
  ctx.lineTo(128, 18);
  ctx.stroke();

  // Dense individual pine needle clusters radiating out
  for (let i = 0; i < 420; i++) {
    const y = 20 + Math.random() * 215;
    const spread = 18 + (y / 256) * 86;
    const side = Math.random() > 0.5 ? 1 : -1;
    const x1 = 128 + (Math.random() - 0.5) * 14;
    const x2 = 128 + side * (12 + Math.random() * spread);
    const y2 = y - 14 - Math.random() * 26;

    const r = 34 + Math.floor(Math.random() * 34);
    const g = 58 + Math.floor(Math.random() * 44);
    const b = 26 + Math.floor(Math.random() * 20);
    ctx.strokeStyle = `rgb(${r},${g},${b})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

/**
 * Alpha-cutout 3D broadleaf Himalayan oak/maple leaf cluster texture
 */
export function createBroadleafTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  for (let i = 0; i < 110; i++) {
    const cx = 36 + Math.random() * 184;
    const cy = 36 + Math.random() * 184;
    const rx = 12 + Math.random() * 16;
    const ry = 7 + Math.random() * 10;
    const angle = Math.random() * Math.PI * 2;
    const r = 48 + Math.floor(Math.random() * 42);
    const g = 74 + Math.floor(Math.random() * 48);
    const b = 28 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

