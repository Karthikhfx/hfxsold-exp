// The map at the top of the subdivisions page. Every pin comes from an <article class="sub"> in index.html:
// data-at is its latitude,longitude. Edit the article and the map, the side list and the numbers follow.
import { MAP } from './basemap.js?v=1';
const $ = i => document.getElementById(i), view = $('view'), side = $('side');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e };
const at = (lat, lon) => [(lon - MAP.lon0) * MAP.kx, (MAP.lat0 - lat) * MAP.ky];

const subs = [...document.querySelectorAll('.sub')].map((a, i) => {
  const [x, y] = at(...a.dataset.at.split(',').map(Number));
  return { id: a.id, n: i + 1, name: a.querySelector('h3 span').textContent, place: a.dataset.place, area: a.closest('.area').id, x, y, a };
});
const PLACES = [['Halifax', 44.648, -63.59], ['Dartmouth', 44.668, -63.548], ['Bedford', 44.729, -63.662], ['Lower Sackville', 44.771, -63.68], ['Fall River', 44.812, -63.617], ['Hammonds Plains', 44.737, -63.79], ['Timberlea', 44.659, -63.752], ['Spryfield', 44.612, -63.625], ['Cole Harbour', 44.672, -63.478], ['Porters Lake', 44.735, -63.312], ['Tantallon', 44.69, -63.875], ['Whites Lake', 44.53, -63.745], ['Halifax Airport', 44.88, -63.515], ['Sambro', 44.48, -63.6], ['Atlantic Ocean', 44.52, -63.42, 'wet']]
  .map(([t, lat, lon, c]) => { const [x, y] = at(lat, lon), e = el('span', { className: 'place ' + (c || ''), textContent: t }); e.setAttribute('aria-hidden', 'true'); return { x, y, e } });

const svg = `<svg aria-hidden="true" preserveAspectRatio="none">${['lakes', 'sea', 'street', 'minor', 'main', 'motorway'].map(k => `<path class="${k}" d="${MAP[k]}"/>`).join('')}${Object.values(MAP.own).map(d => `<path class="own" d="${d}"/>`).join('')}</svg>`;
view.insertAdjacentHTML('afterbegin', svg);
const pic = view.querySelector('svg'), pins = el('div'), lbl = el('div', { className: 'lbl', hidden: true });
view.append(...PLACES.map(p => p.e), pins, lbl);

let area = 'all', chosen = null, V = { x: 0, y: 0, s: 1 }, run = 0, drawn = '';
const size = () => [view.clientWidth, view.clientHeight], MAX = 9;
const hold = v => { // keep the view inside the drawn map
  const [w, h] = size(), s = Math.min(MAX, Math.max(v.s, w / MAP.w, h / MAP.h)), cx = w / s / 2, cy = h / s / 2;
  return { s, x: Math.min(MAP.w - cx, Math.max(cx, v.x)), y: Math.min(MAP.h - cy, Math.max(cy, v.y)) };
};
const shown = () => subs.filter(d => area === 'all' || d.area === area);
const fit = list => {
  const [w, h] = size(), xs = list.map(d => d.x), ys = list.map(d => d.y), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), pad = w < 600 ? 80 : 130;
  return hold({ x: (a + b) / 2, y: (c + d) / 2, s: Math.min(3.4, Math.max(40, w - pad) / Math.max(b - a, 1), Math.max(40, h - pad) / Math.max(d - c, 1)) });
};
function draw() {
  const [w, h] = size(); if (!w) return;
  const px = d => [(d.x - V.x) * V.s + w / 2, (d.y - V.y) * V.s + h / 2];
  pic.setAttribute('viewBox', `${V.x - w / V.s / 2} ${V.y - h / V.s / 2} ${w / V.s} ${h / V.s}`);
  view.classList.toggle('close', V.s > 2.2);
  const groups = [];
  for (const d of shown()) {
    const [x, y] = px(d), g = d !== chosen && groups.find(g => g.d[0] !== chosen && Math.abs(g.x - x) < (w < 600 ? 52 : 40) && Math.abs(g.y - y) < (w < 600 ? 42 : 34));
    if (g) { g.d.push(d); g.x += (x - g.x) / g.d.length; g.y += (y - g.y) / g.d.length } else groups.push({ x, y, d: [d] });
  }
  const key = groups.map(g => g.d.map(d => d.n).join()).join('|') + chosen?.n;
  if (key !== drawn) { // rebuild the buttons only when the grouping changes, so focus and clicks survive
    drawn = key; const had = pins.contains(document.activeElement) && document.activeElement.dataset.n;
    pins.replaceChildren(...groups.map(g => {
      const one = g.d.length === 1, b = el('button', { type: 'button', className: one ? 'pin' : 'pin many', textContent: one ? g.d[0].n : g.d.length + ' here' });
      b.dataset.n = g.d[0].n; b.setAttribute('aria-label', one ? g.d[0].name : `${g.d.length} subdivisions: ${g.d.map(d => d.name).join(', ')}. Zoom in`);
      if (one) b.setAttribute('aria-pressed', g.d[0] === chosen);
      b.onclick = () => one ? choose(g.d[0]) : fly(fit(g.d).s > V.s * 1.2 ? fit(g.d) : hold({ x: g.d[0].x, y: g.d[0].y, s: V.s * 2 }));
      b.onpointerenter = b.onfocus = () => { lbl.textContent = g.d.map(d => d.name).join(', '); lbl.hidden = false; b.label = true; place() };
      b.onpointerleave = b.onblur = () => { lbl.hidden = true; b.label = false };
      return b;
    }));
    if (had) pins.querySelector(`[data-n="${had}"]`)?.focus({ preventScroll: true });
    if (!pins.querySelector(':hover')) lbl.hidden = true;
  }
  const taken = groups.map((g, i) => { const b = pins.children[i]; b.style.transform = `translate(${g.x}px,${g.y}px) translate(-50%,-50%)`; b.at = [g.x, g.y]; const half = b.offsetWidth / 2; return [g.x - half, g.y - 17, g.x + half, g.y + 17] });
  for (const p of PLACES) { // a town name gives way to the pins and to other names
    const [x, y] = px(p), W = p.e.offsetWidth / 2 + 4, r = [x - W, y - 9, x + W, y + 9];
    const clear = r[0] > 0 && r[2] < w && r[1] > 0 && r[3] < h - 20 && !taken.some(t => t[0] < r[2] && t[2] > r[0] && t[1] < r[3] && t[3] > r[1]);
    p.e.style.visibility = clear ? 'visible' : 'hidden'; if (clear) { taken.push(r); p.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)` }
  }
  place();
}
function place() {
  const b = [...pins.children].find(b => b.label); if (!b?.at || lbl.hidden) return;
  const [w] = size(), W = lbl.offsetWidth, x = Math.max(6, Math.min(w - W - 6, b.at[0] - W / 2));
  lbl.style.transform = `translate(${x}px,${b.at[1] + (b.at[1] < 70 ? 26 : -26 - lbl.offsetHeight)}px)`;
}
function fly(to) {
  cancelAnimationFrame(run); const from = { ...V }, t0 = performance.now(), ms = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 550;
  const step = now => {
    const t = ms ? Math.min(1, Math.max(0, now - t0) / ms) : 1, e = 1 - (1 - t) ** 3, s = from.s * (to.s / from.s) ** e;
    const k = Math.abs(to.s - from.s) < 1e-6 ? e : (1 / from.s - 1 / s) / (1 / from.s - 1 / to.s);
    V = hold({ s, x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }); draw(); if (t < 1) run = requestAnimationFrame(step);
  };
  run = requestAnimationFrame(step);
}
function list() {
  side.replaceChildren(el('ol', {}, ...shown().map(d => { const b = el('button', { type: 'button' }, el('b', { textContent: d.n }), d.name, el('span', { textContent: d.place })); b.onclick = () => choose(d); return el('li', {}, b) })));
  side.scrollTop = 0;
}
function choose(d, focus = true) {
  chosen = d;
  if (!d) { list(); fly(fit(shown())); return }
  if (area !== 'all' && area !== d.area) press('all');
  const back = el('button', { type: 'button', className: 'back', textContent: 'Back to the list' }), ask = d.a.querySelector('.ask').cloneNode(true);
  ask.className = 'btn g'; ask.textContent = 'Ask about homes here';
  back.onclick = () => { const n = d.n; choose(null); [...side.querySelectorAll('li button')].find(b => b.querySelector('b').textContent == n)?.focus() };
  const box = el('div', { className: 'one sub', style: 'border:0' }, back, el('h2', { textContent: d.name }), d.a.querySelector('p').cloneNode(true), d.a.querySelector('dl').cloneNode(true), ask);
  side.replaceChildren(box); side.scrollTop = 0; if (focus) back.focus({ preventScroll: true });
  if (view.getBoundingClientRect().top < 0) $('map').scrollIntoView();
  fly(hold({ x: d.x, y: d.y, s: 3.6 }));
}
function press(id) { area = id; document.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.area === id)) }
document.querySelectorAll('.pick button').forEach(b => b.onclick = () => { press(b.dataset.area); choose(null) });
subs.forEach(d => { const b = d.a.querySelector('.see'); b.hidden = false; b.onclick = () => { press('all'); choose(d, false); $('map').scrollIntoView() } });
$('in').onclick = () => fly(hold({ ...V, s: V.s * 1.8 })); $('out').onclick = () => fly(hold({ ...V, s: V.s / 1.8 }));

// Drag to move, pinch to zoom. The mouse wheel keeps scrolling the page unless Ctrl or Cmd is held.
const zoomAt = (x, y, f) => { const [w, h] = size(), s = hold({ ...V, s: V.s * f }).s, k = 1 / V.s - 1 / s; V = hold({ s, x: V.x + (x - w / 2) * k, y: V.y + (y - h / 2) * k }); draw() };
const P = new Map();
view.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) return; cancelAnimationFrame(run); P.set(e.pointerId, [e.clientX, e.clientY]); view.setPointerCapture(e.pointerId); view.classList.add('drag') });
view.addEventListener('pointermove', e => {
  const was = P.get(e.pointerId); if (!was) return; const now = [e.clientX, e.clientY], other = [...P].find(([i]) => i !== e.pointerId)?.[1];
  V = hold({ ...V, x: V.x - (now[0] - was[0]) / V.s / P.size, y: V.y - (now[1] - was[1]) / V.s / P.size });
  P.set(e.pointerId, now);
  if (other) { const r = view.getBoundingClientRect(); zoomAt((now[0] + other[0]) / 2 - r.left, (now[1] + other[1]) / 2 - r.top, Math.hypot(now[0] - other[0], now[1] - other[1]) / Math.max(1, Math.hypot(was[0] - other[0], was[1] - other[1]))) } else draw();
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(t, e => { P.delete(e.pointerId); if (!P.size) view.classList.remove('drag') });
view.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const r = view.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * .005)) }, { passive: false });

list(); V = fit(subs); draw(); view.classList.add('on');
let last = size().join(); new ResizeObserver(() => { const now = size().join(); if (now === last) return; last = now; V = chosen ? hold(V) : fit(shown()); draw() }).observe(view);
const open = () => { const d = subs.find(d => '#' + d.id === location.hash); if (d) choose(d, false) };
addEventListener('hashchange', open); open();
