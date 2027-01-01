// The pictures. Each one is a function (p, W) → { w?, h, art, hands? } and draws into W units of width.
// Colours: a = first number, b = second number, c = result. Classes: F solid, T tint, S line.
import { n, clamp } from './util.js';

export const r1 = x => Math.round(x * 10) / 10;
export const text = (x, y, s, c = '') => `<text x="${r1(x)}" y="${r1(y)}" class="${c}">${s}</text>`;
export const rc = (x, y, w, h, c, r = 0) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}" rx="${r}" class="${c}"/>`;
export const ln = (x1, y1, x2, y2, c) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${c}"/>`;
export const dot = (x, y, r, c) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" class="${c}"/>`;
const pow = (b, e) => `${b}<tspan dy="-6" font-size="11">${n(e)}</tspan>`;
export const nice = (span, room) => { for (let k = 1; ; k *= 10) for (const m of [1, 2, 5]) if (span / (m * k) <= room) return m * k; };

// ---- number line with jumps. open: only the stops are marked, not to scale.
// drag: [{ v, c, label, min, max, set }]
export function jumps(p, W) {
  const pad = 24, y = 104, w = W - 2 * pad, hops = (p.hops || []).filter(h => h.d), stops = [p.from];
  for (const h of hops) stops.push(stops[stops.length - 1] + h.d);
  const end = stops[stops.length - 1];
  let X, V = null, art = '', ticks = [];
  if (p.open) {
    const big = Math.max(...hops.map(h => h.d)), ws = hops.map(h => Math.max(.3, h.d / big)), sum = ws.reduce((a, b) => a + b, 0) || 1;
    const at = [pad + 14]; ws.forEach((v, i) => at.push(at[i] + v / sum * (w - 28)));
    X = v => at[stops.indexOf(v)];
  } else {
    X = v => pad + (v - p.lo) / (p.hi - p.lo) * w; V = x => Math.round((x - pad) / w * (p.hi - p.lo) + p.lo);
    const big = nice(p.hi - p.lo, w / 34), small = (p.hi - p.lo) * 7 <= w ? 1 : big;
    for (let v = Math.ceil(p.lo / small) * small; v <= p.hi; v += small) ticks.push([v, v % big === 0]);
  }
  const marks = new Map();
  if (p.from !== undefined) marks.set(p.from, p.fc || 'a');
  if (hops.length) marks.set(end, p.ec || 'c');
  for (const [v, c] of p.marks || []) marks.set(v, c);
  if (p.open) for (const v of stops) if (!marks.has(v)) marks.set(v, '');
  art += ln(pad - 14, y, W - pad + 14, y, 'Sk');
  for (const [v, big] of ticks) {
    art += ln(X(v), y - (v === 0 ? 11 : big ? 7 : 4), X(v), y + (v === 0 ? 11 : big ? 7 : 4), v === 0 ? 'Sk' : 'Sl');
    if (big && ![...marks.keys()].some(m => Math.abs(X(m) - X(v)) < 24)) art += text(X(v), y + 27, n(v), 'dim');
  }
  hops.forEach((h, i) => {
    const x1 = X(stops[i]), x2 = X(stops[i + 1]), up = Math.min(62, 14 + Math.abs(x2 - x1) * .36), s = Math.sign(h.d), cls = h.c || 'b';
    art += `<path d="M${r1(x1)} ${y - 4}C${r1(x1)} ${r1(y - up * 1.33)} ${r1(x2)} ${r1(y - up * 1.33)} ${r1(x2)} ${y - 6}" class="S${cls} w3"/>`;
    art += `<path d="M${r1(x2)} ${y - 3}l${-3 - s * 3} -10l9 1z" class="F${cls}"/>`;
    if (Math.abs(x2 - x1) > 20 || hops.length < 3) art += text((x1 + x2) / 2, y - up - 7, h.t || (h.d > 0 ? '+' : '−') + n(Math.abs(h.d)), cls + ' bold');
  });
  for (const [v, c] of marks) if (X(v) !== undefined) art += dot(X(v), y, 6, 'F' + (c || 'k')) + text(X(v), y + 29, n(v), c + ' bold');
  const hands = V && (p.drag || []).map(d => ({ id: d.label, c: d.c, label: d.label, val: d.v, x: X(d.v), y, to: x => d.set(clamp(V(x), d.min, d.max)), nudge: k => d.set(clamp(d.v + k, d.min, d.max)) }));
  return { h: 146, art, hands };
}

// ---- rows × columns of unit squares; k cuts it after k columns
export function rect(p, W) {
  const L = 34, T = 32, C = p.C || p.c, R = p.R || p.r, cell = Math.min(30, (W - L - 24) / C);
  let art = '';
  for (let i = 0; i < p.r; i++) for (let j = 0; j < p.c; j++) art += rc(L + j * cell + 1, T + i * cell + 1, cell - 2, cell - 2, p.k ? (j < p.k ? 'Ta' : 'Tb') : 'Tc', 3);
  const w = p.c * cell, h = p.r * cell;
  art += text(L - 16, T + h / 2 + 5, n(p.r), 'a bold big');
  if (p.k && p.k < p.c) {
    const x = L + p.k * cell;
    art += ln(x, T - 8, x, T + h + 8, 'Sk') + text(L + p.k * cell / 2, T - 10, n(p.k), 'bold') + text((x + L + w) / 2, T - 10, n(p.c - p.k), 'bold');
    if (p.sums !== false) art += tag(L + p.k * cell / 2, T + h / 2, n(p.r * p.k), 'a') + tag((x + L + w) / 2, T + h / 2, n(p.r * (p.c - p.k)), 'b');
  } else art += text(L + w / 2, T - 10, p.ask ? '?' : n(p.c), 'b bold big');
  const hands = [];
  if (p.set) hands.push({ id: 'corner', c: 'c', label: 'Corner', val: `${p.r} by ${p.c}`, x: L + w, y: T + h, to: (x, y) => p.set(p.fix ? p.r : clamp(Math.round((y - T) / cell), 1, R), clamp(Math.round((x - L) / cell), 1, C)), nudge: (dx, dy) => p.set(p.fix ? p.r : clamp(p.r + dy, 1, R), clamp(p.c + dx, 1, C)) });
  if (p.setK) hands.push({ id: 'cut', c: 'k', label: 'Cut', val: p.k, x: L + p.k * cell, y: T + h + 14, to: x => p.setK(clamp(Math.round((x - L) / cell), 1, p.c - 1)), nudge: k => p.setK(clamp(p.k + k, 1, p.c - 1)) });
  return { w: L + (p.set ? C : p.c) * cell + 24, h: T + R * cell + (p.setK ? 42 : 20), art, hands };
}
const tag = (x, y, s, c) => { const w = 12 + s.length * 10; return rc(x - w / 2, y - 13, w, 26, 'Fg', 7) + text(x, y + 5, s, c + ' bold'); };

// ---- a × b as an area cut into tens and ones
export function area(p, W) {
  const L = 44, T = 30, w = Math.min(W - L - 10, 360), h = 170, cut = v => v >= 10 && v % 10 ? [v - v % 10, v % 10] : [v];
  const size = (parts, all, min) => { if (parts.length < 2) return [all]; const s = clamp(all * parts[1] / (parts[0] + parts[1]), min, all / 2); return [all - s, s]; };
  const rows = cut(p.a), cols = cut(p.b), hs = size(rows, rows.length > 1 ? h : 80, 44), ws = size(cols, w, 58), tint = [['Tc', 'Ta'], ['Tb', 'Tc']];
  let art = '', y = T;
  rows.forEach((a, i) => {
    let x = L;
    cols.forEach((b, j) => {
      art += rc(x + 1, y + 1, ws[j] - 2, hs[i] - 2, tint[i][j], 5) + text(x + ws[j] / 2, y + hs[i] / 2 + 5, n(a * b), 'bold');
      if (!i) art += text(x + ws[j] / 2, T - 9, n(b), 'b bold');
      x += ws[j];
    });
    art += text(L - 18, y + hs[i] / 2 + 5, n(a), 'a bold'); y += hs[i];
  });
  return { w: L + w + 10, h: y + 8, art };
}

// ---- k rows, width found in chunks (division)
export function chunks(p, W) {
  const L = 38, T = 30, w = Math.min(W - L - 12, 420), sum = p.parts.reduce((a, b) => a + b, 0), min = 44;
  let ws = p.parts.map(v => Math.max(min, v / sum * w)); const s = ws.reduce((a, b) => a + b, 0); ws = ws.map(v => v / s * w);
  let x = L, art = text(L - 17, T + 50, n(p.k), 'a bold big');
  p.parts.forEach((v, i) => { art += rc(x + 1, T, ws[i] - 2, 88, i % 2 ? 'Tb' : 'Tc', 5) + text(x + ws[i] / 2, T + 50, n(v * p.k), 'bold') + text(x + ws[i] / 2, T - 9, n(v), 'c bold'); x += ws[i]; });
  return { w: L + w + 12, h: 128, art };
}

// ---- n dots in groups of k, what is left over in b
export function groups(p, W) {
  const cols = Math.min(p.k, p.k > 8 ? 6 : 4), rows = Math.ceil(p.k / cols), gw = cols * 15 + 11, gh = rows * 15 + 11, per = Math.max(1, Math.floor((W - 12) / (gw + 8)));
  const all = Math.ceil(p.n / p.k), most = Math.ceil((p.max || p.n) / p.k);
  let art = '';
  for (let g = 0; g < all; g++) {
    const x = 6 + g % per * (gw + 8), y = 6 + Math.floor(g / per) * (gh + 8), full = (g + 1) * p.k <= p.n, have = full ? p.k : p.n % p.k;
    art += rc(x, y, gw, gh, full ? 'Tc' : 'Sb dash', 8);
    for (let i = 0; i < have; i++) art += dot(x + 13 + i % cols * 15, y + 13 + Math.floor(i / cols) * 15, 5.5, full ? 'Fc' : 'Fb');
  }
  return { w: 12 + Math.min(per, most) * (gw + 8) - 8, h: 12 + Math.ceil(most / per) * (gh + 8), art };
}

// ---- hundreds, tens, ones side by side
export function columns(p, W) {
  const w = Math.min(W - 8, 380), c = [100, 10, 1], digit = (v, u) => Math.floor(v / u) % 10 * u, cw = (w - 24) / 3, X = i => 24 + cw * (i + .5);
  let art = '';
  c.forEach((u, i) => {
    art += rc(X(i) - cw / 2 + 3, 26, cw - 6, 126, 'Ts', 8) + text(X(i), 17, ['Hundreds', 'Tens', 'Ones'][i], 'dim')
      + text(X(i), 54, n(digit(p.a, u)), 'a bold big') + text(X(i), 86, n(digit(p.b, u)), 'b bold big') + ln(X(i) - 26, 100, X(i) + 26, 100, 'Sk') + text(X(i), 130, n(digit(p.a, u) + digit(p.b, u)), 'c bold big');
  });
  art += text(10, 86, '+', 'bold big') + text(X(.5) + 0, 130, '+', 'dim bold') + text(X(1.5), 130, '+', 'dim bold');
  return { w: w + 8, h: 158, art };
}

// ---- dots for a + b × c, with or without brackets
export function order(p, W) {
  const s = 24, T = 16; let art = '', w;
  const cell = (x, y, c) => dot(x, y, 8.5, 'F' + c);
  if (p.on) {
    for (let i = 0; i < p.a + p.b; i++) for (let j = 0; j < p.c; j++) art += cell(40 + j * s, T + i * s, i < p.a ? 'a' : 'b');
    art += text(14, T + (p.a + p.b - 1) * s / 2 + 5, n(p.a + p.b), 'bold big'); w = 60 + p.c * s;
  } else {
    for (let i = 0; i < p.a; i++) art += cell(20, T + i * s, 'a');
    art += text(54, T + Math.max(p.a, p.b) * s / 2 - 6, '+', 'bold big');
    for (let i = 0; i < p.b; i++) for (let j = 0; j < p.c; j++) art += cell(88 + j * s, T + i * s, 'b');
    w = 108 + p.c * s;
  }
  return { w, h: 2 * T + 7 * s, art };
}

// ---- fraction bars. rows: [{ d, segs: [{ n, c }], label, sub, group, set }], wholes: how many units fit
export function bars(p, W) {
  const L = p.rows.some(r => r.label) ? 48 : 12, w = Math.min(W - L - 14, 560), U = w / p.wholes, H = 40, G = p.rows.some(r => r.set) ? 26 : 18;
  let art = ''; const hands = [];
  p.rows.forEach((row, i) => {
    const y = 8 + i * (H + G), u = U / row.d; let x = L;
    for (const s of row.segs) { art += rc(x, y, s.n * u, H, (s.off ? 'T' : 'F') + s.c, 0); x += s.n * u; }
    const full = row.fit ?? p.wholes;
    for (let k = 1; k < row.d * full; k++) if (k % row.d) art += ln(L + k * u, y, L + k * u, y + H, 'Sg w2');
    if (row.sub > 1) for (let k = 1; k < row.d * row.sub * full; k++) if (k % row.sub) art += ln(L + k * u / row.sub, y, L + k * u / row.sub, y + H, 'Sg dash w2');
    for (let k = 0; k < full; k++) art += rc(L + k * U, y, U, H, 'Sk', 0);
    if (row.group > 1) for (let k = 0; k + row.group <= row.d; k += row.group) art += rc(L + k * u + 3, y + 3, u * row.group - 6, H - 6, 'Sk w3', 6);
    if (row.label) art += text(L - 24, y + H / 2 + 5, row.label, (row.lc || row.segs[0]?.c || '') + ' bold');
    if (row.set) { const num = row.segs[0].n; hands.push({ id: 'end' + i, c: row.segs[0].c, label: 'Coloured pieces', val: num, x: L + num * u, y: y + H + 4, to: q => row.set(clamp(Math.round((q - L) / u), 0, row.d * p.wholes)), nudge: k => row.set(clamp(num + k, 0, row.d * p.wholes)) }); }
  });
  return { w: L + w + 14, h: 8 + p.rows.length * (H + G), art, hands };
}

// ---- a/b of c/d as a square
export function square(p, W) {
  const L = 52, T = 34, S = Math.min(W - L - 14, 210), cw = S / p.b, ch = S / p.d;
  let art = rc(L, T, cw * p.a, S, 'Ta') + rc(L, T, S, ch * p.c, 'Tb') + rc(L, T, cw * p.a, ch * p.c, 'Fc');
  for (let i = 1; i < p.b; i++) art += ln(L + i * cw, T, L + i * cw, T + S, 'Sg w2');
  for (let i = 1; i < p.d; i++) art += ln(L, T + i * ch, L + S, T + i * ch, 'Sg w2');
  art += rc(L, T, S, S, 'Sk') + text(L + cw * p.a / 2, T - 10, `${p.a}/${p.b}`, 'a bold big') + text(L - 24, T + ch * p.c / 2 + 5, `${p.c}/${p.d}`, 'b bold big');
  return { w: L + S + 14, h: T + S + 10, art };
}

// ---- how many pieces of c/d fit into a/b
export function fit(p, W) {
  const len = p.a / p.b, piece = p.c / p.d, wholes = Math.max(1, Math.ceil(len - 1e-9)), L = 12, w = Math.min(W - 24, 560), U = w / wholes, H = 40, count = len / piece;
  let art = rc(L, 8, len * U, H, 'Fa');
  for (let k = 1; k < p.b * wholes; k++) art += ln(L + k * U / p.b, 8, L + k * U / p.b, 8 + H, 'Sg w2');
  for (let k = 0; k < wholes; k++) art += rc(L + k * U, 8, U, H, 'Sk');
  for (let k = 0; k < Math.ceil(count - 1e-9); k++) {
    const x = L + k * piece * U, full = k + 1 <= count + 1e-9, pw = piece * U;
    art += rc(x + 1, 62, full ? pw - 2 : (len - k * piece) * U - 2, H, full ? 'Fb' : 'Tb', 4);
    if (pw > 16) art += full ? `<text x="${r1(x + pw / 2)}" y="87" class="on bold">${k + 1}</text>` : '';
  }
  art += ln(L + len * U, 4, L + len * U, 108, 'Sk dash');
  return { w: w + 24, h: 116, art };
}

// ---- decimals: three lines, each ten times closer. v in hundredths
export function zoom(p, W) {
  const pad = 26, w = W - 2 * pad, v = p.v, lows = [0, Math.min(9, Math.floor(v / 100)) * 100, 0], spans = [1000, 100, 10], gap = 82; let art = ''; const hands = [];
  lows[2] = lows[1] + Math.min(9, Math.floor((v - lows[1]) / 10)) * 10;
  const X = (i, q) => pad + (q - lows[i]) / spans[i] * w;
  for (let i = 0; i < 3; i++) {
    const y = 36 + i * gap, st = spans[i] / 10;
    if (i < 2) art += `<path d="M${r1(X(i, lows[i + 1]))} ${y}L${pad} ${y + gap}H${pad + w}L${r1(X(i, lows[i + 1] + spans[i + 1]))} ${y}z" class="Ts"/>`;
  }
  for (let i = 0; i < 3; i++) {
    const y = 36 + i * gap, st = spans[i] / 10;
    art += ln(pad - 8, y, pad + w + 8, y, 'Sk');
    for (let k = 0; k <= 10; k++) { const q = lows[i] + k * st; art += ln(X(i, q), y - 6, X(i, q), y + 6, 'Sl'); if (k % 5 === 0) art += text(X(i, q), y + 23, n(q / 100), 'dim'); }
    const digit = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10][i], c = 'abc'[i], unit = [100, 10, 1][i];
    hands.push({ id: 'z' + i, c, label: ['Ones', 'Tenths', 'Hundredths'][i], val: digit, x: X(i, v), y, to: x => p.set(v + (clamp(Math.floor((x - pad) / w * 10 + (i === 2 ? .5 : 0)), 0, 9) - digit) * unit), nudge: k => p.set(v + (clamp(digit + k, 0, 9) - digit) * unit) });
    art += text(clamp(X(i, v), pad + 8, pad + w - 8), y - 17, ['ones ', 'tenths ', 'hundredths '][i] + digit, c + ' bold');
  }
  return { h: 36 + 2 * gap + 34, art, hands };
}

// ---- a square of 100, n coloured
export function hundred(p, W) {
  const s = Math.min(22, (W - 16) / 10); let art = '';
  for (let i = 0; i < 100; i++) { const col = Math.floor(i / 10); art += rc(8 + col * s + 1, 8 + (i % 10) * s + 1, s - 2, s - 2, i < p.n ? (col < Math.floor(p.n / 10) ? 'Fa' : 'Fb') : 'Ts', 3); }
  return { w: 16 + 10 * s, h: 16 + 10 * s, art };
}

// ---- digits in their places; digits × 10^e
export function places(p, W) {
  const U = [1000, 100, 10, 1, .1, .01, .001], cw = Math.min(64, (W - 8) / 7), s = Math.round(p.v * 1000).toString().padStart(7, '0'), first = Math.min(3, [...s].findIndex(d => d !== '0')), last = Math.max(3, 6 - [...s].reverse().findIndex(d => d !== '0'));
  let art = '';
  U.forEach((u, i) => { const x = 4 + cw * (i + .5), on = i >= first && i <= last; art += rc(x - cw / 2 + 2, 30, cw - 4, 62, 'Ts', 7) + text(x, 20, i < 4 ? n(u) : '1/' + n(1 / u), 'dim sm') + (on ? text(x, 71, s[i], (s[i] === '0' ? 'dim' : 'a') + ' bold huge') : ''); });
  art += dot(4 + cw * 4, 80, 4.5, 'Fb');
  return { w: 8 + 7 * cw, h: 100, art };
}

// ---- rounding: where v lies between two round neighbours (all in units of 1/scale)
export function round(p, W) {
  const pad = 40, w = W - 2 * pad, y = 74, X = v => pad + (v - p.lo) / (p.hi - p.lo) * w, mid = (p.lo + p.hi) / 2, up = p.v >= mid;
  let art = rc(pad, y - 16, w / 2, 32, up ? 'Ts' : 'Tc') + rc(pad + w / 2, y - 16, w / 2, 32, up ? 'Tc' : 'Ts') + ln(pad - 10, y, pad + w + 10, y, 'Sk') + ln(X(mid), y - 20, X(mid), y + 20, 'Sl dash');
  for (const v of [p.lo, p.hi]) art += ln(X(v), y - 12, X(v), y + 12, 'Sk') + text(X(v), y + 36, n(v / p.scale), (v === (up ? p.hi : p.lo) ? 'c' : 'dim') + ' bold');
  art += text(X(mid), y + 36, n(mid / p.scale), 'dim sm') + dot(X(p.v), y, 8, 'Fa') + text(X(p.v), y - 28, n(p.v / p.scale), 'a bold big');
  return { h: 122, art };
}

// ---- percent: one bar, two scales
export function percent(p, W) {
  const L = 22, w = W - 44, y = 44, H = 46, X = q => L + q / 100 * w; let art = rc(L, y, w, H, 'Ts', 6) + rc(L, y, w * p.p / 100, H, 'Fa', 6);
  for (const q of [0, 25, 50, 75, 100]) {
    art += ln(X(q), y - 5, X(q), y, 'Sl') + ln(X(q), y + H, X(q), y + H + 5, 'Sl');
    if (Math.abs(X(q) - X(p.p)) > 38) art += text(X(q), y - 12, q + '%', 'dim sm') + text(X(q), y + H + 20, n(p.w * q / 100), 'dim sm');
  }
  art += ln(X(p.p), y - 6, X(p.p), y + H + 6, 'Sk') + text(X(p.p), y - 12, n(p.p) + '%', 'a bold big') + text(X(p.p), y + H + 23, n(p.w * p.p / 100), 'c bold big');
  const hands = p.set ? [{ id: 'p', c: 'a', label: 'Percent', val: p.p, x: X(p.p), y: y + H / 2, to: x => p.set(clamp(Math.round((x - L) / w * 20) * 5, 0, 100)), nudge: k => p.set(clamp(p.p + k * 5, 0, 100)) }] : [];
  return { h: 122, art, hands };
}

// ---- lengths under each other. rows: [{ v, c, label, base }] base: the part carried over from the row above
export function lengths(p, W) {
  const L = 12, w = W - 24, max = p.max, U = w / max, H = 34; let art = '';
  p.rows.forEach((row, i) => {
    const y = 24 + i * 64, keep = Math.min(row.base ?? row.v, row.v);
    art += text(L, y - 7, row.label, 'l sm') + rc(L, y, keep * U, H, 'F' + row.c, 4);
    if (row.base !== undefined && row.v > row.base) art += rc(L + row.base * U, y, (row.v - row.base) * U, H, 'Fb', 4);
    if (row.base !== undefined && row.v < row.base) art += rc(L + row.v * U, y + 1, (row.base - row.v) * U, H - 2, 'Sb dash', 4);
    art += `<text x="${L + 10}" y="${y + 23}" class="on bold l">${n(row.v)}</text>`;
  });
  return { h: 24 + p.rows.length * 64 - 22, art };
}

// ---- a picture kept in the ratio a : b, k times as large
export function aspect(p, W) {
  const L = 14, T = 12, most = Math.min(W - 80, 400), U = Math.min(most / (p.a * p.max), 200 / (p.b * p.max)), w = p.a * p.k * U, h = p.b * p.k * U; let art = rc(L, T, w, h, 'Tc');
  for (let i = 1; i < p.a; i++) art += ln(L + w * i / p.a, T, L + w * i / p.a, T + h, 'Sg');
  for (let i = 1; i < p.b; i++) art += ln(L, T + h * i / p.b, L + w, T + h * i / p.b, 'Sg');
  art += rc(L, T, w, h, 'Sk') + text(L + w / 2, T + h + 21, n(p.a * p.k), 'a bold big') + text(L + w + 32, T + h / 2 + 5, n(p.b * p.k), 'b bold big');
  return { w: L + p.a * p.max * U + 66, h: T + p.b * p.max * U + 34, art, hands: [{ id: 'k', c: 'c', label: 'Size', val: p.k, x: L + w, y: T + h, to: (x, y) => p.set(clamp(Math.round(((x - L) / p.a + (y - T) / p.b) / 2 / U), 1, p.max)), nudge: (dx, dy) => p.set(clamp(p.k + (dx || dy), 1, p.max)) }] };
}

// ---- two lines that stretch together: x above, x × rate below
export function pair(p, W) {
  const N = Math.max(p.a, p.x) + 1, pad = 24, w = Math.min(W, 620) - 2 * pad, X = i => pad + i / N * w, y1 = 56, y2 = 120, skip = Math.ceil(N * 30 / w); let art = text(pad - 14, 18, p.top, 'l dim sm') + text(pad - 14, 170, p.bottom, 'l dim sm') + ln(pad - 10, y1, pad + w + 10, y1, 'Sa') + ln(pad - 10, y2, pad + w + 10, y2, 'Sb');
  for (let i = 0; i <= N; i++) {
    const hot = i === p.a || i === p.x, show = hot || (i % skip === 0 && Math.abs(i - p.a) * w / N > 28 && Math.abs(i - p.x) * w / N > 28);
    art += ln(X(i), y1, X(i), y2, hot ? 'Sk dash' : 'Sl thin') + dot(X(i), y1, hot ? 6 : 3, 'Fa') + dot(X(i), y2, hot ? 6 : 3, 'Fb');
    if (show) art += text(X(i), y1 - 13, n(i), 'a' + (hot ? ' bold' : ' sm')) + (hot || i * p.b % p.a === 0 ? text(X(i), y2 + 24, n(i * p.b / p.a), (i === p.x ? 'c' : 'b') + (hot ? ' bold' : ' sm')) : '');
  }
  return { w: w + 2 * pad, h: 180, art };
}

// ---- a whole shared in a ratio
export function share(p, W) {
  const L = 10, w = W - 20, N = p.a + p.b, u = w / N, each = p.t / N; let art = '';
  for (let i = 0; i < N; i++) art += rc(L + i * u + 1, 34, u - 2, 46, i < p.a ? 'Fa' : 'Fb', 5) + `<text x="${r1(L + (i + .5) * u)}" y="62" class="on bold">${n(each)}</text>`;
  for (const [k, mid, c] of [[p.a, p.a / 2, 'a'], [p.b, p.a + p.b / 2, 'b']]) if (k) art += text(L + mid * u, 22, `${k} ${k > 1 ? 'parts' : 'part'}`, c + ' bold') + text(L + mid * u, 103, n(k * each), c + ' bold big');
  return { h: 112, art };
}
// a/d of a number: d parts of u, a of them taken
export const part = (p, W) => share({ a: p.a, b: p.d - p.a, t: p.d * p.u }, W);

// ---- a cube of n × n × n
export function cube(p, W) {
  const m = p.n, u = Math.min(104, (W - 20) / 2) / (p.max || m), ex = [u * .87, u * .5], ey = [-u * .87, u * .5], ez = [0, -u], w = (p.max || m) * u * 1.74 + 20, cx = w / 2, H = (p.max || m) * u * 2 + 16, cy = H - 8 - m * u;
  const P = (x, y, z) => [cx + x * ex[0] + y * ey[0], cy + x * ex[1] + y * ey[1] + z * ez[1]].map(r1).join(' ');
  const face = (q, c) => `<path d="M${P(...q[0])}L${P(...q[1])}L${P(...q[2])}L${P(...q[3])}z" class="${c}"/>`;
  let art = face([[0, 0, m], [m, 0, m], [m, m, m], [0, m, m]], 'Tc') + face([[0, m, 0], [m, m, 0], [m, m, m], [0, m, m]], 'Fc') + face([[m, 0, 0], [m, m, 0], [m, m, m], [m, 0, m]], 'Fc dim2');
  const l = (a, b) => `<path d="M${P(...a)}L${P(...b)}" class="Sg w2"/>`;
  for (let i = 0; i <= m; i++) art += l([i, 0, m], [i, m, m]) + l([0, i, m], [m, i, m]) + l([i, m, 0], [i, m, m]) + l([0, m, i], [m, m, i]) + l([m, i, 0], [m, i, m]) + l([m, 0, i], [m, m, i]);
  return { w, h: H, art };
}

// ---- b^lo … b^hi as columns
export function grow(p, W) {
  const N = p.hi - p.lo + 1, cw = Math.min(64, (W - 12) / N), H = 170, max = p.b ** p.hi; let art = '';
  for (let i = 0; i < N; i++) {
    const e = p.lo + i, v = p.b ** e, h = Math.max(3, v / max * (H - 30)), x = 6 + i * cw, on = e === p.e;
    art += rc(x + 3, H - h, cw - 6, h, on ? 'Fc' : 'Ta', 4) + text(x + cw / 2, H - h - 7, e < 0 ? '1/' + p.b ** -e : n(v), (on ? 'c bold' : 'dim') + ' sm') + text(x + cw / 2, H + 22, pow(p.b, e), on ? 'bold' : 'dim');
  }
  return { w: 12 + N * cw, h: H + 32, art };
}

// ---- factors as chips: m of them, times or divided by k
export function chips(p, W) {
  const most = Math.max(p.m + (p.div ? 0 : p.k), p.k, 1), cw = Math.min(40, (W - 16) / Math.max(most, p.room || 0)), s = cw - 5; let art = '';
  const chip = (x, y, c, off) => rc(x, y, s, s, off ? 'S' + c + ' dash' : 'F' + c, 7) + `<text x="${r1(x + s / 2)}" y="${r1(y + s / 2 + 5.5)}" class="${off ? 'dim' : 'on'} bold">${p.b}</text>` + (off ? ln(x + 3, y + s - 3, x + s - 3, y + 3, 'Sk') : '');
  if (p.div) {
    const gone = Math.min(p.m, p.k);
    for (let i = 0; i < p.m; i++) art += chip(8 + i * cw, 8, 'a', i < gone);
    art += ln(4, 8 + cw + 2, 8 + most * cw, 8 + cw + 2, 'Sk');
    for (let i = 0; i < p.k; i++) art += chip(8 + i * cw, 16 + cw, 'b', i < gone);
    return { w: 16 + Math.max(most, p.room || 0) * cw, h: 24 + 2 * cw, art };
  }
  for (let i = 0; i < p.m + p.k; i++) art += chip(8 + i * cw, 8, i < p.m ? 'a' : 'b');
  return { w: 16 + Math.max(most, p.room || 0) * cw, h: 16 + cw, art };
}

// ---- a square with area A: its side is the root
export function root(p, W) {
  const L = 14, T = 12, U = Math.min(W - 70, 220) / 10, s = Math.sqrt(p.A) * U, lo = Math.floor(Math.sqrt(p.A)), exact = lo * lo === p.A; let art = '';
  if (!exact) for (const k of [lo + 1, lo]) if (k && k <= 10) art += rc(L, T, k * U, k * U, 'Sl dash') + text(L + k * U - 2, T + k * U + 15, n(k), 'dim sm');
  art += rc(L, T, s, s, 'Tc') + rc(L, T, s, s, 'Sk');
  if (exact) for (let i = 1; i < lo; i++) art += ln(L + i * U, T, L + i * U, T + s, 'Sg') + ln(L, T + i * U, L + s, T + i * U, 'Sg');
  if (s > 30) art += tag(L + s / 2, T + s / 2, n(p.A), 'c');
  return { w: L + 10 * U + 50, h: T + 10 * U + 24, art, hands: p.set ? [{ id: 'A', c: 'c', label: 'Area', val: p.A, x: L + s, y: T + s, to: (x, y) => p.set(clamp(Math.round((((x - L) + (y - T)) / 2 / U) ** 2), 1, 100)), nudge: (dx, dy) => p.set(clamp(p.A + (dx || dy), 1, 100)) }] : [] };
}

// Draws a picture into a host element and keeps it fitted. draw(W) is called again on every change.
// still: a picture without handles, cut to what is drawn.
export function mount(host, draw, still) {
  host.innerHTML = '<svg class="viz"><g class="art"></g><g class="hands"></g></svg>';
  const svg = host.firstChild, art = svg.querySelector('.art'), box = svg.querySelector('.hands'), els = new Map();
  let now, scale = 1, off = 0;
  const at = e => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / scale + off, (e.clientY - b.top) / scale]; };
  function hand(id) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), get = () => now.hands.find(h => h.id === id);
    g.innerHTML = '<circle r="24" class="hit"/><circle r="11" class="knob"/>'; g.setAttribute('tabindex', '0'); g.setAttribute('role', 'slider');
    g.addEventListener('pointerdown', e => { if (e.button) return; g.setPointerCapture(e.pointerId); g.classList.add('held'); e.preventDefault(); g.focus({ preventScroll: true }); });
    g.addEventListener('pointermove', e => { if (g.hasPointerCapture(e.pointerId)) get()?.to(...at(e)); });
    const drop = () => g.classList.remove('held'); g.addEventListener('pointerup', drop); g.addEventListener('pointercancel', drop);
    g.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); const h = get(); if (!h) return; h.nudge.length > 1 ? h.nudge(...k) : h.nudge(k[0] || -k[1]); });
    box.append(g); els.set(id, g); return g;
  }
  function paint() {
    const px = host.clientWidth; if (!px) return;
    scale = px > 1000 && innerHeight > 1000 ? Math.min(2, px / 667) : px > 560 ? Math.min(1.5, px / 480) : 1; const W = px / scale; now = draw(W); now.hands = still ? [] : now.hands || [];
    const w = Math.min(now.w || W, W); off = -(W - w) / 2;
    svg.setAttribute('viewBox', `${r1(off)} 0 ${r1(W)} ${r1(now.h)}`); svg.style.height = now.h * scale + 'px'; art.innerHTML = now.art;
    if (still) { const b = art.getBBox(); svg.setAttribute('viewBox', `${r1(b.x + (b.width - W) / 2)} ${r1(b.y - 3)} ${r1(W)} ${r1(b.height + 6)}`); svg.style.height = (b.height + 6) * scale + 'px'; }
    for (const [id, g] of els) if (!now.hands.some(h => h.id === id)) { g.remove(); els.delete(id); }
    for (const h of now.hands) { const g = els.get(h.id) || hand(h.id); g.setAttribute('transform', `translate(${r1(h.x)} ${r1(h.y)})`); g.setAttribute('class', 'hand ' + h.c + (g.classList.contains('held') ? ' held' : '')); g.setAttribute('aria-label', h.label); g.setAttribute('aria-valuenow', parseFloat(h.val) || 0); g.setAttribute('aria-valuetext', String(h.val)); }
  }
  svg.addEventListener('click', e => { if (now?.tap && !e.target.closest('.hand')) now.tap(...at(e)); });
  const ro = new ResizeObserver(() => host.isConnected ? paint() : ro.disconnect()); ro.observe(host); paint();
  return paint;
}
