// Asking questions: making one, judging what was typed, and the card that shows it.
import { R, mk, val, parse, same, toF } from './util.js';
import * as V from './viz.js';

// A question of this level; `kind` asks for a certain sort again, `last` is the one not to repeat.
export function make(lesson, level, kind, last = '') {
  const list = lesson.levels[level - 1];
  for (let i = 0; ; i++) {
    const k = kind ?? R.int(0, list.length - 1), q = list[k]();
    if (i < 12 && (q.ask || '') + q.q === last && !q.show) continue;
    return { ...q, kind: k, level, id: lesson.id, miss: (q.miss || []).filter(m => !same(m[0], q.ans)) };
  }
}

// → { ok } · { ok: false, why } · { again: text } when the value is fine but the form is not (or it is no number)
export function judge(q, text) {
  const a = parse(text); if (!a) return { again: 'That is not a number I can read. Try 12, −3, 0.5 or 3/4.' };
  if (same(a, q.ans)) {
    if (q.form === 'low' && !a.low) return { again: 'The amount is right. It can still be simpler.' };
    if (q.form === 'dec' && (a.kind === 'frac' || a.kind === 'mixed')) return { again: 'The amount is right. Now as a decimal, with a point.' };
    if (q.form === 'frac' && a.kind !== 'frac') return { again: 'The amount is right. Now as a fraction, such as 3/4.' };
    return { ok: true, note: a.kind === 'frac' && !a.low && !q.form ? `In its simplest form: ${val(toF(q.ans))}` : '' };
  }
  return { ok: false, why: q.miss.find(m => same(m[0], a))?.[1] || '' };
}

const draw = (host, [name, p]) => { host.hidden = false; V.mount(host, W => V[name](p, W), true); };
const KEYS = ['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', '/', '0', '.'];

// Shows q in host. done(firstTry) is called once when it is settled and returns what the button after it says and does.
export function card(host, q, done) {
  const words = /[a-z]{4}/i.test(q.q), sum = !words && !q.pick && !q.q.includes('?') && !q.ask?.startsWith('What is the rem') && q.q !== '';
  host.innerHTML = `<div class="card">
    ${q.ask ? `<p class="ask${words ? ' big' : ''}">${mk(q.ask)}</p>` : ''}<div class="pic" hidden></div>
    ${q.q ? `<p class="q${words ? ' words' : ''}">${mk(q.q).replace(/\?(?!<\/p>)/g, words ? '?' : '<span class="gap">?</span>')}${sum && q.form !== 'low' && q.form !== 'dec' && q.form !== 'frac' ? ' =' : ''}</p>` : ''}
    ${q.pick ? `<div class="picks">${q.pick.map((t, i) => `<button data-i="${i}">${mk(t)}</button>`).join('')}</div>` : `<form class="ans"><input id="answer" aria-label="Your answer" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="14" enterkeyhint="go"><button class="go" id="check">Check</button></form>`}
    <div class="fb" aria-live="polite"></div>
    <div class="after"><button class="link" id="show">Show me how</button></div>
  </div>${q.pick ? '' : `<div class="pad">${KEYS.map(k => `<button type="button" data-k="${k}"${k === '⌫' ? ' aria-label="Delete"' : ''}>${k}</button>`).join('')}<button type="button" class="go" data-k="ok">Check</button></div>`}`;
  const $ = s => host.querySelector(s), input = $('#answer'), fb = $('.fb'), touch = matchMedia('(pointer: coarse)').matches;
  let tries = 0, over = false, next = null;
  if (q.show) draw($('.pic'), q.show);
  const say = (kind, title, text = '') => { fb.className = 'fb ' + kind; fb.innerHTML = `<p><b>${title}</b> ${mk(text)}</p>`; };
  function settle(first) {
    over = true; $('.pad')?.remove(); $('.ans')?.classList.add('over'); if (input) { input.readOnly = true; input.blur(); $('.ans').hidden = !input.value; } $('#check')?.remove();
    const then = done(first); next = then.go;
    $('.after').innerHTML = (then.text ? `<p class="passed">${mk(then.text)}</p>` : '') + `<button class="go" id="next">${then.label}</button>` + (then.other ? `<button class="plain" id="other">${then.other.label}</button>` : '');
    $('#next').onclick = next; if (then.other) $('#other').onclick = then.other.go;
    $('#next').focus({ preventScroll: true }); $('.after').scrollIntoView({ block: 'nearest' });
  }
  function solve(title) {
    const ans = q.pick ? q.pick[q.ans] : val(toF(q.ans)); say('no', title, `The answer is **${ans}**.`);
    fb.insertAdjacentHTML('beforeend', `<ol class="how">${q.how.map(l => `<li>${mk(l)}</li>`).join('')}</ol><div class="pic" hidden></div>`);
    if (q.pick) host.querySelectorAll('.picks button').forEach((b, i) => { b.disabled = true; if (i === q.ans) b.classList.add('ok'); });
    settle(false); if (q.pic) draw(fb.querySelector('.pic'), q.pic);
  }
  function good(note) { say('yes', tries ? 'Right, on the second try.' : 'Right.', note); settle(!tries); }
  function check() {
    if (over || !input.value.trim()) return;
    const r = judge(q, input.value);
    if (r.again) say('hint', '', r.again); else if (r.ok) { input.classList.add('ok'); return good(r.note); }
    else if (tries++) return solve('Not this time.');
    else say('hint', 'Not yet.', r.why || q.hint);
    input.select(); if (!touch) input.focus();
  }
  $('#show').onclick = () => solve('Here is how.');
  if (q.pick) host.querySelectorAll('.picks button').forEach((b, i) => b.onclick = () => { if (over) return; if (i === q.ans) { b.classList.add('ok'); host.querySelectorAll('.picks button').forEach(x => x.disabled = true); return good(''); } b.classList.add('no'); solve('Not this time.'); });
  else {
    $('form').onsubmit = e => { e.preventDefault(); check(); };
    if (touch) input.inputMode = 'none'; else input.focus({ preventScroll: true });
    $('.pad').onpointerdown = e => e.preventDefault();
    $('.pad').onclick = e => {
      const k = e.target.dataset?.k; if (!k) return; if (k === 'ok') return check();
      const sel = input.selectionEnd > input.selectionStart, v = sel ? '' : input.value;
      input.value = k === '⌫' ? v.slice(0, -1) : (v + k).slice(0, 14);
      input.setSelectionRange(input.value.length, input.value.length);
    };
  }
  // Keys: numbers pick an option.
  return e => { if (q.pick && !over && /^[1-9]$/.test(e.key)) host.querySelectorAll('.picks button')[e.key - 1]?.click(); };
}
