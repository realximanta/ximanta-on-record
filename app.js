'use strict';

const cards = [...document.querySelectorAll('.project')];
const filters = [...document.querySelectorAll('[data-filter]')];
for (const button of filters) {
  button.addEventListener('click', () => {
    const selection = button.dataset.filter;
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter === button));
    for (const card of cards) card.hidden = selection !== 'All work' && card.dataset.category !== selection;
    const count = cards.filter(card => !card.hidden).length;
    document.querySelector('.result').textContent = count + (count === 1 ? ' project' : ' projects');
  });
}

const duration = 6;
const stage = document.querySelector('.stage');
const film = stage.querySelector('video');
const play = document.querySelector('#play');
const skip = document.querySelector('#skip');
const clock = document.querySelector('#clock');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const wave = document.querySelector('.wave');
const bars = Array.from({length: 106}, (_, index) => {
  const bar = document.createElement('i');
  const envelope = Math.abs(Math.sin(index * .153) * Math.cos(index * .107));
  bar.style.setProperty('--h', (3 + (7 + 20 * envelope) * Math.abs(Math.sin(index * 1.97 + .8))) + 'px');
  wave.append(bar);
  return bar;
});
let elapsed = preference.matches ? duration : 0;
let playing = !preference.matches;
let visible = true;
let renderScene;
let frame = 0;
let previous;
let pointer = {x:0, y:0};
let dirty = true;
let movieAvailable = true;

const narrow = matchMedia('(max-width: 650px)');
let painted = -1;
function updateControls() {
  const label = playing ? 'Pause intro' : elapsed >= duration ? 'Replay intro' : 'Play intro';
  play.setAttribute('aria-label', label);
  play.title = label;
  play.classList.toggle('playing', playing);
  skip.hidden = elapsed >= duration;
  clock.textContent = '00:0' + Math.floor(elapsed);
  const count = Math.ceil(elapsed / duration * (narrow.matches ? 39 : bars.length));
  if (count !== painted) {
    bars.forEach((bar, index) => bar.classList.toggle('past', index < count));
    painted = count;
  }
}

function syncFilm() {
  if (renderScene || !movieAvailable || preference.matches && !playing && elapsed >= duration) {
    film.pause();
    stage.classList.remove('movie');
    return;
  }
  if (!film.hasAttribute('src')) film.src = 'media/build-tape.webm';
  if (film.readyState >= 1 && Math.abs(film.currentTime - elapsed) > .15) film.currentTime = elapsed;
  if (playing && visible && !document.hidden) {
    film.play().catch(error => {
      if (error.name === 'NotAllowedError' && !renderScene) { playing = false; updateControls(); }
    });
  } else {
    film.pause();
  }
}
film.addEventListener('loadeddata', () => {
  if (!renderScene && elapsed < duration) {
    stage.classList.add('movie');
    syncFilm();
  }
});
film.addEventListener('error', () => {
  movieAvailable = false;
  stage.classList.remove('movie');
});
function finish() {
  elapsed = duration;
  playing = false;
  dirty = true;
  film.pause();
  stage.classList.remove('movie');
  updateControls();
}
function tick(now) {
  frame = 0;
  if (!visible || document.hidden) { previous = undefined; return; }
  if (playing && !renderScene && movieAvailable) elapsed = Math.min(duration, film.currentTime);
  else if (playing && previous !== undefined) elapsed = Math.min(duration, elapsed + (now - previous) / 1000);
  previous = now;
  if (playing && elapsed >= duration) finish();
  if (renderScene && (dirty || playing)) renderScene(elapsed, pointer);
  dirty = false;
  if (playing) { updateControls(); frame = requestAnimationFrame(tick); }
}
function wake() {
  if (!frame && visible && !document.hidden) {
    previous = undefined;
    frame = requestAnimationFrame(tick);
  }
}
play.addEventListener('click', () => {
  if (elapsed >= duration) elapsed = 0;
  playing = !playing;
  if (!renderScene && movieAvailable && film.readyState >= 2) stage.classList.add('movie');
  dirty = true;
  updateControls(); syncFilm(); wake();
});
skip.addEventListener('click', () => { finish(); wake(); play.focus(); });
function changeVisibility() {
  previous = undefined;
  if (!visible || document.hidden) film.pause();
  else { dirty = true; if (playing) syncFilm(); wake(); }
}
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; changeVisibility(); }).observe(stage);
document.addEventListener('visibilitychange', changeVisibility);
preference.addEventListener('change', () => { if (preference.matches) { finish(); wake(); } });
stage.addEventListener('pointermove', event => {
  if (preference.matches || !renderScene) return;
  const rect = stage.getBoundingClientRect();
  pointer = {x: (event.clientX - rect.left) / rect.width - .5, y: (event.clientY - rect.top) / rect.height - .5};
  dirty = true; wake();
});
stage.addEventListener('pointerleave', () => { pointer = {x:0, y:0}; dirty = true; wake(); });

async function mountCassette() {
  const library = document.createElement('script');
  library.src = 'vendor/three.js';
  await new Promise((resolve, reject) => { library.onload = resolve; library.onerror = reject; document.head.append(library); });
  const T = window.THREE;
  const canvas = stage.querySelector('canvas');
  const contextOptions = {alpha:true, antialias:true, powerPreference:'low-power'};
  const context = canvas.getContext('webgl2', contextOptions) || canvas.getContext('webgl', contextOptions);
  if (!context) return;
  const renderer = new T.WebGLRenderer({canvas, context, ...contextOptions});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  const [model, buffer, label] = await Promise.all([
    fetch('media/cassette.json').then(response => response.json()),
    fetch('media/cassette.bin').then(response => response.arrayBuffer()),
    new T.TextureLoader().loadAsync('media/label.webp')
  ]);
  label.colorSpace = T.SRGBColorSpace;
  label.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4,4,2.5,-2.5,.1,40);
  camera.position.z = 12;
  const rig = new T.Group();
  scene.add(rig);
  const pieces = Array.from({length:9}, () => {const group = new T.Group(); rig.add(group); return group;});
  const surface = document.createElement('canvas');
  surface.width=256; surface.height=128;
  const ctx=surface.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,128);
  for (const [stop,tone] of [[0,'#acb7d4'],[.3,'#fefeff'],[.45,'#adbcd8'],[.51,'#41485d'],[.74,'#9aa8bf'],[1,'#e5e9f3']]) gradient.addColorStop(stop,tone);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,256,128);ctx.fillStyle='#fff';ctx.fillRect(30,15,56,64);ctx.fillRect(182,8,41,66);
  const environment=new T.CanvasTexture(surface);
  environment.colorSpace=T.SRGBColorSpace;
  environment.mapping=T.EquirectangularReflectionMapping;
  scene.environment=environment;
  scene.add(new T.HemisphereLight(0xf4f5ff,0x9ea7c0,1.25));
  for (const [x,y,z,intensity] of [[-4,5,6,2.0],[5,1,3,1.15]]) {
    const lamp=new T.DirectionalLight(0xffffff,intensity);
    lamp.position.set(x,y,z);scene.add(lamp);
  }
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.96;
  const materials={};
  for (const [key,[r,g,b,metalness,roughness]] of Object.entries(model.materials)) {
    materials[key]=new T.MeshStandardMaterial({color:new T.Color(r,g,b),metalness,roughness});
  }
  materials.Label.map=label;
  materials.Label.color.set(0xffffff);
  function attribute(range,size,scale) {
    const packed = new Int16Array(buffer, range[0], range[1]);
    return new T.BufferAttribute(Float32Array.from(packed, value => value / scale), size);
  }
  for (const mesh of model.meshes) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',attribute(mesh.p,3,8000));
    geometry.setAttribute('normal',attribute(mesh.n,3,32760));
    if(mesh.u[1]) geometry.setAttribute('uv',attribute(mesh.u,2,32760));
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(buffer,...mesh.i),1));
    if(mesh.g===2 || mesh.g===3) geometry.translate(mesh.g===2?1.42:-1.42,.125,0);
    pieces[mesh.g].add(new T.Mesh(geometry,materials[mesh.m]));
  }
  pieces[2].position.set(-1.42,-.125,0);pieces[3].position.set(1.42,-.125,0);
  const smooth = (a,b,t) => {const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);};
  function draw(t,look) {
    const turn = smooth(0,2.6,t);
    const spread = smooth(.05,1.65,t)*(1-smooth(2.1,4.7,t));
    const hover = smooth(4.5,6,t);
    const angle = Math.PI / 180;
    rig.rotation.set((21+23*spread+look.y*12*hover)*angle,(-24+58*spread+68*(1-turn)+look.x*19*hover)*angle,(-12+22*spread-14*(1-turn))*angle,'ZYX');
    rig.scale.setScalar(1+.39*(1-turn)-.22*spread);
    for (let i=0;i<pieces.length;i++) pieces[i].position.z = [-1.05,-.24,.83,.83,1.8,1.8,1.8,1.8,1.8][i]*spread;
    pieces[2].rotation.z=pieces[3].rotation.z=2*Math.PI*smooth(.15,4.8,t);
    renderer.render(scene,camera);
  }
  function resize() {
    const w=stage.clientWidth,h=stage.clientHeight;
    const halfHeight=Math.max(2.52,3.6*h/w);
    camera.left=-halfHeight*w/h;camera.right=-camera.left;camera.top=halfHeight;camera.bottom=-halfHeight;
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);dirty=true;wake();
  }
  resize();draw(elapsed,pointer);
  renderScene=draw;
  film.pause();stage.classList.remove('movie');stage.classList.add('live');
  new ResizeObserver(resize).observe(stage);
  renderer.domElement.addEventListener('webglcontextlost',event => {
    event.preventDefault();renderScene=undefined;stage.classList.remove('live');
    if (elapsed < duration) {if(film.readyState>=2)stage.classList.add('movie');syncFilm();}
  });
  dirty=true;wake();
}
updateControls();
if (playing) {syncFilm();wake();}
mountCassette().catch(() => {if (playing) syncFilm();});
