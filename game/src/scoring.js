// scoring.js — the points economy of Ember Orbit. Risk pays: kills scored on
// inner rings are worth more, and a combo chain multiplies until you miss.

export const RING_SCORE_MULT = [4, 2, 1]; // inner, middle, outer ring multiplier
export const MAX_LIVES = 5;

export class Score {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.lives = 3;
    this.wave = 0;
    this.grazes = 0;
    this.best = Number(localStorage.getItem('emberOrbitBest') || 0);
  }

  addKill(basePoints, ringIndex) {
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mult = RING_SCORE_MULT[ringIndex] * (1 + this.combo * 0.5);
    const pts = Math.round(basePoints * mult);
    this.score += pts;
    return pts;
  }

  addGraze() {
    this.grazes += 1;
    this.score += 5; // small but real reward for flying close to danger
  }

  breakCombo() { this.combo = 0; }

  addWaveBonus(wave) {
    const bonus = 100 * wave;
    this.score += bonus;
    return bonus;
  }

  loseLife() {
    this.lives -= 1;
    this.breakCombo();
    return this.lives <= 0;
  }

  repair() { this.lives = Math.min(MAX_LIVES, this.lives + 1); }

  commitBest() {
    if (this.score > this.best) {
      this.best = this.score;
      localStorage.setItem('emberOrbitBest', String(this.best));
    }
  }
}
