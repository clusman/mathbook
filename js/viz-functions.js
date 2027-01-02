// The pictures of the Functions stage. Same rules as viz.js: (p, W) → { w?, h, art, hands?, tap? }.
// Colours: a = what goes in (x), b = the rule or the second thing, c = what comes out.
import { n, clamp } from './util.js';
import { r1, rc, ln, dot } from './viz.js';
import { T, plane } from './viz-algebra.js';
import { circle } from './viz-trig.js';

const arrow = (x1, y1, x2, y2, c, cut = 0) => { const a = Math.atan2(y2 - y1, x2 - x1), ex = x2 - Math.cos(a) * cut, ey = y2 - Math.sin(a) * cut, p = (k, d) => `${r1(ex - Math.cos(a + d) * k)} ${r1(ey - Math.sin(a + d) * k)}`; return ln(x1, y1, ex - Math.cos(a) * 6, ey - Math.sin(a) * 6, `S${c} w3`) + `<path d="M${r1(ex)} ${r1(ey)}L${p(13, .42)}L${p(13, -.42)}z" class="F${c}"/>`; };

// ---- a machine: a number goes in, the rule works on it, a number comes out
export function machine(p, W) {
  const w = Math.min(W - 16, 460), cw = Math.min(66, w * .2), bw = w - 2 * cw - 68, y = 34, H = 74, m = y + H / 2, bx = 8 + cw + 34;
  const chip = (x, t, c) => rc(x, m - 24, cw, 48, 'T' + c, 24) + T(x + cw / 2, m + 6, t, 'bold big');
  return { w: w + 16, h: y + H + 12, art: chip(8, n(p.x), 'a') + arrow(8 + cw + 5, m, bx - 5, m, 'a') + rc(bx, y, bw, H, 'Ts', 12) + rc(bx, y, bw, H, 'Sb', 12) + T(bx + bw / 2, y - 11, 'f', 'b bold big') + T(bx + bw / 2, m + 6, p.rule, 'bold big') + arrow(bx + bw + 5, m, 8 + w - cw - 5, m, 'c') + chip(8 + w - cw, p.out, 'c') };
}

// ---- which number on the left leads to which on the right. m: [[left, right]], bad: the left number that stands out
export function arrows(p, W) {
  const w = Math.min(W - 16, 340), gap = 46, N = Math.max(p.l.length, p.r.length), h = N * gap + 46, Y = (i, k) => 42 + (h - 46) * (i + .5) / k, L = 8, cw = 58, R = L + w - cw; let art = '';
  art += T(L + cw / 2, 20, 'in', 'dim bold') + T(R + cw / 2, 20, 'out', 'dim bold');
  p.l.forEach((v, i) => art += rc(L, Y(i, p.l.length) - 18, cw, 36, i === p.bad ? 'Tb' : 'Ta', 18) + T(L + cw / 2, Y(i, p.l.length) + 6, n(v), 'bold big')); p.r.forEach((v, i) => art += rc(R, Y(i, p.r.length) - 18, cw, 36, 'Tc', 18) + T(R + cw / 2, Y(i, p.r.length) + 6, n(v), 'bold big'));
  for (const [i, j] of p.m) art += arrow(L + cw + 5, Y(i, p.l.length), R - 5, Y(j, p.r.length), i === p.bad ? 'b' : 'a');
  return { w: w + 16, h, art };
}

// ---- a table. rows: [[name, number, …], …]
export function table(p, W) {
  const cols = p.rows[0].length, cw = Math.min(62, (W - 12) / cols), H = 42; let art = '';
  p.rows.forEach((r, i) => r.forEach((v, j) => art += rc(6 + j * cw + 1, 6 + i * (H + 2), cw - 2, H, j ? 'Ts' : i ? 'Tc' : 'Ta', 7) + T(6 + (j + .5) * cw, 6 + i * (H + 2) + 27, j ? n(v) : v, 'bold big')));
  return { w: cols * cw + 12, h: p.rows.length * (H + 2) + 10, art };
}

// ---- bars over time. sets: [{ v: [numbers], c }], lab: text under the first bar; the last number of each set is written on top when `tops`
export function growth(p, W) {
  const N = p.sets[0].v.length, room = p.room || N, w = Math.min(W - 24, 520), g = w / room, H = 190, Y = 30, top = Math.max(p.top || 0, ...p.sets.flatMap(s => s.v)), k = p.sets.length, bw = Math.min(34, (g - Math.min(6, g * .2)) / k); let art = '';
  for (let i = 0; i < N; i++) { const x = 12 + i * g + (g - bw * k) / 2; p.sets.forEach((s, j) => { const h = Math.max(1.5, s.v[i] / top * H); art += rc(x + j * bw + .5, Y + H - h, bw - 1, h, 'F' + s.c + (i === N - 1 ? '' : ' pale'), 3); }); art += T(12 + (i + .5) * g, Y + H + 20, n(i), i === N - 1 ? 'bold' : 'dim'); }
  if (p.tops) { const v = p.sets[0].v[N - 1]; art += T(clamp(12 + (N - .5) * g, 40, 12 + w - 28), Y + H - v / top * H - 9, p.tops, p.sets[0].c + ' bold big'); }
  return { w: w + 24, h: Y + H + 30, art: ln(12, Y + H + .5, 12 + w, Y + H + .5, 'Sk') + art };
}

// ---- steps of the same factor, all equally wide: 1, b, b², … with k steps marked
export function ruler(p, W) {
  const pad = 30, w = Math.min(W - 2 * pad, 560), y = 74, X = i => pad + i / p.max * w; let art = ln(X(0) - 12, y, X(p.max) + 12, y, 'Sk');
  for (let i = 0; i < p.k; i++) art += `<path d="M${r1(X(i) + 2)} ${y - 9}C${r1(X(i) + 4)} ${y - 42} ${r1(X(i + 1) - 4)} ${y - 42} ${r1(X(i + 1) - 2)} ${y - 9}" class="Sa w3"/>` + T((X(i) + X(i + 1)) / 2, y - 42, `× ${p.b}`, 'a bold');
  for (let i = 0; i <= p.max; i++) art += ln(X(i), y - 7, X(i), y + 7, i <= p.k ? 'Sk' : 'Sl') + T(X(i), y + 46, n(p.b ** i), i === p.k ? 'c bold big' : 'dim sm');
  const set = k => p.set(clamp(k, 0, p.max));
  return { w: w + 2 * pad, h: y + 58, art, hands: p.set ? [{ id: 'k', c: 'c', label: 'Number', val: p.b ** p.k, x: X(p.k), y, to: x => set(Math.round((x - pad) / w * p.max)), nudge: k => set(p.k + k) }] : [] };
}

// ---- slide rule: m steps of × 2, then k more
export function slide(p, W) {
  const pad = 20, w = Math.min(W - 2 * pad, 560), u = w / p.max, X = i => pad + i * u, H = 40, y = 20; let art = '';
  const bar = (from, len, c, t) => { if (len) art += rc(X(from) + 1, y, len * u - 2, H, 'F' + c, 5) + (len * u > 40 ? T(X(from) + len * u / 2, y + 26, t, 'on bold big') : ''); };
  bar(0, p.m, 'a', n(2 ** p.m)); bar(p.m, p.k, 'b', `× ${2 ** p.k}`); const e = p.m + p.k, base = y + H + 20;
  art += ln(X(0) - 8, base, X(p.max) + 8, base, 'Sk') + ln(X(e), y + H, X(e), base, 'Sc w3');
  for (let i = 0; i <= p.max; i++) art += ln(X(i), base - 6, X(i), base + 6, 'Sk') + T(X(i), base + 27, n(2 ** i), i === e ? 'c bold big' : 'dim sm') + T(X(i), base + 49, n(i), i === e ? 'c bold' : 'dim sm');
  return { w: w + 2 * pad, h: base + 60, art };
}

// ---- the same numbers on a normal scale and on one with equal factors
export function scales(p, W) {
  const pad = 24, w = Math.min(W - 2 * pad, 600), y = 74, v = p.v, top = v[v.length - 1], X = p.log ? a => pad + Math.log(a / v[0]) / Math.log(top / v[0]) * w : a => pad + a / top * w; let art = ln(pad - 12, y, pad + w + 12, y, 'Sk'), free = -99;
  v.forEach((a, i) => { if (i) { const x1 = X(v[i - 1]), x2 = X(a), up = Math.min(46, 12 + (x2 - x1) * .5); art += `<path d="M${r1(x1)} ${y - 9}C${r1(x1)} ${r1(y - up)} ${r1(x2)} ${r1(y - up)} ${r1(x2)} ${y - 9}" class="Sb w3"/>`; if (x2 - x1 > 30) art += T((x1 + x2) / 2, y - up - (up > 30 ? 2 : 6), '× 2', 'b bold'); } });
  v.forEach((a, i) => { art += dot(X(a), y, 7, 'Fa'); const wide = n(a).length * 4.6 + 4; if (X(a) - wide > free) { art += T(X(a), y + 30, n(a), 'bold'); free = X(a) + wide; } });
  if (!p.log && X(v[0]) - pad > 14) art += T(pad, y + 30, '0', 'dim');
  return { w: w + 2 * pad, h: y + 44, art };
}

// ---- a graph as the answer: points to drag, and the line or curve that goes with them
// kind 'point' · 'line' (through two points) · 'para' (a(x − c)² + d with the top or bottom at the point) · 'circle' (the angle, in steps of by)
// 'wave' (a sine with its first top at the point; lim: how far that may go, by: steps); over: settled
export function plot(p, W) {
  const [P, Q] = p.pts, curves = [...(p.curves || [])], col = p.over || 'a', lim = p.lim || [p.x, p.y];
  if (p.kind === 'circle') return circle({ ...p, pts: [], d: P[0], arc: 1, c: col, tap: 1, set: p.over || !p.set ? undefined : d => p.set([[d, 0]]) }, W);
  if (p.kind === 'wave') curves.push({ f: x => P[1] * Math.sin(Math.PI / 2 * x / P[0]), k: col });
  if (p.kind === 'line' && P[0] !== Q[0]) { const m = (Q[1] - P[1]) / (Q[0] - P[0]); curves.push({ c: [0, m, P[1] - m * P[0]], k: col }); }
  if (p.kind === 'para') curves.push({ c: [p.a, -2 * p.a * P[0], p.a * P[0] ** 2 + P[1]], k: col });
  const pts = p.pts.map(([x, y]) => ({ x, y, c: col, by: p.by })), set = i => (x, y) => p.set(p.pts.map((q, j) => i === j ? [clamp(x, ...lim[0]), clamp(y, ...lim[1])] : q));
  const pic = plane({ ...p, curves, pts: [...(p.marks || []), ...(p.over ? pts : [])], hands: p.over || !p.set ? [] : pts.map((q, i) => ({ ...q, label: p.pts.length > 1 ? `Point ${i + 1}` : 'Point', val: `${n(q.x)}, ${n(q.y)}`, set: set(i) })) }, W);
  if (pic.hands.length) pic.tap = (x, y) => pic.hands.reduce((a, b) => Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a).to(x, y);   // a click on the grid moves the nearest point there
  return pic;
}
