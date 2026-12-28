// Shows one presentation PDF, a slide at a time. The PDF comes from the list in decks.js.
const $ = id => document.getElementById(id);
const deck = window.DECKS.find(d => d.folder === document.body.dataset.deck);
const live = window.DECKS.filter(d => d.live);

// One menu item for each live presentation. A single item needs no menu.
$('decks').hidden = live.length < 2;
for (const d of live) {
  const a = document.createElement('a');
  a.href = `../${d.folder}/`;
  a.textContent = d.menu;
  if (d === deck) a.setAttribute('aria-current', 'page');
  $('decks').firstElementChild.append(a);
}

const viewer = $('viewer'), stage = $('stage'), canvas = $('page');
let pdf, page = 1, task, run = 0;

async function draw() {
  if (!stage.clientWidth) return; // hidden until the visitor signs up
  const mine = ++run;
  $('count').textContent = `${page} of ${pdf.numPages}`;
  $('prev').disabled = page === 1;
  $('next').disabled = page === pdf.numPages;
  task?.cancel();
  const p = await pdf.getPage(page);
  if (mine !== run) return;
  const base = p.getViewport({ scale: 1 });
  const fit = Math.min(stage.clientWidth / base.width, stage.clientHeight / base.height);
  // At least 1.5 times the screen size, so that text stays sharp when someone zooms in on a phone.
  const view = p.getViewport({ scale: Math.min(fit * Math.max(devicePixelRatio, 1.5), 2560 / base.width) });
  const next = document.createElement('canvas');
  next.width = view.width;
  next.height = view.height;
  task = p.render({ canvas: next, viewport: view });
  try { await task.promise } catch (e) { if (e.name === 'RenderingCancelledException') return; throw e }
  if (mine !== run) return;
  canvas.width = next.width;
  canvas.height = next.height;
  canvas.getContext('2d').drawImage(next, 0, 0);
  $('msg').hidden = true;
  const text = await p.getTextContent();
  if (mine === run) $('text').textContent = text.items.map(i => i.str).join(' ');
  history.replaceState(null, '', page > 1 ? `#${page}` : location.pathname);
}
const fail = e => {
  console.error(e);
  $('msg').hidden = false;
  $('msg').firstElementChild.textContent = 'The slides could not be shown here. You can open the PDF instead.';
};
const go = n => {
  if (!pdf) return;
  n = Math.min(Math.max(n, 1), pdf.numPages);
  if (n !== page) { page = n; draw().catch(fail) }
};

$('prev').onclick = () => go(page - 1);
$('next').onclick = () => go(page + 1);
addEventListener('keydown', e => {
  if (!stage.clientWidth || e.ctrlKey || e.metaKey || e.altKey) return;
  const to = { ArrowRight: page + 1, PageDown: page + 1, ArrowLeft: page - 1, PageUp: page - 1, Home: 1, End: pdf?.numPages }[e.key];
  if (to !== undefined) { e.preventDefault(); go(to) }
  if (e.key === 'Escape' && viewer.classList.contains('full')) toggleFull();
});
let x = null, y;
stage.addEventListener('touchstart', e => { x = e.touches.length === 1 ? e.touches[0].clientX : null; y = e.touches[0].clientY }, { passive: true });
stage.addEventListener('touchend', e => {
  if (x === null || window.visualViewport?.scale > 1.05) return;
  const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) go(page + (dx < 0 ? 1 : -1));
}, { passive: true });

// iPhones can't put a page element in full screen, so there it fills the window instead.
function toggleFull() {
  const fill = () => { viewer.classList.toggle('full'); label() };
  if (document.fullscreenElement) document.exitFullscreen();
  else if (viewer.requestFullscreen && !viewer.classList.contains('full')) viewer.requestFullscreen().catch(fill);
  else fill();
}
const label = () => $('full').textContent = document.fullscreenElement || viewer.classList.contains('full') ? 'Exit full screen' : 'Full screen';
$('full').onclick = toggleFull;
document.addEventListener('fullscreenchange', label);
let wait;
new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => pdf && draw().catch(fail), 150) }).observe(stage);

try {
  const lib = await import('./pdfjs/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('./pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  pdf = await lib.getDocument({ url: deck.pdf }).promise;
  page = Math.min(Math.max(parseInt(location.hash.slice(1)) || 1, 1), pdf.numPages);
  await draw();
} catch (e) { fail(e) }
