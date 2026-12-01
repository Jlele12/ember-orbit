// render.js — every pixel of Ember Orbit is drawn here with canvas 2D:
// the board, the HUD (score top, lives and wave in the corners), the ship,
// threats, pickups and the title / game-over overlays.

import { RING_RADII, CORE_RADIUS, RIM_RADIUS, CENTER, TAU } from './geometry.js';
import { SHIP } from './entities.js';

const HUD_FONT = 'bold 22px monospace';
const BIG_FONT = 'bold 64px monospace';
const MID_FONT = 'bold 28px monospace';

export function drawFrame(g, state) {
  const { ctx, w, h } = g;
  ctx.save();
  if (state.particles.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.particles.shake, (Math.random() - 0.5) * state.particles.shake);
  }
  drawBoard(ctx);
  if (state.screen === 'title') { drawTitle(ctx, state); ctx.restore(); return; }
  drawThreats(ctx, state);
  drawPickups(ctx, state);
  drawPulses(ctx, state);
  if (!state.ship.dead) drawShip(ctx, state.ship);
  drawCore(ctx, state);
  drawParticles(ctx, state.particles);
  drawHud(ctx, state);
  if (state.screen === 'gameover') drawGameOver(ctx, state);
  if (state.paused) drawPaused(ctx);
  ctx.restore();
}

function drawBoard(ctx) {
  ctx.fillStyle = '#0b0714';
  ctx.fillRect(0, 0, 960, 600);
  // orbit rings
  for (const r of RING_RADII) {
    ctx.strokeStyle = 'rgba(90, 70, 160, 0.5)';
    ctx.lineWidth = r === RING_RADII[0] ? 2 : 1.2;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, r, 0, TAU);
    ctx.stroke();
  }
  // rim
  ctx.strokeStyle = 'rgba(255, 120, 60, 0.35)';
  ctx.setLineDash([6, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, RIM_RADIUS, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCore(ctx, state) {
  const pulse = 1 + Math.sin(state.time * 5) * 0.05;
  const grad = ctx.createRadialGradient(CENTER.x, CENTER.y, 4, CENTER.x, CENTER.y, CORE_RADIUS * pulse);
  grad.addColorStop(0, '#ffe9b0');
  grad.addColorStop(0.6, '#ff9d3c');
  grad.addColorStop(1, '#8a2c14');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, CORE_RADIUS * pulse, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#ffd27d';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawShip(ctx, ship) {
  const { x, y } = ship.xy();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  // ship body: a forward-pointing ember dart
  ctx.fillStyle = '#7dfcff';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, 9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -9);
  ctx.closePath();
  ctx.fill();
  if (ship.overdrive > 0) {
    ctx.strokeStyle = 'rgba(255, 210, 125, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

const THREAT_COLORS = { drifter: '#ff5d5d', hunter: '#ff8adf', splitter: '#ffb35d', bolt: '#f4ff5d' };
const THREAT_SHAPES = { drifter: 4, hunter: 3, splitter: 5, bolt: 3 };

function drawThreats(ctx, state) {
  for (const t of state.threats) {
    const { x, y } = t.xy();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t.spin);
    ctx.fillStyle = THREAT_COLORS[t.kind];
    const sides = THREAT_SHAPES[t.kind];
    const size = t.kind === 'bolt' ? 9 : 12;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU;
      const px = Math.cos(a) * size, py = Math.sin(a) * size;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

const PICKUP_STYLE = { repair: '#6dff8f', overdrive: '#ffd27d', slow: '#7db8ff' };
const PICKUP_GLYPH = { repair: '+', overdrive: '»', slow: '◆' };

function drawPickups(ctx, state) {
  for (const p of state.pickups) {
    const { x, y } = p.xy();
    ctx.globalAlpha = p.life < 3 ? 0.4 + 0.6 * Math.abs(Math.sin(state.time * 8)) : 1;
    ctx.fillStyle = PICKUP_STYLE[p.kind];
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0b0714';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(PICKUP_GLYPH[p.kind], x, y + 1);
    ctx.globalAlpha = 1;
  }
}

function drawPulses(ctx, state) {
  for (const p of state.pulses) {
    ctx.strokeStyle = `rgba(125, 252, 255, ${p.life / 0.22})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, p.r, p.a0, p.a1);
    ctx.stroke();
  }
}

function drawParticles(ctx, parts) {
  for (const s of parts.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / 0.7);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
  }
  for (const r of parts.rings) {
    ctx.globalAlpha = Math.max(0, r.life / 0.35);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, TAU);
    ctx.stroke();
  }
  ctx.font = MID_FONT;
  ctx.textAlign = 'center';
  for (const t of parts.texts) {
    ctx.globalAlpha = Math.max(0, t.life / 0.9);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD: score top-center, lives corner, wave number beside it ----

function drawHud(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = HUD_FONT;
  ctx.fillText(String(state.score.score).padStart(6, '0'), 480, 38);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ff9d3c';
  ctx.font = 'bold 20px monospace';
  for (let i = 0; i < state.score.lives; i++) {
    ctx.beginPath();
    ctx.arc(24 + i * 26, 32, 8, 0, TAU);
    ctx.fill();
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7dfcff';
  ctx.fillText(`WAVE ${state.score.wave}`, 936, 38);

  if (state.score.combo > 1) {
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`COMBO x${state.score.combo}`, 936, 62);
  }
  if (state.slowT > 0) {
    ctx.fillStyle = '#7db8ff';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SLOW FIELD', 24, 60);
  }
}

function centerText(ctx, lines) {
  ctx.textAlign = 'center';
  lines.forEach(([text, font, color, y]) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, 480, y);
  });
}

function drawTitle(ctx, state) {
  centerText(ctx, [
    ['EMBER ORBIT', BIG_FONT, '#ff9d3c', 210],
    ['defend the core, ride the rings', '16px monospace', '#9f8fd0', 250],
    [`best ${String(state.score.best).padStart(6, '0')}`, MID_FONT, '#7dfcff', 330],
    ['← → steer   ↑ ↓ change ring   SPACE / click pulse', '16px monospace', '#fff3d6', 400],
    ['inner rings score up to 4x — risk pays', '16px monospace', '#ffd27d', 430],
    ['PRESS ENTER TO LAUNCH', MID_FONT, '#ff5d5d', 500],
  ]);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(11, 7, 20, 0.78)';
  ctx.fillRect(0, 0, 960, 600);
  centerText(ctx, [
    ['GAME OVER', BIG_FONT, '#ff5d5d', 220],
    [`final score ${state.score.score}`, MID_FONT, '#fff3d6', 290],
    [`reached wave ${state.score.wave}  ·  best combo x${state.score.bestCombo}`, '18px monospace', '#9f8fd0', 325],
    [`best ${Math.max(state.score.best, state.score.score)}`, '18px monospace', '#7dfcff', 355],
    ['ENTER: restart instantly', MID_FONT, '#ffd27d', 450],
  ]);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(11, 7, 20, 0.6)';
  ctx.fillRect(0, 0, 960, 600);
  centerText(ctx, [['PAUSED', MID_FONT, '#fff3d6', 300]]);
}
