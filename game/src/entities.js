// entities.js — the ship, the threats it hunts and the pickups it races for.
// Coordinates are polar (angle + ring) converted to screen space by render.js.

import { RING_RADII, CORE_RADIUS, RIM_RADIUS, TAU } from './geometry.js';

export const SHIP = { angularSpeed: 2.6, pulseArc: 0.9, pulseCooldown: 0.55 };

export class Ship {
  constructor() {
    this.ring = 1; // 0 inner, 1 middle, 2 outer
    this.angle = -Math.PI / 2;
    this.cooldown = 0;
    this.overdrive = 0; // seconds of zero-cooldown pulses left
    this.dead = false;
  }

  get radius() { return RING_RADII[this.ring]; }

  xy() {
    return { x: 480 + Math.cos(this.angle) * this.radius, y: 300 + Math.sin(this.angle) * this.radius };
  }

  steer(dt, input) {
    if (input.isDown('ArrowLeft', 'KeyA')) this.angle -= SHIP.angularSpeed * dt;
    if (input.isDown('ArrowRight', 'KeyD')) this.angle += SHIP.angularSpeed * dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.overdrive > 0) { this.overdrive -= dt; this.cooldown = 0; }
  }

  canPulse() { return this.cooldown <= 0; }

  pulse() {
    if (!this.canPulse()) return false;
    this.cooldown = SHIP.pulseCooldown;
    return true;
  }

  switchRing(dir, ringCount) {
    const next = Math.min(ringCount - 1, Math.max(0, this.ring + dir));
    if (next !== this.ring) { this.ring = next; return true; }
    return false;
  }
}

let threatId = 0;

// A threat spawns at the rim and spirals toward the core. kind changes its
// motion and worth; drift = 0 straight dive, > 0 curling, hunter steers at ship.
export class Threat {
  constructor(kind, wave) {
    this.id = ++threatId;
    this.kind = kind;
    this.angle = Math.random() * TAU;
    this.r = RIM_RADIUS;
    this.speed = { drifter: 34, hunter: 26, splitter: 30, bolt: 58 }[kind] * (1 + wave * 0.045);
    this.drift = { drifter: 0.25, hunter: -0.5, splitter: 0.4, bolt: 0 }[kind] * (Math.random() < 0.5 ? 1 : -1);
    this.points = { drifter: 40, hunter: 70, splitter: 50, bolt: 90 }[kind];
    this.spin = Math.random() * TAU;
  }

  update(dt, ship) {
    if (this.kind === 'hunter') {
      const d = normAngle(ship.angle - this.angle);
      this.angle += Math.sign(d) * Math.min(Math.abs(d), 0.7 * dt);
    } else {
      this.angle += this.drift * dt;
    }
    this.r -= this.speed * dt;
    this.spin += 2.5 * dt;
  }

  xy() {
    return { x: 480 + Math.cos(this.angle) * this.r, y: 300 + Math.sin(this.angle) * this.r };
  }

  reachedCore() { return this.r <= CORE_RADIUS + 10; }
}

export function normAngle(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

export const PICKUP_KINDS = ['repair', 'overdrive', 'slow'];
let pickupId = 0;

export class Pickup {
  constructor(kind) {
    this.id = ++pickupId;
    this.kind = kind;
    this.angle = Math.random() * TAU;
    this.r = RIM_RADIUS;
    this.speed = 22;
    this.life = 14; // fades if ignored
  }

  update(dt) {
    this.r -= this.speed * dt;
    this.life -= dt;
    this.angle += 0.3 * dt;
  }

  xy() {
    return { x: 480 + Math.cos(this.angle) * this.r, y: 300 + Math.sin(this.angle) * this.r };
  }

  expired() { return this.life <= 0 || this.r <= CORE_RADIUS; }
}
