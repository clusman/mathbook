// What every stage uses to write its topics: pictures by name, controls, small text helpers.
import { n } from './util.js';
import * as pics from './pics.js';

export const V = Object.fromEntries(Object.entries(pics).map(([k, f]) => [k, p => W => f(p, W)]));   // V.name(values) → picture waiting for its width

export const num = (k, label, min, max, by = 1) => ({ type: 'num', k, label, min, max, by });
export const seg = (k, opts) => ({ type: 'seg', k, opts });
export const btn = (label, act, off) => ({ type: 'btn', label, act, off });       // label may be a function of the values; off(values) greys it out
export const range = (k, label, min, max, by = 1, show) => ({ type: 'range', k, label, min, max, by, show });
export const s_ = (k, one, many = one + 's') => `${n(k)} ${k === 1 ? one : many}`;

// tx([3, 'x'], [-2]) → "3x − 2"
export const tx = (...list) => list.filter(t => t[0]).map(([k, v = ''], i) => (k < 0 ? (i ? ' − ' : '−') : i ? ' + ' : '') + (v && Math.abs(k) === 1 ? '' : n(Math.abs(k))) + v).join('') || '0';
