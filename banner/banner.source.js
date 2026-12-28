// The 3D street behind the page banners. Built with three.js into banner/banner.js.
// Use: <div class="scene" data-scene="hero" data-look="royal"><img src="..." alt=""></div>
// The picture inside shows first, and stays when the browser has no 3D or the visitor asked for less motion.
import {
  ACESFilmicToneMapping, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry,
  DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, RepeatWrapping,
  Scene, Shape, SphereGeometry, Sprite, SpriteMaterial, AdditiveBlending, SRGBColorSpace, TubeGeometry, Vector3, WebGLRenderer,
} from 'three';

const LOOKS = {
  // eXp palette, used on the guide pages
  royal: { sky: ['#0C0F24', '#132452', '#3E68B8'], fog: '#152450', sun: '#BCD0FF', fill: '#5F86D8', ground: '#0B1026', water: '#16316F',
    walls: ['#19469D', '#E2E3E4', '#4A74C4', '#C9D6EE', '#58595B', '#2B5BB8', '#F3F5F9', '#31447A', '#8FAEDF'], roof: '#141A36', trim: '#FFFFFF' },
  // Black and gold, used on the home page
  gold: { sky: ['#0b0d12', '#1b1c26', '#6b5334'], fog: '#1a1a20', sun: '#FFD9A0', fill: '#7484A8', ground: '#0c0d11', water: '#2b2a2c',
    walls: ['#8A6A35', '#D9CDB8', '#3A4150', '#B8965A', '#4A4038', '#EFE6D6', '#2A303C', '#A07B45', '#6E6A66'], roof: '#14151a', trim: '#F3EFE7' },
};
const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(2143);

function siding() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 64);
  for (let y = 0; y < 64; y += 16) { const f = g.createLinearGradient(0, y, 0, y + 16); f.addColorStop(0, '#8f8f8f'); f.addColorStop(.18, '#fff'); f.addColorStop(1, '#e9e9e9'); g.fillStyle = f; g.fillRect(0, y, 8, 16) }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
function glowMap() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  f.addColorStop(0, '#ffffffff'); f.addColorStop(.25, '#ffffff66'); f.addColorStop(1, '#ffffff00');
  g.fillStyle = f; g.fillRect(0, 0, 128, 128); return new CanvasTexture(c);
}

export function build(look) {
  const L = LOOKS[look] || LOOKS.royal, scene = new Scene();
  scene.fog = new Fog(L.fog, 26, 78);
  const std = (color, o = {}) => new MeshStandardMaterial({ color, roughness: .78, ...o });
  const add = (parent, geo, mat, x, y, z, shadow = true) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shadow; parent.add(m); return m };
  const box = (w, h, d) => new BoxGeometry(w, h, d);
  const lap = siding(), glow = glowMap();
  const trim = std(L.trim, { roughness: .6 }), roof = std(L.roof, { roughness: .9 }), dark = std('#1a1c26');
  const lit = ['#FFA94A', '#FF9A38', '#FFBE72'].map(c => new MeshStandardMaterial({ color: '#2a2116', emissive: c, emissiveIntensity: 1.15, roughness: .3 }));
  const unlit = std('#223052', { roughness: .12, metalness: .5 });

  // Sky
  const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256;
  { const g = sky.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, L.sky[0]); f.addColorStop(.42, L.sky[1]); f.addColorStop(.66, L.sky[2]); f.addColorStop(1, L.sky[1]); g.fillStyle = f; g.fillRect(0, 0, 4, 256) }
  const skyMap = new CanvasTexture(sky); skyMap.colorSpace = SRGBColorSpace;
  scene.background = skyMap;

  // Light
  scene.add(new HemisphereLight(L.fill, L.ground, 1.5));
  const sun = new DirectionalLight(L.sun, 3.1); sun.position.set(-13, 17, 15); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 20, bottom: -14, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  scene.add(sun);

  const halo = (x, y, z, size, color, a, parent = scene) => { const s = new Sprite(new SpriteMaterial({ map: glow, color, transparent: true, opacity: a, blending: AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); parent.add(s); return s };

  // One gabled house, front facing +z, with its base at y = 0
  function house(w, h, d, color, floors, cols, door) {
    const g = new Group(), rise = w * .62, wallMap = lap.clone(); wallMap.repeat.set(1, h * 1.5); wallMap.needsUpdate = true;
    const wall = std(color, { map: wallMap });
    const s = new Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(0, h + rise); s.lineTo(-w / 2, h); s.closePath();
    const front = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    const uv = front.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), front.attributes.position.getY(i) / h);
    add(g, front, wall, 0, 0, -d);
    // Two roof slabs with an overhang, and white boards along the gable
    const len = Math.hypot(w / 2, rise) + .32, a = Math.atan2(rise, w / 2);
    for (const k of [-1, 1]) {
      const r = add(g, box(len, .14, d + .5), roof, k * (w / 4 + .06), h + rise / 2 + .02, -d / 2); r.rotation.z = -k * a;
      const b = add(g, box(len, .17, .07), trim, k * (w / 4 + .06), h + rise / 2 + .02, .27); b.rotation.z = -k * a;
      add(g, box(.13, h, .13), trim, k * w / 2, h / 2, 0);
    }
    add(g, box(w + .2, .34, d + .16), dark, 0, -.1, -d / 2);
    add(g, box(.5, 1.5, .5), std('#6b3f36'), w * .27, h + rise * .82, -d * .6);
    const window = (x, y, ww, hh, on) => {
      add(g, box(ww + .18, hh + .18, .09), trim, x, y, .04);
      add(g, box(ww, hh, .05), on ? lit[Math.floor(rand() * 3)] : unlit, x, y, .08, false);
      add(g, box(.05, hh, .04), trim, x, y, .115, false); add(g, box(ww, .05, .04), trim, x, y, .115, false);
      add(g, box(ww + .34, .08, .2), trim, x, y - hh / 2 - .12, .09);
    };
    const fh = h / floors;
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * (w / cols) * .92;
      if (f === 0 && c === door) {
        for (let i = 0; i < 3; i++) add(g, box(1.25, .16, .3 * (3 - i)), std('#9aa2b4'), x, .08 + i * .16, .15 * (3 - i));
        add(g, box(1.02, 1.94, .1), trim, x, 1.4, .04); add(g, box(.8, 1.7, .08), std(look === 'gold' ? '#7a1f1f' : '#0C0F24', { roughness: .35 }), x, 1.34, .08);
        add(g, box(.8, .22, .06), lit[0], x, 2.3, .09, false); add(g, box(1.4, .1, .62), trim, x, 2.55, .3); add(g, new SphereGeometry(.045, 8, 8), lit[1], x + .28, 1.3, .15, false);
        halo(x, 2.2, .5, 2, '#FFC87A', .4, g);
      } else window(x, fh * f + fh * .56 + (f ? 0 : .12), Math.min(.72, w / cols * .5), fh * .46, rand() < .68);
    }
    window(0, h + rise * .36, .52, .72, true);
    return g;
  }

  // A row of houses stepping down the hill to the harbour
  const spec = [[3.1, 4.6, 2, 2, 1], [2.9, 6, 3, 2, 0], [3.5, 4.2, 2, 3, 1], [2.8, 6.4, 3, 2, 1], [3.4, 4.7, 2, 2, 0], [3, 5.8, 3, 2, 1], [3.6, 4.1, 2, 3, 2], [2.8, 5.6, 3, 2, 0], [3.2, 4.3, 2, 2, 1]];
  const slope = x => -(x + 15) * .085, row = new Group(); let x = -15.5;
  spec.forEach(([w, h, f, c, d], i) => { const o = house(w, h, 5, L.walls[i], f, c, d); o.position.set(x + w / 2, slope(x + w / 2) + .1, 0); row.add(o); x += w + .22 });
  // Low houses behind, for depth
  for (let i = 0; i < 9; i++) { const o = house(3, 3 + rand() * 2, 4, L.walls[(i * 4 + 2) % 9], 2, 2, -1); o.position.set(-15 + i * 3.7, slope(-15 + i * 3.7) + 2.2 - i * .12, -9 - rand() * 2); row.add(o) }
  scene.add(row);

  // Hill, sidewalk and street, tilted with the slope
  const hill = new Group(); hill.rotation.z = -Math.atan(.085); hill.position.set(-15, 0, 0); scene.add(hill);
  add(hill, box(36, 3, 14), std('#26324f'), 13, -1.52, -6.6); add(hill, box(36, .24, 1.9), std('#8b95ab'), 13, -.02, 1.15); add(hill, box(36, .5, 6.2), std('#1a2036', { roughness: .45, metalness: .2 }), 13, -.32, 5.1); add(hill, box(36, .24, 1.7), std('#8b95ab'), 13, -.02, 9);
  const dash = new InstancedMesh(box(1, .02, .1), std('#dfe5f2'), 15), m4 = new Matrix4(); for (let i = 0; i < 15; i++) dash.setMatrixAt(i, m4.makeTranslation(-4 + i * 2.3, -.05, 5.1)); hill.add(dash);

  // Street lamps
  const lampAt = (lx, lz) => { const g = new Group(); g.position.set(lx, slope(lx) + .1, lz); add(g, new CylinderGeometry(.045, .07, 3.3, 10), dark, 0, 1.65, 0); add(g, box(.34, .07, .34), dark, 0, 3.72, 0); add(g, new CylinderGeometry(.13, .09, .36, 10), lit[2], 0, 3.5, 0, false); halo(0, 3.5, .1, 3.4, '#FFCB80', .55, g); scene.add(g) };
  [-12.2, -5.4, 1.6, 8.4].forEach(v => lampAt(v, 1.8));
  [[-5.4, 1], [1.6, 1], [8.4, .9]].forEach(([v, i]) => { const p = new PointLight('#FFC070', 22 * i, 9, 1.9); p.position.set(v, slope(v) + 3.1, 3.1); scene.add(p) });

  // Trees
  const leaf = [std(look === 'gold' ? '#4d4a35' : '#2c5a72', { flatShading: true }), std(look === 'gold' ? '#6b5a35' : '#3a7390', { flatShading: true })];
  const tree = (tx, tz, s) => { const g = new Group(); g.position.set(tx, slope(tx), tz); g.scale.setScalar(s); add(g, new CylinderGeometry(.08, .12, 1.3, 7), std('#3a2c26'), 0, .6, 0); [[0, 1.8, 0, .8], [.45, 1.5, .15, .55], [-.42, 1.55, -.1, .58], [.05, 2.4, .05, .55]].forEach(([a, b, c, r], i) => add(g, new IcosahedronGeometry(r, 1), leaf[i % 2], a, b, c)); scene.add(g) };
  tree(-8.8, 1.7, .8); tree(5.1, 1.7, .75); tree(14.8, .4, 1.15); tree(16.6, -2.4, 1.4); tree(-1.8, 9, .7);

  // Harbour, far shore and the bridge
  const waterGeo = new PlaneGeometry(190, 70, 90, 34); waterGeo.rotateX(-Math.PI / 2);
  const water = new Mesh(waterGeo, new MeshStandardMaterial({ color: L.water, roughness: .22, metalness: .55, flatShading: true })); water.position.set(26, -3.6, -36); scene.add(water);
  const far = std(look === 'gold' ? '#24252d' : '#1a2c5e', { roughness: 1 });
  for (let i = 0; i < 34; i++) { const h = 1.2 + rand() * rand() * 9, bx = -34 + i * 3.6 + rand(); add(scene, box(1.6 + rand() * 1.8, h, 2), far, bx, -3.4 + h / 2, -62 + rand() * 4, false); if (rand() < .8) add(scene, box(.16, .16, .1), lit[1], bx, -3 + h * .6, -57.6, false) }
  const steel = std(look === 'gold' ? '#b0915a' : '#7f9fdc', { roughness: .5 }), bz = -34, tw = [14, 40];
  for (const t of tw) { for (const k of [-1, 1]) add(scene, box(.55, 17, .55), steel, t, 4.4, bz + k * 1.5, false); for (const y of [3, 7.6, 12.4]) add(scene, box(.5, .5, 3.4), steel, t, y, bz, false); halo(t, 13.2, bz + 2, 3, '#FF8A6A', .7) }
  add(scene, box(120, .5, 3.4), steel, 27, .7, bz, false);
  const pos = [];
  for (const k of [-1, 1]) {
    const cable = (a, b, c) => { const cv = new CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => { const t = i / 16, u = a[0] + (b[0] - a[0]) * t; return new Vector3(u, a[1] * (1 - t) + b[1] * t - c * 4 * t * (1 - t), bz + k * 1.5) })); scene.add(new Mesh(new TubeGeometry(cv, 40, .11, 6), steel)); for (let i = 1; i < 26; i++) { const p = cv.getPoint(i / 26); if (p.y > 1.2) for (const [dx, y] of [[-.035, .8], [.035, .8], [.035, p.y], [-.035, .8], [.035, p.y], [-.035, p.y]]) pos.push(p.x + dx, y, p.z) } };
    cable([-10, 1.4], [14, 12.8], 2.2); cable([14, 12.8], [40, 12.8], 10.6); cable([40, 12.8], [64, 1.4], 2.2);
  }
  const hang = new BufferGeometry(); hang.setAttribute('position', new Float32BufferAttribute(pos, 3)); scene.add(new Mesh(hang, new MeshBasicMaterial({ color: steel.color, side: 2, transparent: true, opacity: .7 })));
  halo(47, 12, -70, 40, look === 'gold' ? '#FFC27A' : '#9DBDFF', .5); add(scene, new SphereGeometry(2.6, 32, 32), new MeshBasicMaterial({ color: look === 'gold' ? '#FFE3B5' : '#F4F7FF', fog: false }), 47, 12.6, -70, false);

  const base = waterGeo.attributes.position.array.slice();
  const tick = t => {
    const p = waterGeo.attributes.position; for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = Math.sin(base[i * 3] * .55 + t * .9) * .11 + Math.cos(base[i * 3 + 2] * .8 + base[i * 3] * .2 + t * .7) * .1;
    p.needsUpdate = true; waterGeo.computeVertexNormals();
  };
  return { scene, tick };
}

// Where the camera stands: [position, target, field of view, shift of the picture to the right]
export const SHOTS = {
  hero: { at: [-7, 4.6, 22], to: [7.5, 1.4, -6], fov: 36, shift: .12 },
  up: { at: [16.5, 3.6, 21], to: [1.5, 1.6, -4], fov: 34, shift: .17 },
  strip: { at: [-5, 3.8, 20], to: [9, .9, -7], fov: 26, shift: .14 },
  door: { at: [6.6, 1.2, 10.5], to: [.8, 1.9, -1], fov: 40, shift: .1 },
};
export function start(el, still) {
  const canvas = document.createElement('canvas'), small = innerWidth < 761;
  const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: !!still });
  gl.setPixelRatio(still || Math.min(devicePixelRatio, small ? 1.5 : 1.75)); gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true;
  const { scene, tick } = build(el.dataset.look), shot = SHOTS[el.dataset.scene] || SHOTS.hero, cam = new PerspectiveCamera(shot.fov, 1, .5, 200);
  const to = new Vector3(...shot.to), at = new Vector3(...shot.at); let mx = 0, my = 0, sx = 0, sy = 0;
  const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; const wide = w / h > 1.25; cam.fov = wide ? shot.fov : shot.fov * 1.12; if (wide) cam.setViewOffset(w, h, -w * shot.shift, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix() };
  const draw = t => { sx += (mx - sx) * .04; sy += (my - sy) * .04; cam.position.set(at.x + Math.sin(t * .16) * 1.1 + sx * 1.8, at.y + Math.sin(t * .11) * .3 - sy * .7, at.z); cam.lookAt(to); tick(t); gl.render(scene, cam) };
  size(); canvas.setAttribute('aria-hidden', 'true'); el.append(canvas); draw(0);
  if (still) return;
  requestAnimationFrame(() => canvas.classList.add('on'));
  new ResizeObserver(() => { size(); draw(clock) }).observe(el);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1 } }, { passive: true });
  // Draws only while the banner is on screen, at up to 40 frames a second
  let clock = 0, last = 0, seen = false, id = 0;
  const loop = now => { id = requestAnimationFrame(loop); const d = now - last; if (d < 24) return; last = now; clock += Math.min(d, 60) / 1000; draw(clock) };
  const run = () => { const go = seen && !document.hidden; if (go && !id) { last = performance.now(); id = requestAnimationFrame(loop) } else if (!go && id) { cancelAnimationFrame(id); id = 0 } };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() }).observe(el);
  document.addEventListener('visibilitychange', run);
  canvas.addEventListener('webglcontextlost', () => { canvas.remove(); cancelAnimationFrame(id); seen = false });
}
if (!window.BANNER_STILL) {
  // Each banner is built when it is about to come into view
  const go = () => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData) return;
    const near = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); try { start(e.target) } catch (err) { console.warn('3D banner off', err) } } }, { rootMargin: '300px' });
    document.querySelectorAll('.scene[data-scene]').forEach(el => near.observe(el));
  };
  document.readyState === 'complete' ? go() : addEventListener('load', go);
} else window.startBanner = start;
