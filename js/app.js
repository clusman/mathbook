// Mathbook: the map, a topic's explanation, practice and review.
import { mk, n, R, isOp } from './util.js';
import { mount } from './viz.js';
import { STAGES } from './stages.js';
import { drawMap } from './map.js';
import { make, card } from './quiz.js';
import { makeProgress, WINDOW, NEED } from './progress.js';

const $ = (s, el = document) => el.querySelector(s), main = $('#main');
const P = makeProgress(localStorage), LESSONS = STAGES.flatMap(s => s.lessons || []), IDS = LESSONS.map(l => l.id), byId = Object.fromEntries(LESSONS.map(l => [l.id, l]));
const lines = s => s.split('\n').map(l => `<p>${mk(l)}</p>`).join('');
const go = hash => { location.hash = hash; };
let onKey = null, stage = '';

// ---------------------------------------------------------------- the map page
function suggestion() {                                       // the topic to go on with
  const last = byId[P.last]; if (last && P.of(last.id).lv < 1) return last;
  return LESSONS.find(l => P.of(l.id).lv < 1) || LESSONS.find(l => P.of(l.id).lv < 3) || null;
}
const ring = lv => `<svg class="ring" viewBox="0 0 36 36" aria-hidden="true">${[0, 1, 2].map(i => `<circle cx="18" cy="18" r="14" pathLength="120" stroke-dasharray="32 88" stroke-dashoffset="${26 - i * 40}" class="${i < lv ? 'on' : ''}"/>`).join('')}${lv === 3 ? '<path d="M12 18.5l4 4 8-9"/>' : ''}</svg>`;
const LEVEL = ['Not started', 'Level 1 passed', 'Level 2 passed', 'Finished'];
function home() {
  const due = P.due(IDS), next = suggestion(); stage ||= STAGES.find(s => s.lessons?.includes(next))?.id || STAGES.filter(s => s.lessons).at(-1).id; const today = P.today(), a = next && P.of(next.id);
  main.innerHTML = `<div class="home">
    <section class="next">
      ${next ? `<div><p class="over">${a.t ? 'Go on with' : P.last ? 'Next topic' : 'Start here'}</p><h1>${next.name}</h1><p>${next.line}</p></div><div class="pic" id="nextPic"></div>` : `<div><h1>Everything so far is finished</h1><p>Short reviews keep it fresh. ${STAGES.find(s => !s.lessons)?.name || 'Nothing'} is the next stage to be written.</p></div>`}
      <div class="row">${due.length ? `<button class="go" data-go="#/review">Review ${due.length} ${due.length === 1 ? 'topic' : 'topics'}</button>` : ''}${next ? `<button class="${due.length ? 'plain' : 'go'}" data-go="#/${next.id}/${a.step >= next.steps.length - 1 ? 'practice' : 'learn/' + a.step}">${a.t ? 'Continue' : 'Start'}</button>` : ''}${today ? `<span>${today} ${today === 1 ? 'question' : 'questions'} today</span>` : ''}</div>
    </section>
    <section class="road"><h2>Your road</h2><div id="map"></div></section>
    <section class="stage" id="stage"></section>
  </div>`;
  if (next) { const st = next.steps[0], s = { ...st.s }; mount($('#nextPic'), W => st.draw(s, () => {})(W), true); }
  const box = $('#map'), share = Object.fromEntries(STAGES.map(s => [s.id, (s.lessons || []).reduce((t, l) => t + P.of(l.id).lv, 0) / (s.lessons?.length || 1) / 3]));
  const paint = () => { const at = document.activeElement?.dataset?.stage; box.innerHTML = drawMap(box.clientWidth, STAGES, share, stage); if (at) $(`[data-stage=${at}]`, box)?.focus({ preventScroll: true }); };
  const ro = new ResizeObserver(() => box.isConnected ? paint() : ro.disconnect()); ro.observe(box); paint();
  const choose = e => { const g = e.target.closest?.('[data-stage]'); if (!g) return; stage = g.dataset.stage; paint(); list(); $('#stage').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  box.onclick = choose; box.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(e); } };
  list();
}
function list() {
  const s = STAGES.find(x => x.id === stage);
  $('#stage').innerHTML = `<h2>${s.name}</h2><p class="dim">${s.about}</p>` + (s.lessons ? `<div class="topics">${s.lessons.map(l => { const lv = P.of(l.id).lv; return `<a href="#/${l.id}">${ring(lv)}<span><b>${l.name}</b><small>${l.line}</small></span><span class="sr">${LEVEL[lv]}</span></a>`; }).join('')}</div>`
    : `<p class="later">Not written yet. These topics are planned:</p><ol class="plan">${s.plan.map(t => `<li>${t}</li>`).join('')}</ol>`);
}

// ---------------------------------------------------------------- explanation
function learn(l, i) {
  i = Math.min(Math.max(0, i || 0), l.steps.length - 1); P.step(l.id, i);
  const st = l.steps[i], s = structuredClone(st.s || {}), last = i === l.steps.length - 1;
  main.innerHTML = `<article class="learn"><div class="see"><div class="pic"></div><div class="ctl"></div></div>
    <div class="tell"><h1>${st.t}</h1><div class="say"></div>${st.try || st.game ? '<p class="try"></p>' : ''}${last ? `<p class="use"><b>Where you meet it</b> ${mk(l.use)}</p>` : ''}</div>
    <nav class="steps"><button class="plain" id="prev"${i ? '' : ' disabled'}>Back</button><span class="dots" aria-label="Step ${i + 1} of ${l.steps.length}">${l.steps.map((_, k) => `<button data-step="${k}" aria-label="Step ${k + 1}"${k === i ? ' aria-current="step"' : ''}></button>`).join('')}</span><button class="go" id="fwd">${last ? 'Practise' : 'Next'}</button></nav></article>`;
  const jump = k => { history.replaceState(null, '', `#/${l.id}/learn/${k}`); learn(l, k); };
  $('#prev').onclick = () => jump(i - 1); $('#fwd').onclick = () => last ? go(`#/${l.id}/practice`) : jump(i + 1); $('.dots').onclick = e => { if (e.target.dataset.step) jump(+e.target.dataset.step); };
  main.scrollTop = 0;
  let met = false, pic;
  const tryLine = (text, ok) => { const el = $('.try'); if (!el) return; met ||= ok; el.classList.toggle('met', met); el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/>${met ? '<path d="M8 12.5l3 3 5-6.5"/>' : ''}</svg><span>${mk(text)}</span>`; };
  const set = patch => { Object.assign(s, patch); st.fix?.(s); paint(); };
  const syncs = (st.ctl || []).map(c => control($('.ctl'), c, s, set));
  if (!syncs.length) $('.ctl').remove();
  function paint() {
    $('.say').innerHTML = lines(st.say(s)); syncs.forEach(f => f());
    if (st.game) { game($('.pic'), st, s, set); return tryLine(`${[...s.done.toString(2)].filter(b => b === '1').length} of ${st.game.length} solved`, s.done === 2 ** st.game.length - 1); }
    if (pic) pic(); else pic = mount($('.pic'), W => st.draw(s, set)(W));
    if (st.try) tryLine(st.try[0], st.try[1](s));
  }
  st.fix?.(s); paint();
}
// One control under the picture. Returns a function that brings it up to date.
function control(host, c, s, set) {
  const el = document.createElement('div'); el.className = 'c-' + c.type; host.append(el);
  if (c.type === 'num') {
    el.innerHTML = `<span>${c.label}</span><button aria-label="${c.label}: less">−</button><output></output><button aria-label="${c.label}: more">+</button>`;
    const by = () => typeof c.by === 'function' ? c.by(s) : c.by, step = k => set({ [c.k]: Math.min(c.max, Math.max(c.min, s[c.k] + k * by())) });
    el.querySelectorAll('button').forEach((b, i) => {
      let t, held = false; const stop = () => { clearTimeout(t); clearInterval(t); };
      b.onpointerdown = () => { held = false; stop(); t = setTimeout(() => { held = true; t = setInterval(() => b.isConnected ? step(i ? 1 : -1) : stop(), 80); }, 400); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.onclick = () => { if (!held) step(i ? 1 : -1); held = false; };
    });
    return () => { $('output', el).textContent = n(s[c.k]); };
  }
  if (c.type === 'seg') {
    el.setAttribute('role', 'group'); el.innerHTML = c.opts.map((o, i) => `<button data-i="${i}">${o[1]}</button>`).join('');
    el.onclick = e => { const i = e.target.dataset?.i; if (i !== undefined) set({ [c.k]: c.opts[i][0] }); };
    return () => el.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', c.opts[i][0] === s[c.k]));
  }
  if (c.type === 'range') {
    el.innerHTML = `<label><span>${c.label}</span><input type="range" min="${c.min}" max="${c.max}" step="${c.by}"><output></output></label>`; const r = $('input', el); r.oninput = () => set({ [c.k]: +r.value });
    return () => { r.value = s[c.k]; $('output', el).textContent = c.show ? c.show(s[c.k]) : n(s[c.k]); };
  }
  el.innerHTML = '<button class="plain"></button>'; const b = el.firstChild; b.onclick = () => set(c.act(s));
  return () => { b.textContent = typeof c.label === 'function' ? c.label(s) : c.label; b.disabled = !!c.off?.(s); };
}
// A sum to tap through, one sign at a time.
function game(host, st, s, set) {
  const over = s.ts.length === 1;
  host.innerHTML = `<div class="game"><p class="sum">${s.ts.map((t, i) => isOp(t) ? `<button data-i="${i}" class="${s.bad === i ? 'bad' : ''}">${t}</button>` : `<span>${typeof t === 'number' ? n(t) : t}</span>`).join('')}</p><p class="note ${s.bad >= 0 ? 'bad' : s.note ? 'good' : ''}" aria-live="polite">${s.note || 'Which sign goes first?'}</p><button class="plain" id="another"${over ? '' : ' hidden'}>${s.done === 2 ** st.game.length - 1 ? 'Again' : 'Next one'}</button></div>`;
  $('.sum', host).onclick = e => { const i = e.target.dataset?.i; if (i !== undefined) set(st.tap(s, +i)); };
  $('#another', host).onclick = () => set(st.next(s));
}

// ---------------------------------------------------------------- practice
function practice(l, level) {
  const lv = P.of(l.id).lv; level = level >= 1 && level <= 3 ? level : Math.min(3, lv + 1);
  main.innerHTML = '<section class="quiz"><div class="levels" role="group" aria-label="Level"></div><div class="score"></div><div id="card"></div></section>';
  let again = [], last = '';
  const head = () => {
    const a = P.of(l.id), r = a.r[level - 1];
    $('.levels').innerHTML = [1, 2, 3].map(k => `<button data-l="${k}" aria-pressed="${k === level}">Level ${k}${a.lv >= k ? '<svg viewBox="0 0 24 24" aria-label="passed"><path d="M6 12.5l4 4 8-9"/></svg>' : ''}</button>`).join('');
    $('.score').innerHTML = `<span class="marks" aria-label="Last answers">${Array.from({ length: WINDOW }, (_, i) => `<i class="${i < r.length ? r[i] ? 'ok' : 'no' : ''}"></i>`).join('')}</span><span>${a.lv >= level ? 'Passed. Keep going as long as you like.' : `${NEED} of the last ${WINDOW} right passes the level.`}</span>`;
  };
  $('.levels').onclick = e => { const k = +e.target.closest('button')?.dataset.l; if (k) { level = k; again = []; history.replaceState(null, '', `#/${l.id}/practice/${k}`); head(); ask(); } };
  function ask() {
    again.forEach(x => x.wait--); const i = again.findIndex(x => x.wait <= 0), kind = i >= 0 ? again.splice(i, 1)[0].kind : undefined, q = make(l, level, kind, last); last = (q.ask || '') + q.q;
    onKey = card($('#card'), q, first => {
      const pass = P.answer(l.id, level, first); if (!first) again.push({ kind: q.kind, wait: 2 }); head();
      if (!pass) return { label: 'Next', go: ask };
      const stay = { label: 'Stay here', go: ask };
      if (level < 3) return { text: `**Level ${level} passed.**${level === 1 ? ' The topic comes back tomorrow for a short review.' : ''}`, label: `On to level ${level + 1}`, go: () => $(`[data-l="${level + 1}"]`).click(), other: stay };
      const next = LESSONS.slice(IDS.indexOf(l.id) + 1).find(x => P.of(x.id).lv < 3); return { text: `**${l.name}: finished.** Short reviews will keep it fresh.`, label: next ? `Next: ${next.name}` : 'To the map', go: () => go(next ? `#/${next.id}` : '#/'), other: stay };
    });
    main.scrollTop = 0;
  }
  head(); ask();
}

// ---------------------------------------------------------------- review: two questions for each topic that is due
function review() {
  const ids = P.due(IDS).slice(0, 6), all = [...ids, ...ids.slice().sort(() => R.flip() ? 1 : -1)], ok = Object.fromEntries(ids.map(id => [id, true])), total = all.length; let i = 0, right = 0;
  if (!ids.length) { main.innerHTML = '<section class="quiz"><h1>Nothing to review</h1><p>Topics you have passed come back here after a day, then after longer and longer breaks.</p><p><button class="go" data-go="#/">To the map</button></p></section>'; return; }
  main.innerHTML = '<section class="quiz"><div class="bar"><i></i></div><p class="dim" id="topic"></p><div id="card"></div></section>';
  const end = () => { const weak = ids.filter(id => !ok[id]); main.innerHTML = `<section class="quiz"><h1>${right} of ${total} right</h1>${weak.length ? `<p>Worth another look. These come back tomorrow:</p><div class="topics">${weak.map(id => `<a href="#/${id}">${ring(P.of(id).lv)}<span><b>${byId[id].name}</b><small>${byId[id].line}</small></span></a>`).join('')}</div>` : '<p>All of it is still there. These topics now rest longer before they come back.</p>'}<p><button class="go" data-go="#/">To the map</button></p></section>`; };
  const ask = () => {
    if (i >= total) return end();
    const id = all[i], l = byId[id]; $('.bar i').style.width = i / total * 100 + '%'; $('#topic').textContent = `${l.name} · ${i + 1} of ${total}`;
    onKey = card($('#card'), make(l, Math.max(1, P.of(id).lv)), first => { P.counted(); first ? right++ : ok[id] = false; if (all.indexOf(id, i + 1) < 0) P.reviewed(id, ok[id]); i++; return { label: i < total ? 'Next' : 'Finish', go: ask }; });
    main.scrollTop = 0;
  };
  ask();
}

// ---------------------------------------------------------------- frame
function route() {
  const [id, part, i] = location.hash.replace(/^#\/?/, '').split('/'), l = byId[id]; onKey = null;
  $('#back').hidden = !l && id !== 'review'; $('#more').hidden = !!l || id === 'review'; $('#title').textContent = l ? l.name : id === 'review' ? 'Review' : 'Mathbook'; document.title = l ? `${l.name} · Mathbook` : 'Mathbook';
  $('#part').hidden = !l; if (l) $('#part').innerHTML = [['learn', 'Learn'], ['practice', 'Practise']].map(([k, t]) => `<a href="#/${l.id}/${k}"${(part === 'practice') === (k === 'practice') ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  main.scrollTop = 0;
  if (l) part === 'practice' ? practice(l, +i) : learn(l, +i); else if (id === 'review') review(); else home();
}
addEventListener('hashchange', route);
addEventListener('keydown', e => { if (!e.ctrlKey && !e.metaKey && !e.altKey && !$('dialog[open]')) onKey?.(e); });
document.addEventListener('click', e => { const h = e.target.closest?.('[data-go]'); if (h) go(h.dataset.go); });
$('#back').onclick = () => go('#/');

// Progress lives on this device; the dialog carries it to another one as text.
const dlg = $('#dlg'), box = $('#code'), note = $('#dlgNote');
$('#more').onclick = () => { box.value = ''; note.textContent = ''; dlg.showModal(); };
$('#copy').onclick = async () => { const t = P.text(); try { await navigator.clipboard.writeText(t); note.textContent = 'Copied. Send it to your other device and paste it there.'; } catch { box.value = t; box.select(); note.textContent = 'Copy the text in the box.'; } };
$('#paste').onclick = () => { if (!box.value.trim()) { note.textContent = 'Paste the text from the other device into the box first.'; return; } if (P.join(box.value)) { note.textContent = 'Done. Both are joined, the higher level counts.'; box.value = ''; route(); } else note.textContent = 'That is not progress from Mathbook.'; };
$('#close').onclick = () => dlg.close();

route();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
