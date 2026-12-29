// Scena u malom broju tačkica: zalazak sunca, planine i ring. Sve se crta kodom.
import { PALETTE } from './hero.js';
const hex = (h) => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const SKY = ['#15112b', '#211942', '#35245c', '#553272', '#824176', '#b85464', '#e57646', '#ffa94b'].map(hex);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((x) => (x + 0.5) / 16);
const rand = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const noise = (x, seed) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return rand(i + seed * 57) * (1 - s) + rand(i + 1 + seed * 57) * s; };

export function backdrop(W, H, g) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), im = c.createImageData(W, H), hor = g * 0.9;
  const set = (x, y, q) => { const i = (y * W + x) * 4; im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255; };
  const sx = W / 2, sy = hor * 0.66, sr = W * 0.085, sun = [hex('#ffe9a3'), hex('#ffcb57')];
  const far = hex('#3d2650'), farLit = hex('#8d4560'), near = hex('#1d1530'), nearLit = hex('#5a3150');
  const ridge = (x, seed, step) => 0.55 * noise(x / step, seed) + 0.3 * noise(x / step * 2.3, seed + 1) + 0.15 * noise(x / 3, seed + 2);
  for (let x = 0; x < W; x++) {
    const side = Math.abs(x - sx) / sx;
    const f = hor - W * (0.1 + 0.26 * ridge(x, 3, W * 0.13) * (0.5 + side)), n = hor - W * (0.02 + 0.2 * ridge(x, 9, W * 0.09) * side);
    for (let y = 0; y < Math.min(H, g); y++) {
      if (y >= n) { set(x, y, y < n + 1.5 ? nearLit : near); continue; }
      if (y >= f) { set(x, y, y < f + 1.5 ? farLit : far); continue; }
      const d = Math.hypot(x - sx, y - sy);
      if (d < sr) { set(x, y, d < sr * 0.72 ? sun[0] : sun[1]); continue; }
      let t = Math.min(1, y / (hor * 0.82)) * (SKY.length - 1.2);
      t += Math.max(0, 1 - d / (sr * 3.4)) * 1.6;
      const cl = noise(x / 19 + y / 9, Math.floor(y / 3) % 97 + 20) * 0.6 + noise(x / 7, Math.floor(y / 2) % 89 + 140) * 0.4;
      if (cl > 0.6) t += y < hor * 0.35 ? 1.1 : -1.5;
      const i = Math.floor(t), q = SKY[Math.max(0, Math.min(SKY.length - 1, i + (t - i > BAYER[(y % 4) * 4 + (x % 4)] ? 1 : 0)))];
      set(x, y, q);
    }
    const top = hex('#d9813f'), lip = hex('#6b3a3a'), s1 = hex('#2b2038'), s2 = hex('#1a1326');
    for (let y = Math.floor(g); y < H; y++) {
      const r = y - Math.floor(g), row = Math.floor((r - 3) / 7);
      set(x, y, r < 1 ? top : r < 3 ? lip : (r - 3) % 7 === 6 || (x + (row % 2) * 9) % 18 === 0 ? s2 : s1);
    }
  }
  c.putImageData(im, 0, 0);
  return cv;
}

// Svodi crtež na malu paletu, bez poluprovidnih ivica: zato deluje kao stara igrica.
const PAL = PALETTE.map(hex), LUT = new Int16Array(32768).fill(-1);
export function pixelate(ctx, W, H) {
  const im = ctx.getImageData(0, 0, W, H), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 130) { d[i + 3] = 0; continue; }
    const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
    let p = LUT[k];
    if (p < 0) {
      let best = 1e9;
      PAL.forEach((q, j) => { const e = (q[0] - d[i]) ** 2 * 0.9 + (q[1] - d[i + 1]) ** 2 * 1.5 + (q[2] - d[i + 2]) ** 2 * 0.7; if (e < best) { best = e; p = j; } });
      LUT[k] = p;
    }
    d[i] = PAL[p][0]; d[i + 1] = PAL[p][1]; d[i + 2] = PAL[p][2]; d[i + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
}
