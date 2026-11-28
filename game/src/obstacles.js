// Everything that scrolls toward the turkey: obstacles to jump or slide under, corn to
// eat, haystacks to hide in, and the relics that mark the stage boundaries. Spawning is
// seeded, so the same seed stages the same run.
import { GROUND_Y, OBSTACLES, STAGE_SPAWNS, VIEW } from './config.js';

export const KIND_OBSTACLE = 'obstacle';
export const KIND_CORN = 'corn';
export const KIND_HAYSTACK = 'haystack';
export const KIND_RELIC = 'relic';

export function createSpawner(random) {
  return { random, timer: 1.2, cornTimer: 0.6 };
}

/** Build one obstacle of a kind, at the right edge of the screen. */
export function makeObstacle(kind, x) {
  const def = OBSTACLES[kind];
  const height = kind === 'knife' ? def.height : def.height;
  return {
    kind: KIND_OBSTACLE,
    name: kind,
    x,
    y: kind === 'knife' ? GROUND_Y - def.height - 30 : GROUND_Y - height,
    width: def.width,
    height,
    active: true,
    passed: false,
    swing: 0,
    swingSpeed: 1.4 + Math.random() * 0.5,
    roll: 0,
  };
}

export function makeCorn(x, y) {
  return { kind: KIND_CORN, name: 'corn', x, y, width: 34, height: 40, active: true, bob: 0 };
}

export function makeHaystack(x) {
  return { kind: KIND_HAYSTACK, name: 'haystack', x, y: GROUND_Y - 64, width: 96, height: 64, active: true };
}

export function makeRelic(relic, x) {
  return { kind: KIND_RELIC, name: relic.id, relic, x, y: GROUND_Y - 150, width: 56, height: 56, active: true, bob: 0 };
}

/** Pick the next obstacle for this stage, and lay a trail of corn behind it sometimes. */
export function spawnNext(spawner, stageId, entities, distance) {
  const kinds = STAGE_SPAWNS[stageId];
  const kind = spawner.random.pick(kinds);
  const x = VIEW.width + 60;
  if (kind === 'haystack') {
    entities.push(makeHaystack(x));
    return;
  }
  entities.push(makeObstacle(kind, x));
  // A corn trail rewards the jump: three cobs arcing over low obstacles, at the height
  // the turkey's jump apex passes through.
  if ((kind === 'fence' || kind === 'haybale' || kind === 'log') && spawner.random.chance(0.65)) {
    entities.push(makeCorn(x - 70, GROUND_Y - 280));
    entities.push(makeCorn(x - 10, GROUND_Y - 300));
    entities.push(makeCorn(x + 50, GROUND_Y - 280));
  } else if (spawner.random.chance(0.4)) {
    const y = spawner.random.chance(0.5) ? GROUND_Y - 60 : GROUND_Y - 150;
    for (let i = 0; i < 3; i += 1) entities.push(makeCorn(x + i * 48, y));
  }
}

/** Move every entity left at the scroll speed; knives swing, pumpkins roll, corn bobs. */
export function updateEntities(entities, dt, speed) {
  for (const e of entities) {
    if (!e.active) continue;
    e.x -= speed * dt;
    if (e.name === 'knife') {
      e.swing += e.swingSpeed * dt;
      // The blade hangs high: its tip sweeps just above a sliding turkey's head, so a
      // standing turkey must slide or jump, while a jump clears it with room to spare.
      e.y = GROUND_Y - e.height - 60 + Math.sin(e.swing) * 30;
    }
    if (e.name === 'pumpkin') e.roll += dt * 6;
    if (e.kind === KIND_CORN || e.kind === KIND_RELIC) e.bob += dt * 3;
    if (e.x + e.width < -80) e.active = false;
  }
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
