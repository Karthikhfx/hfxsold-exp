// Nova Scotia map with monthly home sales. Figures are in stats.js, outlines in regions.js.
import {REGIONS} from './regions.js?v=1';
import {MONTHS} from './stats.js?v=1';

const $=s=>document.querySelector(s), stage=$('#stage');
const NAMES=['January','February','March','April','May','June','July','August','September','October','November','December'];
const num=n=>n.toLocaleString('en-CA'), usd=n=>'$'+num(n), key=(y,m)=>`${y}-${String(m).padStart(2,'0')}`, long=k=>`${NAMES[k.slice(5)-1]} ${k.slice(0,4)}`;
const keys=Object.keys(MONTHS).sort(), last=keys.at(-1);
let month=last, area='halifax', scene;

// Controls
const years=[...new Set(keys.map(k=>k.slice(0,4)))].reverse();
$('#yr').innerHTML=years.map(y=>`<option>${y}</option>`).join('');
$('#mo').innerHTML=NAMES.map((n,i)=>`<option value="${i+1}">${n}</option>`).join('');
$('#yr').onchange=$('#mo').onchange=()=>{const y=$('#yr').value;let k=key(y,$('#mo').value);
  if(!MONTHS[k])k=keys.filter(x=>x.startsWith(y)).at(-1);month=k;draw()};
const tags=REGIONS.map(r=>{const b=document.createElement('button');b.type='button';b.onclick=()=>pick(r.id);stage.append(b);return b});
function pick(id){area=id;draw()}

function draw(){
  const r=REGIONS.find(x=>x.id===area), d=MONTHS[month], [sold,price]=d[area], y=+month.slice(0,4), m=+month.slice(5);
  const before=MONTHS[key(y-1,m)], own=d.forSale?.[area];
  $('#yr').value=y;$('#mo').value=m;
  [...$('#mo').options].forEach(o=>o.disabled=!MONTHS[key(y,o.value)]);
  REGIONS.forEach((x,i)=>{tags[i].innerHTML=`${innerWidth<600?x.name.replace(' Nova Scotia',''):x.name}<b>${num(MONTHS[month][x.id][0])}</b>`;tags[i].ariaPressed=x.id===area;tags[i].ariaLabel=`${x.name}, ${MONTHS[month][x.id][0]} homes sold in ${long(month)}`});
  const top=Math.max(...keys.map(k=>MONTHS[k][area][0]));
  $('#facts').innerHTML=`<div><h3>${r.name}</h3><p class="m">${r.places}</p></div>
<dl><div><dt>Homes sold</dt><dd class="n">${num(sold)}</dd><dd class="s">${before?`${num(before[area][0])} in ${long(key(y-1,m))}`:`in ${long(month)}`}</dd></div>
<div><dt>Average price</dt><dd class="n">${usd(price)}</dd><dd class="s">${before?`${usd(before[area][1])} a year earlier`:'homes sold that month'}</dd></div>
<div style="grid-column:1/-1"><dt>Homes for sale, ${own==null?'all of Nova Scotia':r.name}</dt><dd class="n">${num(own??d.active)}</dd><dd class="s">at the end of ${long(month)}${own==null?'. Not published for each area.':''}</dd></div></dl>
<div><p class="cap">Homes sold each month in ${y}</p><div class="bars">${NAMES.map((n,i)=>{const k=key(y,i+1),v=MONTHS[k]?.[area][0];
  return `<button type="button" data-k="${k}" aria-pressed="${k===month}" ${v==null?'disabled':''} aria-label="${n} ${y}: ${v==null?'not published yet':num(v)+' homes sold'}">${v==null?'':`<span>${n}: ${num(v)}</span>`}<i style="height:${v==null?2:Math.round(v/top*88)}px"></i>${n[0]}</button>`}).join('')}</div></div>
<a class="btn g" href="#contact">Ask about ${r.name}</a>`;
  $('#facts .btn').onclick=()=>{const t=$('#t');if(!t.value||t.value===t.dataset.auto)t.value=t.dataset.auto=`I'd like to know more about the ${r.name} market.`};
  $('#tbl').innerHTML=`<table><thead><tr><th scope="col">${long(month)}</th><th scope="col">Homes sold</th><th scope="col">Average price</th></tr></thead><tbody>${[...REGIONS,{id:'all',name:'All of Nova Scotia'}].map(x=>`<tr><th scope="row">${x.name}</th><td>${num(d[x.id][0])}</td><td>${usd(d[x.id][1])}</td></tr>`).join('')}</tbody></table>`;
  $('#srcm').textContent=long(month);
  scene?.update();
}
$('#facts').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){month=b.dataset.k;draw();$(`#facts [data-k="${month}"]`).focus({preventScroll:true})}});
draw();

// 3D view, loaded when the section is close to the screen.
new IntersectionObserver((es,o)=>{if(es.some(e=>e.isIntersecting)){o.disconnect();import('./three/three.min.js').then(build).catch(()=>{scene=null;stage.classList.add('flat');tags.forEach(b=>b.style.transform='')})}},{rootMargin:'600px'}).observe(stage);

function build(T){
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const gl=new T.WebGLRenderer({antialias:true,alpha:true});
  gl.toneMapping=T.ACESFilmicToneMapping;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
  gl.domElement.setAttribute('aria-hidden','true');stage.prepend(gl.domElement);
  const world=new T.Scene(), turn=new T.Group(), cam=new T.PerspectiveCamera(28,1,10,400);world.add(turn);
  world.add(new T.HemisphereLight('#a9bbdd','#2a2119',1.5));
  const sun=new T.DirectionalLight('#ffd9a0',4.2);sun.position.set(-34,38,16);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:130});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;sun.shadow.radius=5;world.add(sun);
  const rim=new T.DirectionalLight('#6f93d8',1.6);rim.position.set(30,16,-30);world.add(rim);

  // Sea: soft depth bands that follow the coast, fading out into the page.
  const S=1024,W=80,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
  const at=v=>v*S/W, trace=()=>{g.beginPath();REGIONS.forEach(r=>r.shape.forEach(([o])=>{for(let i=0;i<o.length;i+=2)g[i?'lineTo':'moveTo'](S/2+at(o[i]),S/2-at(o[i+1]));g.closePath()}))};
  trace();g.lineJoin='round';
  [[13,'#1a2230'],[9.4,'#1d2839'],[6,'#213044'],[3,'#283b52'],[1,'#3b4f63']].forEach(([w,col])=>{g.strokeStyle=col;g.lineWidth=at(w);g.stroke()});
  const sea=new T.CanvasTexture(c);sea.colorSpace=T.SRGBColorSpace;sea.anisotropy=8;
  const flat=(mat,y)=>{const p=new T.Mesh(new T.PlaneGeometry(W,W),mat);p.rotation.x=-Math.PI/2;p.position.y=y;turn.add(p);return p};
  flat(new T.MeshBasicMaterial({map:sea,transparent:true,toneMapped:false}),-.04);
  flat(new T.ShadowMaterial({opacity:.5}),0).receiveShadow=true;

  const DARK=new T.Color('#2c3a55'), OVER=new T.Color('#566a8f'), GOLD=new T.Color('#e0ae55');
  const all=REGIONS.map((r,n)=>{
    const shapes=r.shape.map(([o,...holes])=>{const pts=a=>{const p=[];for(let i=0;i<a.length;i+=2)p.push(new T.Vector2(a[i],a[i+1]));return p};
      const s=new T.Shape(pts(o));holes.forEach(h=>s.holes.push(new T.Path(pts(h))));return s});
    const face=new T.MeshStandardMaterial({color:DARK.clone(),roughness:.62,metalness:.25}), side=new T.MeshStandardMaterial({color:'#1b2436',roughness:.5,metalness:.3});
    const mesh=new T.Mesh(new T.ExtrudeGeometry(shapes,{depth:1,bevelEnabled:false}),[face,side]);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.n=n;
    const line=new T.LineBasicMaterial({color:'#c9a45c',transparent:true,opacity:.55}), g=new T.Group();g.rotation.x=-Math.PI/2;g.add(mesh);
    r.shape.forEach(rs=>rs.forEach(a=>{const p=[];for(let i=0;i<a.length;i+=2)p.push(a[i],a[i+1],1.004);const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));g.add(new T.LineLoop(b,line))}));
    turn.add(g);return {r,g,mesh,face,side,line,h:.05,to:1,mix:0}});

  // Town lights, by longitude and latitude, on the area each town belongs to.
  const c2=document.createElement('canvas');c2.width=c2.height=64;const g2=c2.getContext('2d'), rg=g2.createRadialGradient(32,32,0,32,32,32);
  [[0,'#fff6dc'],[.12,'#ffe2a0'],[.3,'#ffb95088'],[1,'#ffb95000']].forEach(x=>rg.addColorStop(...x));g2.fillStyle=rg;g2.fillRect(0,0,64,64);
  const glow=new T.MeshBasicMaterial({map:new T.CanvasTexture(c2),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}), dot=new T.PlaneGeometry(1,1);
  [['halifax',-63.6,44.68,2],['halifax',-63.66,44.78,1.4],['halifax',-63.5,44.97,1.2],['valley',-64.4,45.05,1.6],['valley',-64.13,44.98,1.3],['valley',-65.05,44.93,1],['valley',-65.72,44.58,1],['south',-64.52,44.38,1.5],['south',-64.76,44.07,1],['south',-65.32,43.79,1],['yarmouth',-66.08,43.86,1.4],['northern',-63.28,45.36,1.7],['northern',-64.18,45.81,1.3],['northern',-62.65,45.58,1.6],['highland',-61.99,45.62,1.3],['highland',-61.38,45.64,1.1],['highland',-61.27,46.2,.9],['capebreton',-60.22,46.11,2],['capebreton',-60,46.18,1.4],['capebreton',-60.72,46.12,1]]
    .forEach(([id,lon,lat,s])=>{const m=new T.Mesh(dot,glow);m.scale.set(s,s,1);m.position.set((lon+63.1)*7.046,(lat-45.2)*10,1.01);m.renderOrder=2;all.find(a=>a.r.id===id).g.add(m)});

  let over=-1, ang=0, angTo=0, raf=0, w=0, h=0;
  const p=new T.Vector3();
  const OFFSHORE={halifax:[2,-10.5],south:[-6.5,-16]}; // on phones these names sit on the water beside their area
  function place(){ // names sit above their area, nudged apart when they would touch
    const done=[];
    all.map((a,i)=>{const [x,y]=w<600&&OFFSHORE[a.r.id]||a.r.label;p.set(x,a.h+.4,-y).applyMatrix4(turn.matrixWorld).project(cam);const b=tags[i];return {b,x:(p.x+1)/2*w,y:(1-p.y)/2*h-b.offsetHeight/2,bw:b.offsetWidth,bh:b.offsetHeight}})
      .sort((a,b)=>b.y-a.y).forEach(o=>{
        const fit=()=>{o.x=Math.min(w-o.bw/2-4,Math.max(o.bw/2+4,o.x))};fit();
        for(let t=0;t<6;t++){const q=done.find(q=>Math.abs(q.x-o.x)<(q.bw+o.bw)/2+4&&Math.abs(q.y-o.y)<(q.bh+o.bh)/2+4);if(!q)break;o.y=q.y-(q.bh+o.bh)/2-5}
        o.y=Math.max(o.bh/2+2,o.y);done.push(o);o.b.style.transform=`translate(${o.x-o.bw/2}px,${o.y-o.bh/2}px)`});
  }
  function frame(){
    raf=0;let busy=false;const ease=(a,b)=>{if(still||Math.abs(b-a)<.002)return b;busy=true;return a+(b-a)*.12};
    ang=ease(ang,angTo);turn.rotation.y=ang;
    all.forEach((a,i)=>{a.h=ease(a.h,a.to);a.g.scale.z=a.h;const on=a.r.id===area;a.mix=ease(a.mix,on?1:0);
      a.face.color.copy(i===over?OVER:DARK).lerp(GOLD,a.mix);a.side.color.set('#1b2436').lerp(GOLD,a.mix*.6);a.line.opacity=.55+.45*a.mix});
    turn.updateMatrixWorld();gl.render(world,cam);place();stage.classList.add('on');
    if(busy)go();
  }
  const go=()=>{raf||=requestAnimationFrame(frame)};
  function size(){
    w=stage.clientWidth;h=stage.clientHeight;gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.setSize(w,h,false);cam.aspect=w/h;
    const look=new T.Vector3(.6,0,-.4), dir=new T.Vector3(0,w<600?2:1.45,1).normalize(), pts=[[-23.5,-6],[-21.5,-15.5],[-18,-17.5],[24.5,8],[21,18.5],[18,19],[-13,1],[-6,9]];
    for(let d=50;d<260;d+=2){cam.position.copy(look).addScaledVector(dir,d);cam.lookAt(look);cam.updateProjectionMatrix();cam.updateMatrixWorld();
      if(pts.every(([x,y])=>{p.set(x,1,-y).project(cam);return Math.abs(p.x)<.97&&Math.abs(p.y)<.9}))break}
    go();
  }
  scene={update(){const top=Math.max(...REGIONS.map(r=>MONTHS[month][r.id][0]),600);all.forEach(a=>a.to=.7+3*MONTHS[month][a.r.id][0]/top);go()}};
  new ResizeObserver(size).observe(stage);scene.update();

  // Drag sideways to turn, tap or click an area to choose it.
  const ray=new T.Raycaster(), hit=e=>{const b=gl.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),cam);return ray.intersectObjects(all.map(a=>a.mesh),false)[0]?.object.userData.n??-1};
  let from=null, moved=false;
  gl.domElement.addEventListener('pointerdown',e=>{from={x:e.clientX,a:angTo};moved=false});
  addEventListener('pointermove',e=>{if(!from)return;const dx=e.clientX-from.x;if(Math.abs(dx)>6)moved=true;if(moved){stage.classList.add('drag');angTo=Math.max(-.6,Math.min(.6,from.a+dx*.004));go()}});
  const end=()=>{from=null;stage.classList.remove('drag')};
  addEventListener('pointerup',e=>{if(from&&!moved&&e.target===gl.domElement){const n=hit(e);if(n>=0)pick(REGIONS[n].id)}end()});addEventListener('pointercancel',end);
  gl.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||from)return;const n=hit(e);if(n!==over){over=n;stage.classList.toggle('over',n>=0);go()}});
  gl.domElement.addEventListener('pointerleave',()=>{over=-1;stage.classList.remove('over');go()});
}
