// The pictures of the Algebra stage. Same rules as viz.js: (p, W) → { w?, h, art, hands? }.
// Colours: a = x, b = plain numbers or the second letter, c = result.
import { n, clamp, esc } from './util.js';
import { r1, text, rc, ln, dot, nice } from './viz.js';

// Letters in italics, ^2 as a raised 2.
const lab = s => esc(s).replace(/\^2/g, '²').replace(/\$([a-z])|[A-Za-z]+/g, (w, v) => v || w.length === 1 ? `<tspan class="v">${v || w}</tspan>` : w).replace(/\^\(([^()]+)\)(.?)/g, (_, p, next) => `<tspan dy="-7" font-size=".72em">${p}</tspan>${next ? `<tspan dy="7">${next}</tspan>` : ''}`);
export const T = (x, y, s, c) => text(x, y, lab(s), c);
const brace = (x1, x2, y, s, c, up) => `<path d="M${r1(x1)} ${r1(y)}v${up ? -7 : 7}H${r1(x2)}v${up ? 7 : -7}" class="S${c}"/>` + T((x1 + x2) / 2, y + (up ? -14 : 25), s, c + ' bold big');

// ---- k pieces of length x and b single ones in one row
export function xbar(p, W) {
  const L = 16, U = (W - 32) / p.max, y = 42, H = 46, xw = p.x * U; let x = L, art = '';
  for (let i = 0; i < p.k; i++, x += xw) art += rc(x, y, xw, H, 'Fa') + (i ? ln(x, y, x, y + H, 'Sg') : '') + (xw > 9 ? T(x + xw / 2, y + 29, 'x', 'on bold big') : '');
  for (let i = 0; i < (p.b || 0); i++, x += U) art += rc(x, y, U, H, 'Fb') + ln(x, y, x, y + H, 'Sg') + (U > 11 ? T(x + U / 2, y + 28, '1', 'on bold') : '');
  art += brace(L, L + xw, y - 5, `x = ${n(p.x)}`, 'a', 1) + brace(L, x, y + H + 6, p.low || n(p.k * p.x + (p.b || 0)), 'c');
  const top = Math.floor((p.max - (p.b || 0)) / p.k);
  return { h: y + H + 42, art, hands: p.set ? [{ id: 'x', c: 'k', label: 'x', val: p.x, x: L + xw, y: y + H / 2, to: q => p.set(clamp(Math.round((q - L) / U), 1, top)), nudge: k => p.set(clamp(p.x + k, 1, top)) }] : [] };
}

// ---- x × x next to 2 × x, both in unit squares
export function twice(p, W) {
  const U = Math.min(30, (W - 62) / (2 * p.max)), L = 12, Y = 36, R = L + p.max * U + 38; let art = '';
  const grid = (x, rows, c) => { for (let i = 0; i < rows; i++) for (let j = 0; j < p.x; j++) art += rc(x + j * U + 1, Y + i * U + 1, U - 2, U - 2, c, 3); };
  grid(L, p.x, 'Fc'); grid(R, 2, 'Fa');
  art += T(L, 24, `x^2 = ${p.x * p.x}`, 'c bold big l') + T(R, 24, `2x = ${2 * p.x}`, 'a bold big l');
  return { w: R + p.max * U + 12, h: Y + p.max * U + 20, art, hands: [{ id: 'x', c: 'c', label: 'x', val: p.x, x: L + p.x * U, y: Y + p.x * U, to: (x, y) => p.set(clamp(Math.round(((x - L) + (y - Y)) / 2 / U), 1, p.max)), nudge: (dx, dy) => p.set(clamp(p.x + (dx || dy), 1, p.max)) }] };
}

// ---- a row of n squares built from matches
export function matches(p, W) {
  const s = Math.min(48, (W - 24) / p.max), L = 12, Y = 16, g = 4; let art = ln(L, Y + g, L, Y + s - g, 'Sa w5');
  for (let i = 0; i < p.n; i++) { const x = L + i * s, c = 'Sb w5' + (i % 2 ? ' pale' : ''); art += ln(x + g, Y, x + s - g, Y, c) + ln(x + g, Y + s, x + s - g, Y + s, c) + ln(x + s, Y + g, x + s, Y + s - g, c); }
  return { w: 24 + p.max * s, h: s + 32, art };
}

// ---- tiles: squares x², bars x, single ones. groups: [{ k: 'x2' | 'x' | 'y' | '1', n, off, t }], off: how many are taken away
const TILE = { x2: [52, 52, 'c', 'x^2'], x: [16, 52, 'a', 'x'], y: [16, 34, 'c', 'y'], 1: [16, 16, 'b', '1'] };
export function tiles(p, W) {
  let x = 6, y = 6, art = '', right = 0;
  for (const g of p.groups) {
    const [w, h, c, name] = TILE[g.k], tall = g.k === '1' ? 3 : 1, gw = Math.max(34, Math.ceil(g.n / tall) * (w + 2) - 2);
    if (x > 6 && x + gw > W - 6) { x = 6; y += 92; }
    const pad = (gw - (Math.ceil(g.n / tall) * (w + 2) - 2)) / 2;
    for (let i = 0; i < g.n; i++) { const tx = x + pad + Math.floor(i / tall) * (w + 2), ty = y + i % tall * 18, off = i >= g.n - (g.off || 0); art += rc(tx, ty, w, h, off ? `S${c} dash` : 'F' + c, 4) + T(tx + w / 2, ty + h / 2 + 5, name, (off ? 'dim' : 'on') + ' bold sm'); }
    art += T(x + gw / 2, y + 74, g.t, c + ' bold big'); x += gw + 20; right = Math.max(right, x - 20);
  }
  return { w: Math.min(W, right + 6), h: y + 86, art };
}

// ---- r rows of c pieces: fields of x, or of x² when both sides are measured in x
export function tilerect(p, W) {
  const c = Math.min(62, (W - 48) / (p.C || p.c)), h = p.sq ? c : 30, L = 36, Y = 28; let art = '';
  for (let j = 0; j < p.c; j++) art += T(L + (j + .5) * c, Y - 9, 'x', 'a bold big');
  for (let i = 0; i < p.r; i++) { art += T(L - 16, Y + (i + .5) * h + 6, p.sq ? 'x' : '1', (p.sq ? 'a' : 'b') + ' bold big'); for (let j = 0; j < p.c; j++) art += rc(L + j * c + 1, Y + i * h + 1, c - 2, h - 2, 'Tc', 4) + T(L + (j + .5) * c, Y + (i + .5) * h + 6, p.sq ? 'x^2' : 'x', 'bold big'); }
  return { w: L + (p.C || p.c) * c + 12, h: Y + (p.R || p.r) * h + 12, art };
}

// ---- an area cut into parts. cols, rows: [[size, label, colour]], cells: [[[text, class]]], mw × mh: the room it may take
export function parts(p, W) {
  const L = p.left || 40, Y = 32, U = Math.min((W - L - 16) / p.mw, (p.tall || 230) / p.mh), sum = (l, k) => l.slice(0, k).reduce((a, b) => a + b[0], 0) * U, w = sum(p.cols), h = sum(p.rows); let art = '';
  p.rows.forEach((r, i) => p.cols.forEach((c, j) => { const [t, cls] = p.cells[i][j], x = L + sum(p.cols, j), y = Y + sum(p.rows, i); art += rc(x + 1, y + 1, c[0] * U - 2, r[0] * U - 2, cls, 4) + (t ? T(x + c[0] * U / 2, y + r[0] * U / 2 + 6, t, 'bold big') : ''); }));
  p.cols.forEach((c, j) => art += T(L + sum(p.cols, j) + c[0] * U / 2, Y - 11, c[1], c[2] + ' bold big'));
  p.rows.forEach((r, i) => art += T(L - (p.left ? 28 : 18), Y + sum(p.rows, i) + r[0] * U / 2 + 6, r[1], r[2] + ' bold big'));
  const hx = L + p.cols[0][0] * U, set = v => p.set(clamp(v, p.lo || 1, p.hi));
  return { w: L + p.mw * U + 16, h: Y + p.mh * U + (p.set ? 30 : 14), art, hands: p.set ? [{ id: 'x', c: 'a', label: 'x', val: p.cols[0][0], x: hx, y: Y + h + 8, to: q => set(Math.round((q - L) / U)), nudge: k => set(p.cols[0][0] + k) }] : [] };
}

// ---- t − (x + b) or t − (x − b)
export function take(p, W) {
  const L = 12, U = (W - 24) / p.t, H = 42, y1 = 10, y2 = 78; let art = rc(L, y1, p.t * U, H, 'Fa', 5) + T(L + p.t * U / 2, y1 + 27, n(p.t), 'on bold big');
  const box = (from, len, cls, t, tc) => { const x = L + from * U, w = len * U; art += rc(x + 1, y2, w - 2, H, cls, 5) + T(x + w / 2, y2 + 27, t, tc + ' bold big'); };
  if (p.plus) { const left = p.t - p.x - p.b; box(0, left, 'Fc', n(left), 'on'); box(left, p.x, 'Sa dash', 'x', 'a'); box(left + p.x, p.b, 'Sb dash', n(p.b), 'b'); }
  else { const left = p.t - p.x; box(0, left, 'Fc', n(left), 'on'); box(left, p.b, 'Fb', '+' + n(p.b), 'on'); box(left + p.b, p.x - p.b, 'Sa dash', `x − ${p.b}`, 'a'); }
  return { h: y2 + H + 10, art };
}

// ---- a scale. l, r: { x: bags, n: single weights }, tilt −1 … 1 (right side down), m: the fullest it gets
export function balance(p, W) {
  const cx = W / 2, half = Math.min(W / 2 - 8, 250), y = 138, need = s => s.x * 36 + Math.ceil(s.n / 4) * 19, k = Math.min(1.25, (half - 30) / Math.max(need(p.m?.l || p.l), need(p.m?.r || p.r), 1)); let art = '';
  const side = (s, d) => { let x = cx + d * (half / 2 + 11) - need(s) * k / 2; for (let i = 0; i < s.x; i++, x += 36 * k) art += rc(x + k, y - 40 * k - 4, 34 * k, 40 * k, 'Fa', 9 * k) + T(x + 18 * k, y - 20 * k + 2, 'x', 'on bold big'); for (let i = 0; i < s.n; i++) { const bx = x + Math.floor(i / 4) * 19 * k, by = y - 4 - (i % 4 + 1) * 19 * k; art += rc(bx + 1, by + 1, 17 * k, 17 * k, 'Fb', 4) + (k > .7 ? T(bx + 9.5 * k, by + 9.5 * k + 5, '1', 'on bold sm') : ''); } };
  side(p.l, -1); side(p.r, 1);
  const a = r1((p.tilt || 0) * 6);
  art = `<g transform="rotate(${a} ${r1(cx)} ${y})">${rc(cx - half, y - 3, half * 2, 7, 'Fk', 3)}${art}</g><path d="M${r1(cx)} ${y + 5}l-20 30h40z" class="Fk"/>` + T(cx, y - 22, a > 0 ? '<' : a < 0 ? '>' : '=', 'bold huge');
  return { h: y + 44, art };
}

// ---- x → operation → … → result, and the way back. v: what stands in the boxes, dir: 'f' or 'b' shows one way only
export function chain(p, W) {
  const N = p.v.length, room = Math.min(W - 16, 620), bw = Math.min(104, room / N * .66), step = (room - bw) / (N - 1), X = i => 8 + bw / 2 + i * step, y = 92, H = 48; let art = '';
  const arc = (x1, x2, up, s, c) => { const e = up ? y - H / 2 - 5 : y + H / 2 + 5, k = up ? -36 : 36, d = Math.sign(x2 - x1); art += `<path d="M${r1(x1)} ${e}C${r1(x1)} ${e + k} ${r1(x2)} ${e + k} ${r1(x2)} ${e + (up ? -4 : 4)}" class="S${c} w3"/><path d="M${r1(x2)} ${e + (up ? 2 : -2)}l${-3 - d * 3} ${up ? -10 : 10}l9 ${up ? 1 : -1}z" class="F${c}"/>` + T((x1 + x2) / 2, up ? y - 62 : y + 75, s, c + ' bold big'); };
  for (let i = 0; i < N - 1; i++) { if (p.dir !== 'b') arc(X(i) + 8, X(i + 1) - 8, 1, p.ops[i], 'a'); if (p.dir !== 'f') arc(X(i + 1) - 8, X(i) + 8, 0, p.back[i], 'b'); }
  p.v.forEach((v, i) => art += rc(X(i) - bw / 2, y - H / 2, bw, H, i === (p.dir === 'f' ? N - 1 : 0) ? 'Tc' : 'Ts', 11) + T(X(i), y + 6, String(v), 'bold big'));
  return { w: 16 + room, h: p.dir === 'f' ? 126 : 182, art };
}

// ---- x cut into d equal pieces. segs: [{ n, c }] coloured ones, each: worth of one piece, low: worth of all coloured ones
export function pieces(p, W) {
  const L = 14, w = Math.min(W - 28, 560), u = w / p.d, y = 42, H = 48; let x = L, art = rc(L, y, w, H, 'Ts');
  for (const s of p.segs) { for (let i = 0; i < s.n; i++, x += u) art += rc(x, y, u, H, 'F' + s.c) + (p.each !== undefined && u > 20 ? T(x + u / 2, y + 30, n(p.each), 'on bold big') : ''); }
  for (let i = 1; i < p.d; i++) art += ln(L + i * u, y, L + i * u, y + H, x > L + i * u ? 'Sg' : 'Sl');
  art += rc(L, y, w, H, 'Sk') + brace(L, L + w, y - 5, p.top || 'x', 'a', 1) + brace(L, x, y + H + 6, p.low, 'c');
  return { w: w + 28, h: y + H + 42, art };
}

// ---- all numbers on one side of v. truth: for every whole number, does it fit? test: a number to try out
export function ray(p, W) {
  const pad = 28, y = p.test ? 84 : 44, w = W - 2 * pad, X = v => pad + (v - p.lo) / (p.hi - p.lo) * w, V = x => Math.round((x - pad) / w * (p.hi - p.lo) + p.lo), st = nice(p.hi - p.lo, w / 34); let art = ln(pad - 16, y, W - pad + 16, y, 'Sk'); const hands = [];
  for (let v = p.lo; v <= p.hi; v++) { const big = v % st === 0; art += ln(X(v), y - (v ? 6 : 11), X(v), y + (v ? 6 : 11), v ? 'Sl' : 'Sk'); if ((p.op && v === p.v) || (big && (!p.op || Math.abs(X(v) - X(p.v)) > 26))) art += T(X(v), y + 28, n(v), v === p.v && p.op ? 'c bold big' : 'dim'); }
  if (p.truth) for (let v = p.lo; v <= p.hi; v++) art += dot(X(v), y, 6, p.truth[v - p.lo] ? 'Fc' : 'Fl');
  if (p.op) { const right = '>≥'.includes(p.op), end = right ? W - pad + 14 : pad - 14; art += ln(X(p.v), y, end, y, 'Sc w5') + `<path d="M${r1(end + (right ? 8 : -8))} ${y}l${right ? -14 : 14} -8v16z" class="Fc"/>` + dot(X(p.v), y, 8, '≤≥'.includes(p.op) ? 'Fc' : 'open'); }
  const to = (set, lo, hi) => v => set(clamp(v, lo, hi));
  if (p.set) { const s = to(p.set, p.lo + 1, p.hi - 1); art += ln(X(p.v), y + 36, X(p.v), y + 48, 'Sc'); hands.push({ id: 'v', c: 'c', label: 'Border', val: p.v, x: X(p.v), y: y + 58, to: x => s(V(x)), nudge: k => s(p.v + k) }); }
  if (p.test) { const s = to(p.test.set, p.lo, p.hi); art += ln(X(p.test.v), y - 34, X(p.test.v), y - 9, 'Sa dash') + T(X(p.test.v), 20, `x = ${n(p.test.v)}`, 'a bold big'); hands.push({ id: 't', c: 'a', label: 'x', val: p.test.v, x: X(p.test.v), y: y - 40, to: x => s(V(x)), nudge: k => s(p.test.v + k) }); }
  return { h: y + (p.set ? 86 : 40), art, hands };
}

// ---- two numbers and, when on, their mirror images on the other side of zero
export function mirror(p, W) {
  const pad = 26, y = 104, w = W - 2 * pad, X = v => pad + (v + p.N) / (2 * p.N) * w; let art = ln(pad - 14, y, W - pad + 14, y, 'Sk') + ln(X(0), y - 14, X(0), y + 14, 'Sk') + T(X(0), y + 30, '0', 'dim');
  for (let v = -p.N; v <= p.N; v++) if (v) art += ln(X(v), y - 5, X(v), y + 5, 'Sl');
  for (const [v, c] of [[p.a, 'a'], [p.b, 'b']]) {
    if (p.on && v) { const r = Math.min(66, 12 + Math.abs(X(v) - X(0)) * .5); art += `<path d="M${r1(X(v))} ${y - 8}C${r1(X(v))} ${r1(y - 8 - r * 1.3)} ${r1(X(-v))} ${r1(y - 8 - r * 1.3)} ${r1(X(-v))} ${y - 10}" class="S${c} dash"/>`; art += dot(X(-v), y, 8, 'F' + c); }
    art += T(X(v), y + 32, n(v), p.on ? 'dim' : c + ' bold big'); if (p.on && v) art += T(X(-v), y + 32, n(-v), c + ' bold big');
  }
  const h = (v, c, label, set) => ({ id: c, c, label, val: v, x: X(v), y, to: x => set(clamp(Math.round((x - pad) / w * 2 * p.N - p.N), 1, p.N)), nudge: k => set(clamp(v + k, 1, p.N)) });
  return { h: 148, art, hands: [h(p.a, 'a', 'Blue number', p.setA), h(p.b, 'b', 'Orange number', p.setB)] };
}

// ---- coordinates. curves: [{ c: [square, x, number] or f: x → y, k: colour }], segs: [{ a: [x, y], b: [x, y], k }], pts: [{ x, y, c, t, open }]
// hands: [{ x, y, c, label, set(x, y), by }], sq: one step is as long across as up, names: x and y stand at the axes (or other texts: ['t', 'y'])
// tx: a mark every so many steps across, ux: a unit behind those numbers, low: those numbers stand below the frame, circs: [{ x, y, r, k }]; by may be [across, up]
// The path of a curve inside the frame; where it leaves the frame, the exact place is looked up.
function trace(f, [x0, x1], [y0, y1], X, Y) {
  const inside = x => { const y = f(x); return y >= y0 - 1e-9 && y <= y1 + 1e-9; }, N = 240; let d = '', was = false, px = x0;
  for (let i = 0; i <= N; i++) {
    const x = x0 + (x1 - x0) * i / N, now = inside(x);
    if (i && now !== was) { let a = was ? px : x, b = was ? x : px; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; inside(m) ? a = m : b = m; } d += `${was ? 'L' : 'M'}${r1(X(a))} ${r1(Y(f(a)))}`; }
    if (now) d += `${i ? 'L' : 'M'}${r1(X(x))} ${r1(Y(f(x)))}`; was = now; px = x;
  }
  return d;
}
export function plane(p, W) {
  const [x0, x1] = p.x, [y0, y1] = p.y, L = 34, Y0 = 12, w = Math.min(W - 48, p.wide || 420), h = p.sq ? w * (y1 - y0) / (x1 - x0) : p.h || 250, X = v => L + (v - x0) / (x1 - x0) * w, Y = v => Y0 + (y1 - v) / (y1 - y0) * h; let art = '';
  const sx = p.tx || nice(x1 - x0, w / 30), sy = nice(y1 - y0, h / 26), ax = clamp(0, y0, y1), ay = clamp(0, x0, x1);
  for (let v = Math.ceil(x0 / sx) * sx; v <= x1; v += sx) { art += ln(X(v), Y0, X(v), Y0 + h, 'Sl thin'); if (v) art += T(X(v), (p.low ? Y0 + h : Y(ax)) + 17, n(v) + (p.ux || ''), 'dim sm'); }
  for (let v = Math.ceil(y0 / sy) * sy; v <= y1; v += sy) { art += ln(L, Y(v), L + w, Y(v), 'Sl thin'); if (v) art += T(X(ay) - 7, Y(v) + 5, n(v), 'dim sm r'); }
  art += ln(L, Y(ax), L + w, Y(ax), 'Sk') + ln(X(ay), Y0, X(ay), Y0 + h, 'Sk');
  if (p.names) art += T(L + w, Y(ax) - 9, p.names[0] || 'x', 'bold r') + T(X(ay) + 9, Y0 + 11, p.names[1] || 'y', 'bold l');
  for (const q of p.circs || []) art += `<ellipse cx="${r1(X(q.x))}" cy="${r1(Y(q.y))}" rx="${r1(q.r / (x1 - x0) * w)}" ry="${r1(q.r / (y1 - y0) * h)}" class="S${q.k}"/>`;
  for (const q of p.curves || []) { const d = trace(q.f || (x => (q.c[0] * x + q.c[1]) * x + q.c[2]), p.x, p.y, X, Y); if (d) art += `<path d="${d}" class="S${q.k} w3${q.dash ? ' dash' : ''}"/>`; }
  for (const q of p.segs || []) art += ln(X(q.a[0]), Y(q.a[1]), X(q.b[0]), Y(q.b[1]), 'S' + q.k);
  for (const q of p.pts || []) art += dot(X(q.x), Y(q.y), 7, q.open ? 'open' : 'F' + q.c) + (q.t ? T(clamp(X(q.x) + (q.dx ?? 0), L + 12, L + w - 12), Y(q.y) + (q.dy ?? -16), q.t, q.c + ' bold big') : '');
  const size = (q, i) => [q.by || 1].flat()[i] ?? q.by ?? 1, step = (q, i, v) => Math.round(v / size(q, i)) * size(q, i);
  const hands = (p.hands || []).map((q, i) => ({ id: 'h' + i, c: q.c, label: q.label, val: q.val, x: X(q.x), y: Y(q.y), to: (x, y) => q.set(step(q, 0, (x - L) / w * (x1 - x0) + x0), step(q, 1, y1 - (y - Y0) / h * (y1 - y0))), nudge: (dx, dy) => q.set(q.x + dx * size(q, 0), q.y - dy * size(q, 1)) }));
  return { w: L + w + 14, h: Y0 + h + 24, art, hands };
}

// ---- equations as rows of things. rows: [{ x, y, k, t, off: { x, y }, note, res }], k: a plain number on the left side
export function clues(p, W) {
  const most = Math.max(...p.rows.map(r => (r.x || 0) + (r.y || 0) + (r.k ? 1 : 0)), p.room || 0), u = Math.min(40, (W - 92) / most), L = 30, gap = u + 16; let art = '', y = 8;
  for (const r of p.rows) {
    if (r.res) art += ln(4, y - 7, L + most * u + 62, y - 7, 'Sk'); let x = L; const m = y + u / 2 + 6;
    if (r.note) art += T(14, m, r.note, 'dim bold big');
    for (let i = 0; i < (r.x || 0); i++, x += u) { const off = i >= r.x - (r.off?.x || 0); art += rc(x + 1, y + 1, u - 3, u - 3, off ? 'Sa dash' : 'Fa', 7) + T(x + u / 2, m, 'x', (off ? 'dim' : 'on') + ' bold big'); }
    for (let i = 0; i < (r.y || 0); i++, x += u) { const off = i >= r.y - (r.off?.y || 0); art += `<circle cx="${r1(x + u / 2)}" cy="${r1(y + u / 2)}" r="${r1(u / 2 - 1.5)}" class="${off ? 'Sb dash' : 'Fb'}"/>` + T(x + u / 2, m, 'y', (off ? 'dim' : 'on') + ' bold big'); }
    if (r.k) { art += rc(x + 1, y + 1, u - 3, u - 3, 'Ts', 7) + T(x + u / 2, m, n(r.k), 'bold big'); x += u; }
    art += T(L + most * u + 12, m, '=', 'bold big') + T(L + most * u + 40, m, n(r.t), (r.res ? 'c' : '') + ' bold big'); y += gap;
  }
  return { w: L + most * u + 62, h: y, art };
}

// ---- a x-pieces and b single ones laid out in k equal rows
export function split(p, W) {
  const L = 34, u = Math.min(16, (W - L - 12) / (p.a * 2.4 + p.b)), xw = u * 2.4, H = 24, Y = 8 + (6 - p.k) / 2 * (H + 4); let art = '';
  for (let r = 0; r < p.k; r++) { const y = Y + r * (H + 4); let x = L; for (let i = 0; i < p.a / p.k; i++, x += xw) art += rc(x + 1, y, xw - 2, H, 'Fa', 4) + (xw > 15 ? T(x + xw / 2, y + 17, 'x', 'on bold') : ''); for (let i = 0; i < p.b / p.k; i++, x += u) art += rc(x + 1, y, u - 2, H, 'Fb', 3); }
  if (p.k > 1) art += T(16, Y + p.k * (H + 4) / 2 + 4, n(p.k), 'c bold big');
  return { w: L + (p.a * xw + p.b * u) / p.k + 12, h: 8 + 6 * (H + 4) + 6, art };
}

// ---- x² with a bars on the right and b bars below; the corner takes a × b single ones
export function corner(p, W) {
  const M = p.max, X = Math.min(104, W * .32), t = Math.min(21, (W - X - 52) / (M + 3)), L = 34, Y = 32, R = L + X + 3, B = Y + X + 3; let art = rc(L, Y, X, X, 'Tc', 4) + T(L + X / 2, Y + X / 2 + 6, 'x^2', 'bold big');
  for (let i = 0; i < p.a; i++) art += rc(R + i * t, Y, t - 2, X, 'Fa', 3); for (let i = 0; i < p.b; i++) art += rc(L, B + i * t, X, t - 2, 'Fa', 3);
  const spots = p.a * p.b, fits = spots === p.units; for (let i = 0; i < spots; i++) art += rc(R + i % p.a * t, B + Math.floor(i / p.a) * t, t - 2, t - 2, i < p.units ? (fits ? 'Fc' : 'Fb') : 'Sb dash', 3);
  for (let i = 0; i < p.units - spots; i++) art += rc(R + M * t + 12 + Math.floor(i / 6) * t, Y + i % 6 * t, t - 2, t - 2, 'Fb', 3);
  art += T(L + X / 2, Y - 11, 'x', 'a bold big') + T(L - 17, Y + X / 2 + 6, 'x', 'a bold big'); if (p.a) art += T(R + p.a * t / 2, Y - 11, n(p.a), 'b bold big'); if (p.b) art += T(L - 17, B + p.b * t / 2 + 5, n(p.b), 'b bold big');
  return { w: R + (M + 3) * t + 13, h: B + M * t + 8, art };
}

// ---- x² − b²: a square with a corner cut out, then the lower piece put on the right
export function lshape(p, W) {
  const L = 62, Y = 32, U = Math.min((W - L - 16) / (p.mx + p.mb), 210 / p.mx), x = p.x * U, b = p.b * U, r = x - b; let art = rc(L, Y, x, r, 'Ta', 3) + T(L + x / 2, Y - 11, 'x', 'a bold big');
  if (p.on) art += rc(L + x, Y, b, r, 'Tb', 3) + T(L + x + b / 2, Y - 11, n(p.b), 'b bold big') + T(L - 30, Y + r / 2 + 6, `x − ${p.b}`, 'bold big');
  else art += rc(L, Y + r, r, b, 'Tb', 3) + rc(L + r + 1, Y + r + 1, b - 2, b - 2, 'Sk dash', 3) + T(L + r + b / 2, Y + r + b / 2 + 6, n(p.b * p.b), 'dim bold') + T(L - 18, Y + x / 2 + 6, 'x', 'a bold big') + T(L + x + 12, Y + r + b / 2 + 6, n(p.b), 'b bold big');
  const set = v => p.set(clamp(v, p.b + 1, p.mx));
  return { w: L + (p.mx + p.mb) * U + 16, h: Y + p.mx * U + 26, art, hands: p.set ? [{ id: 'x', c: 'a', label: 'x', val: p.x, x: L + x, y: Y + r, to: q => set(Math.round((q - L) / U)), nudge: k => set(p.x + k) }] : [] };
}

// ---- all pairs of whole numbers with the product p.p; the one with the sum p.s stands out
export function pairs(p, W) {
  const list = []; for (let d = 1; d * d <= Math.abs(p.p); d++) if (p.p % d === 0) list.push(p.p > 0 ? [d, p.p / d] : [-d, -p.p / d], p.p > 0 ? [-d, -p.p / d] : [d, p.p / d]);
  const per = Math.max(2, Math.floor((Math.min(W, 560) - 4) / 92)), cols = Math.min(per, list.length), cw = 92; let art = '';
  list.forEach(([a, b], i) => { const x = 4 + i % per * cw, y = 4 + Math.floor(i / per) * 74, hit = a + b === p.s; art += rc(x, y, cw - 8, 66, hit ? 'Tc' : 'Ts', 9) + T(x + cw / 2 - 4, y + 27, `${n(a)} × ${n(b)}`, hit ? 'bold big' : 'bold') + T(x + cw / 2 - 4, y + 51, `sum ${n(a + b)}`, hit ? 'c bold big' : 'dim'); });
  return { w: cols * cw, h: Math.ceil(list.length / per) * 74 + 2, art };
}
