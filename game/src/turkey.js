// Giblet the turkey: run, jump, slide and the named move of the game, the Feather Dash.
// Physics are fixed-step; the dash is a short burst of speed with brief invulnerability,
// paid for by the dash meter that corn refills.
import { GROUND_Y, PLAYER_X, TURKEY } from './config.js';

export const DASH_FULL = 100;

export function createTurkey() {
  return {
    x: PLAYER_X,
    y: GROUND_Y - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    grounded: true,
    sliding: false,
    slideTimer: 0,
    dashing: false,
    dashTimer: 0,
    dashCooldown: 0,
    dashMeter: 60,
    hidden: false,
    hideTimer: 0,
    invulnerable: 0,
    runPhase: 0,
    facing: 1,
  };
}

/** Reset the turkey to the start line, keeping nothing from the last run. */
export function resetTurkey(turkey) {
  const fresh = createTurkey();
  Object.assign(turkey, fresh);
}

export function turkeyBox(turkey) {
  // A forgiving hitbox, a few pixels inside the drawn sprite: a narrow escape that looks
  // like a graze should feel like one, not a hit.
  const height = turkey.sliding ? TURKEY.slideHeight : TURKEY.height;
  return {
    x: turkey.x + 6,
    y: turkey.y + (TURKEY.height - height) + 6,
    width: turkey.width - 12,
    height: height - 10,
  };
}

export function canDash(turkey) {
  return turkey.dashMeter >= 100 && turkey.dashCooldown <= 0 && !turkey.hidden;
}

/** Start a Feather Dash: a burst of speed, a puff of feathers, brief invulnerability. */
export function startFeatherDash(turkey) {
  if (!canDash(turkey)) return false;
  turkey.dashMeter = 0;
  turkey.dashCooldown = TURKEY.dashCooldown;
  turkey.dashing = true;
  turkey.dashTimer = TURKEY.dashTime;
  turkey.invulnerable = Math.max(turkey.invulnerable, TURKEY.dashTime);
  return true;
}

export function startSlide(turkey) {
  if (!turkey.grounded || turkey.hidden) return false;
  turkey.sliding = true;
  turkey.slideTimer = TURKEY.slideTime;
  return true;
}

/** Duck into the nearest haystack: the farmer loses the trail while Giblet hides. */
export function startHide(turkey) {
  if (!turkey.grounded || turkey.hidden) return false;
  turkey.hidden = true;
  turkey.hideTimer = TURKEY.hideTime;
  turkey.invulnerable = Math.max(turkey.invulnerable, TURKEY.hideTime);
  return true;
}

export function updateTurkey(turkey, dt, speed, dashRecharge) {
  turkey.runPhase += dt * (speed / 28);
  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
  if (turkey.dashMeter < DASH_FULL) {
    turkey.dashMeter = Math.min(DASH_FULL, turkey.dashMeter + dt * 14 * dashRecharge);
  }
  if (turkey.dashing) {
    turkey.dashTimer -= dt;
    if (turkey.dashTimer <= 0) turkey.dashing = false;
  }
  if (turkey.hidden) {
    turkey.hideTimer -= dt;
    if (turkey.hideTimer <= 0) turkey.hidden = false;
  }
  if (turkey.sliding) {
    turkey.slideTimer -= dt;
    if (turkey.slideTimer <= 0) turkey.sliding = false;
  }
  if (!turkey.grounded) {
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - TURKEY.height) {
      turkey.y = GROUND_Y - TURKEY.height;
      turkey.vy = 0;
      turkey.grounded = true;
    }
  }
}

export function jumpTurkey(turkey) {
  if (!turkey.grounded || turkey.hidden) return false;
  turkey.grounded = false;
  turkey.vy = TURKEY.jumpVelocity;
  turkey.sliding = false;
  return true;
}
