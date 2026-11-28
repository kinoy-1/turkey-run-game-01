// Stages and relics: where the run is, what the next stage brings, and the three relics
// that mark the escape — Golden Corn, Lucky Feather, Pumpkin Charm — each a permanent
// buff for the rest of the run.
import { ESCAPE_DISTANCE, RELICS, STAGES } from './config.js';

export function stageFor(distance) {
  for (const stage of STAGES) {
    if (distance < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

export function stageIndexFor(distance) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance < STAGES[i].to) return i;
  }
  return STAGES.length - 1;
}

/** Fraction of the whole escape completed, 0 to 1. */
export function escapeProgress(distance) {
  return Math.max(0, Math.min(1, distance / ESCAPE_DISTANCE));
}

/** The next relic the turkey has not collected yet, or null when all three are held. */
export function nextRelic(distance, collected) {
  for (const relic of RELICS) {
    if (distance >= relic.at && !collected.includes(relic.id)) return relic;
  }
  return null;
}

/** A short banner line for a stage change or a relic pickup. */
export function stageBanner(stage) {
  return `${stage.label} — speed up!`;
}
