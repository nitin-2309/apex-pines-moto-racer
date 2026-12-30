import * as THREE from 'three';

export const TOTAL_LAPS = 2;
export const ROAD_WIDTH = 4.6;
export const TRACK_HALF_WIDTH = ROAD_WIDTH / 2;
export const WALL_OFFSET = TRACK_HALF_WIDTH + 1.1; // Tight forest tree boundary

// Closed-loop forest rally circuit with sharp cuts, S-bends, elevation climbs, and hairpin U-turns
export const TRACK_CONTROL_POINTS = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0.4, -75),
  // Sharp Hairpin U-Turn #1 (North-East)
  new THREE.Vector3(18, 2.2, -140),
  new THREE.Vector3(62, 4.8, -155),
  new THREE.Vector3(78, 5.5, -112),
  // Tight S-Cut Chicane
  new THREE.Vector3(48, 3.8, -68),
  new THREE.Vector3(96, 6.2, -25),
  // Fast Sweeping Climb
  new THREE.Vector3(175, 9.5, -45),
  new THREE.Vector3(235, 7.0, -10),
  // Sharp Hairpin U-Turn #2 (East)
  new THREE.Vector3(245, 4.0, 48),
  new THREE.Vector3(195, 2.2, 62),
  new THREE.Vector3(162, 1.5, 28),
  // Sharp Cut South-East
  new THREE.Vector3(188, 4.5, 118),
  new THREE.Vector3(135, 7.2, 178),
  // Hairpin U-Turn #3 (South)
  new THREE.Vector3(72, 5.0, 195),
  new THREE.Vector3(46, 3.2, 145),
  // Final S-Bend to Finish Straight
  new THREE.Vector3(-8, 1.8, 165),
  new THREE.Vector3(-48, 0.4, 110),
  new THREE.Vector3(-22, 0.0, 50),
];

// Muddy water puddle positions along the narrow single-track trail
export const PUDDLE_CONFIGS = [
  { t: 0.06, offset: -0.4, radius: 1.7 },
  { t: 0.16, offset: 0.5, radius: 1.9 },
  { t: 0.27, offset: -0.3, radius: 1.6 },
  { t: 0.41, offset: 0.4, radius: 2.0 },
  { t: 0.55, offset: -0.5, radius: 1.8 },
  { t: 0.69, offset: 0.4, radius: 1.8 },
  { t: 0.82, offset: -0.3, radius: 1.7 },
  { t: 0.93, offset: 0.2, radius: 1.6 },
];

export const WEATHER_PRESETS = {
  day: {
    id: 'day',
    label: 'Sunlit Forest Day',
    description: 'Golden sunlight through dense canopy, crisp tree shadows & dirt trail',
    fogColor: '#a6c486',
    fogDensity: 0.0042,
    skyColor: '#98c78a',
    ambientIntensity: 0.95,
    sunIntensity: 2.7,
    sunColor: '#fff3c4',
    rainCount: 0,
    wetness: 0.55,
    gripMultiplier: 0.95,
    headlightIntensity: 10,
    isDay: true,
  },
  rain: {
    id: 'rain',
    label: 'Stormy Rain & Mud',
    description: 'Heavy rain, slick mud puddles, misty pine canopy',
    fogColor: '#3a4b59',
    fogDensity: 0.0068,
    skyColor: '#2d3b47',
    ambientIntensity: 0.65,
    sunIntensity: 1.15,
    sunColor: '#c2d8eb',
    rainCount: 900,
    wetness: 1.0,
    gripMultiplier: 0.82,
    headlightIntensity: 42,
    isDay: false,
  },
  dusk: {
    id: 'dusk',
    label: 'Golden Forest Dusk',
    description: 'Warm low sun, long tree shadows, glowing headlights',
    fogColor: '#5c493e',
    fogDensity: 0.0038,
    skyColor: '#40302a',
    ambientIntensity: 0.72,
    sunIntensity: 1.75,
    sunColor: '#ffbe82',
    rainCount: 0,
    wetness: 0.45,
    gripMultiplier: 0.98,
    headlightIntensity: 32,
    isDay: false,
  },
};

export const AI_RACERS = [
  {
    id: 'ai-1',
    name: 'V. Rossi-X',
    color: '#ff3b30',
    helmetColor: '#ffcc00',
    suitColor: '#1e2028',
    baseSpeed: 49.5,
    cornerSkill: 0.94,
    aggression: 0.95,
    laneOffset: -0.9,
    startOrder: 1,
  },
  {
    id: 'ai-2',
    name: 'K. Vance',
    color: '#00aaff',
    helmetColor: '#ffffff',
    suitColor: '#182232',
    baseSpeed: 48.6,
    cornerSkill: 0.92,
    aggression: 0.9,
    laneOffset: 0.9,
    startOrder: 2,
  },
  {
    id: 'ai-3',
    name: 'M. Sato',
    color: '#34c759',
    helmetColor: '#ff5e3a',
    suitColor: '#1a241d',
    baseSpeed: 47.8,
    cornerSkill: 0.95,
    aggression: 0.85,
    laneOffset: 0.0,
    startOrder: 3,
  },
];

export const PLAYER_CONFIG = {
  id: 'player',
  name: 'You',
  color: '#ff8800',
  helmetColor: '#f5f5f7',
  suitColor: '#1a1c22',
  startOrder: 0,
};
