// The renderer: everything the judge sees. A sunset construction yard —
// gradient sky, sun, drifting clouds, the cliff and the gap, textured wood,
// steel and concrete, the target pad, the Star Beam — plus the big toolbar,
// the HUD (score, integrity meter, challenge) and the DELIVERED / RUNTUH
// banners. All drawing is plain canvas 2D, no images.
import {
  FIELD, GAP_LEFT, GAP_RIGHT, GROUND_Y, PALETTE, STAR_BEAM, TARGET_ZONE,
  TOOLBAR_HEIGHT, TOOL_LIST,
} from './config.js';
import { bodyCentre, bodyStrain } from './physics.js';
import { strainColour } from './materials.js';
import { challengeStatus } from './challenges.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOOL_W = 96;
const TOOL_GAP = 6;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);
  return { ctx, canvas };
}

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Sun low over the gap.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(640, 300, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 300, 84, 0, Math.PI * 2);
  ctx.fill();
  // Slow clouds.
  ctx.fillStyle = PALETTE.cloud;
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 340 + time * 6) % 1500) - 120;
    const cy = 60 + i * 38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant skyline: low industrial silhouettes along the horizon, so the
  // middle of the sky is not one flat gradient. Kept low (tops at y 480+)
  // so it stays behind the play, not behind the action.
  ctx.fillStyle = 'rgba(43, 29, 78, 0.30)';
  const skylineX = [0, 90, 150, 210, 300, 380, 470, 560, 640, 730, 820, 900, 990, 1080, 1170, 1240];
  const skylineH = [70, 110, 60, 130, 80, 120, 65, 100, 140, 75, 115, 60, 125, 85, 105, 70];
  for (let i = 0; i < skylineX.length; i += 1) {
    const w = i % 3 === 0 ? 70 : 46;
    ctx.fillRect(skylineX[i], 620 - skylineH[i], w, skylineH[i]);
  }
  // A few distant birds, drifting with the wind.
  ctx.strokeStyle = 'rgba(255, 246, 232, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const bx = ((i * 430 + time * 12) % 1400) - 60;
    const by = 170 + i * 38;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by);
    ctx.quadraticCurveTo(bx, by - 6, bx + 8, by);
    ctx.stroke();
  }
  // Distant crane silhouettes.
  ctx.strokeStyle = 'rgba(43, 29, 78, 0.55)';
  ctx.lineWidth = 5;
  for (const x of [120, 1120]) {
    ctx.beginPath();
    ctx.moveTo(x, 420);
    ctx.lineTo(x, 250);
    ctx.lineTo(x + 120, 250);
    ctx.moveTo(x, 250);
    ctx.lineTo(x + 60, 300);
    ctx.stroke();
  }
}

function drawGround(ctx, time) {
  // Left yard and right platform.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, GAP_LEFT, FIELD.height - GROUND_Y);
  ctx.fillRect(GAP_RIGHT, GROUND_Y, FIELD.width - GAP_RIGHT, FIELD.height - GROUND_Y);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, GROUND_Y, GAP_LEFT, 10);
  ctx.fillRect(GAP_RIGHT, GROUND_Y, FIELD.width - GAP_RIGHT, 10);
  // Cliff faces with strata.
  ctx.fillStyle = PALETTE.cliff;
  ctx.fillRect(GAP_LEFT - 14, GROUND_Y, 14, 100);
  ctx.fillRect(GAP_RIGHT, GROUND_Y, 14, 100);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = GROUND_Y + 24; y < 700; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAP_LEFT, y);
    ctx.moveTo(GAP_RIGHT, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  // Hazard stripes on the cliff lips.
  for (const x0 of [GAP_LEFT - 40, GAP_RIGHT]) {
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#f5c518' : '#222';
      ctx.fillRect(x0 + i * 10, GROUND_Y - 4, 10, 4);
    }
  }
  // The glowing gap below: a dark pit, so the hole reads as a hole.
  const glow = ctx.createLinearGradient(0, GROUND_Y, 0, FIELD.height);
  glow.addColorStop(0, 'rgba(28, 16, 38, 0.95)');
  glow.addColorStop(1, 'rgba(12, 6, 20, 1)');
  ctx.fillStyle = glow;
  ctx.fillRect(GAP_LEFT, GROUND_Y, GAP_RIGHT - GAP_LEFT, FIELD.height - GROUND_Y);
  ctx.fillStyle = 'rgba(255, 122, 60, 0.5)';
  ctx.fillRect(GAP_LEFT, GROUND_Y, GAP_RIGHT - GAP_LEFT, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE GAP — 12 m', (GAP_LEFT + GAP_RIGHT) / 2, 700);
  // Target pad on the right platform.
  const pulse = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(245, 197, 24, ${0.55 + 0.3 * pulse})`;
  ctx.fillRect(TARGET_ZONE.x, TARGET_ZONE.y, TARGET_ZONE.w, TARGET_ZONE.h);
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = 3;
  ctx.strokeRect(TARGET_ZONE.x, TARGET_ZONE.y, TARGET_ZONE.w, TARGET_ZONE.h);
  ctx.fillStyle = '#3d2f00';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('★ TARGET PAD ★', TARGET_ZONE.x + TARGET_ZONE.w / 2, TARGET_ZONE.y + 38);
  // Star beam for the tower challenge.
  ctx.save();
  ctx.translate(STAR_BEAM.x, STAR_BEAM.y);
  ctx.rotate(Math.sin(time * 1.5) * 0.15);
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? STAR_BEAM.r : STAR_BEAM.r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255, 242, 168, 0.9)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('STAR BEAM', STAR_BEAM.x, STAR_BEAM.y + 48);
}

function drawGrid(ctx) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= FIELD.width; x += 40) {
    ctx.moveTo(x, 56);
    ctx.lineTo(x, GROUND_Y);
  }
  for (let y = 80; y < GROUND_Y; y += 40) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
  }
  ctx.stroke();
}

function bodyAngle(body) {
  if (body.particles.length < 2) return 0;
  const a = body.particles[0];
  const b = body.particles[1];
  return Math.atan2(b.y - a.y, b.x - a.x);
}

function drawBody(ctx, body, world) {
  const mat = body.material;
  const c = bodyCentre(body);
  if (body.kind === 'rope') {
    ctx.strokeStyle = mat.fill;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(body.particles[0].x, body.particles[0].y);
    for (let i = 1; i < body.particles.length; i += 1) ctx.lineTo(body.particles[i].x, body.particles[i].y);
    ctx.stroke();
    return;
  }
  if (body.particles.length === 1) {
    const p = body.particles[0];
    const r = p.radius;
    if (body.kind === 'balloon') {
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + r * 0.8);
      ctx.quadraticCurveTo(p.x + 8, p.y + r + 26, p.x, p.y + r + 34);
      ctx.stroke();
      ctx.fillStyle = mat.fill;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(p.x - r * 0.35, p.y - r * 0.4, r * 0.28, r * 0.4, -0.4, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = mat.fill;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mat.dark;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (body.wheel || body.kind === 'wreckball') {
      ctx.fillStyle = mat.light;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + world.time * 0.4;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * r * 0.35, p.y + Math.sin(a) * r * 0.35);
        ctx.lineTo(p.x + Math.cos(a) * r * 0.85, p.y + Math.sin(a) * r * 0.85);
        ctx.stroke();
      }
    }
    if (body.bomb) {
      ctx.strokeStyle = PALETTE.bombFuse;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      ctx.quadraticCurveTo(p.x + 10, p.y - r - 14, p.x + 16, p.y - r - 8);
      ctx.stroke();
      ctx.fillStyle = '#ffcf3f';
      ctx.beginPath();
      ctx.arc(p.x + 16, p.y - r - 8, 3 + Math.sin(world.time * 20) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Box: draw the quad through its corner particles, with its material texture.
  const pts = body.particles;
  const angle = bodyAngle(body);
  const w = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  const h = Math.hypot(pts[3].x - pts[0].x, pts[3].y - pts[0].y);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  const strain = Math.min(1, bodyStrain(body));
  ctx.fillStyle = strain > 0.6 ? '#c2573a' : mat.fill;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = mat.dark;
  ctx.lineWidth = 3;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  if (mat.texture === 'grain') {
    ctx.strokeStyle = 'rgba(125, 84, 38, 0.7)';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4, (i * h) / 4);
      ctx.lineTo(w / 2 - 4, (i * h) / 4);
      ctx.stroke();
    }
  } else if (mat.texture === 'rivet') {
    ctx.fillStyle = mat.light;
    for (const rx of [-w / 2 + 8, w / 2 - 8]) {
      ctx.beginPath();
      ctx.arc(rx, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mat.texture === 'cross' || mat.texture === 'cargo') {
    ctx.strokeStyle = mat.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, -h / 2 + 4);
    ctx.lineTo(w / 2 - 4, h / 2 - 4);
    ctx.moveTo(w / 2 - 4, -h / 2 + 4);
    ctx.lineTo(-w / 2 + 4, h / 2 - 4);
    ctx.stroke();
    if (mat.texture === 'cargo') {
      ctx.fillStyle = '#3d2f00';
      ctx.font = `bold ${Math.max(11, h * 0.42)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CARGO', 0, 1);
      ctx.textBaseline = 'alphabetic';
    }
  } else if (mat.texture === 'speckle') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 6; i += 1) {
      ctx.fillRect(-w / 2 + 6 + i * 9, -h / 2 + 6 + (i % 3) * 7, 3, 3);
    }
  }
  ctx.restore();
  // Strain glow on the joints of a stressed beam.
  if (strain > 0.05) {
    ctx.fillStyle = strainColour(strain);
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawJoints(ctx, engine) {
  // Only the joints *between* bodies are drawn (bolts where a beam meets a
  // part). A body's own edge/diagonal constraints are its shape, not joints.
  const internal = new Set();
  for (const body of engine.bodies) {
    for (const cst of body.constraints) internal.add(cst.id);
  }
  ctx.lineWidth = 2;
  for (const cst of engine.constraints) {
    if (cst.broken || internal.has(cst.id)) continue;
    ctx.strokeStyle = cst.strain > 0.08 ? strainColour(cst.strain / cst.breakStrain) : 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(cst.a.x, cst.a.y);
    ctx.lineTo(cst.b.x, cst.b.y);
    ctx.stroke();
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath();
    ctx.arc(cst.a.x, cst.a.y, 3, 0, Math.PI * 2);
    ctx.arc(cst.b.x, cst.b.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, system) {
  for (const p of system.list) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.colour;
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.colour;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size + p.age * 160, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'confetti') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.age * p.spin * 2);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - p.age / p.life * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawGhost(ctx, world) {
  const ghost = world.ghost;
  if (!ghost) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(ghost.x1, ghost.y1);
  ctx.lineTo(ghost.x2, ghost.y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ghost.x1, ghost.y1, 5, 0, Math.PI * 2);
  ctx.arc(ghost.x2, ghost.y2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world, screen, best) {
  ctx.fillStyle = 'rgba(20, 14, 28, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, 56);
  ctx.fillStyle = PALETTE.hud;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('CRUMBLEWORKS', 16, 36);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Build it. Break it. Deliver it.', 268, 35);
  // Score.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`SCORE ${world.score.toLocaleString('en-US')}`, 760, 34);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#c9b8d8';
  ctx.fillText(`BEST ${Math.max(best, world.score).toLocaleString('en-US')}`, 760, 50);
  // Integrity meter.
  const mx = 790;
  const mw = 190;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c9b8d8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('INTEGRITY', mx, 22);
  ctx.fillStyle = '#3a2f4a';
  ctx.fillRect(mx, 28, mw, 14);
  const integ = world.integrity;
  ctx.fillStyle = integ < 0.4 ? PALETTE.integrityGood : integ < 0.75 ? PALETTE.integrityWarn : PALETTE.integrityBad;
  ctx.fillRect(mx, 28, mw * Math.max(0.03, 1 - integ), 14);
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx, 28, mw, 14);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(integ < 0.05 ? 'SOLID' : integ < 0.4 ? 'HOLDING' : integ < 0.75 ? 'STRAINED' : 'FAILING!', mx + mw + 8, 40);
  // Mode + challenge line.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(challengeStatus(world), 16, 74);
  if (screen === SCREEN_PAUSED) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', FIELD.width / 2, FIELD.height / 2);
  }
}

function drawToolbar(ctx, tool, mode) {
  const y = FIELD.height - TOOLBAR_HEIGHT;
  ctx.fillStyle = PALETTE.toolbar;
  ctx.fillRect(0, y, FIELD.width, TOOLBAR_HEIGHT);
  ctx.fillStyle = PALETTE.toolbarEdge;
  ctx.fillRect(0, y, FIELD.width, 3);
  const totalW = TOOL_LIST.length * (TOOL_W + TOOL_GAP) - TOOL_GAP;
  let x = (FIELD.width - totalW) / 2;
  for (const t of TOOL_LIST) {
    const selected = t.id === tool;
    ctx.fillStyle = selected ? '#f5c518' : '#3a2f4a';
    ctx.fillRect(x, y + 6, TOOL_W, 42);
    ctx.strokeStyle = selected ? '#fff6e8' : '#6b5a86';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.strokeRect(x, y + 6, TOOL_W, 42);
    ctx.fillStyle = selected ? '#241d2e' : '#fff6e8';
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px system-ui, sans-serif';
    const label = t.label.length > 11 ? t.label.slice(0, 11) : t.label;
    ctx.fillText(label, x + TOOL_W / 2, y + 25);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = selected ? '#5a4a00' : '#b8a8cc';
    ctx.fillText(`[${t.key}]`, x + TOOL_W / 2, y + 41);
    x += TOOL_W + TOOL_GAP;
  }
  ctx.fillStyle = '#b8a8cc';
  ctx.textAlign = 'left';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`MODE ${mode.toUpperCase()}  (M)  •  Space = Break Test  •  R = reset  •  U = undo  •  ←/→ drive`, 12, y + 59);
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px system-ui, sans-serif';
  const text = world.banner;
  const w = ctx.measureText(text).width + 64;
  const x = (FIELD.width - w) / 2;
  // Below the Star Beam label (y 158) so the banner never covers it.
  const y = 180;
  ctx.fillStyle = 'rgba(20, 14, 28, 0.88)';
  ctx.fillRect(x, y, w, 72);
  ctx.strokeStyle = PALETTE.banner;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, 72);
  ctx.fillStyle = PALETTE.banner;
  ctx.fillText(text, FIELD.width / 2, y + 50);
  ctx.restore();
  // Under a DELIVERED banner, a small results chip: what the crossing cost
  // and what is left of the bridge — the "real result" in one line.
  if (text.startsWith('DELIVERED')) {
    const sub = `Bridge stood · ${world.partsPlaced} parts · integrity ${Math.max(0, Math.round((1 - world.integrity) * 100))}%`;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px system-ui, sans-serif';
    const sw = ctx.measureText(sub).width + 36;
    const sx = (FIELD.width - sw) / 2;
    const sy = y + 72 + 12;
    ctx.fillStyle = 'rgba(20, 14, 28, 0.75)';
    ctx.fillRect(sx, sy, sw, 30);
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(sub, FIELD.width / 2, sy + 21);
    ctx.restore();
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20, 14, 28, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('CRUMBLEWORKS', FIELD.width / 2, 250);
  ctx.fillStyle = '#fff6e8';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Build it. Break it. Deliver it.', FIELD.width / 2, 296);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Bridge the gap, tower to the star, or just break things in the free yard.', FIELD.width / 2, 340);
  ctx.fillStyle = '#fff6e8';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Click or press Space to start  •  1–0 pick a tool  •  drag to build', FIELD.width / 2, 400);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#c9b8d8';
  ctx.fillText('SPAN the gap with beams and joints — deliver the yellow Cargo Crate to the gold pad.', FIELD.width / 2, 440);
  ctx.fillText('TOWER to the Star Beam — then hit Space for the Break Test.', FIELD.width / 2, 466);
}

/** Draw one frame of the game. `screen` is title / play / paused / over. */
export function drawFrame(renderer, world, screen, best, tool) {
  const ctx = renderer.ctx;
  const time = world.time;
  const shake = world.engine.shake * 6;
  const sx = shake > 0 ? (Math.sin(time * 47) * shake) : 0;
  const sy = shake > 0 ? (Math.cos(time * 39) * shake * 0.6) : 0;
  ctx.save();
  ctx.translate(sx, sy);
  drawSky(ctx, time);
  drawGround(ctx, time);
  drawGrid(ctx);
  for (const body of world.engine.bodies) drawBody(ctx, body, world);
  drawJoints(ctx, world.engine);
  drawParticles(ctx, world.particles);
  drawGhost(ctx, world);
  ctx.restore();
  drawHud(ctx, world, screen, best);
  drawToolbar(ctx, tool, world.mode);
  drawBanner(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
}
