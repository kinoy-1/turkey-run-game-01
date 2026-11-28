// Farmer Bram: the chase behind the run. He has three moods — CHASE when he gains on
// the turkey, SEARCH when Giblet hides in a haystack (he stops and looks around, losing
// ground), and CORNER when he is close enough that the turkey can hear his boots. The
// gap in metres is the real state; the farmer's screen position follows it.
import { FARMER, PLAYER_X } from './config.js';

export const MOOD_CHASE = 'chase';
export const MOOD_SEARCH = 'search';
export const MOOD_CORNER = 'corner';

export function createFarmer() {
  return {
    gap: FARMER.startGap,
    mood: MOOD_CHASE,
    searchTimer: 0,
    runPhase: 0,
    knifeAngle: 0,
  };
}

export function resetFarmer(farmer) {
  const fresh = createFarmer();
  Object.assign(farmer, fresh);
}

/** Where the farmer stands on screen: far left when the gap is wide, closing in as it shrinks. */
export function farmerScreenX(farmer) {
  const t = Math.max(0, Math.min(1, 1 - farmer.gap / 30));
  return -40 + t * (PLAYER_X - 130);
}

export function updateFarmer(farmer, dt, turkeyHidden, speed) {
  farmer.runPhase += dt * (speed / 24);
  farmer.knifeAngle = Math.sin(farmer.runPhase * 2.2) * 0.35;
  if (turkeyHidden) {
    farmer.mood = MOOD_SEARCH;
    farmer.searchTimer = 1.6;
    return;
  }
  if (farmer.searchTimer > 0) {
    farmer.searchTimer -= dt;
    farmer.mood = MOOD_SEARCH;
    return;
  }
  farmer.mood = farmer.gap <= FARMER.closeWarning ? MOOD_CORNER : MOOD_CHASE;
}

/** The gap drifts: slow stumbles close it, corn and dashes open it. */
export function moveGap(farmer, delta) {
  farmer.gap = Math.max(0, Math.min(40, farmer.gap + delta));
}
