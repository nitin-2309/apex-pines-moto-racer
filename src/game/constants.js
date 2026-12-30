import * as THREE from 'three';

export const TOTAL_LAPS = 2;
export const ROAD_WIDTH = 13;
export const TRACK_HALF_WIDTH = ROAD_WIDTH / 2;
export const WALL_OFFSET = TRACK_HALF_WIDTH + 1.8; // Guardrail / tree boundary

// Closed-loop winding forest circuit with elevation changes (hills, dips, sweeping curves)
export const TRACK_CONTROL_POINTS = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0.2, -75),
  new THREE.Vector3(28, 2.5, -145),
  new THREE.Vector3(95, 6.5, -195),
  new THREE.Vector3(175, 9.0, -180),
  new THREE.Vector3(230, 5.5, -115),
  new THREE.Vector3(215, 2.0, -35),
  new THREE.Vector3(155, 0.5, 25),
  new THREE.Vector3(185, 3.5, 105),
  new THREE.Vector3(145, 7.5, 185),
  new THREE.Vector3(65, 5.0, 215),
  new THREE.Vector3(-15, 1.5, 175),
  new THREE.Vector3(-45, 0.2, 95),
  new THREE.Vector3(-18, 0.0, 45),
];

// Puddle positions along the track (t parameter in [0, 1], lateral offset, radius)
export const PUDDLE_CONFIGS = [
  { t: 0.07, offset: -1.8, radius: 3.4 },
  { t: 0.19, offset: 2.2, radius: 3.8 },
  { t: 0.34, offset: -1.2, radius: 3.2 },
  { t: 0.48, offset: 1.5, radius: 4.0 },
  { t: 0.63, offset: -2.4, radius: 3.5 },
  { t: 0.78, offset: 1.8, radius: 3.6 },
  { t: 0.91, offset: -1.0, radius: 3.3 },
];

export const WEATHER_PRESETS = {
  rain: {
    id: 'rain',
    label: 'Stormy Rain & Fog',
    description: 'Heavy rain, wet reflective asphalt, dense forest mist',
    fogColor: '#1a2630',
    fogDensity: 0.0085,
    skyColor: '#141e27',
    ambientIntensity: 0.48,
    sunIntensity: 0.9,
    sunColor: '#9db4cc',
    rainCount: 900,
    wetness: 1.0,
    gripMultiplier: 0.84,
    headlightIntensity: 48,
  },
  mist: {
    id: 'mist',
    label: 'Misty Twilight',
    description: 'Thick pine-level fog, damp road, cool twilight glow',
    fogColor: '#222d38',
    fogDensity: 0.0105,
    skyColor: '#18222c',
    ambientIntensity: 0.52,
    sunIntensity: 1.05,
    sunColor: '#b7c9db',
    rainCount: 300,
    wetness: 0.65,
    gripMultiplier: 0.92,
    headlightIntensity: 42,
  },
  dusk: {
    id: 'dusk',
    label: 'Golden Forest Dusk',
    description: 'Clearer visibility, warm low sun, crisp shadows',
    fogColor: '#362d28',
    fogDensity: 0.0042,
    skyColor: '#2c221e',
    ambientIntensity: 0.62,
    sunIntensity: 1.55,
    sunColor: '#ffbe82',
    rainCount: 0,
    wetness: 0.25,
    gripMultiplier: 1.0,
    headlightIntensity: 30,
  },
};

export const AI_RACERS = [
  {
    id: 'ai-1',
    name: 'V. Rossi-X',
    color: '#ff3b30',
    helmetColor: '#ffcc00',
    suitColor: '#1c1c22',
    baseSpeed: 40.5,
    cornerSkill: 0.88,
    aggression: 0.92,
    laneOffset: -2.6,
    startOrder: 1,
  },
  {
    id: 'ai-2',
    name: 'K. Vance',
    color: '#00d2ff',
    helmetColor: '#ffffff',
    suitColor: '#121824',
    baseSpeed: 39.2,
    cornerSkill: 0.84,
    aggression: 0.85,
    laneOffset: 2.6,
    startOrder: 2,
  },
  {
    id: 'ai-3',
    name: 'M. Sato',
    color: '#34c759',
    helmetColor: '#ff5e3a',
    suitColor: '#18201a',
    baseSpeed: 37.8,
    cornerSkill: 0.91,
    aggression: 0.78,
    laneOffset: -0.9,
    startOrder: 3,
  },
];

export const PLAYER_CONFIG = {
  id: 'player',
  name: 'You',
  color: '#ff9500',
  helmetColor: '#f5f5f7',
  suitColor: '#141418',
  startOrder: 0,
};
