// Gobble Run — tuning, stages and the world geometry. One place holds every number the
// rest of the game reads, so the difficulty curve and the three stages stay consistent.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const PLAYER_X = 300;
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-run-best';
export const ESCAPE_DISTANCE = 2000;

/** The turkey's body box, in pixels, at rest. */
export const TURKEY = {
  width: 64,
  height: 58,
  slideHeight: 30,
  jumpVelocity: -1250,
  gravity: 2600,
  dashTime: 0.55,
  dashCooldown: 2.2,
  slideTime: 0.55,
  hideTime: 1.6,
};

/** The farmer's gap (metres behind the turkey) and how events move it. */
export const FARMER = {
  startGap: 26,
  respawnGap: 22,
  catchGap: 0,
  hitPenalty: 5,
  cornBonus: 0.2,
  dashBonus: 7,
  hideBonus: 13,
  closeWarning: 9,
};

/** Three stages of the escape: farmyard, kitchen gauntlet, forest freedom. */
export const STAGES = [
  {
    id: 'farmyard',
    name: 'FARMYARD',
    from: 0,
    to: 600,
    speed: 330,
    spawnEvery: 1.05,
    sky: ['#f7b267', '#e07a3f'],
    ground: '#8a5a2b',
    grass: '#7da23f',
    label: 'Stage 1 — The Farmyard',
  },
  {
    id: 'kitchen',
    name: 'KITCHEN GAUNTLET',
    from: 600,
    to: 1400,
    speed: 400,
    spawnEvery: 1.1,
    sky: ['#e8a04c', '#b4502e'],
    ground: '#6e3b22',
    grass: '#c98a3d',
    label: 'Stage 2 — The Kitchen Gauntlet',
  },
  {
    id: 'forest',
    name: 'FOREST FREEDOM',
    from: 1400,
    to: 2000,
    speed: 470,
    spawnEvery: 1.15,
    sky: ['#f2c14e', '#7da23f'],
    ground: '#5d4a26',
    grass: '#4e7a34',
    label: 'Stage 3 — Forest Freedom',
  },
];

/** Relics: one per stage boundary, a permanent buff for the rest of the run. */
export const RELICS = [
  { id: 'golden-corn', at: 500, name: 'Golden Corn', effect: 'Corn Combo never resets', icon: '🌽' },
  { id: 'lucky-feather', at: 1100, name: 'Lucky Feather', effect: 'Feather Dash recharges twice as fast', icon: '🪶' },
  { id: 'pumpkin-charm', at: 1600, name: 'Pumpkin Charm', effect: '+1 heart, right when it matters', icon: '🎃' },
];

/** Points: corn is worth 10 times the current Corn Combo multiplier. */
export const POINTS = { corn: 10, relic: 250, stageClear: 500, escape: 1000 };

/** Obstacle kinds, their boxes and which move beats them. */
export const OBSTACLES = {
  fence: { width: 26, height: 74, beat: 'jump', points: 0 },
  haybale: { width: 66, height: 52, beat: 'jump', points: 0 },
  log: { width: 84, height: 40, beat: 'jump', points: 0 },
  mud: { width: 120, height: 14, beat: 'jump', points: 0 },
  pumpkin: { width: 52, height: 52, beat: 'jump', points: 0 },
  oven: { width: 110, height: 120, beat: 'jump', points: 0 },
  knife: { width: 30, height: 110, beat: 'time it', points: 0 },
};

/** Which obstacle kinds each stage throws at the turkey. */
export const STAGE_SPAWNS = {
  farmyard: ['fence', 'haybale', 'mud', 'haystack'],
  kitchen: ['oven', 'knife', 'fence', 'haybale'],
  forest: ['log', 'pumpkin', 'fence', 'haybale', 'mud'],
};
