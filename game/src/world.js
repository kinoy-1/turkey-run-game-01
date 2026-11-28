// The world: the run's state, the fixed-step update, collisions, the Corn Combo, the
// farmer's gap, lives, and the win/lose conditions. Everything the renderer draws and
// the screenshots stage comes from here.
import { ESCAPE_DISTANCE, FARMER, OBSTACLES, POINTS, TURKEY } from './config.js';
import { createRandom } from './random.js';
import { createTurkey, resetTurkey, turkeyBox, updateTurkey } from './turkey.js';
import { createFarmer, moveGap, resetFarmer, updateFarmer } from './farmer.js';
import {
  KIND_CORN,
  KIND_HAYSTACK,
  KIND_OBSTACLE,
  KIND_RELIC,
  boxesOverlap,
  createSpawner,
  makeRelic,
  spawnNext,
  updateEntities,
} from './obstacles.js';
import { escapeProgress, nextRelic, stageFor, stageIndexFor } from './stages.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_STAGE = 8;
export const EVENT_RELIC = 16;
export const EVENT_CORN = 32;
export const EVENT_DASH = 64;
export const EVENT_HIDE = 128;

export function createWorld(random) {
  const world = {
    random: random ?? createRandom((Math.random() * 4294967296) >>> 0),
    turkey: createTurkey(),
    farmer: createFarmer(),
    spawner: null,
    entities: [],
    distance: 0,
    score: 0,
    lives: 3,
    maxLives: 3,
    combo: 0,
    comboBest: 0,
    relics: [],
    stageIndex: 0,
    banner: '',
    bannerTimer: 0,
    hidePrompt: false,
    caughtFlash: 0,
    over: false,
    escaped: false,
    alarmPlayed: false,
  };
  world.spawner = createSpawner(world.random);
  return world;
}

/** A fresh run: turkey, farmer, field and score all back to the start line. */
export function resetWorld(world) {
  resetTurkey(world.turkey);
  resetFarmer(world.farmer);
  world.entities = [];
  world.distance = 0;
  world.score = 0;
  world.lives = 3;
  world.maxLives = 3;
  world.combo = 0;
  world.comboBest = 0;
  world.relics = [];
  world.stageIndex = 0;
  world.banner = 'RUN, GIBLET, RUN!';
  world.bannerTimer = 2.2;
  world.hidePrompt = false;
  world.caughtFlash = 0;
  world.over = false;
  world.escaped = false;
  world.alarmPlayed = false;
  world.spawner.timer = 1.0;
  world.spawner.cornTimer = 0.5;
}

function applyHit(world) {
  const turkey = world.turkey;
  if (turkey.invulnerable > 0 || turkey.hidden) return EVENT_NONE;
  world.lives -= 1;
  world.combo = 0;
  world.caughtFlash = 0.5;
  turkey.invulnerable = 1.4;
  moveGap(world.farmer, -FARMER.hitPenalty);
  if (world.lives <= 0) {
    world.over = true;
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

function collectCorn(world, corn) {
  corn.active = false;
  world.combo = Math.min(world.combo + 1, 99);
  world.comboBest = Math.max(world.comboBest, world.combo);
  const multiplier = Math.min(1 + Math.floor(world.combo / 4), 5);
  world.score += POINTS.corn * multiplier;
  world.turkey.dashMeter = Math.min(100, world.turkey.dashMeter + 8);
  moveGap(world.farmer, FARMER.cornBonus);
  return EVENT_CORN;
}

function collectRelic(world, entity) {
  entity.active = false;
  world.relics.push(entity.relic.id);
  world.score += POINTS.relic;
  world.banner = `${entity.relic.icon} ${entity.relic.name}! ${entity.relic.effect}`;
  world.bannerTimer = 3;
  if (entity.relic.id === 'pumpkin-charm') {
    world.maxLives = 4;
    world.lives = Math.min(4, world.lives + 1);
  }
  return EVENT_RELIC;
}

/**
 * One fixed step. `move` is -1/0/1 (unused: the turkey always runs forward; kept for the
 * autopilot's signature), `actions` is the input bitmask. Returns an event bitmask.
 */
export function stepWorld(world, dt, actions) {
  if (world.over || world.escaped) return EVENT_NONE;
  const turkey = world.turkey;
  const farmer = world.farmer;
  const stage = stageFor(world.distance);
  const newStageIndex = stageIndexFor(world.distance);
  let events = EVENT_NONE;

  if (newStageIndex !== world.stageIndex) {
    world.stageIndex = newStageIndex;
    world.score += POINTS.stageClear;
    world.banner = `${stage.label} — speed up!`;
    world.bannerTimer = 2.6;
    events |= EVENT_STAGE;
  }

  // The dash recharges twice as fast once the Lucky Feather is held.
  const dashRecharge = world.relics.includes('lucky-feather') ? 2 : 1;
  const speed = stage.speed * (turkey.dashing ? 1.9 : 1) * (turkey.hidden ? 0 : 1);

  if (actions.jump) {
    if (turkey.grounded) {
      // A jump out of a slide keeps the slide's low launch: same height, quicker start.
      turkey.grounded = false;
      turkey.vy = TURKEY.jumpVelocity;
      turkey.sliding = false;
    }
  }
  if (actions.slide && turkey.grounded && !turkey.hidden) {
    turkey.sliding = true;
    turkey.slideTimer = 0.55;
  }
  if (actions.dash) {
    if (turkey.dashMeter >= 100 && turkey.dashCooldown <= 0 && !turkey.hidden) {
      turkey.dashMeter = 0;
      turkey.dashCooldown = 2.2;
      turkey.dashing = true;
      turkey.dashTimer = 0.55;
      turkey.invulnerable = Math.max(turkey.invulnerable, 0.55);
      moveGap(farmer, FARMER.dashBonus);
      events |= EVENT_DASH;
    }
  }
  if (actions.hide && turkey.grounded && !turkey.hidden) {
    const near = world.entities.some(
      (e) => e.kind === KIND_HAYSTACK && e.active && Math.abs(e.x + e.width / 2 - (turkey.x + turkey.width / 2)) < 110,
    );
    if (near) {
      turkey.hidden = true;
      turkey.hideTimer = 1.6;
      turkey.invulnerable = Math.max(turkey.invulnerable, 1.6);
      moveGap(farmer, FARMER.hideBonus);
      events |= EVENT_HIDE;
    }
  }

  updateTurkey(turkey, dt, speed, dashRecharge);
  updateFarmer(farmer, dt, turkey.hidden, speed);

  // Distance and the slow creep of the farmer when the turkey dawdles on the ground.
  const metresPerSecond = speed / 22;
  world.distance += metresPerSecond * dt;
  if (!turkey.dashing && !turkey.hidden) moveGap(farmer, -dt * 0.6);
  if (farmer.gap > FARMER.closeWarning + 4) world.alarmPlayed = false;

  // Spawning: obstacles on a timer, corn trails between them, relics at their marks.
  world.spawner.timer -= dt;
  if (world.spawner.timer <= 0) {
    spawnNext(world.spawner, stage.id, world.entities, world.distance);
    world.spawner.timer = stage.spawnEvery * world.random.range(1.0, 1.35);
  }
  const relic = nextRelic(world.distance, world.relics);
  if (relic && !world.entities.some((e) => e.kind === KIND_RELIC && e.active)) {
    world.entities.push(makeRelic(relic, 900));
  }

  updateEntities(world.entities, dt, speed);

  // The haystack prompt: the turkey is close enough to hide.
  world.hidePrompt =
    turkey.grounded &&
    !turkey.hidden &&
    world.entities.some(
      (e) => e.kind === KIND_HAYSTACK && e.active && Math.abs(e.x + e.width / 2 - (turkey.x + turkey.width / 2)) < 110,
    );

  // Collisions.
  const box = turkeyBox(turkey);
  for (const e of world.entities) {
    if (!e.active) continue;
    if (e.kind === KIND_CORN) {
      const cob = { x: e.x, y: e.y + Math.sin(e.bob) * 5, width: e.width, height: e.height };
      if (boxesOverlap(box, cob)) events |= collectCorn(world, e);
      continue;
    }
    if (e.kind === KIND_RELIC) {
      const gem = { x: e.x, y: e.y + Math.sin(e.bob) * 6, width: e.width, height: e.height };
      if (boxesOverlap(box, gem)) events |= collectRelic(world, e);
      continue;
    }
    if (e.kind === KIND_HAYSTACK) continue;
    if (e.kind === KIND_OBSTACLE) {
      const def = OBSTACLES[e.name];
      let hitBox = { x: e.x, y: e.y, width: e.width, height: e.height };
      if (e.name === 'knife') {
        // A swinging knife only hurts at the bottom of its swing: the blade's tip.
        hitBox = { x: e.x + 4, y: e.y + 40, width: e.width - 8, height: e.height - 40 };
      }
      if (e.name === 'mud') {
        // Mud does not hurt: it drags, and the farmer gains while the turkey wades.
        if (boxesOverlap(box, hitBox) && turkey.grounded) {
          moveGap(farmer, -dt * 9);
          turkey.runPhase += dt * 2;
        }
        continue;
      }
      if (boxesOverlap(box, hitBox)) {
        if (e.name === 'oven') {
          // The oven's blast is tall: only a jump clears it, and it costs a life.
          events |= applyHit(world);
          e.active = false;
        } else if (!e.passed) {
          e.passed = true;
          events |= applyHit(world);
          e.active = false;
        }
        if (world.over) return events;
      } else if (e.x + e.width < turkey.x && !e.passed) {
        e.passed = true;
        world.score += 5;
      }
    }
  }

  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.caughtFlash > 0) world.caughtFlash -= dt;

  // Caught: the farmer's gap closes to nothing.
  if (farmer.gap <= FARMER.catchGap) {
    world.lives -= 1;
    world.combo = 0;
    world.caughtFlash = 0.6;
    if (world.lives <= 0) {
      world.over = true;
      return events | EVENT_OVER;
    }
    farmer.gap = FARMER.respawnGap;
    turkey.invulnerable = 1.6;
    events |= EVENT_HIT;
  }

  // Escaped: the forest gate at 2,000 metres.
  if (world.distance >= ESCAPE_DISTANCE) {
    world.escaped = true;
    world.score += POINTS.escape;
    return events | EVENT_ESCAPED;
  }

  return events;
}

export function worldSnapshot(world) {
  return {
    distance: Math.floor(world.distance),
    progress: escapeProgress(world.distance),
    stage: stageFor(world.distance),
    score: world.score,
    lives: world.lives,
    maxLives: world.maxLives,
    combo: world.combo,
    relics: [...world.relics],
    gap: world.farmer.gap,
    mood: world.farmer.mood,
  };
}
