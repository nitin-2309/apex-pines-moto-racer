import * as THREE from 'three';

export const TOTAL_LAPS = 1;
export const ROAD_WIDTH = 5.6;
export const TRACK_HALF_WIDTH = ROAD_WIDTH / 2;
export const WALL_OFFSET = TRACK_HALF_WIDTH + 1.1;

// Genuine Himalayan Mountain Switchback Route:
// Climbs steeply from river valley (y=2m) through stacked 180-degree hairpin U-turns
// (7-9m radius) up to high mountain ridge (y=138m), then descends through forest switchbacks.
export const TRACK_CONTROL_POINTS = [
  // Valley floor start
  new THREE.Vector3(0, 2, 0),
  new THREE.Vector3(2, 4, -55),
  new THREE.Vector3(16, 9, -110),

  // === HAIRPIN #1 (180-deg tight switchback climbing North-East) ===
  new THREE.Vector3(38, 15, -155),
  new THREE.Vector3(46, 17, -166), // Apex entry
  new THREE.Vector3(39, 19, -174), // Tight 180° apex (~8m radius)
  new THREE.Vector3(27, 21, -167), // Exit climbing opposite direction
  new THREE.Vector3(10, 26, -135),

  // === HAIRPIN #2 (180-deg stacked switchback above Hairpin #1) ===
  new THREE.Vector3(-12, 33, -108),
  new THREE.Vector3(-22, 35, -102), // Entry
  new THREE.Vector3(-24, 37, -113), // Tight 180° apex
  new THREE.Vector3(-13, 39, -120), // Exit
  new THREE.Vector3(28, 46, -115),
  new THREE.Vector3(85, 56, -128),

  // === HAIRPIN #3 (Steep cliff switchback climbing to summit) ===
  new THREE.Vector3(135, 68, -145),
  new THREE.Vector3(146, 71, -148),
  new THREE.Vector3(149, 73, -137), // Tight 180° apex
  new THREE.Vector3(138, 76, -131),
  new THREE.Vector3(98, 86, -105),

  // === HIGH MOUNTAIN CLIFF TRAVERSE & HAIRPIN #4 ===
  new THREE.Vector3(135, 98, -62),
  new THREE.Vector3(195, 114, -48),
  new THREE.Vector3(245, 128, -58),
  new THREE.Vector3(256, 131, -54),
  new THREE.Vector3(254, 134, -42), // Tight 180° summit hairpin
  new THREE.Vector3(242, 136, -39),

  // === SUMMIT RIDGE (y = 138m) ===
  new THREE.Vector3(205, 138, -10),
  new THREE.Vector3(228, 132, 48),

  // === STEEP DESCENT SWITCHBACK #5 ===
  new THREE.Vector3(255, 116, 95),
  new THREE.Vector3(260, 113, 106),
  new THREE.Vector3(249, 110, 112), // Tight 180° descent hairpin
  new THREE.Vector3(238, 107, 103),
  new THREE.Vector3(195, 92, 82),

  // === FOREST VALLEY DESCENT & HAIRPIN #6 ===
  new THREE.Vector3(148, 74, 118),
  new THREE.Vector3(172, 58, 172),
  new THREE.Vector3(176, 55, 183),
  new THREE.Vector3(165, 52, 189), // Tight 180° hairpin
  new THREE.Vector3(154, 49, 180),
  new THREE.Vector3(115, 36, 148),

  // === LOWER VALLEY & WATERFALL RETURN ===
  new THREE.Vector3(65, 22, 165),
  new THREE.Vector3(12, 12, 145),
  new THREE.Vector3(-32, 6, 102),
  new THREE.Vector3(-24, 3, 52),
];

export const PUDDLE_CONFIGS = [
  { t: 0.04, offset: -0.9, radius: 1.9 },
  { t: 0.19, offset: 1.0, radius: 2.1 },
  { t: 0.36, offset: -0.8, radius: 1.8 },
  { t: 0.54, offset: 0.9, radius: 2.0 },
  { t: 0.72, offset: -1.0, radius: 2.2 },
  { t: 0.89, offset: 0.8, radius: 1.9 },
];

export const WEATHER_PRESETS = {
  mist: {
    id: 'mist',
    label: 'Himalayan Morning Mist',
    description: 'Deep valley mist, cool mountain air & natural sunlit peaks',
    fogColor: '#9bb0bd',
    fogDensity: 0.0042,
    skyColor: '#88adc4',
    ambientIntensity: 0.78,
    sunIntensity: 2.15,
    sunColor: '#fff0d4',
    rainCount: 0,
    wetness: 0.45,
    gripMultiplier: 0.96,
    headlightIntensity: 18,
    isDay: true,
    turbidity: 6.5,
    rayleigh: 1.6,
    sunPos: [140, 75, 95],
  },
  rain: {
    id: 'rain',
    label: 'Monsoon Mountain Rain',
    description: 'Steady rainfall, slick wet asphalt, puddles & overcast mist',
    fogColor: '#485661',
    fogDensity: 0.0068,
    skyColor: '#3b4752',
    ambientIntensity: 0.6,
    sunIntensity: 1.0,
    sunColor: '#c0d2de',
    rainCount: 1100,
    wetness: 1.0,
    gripMultiplier: 0.82,
    headlightIntensity: 48,
    isDay: false,
    turbidity: 10,
    rayleigh: 0.5,
    sunPos: [80, 90, 60],
  },
  sunset: {
    id: 'sunset',
    label: 'Golden Himalayan Sunset',
    description: 'Low amber sun, deep cliff shadows & glowing headlights',
    fogColor: '#755850',
    fogDensity: 0.0038,
    skyColor: '#59403b',
    ambientIntensity: 0.65,
    sunIntensity: 1.95,
    sunColor: '#ffb26b',
    rainCount: 0,
    wetness: 0.35,
    gripMultiplier: 0.98,
    headlightIntensity: 38,
    isDay: true,
    turbidity: 9.0,
    rayleigh: 2.4,
    sunPos: [-160, 26, -90],
  },
};

// Competitive mountain AI racers (navigate hairpins naturally, no ridiculous speed)
export const AI_RACERS = [
  {
    id: 'ai-1',
    name: 'Aarav',
    color: '#2c3e50',
    helmetColor: '#e6e8eb',
    suitColor: '#1b1d22',
    baseSpeed: 29.5,
    cornerSkill: 0.9,
    laneOffset: -1.1,
    startOffsetT: -0.002,
  },
  {
    id: 'ai-2',
    name: 'Kabir',
    color: '#8c2d19',
    helmetColor: '#22252a',
    suitColor: '#24201e',
    baseSpeed: 28.4,
    cornerSkill: 0.87,
    laneOffset: 1.1,
    startOffsetT: -0.005,
  },
  {
    id: 'ai-3',
    name: 'Rohan',
    color: '#2d5a3c',
    helmetColor: '#c9a648',
    suitColor: '#1c1f1c',
    baseSpeed: 27.6,
    cornerSkill: 0.92,
    laneOffset: 0.0,
    startOffsetT: -0.008,
  },
];

export const COMPANION_RIDERS = AI_RACERS;

export const PLAYER_CONFIG = {
  id: 'player',
  name: 'Rider',
  color: '#1f3a52',
  helmetColor: '#1a1c20',
  suitColor: '#1c1e22',
};
