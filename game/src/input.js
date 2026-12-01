// input.js — keyboard and mouse mapping for Ember Orbit. One Input object per
// frame: pressed edge detection for one-shot actions, held state for steering.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = null;
    this.mouseY = null;
    this.mouseDown = false;

    const code = (e) => e.code;
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code(e))) e.preventDefault();
      if (!this.held.has(code(e))) this.pressed.add(code(e));
      this.held.add(code(e));
    });
    window.addEventListener('keyup', (e) => this.held.delete(code(e)));
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', () => { this.mouseDown = true; });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // consume one-shot: true exactly once per physical press
  tapped(...keys) {
    const hit = keys.some((k) => this.pressed.has(k));
    if (hit) keys.forEach((k) => this.pressed.delete(k));
    return hit;
  }

  isDown(...keys) { return keys.some((k) => this.held.has(k)); }

  // call at end of frame to clear unconsumed edges
  endFrame() { this.pressed.clear(); }
}
