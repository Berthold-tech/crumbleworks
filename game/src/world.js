// The world: one shared scene (a yard on the left cliff, a gap, a target pad
// on the right) that all three modes play in. Holds the engine, the score,
// the integrity meter, the cargo and the banners, and steps everything.
import {
  FIELD, GAP_LEFT, GAP_RIGHT, GROUND_Y, TARGET_ZONE, STAR_BEAM, STEP,
} from './config.js';
import { materialOf } from './materials.js';
import {
  EVENT_BREAK, addBody, addSegment, bodyCentre, bodyStrain, createEngine,
  explodeEngine, makeBoxBody, makeCircleBody, makeRopeBody, quakeEngine,
  removeBody, stepEngine,
} from './physics.js';
import { spawnConfetti, spawnDebris, spawnDust, spawnRing, stepParticles } from './particles.js';

export const EVENT_DELIVERED = 8;
export const EVENT_TOWER_STAR = 16;

function addGround(engine) {
  // Left yard floor, cliff faces, right platform floor, outer walls.
  addSegment(engine, -40, GROUND_Y, GAP_LEFT, GROUND_Y);
  addSegment(engine, GAP_LEFT, GROUND_Y, GAP_LEFT, 720);
  addSegment(engine, GAP_RIGHT, GROUND_Y, GAP_RIGHT, 720);
  addSegment(engine, GAP_RIGHT, GROUND_Y, 1320, GROUND_Y);
  addSegment(engine, -40, 0, -40, 720);
  addSegment(engine, 1320, 0, 1320, 720);
}

function buildCrane(engine) {
  // A fixed crane mast on the left yard with a hook anchor the wrecker hangs from.
  const steel = materialOf('steel');
  const mast = makeBoxBody('mast', steel, 120, 500, 26, 240, 0, 2.0, 0.4, 0.05);
  for (const p of mast.particles) p.invMass = 0;
  addBody(engine, mast);
  const jib = makeBoxBody('jib', steel, 190, 392, 170, 18, 0, 2.0, 0.4, 0.05);
  for (const p of jib.particles) p.invMass = 0;
  addBody(engine, jib);
  return { hookX: 262, hookY: 404 };
}

/** Bolt anchors on both cliff lips: the fixed points a bridge can hang from. */
function buildAnchors(engine) {
  const steel = materialOf('steel');
  for (const x of [GAP_LEFT, GAP_RIGHT]) {
    const anchor = makeCircleBody('anchor', steel, x, GROUND_Y - 8, 7, 2.0, 0.5, 0);
    anchor.particles[0].invMass = 0;
    addBody(engine, anchor);
  }
  // A row of ground bolts along both platforms: anything built on the yard
  // can be bolted down, so towers stand instead of sliding away.
  for (let x = 0; x <= GAP_LEFT; x += 60) {
    const bolt = makeCircleBody('anchor', steel, x, GROUND_Y - 8, 6, 2.0, 0.5, 0);
    bolt.particles[0].invMass = 0;
    addBody(engine, bolt);
  }
  for (let x = GAP_RIGHT; x <= 1260; x += 60) {
    const bolt = makeCircleBody('anchor', steel, x, GROUND_Y - 8, 6, 2.0, 0.5, 0);
    bolt.particles[0].invMass = 0;
    addBody(engine, bolt);
  }
}

/** Create a fresh world for a seed. The crane and ground are always there. */
export function createWorld(random) {
  const engine = createEngine();
  addGround(engine);
  const crane = buildCrane(engine);
  buildAnchors(engine);
  const world = {
    random,
    engine,
    crane,
    mode: 'span',
    score: 0,
    bestHeight: 0,
    delivered: false,
    deliveredAt: 0,
    starReached: false,
    banner: null,
    bannerUntil: 0,
    integrity: 0,
    partsPlaced: 0,
    quakes: 0,
    bombs: 0,
    time: 0,
    particles: { list: [] },
    events: 0,
    ghost: null,
  };
  resetWorld(world, 'span');
  return world;
}

/** Clear every player part and re-stage the mode's starting pieces. */
export function resetWorld(world, mode) {
  const engine = world.engine;
  for (const body of [...engine.bodies]) {
    if (body.kind === 'mast' || body.kind === 'jib' || body.kind === 'anchor') continue;
    removeBody(engine, body);
  }
  world.mode = mode;
  world.score = 0;
  world.bestHeight = 0;
  world.delivered = false;
  world.starReached = false;
  world.banner = null;
  world.integrity = 0;
  world.partsPlaced = 0;
  world.quakes = 0;
  world.bombs = 0;
  world.time = 0;
  world.particles.list = [];
  world.ghost = null;
  spawnStarterPieces(world);
  if (mode === 'span') placeCargo(world);
}

function spawnStarterPieces(world) {
  // A few loose props so the yard never starts empty: balls, crates, sand.
  const engine = world.engine;
  const ball = materialOf('ball');
  addBody(engine, makeCircleBody('ball', ball, 200, 560, 22, 1.8, 0.3, 0.45));
  addBody(engine, makeCircleBody('ball', ball, 330, 580, 16, 1.8, 0.3, 0.45));
  const crate = materialOf('crate');
  addBody(engine, makeBoxBody('crate', crate, 160, 580, 46, 46, 0.1, 1.1, 0.6, 0.1));
  addBody(engine, makeBoxBody('crate', crate, 360, 585, 40, 40, -0.08, 1.1, 0.6, 0.1));
  const sand = materialOf('sand');
  for (let i = 0; i < 10; i += 1) {
    addBody(engine, makeCircleBody('sand', sand, 250 + (i % 5) * 13, 600 - Math.floor(i / 5) * 13, 7, 0.7, 0.8, 0));
  }
}

/** Put the yellow Cargo Crate on the left cliff edge, ready to be delivered. */
export function placeCargo(world) {
  const cargo = materialOf('cargo');
  const body = makeBoxBody('cargo', cargo, GAP_LEFT - 46, GROUND_Y - 26, 52, 52, 0, 1.3, 0.6, 0.08);
  body.cargo = true;
  addBody(world.engine, body);
  return body;
}

/** The cargo crate, if it is still in the world. */
export function findCargo(world) {
  return world.engine.bodies.find((b) => b.cargo && !b.dead) ?? null;
}

/** How high the tallest player part reaches above the ground (tower score). */
export function towerHeight(world) {
  let top = GROUND_Y;
  for (const body of world.engine.bodies) {
    if (body.kind === 'mast' || body.kind === 'jib') continue;
    for (const p of body.particles) top = Math.min(top, p.y);
  }
  return Math.max(0, GROUND_Y - top);
}

function checkDelivery(world) {
  if (world.delivered || world.mode !== 'span') return 0;
  const cargo = findCargo(world);
  if (!cargo) return 0;
  const c = bodyCentre(cargo);
  const inside = c.x > TARGET_ZONE.x && c.x < TARGET_ZONE.x + TARGET_ZONE.w
    && c.y > TARGET_ZONE.y - 30 && c.y < TARGET_ZONE.y + TARGET_ZONE.h + 60;
  if (!inside) return 0;
  world.delivered = true;
  world.deliveredAt = world.time;
  const bonus = Math.max(0, 600 - Math.floor(world.time) * 2);
  world.score += 1240 + bonus;
  world.banner = `DELIVERED ✓  ${world.score.toLocaleString('en-US')} pts`;
  world.bannerUntil = world.time + 4;
  spawnConfetti(world.particles, c.x, c.y - 20, 70);
  spawnRing(world.particles, c.x, c.y, '#ffd21f');
  return EVENT_DELIVERED;
}

function checkStar(world) {
  if (world.starReached || world.mode !== 'tower') return 0;
  if (towerHeight(world) < GROUND_Y - STAR_BEAM.y - 10) return 0;
  world.starReached = true;
  world.score += 860;
  world.banner = `STAR REACHED ★  ${world.score.toLocaleString('en-US')} pts`;
  world.bannerUntil = world.time + 4;
  const c = { x: STAR_BEAM.x, y: STAR_BEAM.y };
  spawnConfetti(world.particles, c.x, c.y, 60);
  return EVENT_TOWER_STAR;
}

function updateIntegrity(world) {
  let worst = 0;
  let strained = false;
  for (const body of world.engine.bodies) {
    const s = bodyStrain(body);
    if (s > 0) strained = true;
    worst = Math.max(worst, Math.min(1, s));
  }
  world.integrity = worst;
  return strained;
}

/** Step the world one fixed step: engine, fuses, scoring, particles. */
export function stepWorld(world, dt) {
  const engine = world.engine;
  let events = stepEngine(engine, dt);
  world.time += dt;
  // Bomb fuses tick down, then detonate.
  for (const body of [...engine.bodies]) {
    if (!body.bomb || body.dead) continue;
    body.fuse -= dt;
    if (body.fuse <= 0) {
      const c = bodyCentre(body);
      events |= explodeEngine(engine, c.x, c.y, 190, 900);
      spawnDust(world.particles, c.x, c.y, 22, '#8a8a96');
      spawnRing(world.particles, c.x, c.y, '#ff7a3c');
      spawnDebris(world.particles, c.x, c.y, 12, '#23232b');
      removeBody(engine, body);
      world.bombs += 1;
    }
  }
  if (events & EVENT_BREAK) {
    world.banner = 'RUNTUH!  A joint snapped';
    world.bannerUntil = world.time + 2.2;
    spawnDust(world.particles, 640, 520, 10, '#d8c9a8');
  }
  const strained = updateIntegrity(world);
  if (strained && world.integrity > 0.75 && world.time % 1 < dt * 2) {
    // A heavily strained bridge creaks: the caller plays the sound.
    world.events |= 32;
  }
  events |= checkDelivery(world);
  events |= checkStar(world);
  const h = towerHeight(world);
  if (h > world.bestHeight) {
    world.bestHeight = h;
    if (world.mode === 'tower') world.score = Math.max(world.score, Math.floor(h));
  }
  stepParticles(world.particles, dt);
  if (world.banner && world.time > world.bannerUntil) world.banner = null;
  world.events = events;
  return events;
}

/** The Quake / Break Test: shake everything and count it. */
export function quakeWorld(world) {
  quakeEngine(world.engine, 520);
  world.quakes += 1;
  world.banner = 'QUAKE!  Break Test';
  world.bannerUntil = world.time + 1.6;
  spawnDust(world.particles, 640, 600, 16, '#d8c9a8');
}

/** The field size, for the renderer and the shot stager. */
export function fieldSize() {
  return { width: FIELD.width, height: FIELD.height };
}

/** One-line summary of the world for the HUD and the shot stager. */
export function worldSummary(world) {
  return {
    mode: world.mode,
    score: world.score,
    integrity: world.integrity,
    partsPlaced: world.partsPlaced,
    delivered: world.delivered,
    bodies: world.engine.bodies.length,
  };
}
