// Gobble Run — tuning, zones and palette. One job: every number the game
// balances on lives here so the other modules stay logic-only.
export const VIEW = { width: 1280, height: 720 };

export const PALETTE = {
  sky: '#f7e3b0',
  grass: '#8fae5a',
  grassDark: '#7a9c4c',
  dirt: '#c99a5b',
  barnWood: '#a9603c',
  kitchenFloor: '#d8c49a',
  fence: '#8a5a2b',
  hay: '#e3b93c',
  oven: '#4a4a52',
  ovenGlow: '#ff7a1a',
  knife: '#d7dee8',
  knifeHandle: '#5a2d1a',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2f4d6d',
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6b421e',
  turkeyFeather: '#b5772e',
  hud: '#2b1a08',
};

export const ZONES = [
  { name: 'Farmyard', from: 0, to: 300, ground: '#8fae5a' },
  { name: 'Barn', from: 300, to: 650, ground: '#b98d54' },
  { name: 'Kitchen', from: 650, to: 1000, ground: '#d8c49a' },
];

export const ESCAPE_DISTANCE = 1000; // metres to the forest gate
export const START_LIVES = 3;

export const TURKEY = {
  radius: 26,
  speed: 300, // px per second
  accel: 2400,
  invulnerableSeconds: 1.6,
};

export const FARMER = {
  radius: 30,
  chaseSpeed: 232,
  searchSpeed: 130,
  cornerSpeed: 258,
  spotRadius: 330, // sees the turkey inside this range
  loseRadius: 430, // gives up the chase past this range
  catchRadius: 46,
};

export const KNIFE = {
  fallSpeed: 340,
  flySpeed: 430,
  radius: 16,
};

export const PICKUP = {
  cornScore: 25,
  seedScore: 10,
  cornRadius: 16,
  seedRadius: 10,
};

export const DIFFICULTY = {
  // spawn intervals shrink and speeds grow as distance rises
  knifeInterval: (d) => Math.max(0.55, 1.7 - d / 900),
  farmerSpeedBoost: (d) => Math.min(42, d / 28),
  pickupInterval: 1.15,
};

export const AUDIO = { masterVolume: 0.35 };
