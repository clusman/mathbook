// What you have done so far: levels passed, last answers, and when a topic comes back for review.
const KEY = 'mathbook.progress';
export const WINDOW = 5, NEED = 4;                       // a level is passed with 4 of the last 5 right
export const GAPS = [1, 3, 7, 16, 35, 90];               // days until the next review

export const day = (add = 0, from = new Date()) => { const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const blank = () => ({ v: 1, last: '', days: {}, L: {} });
const fresh = () => ({ step: 0, lv: 0, r: [[], [], []], due: '', box: 0, t: 0 });

// Only keeps what has the right shape, so a broken or foreign text cannot break the app.
export function clean(x) {
  const out = blank(); if (!x || typeof x !== 'object' || typeof x.L !== 'object' || !x.L) return null;
  const int = (v, hi) => Number.isInteger(v) && v >= 0 ? Math.min(v, hi) : 0;
  for (const [id, a] of Object.entries(x.L)) {
    if (!/^[a-z0-9]{1,20}$/.test(id) || !a || typeof a !== 'object') continue;
    out.L[id] = { step: int(a.step, 99), lv: int(a.lv, 3), r: [0, 1, 2].map(i => Array.isArray(a.r?.[i]) ? a.r[i].slice(-WINDOW).map(v => v ? 1 : 0) : []), due: /^\d{4}-\d\d-\d\d$/.test(a.due) ? a.due : '', box: int(a.box, GAPS.length - 1), t: int(a.t, Number.MAX_SAFE_INTEGER) };
  }
  for (const [d, c] of Object.entries(x.days || {})) if (/^\d{4}-\d\d-\d\d$/.test(d)) out.days[d] = int(c, 1e5);
  out.last = typeof x.last === 'string' && out.L[x.last] ? x.last : '';
  return out;
}

export function makeProgress(store) {
  let P; try { P = clean(JSON.parse(store.getItem(KEY))) || blank(); } catch { P = blank(); }
  const save = () => { try { store.setItem(KEY, JSON.stringify(P)); } catch { /* storage full or blocked: carry on without saving */ } };
  const of = id => P.L[id] || fresh(), own = id => P.L[id] ||= fresh(), touch = id => { const a = own(id); a.t = Date.now(); P.last = id; return a; };
  return {
    get last() { return P.last; },
    of, today: () => P.days[day()] || 0,
    step(id, i) { const a = touch(id); a.step = Math.max(a.step, i); save(); },
    // One practice answer. Returns true when it passes the level for the first time.
    answer(id, level, right) {
      const a = touch(id), r = a.r[level - 1]; r.push(right ? 1 : 0); if (r.length > WINDOW) r.shift();
      P.days[day()] = (P.days[day()] || 0) + 1;
      const pass = a.lv < level && right && r.filter(Boolean).length >= NEED;
      if (pass) { if (!a.lv) { a.box = 0; a.due = day(GAPS[0]); } a.lv = level; }
      save(); return pass;
    },
    due: ids => ids.filter(id => of(id).lv && of(id).due && of(id).due <= day()).sort((a, b) => of(a).due < of(b).due ? -1 : 1),
    counted() { P.days[day()] = (P.days[day()] || 0) + 1; save(); },
    reviewed(id, allRight) { const a = own(id); a.box = allRight ? Math.min(a.box + 1, GAPS.length - 1) : 0; a.due = day(GAPS[a.box]); a.t = Date.now(); save(); },
    text: () => JSON.stringify(P),
    // Joins another device's progress with this one: the higher level stays, the rest comes from the later visit.
    join(text) {
      let x; try { x = clean(JSON.parse(text)); } catch { x = null; } if (!x) return false;
      for (const [id, b] of Object.entries(x.L)) { const a = P.L[id]; P.L[id] = a ? { ...(b.t > a.t ? b : a), lv: Math.max(a.lv, b.lv), step: Math.max(a.step, b.step) } : b; }
      for (const [d, c] of Object.entries(x.days)) P.days[d] = Math.max(P.days[d] || 0, c);
      if (x.L[x.last] && (!P.last || x.L[x.last].t >= (P.L[P.last]?.t || 0))) P.last = x.last;
      save(); return true;
    }
  };
}
