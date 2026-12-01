// game.js — the loop and the rules of Ember Orbit. State machine
// title → playing → gameover, instant restart, one physics step per frame.

import { Input } from './input.js';
import { Ship, Threat, Pickup, SHIP, normAngle } from './entities.js';
import { Score, RING_SCORE_MULT, MAX_LIVES } from './scoring.js';
import { WaveDirector } from './waves.js';
import { Particles } from './particles.js';
import { drawFrame } from './render.js';
import { initAudio, sfx, toggleMute } from './audio.js';
import { CORE_RADIUS, RING_RADII, CENTER, TAU } from './geometry.js';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);

function freshState() {
  return {
    screen: 'title', // 'title' | 'playing' | 'gameover'
    paused: false,
    time: 0,
    ship: new Ship(),
    score: new Score(),
    threats: [],
    pickups: [],
    pulses: [],
    particles: new Particles(),
    director: new WaveDirector(),
    slowT: 0,
    gameoverT: 0,
  };
}

let state = freshState();

function resetGame() {
  state = freshState();
  state.screen = 'playing';
  sfx.start();
  const first = state.director.startWave();
  announceWave(first, 0);
}

function announceWave(wave, finished) {
  state.score.wave = wave;
  const bonus = state.score.addWaveBonus(wave);
  if (finished > 0) {
    state.particles.floatText(480, 160, `WAVE ${wave} BONUS +${bonus}`);
    if (wave % 3 === 0 && state.score.lives < MAX_LIVES) {
      state.score.repair();
      state.particles.floatText(480, 190, 'CORE PATCHED +1');
    }
  }
  sfx.wave();
}

function firePulse() {
  if (!state.ship.pulse()) {
    sfx.graze();
    return;
  }
  const ship = state.ship;
  state.pulses.push({ r: ship.radius, a0: ship.angle - SHIP.pulseArc, a1: ship.angle + SHIP.pulseArc, life: 0.22 });
  sfx.pulse();
  state.particles.ring(ship.xy().x, ship.xy().y, '#7dfcff', 34);
  hitInArc();
}

function hitInArc() {
  const ship = state.ship;
  const survivors = [];
  let killed = 0;
  for (const t of state.threats) {
    const sameRing = Math.abs(t.r - ship.radius) < 26;
    const inArc = normAngle(t.angle - ship.angle) <= SHIP.pulseArc;
    if (sameRing && inArc) {
      const { x, y } = t.xy();
      const pts = state.score.addKill(t.points, ship.ring);
      state.particles.burst(x, y, '#ff9d3c', 12);
      state.particles.floatText(x, y - 14, `+${pts}`);
      sfx.kill(state.score.combo);
      killed++;
      if (t.kind === 'splitter') spawnSplitterShards(t);
    } else {
      survivors.push(t);
    }
  }
  state.threats = survivors;
  if (killed === 0) state.score.breakCombo(); // whiffed pulse breaks the chain
}

function spawnSplitterShards(parent) {
  for (const dir of [-1, 1]) {
    const shard = new Threat('bolt', state.director.wave);
    shard.angle = parent.angle + dir * 0.18;
    shard.r = parent.r;
    state.threats.push(shard);
  }
}

function applyPickup(p) {
  sfx.pickup();
  state.particles.ring(p.xy().x, p.xy().y, PICKUP_COLOR[p.kind], 40);
  if (p.kind === 'repair') { state.score.repair(); state.particles.floatText(480, 150, 'CORE +1'); }
  if (p.kind === 'overdrive') { state.ship.overdrive = 5; state.particles.floatText(480, 150, 'OVERDRIVE!'); }
  if (p.kind === 'slow') { state.slowT = 5; state.particles.floatText(480, 150, 'SLOW FIELD'); }
}

const PICKUP_COLOR = { repair: '#6dff8f', overdrive: '#ffd27d', slow: '#7db8ff' };

function coreHit(t) {
  sfx.hit();
  state.particles.kick(14);
  state.particles.burst(CENTER.x, CENTER.y, '#ff5d5d', 24, 200);
  // the breach scorches nearby threats too
  state.threats = state.threats.filter((o) => {
    if (Math.abs(o.r - t.r) < 40 && normAngle(o.angle - t.angle) < 0.6) {
      const { x, y } = o.xy();
      state.particles.burst(x, y, '#ff5d5d', 8);
      return false;
    }
    return true;
  });
  const dead = state.score.loseLife();
  if (dead) gameOver();
}

function gameOver() {
  state.screen = 'gameover';
  state.ship.dead = true;
  state.score.commitBest();
  sfx.gameover();
}

// ---- per-frame simulation ----

function update(dt) {
  state.time += dt;

  if (input.tapped('KeyM')) toggleMute();
  if (state.screen === 'title') {
    if (input.tapped('Enter', 'Space')) { initAudio(); resetGame(); }
    return;
  }
  if (state.screen === 'gameover') {
    state.gameoverT += dt;
    state.particles.update(dt);
    if (state.gameoverT > 0.5 && input.tapped('Enter', 'Space')) resetGame();
    return;
  }
  if (input.tapped('KeyP', 'Escape')) state.paused = !state.paused;
  if (state.paused) return;

  const slow = state.slowT > 0 ? 0.4 : 1;
  if (state.slowT > 0) state.slowT -= dt;

  // steering: hold to rotate, edges to switch rings
  state.ship.steer(dt, input);
  if (input.tapped('ArrowUp', 'KeyW')) { if (state.ship.switchRing(-1, RING_RADII.length)) sfx.ringSwitch(); }
  if (input.tapped('ArrowDown', 'KeyS')) { if (state.ship.switchRing(1, RING_RADII.length)) sfx.ringSwitch(); }
  if (input.tapped('Space')) firePulse();
  if (input.mouseDown) firePulse();

  // director
  const evt = state.director.update(dt, state);
  if (evt) {
    if (evt.spawn) state.threats.push(new Threat(evt.spawn, state.director.wave));
    if (evt.waveStarted) announceWave(evt.waveStarted, evt.finishedWave);
  }
  const pick = state.director.maybePickup(state);
  if (pick) state.pickups.push(pick);

  // threats
  for (const t of state.threats) {
    t.update(dt * slow, state.ship);
    if (t.reachedCore()) coreHit(t);
  }
  state.threats = state.threats.filter((t) => t.r > CORE_RADIUS - 4);

  // pickups: collect on any ring crossing (radius match)
  for (const p of state.pickups) p.update(dt * slow);
  state.pickups = state.pickups.filter((p) => {
    if (p.expired()) return false;
    for (const r of RING_RADII) {
      if (Math.abs(p.r - r) < 10 && normAngle(p.angle - state.ship.angle) < 0.25 && state.ship.ring === RING_RADII.indexOf(r)) {
        applyPickup(p);
        return false;
      }
    }
    return true;
  });

  // pulses decay
  for (const pu of state.pulses) pu.life -= dt;
  state.pulses = state.pulses.filter((pu) => pu.life > 0);

  state.particles.update(dt);
  input.endFrame();
}

function frame(ts) {
  const last = frame.last || ts;
  const dt = Math.min(0.05, (ts - last) / 1000);
  frame.last = ts;
  update(dt);
  drawFrame({ ctx, w: canvas.width, h: canvas.height }, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
