// waves.js — escalation ladder. Each wave is a spawn budget of threat kinds;
// budgets grow and new kinds unlock as waves climb, in a readable ramp.

import { Threat, Pickup, PICKUP_KINDS } from './entities.js';

const WAVE_TABLE = [
  null, // waves are 1-based
  { drifter: 6 },
  { drifter: 9, splitter: 2 },
  { drifter: 10, hunter: 3 },
  { drifter: 8, splitter: 5, hunter: 4 },
  { drifter: 12, hunter: 6, bolt: 2 },
  { drifter: 10, splitter: 8, hunter: 6, bolt: 3 },
  { drifter: 14, hunter: 8, splitter: 8, bolt: 4 },
];

export function waveComposition(wave) {
  if (wave < WAVE_TABLE.length) return { ...WAVE_TABLE[wave] };
  // endless tail: everything, scaled up slowly
  const extra = wave - WAVE_TABLE.length + 1;
  return { drifter: 14 + extra * 2, hunter: 8 + extra, splitter: 8 + extra, bolt: 4 + extra };
}

export function spawnIntervalFor(wave) {
  return Math.max(0.35, 1.5 - wave * 0.09); // seconds between spawns
}

export class WaveDirector {
  constructor() {
    this.reset();
  }

  reset() {
    this.wave = 0;
    this.pending = [];
    this.spawnTimer = 0;
    this.betweenWaves = 1.6; // breather before wave 1
    this.banner = null; // { text, t }
  }

  startWave() {
    this.wave += 1;
    const comp = waveComposition(this.wave);
    this.pending = [];
    for (const [kind, count] of Object.entries(comp)) {
      for (let i = 0; i < count; i++) this.pending.push(kind);
    }
    // shuffle for variety while keeping the mix
    for (let i = this.pending.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.pending[i], this.pending[j]] = [this.pending[j], this.pending[i]];
    }
    this.spawnTimer = 0.4;
    this.banner = { text: `WAVE ${this.wave}`, t: 2.2 };
    return this.wave;
  }

  get waveCleared() { return this.pending.length === 0; }

  update(dt, state) {
    if (this.banner) {
      this.banner.t -= dt;
      if (this.banner.t <= 0) this.banner = null;
    }
    if (this.pending.length === 0) {
      this.betweenWaves -= dt;
      if (this.betweenWaves <= 0) {
        const finished = this.wave;
        this.betweenWaves = 2.0;
        this.nextWaveBonus = finished; // caller reads this once
        this.startWave();
        return { waveStarted: this.wave, finishedWave: finished };
      }
      return null;
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = spawnIntervalFor(this.wave) * (0.6 + Math.random() * 0.8);
      return { spawn: this.pending.pop() };
    }
    return null;
  }

  maybePickup(state) {
    // one pickup chance every few seconds, weighted, capped on board
    if (state.pickups.length >= 2) return null;
    if (Math.random() > 0.012) return null;
    const pool = state.score.lives < 3 ? ['repair', 'repair', ...PICKUP_KINDS] : PICKUP_KINDS;
    return new Pickup(pool[Math.floor(Math.random() * pool.length)]);
  }
}
