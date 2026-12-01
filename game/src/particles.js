// particles.js — short-lived visual feedback: kill bursts, pulse rings,
// core damage shake and floating score text. All cosmetic, all pooled.

export class Particles {
  constructor() {
    this.sparks = [];
    this.rings = [];
    this.texts = [];
    this.shake = 0;
  }

  clear() {
    this.sparks.length = 0;
    this.rings.length = 0;
    this.texts.length = 0;
    this.shake = 0;
  }

  burst(x, y, color, n = 10, speed = 130) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.3, color, size: 2 + Math.random() * 2 });
    }
  }

  ring(x, y, color, maxR = 70) {
    this.rings.push({ x, y, r: 6, maxR, life: 0.35, color });
  }

  floatText(x, y, text, color = '#ffd27d') {
    this.texts.push({ x, y, text, color, life: 0.9 });
  }

  kick(amount) { this.shake = Math.max(this.shake, amount); }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 30);
    for (const s of this.sparks) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vx *= 0.92; s.vy *= 0.92;
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const r of this.rings) { r.r += (r.maxR - r.r) * 10 * dt; r.life -= dt; }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const t of this.texts) { t.y -= 26 * dt; t.life -= dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }
}
