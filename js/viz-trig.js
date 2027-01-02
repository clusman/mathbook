// The pictures of the Trigonometry stage. Same rules as viz.js: (p, W) → { w?, h, art, hands?, tap? }. Angles are in degrees.
// Colours: a = across (cosine), c = up (sine), b = the angle.
import { n } from './util.js';
import { r1, ln, dot, rc } from './viz.js';
import { T } from './viz-algebra.js';

const RAD = Math.PI / 180, cos = d => Math.cos(d * RAD), sin = d => Math.sin(d * RAD);
const path = (P, c, close) => `<path d="M${P.map(q => r1(q[0]) + ' ' + r1(q[1])).join('L')}${close ? 'z' : ''}" class="${c}"/>`;
// The way from angle a to b around (x, y); grow: how much it winds outwards with every full turn.
const sweep = (x, y, r, a, b, grow = 0) => { const N = Math.max(2, Math.ceil(Math.abs(b - a) / 5)); return Array.from({ length: N + 1 }, (_, i) => { const d = a + (b - a) * i / N, q = r + grow * Math.abs(d - a) / 360; return [x + q * cos(d), y - q * sin(d)]; }); };

// ---- a circle with the angle d. arc: the turn is drawn in the middle (lab: its text), legs: across and up with their names,
// rim: the way along the edge, pieces: so many radii along the edge, ticks: marks every so many degrees, deg / one: texts at the axes,
// pts: [{ d, c, t }] more points, flat / tall: a line at this height / place; set(d), by: the point can be moved, tap: also by clicking
export function circle(p, W) {
  const R = Math.min((W - 88) / 2, p.R || 112), x = R + 44, y = R + 32, d = p.d || 0, at = (k, r = R) => [x + r * cos(k), y - r * sin(k)], [px, py] = at(d); let art = '';
  art += ln(x - R - 14, y, x + R + 14, y, 'Sl') + ln(x, y - R - 14, x, y + R + 14, 'Sl');
  if (p.arc && d) { const P = sweep(x, y, 26, 0, d, 9), [ex, ey] = P[P.length - 1], s = Math.sign(d), r = 26 + 9 * Math.abs(d) / 360, tip = k => [x + (r + k) * cos(d - s * 20), y - (r + k) * sin(d - s * 20)]; if (Math.abs(d) <= 360) art += path([[x, y], ...P], 'Tb', 1); art += path(P, 'Sb w3') + (Math.abs(d) > 30 ? path([[ex, ey], tip(6), tip(-6)], 'Fb', 1) : ''); }
  art += dot(x, y, r1(R), 'Sk'); if (p.ticks) for (let k = 0; k < 360; k += p.ticks) { const big = k % 90 === 0; art += ln(...at(k, R - (big ? 9 : 5)), ...at(k, R + (big ? 5 : 0)), 'Sk' + (big ? '' : ' w2')); }
  if (p.rim) art += path(sweep(x, y, R, 0, d), 'Sc w5');
  for (let i = 0; i < (p.pieces || 0); i++) { const k = 180 / Math.PI, [tx, ty] = at((i + 1) * k, R + 17); art += path(sweep(x, y, R, i * k, (i + 1) * k), `S${i % 2 ? 'b' : 'c'} w5`) + ln(x, y, ...at((i + 1) * k), 'Sl dash') + T(tx, ty + 6, n(i + 1), (i % 2 ? 'b' : 'c') + ' bold big'); }
  const axis = p.deg ? ['0°', '90°', '180°', '270°'] : p.one ? ['1', '1', '−1', '−1'] : null; if (axis) [[R + 11, -7, 'l'], [7, -R - 11, 'l'], [-R - 11, -7, 'r'], [7, R + 19, 'l']].forEach(([dx, dy, a], i) => { if (!(p.pts || []).some(q => { const [tx, ty] = at(q.d, R + 22); return q.t && Math.abs(tx - x - dx) < 34 && Math.abs(ty + 5 - y - dy) < 17; })) art += T(x + dx, y + dy, axis[i], 'dim sm ' + a); });       // no room next to the text of a point: leave it out
  if (p.flat !== undefined) art += ln(x - R - 14, y - p.flat * R, x + R + 14, y - p.flat * R, 'Sb w3'); if (p.tall !== undefined) art += ln(x + p.tall * R, y - R - 14, x + p.tall * R, y + R + 14, 'Sb w3');
  for (const q of p.pts || []) { const [qx, qy] = at(q.d), [ox, oy] = at(q.d, R + 22), right = qx >= x, [tx, ty, an] = p.tall !== undefined ? [qx + (right ? 12 : -12), qy, right ? ' l' : ' r'] : p.flat !== undefined ? [qx, qy <= y ? qy - 17 : qy + 20, ''] : [ox, oy, '']; art += ln(x, y, qx, qy, `S${q.c} ${q.dash ? 'dash' : 'w3'}`) + (q.leg ? ln(qx, y, qx, qy, 'Sc dash') : '') + dot(qx, qy, 7, 'F' + q.c) + (q.t ? T(tx, ty + 5, q.t, (q.c === 'l' ? 'dim' : q.c) + ' bold' + an) : ''); }
  if (p.d !== undefined) {
    const side = (px >= x ? 1 : -1) * (Math.abs(px - x) > .6 * R ? -1 : 1);                    // the text of the height: inside where there is room, or else outside
    if (p.legs) { art += ln(x, y, px, y, 'Sa w5') + ln(px, y, px, py, 'Sc w5'); if (p.legs !== 1) art += (Math.abs(px - x) > 38 ? T((x + px) / 2, y + (py <= y ? 20 : -10), p.legs[0], 'a bold') : '') + (Math.abs(py - y) > 30 ? T(px + side * 9, (y + py) / 2 + 5, p.legs[1], 'c bold ' + (side > 0 ? 'l' : 'r')) : ''); }
    art += ln(x, y, px, py, 'Sk w3'); if (!p.set) art += dot(px, py, 7, 'F' + (p.c || 'k'));
    if (p.lab) { const k = Math.abs(d) < 50 ? -Math.sign(d || 1) * 24 : Math.sign(d) * Math.min(Math.abs(d), 360) / 2, [tx, ty] = at(k, 48 + 9 * Math.abs(d) / 360); art += T(tx, ty + 5, p.lab, 'b bold'); }
  }
  const by = p.by || 1, set = k => p.set(((Math.round(k / by) * by) % 360 + 360) % 360), to = (X, Y) => set(Math.atan2(y - Y, X - x) / RAD);
  return { w: 2 * R + 88, h: 2 * R + 64, art, hands: p.set ? [{ id: 'p', c: p.c || 'k', label: 'Angle', val: d, x: px, y: py, to, nudge: k => set(d + k * by) }] : [], tap: p.set && p.tap ? to : undefined };
}

// ---- a triangle from its corners P = [[x, y], …], y upwards. side: texts for 1–2, 2–3 and 3–1, sk: their colours ('l' is pale);
// corner: texts at the corners, ck: colours, arc: [corners with an arc], sq: the corner with the right angle, tall: the height from corner 3, or its name;
// room: [[x from, to], [y from, to]] keeps the size the same while the values change
export function shape(p, W) {
  const side = p.side || [], corner = p.corner || [], sk = p.sk || ['k', 'k', 'k'], ck = p.ck || ['b', 'b', 'b'], wide = t => String(t).length * 10 + 4, unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const [[x0, x1], [y0, y1]] = p.room || [0, 1].map(i => [Math.min(...P(i)), Math.max(...P(i))]); function P(i) { return p.P.map(q => q[i]); }
  const layout = u => {
    const Q = p.P.map(([x, y]) => [x * u, -y * u]), m = [0, 1].map(i => (Q[0][i] + Q[1][i] + Q[2][i]) / 3), L = [];
    const put = (x, y, [ox, oy], far, t, c) => {                                 // a text that would lie on another one moves further out
      const a = ox > .45 ? 'l' : ox < -.45 ? 'r' : '', X = x + ox * far, Y = y + oy * far + 6, w = wide(t), l = a === 'l' ? X : a === 'r' ? X - w : X - w / 2;
      if (far < 60 && L.some(q => q.l < l + w + 2 && q.r > l - 2 && Math.abs(q.y - Y) < 21)) return put(x, y, [ox, oy], far + 3, t, c);
      L.push({ x: X, y: Y, t, c: `${c} bold big ${a}`, l, r: l + w }); };
    side.forEach((t, i) => { if (!t) return; const a = Q[i], b = Q[(i + 1) % 3], o = Q[(i + 2) % 3], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; let v = unit(b[1] - a[1], a[0] - b[0]); if (v[0] * (o[0] - mx) + v[1] * (o[1] - my) > 0) v = [-v[0], -v[1]]; put(mx, my, v, 15, t, sk[i] === 'l' ? 'dim' : sk[i]); });
    if (p.tall?.length) put(Q[2][0], (Q[2][1] + Q[0][1]) / 2, [Q[2][0] < Q[0][0] ? -1 : 1, 0], 9, p.tall, '');
    corner.forEach((t, i) => { if (t) put(...Q[i], unit(Q[i][0] - m[0], Q[i][1] - m[1]), 15, t, ck[i]); });
    const l = Math.min(x0 * u, ...L.map(q => q.l)), r = Math.max(x1 * u, ...L.map(q => q.r)), t = Math.min(-y1 * u, ...L.map(q => q.y - 16)), b = Math.max(-y0 * u, ...L.map(q => q.y + 6)); return { Q, L, l, r, t, b };
  };
  let u = Math.min((Math.min(W, p.wide || 440) - 12) / (x1 - x0), (p.high || 190) / (y1 - y0)), g = layout(u); for (let i = 0; i < 60 && g.r - g.l > W - 12; i++) g = layout(u *= .95);
  const ox = 6 - g.l, oy = 6 - g.t, Q = g.Q.map(([x, y]) => [x + ox, y + oy]), to = (i, j) => unit(Q[j][0] - Q[i][0], Q[j][1] - Q[i][1]), deg = ([x, y]) => Math.atan2(-y, x) / RAD; let art = path(Q, 'Ts', 1);
  for (const i of p.arc || []) { const a = deg(to(i, (i + 1) % 3)); let b = deg(to(i, (i + 2) % 3)); while (b - a > 180) b -= 360; while (b - a < -180) b += 360; const P = sweep(...Q[i], 24, a, b); art += path([Q[i], ...P], 'T' + ck[i], 1) + path(P, `S${ck[i]} w3`); }
  if (p.tall) { const [a, b, c] = Q; art += ln(c[0], c[1], c[0], a[1], 'Sk w3 dash') + (c[0] < a[0] || c[0] > b[0] ? ln(c[0] < a[0] ? a[0] : b[0], a[1], c[0], a[1], 'Sl dash') : ''); }
  if (p.sq !== undefined) { const c = Q[p.sq], e = to(p.sq, (p.sq + 1) % 3), f = to(p.sq, (p.sq + 2) % 3); art += path([[c[0] + e[0] * 13, c[1] + e[1] * 13], [c[0] + (e[0] + f[0]) * 13, c[1] + (e[1] + f[1]) * 13], [c[0] + f[0] * 13, c[1] + f[1] * 13]], 'Sk w2'); }
  Q.forEach((a, i) => { const b = Q[(i + 1) % 3]; art += ln(...a, ...b, `S${sk[i]} w5`); }); for (const q of g.L) art += T(q.x + ox, q.y + oy, q.t, q.c);
  return { w: g.r - g.l + 12, h: g.b - g.t + 12, art };
}
// Right angle at the lower right corner: x across, y up; texts lx, ly, lr (long side), ang (at the left), top. flip: mirrored.
export const tri = ({ x, y, lx, ly, lr, ang, top, flip, ...p }, W) => shape({ P: [[0, 0], [flip ? -x : x, 0], [flip ? -x : x, y]], side: [lx, ly, lr], sk: ['a', 'c', 'k'], corner: [ang, '', top], arc: [ang && 0, top && 2].filter(v => typeof v === 'number'), sq: 1, ...p }, W);
// Two sides a and b with the angle C between them at the lower left: b lies flat. Texts la, lb, lc, lA, lB, lC.
export const anytri = ({ a, b, C, la, lb, lc, lA, lB, lC, ...p }, W) => shape({ P: [[0, 0], [b, 0], [a * cos(C), a * sin(C)]], side: [lb, lc, la], sk: ['a', 'k', 'c'], corner: [lC, lA, lB], arc: [lC && 0, lA && 1, lB && 2].filter(v => typeof v === 'number'), ...p }, W);

// ---- Pythagoras: a square on each side of a right triangle, legs a (flat) and b (up)
export function squares(p, W) {
  const room = p.room || 5, u = Math.min((W - 16) / (3 * room), 19), X = v => 8 + (v + room) * u, Y = v => 8 + (2 * room - v) * u, { a, b } = p; let art = '';
  const quad = (P, c) => path(P.map(([x, y]) => [X(x), Y(y)]), 'T' + c, 1) + path(P.map(([x, y]) => [X(x), Y(y)]), 'S' + c, 1);
  art += quad([[0, 0], [a, 0], [a, -a], [0, -a]], 'a') + quad([[0, 0], [0, b], [-b, b], [-b, 0]], 'c') + quad([[a, 0], [0, b], [b, a + b], [a + b, a]], 'b');
  for (let i = 1; i < a; i++) art += ln(X(i), Y(0), X(i), Y(-a), 'Sa w2 pale') + ln(X(0), Y(-i), X(a), Y(-i), 'Sa w2 pale'); for (let i = 1; i < b; i++) art += ln(X(-i), Y(0), X(-i), Y(b), 'Sc w2 pale') + ln(X(0), Y(i), X(-b), Y(i), 'Sc w2 pale');
  const mark = (x, y, t, c) => dot(X(x), Y(y), 15, 'Fg') + T(X(x), Y(y) + 6, n(t), c + ' bold big');
  art += path([[0, 0], [a, 0], [0, b]].map(([x, y]) => [X(x), Y(y)]), 'Ts', 1) + path([[0, 0], [a, 0], [0, b]].map(([x, y]) => [X(x), Y(y)]), 'Sk', 1) + mark(a / 2, -a / 2, a * a, 'a') + mark(-b / 2, b / 2, b * b, 'c') + mark((a + b) / 2, (a + b) / 2, a * a + b * b, 'b');
  return { w: 3 * room * u + 16, h: 3 * room * u + 16, art };
}
// The same large square twice: four equal triangles leave free two small squares (m = 0) or one tilted one (m = 1).
export function shuffle(p, W) {
  const { a, b } = p, S = a + b, w = Math.min(W - 24, 250), u = w / S, at = ([x, y]) => [12 + x * u, 12 + y * u], tri = P => path(P.map(at), 'Ta', 1) + path(P.map(at), 'Sa', 1), box = (P, c) => path(P.map(at), 'T' + c, 1) + path(P.map(at), 'S' + c, 1); let art = '';
  const num = (x, y, t, c) => T(12 + x * u, 12 + y * u + 7, t, c + ' bold big');
  art += p.m ? box([[a, 0], [S, a], [b, S], [0, b]], 'b') + [[[0, 0], [a, 0], [0, b]], [[S, 0], [S, a], [a, 0]], [[S, S], [b, S], [S, a]], [[0, S], [0, b], [b, S]]].map(tri).join('') + num(S / 2, S / 2, 'c^2', 'b')
    : box([[0, 0], [a, 0], [a, a], [0, a]], 'c') + box([[a, a], [S, a], [S, S], [a, S]], 'c') + [[[a, 0], [S, 0], [a, a]], [[S, 0], [S, a], [a, a]], [[0, a], [a, a], [0, S]], [[a, a], [a, S], [0, S]]].map(tri).join('') + num(a / 2, a / 2, '$a^2', 'c') + num(a + b / 2, a + b / 2, 'b^2', 'c');
  return { w: w + 24, h: w + 24, art };
}

// ---- a triangle with the angles A, B at the bottom, and its three corners side by side on a line
export function corners(p, W) {
  const C = 180 - p.A - p.B, h1 = sin(p.A) * sin(p.B) / sin(p.A + p.B), u = Math.min(W - 120, 260, 130 / h1), x = h1 / Math.tan(p.A * RAD), top = shape({ P: [[0, 0], [1, 0], [x, h1]], corner: [`${p.A}°`, `${p.B}°`, `${C}°`], ck: ['a', 'b', 'c'], arc: [0, 1, 2], wide: u + 12, high: 130 }, W);
  const r = 46, w = Math.max(top.w, 2 * r + 90), cx = w / 2, y = 190 + r + 24; let art = `<g transform="translate(${r1((w - top.w) / 2)} ${r1(Math.max(0, 176 - top.h))})">${top.art}</g>`, a = 180;
  for (const [v, c] of [[p.A, 'a'], [C, 'c'], [p.B, 'b']]) { const P = sweep(cx, y, r, a, a - v); art += path([[cx, y], ...P], 'T' + c, 1) + path([[cx, y], ...P], 'S' + c, 1) + T(cx + (r + 19) * cos(a - v / 2), y - (r + 15) * sin(a - v / 2) + 5, `${v}°`, c + ' bold'); a -= v; }
  return { w, h: y + 14, art: art + ln(cx - r - 40, y, cx + r + 40, y, 'Sk w3') };
}

// ---- a point on a circle, and the wave its height draws while the angle grows to d (up to max)
export function unroll(p, W) {
  const w = Math.min(W, 660), R = Math.min(64, w * .165), x = R + 10, y = R + 16, x0 = 2 * R + 34, x1 = w - 14, max = p.max || 720, X = k => x0 + k / max * (x1 - x0), wave = (from, to) => Array.from({ length: 91 }, (_, i) => { const k = from + (to - from) * i / 90; return [X(k), y - R * sin(k)]; }), px = x + R * cos(p.d), py = y - R * sin(p.d); let art = '';
  art += dot(x, y, r1(R), 'Sk') + ln(x - R, y, x + R, y, 'Sl') + ln(x0, y, x1, y, 'Sk') + ln(x0, y - R, x0, y + R, 'Sk') + path(wave(0, max), 'Sl dash') + (p.d ? path(wave(0, p.d), 'Sc w3') : '');
  for (let k = 180; k <= max; k += 180) art += ln(X(k), y - 5, X(k), y + 5, 'Sk') + (k % 360 ? '' : T(X(k) - (k === max ? 4 : 0), y + R + 20, `${k}°`, 'dim sm'));
  art += ln(px, py, X(p.d), py, 'Sb dash') + ln(x, y, px, py, 'Sk w3') + ln(px, y, px, py, 'Sc w5') + dot(px, py, 7, 'Fc') + dot(X(p.d), py, 7, 'Fc');
  return { w, h: y + R + 30, art };
}
