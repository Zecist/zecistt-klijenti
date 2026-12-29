// Dva lika iscrtana kodom. m (0..1) je veličina mišića. Svetlo dolazi iz sredine, od zalaska sunca.
const INK = '#160e1c';
const A = { // bez naočara
  skin: ['#d6946b', '#f0b88c', '#a9684a', '#74402f'], hair: ['#2a1f26', '#4c3a41', '#1a1218'], brow: '#20161b', eye: '#6d8c78', lip: '#b0605a', tache: ['#8a5743'], stub: '#ab7156', trunk: ['#c8322a', '#ff6a55', '#7e1a1f'],
};
const B = { // sa naočarama
  skin: ['#e5a482', '#fac9a5', '#bd7a5e', '#83493b'], hair: ['#76522f', '#dcb473', '#46301f'], brow: '#8c6038', eye: '#7597b0', lip: '#c56f68', stub: '#cf9268', trunk: ['#2b5bd8', '#6f9dff', '#173488'], tache: ['#b57a36', '#e2ae5e', '#7e4f22'], frame: ['#39444d', '#74858f'],
};
export const PALETTE = [INK, '#fff6e6', '#cfc6d6', '#ffc73c', ...[A, B].flatMap((q) => Object.values(q).flat())];
export const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Deo tela: tamna kontura, osnovna boja, senka na strani dalje od svetla i svetla ivica ka njemu.
function part(c, tone, draw, o = {}) {
  const { line = 4.5, sh = 5, li = 2.4 } = o;
  c.beginPath(); draw(c);
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
  c.fillStyle = tone[0]; c.fill();
  c.save(); c.clip();
  const edge = (dx, dy, col) => { c.beginPath(); c.rect(-500, -500, 1000, 1000); c.save(); c.translate(dx, dy); draw(c); c.restore(); c.fillStyle = col; c.fill('evenodd'); };
  if (sh) edge(sh, -sh * 0.7, tone[2]);
  if (li) edge(-li, li * 0.8, tone[1]);
  c.restore();
}
const blob = (pts) => (c) => { // zatvorena glatka kriva kroz tačke
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(pts[n - 1], pts[0]);
  c.moveTo(...s); pts.forEach((p, i) => c.quadraticCurveTo(...p, ...mid(p, pts[(i + 1) % n]))); c.closePath();
};
const poly = (pts) => (c) => { pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); };
const fill = (c, col, draw) => { c.beginPath(); draw(c); c.fillStyle = col; c.fill(); };
const line = (c, col, w, ...pts) => { c.beginPath(); pts.forEach((p) => p.forEach((q, i) => (i ? (q.length === 4 ? c.quadraticCurveTo(...q) : c.lineTo(...q)) : c.moveTo(...q)))); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };

function body(c, q, m, br) {
  const S = q.skin, sy = 25 - br, sw = 31 + 33 * m, dl = 10 + 19 * m, ar = 14 + 29 * m, fa = 12 + 22 * m, ch = 28 + 31 * m, ww = 23 + 9 * m, nk = 12 + 9 * m, el = sy + 72;
  const cut = m > 0.4 ? S[3] : S[2];
  const arm = (s) => {
    const x = s * (sw + 1), e = s * (sw + 5 + 12 * m), o = (k) => s * k;
    return {
      fore: blob([[e - o(fa * 0.4), el - 6], [e - o(fa * 0.56), el + 24], [e - o(fa * 0.3), el + 90], [e + o(fa * 0.3), el + 90], [e + o(fa * 0.66), el + 22], [e + o(fa * 0.42), el - 8]]),
      up: blob([[x - o(ar * 0.45), sy + 4], [x - o(ar * 0.5), sy + 40], [e - o(fa * 0.46), el + 2], [e, el + 8], [e + o(fa * 0.46), el], [e + o(ar * 0.52), sy + 44], [x + o(ar * 0.6), sy + 8]]),
      delt: blob([[s * (sw - dl * 0.95), sy - 3 - 2 * m], [s * (sw + dl * 0.1), sy - 8 - 6 * m], [s * (sw + dl * 1.05), sy - 1], [s * (sw + dl * 1.12), sy + dl * 1.1], [s * (sw + dl * 0.3), sy + dl * 1.9], [s * (sw - dl * 0.5), sy + dl * 1.1]]),
      x, e,
    };
  };
  const torso = (k) => {
    k.moveTo(-ww - 2, 230); k.quadraticCurveTo(-ww - 1, sy + 92, -ch - 5 * m, sy + 50); k.quadraticCurveTo(-ch - 14 * m, sy + 24, -sw, sy - 4);
    k.quadraticCurveTo(-nk - 10 - 6 * m, sy - 9 - 10 * m, -nk, 6 - 8 * m); k.lineTo(-nk + 2, -14); k.lineTo(nk - 2, -14); k.lineTo(nk, 6 - 8 * m); k.quadraticCurveTo(nk + 10 + 6 * m, sy - 9 - 10 * m, sw, sy - 4);
    k.quadraticCurveTo(ch + 14 * m, sy + 24, ch + 5 * m, sy + 50); k.quadraticCurveTo(ww + 1, sy + 92, ww + 2, 230); k.closePath();
  };
  const arms = [arm(-1), arm(1)], ink = (col, w, ...fs) => fs.forEach((f) => { c.beginPath(); f(c); c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'round'; c.stroke(); });
  ink(INK, 6.5, torso, ...arms.flatMap((r) => [r.fore, r.up, r.delt]));
  part(c, S, torso, { line: 0, sh: 7, li: 0 });
  // vrat, trapez, ključne kosti
  fill(c, S[2], blob([[-nk + 1, -10], [-nk, 5], [0, 14 + 3 * m], [nk, 5], [nk - 1, -10]]));
  if (m > 0.3) line(c, S[2], 2, [[-nk + 1, 8], [-6, sy - 4]], [[nk - 1, 8], [6, sy - 4]]);
  line(c, S[2], 2.2, [[-4, sy + 1], [-sw * 0.4, sy - 5, -sw * 0.74, sy - 1]], [[4, sy + 1], [sw * 0.4, sy - 5, sw * 0.74, sy - 1]]);
  // stomak
  const pb = sy + 31 + 13 * m, pw = ch * 0.96 + 3 * m;
  if (m > 0.2) {
    const w = 12 + 7 * m, st = 17 + 2 * m, wd = 0.8 + 1.4 * m;
    line(c, cut, wd, [[0, pb + 5], [0, 230]]);
    for (let i = 1; i < 6; i++) { const y = pb + 5 + i * st; line(c, cut, wd, [[-w, y - 2.5], [-w * 0.5, y + 1.5, -1, y]], [[1, y], [w * 0.5, y + 1.5, w, y - 2.5]]); if (m > 0.4) line(c, S[1], 1.2 + m * 0.6, [[-w + 3, y + 3], [-4, y + 4]], [[4, y + 4], [w - 3, y + 3]]); }
    line(c, cut, wd, [[-w - 3, pb + 10], [-w - 1, pb + 45, -w * 0.8, 230]], [[w + 3, pb + 10], [w + 1, pb + 45, w * 0.8, 230]]);
  } else {
    line(c, S[2], 1.6, [[0, pb + 16], [0, 200]]);
    for (let i = 0; i < 4; i++) line(c, S[2], 1.9, [[-21, pb + 9 + i * 8], [-14, pb + 14 + i * 8, -7, pb + 12 + i * 8]], [[21, pb + 9 + i * 8], [14, pb + 14 + i * 8, 7, pb + 12 + i * 8]]);
  }
  if (m > 0.42) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(c, cut, 1.6 + m, [[s * (ch * 0.95 + 2 * m - i * 3), pb + 10 + i * 10], [s * (ch * 0.7 - i), pb + 17 + i * 10]]);
  // grudi
  for (const s of [-1, 1]) {
    const pec = blob([[s * 0.8, sy + 5], [s * pw * 0.55, sy + 1], [s * pw * 1.04, sy + 8], [s * pw * 1.02, pb - 8], [s * pw * 0.62, pb + 6 + 3 * m], [s * 0.8, pb + 2]]);
    if (m > 0.1) part(c, S, pec, { line: 0, sh: 2.5 + 3 * m, li: 1 + 1.4 * m });
    line(c, cut, 1.5 + 1.2 * m, [[s * 1.5, pb - 1], [s * pw * 0.55, pb + 6 + 4 * m, s * pw * 0.95, pb - 9]]);
    fill(c, S[3], (k) => k.ellipse(s * pw * 0.66, pb - 8 - 2 * m, 2.6, 2, 0, 0, 7));
  }
  if (m > 0.1) line(c, cut, 1.2 + 1.2 * m, [[0, sy + 7], [0, pb]]);
  // ruke preko trupa
  arms.forEach((r, i) => {
    const s = i ? 1 : -1;
    ink(m > 0.12 ? S[3] : S[2], 3, r.fore, r.up, r.delt);
    part(c, S, r.fore, { line: 0, sh: 4 + 2 * m }); part(c, S, r.up, { line: 0, sh: 4 + 3 * m, li: 1 + 1.6 * m });
    if (m > 0.25) line(c, cut, 1.4 + m, [[r.x - s * ar * 0.1, sy + dl * 1.7], [r.e + s * ar * 0.06, sy + 50, r.e - s * ar * 0.12, el - 6]]);
    if (m > 0.35) line(c, S[2], 1.8, [[r.e - s * fa * 0.3, el + 6], [r.e, el + 9, r.e + s * fa * 0.26, el + 3]]);
    if (m > 0.66) line(c, S[2], 1.6, [[r.e + s * ar * 0.24, sy + 48], [r.e + s * ar * 0.1, sy + 60], [r.e + s * ar * 0.18, sy + 70]]); // vena
    part(c, S, r.delt, { line: 0, sh: 3 + 3 * m, li: 1.2 + 1.6 * m });
    if (m > 0.2) line(c, cut, 1.2 + m, [[s * (sw - dl * 0.5), sy + dl * 0.95], [s * (sw + dl * 0.3), sy + dl * 1.9, s * (sw + dl * 0.98), sy + dl * 1.1]]);
    if (m > 0.4) line(c, S[2], 2, [[s * (sw + dl * 0.15), sy], [s * (sw + dl * 0.02), sy + dl * 0.7, s * (sw + dl * 0.22), sy + dl * 1.3]]);
  });
}

// Glave su u jedinicama gde je brada y = 0, a vrh kose oko -63.
function headA(c, q, mood) {
  const S = q.skin, H = q.hair;
  for (const s of [-1, 1]) { part(c, S, blob([[s * 16, -34], [s * 20, -35], [s * 21, -28], [s * 18.6, -19], [s * 16, -20]]), { line: 2.6, sh: 1.2, li: 0.8 }); line(c, S[2], 1, [[s * 18.4, -31], [s * 18, -24]]); }
  const face = blob([[-17.6, -52], [-18.2, -34], [-17, -16], [-13, -6], [-6.5, 0.8], [6.5, 0.8], [13, -6], [17, -16], [18.2, -34], [17.6, -52], [9, -60], [-9, -60]]);
  part(c, S, face, { line: 3.2, sh: 3, li: 1.6 });
  c.save(); c.beginPath(); face(c); c.clip();
  // kratka brada i brkovi
  fill(c, q.stub, (k) => { k.moveTo(-19, -25); k.quadraticCurveTo(-15.4, -14, -10.5, -14.5); k.quadraticCurveTo(-10, -20.5, 0, -20.8); k.quadraticCurveTo(10, -20.5, 10.5, -14.5); k.quadraticCurveTo(15.4, -14, 19, -25); k.lineTo(19, 6); k.lineTo(-19, 6); k.closePath(); });
  fill(c, S[0], blob([[-7.5, -12], [0, -11.4], [7.5, -12], [6, -7.4], [0, -6.4], [-6, -7.4]]));
  line(c, S[3], 1.5, [[-12.5, -4.5], [-7, 0.6, 0, 0.9], [7, 0.6, 12.5, -4.5]]);
  line(c, S[3], 1.6, [[-8.6, -17.6], [-4, -19.6, 0, -18.6], [4, -19.6, 8.6, -17.6]]);
  // izbrijane strane (fade)
  fill(c, S[2], poly([[-19, -52], [-14.6, -52], [-15.6, -42], [-16.4, -35], [-19, -35]])); fill(c, S[2], poly([[19, -52], [14.6, -52], [15.6, -42], [16.4, -35], [19, -35]]));
  c.restore();
  // kosa: kratka, sa kratkim šiškama
  part(c, H, (k) => { k.moveTo(-18.4, -44); k.quadraticCurveTo(-20, -58, -11, -63); k.quadraticCurveTo(0, -67.5, 11, -63); k.quadraticCurveTo(20, -58, 18.4, -44); k.lineTo(15.6, -49); k.lineTo(13.4, -53); k.lineTo(10.6, -51.4); k.lineTo(8, -54); k.lineTo(4.6, -52.6); k.lineTo(1.6, -55); k.lineTo(-2.6, -53.6); k.lineTo(-6, -55); k.lineTo(-10, -52.8); k.lineTo(-13.6, -52); k.lineTo(-15.8, -48); k.closePath(); }, { line: 3.2, sh: 2, li: 1.4 });
  line(c, H[1], 1.3, [[-8, -61], [-5, -58]], [[-1, -63], [2, -59]], [[6, -62], [9, -58]], [[-13, -58], [-10.6, -56]]);
  // obrve: guste i tamne
  const up = mood ? -1.4 : 0;
  for (const s of [-1, 1]) fill(c, q.brow, poly([[s * 3.8, -41 - up], [s * 5, -43.4 - up * 0.6], [s * 10, -44.2 + up * 0.4], [s * 16, -39.6 + up], [s * 15.2, -38.4 + up], [s * 9.6, -41], [s * 4.6, -39.6 - up]]));
  fill(c, q.tache[0], blob([[-9.4, -17], [-7, -21.4], [0, -20.4], [7, -21.4], [9.4, -17], [6, -18.4], [0, -17.6], [-6, -18.4]]));
  eyes(c, q, -34.4, 8.7, 3.7, 1.9, true);
  fill(c, S[2], poly([[-3, -37], [-1.6, -37], [-3, -27], [-6, -23], [-5.4, -26]]));
  nose(c, q, -23.2, 5.6);
  mouth(c, q, -14.6, 7, mood);
  fill(c, S[3], (k) => k.rect(1.8, -49.4, 1.5, 1.5)); fill(c, S[3], (k) => k.rect(-10.4, -22.2, 1.4, 1.4)); // mladeži
}
function headB(c, q, mood) {
  const S = q.skin, H = q.hair;
  for (const s of [-1, 1]) part(c, S, blob([[s * 15.4, -33], [s * 19.4, -33], [s * 19.8, -27], [s * 17.6, -19], [s * 15.4, -20]]), { line: 2.6, sh: 1.2, li: 0.8 });
  const face = blob([[-17, -52], [-17.6, -34], [-16.4, -15], [-12, -4], [-5.6, 0.8], [5.6, 0.8], [12, -4], [16.4, -15], [17.6, -34], [17, -52], [9, -58], [-9, -58]]);
  part(c, S, face, { line: 3.2, sh: 3, li: 1.6 });
  c.save(); c.beginPath(); face(c); c.clip();
  fill(c, q.stub, (k) => { k.moveTo(-19, -14); k.quadraticCurveTo(-12, -7, -8, -6); k.quadraticCurveTo(0, -4, 8, -6); k.quadraticCurveTo(12, -7, 19, -14); k.lineTo(19, 6); k.lineTo(-19, 6); k.closePath(); });
  fill(c, H[2], poly([[-19, -56], [-13.6, -56], [-14.6, -45], [-15.6, -35], [-19, -35]])); fill(c, H[2], poly([[19, -56], [13.6, -56], [14.6, -45], [15.6, -35], [19, -35]]));
  c.restore();
  line(c, S[2], 1.1, [[-8, -47], [0, -48.4, 8, -47]], [[-6.6, -44.6], [0, -45.8, 6.6, -44.6]]); // bore na čelu
  // kosa: podignuta, sa svetlim vrhovima
  part(c, H, poly([[-17.8, -43], [-18.8, -53], [-16.4, -59], [-15, -65], [-11.6, -63.4], [-10.4, -69.4], [-6.4, -66.4], [-3.4, -72], [0.4, -67.4], [4.6, -71.4], [6.8, -66.6], [11.4, -69], [12.4, -63.6], [16.6, -64], [17, -58], [19.4, -53], [17.8, -43], [15, -51.4], [9.6, -54], [0, -55.4], [-9.6, -54], [-15, -51.4]]), { line: 3.2, sh: 2, li: 0 });
  line(c, H[1], 1.8, [[-13.4, -61.6], [-11.4, -56.6]], [[-9.4, -66], [-7.4, -58.4]], [[-3.4, -68.6], [-2, -59]], [[3.8, -68], [2.8, -59]], [[10, -65.4], [7.6, -58]]);
  line(c, H[2], 1.3, [[-5.6, -63], [-4.6, -57]], [[0.6, -64], [0.6, -57.4]], [[7, -63], [5.4, -57]], [[13.4, -60.4], [11, -56]]);
  const up = mood ? -1.2 : 0;
  for (const s of [-1, 1]) fill(c, q.brow, poly([[s * 3.8, -38.6 - up], [s * 5.4, -41 - up * 0.6], [s * 11, -42 + up * 0.4], [s * 15.4, -38.8 + up], [s * 14.6, -37.6 + up], [s * 10, -39.6], [s * 4.6, -37.4 - up]]));
  eyes(c, q, -30.6, 8.6, 3.3, 2.5, false);
  nose(c, q, -20.6, 4.8);
  // naočare
  for (const s of [-1, 1]) {
    c.beginPath(); c.ellipse(s * 8.8, -30.2, 6.7, 5.9, 0, 0, 7); c.lineWidth = 2.5; c.strokeStyle = q.frame[0]; c.stroke();
    line(c, q.frame[0], 2.6, [[s * 14.6, -33.6], [s * 18, -34]]);
    line(c, q.frame[1], 1, [[s * 8.8 - 4.4, -35], [s * 8.8, -36.2, s * 8.8 + 4.4, -35]]);
    line(c, '#fff6e6', 1, [[s * 8.8 + 2.4, -27.2], [s * 8.8 + 4, -29]]);
  }
  line(c, q.frame[0], 2.5, [[-2.6, -31.4], [0, -33.6, 2.6, -31.4]]);
  mouth(c, q, -11.6, 6, mood);
  // brkovi
  part(c, q.tache, blob([[0, -18.4], [5, -18.6], [9.4, -15], [11, -10.4], [8.4, -11], [4, -12.8], [0, -12.6], [-4, -12.8], [-8.4, -11], [-11, -10.4], [-9.4, -15], [-5, -18.6]]), { line: 1.6, sh: 1.2, li: 1 });
  line(c, q.tache[1], 1, [[-5, -16.4], [-7.4, -13.4]], [[-1.6, -16.8], [-2.4, -13.8]], [[1.6, -16.8], [2.4, -13.8]], [[5, -16.4], [7.4, -13.4]]);
}
function eyes(c, q, y, x, rx, ry, lid) {
  for (const s of [-1, 1]) {
    if (lid) fill(c, q.skin[2], (k) => k.ellipse(s * x, y - 0.6, rx + 1.4, ry + 1.7, 0, 0, 7));
    fill(c, '#fff6e6', (k) => k.ellipse(s * x, y, rx, ry, 0, 0, 7));
    fill(c, q.eye, (k) => k.rect(s * x + 0.6 - 1.7, y - ry, 3.4, ry * 2 - 0.3)); fill(c, INK, (k) => k.rect(s * x + 0.6 - 0.8, y - 1.3, 1.7, 2.1));
    line(c, INK, 1.4, [[s * x - rx - 0.3, y - 0.4], [s * x, y - ry * 1.65, s * x + rx + 0.3, y - 0.4]]);
  }
}
function nose(c, q, y, w) {
  const S = q.skin;
  fill(c, S[1], poly([[-0.4, y - 13], [1.8, y - 13], [2.8, y - 3], [0.6, y - 1.6]]));
  line(c, S[2], 1.5, [[-w, y - 1.4], [-w + 0.8, y + 1.4, -1.8, y + 1]]); line(c, S[3], 1.5, [[-2.8, y + 1.5], [0, y + 2.4, 2.8, y + 1.5]]); line(c, S[2], 1.4, [[w, y - 1.4], [w - 0.8, y + 1.4, 2.6, y + 1.2]]);
}
function mouth(c, q, y, w, mood) {
  fill(c, q.lip, blob([[-w, y], [-w * 0.4, y - 1.4], [w * 0.4, y - 1.4], [w, y], [w * 0.45, y + 2.6], [-w * 0.45, y + 2.6]]));
  line(c, INK, 1.4, mood ? [[-w, y - 1.2], [0, y + 2.4, w, y - 1.6]] : [[-w, y + 0.2], [0, y - 0.4, w, y]]);
}

export class Hero {
  constructor(id, dir) { this.id = id; this.dir = dir; this.m = 0; this.to = 0; this.pop = 0; this.seen = false; }
  // now: vreme u ms; x je sredina lika, y mesto brade, k veličina
  draw(c, x, y, k, now, dt) {
    this.m += (this.to - this.m) * (CALM || !this.seen ? 1 : 1 - Math.exp(-dt / 380)); this.seen = true;
    const q = this.id === 1 ? A : B, happy = now < this.pop, wave = happy && !CALM ? Math.sin((this.pop - now) / 90) * 0.02 + 0.03 : 0;
    const br = CALM || this.still ? 0 : Math.sin(now / 620 + this.id * 1.7) * 1.1;
    c.save(); c.translate(x, y); c.scale(this.dir * k * (1 + wave), k * (1 + wave));
    body(c, q, this.m, br);
    c.save(); c.translate(0, -br * 0.6 + 2); c.scale(1.36, 1.36); (this.id === 1 ? headA : headB)(c, q, happy); c.restore();
    c.restore();
  }
}
