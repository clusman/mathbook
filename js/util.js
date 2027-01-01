// Small shared helpers: exact fractions, number text, the tiny maths markup and random numbers.

export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a, b) => a / gcd(a, b) * b;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---- exact fractions: { n, d } in lowest terms, d > 0
export const F = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return { n: n / g, d: d / g }; };
const isF = x => x !== null && typeof x === 'object';
export const toF = x => isF(x) ? x : F(Math.round(x * 1e6), 1e6);
export const same = (a, b) => { a = toF(a); b = toF(b); return a.n === b.n && a.d === b.d; };

// ---- numbers as text
export const n = x => {
  let s = String(Number(Number(x).toFixed(6)));
  const neg = s[0] === '-'; if (neg) s = s.slice(1);
  let [i, f] = s.split('.');
  if (i.length > 4) i = i.replace(/\B(?=(\d{3})+$)/g, '\u202f');
  return (neg ? '−' : '') + i + (f ? '.' + f : '');
};
export const br = x => x < 0 ? `(${n(x)})` : n(x);                      // negative numbers in brackets
export const fr = (a, b) => `{${n(a)}/${n(b)}}`;                         // a fraction exactly as given
export const val = x => { if (!isF(x)) return n(x); return x.d === 1 ? n(x.n) : (x.n < 0 ? '−' : '') + fr(Math.abs(x.n), x.d); };

// ---- what somebody typed: "12", "-3", "0,5", "3/4", "1 1/2"
export function parse(text) {
  const s = String(text).trim().replace(/[−–]/g, '-').replace(/,/g, '.').replace(/\s+/g, ' ').replace(/ ?\/ ?/g, '/').replace(/^\+/, '').replace(/^- /, '-');
  let m;
  if ((m = s.match(/^(-?)(\d+) (\d+)\/(\d+)$/))) return +m[4] ? { ...F((m[1] ? -1 : 1) * (+m[2] * +m[4] + +m[3]), +m[4]), kind: 'mixed', low: gcd(+m[3], +m[4]) === 1 } : null;
  if ((m = s.match(/^(-?\d+)\/(\d+)$/))) return +m[2] ? { ...F(+m[1], +m[2]), kind: 'frac', low: gcd(+m[1], +m[2]) === 1 && +m[2] !== 1 } : null;
  const t = /^-?\d{1,3}( \d{3})+(\.\d+)?$/.test(s) ? s.replace(/ /g, '') : s;
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t) || t.length > 14) return null;
  const k = (t.split('.')[1] || '').length;
  return { ...F(Number(t.replace('.', '')), 10 ** k), kind: k ? 'dec' : 'int', low: !k };
}

// ---- markup: {3/4} fraction · ^2 or ^(-1) power · _(b) below the line · √(9) root · **bold** · [a|text] coloured (a, b, c)
// A single small letter is a variable and gets italics, except a and i, which are also words: write $a for those and $x$y side by side.
// A letter after a hard space (\u00a0) is a unit, as in 5 m, and stays upright.
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function mk(s) {
  return esc(s).replace(/\$([a-z])|[A-Za-z’']+/g, (w, v, i, all) => v || (/^[b-hj-z]$/.test(w) && all[i + 1] !== '|' && all[i - 1] !== '\u00a0') ? `\u0001${v || w}\u0002` : w)
    .replace(/-(?=[\d{√(\u0001])/g, '−').replace(/ - /g, ' − ')
    .replace(/\{([^{}/]+)\/([^{}/]+)\}/g, (_, a, b) => { const plain = x => x.replace(/\[\w\|(.*?)\]/g, '$1'); return `<span class="fr"><i aria-hidden="true">${a}</i><i aria-hidden="true">${b}</i><em>${plain(a)}/${plain(b)}</em></span>`; })
    .replace(/√\(([^()]+)\)/g, '<span class="rt">√<u>$1</u></span>')
    .replace(/_\(([^()]+)\)/g, '<sub>$1</sub>').replace(/\^\(([^()]+)\)/g, '<sup>$1</sup>').replace(/\^([\d?]+)/g, '<sup>$1</sup>')
    .replace(/\[([abc])\|(.*?)\]/g, '<span class="$1">$2</span>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\u0001(.)\u0002/g, '<var>$1</var>');
}

// ---- random numbers; R.seed(7) makes a repeatable run for the tests
let roll = Math.random;
export const R = {
  int: (a, b) => a + Math.floor(roll() * (b - a + 1)),
  pick: list => list[R.int(0, list.length - 1)],
  flip: () => roll() < .5,
  seed(x) { roll = () => { x |= 0; x = x + 0x6D2B79F5 | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
};

// ---- expressions such as "2 + 3 × (4 - 1)", worked out one operation at a time
const RANK = { '+': 1, '−': 1, '×': 2, '÷': 2 };
const DO = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
export const isOp = t => t in RANK;
export const tokens = s => s.replace(/-/g, '−').match(/\d+|[+−×÷()]/g).map(t => /\d/.test(t) ? +t : t);
export const exprText = (ts, mark = -1) => ts.map((t, i) => {
  const s = typeof t === 'number' ? (t < 0 && i > 0 ? `(${n(t)})` : n(t)) : t;
  const left = mark >= 0 && i === mark - 1 ? '**' : '', right = mark >= 0 && i === mark + 1 ? '**' : '';
  return left + (isOp(t) ? ` ${s} ` : s) + right;
}).join('');
// Why the operation at i cannot go yet; '' when it can.
export function blocked(ts, i) {
  if (typeof ts[i - 1] !== 'number' || typeof ts[i + 1] !== 'number') return 'Work out the brackets first.';
  const l = ts[i - 2], r = ts[i + 2], me = RANK[ts[i]];
  if ((isOp(l) && RANK[l] > me) || (isOp(r) && RANK[r] > me)) return '× and ÷ go before + and −.';
  if (isOp(l) && RANK[l] === me) return 'Equal rank: go from left to right.';
  return '';
}
export function doOp(ts, i) {
  const out = [...ts.slice(0, i - 1), DO[ts[i]](ts[i - 1], ts[i + 1]), ...ts.slice(i + 2)];
  const k = i - 1;
  if (out[k - 1] === '(' && out[k + 1] === ')') out.splice(k - 1, 3, out[k]);
  return out;
}
// The order a person would go: brackets, then × ÷, then + −, each from the left.
export function nextOp(ts) {
  const close = ts.indexOf(')'), from = close < 0 ? 0 : ts.lastIndexOf('(', close), to = close < 0 ? ts.length : close;
  let best = -1;
  for (let i = from; i < to; i++) if (isOp(ts[i]) && (best < 0 || RANK[ts[i]] > RANK[ts[best]])) best = i;
  return best;
}
export function workOut(text) {
  let ts = tokens(text); const lines = [];
  while (ts.length > 1) { const i = nextOp(ts); lines.push(exprText(ts, i)); ts = doOp(ts, i); }
  return { value: ts[0], lines: [...lines, n(ts[0])] };
}
