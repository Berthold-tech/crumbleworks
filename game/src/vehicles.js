// Vehicle presets: carts, a catapult and a tower scaffold, each built from the
// same parts the player places by hand — beams, wheels, crates and rope — so
// a preset is a head start, not a cheat.
import { materialOf } from './materials.js';
import { joinParticles, placeBeam, placeCircle, placeCrate, placeRope } from './build.js';
import { addBody, bodyCentre } from './physics.js';

/** A two-wheeled cart with a flat bed, parked on the left yard. */
export function buildCart(world, x, y) {
  const bed = placeBeam(world, x - 52, y - 26, x + 52, y - 26, 'steel');
  const wheelL = placeCircle(world, x - 38, y, 'wheel', 'wheel', 20);
  const wheelR = placeCircle(world, x + 38, y, 'wheel', 'wheel', 20);
  if (bed && wheelL && wheelR) {
    const engine = world.engine;
    joinParticles(engine, bed.particles[0], wheelL.particles[0], 0.3);
    joinParticles(engine, bed.particles[1], wheelR.particles[0], 0.3);
  }
  return bed;
}

/** A cart already carrying the Cargo Crate, ready to roll across a bridge. */
export function buildCargoCart(world, x, y) {
  const bed = buildCart(world, x, y);
  placeCrate(world, x, y - 58, 44, 'cargo');
  return bed;
}

/** A catapult: a plank on a pivot with a ball on the long end. */
export function buildCatapult(world, x, y) {
  const base = placeBeam(world, x - 60, y, x + 60, y, 'steel');
  const arm = placeBeam(world, x - 90, y - 46, x + 70, y - 30, 'wood');
  placeCircle(world, x + 52, y - 62, 'ball', 'ball', 18);
  return arm ?? base;
}

/** A scaffold starter for the tower: two uprights and a cross plank. */
export function buildTowerScaffold(world, x, y) {
  // Uprights sit exactly over ground bolts (x - 60 and x + 60), so the
  // anchor joints pull straight down instead of toppling the tower sideways.
  placeBeam(world, x - 60, y, x - 60, y - 130, 'wood');
  placeBeam(world, x + 60, y, x + 60, y - 130, 'wood');
  const top = placeBeam(world, x - 72, y - 130, x + 72, y - 130, 'steel');
  placeCrate(world, x, y - 158, 40, 'crate');
  return top;
}

/** A wrecking ball hung from the crane, already swinging. */
export function buildWreckerRig(world) {
  const rope = placeRope(world, world.crane.hookX, world.crane.hookY, 430, 470);
  const ball = placeCircle(world, 430, 470, 'wreckball', 'ball', 30);
  if (rope && ball) {
    joinParticles(world.engine, rope.particles[rope.particles.length - 1], ball.particles[0], 0.3);
    const p = ball.particles[0];
    p.px = p.x - 260 * (1 / 60);
  }
  return ball;
}

/** Nudge a cart's wheels forward (the player's "drive" push). */
export function pushCart(world, direction) {  const engine = world.engine;
  for (const body of engine.bodies) {
    if (!body.wheel) continue;
    const c = bodyCentre(body);
    if (c.x < 500 && c.y > 480) {
      const p = body.particles[0];
      p.px = p.x - direction * 320 * (1 / 60);
    }
  }
}

/** A little pile of sand in the free yard, for the player to fling around. */
export function buildSandPile(world, x, y) {
  for (let row = 0; row < 3; row += 1) {
    for (let i = 0; i < 5 - row; i += 1) {
      placeCircle(world, x + i * 15 - (5 - row) * 7, y - row * 14, 'sand', 'sand', 7);
    }
  }
}
