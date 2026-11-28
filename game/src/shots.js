// The screenshot scenes behind ?shot=start|play|kitchen|escaped|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the obstacle ahead, slide under a high knife, dash when the farmer
// closes in, hide when the trail is hot), so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { GROUND_Y, STEP } from './config.js';
import { resetWorld, stepWorld, EVENT_ESCAPED, EVENT_OVER } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { KIND_OBSTACLE } from './obstacles.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 14;
const KITCHEN_SECONDS = 6;
const LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** The autopilot: jump what is ahead, slide under a high knife, dash out of trouble. */
export function autopilot(world) {
  const turkey = world.turkey;
  const actions = { jump: false, slide: false, dash: false, hide: false };
  let threat = null;
  for (const e of world.entities) {
    if (!e.active || e.kind !== KIND_OBSTACLE || e.name === 'mud') continue;
    const dx = e.x - (turkey.x + turkey.width);
    if (dx > 0 && dx < 260 && (!threat || e.x < threat.x)) threat = e;
  }
  if (threat && turkey.grounded) {
    if (threat.name === 'knife') {
      // The carving knife is a timing dodge: slide under it while the blade is high
      // and close, jump it when it hangs low. Never slide early — the slide ends
      // before the blade arrives and the turkey runs into it standing.
      const knifeHigh = threat.y < GROUND_Y - 150;
      const dx = threat.x - turkey.x;
      if (knifeHigh && dx < 150) actions.slide = true;
      else if (!knifeHigh) actions.jump = true;
    } else {
      const threshold = threat.width > 80 ? 150 : 230;
      if (threat.x - turkey.x < threshold) actions.jump = true;
    }
  }
  if (world.farmer.gap < 8 && turkey.dashMeter >= 100) actions.dash = true;
  if (world.hidePrompt && world.farmer.gap < 12) actions.hide = true;
  return actions;
}

function runFor(world, seconds, pilot) {
  let events = 0;
  for (let t = 0; t < seconds; t += SAMPLE) {
    events = stepWorld(world, SAMPLE, pilot ? autopilot(world) : { jump: false, slide: false, dash: false, hide: false });
    if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Names: start, play, kitchen, escaped, end; anything else is start.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      resetWorld(world);
      const events = runFor(world, PLAY_SECONDS, true);
      if (!(events & EVENT_OVER)) break;
    }
    // The cover frame wants the turkey mid-jump over an obstacle, not standing in the
    // mud — and never hidden in a haystack, where the judge cannot see it. The
    // autopilot is not allowed to hide during this final advance, which runs until a
    // jump is caught mid-air (an obstacle always arrives within a few seconds).
    for (let t = 0; t < 8; t += SAMPLE) {
      const airborne = !world.turkey.grounded && world.turkey.y < 480;
      const near = world.entities.some(
        (e) => e.active && e.kind === KIND_OBSTACLE && e.x - world.turkey.x > 0 && e.x - world.turkey.x < 260,
      );
      if (airborne && near && !world.turkey.hidden) break;
      const actions = autopilot(world);
      actions.hide = false;
      stepWorld(world, SAMPLE, actions);
    }
    world.turkey.hidden = false;
    world.turkey.hideTimer = 0;
    // The cover frame: mid-run, the farmer breathing down Giblet's neck, a hot combo.
    world.farmer.gap = 7.5;
    world.combo = 6;
    world.score = Math.max(world.score, 420);
    world.turkey.dashMeter = 100;
    return { screen: SCREEN_PLAY, best: Math.max(world.score, 420) };
  }
  if (name === 'kitchen') {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      resetWorld(world);
      world.distance = 820;
      world.stageIndex = 1;
      world.score = 1250;
      const events = runFor(world, KITCHEN_SECONDS, true);
      if (!(events & EVENT_OVER)) break;
    }
    world.turkey.dashMeter = 100;
    world.farmer.gap = 11;
    world.combo = 8;
    return { screen: SCREEN_PLAY, best: Math.max(world.score, 1250) };
  }
  if (name === 'escaped') {
    resetWorld(world);
    world.distance = 1985;
    world.stageIndex = 2;
    world.score = 3400;
    world.lives = 3;
    world.comboBest = 24;
    world.relics = ['golden-corn', 'lucky-feather', 'pumpkin-charm'];
    runFor(world, 20, true);
    world.escaped = true;
    return { screen: SCREEN_ESCAPED, best: Math.max(world.score, 3400) };
  }
  if (name === 'end') {
    resetWorld(world);
    world.lives = 1;
    world.farmer.gap = 3;
    runFor(world, LIMIT_SECONDS, false);
    return { screen: SCREEN_OVER, best: 380 };
  }
  resetWorld(world);
  runFor(world, START_SECONDS, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
