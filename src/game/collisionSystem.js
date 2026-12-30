import * as THREE from 'three';

/**
 * Spatial Hash Grid for O(1) broad-phase collision queries against
 * trees, boulders, and solid forest obstacles.
 */
export class SpatialCollisionGrid {
  constructor(cellSize = 10) {
    this.cellSize = cellSize;
    this.cells = new Map();
  }

  clear() {
    this.cells.clear();
  }

  _key(cx, cz) {
    return `${cx},${cz}`;
  }

  insert(x, z, radius, type = 'obstacle') {
    const minCx = Math.floor((x - radius) / this.cellSize);
    const maxCx = Math.floor((x + radius) / this.cellSize);
    const minCz = Math.floor((z - radius) / this.cellSize);
    const maxCz = Math.floor((z + radius) / this.cellSize);
    const item = { x, z, radius, type };

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const k = this._key(cx, cz);
        if (!this.cells.has(k)) this.cells.set(k, []);
        this.cells.get(k).push(item);
      }
    }
  }

  query(x, z, searchRadius = 3.0) {
    const minCx = Math.floor((x - searchRadius) / this.cellSize);
    const maxCx = Math.floor((x + searchRadius) / this.cellSize);
    const minCz = Math.floor((z - searchRadius) / this.cellSize);
    const maxCz = Math.floor((z + searchRadius) / this.cellSize);
    const results = [];
    const seen = new Set();

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const list = this.cells.get(this._key(cx, cz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (!seen.has(item)) {
            seen.add(item);
            results.push(item);
          }
        }
      }
    }
    return results;
  }
}

export const worldCollisionGrid = new SpatialCollisionGrid(10);

/**
 * Resolves circle-vs-circle swept collision against static obstacles (trees, rocks)
 * and smoothly slides velocity along the tangent without teleporting or sticking.
 */
export function resolveStaticCollisions(pos, yaw, speed, bikeRadius = 0.55) {
  const nearby = worldCollisionGrid.query(pos.x, pos.z, 3.5);
  let newSpeed = speed;
  let newYaw = yaw;
  let collided = false;

  for (let i = 0; i < nearby.length; i++) {
    const obs = nearby[i];
    const dx = pos.x - obs.x;
    const dz = pos.z - obs.z;
    const minDist = bikeRadius + obs.radius;
    const distSq = dx * dx + dz * dz;

    if (distSq < minDist * minDist && distSq > 1e-6) {
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;

      // Push out smoothly along contact normal
      pos.x += nx * overlap;
      pos.z += nz * overlap;

      // Project forward velocity onto contact tangent so bike slides instead of sticking
      const fx = -Math.sin(newYaw);
      const fz = -Math.cos(newYaw);
      const vn = fx * nx + fz * nz;
      if (vn < 0) {
        newSpeed *= 0.65;
        // Gently deflect yaw away from obstacle
        const tx = -nz;
        const tz = nx;
        const sign = fx * tx + fz * tz >= 0 ? 1 : -1;
        const slideX = tx * sign;
        const slideZ = tz * sign;
        const slideYaw = Math.atan2(-slideX, -slideZ);
        let diff = slideYaw - newYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        newYaw += diff * 0.25;
      }
      collided = true;
    }
  }

  return { speed: newSpeed, yaw: newYaw, collided };
}

/**
 * Resolves rider-vs-rider collision so motorcycles never pass through one another.
 */
export function resolveRiderCollisions(pos, speed, selfId, racersMap, bikeRadius = 0.65) {
  if (!racersMap) return speed;
  let newSpeed = speed;
  const racers = Object.values(racersMap);

  for (let i = 0; i < racers.length; i++) {
    const other = racers[i];
    if (!other || other.id === selfId || !other.pos) continue;
    // Ignore if on a different elevation tier of a switchback
    if (Math.abs(pos.y - other.pos.y) > 2.5) continue;

    const dx = pos.x - other.pos.x;
    const dz = pos.z - other.pos.z;
    const minDist = bikeRadius * 2;
    const distSq = dx * dx + dz * dz;

    if (distSq < minDist * minDist && distSq > 1e-6) {
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = (minDist - dist) * 0.65;
      pos.x += nx * overlap;
      pos.z += nz * overlap;
      newSpeed *= 0.88;
    }
  }
  return newSpeed;
}
