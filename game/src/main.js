// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between title, play and paused screens.
//
// ?seed=N fixes the yard. ?shot=collapse|build|flight|delivered (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, FIELD, STEP, TOOLBAR_HEIGHT } from './config.js';
import { createRandom } from './random.js';
import { createWorld, quakeWorld, resetWorld, stepWorld } from './world.js';
import {
  ACTION_BREAK, ACTION_CONFIRM, ACTION_MODE, ACTION_PAUSE, ACTION_RESET,
  ACTION_UNDO, createInput, driveDirection, pointerInToolbar, takeActions,
  takeToolKey,
} from './input.js';
import { createRenderer, drawFrame, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import {
  eraseAt, joinParticles, nearestParticle, placeBeam, placeCircle,
  placeCrate, placeRope, placeWrecker, snapToGrid, undoLast,
} from './build.js';
import { isClickTool, isDragTool, toolById } from './tools.js';
import { pushCart } from './vehicles.js';
import {
  createSound, playBoom, playCreak, playDelivered, playPlace, playSnap,
  playThud, unlockSound,
} from './sound.js';
import { EVENT_BREAK, EVENT_EXPLODE, kickParticle, particleVelocity } from './physics.js';

const MAX_FRAME = 0.25;
const MODES = ['span', 'tower', 'free'];

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    drawFrame(renderer, world, scene.screen, scene.best, 'beam');
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let tool = 'beam';
  let accumulator = 0;
  let last = performance.now();
  let dragStart = null;
  let grabbed = null;
  let grabOffset = { x: 0, y: 0 };
  let lastMouse = { x: 0, y: 0, t: 0 };
  let mouseVel = { x: 0, y: 0 };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(world, world.mode);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Bridge the gap, or tower to the star.');
  }

  function cycleMode() {
    const next = MODES[(MODES.indexOf(world.mode) + 1) % MODES.length];
    resetWorld(world, next);
    announce(`Mode ${next}.`);
  }

  function toolbarToolAt(x, y) {
    if (y < FIELD.height - TOOLBAR_HEIGHT) return null;
    const totalW = 12 * (96 + 6) - 6;
    let tx = (FIELD.width - totalW) / 2;
    for (const t of ['select', 'beam', 'plank', 'wheel', 'rope', 'ball', 'crate', 'balloon', 'bomb', 'wreck', 'quake', 'eraser']) {
      if (x >= tx && x <= tx + 96) return t;
      tx += 102;
    }
    return null;
  }

  function clickToolAt(x, y) {
    if (tool === 'wheel') placeCircle(world, x, y, 'wheel', 'wheel', 20);
    else if (tool === 'ball') placeCircle(world, x, y, 'ball', 'ball', 20);
    else if (tool === 'crate') placeCrate(world, x, y, 44, 'crate');
    else if (tool === 'balloon') placeCircle(world, x, y, 'balloon', 'balloon', 24);
    else if (tool === 'bomb') placeCircle(world, x, y, 'bomb', 'bomb', 18);
    else if (tool === 'wreck') placeWrecker(world, x, y);
    else if (tool === 'eraser') eraseAt(world, x, y);
    else return false;
    playPlace(sound);
    return true;
  }

  function handlePointer() {
    const now = performance.now();
    const dt = Math.max(1, now - lastMouse.t) / 1000;
    const mouseDelta = { x: input.mouseX - lastMouse.x, y: input.mouseY - lastMouse.y };
    mouseVel = {
      x: (input.mouseX - lastMouse.x) / dt,
      y: (input.mouseY - lastMouse.y) / dt,
    };
    lastMouse = { x: input.mouseX, y: input.mouseY, t: now };
    if (!input.down) {
      if (dragStart && input.moved && isDragTool(tool)) {
        const x2 = snapToGrid(input.mouseX);
        const y2 = snapToGrid(input.mouseY);
        if (tool === 'beam') placeBeam(world, dragStart.x, dragStart.y, x2, y2, 'steel');
        else if (tool === 'plank') placeBeam(world, dragStart.x, dragStart.y, x2, y2, 'wood');
        else if (tool === 'rope') placeRope(world, dragStart.x, dragStart.y, x2, y2);
        playPlace(sound);
      } else if (dragStart && !input.moved && !pointerInToolbar(input)) {
        clickToolAt(input.mouseX, input.mouseY);
      }
      dragStart = null;
      world.ghost = null;
      if (grabbed) {
        // Fling: the grabbed particle keeps the mouse velocity.
        for (const p of grabbed.particles) {
          kickParticle(p, mouseVel.x * 0.9, mouseVel.y * 0.9);
        }
        grabbed = null;
      }
      return;
    }
    if (input.down && !dragStart) {
      // A click anywhere on the title screen starts the game.
      if (screen === SCREEN_TITLE) {
        startGame();
        dragStart = { x: input.mouseX, y: input.mouseY, wasDown: true };
        return;
      }
      dragStart = { x: input.mouseX, y: input.mouseY, wasDown: true };
      const picked = toolbarToolAt(input.mouseX, input.mouseY);
      if (picked) {
        if (picked === 'quake') {
          quakeWorld(world);
          playBoom(sound);
        } else {
          tool = picked;
          announce(`${toolById(tool).label} tool. ${toolById(tool).hint}`);
        }
        dragStart = null;
        return;
      }
      if (tool === 'select') {
        const p = nearestParticle(world.engine, input.mouseX, input.mouseY, 60);
        if (p) {
          grabbed = world.engine.bodies.find((b) => b.particles.includes(p)) ?? null;
          if (grabbed) grabOffset = { x: p.x - input.mouseX, y: p.y - input.mouseY };
        }
      } else if (isDragTool(tool)) {
        dragStart.x = snapToGrid(input.mouseX);
        dragStart.y = snapToGrid(input.mouseY);
      }
      unlockSound(sound);
    }
    if (dragStart && input.moved && isDragTool(tool)) {
      world.ghost = {
        x1: dragStart.x, y1: dragStart.y,
        x2: snapToGrid(input.mouseX), y2: snapToGrid(input.mouseY),
      };
    }
    if (grabbed) {
      // Move every particle of the grabbed body by the same mouse delta, so
      // the shape stays rigid while it is carried, then flung on release.
      for (const p of grabbed.particles) {
        p.x += mouseDelta.x;
        p.y += mouseDelta.y;
        p.px = p.x;
        p.py = p.y;
      }
    }
  }

  function handleActions() {
    const actions = takeActions(input);
    const toolKey = takeToolKey(input);
    if (toolKey) tool = toolKey;
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_BREAK) {
        quakeWorld(world);
        playBoom(sound);
      }
      if (actions & ACTION_RESET) {
        resetWorld(world, world.mode);
        announce('Yard reset.');
      }
      if (actions & ACTION_UNDO) undoLast(world);
      if (actions & ACTION_MODE) cycleMode();
      const dir = driveDirection(input);
      if (dir !== 0) pushCart(world, dir);
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      stepWorld(world, STEP);
      return;
    }
    const events = stepWorld(world, STEP);
    if (events & EVENT_BREAK) playSnap(sound);
    if (events & EVENT_EXPLODE) playBoom(sound);
    if (events & 8) playDelivered(sound);
    if (events & 16) playDelivered(sound);
    if (events & 32) playCreak(sound);
    if (world.integrity > 0.6 && world.engine.stepCount % 45 === 0) playThud(sound, world.integrity);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      handlePointer();
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    if (world.score > best) {
      best = world.score;
      saveBest(best);
    }
    drawFrame(renderer, world, screen, best, tool);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('CRUMBLEWORKS. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
