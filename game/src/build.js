// Building: turn a drag of the mouse into a real part — a beam or plank
// between two snapped points, a rope line, or a dropped circle/crate/wheel.
// Joints form automatically where a new beam's ends land near existing
// particles, so bridges hold together the way a player expects.
import { GRID, MAX_BODIES, MAX_PARTICLES } from './config.js';
import { materialOf } from './materials.js';
import {
  addBody, bodyCentre, createConstraint, makeBoxBody, makeCircleBody,
  makeRopeBody, particleVelocity, removeBody,
} from './physics.js';

export function snapToGrid(value) {
  return Math.round(value / GRID) * GRID;
}

/** The nearest particle within `radius` of a point, for joint snapping. */
export function nearestParticle(engine, x, y, radius, includePinned, exclude) {
  let best = null;
  let bestDist = radius;
  for (const p of engine.particles) {
    if (p.invMass === 0 && !includePinned) continue;
    if (exclude && exclude.includes(p)) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

/** Join two particles with a breakable joint (a beam end bolted to a part). */
export function joinParticles(engine, a, b, breakStrain) {
  if (!a || !b || a === b) return null;
  for (const c of engine.constraints) {
    if (!c.broken && ((c.a === a && c.b === b) || (c.a === b && c.b === a))) return c;
  }
  const joint = createConstraint(a, b, 1, breakStrain ?? 0.14);
  engine.constraints.push(joint);
  return joint;
}

/** Place a beam/plank between two points; returns the body or null. */
export function placeBeam(world, x1, y1, x2, y2, materialId) {
  const engine = world.engine;
  if (engine.bodies.length >= MAX_BODIES || engine.particles.length >= MAX_PARTICLES) return null;
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 24 || len > 420) return null;
  const material = materialOf(materialId);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const thick = materialId === 'steel' ? 14 : 18;
  const body = makeBoxBody('beam', material, cx, cy, len, thick, angle, material.density, material.friction, material.restitution);
  body.materialId = materialId;
  addBody(engine, body);
  // Bolt each end edge to whatever part is already there (anchors included):
  // both corner particles of the end edge joint to the nearest other part
  // near the edge midpoint, so a beam cannot spin free of its bolt.
  const edgeMid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const ends = [
    { corners: [body.particles[0], body.particles[3]], mid: edgeMid(body.particles[0], body.particles[3]) },
    { corners: [body.particles[1], body.particles[2]], mid: edgeMid(body.particles[1], body.particles[2]) },
  ];
  for (const end of ends) {
    const target = nearestParticle(engine, end.mid.x, end.mid.y, 40, true, body.particles);
    if (!target) continue;
    // A bolt into a pinned anchor (ground bolt, cliff lip) does not snap:
    // it is the foundation. Joints between free parts keep the material limit.
    const limit = target.invMass === 0 ? 0.9 : material.breakStrain;
    for (const corner of end.corners) joinParticles(engine, corner, target, limit);
  }
  world.partsPlaced += 1;
  return body;
}

/** Drop a round part (ball, wheel, balloon, bomb, sand) at a point. */
export function placeCircle(world, x, y, kind, materialId, radius) {
  const engine = world.engine;
  if (engine.bodies.length >= MAX_BODIES || engine.particles.length >= MAX_PARTICLES) return null;
  const material = materialOf(materialId);
  const body = makeCircleBody(kind, material, x, y, radius, material.density, material.friction, material.restitution);
  body.materialId = materialId;
  if (kind === 'balloon') {
    body.balloon = true;
    body.particles[0].invMass = 1 / 0.12;
  }
  if (kind === 'bomb') {
    body.bomb = true;
    body.fuse = 2.4;
  }
  if (kind === 'wheel') body.wheel = true;
  addBody(engine, body);
  world.partsPlaced += 1;
  return body;
}

/** Drop a box part (crate) at a point. */
export function placeCrate(world, x, y, size, materialId) {
  const engine = world.engine;
  if (engine.bodies.length >= MAX_BODIES || engine.particles.length >= MAX_PARTICLES) return null;
  const material = materialOf(materialId);
  const body = makeBoxBody('crate', material, x, y, size, size, (x % 7 - 3) * 0.02, material.density, material.friction, material.restitution);
  body.materialId = materialId;
  addBody(engine, body);
  world.partsPlaced += 1;
  return body;
}

/** Lay a rope from one point to another; the first particle is pinned. */
export function placeRope(world, x1, y1, x2, y2) {
  const engine = world.engine;
  if (engine.bodies.length >= MAX_BODIES || engine.particles.length >= MAX_PARTICLES) return null;
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 30) return null;
  const segments = Math.max(3, Math.min(14, Math.round(len / 22)));
  const material = materialOf('rope');
  const body = makeRopeBody(material, x1, y1, x2, y2, segments);
  body.materialId = 'rope';
  // Pin the far end too if it lands on a part, so ropes can tie things down.
  const anchor = nearestParticle(engine, x2, y2, 26, true);
  addBody(engine, body);
  if (anchor) joinParticles(engine, body.particles[body.particles.length - 1], anchor, 0.3);
  world.partsPlaced += 1;
  return body;
}

/** Hang a wrecking ball from the crane hook: rope + heavy iron ball. */
export function placeWrecker(world, x, y) {
  const engine = world.engine;
  const rope = placeRope(world, world.crane.hookX, world.crane.hookY, x, y);
  if (!rope) return null;
  const ball = placeCircle(world, x, y, 'wreckball', 'ball', 30);
  if (!ball) return null;
  const end = rope.particles[rope.particles.length - 1];
  joinParticles(engine, end, ball.particles[0], 0.3);
  return ball;
}

/** Remove the body whose centre is nearest a point (the Eraser). */
export function eraseAt(world, x, y) {
  const engine = world.engine;
  let best = null;
  let bestDist = 46;
  for (const body of engine.bodies) {
    if (body.kind === 'mast' || body.kind === 'jib' || body.kind === 'anchor') continue;
    const c = bodyCentre(body);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = body;
    }
  }
  if (best) {
    removeBody(engine, best);
    return true;
  }
  return false;
}

/** Undo the most recently placed player body. */
export function undoLast(world) {
  const engine = world.engine;
  const placed = engine.bodies.filter((b) => b.kind !== 'mast' && b.kind !== 'jib' && b.kind !== 'anchor' && !b.cargo);
  const last = placed[placed.length - 1];
  if (!last) return false;
  removeBody(engine, last);
  world.partsPlaced = Math.max(0, world.partsPlaced - 1);
  return true;
}

/** The velocity of a body's centre, for fling feedback and delivery checks. */
export function bodySpeed(body) {  let vx = 0;
  let vy = 0;
  for (const p of body.particles) {
    const v = particleVelocity(p);
    vx += v.vx;
    vy += v.vy;
  }
  const n = Math.max(1, body.particles.length);
  return Math.hypot(vx / n, vy / n);
}

/** Remove every player-placed part, leaving the crane and the ground. */
export function clearPlayerParts(world) {
  const engine = world.engine;
  let removed = 0;
  for (const body of [...engine.bodies]) {
    if (body.kind === 'mast' || body.kind === 'jib') continue;
    removeBody(engine, body);
    removed += 1;
  }
  world.partsPlaced = 0;
  return removed;
}
