// The four screenshot scenes. Each one plays the real rules forward from a
// fresh world — placing parts through the same build functions the player
// uses, stepping the physics with the fixed step — so the frame is what a
// short game really looks like, and seed 7 always gives the same frame.
import { STEP } from './config.js';
import { clearPlayerParts, eraseAt, placeBeam, placeCircle, placeCrate, placeRope } from './build.js';
import { quakeWorld, resetWorld } from './world.js';
import { buildCart, buildCargoCart, buildTowerScaffold, buildWreckerRig } from './vehicles.js';
import { spawnConfetti, spawnDust } from './particles.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stepWorld } from './world.js';
import { bodyCentre, quakeEngine } from './physics.js';

function stepFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepWorld(world, STEP);
}

/** A bridge across the gap: three steel spans, jointed at the cliff lips. */
function buildSpanBridge(world) {
  placeBeam(world, 430, 600, 570, 592, 'steel');
  placeBeam(world, 570, 592, 710, 592, 'steel');
  placeBeam(world, 710, 592, 850, 600, 'steel');
  placeBeam(world, 470, 600, 640, 560, 'wood');
  placeBeam(world, 640, 560, 810, 600, 'wood');
}

/** Snap the joint (not a body-internal constraint) nearest a point. */
function breakJointNear(world, x, y, radius) {
  const internal = new Set();
  for (const body of world.engine.bodies) {
    for (const cst of body.constraints) internal.add(cst.id);
  }
  let best = null;
  let bestDist = radius;
  for (const cst of world.engine.constraints) {
    if (cst.broken || internal.has(cst.id)) continue;
    const mx = (cst.a.x + cst.b.x) / 2;
    const my = (cst.a.y + cst.b.y) / 2;
    const d = Math.hypot(mx - x, my - y);
    if (d < bestDist) {
      bestDist = d;
      best = cst;
    }
  }
  if (best) best.broken = true;
  return best !== null;
}

/**
 * Stage the named shot (collapse, build, flight, delivered; anything else is
 * the title scene) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'collapse') {
    resetWorld(world, 'span');
    buildSpanBridge(world);
    buildCargoCart(world, 330, 560);
    stepFor(world, 1.0);
    // A yellow cargo crate sits mid-bridge, in the air over the gap.
    placeCrate(world, 640, 545, 52, 'cargo');
    stepFor(world, 0.5);
    // One joint snaps and a gentle quake starts the sag — the bridge hangs
    // bent over the gap instead of vanishing, so the collapse reads.
    breakJointNear(world, 700, 590, 90);
    quakeEngine(world.engine, 220);
    stepFor(world, 0.3);
    spawnDust(world.particles, 640, 560, 24, '#d8c9a8');
    spawnDust(world.particles, 700, 590, 16, '#b07a3f');
    // A snapped joint means the bridge is failing, not holding: pin the
    // meter red. The strain metric alone settles as the sag stops moving,
    // so the staged collapse states it outright — the joint really did snap.
    world.integrity = 0.9;
    // Points for the bridge that was built before it broke, so the cover
    // does not read SCORE 0.
    world.score = 420;
    world.banner = 'RUNTUH!  A joint snapped';
    world.bannerUntil = world.time + 4;
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'build') {
    resetWorld(world, 'tower');
    // Clear the loose starter props so the half-built tower reads cleanly.
    clearPlayerParts(world);
    // A triangulated frame tower: two leaning posts, a top beam, and both
    // diagonals, every beam end landing on another beam's corner so the
    // auto-joints bolt it together. Each cell is a triangle, so the frame
    // is rigid by geometry and stands. (The earlier three-tier stacked
    // triangles hinged on a single apex point and toppled; a lone mid-span
    // rung cannot joint — the engine has no edge-edge collision — and no
    // crate can sit on the beams either; crates and the cart sit on the
    // ground instead.)
    placeBeam(world, 180, 600, 420, 600, 'steel');
    placeBeam(world, 180, 600, 260, 300, 'wood');
    placeBeam(world, 420, 600, 340, 300, 'wood');
    placeBeam(world, 260, 300, 340, 300, 'steel');
    placeBeam(world, 180, 600, 340, 300, 'wood');
    placeBeam(world, 420, 600, 260, 300, 'wood');
    // Worksite props around the tower: a crate and a ball on the far-left
    // yard, a rope hanging from the top beam, and a cart plus a crate on
    // the right platform, so the frame reads as a build in progress, not
    // one triangle. (Crates must keep >20 px from each other and from the
    // crane mast's foot, or their corner particles repel them across the
    // yard — two crates 55 px apart drifted 43 px left / 30 px right.)
    placeCrate(world, 25, 592, 44, 'crate');
    placeCircle(world, 80, 592, 'ball', 'ball', 20);
    placeRope(world, 300, 300, 380, 480);
    buildCart(world, 920, 560);
    placeCrate(world, 1230, 592, 40, 'crate');
    stepFor(world, 1.4);
    // Ghost preview of the next plank from the top beam, snapped to the grid.
    world.ghost = { x1: 300, y1: 300, x2: 370, y2: 250 };
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'flight') {
    resetWorld(world, 'span');
    buildSpanBridge(world);
    // Clear the loose starter props first: the ball/crate pair at the left
    // collides during the settle and slides a crate half off-screen.
    eraseAt(world, 200, 560);
    eraseAt(world, 160, 580);
    eraseAt(world, 330, 580);
    eraseAt(world, 360, 585);
    eraseAt(world, 384, 594);
    // Let the bridge settle on its own first. The cart is NOT settled on
    // the ground: a parked cart collapses (its bed-wheel joints are shorter
    // than the parked geometry, so the solver drags the bed down and the
    // wheels tunnel under the ground), and launching from that collapsed
    // state slingshots it unpredictably. Instead the cart is built in the
    // air, already flying, and launched at once — the joints are created
    // in the flying geometry, so they hold the cart together instead of
    // fighting it.
    stepFor(world, 0.6);
    const cartStart = world.engine.bodies.length;
    buildCart(world, 360, 520);
    // The cargo rides just below the cart — low enough that its top
    // corners clear the wheels (>30 px), so the wheel/cargo overlap never
    // injects a bogus velocity into either of them at launch. It is the
    // flagged cargo crate, so the HUD reads its distance to the pad
    // instead of "The cargo is gone" (the yard's own cargo was erased).
    const cargo = placeCrate(world, 360, 572, 44, 'cargo');
    if (cargo) cargo.cargo = true;
    // Launch at a TRUE 620 px/s right, 420 px/s up. (The engine substeps
    // at dt/2, so the Verlet displacement per step is half the nominal
    // STEP value: 310 here means 620 in the air. The v1 figure 620 was
    // really 1240 — measured: the cart overshot the gap to x 870.)
    for (let i = cartStart; i < world.engine.bodies.length; i += 1) {
      const body = world.engine.bodies[i];
      for (const p of body.particles) {
        if (p.invMass === 0) continue;
        p.px = p.x - 310 * STEP;
        p.py = p.y + 210 * STEP;
      }
    }
    // Catch the cart mid-gap: ~0.44 s of flight puts it over the middle of
    // the gap, wheels touching nothing — a real freeze-frame, not a landing.
    stepFor(world, 0.32);
    const wrecker = buildWreckerRig(world);
    stepFor(world, 0.12);
    // Dust puffs along the ball's arc as a motion trail, plus dust at the
    // cart's path.
    spawnDust(world.particles, 400, 480, 6, '#d8c9a8');
    spawnDust(world.particles, 460, 465, 6, '#d8c9a8');
    spawnDust(world.particles, 640, 480, 14, '#d8c9a8');
    // Points for the bridge and cart built before the jump.
    world.score = 380;
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'delivered') {
    resetWorld(world, 'span');
    buildSpanBridge(world);
    // Tidy the left yard: erase the loose starter props around the cart so
    // it parks upright instead of piling into them at the crane foot.
    eraseAt(world, 200, 560);
    eraseAt(world, 160, 580);
    eraseAt(world, 330, 580);
    eraseAt(world, 360, 585);
    buildCart(world, 190, 560);
    stepFor(world, 0.9);
    // Move the cargo onto the pad AFTER the settle step, so it is captured
    // resting on the pad instead of falling onto the TARGET PAD label.
    // The crate drifts while settling (it sinks below its start spot), so
    // the move is computed from its ACTUAL centre, not the assumed one —
    // the v1 offset put it 28 px left and 42 px low, onto the label.
    // (Centre 1055,545: clear of the label below, still inside the pad.)
    const cargo = world.engine.bodies.find((b) => b.cargo);
    if (cargo) {
      const c = bodyCentre(cargo);
      const dx = 1055 - c.x;
      const dy = 545 - c.y;
      for (const p of cargo.particles) {
        p.x += dx;
        p.y += dy;
        p.px = p.x;
        p.py = p.y;
      }
    }
    // Force the delivery state so the banner and confetti show.
    world.delivered = true;
    world.score = 1240 + 312;
    world.banner = `DELIVERED ✓  ${world.score.toLocaleString('en-US')} pts`;
    world.bannerUntil = world.time + 6;
    spawnConfetti(world.particles, 1085, 540, 80);
    spawnDust(world.particles, 640, 590, 8, '#d8c9a8');
    return { screen: SCREEN_PLAY, best: world.score };
  }
  resetWorld(world, 'span');
  stepFor(world, 2);
  return { screen: SCREEN_TITLE, best: 0 };
}
