// Asking questions: making one, judging what was typed, and the card that shows it.
import { R, mk, n, val, parse, same, toF, esc } from './util.js';
import { read, letters, equal, isTidy, notFactored, relation, unclear, turn } from './expr.js';
import * as V from './pics.js';

const bare = t => String(t).replace(/^\s*[a-z]\s*(\([a-z]\)\s*)?=/i, '').replace(/°\s*$/, '');   // "x = 5" → " 5", "f(x) = 2x" → " 2x"
const sameList = (q, a, b) => a.every((v, i) => same(v, b[i])) || (q.any && a.every((v, i) => same(v, b[b.length - 1 - i])));
const sameRel = (a, b) => a.op === b.op && same(a.v, b.v);
// near: how far off an answer may be when the numbers in the question were rounded, and somebody used a calculator instead.
const close = (q, v) => !!q.near && Math.abs((v.n / v.d || +v || 0) - (q.ans.d ? q.ans.n / q.ans.d : q.ans)) <= q.near;
// Does the value v (written the way q.ans is) mean the same as the answer?
const right = (q, v) => q.type === 'plot' ? q.plot.kind !== 'line' && v[0] === q.ans[0] && v[1] === q.ans[1] : q.type === 'expr' ? equal(read(v), read(q.ans)) : q.type === 'rel' ? sameRel(relation(v), relation(q.ans)) : q.fields ? sameList(q, v, q.ans) : same(v, q.ans) || close(q, v);

// A question of this level; `kind` asks for a certain sort again, `last` is the one not to repeat.
export function make(lesson, level, kind, last = '') {
  const list = lesson.levels[level - 1];
  for (let i = 0; ; i++) {
    const k = kind ?? R.int(0, list.length - 1), q = list[k]();
    if (i < 12 && (q.ask || '') + q.q === last && !q.show) continue;
    return { ...q, kind: k, level, id: lesson.id, miss: q.pick ? [] : (q.miss || []).filter(m => !right(q, m[0])) };
  }
}

// → { ok } · { ok: false, why } · { again: text } when the value is fine but the form is not (or it cannot be read)
// text: what was typed; a list when the question has several boxes
export function judge(q, text) {
  if (q.type === 'expr') return judgeExpr(q, text); if (q.type === 'rel') return judgeRel(q, text); if (q.type === 'plot') return judgePlot(q, text); if (q.fields) return judgeList(q, text);
  const a = parse(bare(text)); if (!a) return { again: 'That is not a number I can read. Try 12, −3, 0.5 or 3/4.' };
  if (same(a, q.ans)) {
    if (q.form === 'low' && !a.low) return { again: 'The amount is right. It can still be simpler.' };
    if (q.form === 'dec' && (a.kind === 'frac' || a.kind === 'mixed')) return { again: 'The amount is right. Now as a decimal, with a point.' };
    if (q.form === 'frac' && a.kind !== 'frac') return { again: 'The amount is right. Now as a fraction, such as 3/4.' };
    return { ok: true, note: a.kind === 'frac' && !a.low && !q.form ? `In its simplest form: ${val(toF(q.ans))}` : '' };
  }
  if (close(q, a)) return { ok: true, note: `With the rounded numbers from the question: ${shown(q, q.ans)}` };
  return { ok: false, why: q.miss.find(m => same(m[0], a))?.[1] || '' };
}
function judgeExpr(q, text) {
  if (unclear(text)) return { again: 'A digit right behind a letter is unclear. Write 2x for two times x, and x^2 for a square.' };
  const body = bare(text), e = read(body), tight = read(body, true), may = q.keys.filter(k => /^[a-z]$/.test(k));
  if (!e) return { again: `I cannot read that. Is every bracket closed? An example: ${q.target ? `(${may[0]} + ${may[1] || 2})/3` : q.keys.includes('π') ? '2π/3' : may.length ? '3x + 5' : '√(3)/2'}.` };
  const odd = [...letters(e)].find(l => !may.includes(l)); if (odd) return { again: odd === q.target ? `$${odd} is what you are looking for, so it cannot be in the answer.` : `There is no $${odd} here.${may.length ? ` Use ${may.map(l => '$' + l).join(', ')}.` : ''}` };
  const want = read(q.ans), fit = [e, tight].find(v => equal(v, want)); if (!fit) return { ok: false, why: q.miss.find(m => equal(read(m[0]), e))?.[1] || '' };
  if (q.form === 'tidy' && !isTidy(fit)) return { again: body.includes('(') ? 'Right so far, but there is still a bracket.' : 'The value is right. It can still be tidied up.' };
  const more = q.form === 'factor' && notFactored(fit, want); return more ? { again: more } : { ok: true, note: '' };
}
function judgeRel(q, text) {
  const a = relation(text); if (!a) return { again: 'Write it like x < 3 or x ≥ −2.' };
  return sameRel(a, relation(q.ans)) ? { ok: true, note: '' } : { ok: false, why: q.miss.find(m => sameRel(a, relation(m[0])))?.[1] || (a.op === turn(relation(q.ans).op) ? 'Look at the direction of the sign too.' : '') };
}
function judgeList(q, texts) {
  const a = texts.map(t => parse(bare(t))); if (a.some(x => !x)) return { again: 'Each box needs one number, such as 12, −3, 0.5 or 3/4.' };
  if (sameList(q, a, q.ans)) return { ok: true, note: '' };
  const why = q.miss.find(m => sameList(q, a, m[0]))?.[1]; if (why) return { ok: false, why };
  if (q.any) return { ok: false, why: same(a[0], a[1]) ? 'That is the same number twice. There is another one.' : a.some(x => q.ans.some(y => same(x, y))) ? 'One of the two is right.' : '' };
  const hit = q.fields.filter((_, i) => same(a[i], q.ans[i])); return { ok: false, why: hit.length ? `${hit[0].length > 1 ? hit[0] : '$' + hit[0]} is right, the other one is not yet.` : '' };
}
// pts: where the points were put. For a line, ans is [slope, height at x = 0]; any two points of it will do.
function judgePlot(q, pts) {
  if (q.plot.kind !== 'line') { const at = p => p[0] === pts[0][0] && p[1] === pts[0][1]; return at(q.ans) ? { ok: true, note: '' } : { ok: false, why: q.miss.find(m => at(m[0]))?.[1] || '' }; }
  const [[x1, y1], [x2, y2]] = pts, [m, b] = q.ans, on = ([x, y]) => Math.abs(m * x + b - y) < 1e-9, hits = pts.filter(on).length; if (x1 === x2) return { again: y1 === y2 ? 'Put the two points in different places.' : 'This line goes straight up. Put the points next to each other.' };
  const k = (y2 - y1) / (x2 - x1); return hits > 1 ? { ok: true, note: '' } : { ok: false, why: hits ? 'One of the two points is right, the other one is not yet.' : k === m ? 'The slope is right. Now look at the height at x = 0.' : '' };
}
const shown = (q, v) => q.form === 'dec' ? n(typeof v === 'number' ? v : v.n / v.d) : typeof v === 'number' && q.form !== 'low' && q.form !== 'frac' ? n(v) : val(toF(v));     // a decimal stays a decimal
export const answerText = q => q.pick ? q.pick[q.ans] : q.type === 'plot' ? q.plot.kind === 'circle' ? `${q.ans[0]}°` : (q.plot.kind === 'line' ? [0, 1] : [0]).map(i => q.plot.kind === 'line' ? `(${i}, ${n(q.ans[0] * i + q.ans[1])})` : `(${q.ans.map(n).join(', ')})`).join(' and ') : q.fields ? q.fields.map((f, i) => `${f} = ${shown(q, q.ans[i])}`).join(q.any ? ' ' : ', ') : q.type ? q.ans : shown(q, q.ans);

const draw = (host, [name, p]) => { host.hidden = false; V.mount(host, W => V[name](p, W), true); };
const KEYS = ['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', '/', '0', '.'], KEYS_EXPR = ['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', '+', '0', '/'];

// Shows q in host. done(firstTry) is called once when it is settled and returns what the button after it says and does.
export function card(host, q, done) {
  const words = /[a-z]{4}/i.test(q.q), plot = q.type === 'plot', sum = !words && !q.pick && !plot && !q.fields && q.eq !== false && !/[?=]/.test(q.q) && !q.ask?.startsWith('What is the rem') && q.q !== '', long = !words && q.q.split('\n').some(l => l.replace(/[{}$]|\^\(|_\(/g, '').length > 15);
  const pad = matchMedia('(pointer: coarse), (max-width: 699px)').matches, button = k => `<button type="button" data-k="${esc(k)}"${k === '⌫' ? ' aria-label="Delete"' : ''}>${/^[a-z]$/.test(k) ? `<var>${k}</var>` : esc(k)}</button>`;
  const signs = q.keys ? `<div class="keys" role="group" aria-label="Letters and signs">${q.keys.filter(k => !pad || k !== '/').map(button).join('')}</div>` : '';
  host.innerHTML = `<div class="card">
    ${q.ask ? `<p class="ask${words || q.big ? ' big' : ''}">${mk(q.ask)}</p>` : ''}<div class="pic" hidden></div>
    ${q.q ? `<p class="q${words ? ' words' : long ? ' long' : ''}">${mk(q.q).replace(/\n/g, '<br>').replace(/\?(?!<\/p>)/g, words ? '?' : '<span class="gap">?</span>')}${sum && q.form !== 'low' && q.form !== 'dec' && q.form !== 'frac' ? ' =' : ''}</p>` : ''}
    ${q.pick ? `<div class="picks${q.pick.length > 3 ? ' four' : ''}${q.pick.some(t => t.length > 10) ? ' small' : ''}">${q.pick.map((t, i) => `<button data-i="${i}">${mk(t)}</button>`).join('')}</div>` : plot ? '<div class="pic" id="plot"></div><div class="row"><button class="go" id="check">Check</button></div>' : `<form class="ans${q.fields ? ' two' : ''}">${(q.fields || ['']).map((f, i) => `<label>${f ? `<span>${mk(f + ' =')}</span>` : ''}<input${i ? '' : ' id="answer"'}${f ? '' : ' aria-label="Your answer"'} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="${q.type === 'expr' ? 40 : 14}" enterkeyhint="go"></label>`).join('')}<button class="go" id="check">Check</button></form>`}
    ${pad ? '' : signs}<div class="fb" aria-live="polite"></div>
    <div class="after"><button class="link" id="show">Show me how</button></div>
  </div>${q.pick || plot ? '' : `<div class="board">${pad ? signs : ''}<div class="pad">${(q.type === 'expr' ? KEYS_EXPR : KEYS).map(button).join('')}<button type="button" class="go" data-k="ok">Check</button></div></div>`}`;
  const $ = s => host.querySelector(s), inputs = [...host.querySelectorAll('.ans input')], fb = $('.fb'), touch = matchMedia('(pointer: coarse)').matches;
  let tries = 0, over = false, next = null, now = inputs[0], pts = plot && q.plot.from.map(p => [...p]), settled = '';
  const move = plot ? V.mount($('#plot'), W => V.plot({ ...q.plot, pts, over: settled, set: p => { pts = p; move(); } }, W)) : null;
  if (q.show) draw($('.pic'), q.show);
  const say = (kind, title, text = '') => { fb.className = 'fb ' + kind; fb.innerHTML = `<p><b>${title}</b> ${mk(text)}</p>`; };
  function settle(first) {
    over = true; $('.board')?.remove(); $('.keys')?.remove(); $('.ans')?.classList.add('over'); inputs.forEach(i => { i.readOnly = true; i.blur(); }); if (inputs.length) $('.ans').hidden = inputs.every(i => !i.value); (plot ? $('#check')?.parentNode : $('#check'))?.remove(); if (plot) { settled = fb.classList.contains('yes') ? 'c' : 'b'; $('#plot').hidden = String(pts) === String(q.plot.from); move(); }
    const then = done(first); next = then.go;
    $('.after').innerHTML = (then.text ? `<p class="passed">${mk(then.text)}</p>` : '') + `<button class="go" id="next">${then.label}</button>` + (then.other ? `<button class="plain" id="other">${then.other.label}</button>` : '');
    $('#next').onclick = next; if (then.other) $('#other').onclick = then.other.go;
    $('#next').focus({ preventScroll: true }); $('.after').scrollIntoView({ block: 'nearest' });
  }
  function solve(title) {
    say('no', title, plot && q.plot.kind === 'line' ? `The line goes through **${answerText(q)}**.` : `The answer is **${answerText(q)}**.`);
    fb.insertAdjacentHTML('beforeend', `<ol class="how">${q.how.map(l => `<li>${mk(l)}</li>`).join('')}</ol><div class="pic" hidden></div>`);
    if (q.pick) host.querySelectorAll('.picks button').forEach((b, i) => { b.disabled = true; if (i === q.ans) b.classList.add('ok'); });
    settle(false); if (q.pic) draw(fb.querySelector('.pic'), q.pic);
  }
  function good(note) { say('yes', tries ? 'Right, on the second try.' : 'Right.', note); settle(!tries); }
  function check() {
    if (over) return; if (plot) { const r = judge(q, pts); if (r.again) say('hint', '', r.again); else if (r.ok) good(r.note); else if (tries++) solve('Not this time.'); else say('hint', 'Not yet.', r.why || q.hint); return; }
    const empty = inputs.find(i => !i.value.trim()); if (empty) { if (inputs.length > 1) { empty.focus({ preventScroll: true }); now = empty; } return; }
    const r = judge(q, q.fields ? inputs.map(i => i.value) : inputs[0].value);
    if (r.again) say('hint', '', r.again); else if (r.ok) { inputs.forEach(i => i.classList.add('ok')); return good(r.note); }
    else if (tries++) return solve('Not this time.');
    else say('hint', 'Not yet.', r.why || q.hint);
    if (q.type !== 'expr') now.select(); if (!touch) now.focus();
  }
  // A key of the pad: goes in where the cursor is, or replaces what is selected.
  function put(k) {
    const len = now.value.length, a = now.selectionStart ?? len, b = now.selectionEnd ?? len;
    if (k === '⌫') now.setRangeText('', a === b ? Math.max(0, a - 1) : a, b, 'end'); else if (len - (b - a) + k.length <= now.maxLength) now.setRangeText(k, a, b, 'end');
    now.focus({ preventScroll: true });
  }
  $('#show').onclick = () => solve('Here is how.');
  if (q.pick) host.querySelectorAll('.picks button').forEach((b, i) => b.onclick = () => { if (over) return; if (i === q.ans) { b.classList.add('ok'); host.querySelectorAll('.picks button').forEach(x => x.disabled = true); return good(''); } b.classList.add('no'); solve('Not this time.'); });
  else if (plot) $('#check').onclick = check;
  else {
    $('form').onsubmit = e => { e.preventDefault(); check(); };
    for (const i of inputs) {
      if (touch) i.inputMode = 'none'; i.onfocus = () => { now = i; };
      if (q.type === 'expr') i.oninput = () => { const at = i.selectionStart, v = i.value.replace(/\^([23])/g, (_, k) => k === '2' ? '²' : '³'); if (v !== i.value) { i.value = v; i.setSelectionRange(at - 1, at - 1); } };
    }
    if (!touch) inputs[0].focus({ preventScroll: true });
    for (const box of host.querySelectorAll('.keys, .pad')) { box.onpointerdown = e => e.preventDefault(); box.onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k || over) return; k === 'ok' ? check() : put(k); }; }
  }
  // Keys: numbers pick an option.
  return e => { if (q.pick && !over && /^[1-9]$/.test(e.key)) host.querySelectorAll('.picks button')[e.key - 1]?.click(); };
}
