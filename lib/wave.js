// The blog's current: a sine wave that arrives with harmonics on it and is clean once the reader has passed.
// Shared by the server (first paint) and the story track (every scroll frame).
export const WAVE_W = 2000;
export const WAVE_H = 72;

const ease = t => t * t * (3 - 2 * t);

/** Path of the wave when the current is `p` (0–1) of the way along: clean behind it, distorted ahead. */
export function wavePath(p = 0, n = 180) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    const t = x * Math.PI * 2 * 3.5;
    const ahead = ease(Math.min(1, Math.max(0, (x - p + 0.02) / 0.1)));   // 0 behind the current, 1 well ahead
    const noise = 0.42 * Math.sin(5 * t + 1.1) + 0.3 * Math.sin(7 * t + 2.3) + 0.16 * Math.sin(11 * t);
    const y = WAVE_H / 2 - (Math.sin(t) + noise * ahead) * WAVE_H * 0.3;
    d += (i ? 'L' : 'M') + (x * WAVE_W).toFixed(1) + ' ' + y.toFixed(1);
  }
  return d;
}
/** Height of the wave at x (0–1) for the dot to ride on */
export function waveY(x, p) {
  const t = x * Math.PI * 2 * 3.5;
  const ahead = ease(Math.min(1, Math.max(0, (x - p + 0.02) / 0.1)));
  const noise = 0.42 * Math.sin(5 * t + 1.1) + 0.3 * Math.sin(7 * t + 2.3) + 0.16 * Math.sin(11 * t);
  return WAVE_H / 2 - (Math.sin(t) + noise * ahead) * WAVE_H * 0.3;
}
