// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, caught and escaped.
//
// ?seed=N fixes the run's pattern. ?shot=start|play|kitchen|escaped|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, resetWorld, stepWorld, EVENT_CORN, EVENT_DASH, EVENT_ESCAPED, EVENT_HIDE, EVENT_HIT, EVENT_OVER, EVENT_RELIC, EVENT_STAGE } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_DASH,
  ACTION_HIDE,
  ACTION_JUMP,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_SLIDE,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilot, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(world);
    audio.unlock();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. 3 lives. Run 2,000 metres to escape.');
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
    if (world.score > best) {
      best = world.score;
      saveBest(best);
    }
    if (escaped) audio.fanfare();
    else audio.caught();
    announce(escaped ? `Escaped! Score ${world.score}. Best ${best}.` : `Caught. Score ${world.score}. Best ${best}.`);
  }

  function handleActions(raw) {
    const actions = raw;
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_ESCAPED)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function playStep(actions) {
    const events = stepWorld(world, STEP, actions);
    if (events & EVENT_CORN) audio.corn(world.combo);
    if (events & EVENT_DASH) audio.dash();
    if (events & EVENT_HIDE) audio.hide();
    if (events & EVENT_RELIC) audio.relic();
    if (events & EVENT_STAGE) audio.stageClear();
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.lives} lives left.`);
    }
    if (events & EVENT_ESCAPED) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      // Attract mode: the turkey runs on its own behind the title. A caught turkey
      // just resets and keeps running; the title screen never flips to game over.
      const events = stepWorld(world, STEP, autopilot(world));
      if (events & (EVENT_OVER | EVENT_ESCAPED)) resetWorld(world);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // The jump key doubles as the confirm key; on the play screen it is only a jump.
    playStep(actions);
    if (world.farmer.gap <= 9 && !world.alarmPlayed) {
      audio.alarm();
      world.alarmPlayed = true;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Input is taken once per frame: the menu eats it, the first step plays it.
    const raw = input.takeActions();
    handleActions(raw);
    const playActions = {
      jump: Boolean(raw & ACTION_JUMP),
      slide: Boolean(raw & ACTION_SLIDE) || input.slideHeld(),
      dash: Boolean(raw & ACTION_DASH),
      hide: Boolean(raw & ACTION_HIDE),
    };
    const idleActions = { jump: false, slide: input.slideHeld(), dash: false, hide: false };
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let first = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(first ? playActions : idleActions);
        first = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch up unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  announce('Gobble Run. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
