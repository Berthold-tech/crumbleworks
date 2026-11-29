// Particles: dust puffs, wooden debris, sparks, confetti and impact rings.
// Purely visual, spawned by world events, stepped with the same fixed step.
export function createParticleSystem() {
  return { list: [] };
}

export function spawnDust(system, x, y, count, colour) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / Math.max(1, count)) * Math.PI * 2 + (i % 3) * 0.7;
    system.list.push({
      kind: 'dust', x, y,
      vx: Math.cos(a) * (30 + (i % 4) * 22), vy: Math.sin(a) * 40 - 30,
      life: 0.55 + (i % 5) * 0.08, age: 0, size: 3 + (i % 4),
      colour: colour ?? '#d8c9a8',
    });
  }
}

export function spawnDebris(system, x, y, count, colour) {
  for (let i = 0; i < count; i += 1) {
    const a = (i * 2.399) % (Math.PI * 2);
    system.list.push({
      kind: 'debris', x, y,
      vx: Math.cos(a) * (90 + (i % 6) * 40), vy: Math.sin(a) * 120 - 140,
      life: 0.9 + (i % 4) * 0.12, age: 0, size: 2 + (i % 3),
      colour: colour ?? '#b07a3f', spin: (i % 5) - 2,
    });
  }
}

export function spawnConfetti(system, x, y, count) {
  const colours = ['#ffd21f', '#e84a6f', '#4ade80', '#38bdf8', '#f97316'];
  for (let i = 0; i < count; i += 1) {
    system.list.push({
      kind: 'confetti', x: x + (i % 11) * 14 - 70, y: y - (i % 7) * 12,
      vx: (i % 9) * 14 - 56, vy: -60 - (i % 5) * 26,
      life: 1.6 + (i % 5) * 0.2, age: 0, size: 4 + (i % 3),
      colour: colours[i % colours.length], spin: (i % 7) - 3,
    });
  }
}

export function spawnRing(system, x, y, colour) {
  system.list.push({
    kind: 'ring', x, y, vx: 0, vy: 0,
    life: 0.45, age: 0, size: 6, colour: colour ?? '#ffffff', spin: 0,
  });
}

/** Advance every particle one fixed step; dead ones drop out. */
export function stepParticles(system, dt) {
  for (const p of system.list) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'confetti') p.vy += 260 * dt;
    else if (p.kind === 'debris') p.vy += 900 * dt;
    else p.vy += 60 * dt;
    p.vx *= 0.985;
  }
  system.list = system.list.filter((p) => p.age < p.life && p.y < 760);
}

/** How many live particles there are (used to cap spawn spam). */
export function particleCount(system) {
  return system.list.length;
}

/** Clear every visual particle (used when the yard resets). */
export function clearParticles(system) {
  system.list = [];
}
