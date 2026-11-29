// CRUMBLEWORKS physics: a hand-written Verlet rigid-body engine. No library.
//
// A body is a small set of point particles joined by distance constraints:
// a box is 4 corner particles (edges + both diagonals, so it keeps its shape
// and rotates), a ball or wheel is a single particle with a radius, a rope is
// a chain of small particles. Constraints are solved by relaxation, particles
// collide with each other and with the static ground segments, and a joint
// whose strain passes its break limit snaps — that snap is what makes bridges
// sag, creak and finally collapse. Everything is deterministic for a fixed
// seed and a fixed step count: no Math.random, no wall-clock, in this file.
import { GRAVITY, STEP } from './config.js';

export const EVENT_BREAK = 1;
export const EVENT_HARD_HIT = 2;
export const EVENT_EXPLODE = 4;

let nextParticleId = 1;
let nextBodyId = 1;
let nextConstraintId = 1;

/** A fresh point particle. invMass 0 pins it in place (anchors, crane hooks). */
export function createParticle(x, y, radius, invMass, friction, restitution) {
  return {
    id: nextParticleId++,
    x, y, px: x, py: y,
    radius, invMass,
    friction: friction ?? 0.5, restitution: restitution ?? 0.1,
    vx: 0, vy: 0,
  };
}

/** A distance constraint between two particles; stiffness 1 is fully rigid. */
export function createConstraint(a, b, stiffness, breakStrain) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    id: nextConstraintId++,
    a, b,
    rest: Math.hypot(dx, dy) || 1,
    stiffness: stiffness ?? 1,
    breakStrain: breakStrain ?? 0.2,
    strain: 0,
    broken: false,
  };
}

/** A body: a named group of particles + constraints with one material. */
export function createBody(kind, material, particles, constraints) {
  return {
    id: nextBodyId++,
    kind, material,
    particles, constraints,
    cargo: false, balloon: false, bomb: false, fuse: 0,
    wheel: false, dead: false, bornAt: 0,
  };
}

/** The world the engine steps: particles, constraints, static segments. */
export function createEngine() {
  return {
    particles: [],
    constraints: [],
    bodies: [],
    segments: [],
    time: 0,
    stepCount: 0,
    shake: 0,
  };
}

/** Add a static ground segment (a line particles bounce and slide on). */
export function addSegment(engine, x1, y1, x2, y2) {
  engine.segments.push({ x1, y1, x2, y2 });
}

/** Register a body and all of its particles/constraints with the engine. */
export function addBody(engine, body) {
  engine.bodies.push(body);
  for (const p of body.particles) engine.particles.push(p);
  for (const c of body.constraints) engine.constraints.push(c);
  return body;
}

/** Remove a body and everything that belongs to it. */
export function removeBody(engine, body) {
  body.dead = true;
  const pids = new Set(body.particles.map((p) => p.id));
  engine.particles = engine.particles.filter((p) => !pids.has(p.id));
  engine.bodies = engine.bodies.filter((b) => b !== body);
  engine.constraints = engine.constraints.filter((c) => !pids.has(c.a.id) && !pids.has(c.b.id));
}

/** Give a particle an instant velocity kick (flings, explosions, quakes). */
export function kickParticle(p, vx, vy) {
  p.px = p.x - vx * STEP;
  p.py = p.y - vy * STEP;
}

/** The velocity a Verlet particle is carrying, in pixels per second. */
export function particleVelocity(p) {
  return { vx: (p.x - p.px) / STEP, vy: (p.y - p.py) / STEP };
}

/** Centre of a body, for scoring, targeting and rendering. */
export function bodyCentre(body) {
  let x = 0;
  let y = 0;
  for (const p of body.particles) {
    x += p.x;
    y += p.y;
  }
  const n = Math.max(1, body.particles.length);
  return { x: x / n, y: y / n };
}

/** The largest strain over a body's constraints (0 = slack, 1 = breaking). */
export function bodyStrain(body) {
  let worst = 0;
  for (const c of body.constraints) {
    if (!c.broken) worst = Math.max(worst, c.strain / Math.max(0.001, c.breakStrain));
  }
  return worst;
}

/** A box body: 4 corner particles, rigid edges + both diagonals. */
export function makeBoxBody(kind, material, cx, cy, w, h, angle, density, friction, restitution) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const hw = w / 2;
  const hh = h / 2;
  const corners = [
    [-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh],
  ];
  const area = Math.max(4, (w * h) / 900);
  const invMass = 1 / (density * area);
  const particles = corners.map(([lx, ly]) => createParticle(
    cx + lx * cos - ly * sin,
    cy + lx * sin + ly * cos,
    Math.min(10, Math.max(6, Math.min(w, h) / 3)),
    invMass, friction, restitution,
  ));
  const links = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
  const constraints = links.map(([a, b]) => createConstraint(
    particles[a], particles[b], 1, material.breakStrain,
  ));
  return createBody(kind, material, particles, constraints);
}

/** A round body: one particle with a radius. */
export function makeCircleBody(kind, material, x, y, radius, density, friction, restitution) {
  const invMass = 1 / (density * Math.max(1, (radius * radius) / 100));
  const p = createParticle(x, y, radius, invMass, friction, restitution);
  return createBody(kind, material, [p], []);
}

/** A rope body: a chain of small particles hanging from an anchor point. */
export function makeRopeBody(material, x1, y1, x2, y2, segments) {
  const particles = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    particles.push(createParticle(
      x1 + (x2 - x1) * t, y1 + (y2 - y1) * t,
      3, 1 / 0.6, 0.4, 0,
    ));
  }
  particles[0].invMass = 0;
  const constraints = [];
  for (let i = 0; i < segments; i += 1) {
    constraints.push(createConstraint(particles[i], particles[i + 1], 1, material.breakStrain));
  }
  return createBody('rope', material, particles, constraints);
}

function integrate(engine, dt) {
  const damping = 0.998;
  for (const p of engine.particles) {
    if (p.invMass === 0) continue;
    const vx = (p.x - p.px) * damping;
    const vy = (p.y - p.py) * damping;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + GRAVITY * dt * dt;
  }
}

function solveConstraints(engine) {
  for (let iter = 0; iter < 8; iter += 1) {
    for (const c of engine.constraints) {
      if (c.broken) continue;
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - c.rest) / dist;
      const wSum = c.a.invMass + c.b.invMass;
      if (wSum === 0) continue;
      const pull = diff * c.stiffness;
      const ax = dx * pull * (c.a.invMass / wSum);
      const ay = dy * pull * (c.a.invMass / wSum);
      const bx = dx * pull * (c.b.invMass / wSum);
      const by = dy * pull * (c.b.invMass / wSum);
      c.a.x += ax;
      c.a.y += ay;
      c.b.x -= bx;
      c.b.y -= by;
    }
  }
}

function collideSegments(engine) {
  for (const p of engine.particles) {
    if (p.invMass === 0) continue;
    for (const s of engine.segments) {
      const dx = s.x2 - s.x1;
      const dy = s.y2 - s.y1;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = s.x1 + dx * t;
      const cy = s.y1 + dy * t;
      const ox = p.x - cx;
      const oy = p.y - cy;
      const dist = Math.hypot(ox, oy);
      const min = p.radius;
      if (dist < min && dist > 0.0001) {
        const nx = ox / dist;
        const ny = oy / dist;
        const push = min - dist;
        p.x += nx * push;
        p.y += ny * push;
        // Bounce off the surface, then grip it: tangential friction applies
        // on every contact substep, not just on impact, so parts at rest
        // stay at rest instead of sliding away on the slightest nudge.
        const vx = p.x - p.px;
        const vy = p.y - p.py;
        const vn = vx * nx + vy * ny;
        if (vn < 0) {
          p.px = p.x - (vx - vn * nx * (1 + p.restitution)) * (1 - p.friction * 0.12);
          p.py = p.y - (vy - vn * ny * (1 + p.restitution)) * (1 - p.friction * 0.12);
        }
        const tx = -ny;
        const ty = nx;
        const vt = (p.x - p.px) * tx + (p.y - p.py) * ty;
        const grip = Math.min(0.5, p.friction * 0.25);
        p.px += tx * vt * grip;
        p.py += ty * vt * grip;
      } else if (dist <= 0.0001) {
        p.y = cy - min;
      }
    }
  }
}

function collideParticles(engine) {
  const list = engine.particles;
  for (let i = 0; i < list.length; i += 1) {
    const a = list[i];
    for (let j = i + 1; j < list.length; j += 1) {
      const b = list[j];
      if (a.invMass === 0 && b.invMass === 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.radius + b.radius;
      const dist2 = dx * dx + dy * dy;
      if (dist2 >= min * min || dist2 <= 0.0001) continue;
      const dist = Math.sqrt(dist2);
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = min - dist;
      const wSum = a.invMass + b.invMass;
      if (wSum === 0) continue;
      a.x -= nx * overlap * (a.invMass / wSum);
      a.y -= ny * overlap * (a.invMass / wSum);
      b.x += nx * overlap * (b.invMass / wSum);
      b.y += ny * overlap * (b.invMass / wSum);
      // Tangential friction: grip between two touching parts, so crates
      // stack instead of sliding off each other like ball bearings.
      const rvx = (b.x - b.px) - (a.x - a.px);
      const rvy = (b.y - b.py) - (a.y - a.py);
      const tx = -ny;
      const ty = nx;
      const vt = rvx * tx + rvy * ty;
      const mu = Math.min(a.friction, b.friction) * 0.3;
      const imp = vt * mu;
      a.px -= tx * imp * (a.invMass / wSum);
      a.py -= ty * imp * (a.invMass / wSum);
      b.px += tx * imp * (b.invMass / wSum);
      b.py += ty * imp * (b.invMass / wSum);
    }
  }
}

/** Advance the engine one fixed step; returns an event bitmask. */
export function stepEngine(engine, dt) {
  let events = 0;
  // Two half-steps: a body falling from a height reaches the ground at
  // ~1200 px/s, which is 20 px per 1/60 s step — more than a corner
  // particle's diameter — so a single step would tunnel straight through
  // the ground. Half-steps keep every move inside the collision window.
  const half = dt / 2;
  for (let sub = 0; sub < 2; sub += 1) {
    integrate(engine, half);
    solveConstraints(engine);
    collideSegments(engine);
    collideParticles(engine);
    solveConstraints(engine);
    collideSegments(engine);
  }
  // Measure strain and snap joints that are stretched past their limit.
  // Strain is measured against a floor of 30 px: a joint between two nearly
  // coincident particles has a tiny rest length, and a 1 px solver wobble
  // on it would otherwise read as 10%+ strain and snap it for nothing.
  for (const c of engine.constraints) {
    if (c.broken) continue;
    const dist = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
    c.strain = Math.abs(dist - c.rest) / Math.max(30, c.rest);
    if (c.strain > c.breakStrain) {
      c.broken = true;
      events |= EVENT_BREAK;
    }
  }
  engine.time += dt;
  engine.stepCount += 1;
  if (engine.shake > 0) engine.shake = Math.max(0, engine.shake - dt * 3);
  return events;
}

/** Shake every free particle sideways (the Quake / Break Test tool). */
export function quakeEngine(engine, strength) {
  for (const p of engine.particles) {
    if (p.invMass === 0) continue;
    const dir = p.x < 640 ? 1 : -1;
    kickParticle(p, dir * strength * (0.5 + (p.id % 5) * 0.1), -strength * 0.35);
  }
  engine.shake = 1;
}

/** A radial blast: push particles away from (x, y) and flag the event. */
export function explodeEngine(engine, x, y, radius, power) {  for (const p of engine.particles) {
    if (p.invMass === 0) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > radius) continue;
    const fall = 1 - dist / radius;
    const speed = power * fall;
    kickParticle(p, (dx / dist) * speed, (dy / dist) * speed - power * fall * 0.4);
  }
  engine.shake = 1;
  return EVENT_EXPLODE;
}

/** How many live bodies the engine is simulating (cap guard for the builder). */
export function engineBodyCount(engine) {
  return engine.bodies.length;
}
