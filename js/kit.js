// What every stage uses to write its topics: pictures by name, controls, small text helpers.
import { n, R } from './util.js';
import * as pics from './pics.js';

export const V = Object.fromEntries(Object.entries(pics).map(([k, f]) => [k, p => W => f(p, W)]));   // V.name(values) → picture waiting for its width

export const num = (k, label, min, max, by = 1) => ({ type: 'num', k, label, min, max, by });
export const seg = (k, opts) => ({ type: 'seg', k, opts });
export const btn = (label, act, off) => ({ type: 'btn', label, act, off });       // label may be a function of the values; off(values) greys it out
export const range = (k, label, min, max, by = 1, show) => ({ type: 'range', k, label, min, max, by, show });
export const s_ = (k, one, many = one + 's') => `${n(k)} ${k === 1 ? one : many}`;

// tx([3, 'x'], [-2]) → "3x − 2"
export const tx = (...list) => list.filter(t => t[0]).map(([k, v = ''], i) => (k < 0 ? (i ? ' − ' : '−') : i ? ' + ' : '') + (v && Math.abs(k) === 1 ? '' : n(Math.abs(k))) + v).join('') || '0';

// ---- writing questions and their solutions
export const then = (eq, op) => `${eq}\u2003| ${op}`;                       // "3x = 12 | ÷ 3": what is done next to both sides
export const sg = b => `${b < 0 ? '−' : '+'} ${n(Math.abs(b))}`;            // "+ 5", "− 5"
export const nz = (lo, hi) => { for (;;) { const k = R.int(lo, hi); if (k) return k; } };
export const E = (ask, q, ans, o = {}) => ({ ask, q, type: 'expr', form: 'tidy', keys: ['x'], ans, miss: [], ...o });
const UNDO = { '+': '−', '−': '+', '×': '÷', '÷': '×' }, DO = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
export const chainOf = (x, ...ops) => { let v = x; return ['chain', { v: [n(x), ...ops.map(([o, k]) => n(v = DO[o](v, k)))], ops: ops.map(([o, k]) => `${o} ${n(k)}`), back: ops.map(([o, k]) => `${UNDO[o]} ${n(k)}`) }]; };
export const plusOp = b => b < 0 ? ['−', -b] : ['+', b];
export const pt = (x, y) => `(${n(x)}, ${n(y)})`, col = (c, t) => `[${c}|${t}]`;
export const where = (ask, x, y, o) => ({ ask, q: '', fields: ['x', 'y'], ans: [x, y], miss: [], ...o });                       // a question with the answer (x, y)
export const swapped = (x, y) => [[y, x], 'The numbers are right, but swapped: x goes across, y goes up.'];
export const until = make => { for (;;) { const q = make(); if (q) return q; } };                                              // try again until something comes out
export const round = v => Number(v.toFixed(2)), isish = v => Math.abs(v - round(v)) < 1e-9 ? '=' : '≈';
