// The road as a line map: one trunk, and branches that leave it where you know enough.
const TRUNK = ['numbers', 'algebra', 'functions', 'trig'];
const BRANCH = [['stats', 1], ['calculus', 2], ['space', 3], ['audio', 3]];     // [stage, leaves after trunk stop]

// stages: [{ id, name }], done: finished share of each stage by id, pick: the open stage
export function drawMap(W, stages, done, pick) {
  const name = id => stages.find(s => s.id === id).name, wide = W >= 620, at = {};
  let lines = '', stops = '', h;
  if (wide) {
    const end = W - 124, g = (end - 50 - 70) / 4, ys = { stats: 212, calculus: 44, space: 94, audio: 162 }, y = 128; h = 246;
    TRUNK.forEach((id, i) => at[id] = [50 + i * g, y]);
    for (const [id, i] of BRANCH) { const x = 50 + i * g + (i === 3 ? 62 : g * .42), d = Math.abs(ys[id] - y); at[id] = [end, ys[id], 1]; lines += `<path class="line ${id}" d="M${50 + i * g} ${y}H${x}L${x + d} ${ys[id]}H${end}"/>`; }
    lines += `<path class="line trunk" d="M50 ${y}H${50 + 3 * g + 62}"/>` + TRUNK.map((id, i) => done[id] ? `<path class="line done" d="M${50 + i * g} ${y}h${(i < 3 ? g : 62) * done[id]}"/>` : '').join('');
  } else {
    const x = 20, end = Math.round(W * .54), row = { numbers: 0, algebra: 1.5, stats: 2.5, functions: 3.5, calculus: 4.5, trig: 5.5, space: 6.5, audio: 7.5 }, Y = id => 20 + row[id] * 31; h = Y('audio') + 20;
    TRUNK.forEach(id => at[id] = [x, Y(id), 1]);
    for (const [id, i] of BRANCH) { const y = Y(id); at[id] = [end, y, 1]; lines += `<path class="line ${id}" d="M${x} ${at[TRUNK[i]][1]}V${y - 14}L${x + 14} ${y}H${end}"/>`; }
    lines += `<path class="line trunk" d="M${x} ${Y('numbers')}V${Y('space') - 15}"/>` + TRUNK.map((id, i) => done[id] ? `<path class="line done" d="M${x} ${Y(id)}v${((i < 3 ? Y(TRUNK[i + 1]) : Y('space') - 15) - Y(id)) * done[id]}"/>` : '').join('');
  }
  for (const s of stages) {
    const [x, y, side] = at[s.id], w = side ? 150 : 110, low = wide && s.id === 'trig';      // this label sits below, clear of the calculus line
    stops += `<g class="stop ${s.id}" data-stage="${s.id}" tabindex="0" role="button" aria-pressed="${s.id === pick}" aria-label="${name(s.id)}"><rect class="hit" x="${side ? x - 18 : x - w / 2}" y="${side ? y - 15 : low ? y - 20 : y - 44}" width="${w}" height="${side ? 30 : 64}"/><circle cx="${x}" cy="${y}" r="9"/><text x="${side ? x + 19 : x}" y="${side ? y + 5.5 : low ? y + 32 : y - 22}" class="${side ? 'l' : ''}">${name(s.id)}</text></g>`;
  }
  return `<svg class="viz map" viewBox="0 0 ${W} ${h}" style="height:${h}px">${lines}${stops}</svg>`;
}
