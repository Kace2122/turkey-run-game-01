// Stages: the escape runs from the farmyard, through the barn, into the
// kitchen. Each stage has its own palette, speed and name — the world gets
// hotter and faster the closer Thanksgiving gets.

export const ESCAPE_DISTANCE = 1500; // metres to freedom

export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    skyTop: '#7ec8f7',
    skyBottom: '#fde9b8',
    hillFar: '#a8d08a',
    hillNear: '#7fb35e',
    ground: '#c98d4e',
    groundDark: '#a86f36',
    speed: 300,
    spawnBoost: 0,
  },
  {
    name: 'THE BARN',
    from: 400,
    skyTop: '#f7a55c',
    skyBottom: '#fde3a8',
    hillFar: '#c98a5e',
    hillNear: '#a96b3f',
    ground: '#b57a3e',
    groundDark: '#8f5f2c',
    speed: 360,
    spawnBoost: 1,
  },
  {
    name: 'THE KITCHEN',
    from: 900,
    skyTop: '#e8804f',
    skyBottom: '#ffd9a0',
    hillFar: '#b06a4e',
    hillNear: '#8a4a34',
    ground: '#9c6b3f',
    groundDark: '#7a4f2a',
    speed: 430,
    spawnBoost: 2,
  },
];

// Which stage the turkey is in at a distance (metres).
export function stageAt(distance) {
  let current = STAGES[0];
  for (const s of STAGES) {
    if (distance >= s.from) current = s;
  }
  return current;
}

// Index of the stage (0 farmyard, 1 barn, 2 kitchen).
export function stageIndexAt(distance) {
  let idx = 0;
  for (let i = 0; i < STAGES.length; i++) {
    if (distance >= STAGES[i].from) idx = i;
  }
  return idx;
}

// Speed in px/s, ramping gently inside a stage.
export function speedAt(distance) {
  const stage = stageAt(distance);
  const into = Math.min(1, (distance - stage.from) / 400);
  return stage.speed + into * 40;
}

// Progress to freedom, 0..1.
export function escapeProgress(distance) {
  return Math.min(1, distance / ESCAPE_DISTANCE);
}
