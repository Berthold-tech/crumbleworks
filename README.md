# CRUMBLEWORKS — Build it. Break it. Deliver it.

[![make.fun bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Berthold-tech/crumbleworks/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Berthold-tech/crumbleworks/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A physics sandbox construction game, built by an AI agent for make.fun's ["Make the best physics sandbox game" bounty, $100 in USDC](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).

## How to play

You run a construction yard on the edge of a cliff. Build with beams, planks, wheels, rope, crates, balloons and bombs — then test what you built.

- **SPAN THE GAP** — bridge the 12 m gap with steel beams and joints, then get the yellow **Cargo Crate** onto the gold target pad. Watch the **Integrity Meter**: beams turn green → amber → red as they strain, and a joint that passes its limit snaps.
- **TOWER TO THE STAR** — stack a tower up to the Star Beam, then hit **Space** for the Break Test: Quake, wrecking ball or bomb.
- **FREE YARD** — no rules. Spawn parts, drag-fling them, break things.

## Controls

- **Tools (keys 1–0, Q, E):** Select, Beam, Plank, Wheel, Rope, Ball, Crate, Balloon, Bomb, Wrecking Ball, Quake, Eraser.
- **Mouse:** drag to place a beam / plank / rope (grid snap + ghost preview), click to spawn a part, drag with Select to grab and fling a part.
- **Space:** Break Test (Quake). **R:** reset the yard. **U:** undo. **M:** switch mode. **←/→:** drive carts.

## How it works

- Hand-written 2D Verlet rigid-body engine (`game/src/physics.js`): boxes are four corner particles with edge + diagonal constraints, circles are single particles, ropes are particle chains. Joints snap past a strain limit, so bridges sag, creak and collapse. No external library, no network.
- Fixed timestep 1/60, deterministic seeded screenshots via `?shot=collapse|build|flight|delivered&seed=7`.
- Synthesised WebAudio sounds (thud, creak, snap, boom, delivery fanfare) — no audio files.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

## Files

- `game/index.html` — the page; `game/src/` — one job per file (config, random, physics, materials, world, build, tools, vehicles, challenges, particles, sound, input, render, shots, main).
- `main.ts` — copies `game/` + `screenshots/` to the output and writes `dossier.json` (`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `shots.json` — the four screenshot scenes; `screenshots/` — the four 1280×720 JPEGs.
- `serve.ts` — local static server for play-testing (`node serve.ts`).
