// Challenges: the three goals that turn the sandbox into a game — span the
// gap and deliver the cargo, climb to the star, or just play in the free yard.
// Each one knows its win condition and what it is worth.
import { CHALLENGES, STAR_BEAM, TARGET_ZONE } from './config.js';
import { findCargo, towerHeight } from './world.js';
import { bodyCentre } from './physics.js';

/** All three challenges, in menu order. */
export function listChallenges() {
  return [CHALLENGES.span, CHALLENGES.tower, CHALLENGES.free];
}

/** Look a challenge up by id; unknown ids fall back to SPAN. */
export function challengeById(id) {
  if (id === 'tower') return CHALLENGES.tower;
  if (id === 'free') return CHALLENGES.free;
  return CHALLENGES.span;
}

/** The short status line for the HUD: goal + live progress. */
export function challengeStatus(world) {
  if (world.mode === 'span') {
    if (world.delivered) return 'Cargo delivered! Build another crossing.';
    const cargo = findCargo(world);
    if (!cargo) return 'The cargo is gone — reset (R) to try again.';
    const c = bodyCentre(cargo);
    const dist = Math.max(0, Math.round(TARGET_ZONE.x - c.x));
    return `Cargo ${dist} px from the gold pad — bridge the gap!`;
  }
  if (world.mode === 'tower') {
    const h = Math.round(towerHeight(world));
    const need = Math.round(620 - STAR_BEAM.y);
    if (world.starReached) return `Star reached at ${h} px! Now Break Test it.`;
    return `Tower ${h} px — reach the star at ${need} px.`;
  }
  return `Free yard — ${world.partsPlaced} parts placed, ${world.quakes} quakes.`;
}

/** Has the current challenge been completed? */
export function challengeComplete(world) {
  if (world.mode === 'span') return world.delivered;
  if (world.mode === 'tower') return world.starReached;
  return false;
}

/** Points the current challenge is worth when completed. */
export function challengePoints(world) {
  return challengeById(world.mode).points;
}

/** The goal text of the current challenge, for the title screen. */
export function challengeGoal(world) {
  return challengeById(world.mode).goal;
}
