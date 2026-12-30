import * as THREE from 'three';

export const ROAD_WIDTH = 7.4;
export const TRACK_HALF_WIDTH = ROAD_WIDTH / 2;
export const WALL_OFFSET = TRACK_HALF_WIDTH + 1.4;

// Sweeping Himalayan mountain pass: climbs from misty river valley (y=0) up to high ridge (y=46m),
// winds through U-shaped mountain bends and hairpins, and descends back into the valley.
export const TRACK_CONTROL_POINTS = [
  new THREE.Vector3(0, 0.5, 0),
  new THREE.Vector3(4, 1.5, -90),
  new THREE.Vector3(32, 5.0, -175),
  new THREE.Vector3(95, 11.0, -230),
  // Hairpin U-Bend Climbing East
  new THREE.Vector3(165, 16.5, -245),
  new THREE.Vector3(188, 21.0, -195),
  new THREE.Vector3(142, 26.0, -150),
  // High Cliff Traverse
  new THREE.Vector3(195, 32.0, -95),
  new THREE.Vector3(275, 38.5, -110),
  // Mountain Summit Ridge & U-Turn
  new THREE.Vector3(335, 44.0, -55),
  new THREE.Vector3(320, 46.0, 18),
  new THREE.Vector3(250, 42.0, 42),
  // Descending Switchbacks
  new THREE.Vector3(272, 34.0, 118),
  new THREE.Vector3(215, 27.0, 185),
  new THREE.Vector3(140, 21.0, 165),
  // Valley Descent & Waterfall Bend
  new THREE.Vector3(122, 14.5, 235),
  new THREE.Vector3(45, 9.0, 260),
  new THREE.Vector3(-25, 4.5, 210),
  new THREE.Vector3(-55, 1.8, 125),
  new THREE.Vector3(-25, 0.6, 55),
];

// Natural water puddles in low-lying and shaded sections
export const PUDDLE_CONFIGS = [
  { t: 0.05, offset: -1.1, radius: 2.2 },
  { t: 0.14, offset: 1.3, radius: 2.5 },
  { t: 0.28, offset: -0.9, radius: 2.0 },
  { t: 0.44, offset: 1.2, radius: 2.4 },
  { t: 0.61, offset: -1.3, radius: 2.3 },
  { t: 0.76, offset: 1.0, radius: 2.6 },
  { t: 0.91, offset: -0.8, radius: 2.1 },
];

export const WEATHER_PRESETS = {
  mist: {
    id: 'mist',
    label: 'Himalayan Morning Mist',
    description: 'Cool mountain air, dense valley fog, sunlit peaks & crisp shadows',
    fogColor: '#9fb6c4',
    fogDensity: 0.0036,
    skyColor: '#8cb3cc',
    ambientIntensity: 0.82,
    sunIntensity: 2.2,
    sunColor: '#fff2d6',
    rainCount: 0,
    wetness: 0.45,
    gripMultiplier: 0.96,
    headlightIntensity: 18,
    isDay: true,
    turbidity: 6.5,
    rayleigh: 1.6,
    sunPos: [120, 62, 85],
  },
  rain: {
    id: 'rain',
    label: 'Monsoon Mountain Rain',
    description: 'Steady rainfall, wet reflective asphalt, puddles & overcast mist',
    fogColor: '#4c5b66',
    fogDensity: 0.0062,
    skyColor: '#3d4a54',
    ambientIntensity: 0.62,
    sunIntensity: 1.05,
    sunColor: '#c2d4e0',
    rainCount: 1100,
    wetness: 1.0,
    gripMultiplier: 0.83,
    headlightIntensity: 48,
    isDay: false,
    turbidity: 10,
    rayleigh: 0.5,
    sunPos: [80, 90, 60],
  },
  sunset: {
    id: 'sunset',
    label: 'Golden Himalayan Sunset',
    description: 'Warm low sun, dramatic valley shadows & glowing headlights',
    fogColor: '#7a5c54',
    fogDensity: 0.0034,
    skyColor: '#5c433e',
    ambientIntensity: 0.68,
    sunIntensity: 2.0,
    sunColor: '#ffb570',
    rainCount: 0,
    wetness: 0.35,
    gripMultiplier: 0.98,
    headlightIntensity: 38,
    isDay: true,
    turbidity: 9.0,
    rayleigh: 2.4,
    sunPos: [-160, 22, -90],
  },
};

// Fellow motorcyclists riding alongside the player (not aggressive racers)
export const COMPANION_RIDERS = [
  {
    id: 'rider-1',
    name: 'Aarav',
    color: '#2c3e50',
    helmetColor: '#e6e8eb',
    suitColor: '#1b1d22',
    baseSpeed: 28.0,
    laneOffset: -1.4,
    startOffsetT: 0.003,
  },
  {
    id: 'rider-2',
    name: 'Kabir',
    color: '#7a2e22',
    helmetColor: '#22252a',
    suitColor: '#24201e',
    baseSpeed: 27.5,
    laneOffset: 1.4,
    startOffsetT: -0.004,
  },
  {
    id: 'rider-3',
    name: 'Rohan',
    color: '#34493b',
    helmetColor: '#c9a648',
    suitColor: '#1c1f1c',
    baseSpeed: 28.5,
    laneOffset: -1.2,
    startOffsetT: -0.008,
  },
];

export const PLAYER_CONFIG = {
  id: 'player',
  name: 'Rider',
  color: '#1f3a52', // Deep metallic touring slate-blue
  helmetColor: '#1a1c20',
  suitColor: '#1c1e22',
};
