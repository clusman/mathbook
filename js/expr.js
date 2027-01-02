// Expressions with letters: reading what was typed, comparing two of them, checking their form.
// A node is { t, a, b }: n number · x letter · + - * / · ~ minus sign in front · ^ power (k) · r root. π is a letter with a fixed value.
import { F, gcd } from './util.js';

const norm = s => String(s).toLowerCase().replace(/pi/g, 'π').replace(/\$/g, '').replace(/\{([^{}/]+)\/([^{}/]+)\}/g, '(($1)/($2))').replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/[÷:]/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/,/g, '.').replace(/\s+/g, '');
const number = t => { const k = (t.split('.')[1] || '').length; return F(Number(t.replace('.', '')), 10 ** k); };

// tight: in 1/2x the 2x belongs together, as many people write it
export function read(text, tight = false) {
  const s = norm(text), T = s.match(/\d+\.?\d*|\.\d+|[a-zπ]|[-+*/^()√]/g); if (!T || T.join('') !== s || s.length > 60) return null;
  let i = 0; const stop = () => { throw new Error('unreadable'); }, starts = () => i < T.length && /^[\da-zπ.(√]/.test(T[i]);
  const atom = () => {
    const t = T[i++]; if (t === undefined) stop();
    if (t === '(') { const e = sum(); if (T[i++] !== ')') stop(); return e; }
    if (t === '√') return { t: 'r', a: atom() };
    return /^[\d.]/.test(t) ? { t: 'n', v: number(t) } : /^[a-zπ]$/.test(t) ? { t: 'x', v: t } : stop();
  };
  const power = () => { const a = atom(); if (T[i] !== '^') return a; i++; return /^\d$/.test(T[i] || '') ? { t: '^', a, k: +T[i++] } : stop(); };
  const unary = () => T[i] === '-' ? (i++, { t: '~', a: unary() }) : power();
  const run = () => { let a = unary(); while (tight && starts()) a = { t: '*', a, b: power() }; return a; };
  const prod = () => { let a = run(); for (;;) { if (T[i] === '*' || T[i] === '/') a = { t: T[i++], a, b: run() }; else if (starts()) a = { t: '*', a, b: power() }; else return a; } };
  const sum = () => { if (T[i] === '+') i++; let a = prod(); while (T[i] === '+' || T[i] === '-') a = { t: T[i++], a, b: prod() }; return a; };
  try { const e = sum(); return i === T.length ? e : null; } catch { return null; }
}
export const letters = (e, out = new Set()) => { if (e.t === 'x' && e.v !== 'π') out.add(e.v); if (e.a) letters(e.a, out); if (e.b) letters(e.b, out); return out; };
export const at = (e, env) => { const a = e.a && at(e.a, env), b = e.b && at(e.b, env); switch (e.t) { case 'n': return e.v.n / e.v.d; case 'x': return e.v === 'π' ? Math.PI : env[e.v]; case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '~': return -a; case '^': return a ** e.k; default: return Math.sqrt(a); } };

// Two expressions are equal when they give the same at several points.
const point = i => new Proxy({}, { get: (_, c) => .7 + (c.charCodeAt(0) * 7 + i * i * 11 + i * 5) % 23 / 1.9 });
export function equal(a, b) {
  let hits = 0;
  for (let i = 0; i < 24; i++) { const u = at(a, point(i)), v = at(b, point(i)); if (Number.isNaN(u) && Number.isNaN(v)) continue; if (!(Math.abs(u - v) <= 1e-8 * Math.max(1, Math.abs(u), Math.abs(v)))) return false; hits++; }
  return hits > 1;
}

// ---- as a polynomial: letters in order → factor, such as "xx" → 3 for 3x². null when that is not possible.
const add = (p, q) => { const out = new Map(p); for (const [k, v] of q) { const o = out.get(k), s = o ? F(o.n * v.d + v.n * o.d, o.d * v.d) : v; s.n ? out.set(k, s) : out.delete(k); } return out; };
const mul = (p, q) => { let out = new Map(); for (const [k, v] of p) for (const [l, w] of q) out = add(out, new Map([[[...k + l].sort().join(''), F(v.n * w.n, v.d * w.d)]])); return out; };
const flat = v => new Map(v.n ? [['', v]] : []);
export function poly(e) {
  const a = e.a && poly(e.a), b = e.b && poly(e.b); if ((e.a && !a) || (e.b && !b)) return null;
  switch (e.t) {
    case 'n': return flat(e.v); case 'x': return new Map([[e.v, F(1)]]); case '+': return add(a, b); case '-': return add(a, mul(b, flat(F(-1)))); case '*': return mul(a, b); case '~': return mul(a, flat(F(-1)));
    case '/': { const c = b.get(''); return b.size === 1 && c ? mul(a, flat(F(c.d, c.n))) : null; }
    case '^': { let out = flat(F(1)); for (let i = 0; i < e.k; i++) out = mul(out, a); return out; }
    default: return null;
  }
}

// A sum of different terms with nothing left to work out.
export function isTidy(e) {
  const seen = new Set(), sum = e => e.t === '+' || e.t === '-', split = e => sum(e) ? split(e.a) && !sum(e.b) && split(e.b) : e.t === '~' ? !sum(e.a) && split(e.a) : term(e);
  const term = e => {
    let nums = 0; const own = new Set(), part = f => {
      if (f.t === '*') return part(f.a) && part(f.b); if (f.t === '~') return part(f.a); if (f.t === 'n') return !nums++;
      if (f.t === '/') return f.b.t === 'n' && part(f.a) && [...poly(f.a).values()].every(c => gcd(c.n, f.b.v.n) === 1);
      const x = f.t === '^' ? f.a : f; if (x.t !== 'x' || own.has(x.v)) return false; own.add(x.v); return true;
    };
    if (!part(e)) return false; const keys = [...poly(e).keys()]; if (keys.length !== 1 || seen.has(keys[0])) return false; seen.add(keys[0]); return true;
  };
  return split(e);
}
// Is it a product, taken apart as far as `want`? → '' or what is still missing
export function notFactored(e, want) {
  const parts = e => { const out = [], walk = f => { if (f.t === '*') { walk(f.a); walk(f.b); } else if (f.t === '~') walk(f.a); else if (f.t === '/' && !letters(f.b).size) { walk(f.a); out.broken = true; } else if (f.t === '^') for (let i = 0; i < f.k; i++) walk(f.a); else if (letters(f).size) out.push(f); }; walk(e); return out; };
  if (e.t === '+' || e.t === '-') return 'The value is right, but it is still a sum. Write it with brackets.';
  const mine = parts(e), more = 'The value is right. More can be taken out.'; if (mine.length < parts(want).length) return more;
  for (const f of mine) {
    const p = poly(f); if (!p) return more; const c = [...p.values()], keys = [...p.keys()];
    if (mine.broken || c.some(v => v.d !== 1)) return 'The value is right. Use whole numbers only.';
    if (p.size > 1 && (c.reduce((g, v) => gcd(g, v.n), 0) > 1 || [...keys[0]].some(l => keys.every(k => k.includes(l))))) return more;
  }
  return '';
}

// ---- "x < 4", "4 > x", "x >= -2" → { x, op, v }
const TURN = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
export const turn = op => TURN[op];
export function relation(text) {
  const m = norm(text).replace(/<=|=</g, '≤').replace(/>=|=>/g, '≥').match(/^([^<>≤≥=]+)([<>≤≥])([^<>≤≥=]+)$/); if (!m) return null;
  let [, l, op, r] = m; if (/^[a-z]$/.test(r)) [l, r, op] = [r, l, TURN[op]]; if (!/^[a-z]$/.test(l)) return null;
  const e = read(r); if (!e || letters(e).size) return null; const p = poly(e); return p ? { x: l, op, v: p.get('') || F(0) } : null;
}
// A digit right behind a letter: x2 could mean 2x or x².
export const unclear = text => /[a-z]\d/.test(norm(text));
