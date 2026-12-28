// Camera movement for the page banners. Each banner is one rendered picture plus a small map:
// red = how near each point is, green = water (1) or fire (0.5). Near things shift more than far ones,
// so the picture moves like a real camera. Without WebGL, or with reduced motion, the picture stays still.
{
  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FRAG = `precision highp float;varying vec2 v;uniform sampler2D img,map;uniform vec2 scale,shift,look;uniform float t,push,flip;
vec2 m(vec2 u){return vec2(flip>.5?1.-u.x:u.x,u.y);}
void main(){
  vec2 u=(v-shift)*scale+shift;
  u=(u-vec2(.6,.5))*.955+vec2(.6,.5);
  vec2 q=u;float d=0.;
  // Walk to the point that lands here once the camera has moved
  for(int i=0;i<6;i++){d=texture2D(map,m(q)).r;q=u-(look*d+(u-vec2(.62,.52))*push*d);}
  vec4 k=texture2D(map,m(q));
  float water=smoothstep(.8,.98,k.g),fire=smoothstep(.3,.45,k.g)*(1.-smoothstep(.55,.7,k.g));
  float near=.35+k.r;
  vec2 w=vec2(sin(q.y*420./near+t*1.3)+sin(q.y*190./near-t*.9+q.x*31.),cos(q.x*90.+t*1.1))*vec2(.0011,.0007)*near*water;
  vec3 c=texture2D(img,m(q+w)).rgb;
  c*=1.+fire*(.16*sin(t*9.+q.x*40.)+.12*sin(t*15.3));
  gl_FragColor=vec4(c,1.);
}`;
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });

  async function start(box) {
    const still = box.querySelector('img'), flip = box.hasAttribute('data-flip');
    const [img, map] = await Promise.all([load(still.currentSrc || still.src), load(box.dataset.map)]);
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s) }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    [img, map].forEach((pic, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v) });
    const u = n => gl.getUniformLocation(prog, n), U = { t: u('t'), look: u('look'), push: u('push'), scale: u('scale'), shift: u('shift') };
    gl.uniform1i(u('img'), 0); gl.uniform1i(u('map'), 1); gl.uniform1f(u('flip'), flip ? 1 : 0);

    // Same crop as the picture's object-fit: cover and object-position
    const size = () => {
      const w = box.clientWidth, h = box.clientHeight, r = Math.min(devicePixelRatio, 2); if (!w || !h) return;
      canvas.width = Math.min(w * r, 2400); canvas.height = canvas.width * h / w; gl.viewport(0, 0, canvas.width, canvas.height);
      const a = (w / h) / (img.width / img.height), [x, y] = getComputedStyle(still).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      gl.uniform2f(U.scale, Math.min(1, a), Math.min(1, 1 / a)); gl.uniform2f(U.shift, flip ? 1 - x : x, 1 - y);
    };
    let clock = 0, last = 0, id = 0, seen = false, mx = 0, my = 0, x = 0, y = 0;
    const draw = () => {
      x += (mx - x) * .05; y += (my - y) * .05;
      gl.uniform1f(U.t, clock); gl.uniform2f(U.look, Math.sin(clock * .22) * .008 + x * .012, Math.sin(clock * .17) * .002 - y * .004); gl.uniform1f(U.push, .03 - Math.cos(clock * .13) * .03);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = now => { id = requestAnimationFrame(loop); clock += Math.min(now - last, 60) / 1000; last = now; draw() };
    const run = () => { const go = seen && !document.hidden; if (go && !id) { last = performance.now(); id = requestAnimationFrame(loop) } else if (!go && id) { cancelAnimationFrame(id); id = 0 } };
    size(); draw(); canvas.setAttribute('aria-hidden', 'true'); box.append(canvas); requestAnimationFrame(() => canvas.classList.add('on'));
    new ResizeObserver(() => { size(); draw() }).observe(box);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() }).observe(box);
    document.addEventListener('visibilitychange', run);
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1 } }, { passive: true });
    canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(id); canvas.remove() });
  }
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches && !navigator.connection?.saveData) {
    const near = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); start(e.target).catch(err => console.warn('Banner stays still', err)) } }, { rootMargin: '300px' });
    document.querySelectorAll('.scene[data-map]').forEach(b => near.observe(b));
  }
}
