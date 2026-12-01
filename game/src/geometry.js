// geometry.js — the fixed board geometry of Ember Orbit and small angle math.

export const TAU = Math.PI * 2;
export const CORE_RADIUS = 34;
export const RIM_RADIUS = 272;
export const RING_RADII = [96, 164, 232]; // inner, middle, outer track
export const BOARD_W = 960;
export const BOARD_H = 600;
export const CENTER = { x: 480, y: 300 };

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}

export function angleLerpBetween(a, b, width) {
  // shortest signed distance from a to b, absolute
  let d = b - a;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return Math.abs(d);
}
