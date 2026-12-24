/* TERRA: one continuous 3D scene. Scroll picks the camera pose; buttons and sliders change the scene. */
{
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));            // shortest signed angle
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let VW = innerWidth, VH = innerHeight;
const small = () => VW <= 1000;

/* ---------- content ---------- */
// orbit and radius are illustrative; period is in Earth years; a0 is the starting angle
const PLANETS = [
  { name: 'Mercury', line: 'Mercury is the sprinter.', r: .5, orbit: 11.5, period: .2408, a0: .6, tilt: 0, text: 'The smallest planet and the fastest. With almost no air, it swings from 430°C by day to −180°C at night.', facts: ['4,879 km', '88 days', '0'] },
  { name: 'Venus', line: 'Venus is the furnace.', r: .95, orbit: 18, period: .6152, a0: 3.9, tilt: 3, text: 'Nearly Earth’s size, under a crushing carbon dioxide sky. At about 465°C it is the hottest planet of all.', facts: ['12,104 km', '225 days', '0'] },
  { name: 'Earth', line: 'Earth is the lucky one.', r: 1, orbit: 26, period: 1, a0: 0, tilt: 23.44, text: 'Our home, and the only planet known to support life or keep liquid oceans on its surface.', facts: ['12,742 km', '365.25 days', '1'] },
  { name: 'Mars', line: 'Mars is a rusty desert.', r: .65, orbit: 34, period: 1.8808, a0: 1.1, tilt: 25, text: 'A cold desert with the tallest known volcano, Olympus Mons. Dry riverbeds show water once ran here.', facts: ['6,779 km', '687 days', '2'] },
  { name: 'Jupiter', line: 'Jupiter is the giant.', r: 3.3, orbit: 48, period: 11.862, a0: 5.3, tilt: 3, text: 'More than twice as massive as all the other planets together. Its Great Red Spot is a storm wider than Earth.', facts: ['139,820 km', '11.9 years', '95+'] },
  { name: 'Saturn', line: 'Saturn wears the rings.', r: 2.7, orbit: 64, period: 29.457, a0: 2.5, tilt: 26.7, text: 'Its rings are mostly water ice. They span about 280,000 km, yet are typically only around 10 metres thick.', facts: ['116,460 km', '29.4 years', '270+'] },
  { name: 'Uranus', line: 'Uranus fell on its side.', r: 1.8, orbit: 78, period: 84.02, a0: 4.2, tilt: 97.8, text: 'It rolls around the Sun on its side, so each pole gets 42 years of light and then 42 of dark.', facts: ['50,724 km', '84 years', '28+'] },
  { name: 'Neptune', line: 'Neptune is the windy edge.', r: 1.75, orbit: 90, period: 164.8, a0: .25, tilt: 28, text: 'The farthest and windiest planet. It has finished just one orbit since we found it in 1846.', facts: ['49,244 km', '165 years', '16+'] }
];
const SEASONS = [
  { name: 'March', a: .25, tag: 'March equinox', text: 'Day and night are nearly equal everywhere. Spring starts in the north, autumn in the south.' },
  { name: 'June', a: .5, tag: 'June solstice', text: 'Summer in the north, winter in the south. In the Arctic the Sun does not set.' },
  { name: 'Sept', a: .75, tag: 'September equinox', text: 'Day and night balance again. Autumn starts in the north, spring in the south.' },
  { name: 'Dec', a: 0, tag: 'December solstice', text: 'Winter in the north, yet Earth is almost at its closest to the Sun.' }
];
const LAYERS = [ // r: outer edge as a share of Earth's radius
  { name: 'Crust', r: .985, c: '#8d7a6b', km: '5–70 km thick', text: 'Thin, solid rock. Everything we have ever touched.' },
  { name: 'Mantle', r: .78, c: '#c2442a', km: '2,900 km thick', text: 'Solid rock that still flows, a few centimetres a year.' },
  { name: 'Outer core', r: .4, c: '#ff8a2b', km: '2,200 km thick', text: 'Liquid iron and nickel that makes our magnetic field.' },
  { name: 'Inner core', r: .1, c: '#fff0b8', km: '1,220 km radius', text: 'Solid metal at about 5,200°C, held solid by pressure.' }
];
const AIR = [ // r: drawn outer edge
  { name: 'Troposphere', r: 1.045, km: '0–12 km', text: 'Weather, clouds and almost everything that breathes.' },
  { name: 'Stratosphere', r: 1.10, km: '12–50 km', text: 'The ozone here absorbs most harmful ultraviolet light.' },
  { name: 'Mesosphere', r: 1.16, km: '50–85 km', text: 'The coldest layer, around −90°C. Most meteors burn up here.' },
  { name: 'Thermosphere', r: 1.26, km: '85–600 km', text: 'Auroras glow and the Space Station orbits here.' },
  { name: 'Exosphere', r: 1.40, km: '600–10,000 km', text: 'So thin that atoms rarely meet. It fades into space.' }
];
const PLACES = [
  { name: 'Indian Ocean', word: 'OCEAN', at: [2, 78], text: 'Warm water here drives the monsoon, the seasonal rain that well over a billion people rely on.' },
  { name: 'Amazon', word: 'AMAZON', at: [-5, -62], text: 'The largest rainforest on Earth. Roughly one in ten known species lives in it.' },
  { name: 'Coral reefs', word: 'REEF', at: [-18, 148], text: 'The Great Barrier Reef runs for 2,300 km. Reefs cover under 1% of the sea floor and support about a quarter of marine species.' },
  { name: 'Himalaya', word: 'HIMALAYA', at: [29, 86], text: 'The highest mountains on Earth, still rising by millimetres a year as India pushes into Asia.' },
  { name: 'Sahara', word: 'SAHARA', at: [22, 12], text: 'The largest hot desert. Its dust crosses the Atlantic and helps fertilise the Amazon.' },
  { name: 'Arctic', word: 'ARCTIC', at: [72, -40], text: 'Bright ice reflects sunlight back to space. As it melts, darker sea absorbs more heat and warming speeds up.' }
];

/* ---------- fixed UI ---------- */
const buttons = (box, list, fn) => { box.innerHTML = list.map(o => `<button type="button" aria-pressed="false">${o.name}</button>`).join(''); [...box.children].forEach((b, i) => b.onclick = () => fn(i)); };
const press = (box, i) => [...box.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
let season = -1, focus = -1, place = 0, seasonShown = -1;
const showSeason = i => { if (i === seasonShown) return; seasonShown = i; $('#season').textContent = SEASONS[i].text; press($('#seasons'), i); };
const setFocus = i => {
  focus = i; press($('#planets'), i);
  const p = PLANETS[i];
  $('#pname').textContent = p ? p.line : 'Eight planets, one star.';
  $('#ptext').textContent = p ? p.text : 'Everything here orbits the Sun, Earth included. Pick one and fly there. Sizes and distances are not to scale.';
  $('#speedbox').hidden = !!p; $('#pfacts').hidden = !p; if (!p) return;
  $('#pfacts').innerHTML = ['diameter', 'to orbit the Sun', p.facts[2] === '1' ? 'moon' : 'known moons'].map((t, k) => `<div><dd>${p.facts[k]}</dd><dt>${t}</dt></div>`).join('');
};
const setPlace = i => { place = i; press($('#places'), i); $('#place').textContent = PLACES[i].text; };
buttons($('#seasons'), SEASONS, i => { season = season === i ? -1 : i; showSeason(i); });
buttons($('#planets'), PLANETS, i => setFocus(focus === i ? -1 : i));
buttons($('#places'), PLACES, setPlace);
showSeason(1); setPlace(0); setFocus(-1);
$('#layers').innerHTML = LAYERS.map(l => `<li><i style="background:${l.c}"></i><b>${l.name}</b><span>${l.km}</span><p>${l.text}</p></li>`).join('');
$('#climb').innerHTML = AIR.map(l => `<li><div><b>${l.name}</b><span>${l.km}</span></div><p>${l.text}</p></li>`).join('');
const nav = $('#nav'), menu = $('#menu');
const open = v => { nav.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); };
menu.onclick = () => open(!nav.classList.contains('open'));
nav.onclick = () => open(false);
// gold part of a slider's track
const fill = e => e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%');
$$('input[type=range]').forEach(e => { fill(e); e.addEventListener('input', () => fill(e)); });
$('#age').oninput = e => { const y = +e.target.value, km = y * .94; $('#yrs').textContent = y; $('#trip').textContent = tripText = km < 10 ? km.toFixed(1) : String(Math.round(km)); };
let tripText = '23', speed = 1, day = 9, dayHeld = false;
$('#speed').oninput = e => { speed = +e.target.value; $('#spd').textContent = speed.toFixed(1) + '×'; };
$('#day').oninput = e => { day = +e.target.value; dayHeld = true; };
addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); if (focus >= 0) setFocus(-1); } });

/* Moon phase disc */
const disc = $('#disc'), dc = disc.getContext('2d'); let discImg = null, discDay = -1;
function drawPhase() {
  if (Math.abs(day - discDay) < .05) return; discDay = day;
  const p = day / 29.53, lit = (1 - Math.cos(p * TAU)) / 2, R = 84, c = 88;
  $('#phase').textContent = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(p * 8) % 8];
  $('#lit').textContent = Math.round(lit * 100) + '% lit';
  dc.clearRect(0, 0, 176, 176); dc.save(); dc.beginPath(); dc.arc(c, c, R, 0, TAU); dc.clip();
  dc.fillStyle = '#c9c9c6'; dc.fillRect(0, 0, 176, 176);
  if (discImg) dc.drawImage(discImg, discImg.width * .28, discImg.height * .08, discImg.width * .44, discImg.height * .84, 0, 0, 176, 176);
  // shade the unlit part: outer limb on the dark side, then back along the terminator ellipse
  const wax = p < .5, k = Math.cos(p * TAU) * (wax ? 1 : -1);
  dc.beginPath();
  for (let i = 0; i <= 60; i++) { const t = -Math.PI / 2 + i / 60 * Math.PI; dc.lineTo(c + (wax ? -1 : 1) * Math.cos(t) * (R + 2), c + Math.sin(t) * (R + 2)); }
  for (let i = 60; i >= 0; i--) { const t = -Math.PI / 2 + i / 60 * Math.PI; dc.lineTo(c + k * Math.cos(t) * (R + 2), c + Math.sin(t) * (R + 2)); }
  dc.fillStyle = 'rgba(5,8,16,.93)'; dc.fill(); dc.restore();
}
drawPhase();

/* ---------- scroll: s = chapter number + eased transition, hold = progress inside a chapter ---------- */
const sections = $$('main section'); let marks = [];
const measure = () => marks = sections.map(e => ({ top: e.offsetTop, h: e.offsetHeight, extra: Math.max(0, (e.querySelector('.view')?.scrollHeight || 0) - VH - 1) }));
const over = m => Math.min((m.h - VH) * .42, VH * .55);   // how far a camera move reaches into a chapter
function readScroll() {
  const y = scrollY; let i = 0, s = 0;
  while (i < marks.length - 1 && y >= marks[i + 1].top) i++;
  for (let k = 0; k < marks.length - 1; k++) { const from = marks[k].top + marks[k].h - VH - over(marks[k]), to = marks[k + 1].top + over(marks[k + 1]); s += clamp((y - from) / (to - from)); }
  const m = marks[i], free = Math.max(1, m.h - VH), a = i ? over(m) : 0, b = i < 8 ? over(m) : 0;
  return { i, s, hold: clamp((y - m.top - a) / Math.max(1, free - a - b)) };
}
/* distance readout: how far the journey is from home, on a log scale between chapters */
const FAR = [22000, 22000, 384400, 149597871, 4.5e9], VOYAGER = 6e9, C = 299792.458;
const AU = [.387, .723, 1, 1.524, 5.203, 9.58, 19.2, 30.05]; // average distance from the Sun
const DEPTH = [[0, 0], [.2, 35], [.5, 2890], [.75, 5150], [.95, 6371]], ALT = [[0, 0], [.2, 12], [.4, 50], [.6, 85], [.8, 600], [.97, 10000]];
const along = (tab, x) => { for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) return mix(tab[i - 1][1], tab[i][1], (x - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0])); return tab.at(-1)[1]; };
const logMix = (a, b, t) => Math.exp(mix(Math.log(a + 1), Math.log(b + 1), t)) - 1;
const km = d => d >= 1e9 ? (d / 1e9).toFixed(2) + ' billion km' : d >= 1e6 ? (d / 1e6).toFixed(1) + ' million km' : Math.round(d >= 1e5 ? d / 100 : d) * (d >= 1e5 ? 100 : 1) + ' km';
const lightTime = d => { const s = d / C; return s < 60 ? s.toFixed(1) + ' seconds' : s < 3600 ? Math.round(s / 60) + ' minutes' : (s / 3600).toFixed(1) + ' hours'; };
const meter = $('#meter'), mBig = $('#mbig'), mSmall = $('#msmall'); let shown = '';
function readout(s, at) {
  const i = clamp(Math.floor(s + 1e-4), 0, 8), f = ease(s - i), hold = at.i === i ? at.hold : at.i > i ? 1 : 0; let d, note;
  if (i < 4) { d = logMix(FAR[i], FAR[i + 1], ease((s - i - .3) / .7)); }
  else if (i === 4) { d = logMix(FAR[4], 0, f); if (focus >= 0 && f < .02) { d = AU[focus] * 149597871; note = `from the Sun. Light takes ${lightTime(d)}`; } }
  else if (i === 5) { d = along(DEPTH, hold) * (1 - f); note = 'below your feet'; }
  else if (i === 6) { d = along(ALT, hold) * (1 - f); note = 'above your head'; }
  else if (i === 7) { d = logMix(0, VOYAGER, f); if (f < .02) note = 'You are here'; }
  else d = VOYAGER;
  note = note || (d > 1e5 ? `from home. Light takes ${lightTime(d)}` : 'from home');
  if (small()) note = note.split('.')[0];
  const big = km(d).replace(/^\d{4,}/, n => (+n).toLocaleString('en-US'));
  if (shown !== big + note) { shown = big + note; mBig.textContent = big; mSmall.textContent = note; }
  meter.style.opacity = soft((s - .35) * 3) * (1 - soft((s - 7.4) * 3));
}
/* text never rides along with the page: each chapter's view is fixed in place and only cross-fades */
const texts = sections.map(e => e.querySelector('.view')), shade = $('#shade'); let counted = still;
function fadeText(s, hold) {
  const y = scrollY;
  marks.forEach((m, i) => {
    const e = texts[i], to = (m.top - y) / VH, past = (y - m.top - m.h + VH) / VH, end = i === marks.length - 1;
    const o = to > 0 ? 1 - soft((to - .12) / .36) : end ? 1 : 1 - soft((past + .14) / .36);
    if (end) e.classList.toggle('free', to <= 0);          // the last one lets go, so the footer can push it up
    if (e.o !== o) {
      e.o = o; e.style.opacity = o; e.style.visibility = o < .01 ? 'hidden' : 'visible';
      if (!still && !end) { const d = (1 - o) * 40 * (to > 0 ? 1 : -1); e.firstElementChild.style.transform = o === 1 ? '' : `translate3d(0,${d.toFixed(1)}px,0)`; }
      if (i === 1 && o > .4 && !counted) { counted = true; countUp(); }
    }
    if (m.extra && !end && o > 0) e.scrollTop = m.extra * clamp((y - m.top) / Math.max(1, m.h - VH));   // text taller than a small phone
  });
  shade.style.opacity = soft(Math.min(s, 8 - s) * 1.4);
}
/* inertia scrolling; links glide to their chapter */
const lenis = !still && window.Lenis ? new Lenis({ lerp: .09, wheelMultiplier: 1, smoothWheel: true, autoRaf: false }) : null;
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || !lenis) return; const el = $(a.getAttribute('href')); if (!el) return; e.preventDefault(); const far = Math.abs(el.offsetTop - scrollY) / VH; const n = sections.indexOf(el), stop = n > 0 ? marks[n].top + over(marks[n]) + 2 : el.offsetTop;
  lenis.scrollTo(stop, { duration: clamp(1.2 + far * .16, 1.4, 3.6), easing: ease }); if (a.className === 'skip') { el.tabIndex = -1; el.focus({ preventScroll: true }); } });
const sunBox = $('#sunsteps'); let sunStep = -1;
const setStep = n => { if (n !== sunStep) { sunStep = n; [...sunBox.children].forEach((e, i) => e.classList.toggle('show', (i > 1) === (n === 1))); } };
let current = -1;
const links = $$('#nav a');
const foot = $('footer');
const paper = () => meter.classList.toggle('away', scrollY + VH > marks[8].top + marks[8].h + 10);
const mark = i => { if (i === current) return; current = i; links.forEach(a => a.getAttribute('href') === '#' + sections[i].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };

/* counters run once, when the figures come into view */
function countUp() {
  const t0 = performance.now();
  const step = now => { const t = clamp((now - t0) / 1400), k = 1 - (1 - t) ** 4; $$('[data-n]').forEach(b => { const d = +(b.dataset.d || 0); b.textContent = (b.dataset.n * k).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + (b.dataset.u || ''); }); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

function flat() { const run = n => { lenis?.raf(n); requestAnimationFrame(run); }; requestAnimationFrame(run); document.documentElement.classList.add('flat'); $('#load').textContent = ''; }

/* ---------- 3D ---------- */
function start() {
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  let gl; try { gl = new T.WebGLRenderer({ canvas: $('#space'), antialias: true, powerPreference: 'high-performance' }); } catch { return flat(); }
  gl.setClearColor(0x03050b); document.documentElement.classList.add('live');
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 3000);
  const dirOf = (az, el = 0) => V(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az));
  const azOf = v => Math.atan2(-v.z, v.x);
  // sharp enough, but never more pixels than a laptop GPU can redraw 60 times a second
  const best = () => Math.min(devicePixelRatio || 1, small() ? 1.5 : 1.75, Math.sqrt((small() ? 1.1e6 : 2.6e6) / (VW * VH)));
  let ratio = best();
  const size = () => { gl.setPixelRatio(ratio); gl.setSize(VW, VH, false); cam.aspect = VW / VH; measure(); };
  size(); addEventListener('resize', () => { const w = innerWidth, h = innerHeight; if (w === VW && small() && Math.abs(h - VH) < 140) return; VW = w; VH = h; ratio = best(); size(); }); new ResizeObserver(measure).observe($('main'));

  /* textures: counted by bytes so the wait is honest */
  const blank = new T.DataTexture(new Uint8Array([20, 34, 60, 255]), 1, 1); blank.needsUpdate = true;
  const black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  const flatN = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); flatN.needsUpdate = true;
  let got = 0; const EXPECT = small() ? 1123057 : 2064716;
  async function tex(name, set, count) {
    try {
      const r = await fetch(`tex/${name}.jpg`); if (!r.ok) throw 0;
      const rd = r.body.getReader(), parts = [];
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); if (count) { got += value.length; $('#load').textContent = `Loading Earth ${Math.min(99, Math.round(got / EXPECT * 100))}%`; } }
      const blob = new Blob(parts, { type: 'image/jpeg' }); let t;
      try { t = new T.Texture(await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; }
      catch { const img = new Image(); img.src = URL.createObjectURL(blob); await img.decode(); t = new T.Texture(img); }
      t.wrapS = T.RepeatWrapping; if (name === 'detail') t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy()); t.needsUpdate = true; gl.initTexture(t); set(t, blob);
    } catch { /* the plain colour stays */ }
  }

  // smooth 3D noise, precomputed: one texture read where a shader hash would need eight
  const cube = new Uint8Array(32 ** 3); { let q = 11; for (let i = 0; i < cube.length; i++) cube[i] = (q = q * 16807 % 2147483647) % 256; }
  const nt = new T.Data3DTexture(cube, 32, 32, 32); nt.format = T.RedFormat; nt.minFilter = nt.magFilter = T.LinearFilter; nt.wrapS = nt.wrapT = nt.wrapR = T.RepeatWrapping; nt.unpackAlignment = 1; nt.needsUpdate = true;
  const NOISE = `precision highp sampler3D;uniform sampler3D nt;
  float vn(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);return texture(nt,(i+f+.5)/32.).r;}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
  const VERT = `varying vec2 vUv;varying vec3 vN,vW,vP,vA;void main(){vA=normalize(mat3(modelMatrix)*vec3(0.,1.,0.));vUv=uv;vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const HEAD = `precision highp float;varying vec2 vUv;varying vec3 vN,vW,vP,vA;`;
  const mat = (frag, uniforms, extra) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + frag, uniforms: frag.includes('sampler3D nt') ? { ...uniforms, nt: { value: nt } } : uniforms, ...extra });
  const glow = { transparent: true, blending: T.AdditiveBlending, depthWrite: false };

  /* stars */
  const sky = new T.Group(); scene.add(sky);
  { const N = small() ? 1900 : 3800, p = new Float32Array(N * 3), c = new Float32Array(N * 2); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const a = rnd() * TAU, band = rnd() < .45, y = band ? (rnd() + rnd() + rnd() - 1.5) * .22 : rnd() * 2 - 1, q = Math.sqrt(1 - y * y); p.set([q * Math.cos(a) * 900, y * 900, q * Math.sin(a) * 900], i * 3); c.set([.5 + rnd() ** 12 * 2.2, rnd()], i * 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('k', new T.BufferAttribute(c, 2));
    const m = new T.ShaderMaterial({ ...glow, transparent: false, depthTest: false, uniforms: { px: { value: 1 } }, vertexShader: `attribute vec2 k;uniform float px;varying vec2 q;void main(){q=k;gl_PointSize=(k.x+.7)*px;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `precision mediump float;varying vec2 q;void main(){float d=length(gl_PointCoord-.5)*2.;vec3 c=mix(vec3(1.,.86,.7),vec3(.75,.86,1.),q.y);gl_FragColor=vec4(c*max(0.,1.-d)*(.25+q.x*.38),1.);}` });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = -5; pts.rotation.set(.9, .3, .5); sky.add(pts); sky.userData.m = m; }

  const dust = new T.Mesh(new T.SphereGeometry(950, 48, 32), mat(`uniform sampler2D map;void main(){gl_FragColor=vec4(texture2D(map,vUv).rgb*.62+vec3(.012,.02,.043),1.);}`, { map: { value: black } }, { side: T.BackSide, depthTest: false, depthWrite: false })); dust.renderOrder = -10; dust.rotation.set(.9, .3, .5); dust.frustumCulled = false; sky.add(dust);

  /* Sun, at the origin */
  const clock = { value: 0 };
  const sun = new T.Mesh(new T.SphereGeometry(5.6, 64, 48), mat(NOISE + `uniform float t;void main(){vec3 v=normalize(cameraPosition-vW);float m=max(0.,dot(normalize(vN),v));vec3 p=normalize(vP);float n=fbm(p*5.+fbm(p*9.-t*.03)*1.4+vec3(0,t*.04,0));float g=vn(p*70.+n*6.+t*.15)*.6+vn(p*34.-t*.1)*.4;vec3 c=mix(vec3(.96,.42,.08),vec3(1.,.80,.42),smoothstep(.2,.8,n*.7+g*.3));c*=.9+.2*g;c=mix(vec3(.86,.26,.03),c,pow(m,.55))+vec3(.12,.11,.09)*m*m;gl_FragColor=vec4(c,1.);}`, { t: clock }));
  scene.add(sun);
  const halo = new T.Mesh(new T.PlaneGeometry(1, 1), mat(`void main(){float d=length(vUv-.5)*2.;float a=.55*pow(max(0.,1.-d),3.2)+.05*max(0.,1.-d);gl_FragColor=vec4(vec3(1.,.66,.3)*a,1.);}`, {}, { ...glow, transparent: false, depthTest: false })); halo.scale.setScalar(44); halo.renderOrder = -1; scene.add(halo);

  /* Earth: day and night maps, relief, sea glint, cloud layer, and a wedge that can be cut away */
  const cut = { az: { value: 0 }, open: { value: 0 }, c: { value: V() } };
  const CUT = `uniform float az,open;uniform vec3 ec;void wedge(){if(open>.001){vec3 q=vW-ec;float a=atan(-q.z,q.x)-az;a=atan(sin(a),cos(a));if(abs(a)<open)discard;}}`;
  const cutU = { az: cut.az, open: cut.open, ec: cut.c };
  const eU = { ...cutU, day: { value: blank }, night: { value: black }, nor: { value: flatN }, wat: { value: black }, cl: { value: black }, det: { value: flatN }, cs: { value: 0 } };
  const ball = new T.SphereGeometry(1, 160, 100);
  const earth = new T.Group(), tilt = new T.Group(), spin = new T.Group(); scene.add(earth); earth.add(tilt); tilt.add(spin); tilt.rotation.z = -23.44 * RAD;
  spin.add(new T.Mesh(ball, mat(CUT + `uniform sampler2D day,night,nor,wat,cl,det;uniform float cs;
  void main(){wedge();vec3 N=normalize(vN),L=normalize(-vW),E=normalize(cameraPosition-vW);
  vec3 tx=normalize(cross(normalize(vA),N)+1e-5),ty=cross(N,tx);vec3 b=texture2D(nor,vUv).xyz*2.-1.;vec3 B=normalize(N+(tx*b.x+ty*b.y)*.8);
  float s=dot(N,L),d=max(0.,dot(B,L));float dayk=smoothstep(-.12,.22,s);
  vec3 col=pow(texture2D(day,vUv).rgb,vec3(2.));float w=texture2D(wat,vUv).r;
  float near=smoothstep(.0011,.0003,length(fwidth(vUv)));float dt=(texture2D(det,vUv*vec2(40.,20.)).r+texture2D(det,vUv*vec2(110.,55.)).r-1.)*near;col*=1.+dt*mix(.55,.16,w);float shade=1.-.6*texture2D(cl,vUv+vec2(cs+.0015,.001)).r;
  vec3 c=col*(d*2.7+.015)*shade;
  c*=mix(vec3(1.25,.72,.45),vec3(1.),smoothstep(.0,.34,s));
  float sp=pow(max(0.,dot(N,normalize(L+E))),140.);c+=w*sp*vec3(1.,.9,.72)*.2*dayk*shade;
  float nl=max(0.,texture2D(night,vUv).r-.15)*1.2;c+=vec3(1.,.66,.32)*pow(nl,1.6)*1.3*(1.-smoothstep(-.16,.06,s));
  float f=pow(1.-max(0.,dot(N,E)),3.4);c+=vec3(.16,.42,1.)*f*1.0*smoothstep(-.25,.5,s);
  c=1.-exp(-c*1.35);gl_FragColor=vec4(pow(c,vec3(1./2.1)),1.);}`, eU)));
  const clouds = new T.Mesh(ball, mat(CUT + `uniform sampler2D cl,det;void main(){wedge();vec3 N=normalize(vN),L=normalize(-vW);float s=dot(N,L);float near=smoothstep(.0011,.0003,length(fwidth(vUv)));float dt=(texture2D(det,vUv*vec2(40.,20.)).r+texture2D(det,vUv*vec2(110.,55.)).r-1.)*near;float a=texture2D(cl,vUv).r;a=clamp(a+dt*.55*a*(1.-a)*2.,0.,1.);vec3 c=mix(vec3(1.,.62,.42),vec3(1.),smoothstep(0.,.35,s))*(.02+smoothstep(-.08,.7,s));gl_FragColor=vec4(c,a*.92*smoothstep(-.2,.1,s));}`, { ...cutU, cl: eU.cl, det: eU.det }, { transparent: true, depthWrite: false })); clouds.scale.setScalar(1.007); tilt.add(clouds);
  // soft rim of air, seen past the edge of the globe
  const rimU = { k: { value: 1 }, ec: cut.c, R: { value: 1 } };
  const rim = new T.Mesh(ball, mat(`uniform float k,R;uniform vec3 ec;void main(){vec3 d=normalize(vW-cameraPosition),o=ec-cameraPosition;float b=length(o-d*dot(o,d))/R;vec3 q=normalize(cameraPosition+d*dot(o,d)-ec);float s=dot(q,normalize(-ec));float a=exp(-max(0.,b-1.)*26.)*smoothstep(1.16,1.05,b);gl_FragColor=vec4(mix(vec3(.9,.45,.25),vec3(.25,.58,1.),smoothstep(-.1,.35,s))*a*smoothstep(-.35,.55,s)*k*.8,1.);}`, rimU, { ...glow, side: T.BackSide })); rim.scale.setScalar(1.17); earth.add(rim);

  const spark = new T.Mesh(new T.PlaneGeometry(1, 1), mat(`uniform float k;void main(){float d=length(vUv-.5)*2.;gl_FragColor=vec4((vec3(.45,.75,1.)*pow(max(0.,1.-d),4.)+vec3(1.)*smoothstep(.2,.05,d))*k,1.);}`, { k: { value: 0 } }, { ...glow, depthTest: false })); spark.visible = false; scene.add(spark);

  /* interior: two half discs close the wedge, the inner core sits in the middle */
  const inside = new T.Group(); earth.add(inside);
  const layerOn = { value: 0 }; const faceM = off => mat(NOISE + `uniform float t,off,on;void main(){float r=length(vP.xy);vec3 p=vec3(vP.xy*5.,1.+off);float n=fbm(p+vec3(0,0,t*.03)),n2=fbm(p*3.+n*2.);vec3 c;
  if(r>.965){c=mix(vec3(.36,.29,.25),vec3(.6,.52,.45),n2);}
  else if(r>.546){float k=(r-.546)/.419;c=mix(vec3(.95,.36,.10),vec3(.42,.09,.07),pow(k,.8));c*=.62+.75*n2;c+=vec3(.5,.16,.03)*smoothstep(.55,.75,n)*(1.-k);}
  else if(r>.192){float k=(r-.192)/.354;float f=fbm(vec3(vP.xy*9.+vec2(t*.06,n*3.),t*.05));c=mix(vec3(1.,.80,.36),vec3(1.,.47,.10),k)*(.72+.5*f);}
  else c=vec3(1.,.95,.78);
  float id=r>.965?0.:r>.546?1.:r>.192?2.:3.;c*=mix(.72,1.1,max(0.,1.-abs(on-id)));c*=1.-.35*exp(-abs(r-.546)*90.);c*=1.-.3*exp(-abs(r-.965)*140.);gl_FragColor=vec4(c,1.);}`, { t: clock, off: { value: off }, on: layerOn }, { side: T.DoubleSide });
  const half = new T.CircleGeometry(.999, 96, -Math.PI / 2, Math.PI), faceA = new T.Mesh(half, faceM(0)), faceB = new T.Mesh(half, faceM(7.3));
  const core = new T.Mesh(new T.SphereGeometry(.192, 48, 32), mat(`void main(){float m=max(0.,dot(normalize(vN),normalize(cameraPosition-vW)));gl_FragColor=vec4(mix(vec3(1.,.72,.3),vec3(1.,.97,.86),pow(m,.8)),1.);}`, {}));
  inside.add(faceA, faceB, core);

  /* atmosphere layers: rings on a plane facing the camera */
  const airU = { k: { value: 0 }, on: { value: 0 }, e: { value: AIR.map(a => a.r) }, g: { value: 1 } };
  const air = new T.Mesh(new T.PlaneGeometry(4, 4), mat(`uniform float k,on,g;uniform float e[5];void main(){float r=length(vP.xy)/g;if(r<.995||r>1.42)discard;vec3 c=vec3(0.);float lo=1.;
  for(int i=0;i<5;i++){float hi=e[i];float fi=float(i);float inb=step(lo,r)*step(r,hi);vec3 q=mix(vec3(.30,.72,1.),vec3(.22,.26,.75),fi/4.);float act=max(0.,1.-abs(on-fi)*1.3);c+=inb*q*(mix(.34,.10,fi/4.)+act*.42)*mix(1.,.55,(r-lo)/(hi-lo));c+=vec3(.6,.88,1.)*exp(-abs(r-hi)*900./g)*(.28+act*.6);lo=hi;}
  gl_FragColor=vec4(c*k,1.);}`, airU, { ...glow })); air.visible = false; scene.add(air);

  /* Moon and the plain planets share one lit shader */
  const LIT = `uniform sampler2D map;uniform vec3 air;uniform float amb,bump;float ht(vec2 u){return texture2D(map,u).g;}void main(){vec3 N=normalize(vN),L=normalize(-vW),E=normalize(cameraPosition-vW);vec3 tx=normalize(cross(normalize(vA),N)+1e-5),ty=cross(N,tx);const float e=.0009;vec3 B=normalize(N-(tx*(ht(vUv+vec2(e,0.))-ht(vUv-vec2(e,0.)))+ty*(ht(vUv+vec2(0.,e*2.))-ht(vUv-vec2(0.,e*2.))))*bump);float s=dot(N,L);s=mix(s,dot(B,L),smoothstep(-.12,.1,s));vec3 c=pow(texture2D(map,vUv).rgb,vec3(2.1))*(smoothstep(-.06,1.,s)*1.75+amb);c+=air*pow(1.-max(0.,dot(N,E)),3.)*smoothstep(-.2,.6,s);gl_FragColor=vec4(pow(1.-exp(-c*1.4),vec3(1./2.1)),1.);}`;
  const lit = (a, amb = .012, bump = 0) => mat(LIT, { map: { value: blank }, air: { value: new T.Vector3(...a) }, amb: { value: amb }, bump: { value: bump } });
  const orb = new T.SphereGeometry(1, 64, 40);
  const moon = new T.Mesh(orb, lit([0, 0, 0], .012, 2.6)); scene.add(moon);
  const ringLine = (n = 256) => { const p = new Float32Array(n * 3), a = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / n * TAU; p.set([Math.cos(t), 0, -Math.sin(t)], i * 3); a[i] = t; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(a, 1));
    // brightest just behind the body, fading along the path it came from
    const m = new T.ShaderMaterial({ ...glow, uniforms: { at: { value: 0 }, k: { value: 0 }, col: { value: new T.Color('#9fc2ff') } }, vertexShader: `attribute float a;uniform float at;varying float d;void main(){d=mod(at-a,6.2831853);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `precision mediump float;uniform float k;uniform vec3 col;varying float d;void main(){gl_FragColor=vec4(col*(.2+.75*exp(-d*.9))*k,1.);}` });
    const l = new T.LineLoop(g, m); l.frustumCulled = false; scene.add(l); return l; };
  const moonPath = ringLine();

  const HAZE = { Mercury: [0, 0, 0], Venus: [.5, .36, .15], Mars: [.3, .14, .06], Jupiter: [.16, .11, .07], Saturn: [.16, .13, .07], Uranus: [.12, .4, .45], Neptune: [.1, .25, .6] };
  for (const p of PLANETS) {
    p.pos = V(); p.path = ringLine(); p.path.scale.setScalar(p.orbit);
    if (p.name === 'Earth') { p.path.material.uniforms.col.value.set('#72E0F5'); continue; }
    p.g = new T.Group(); p.g.rotation.z = -p.tilt * RAD; p.m = new T.Mesh(orb, lit(HAZE[p.name], .02, { Mercury: 4.5, Mars: 3.2, Jupiter: .7, Venus: .6 }[p.name] || .2)); p.g.add(p.m); scene.add(p.g);
    if (p.name === 'Saturn') {
      const rg = new T.RingGeometry(1.22, 2.28, 160, 1);
      const ring = new T.Mesh(rg, mat(NOISE + `uniform vec3 c0;uniform float R;void main(){float r=length(vP.xy);float n=vn(vec3(r*46.,0.,0.))*.55+vn(vec3(r*140.,3.,0.))*.45;float a=smoothstep(1.23,1.3,r)*mix(.35,1.,smoothstep(1.48,1.56,r))*(1.-smoothstep(2.22,2.27,r));a*=1.-.93*smoothstep(1.94,1.955,r)*(1.-smoothstep(2.015,2.03,r));a*=.55+.6*n;vec3 L=normalize(-vW),o=vW-c0;float b=dot(o,L);float sh=b<0.?smoothstep(.93,1.04,length(o-L*b)/R):1.;gl_FragColor=vec4(mix(vec3(.62,.54,.42),vec3(.95,.87,.72),n)*mix(.08,1.,sh),a*.95);}`, { c0: { value: p.pos }, R: { value: 1 } }, { transparent: true, side: T.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; p.g.add(ring); p.ring = ring;
    }
  }

  /* giant words drawn behind the planets, so the globes cover part of them */
  const WORD = `uniform vec2 c,hs;varying vec2 q;void main(){q=uv;gl_Position=vec4(c+position.xy*hs*2.,0.,1.);}`;
  const words = Array.from({ length: 9 }, () => {
    const cv = document.createElement('canvas'), tx = new T.CanvasTexture(cv); tx.minFilter = T.LinearMipmapLinearFilter; tx.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ vertexShader: WORD, fragmentShader: `precision mediump float;uniform sampler2D map;uniform float k,a;uniform vec3 col;varying vec2 q;void main(){float v=q.y+(1.-k)*1.02;float g=v>1.?0.:texture2D(map,vec2(q.x,v)).r;gl_FragColor=vec4(col*g*a,1.);}`, blending: T.AdditiveBlending, transparent: false, depthTest: false, depthWrite: false, uniforms: { map: { value: tx }, c: { value: new T.Vector2() }, hs: { value: new T.Vector2(.1, .1) }, k: { value: 0 }, a: { value: 1 }, col: { value: new T.Color('#fff') } } }));
    m.frustumCulled = false; m.renderOrder = -3; m.visible = false; scene.add(m); return { m, cv, tx, u: m.material.uniforms, text: null, rise: 0, a: 1 };
  });
  const paint = (o, text) => { const x = o.cv.getContext('2d'), F = 400; const font = `600 ${F}px Jost, Futura, sans-serif`; x.font = font; o.cv.width = Math.ceil(x.measureText(text).width) + 120; o.cv.height = 420; x.fillStyle = '#000'; x.fillRect(0, 0, o.cv.width, 420); x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.fillText(text, 60, 306); o.tx.dispose(); o.tx.needsUpdate = true; o.text = text; };
  document.fonts?.load('600 100px Jost').then(() => words.forEach(o => { if (o.text) { paint(o, o.text); gl.initTexture(o.tx); } }));
  const lin = c => new T.Color().setRGB(...c.match(/\w\w/g).map(v => parseInt(v, 16) / 255));
  const INK = { white: lin('F5F7FA'), cyan: lin('72E0F5'), gold: lin('FFB347') };
  function drawWords(dt) {
    const sm = small(), step = sunStep === 1, W = VW, H = VH;
    const want = [['TERRA', 'white', 1], ['71%', 'cyan', 1], ['MOON', 'white', .16], step ? [tripText + ' BN KM', 'gold', .9] : [SEASONS[Math.max(0, seasonShown)].name.toUpperCase(), 'white', .2], focus >= 0 ? [PLANETS[focus].name.toUpperCase(), 'white', 1] : ['ORBIT', 'white', .13], ['5,200°C', 'gold', 1], ['AIR', 'cyan', .9], [PLACES[place].word, 'white', 1], null];
    want.forEach((q, i) => { const o = words[i], near = clamp(1 - Math.abs(s - i) * 1.7); if (!q || near <= 0) { o.m.visible = false; o.rise = 1; return; }
      if (o.text !== q[0]) { const counting = i === 3 && step && o.text && / BN/.test(o.text); if (o.text !== null && !counting) o.rise = 0; paint(o, q[0]); o.a = q[2]; }
      o.rise = still ? 1 : mix(o.rise, 1, 1 - Math.exp(-dt * 4)); o.a = mix(o.a, q[2], 1 - Math.exp(-dt * 6)); o.m.visible = true;
      const cap = H * (sm ? .125 : i === 6 ? .3 : .34), wide = W * (sm ? .9 : .9), f = Math.min(wide / (o.cv.width - 80), cap / 286);
      o.u.hs.value.set(o.cv.width * f / W, 420 * f / H); o.u.c.value.set(px * -.02, (sm ? (i === 6 ? .7 : .68) : i === 6 ? .5 : .42) - 90 * f / H + (s - i) * .16);
      o.u.k.value = Math.min(ease(near * 1.25), ease(o.rise)); o.u.a.value = o.a * soft(near * 2.2); o.u.col.value = INK[q[1]]; });
  }

  const warm = () => {
    ['TERRA', '71%', 'MOON', 'JUNE', 'ORBIT', '5,200°C', 'AIR', PLACES[place].word].forEach((v, i) => { if (words[i].text === null || words[i].text === v) { if (words[i].text === null) paint(words[i], v); gl.initTexture(words[i].tx); } });
    const keep = []; scene.traverse(o => { keep.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    gl.setScissorTest(true); gl.setScissor(0, 0, 1, 1); gl.render(scene, cam); gl.setScissorTest(false); keep.forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; });
  };

  /* labels in the scene */
  const box = $('#labels'), W3 = V();
  const label = (text, fn) => { const e = document.createElement(fn ? 'button' : 'span'); e.textContent = text; if (fn) { e.type = 'button'; e.tabIndex = -1; e.onclick = fn; e.style.padding = '8px'; } box.append(e); return e; };
  const put = (e, v, k, dx = 0, dy = 0, centre) => {
    W3.copy(v).project(cam); const show = k > .02 && W3.z < 1 && Math.abs(W3.x) < 1.05 && Math.abs(W3.y) < 1.05;
    e.style.visibility = show ? 'visible' : 'hidden'; if (!show) return; e.style.opacity = k; e.style.pointerEvents = fnOn(e, k);
    e.style.transform = `translate(${Math.min((W3.x + 1) / 2 * VW + dx, VW - (centre ? 80 : 90)).toFixed(1)}px,${((1 - W3.y) / 2 * VH + dy).toFixed(1)}px) translate(${centre ? '-50%' : '0'},-50%)`;
  };
  const fnOn = (e, k) => e.tagName === 'BUTTON' && k > .5 ? 'auto' : 'none';
  const planetL = PLANETS.map((o, i) => label(o.name, () => setFocus(i)));

  /* ---------- camera poses: az from the Sun direction, elevation, distance, shift of the subject in the frame ---------- */
  // sunW: 0 looks at Earth, 1 looks at the Sun. lock: pose turns with Earth so the light stays put.
  const wide = [
    { az: -62, el: 12, r: 5.2, x: 0, y: -.02 }, { az: -48, el: 8, r: 5.8, x: 0, y: -.02 }, { az: -52, el: 20, r: 14.5, x: 0, y: .02 },
    { az: 20, el: 23, r: 102, x: 0, y: .05, sunW: 1 }, { az: 35, el: 25, r: 250, x: 0, y: .07, sunW: 1 },
    { az: -50, el: 17, r: 5.6, x: 0, y: -.02 }, { az: -40, el: 10, r: 3.95, x: 0, y: -.45 }, { az: -34, el: 0, r: 4.7, x: 0, y: -.05 }, { az: -80, el: 8, r: 46, x: 0, y: .2 }];
  const tall = [
    { az: -62, el: 12, r: 9.2, x: 0, y: .13 }, { az: -48, el: 8, r: 9.6, x: 0, y: .13 }, { az: -52, el: 24, r: 27, x: 0, y: .17 },
    { az: 20, el: 30, r: 200, x: 0, y: .17, sunW: 1 }, { az: 35, el: 34, r: 640, x: 0, y: .185, sunW: 1 },
    { az: -50, el: 17, r: 12, x: 0, y: .175 }, { az: -40, el: 10, r: 11, x: 0, y: .165 }, { az: -34, el: 0, r: 10.6, x: 0, y: .165 }, { az: -80, el: 8, r: 46, x: 0, y: .2 }];

  let yearT = .43, earthAz = yearT * TAU, lockAz = earthAz + Math.PI, rate = 0, turnA = 3.7, cloudA = 0, s = 0, fw = 0, lastFocus = 0, dawn = still ? 0 : 1, awake = false, dragV = 0, held = 0, away = 0, lifeEl = .2, mx = 0, my = 0, px = 0, py = 0;
  const eye = V(), look = V(), P = V(), O = V();
  addEventListener('pointermove', e => { mx = e.clientX / VW - .5; my = e.clientY / VH - .5; });
  // drag the globe; vertical swipes still scroll the page
  const space = $('#space'); let grab = null;
  const canTurn = () => s < 2.4 || (s > 5.6 && s < 7.6);
  space.onpointerdown = e => { if (!canTurn()) return; grab = e.clientX; dragV = 0; space.setPointerCapture(e.pointerId); space.style.cursor = 'grabbing'; };
  space.onpointermove = e => { if (grab === null) { space.style.cursor = canTurn() ? 'grab' : ''; return; } const d = (e.clientX - grab) / Math.min(VW, VH) * 2.4; grab = e.clientX; turnA += d; dragV = mix(dragV, d * 60, .3); held = 6; };
  space.onpointerup = space.onpointercancel = () => { grab = null; space.style.cursor = ''; };
  $('#places').addEventListener('click', () => { held = 0; dragV = 0; });
  // click a planet directly
  addEventListener('click', e => { if (Math.round(s) !== 4 || e.target.closest('button,a,input,.copy>*,header')) return; let best = -1, bd = 60; PLANETS.forEach((p, i) => { W3.copy(p.pos).project(cam); const d = Math.hypot((W3.x + 1) / 2 * VW - e.clientX, (1 - W3.y) / 2 * VH - e.clientY); if (d < bd) { bd = d; best = i; } }); if (best >= 0) setFocus(best); });

  // critically damped spring: eases in as well as out
  let sv = 0; const spring = (x, to, k, dt) => { const d = x - to, e = Math.exp(-k * dt), q = (sv + k * d) * dt; sv = (sv - k * q) * e; return to + (d + q) * e; };
  let last = performance.now(), slow = 0, frames = 0;
  function frame(now, force) {
    if (!force) requestAnimationFrame(frame); if (document.hidden && !force) return;
    const dt = force ? force : Math.min(.05, (now - last) / 1000), raw = now - last; last = now;
    if (!force && frames++ > 60) { slow = mix(slow, raw, .04); if (slow > 21 && ratio > .8) { ratio = Math.max(.8, ratio * .82); slow = 12; frames = 0; size(); } }
    if (!force) lenis?.raf(now);
    const at = readScroll(); mark(Math.round(at.s)); const damp = k => still ? 1 : 1 - Math.exp(-dt * k);
    s = still ? at.s : spring(s, at.s, small() ? 9 : 13, dt); fadeText(s); readout(s, at); paper(); setStep(at.i > 3 || (at.i === 3 && at.hold > .5) ? 1 : 0); if (Math.abs(s - at.s) > 2.5) s = at.s - Math.sign(at.s - s) * 2.5;
    const move = still ? 0 : 1, i0 = clamp(Math.floor(s), 0, 7), t = ease(s - i0), w = i => ease(1 - Math.abs(s - i));
    clock.value += dt * move;

    /* time: Earth only travels while we look at the whole orbit */
    const K = small() ? tall : wide, a = K[i0], b = K[i0 + 1], lk = mix(a.sunW ? 0 : 1, b.sunW ? 0 : 1, t);
    if (w(3) < .05) season = -1;
    if (w(4) < .05 && focus >= 0) setFocus(-1);
    fw = mix(fw, focus >= 0 ? 1 : 0, damp(focus >= 0 ? 2.4 : 3)); if (focus >= 0) lastFocus = focus;
    rate = mix(rate, lk < .001 && season < 0 ? (s > 3.5 ? speed : 1) * (focus >= 0 ? .12 : 1) * move : 0, damp(3));
    let dT = rate * dt / 26;
    if (season >= 0) { let d = SEASONS[season].a - (yearT % 1 + 1) % 1; d -= Math.round(d); dT = d * damp(2.5); }
    yearT += dT; earthAz += dT * TAU; lockAz += dT * TAU; if (lk < .001) lockAz = turn(lockAz);
    if (w(3) > .5) showSeason(season >= 0 ? season : [3, 0, 1, 2][Math.round((yearT % 1 + 1) % 1 * 4) % 4]);

    /* bodies */
    const out = w(3), all = w(4), grow = 1 + out * 1.3 + all * .9;
    PLANETS.forEach((p, i) => {
      const an = p.a0 + yearT * TAU / p.period, isE = p.name === 'Earth'; p.pos.copy(dirOf(isE ? earthAz : an)).multiplyScalar(p.orbit);
      const u = p.path.material.uniforms; u.at.value = isE ? earthAz : an; u.k.value = (isE ? Math.max(out, all) : all) * (1 - ease(fw * all * 1.4)); p.path.visible = u.k.value > .01;
      p.size = p.r * (isE ? grow : 1.75 * all) * (i === lastFocus || !(fw * all) ? 1 : 1 - ease(fw * all * 1.6)); // the others step aside for a close-up
      if (p.g) { p.g.visible = all > .01; p.g.position.copy(p.pos); p.g.scale.setScalar(Math.max(.001, p.size)); p.m.rotation.y += dt * .12 * move; if (p.ring) p.ring.material.uniforms.R.value = p.size; }
    });
    const E = PLANETS[2].pos; earth.position.copy(E); earth.scale.setScalar(Math.max(.001, PLANETS[2].size)); cut.c.value.copy(E); rimU.R.value = grow;
    sun.scale.setScalar(Math.max(.01, 1 + all * .25 - w(8) * .99)); halo.visible = w(8) < .5; halo.scale.setScalar(44 * (1 + all * .5));

    /* spin: free, or steered so that the chosen place faces the camera in daylight */
    const life = w(7), pl = PLACES[place].at, camAz = lockAz + mix(a.az, b.az, t) * RAD;
    O.copy(dirOf(pl[1] * RAD, pl[0] * RAD)).applyAxisAngle(V(0, 1, 0), turnA).applyAxisAngle(V(0, 0, 1), -23.44 * RAD);
    if (held > 0) held -= dt; if (grab === null && dragV) { turnA += dragV * dt; dragV *= Math.exp(-dt * 1.8); }
    if (life > .3 && held <= 0) { turnA += turn(lockAz - 34 * RAD - azOf(O)) * damp(2.2); lifeEl = mix(lifeEl, Math.asin(clamp(O.y, -.94, .94)), damp(2.2)); } else if (life <= .3 && grab === null) turnA += dt * .055 * move;
    spin.rotation.y = turnA; cloudA += dt * .009 * move; clouds.rotation.y = turnA + cloudA; eU.cs.value = -cloudA / TAU;

    /* Moon: phase 0 is between Earth and Sun */
    if (!dayHeld && w(2) > .5) { day = (day + dt * 1.1 * move) % 29.5; $('#day').value = day; fill($('#day')); }
    if (w(2) > .1) drawPhase(); else if (w(2) < .02) dayHeld = false;
    const near = clamp(s - 1), mr = s < 2 ? mix(15, 3.7, ease(near)) : mix(3.7, 4.5, ease(s - 2)), mk = s < 2 ? clamp(near * 3) : s < 3 ? 1 : out, mAz = lockAz + (day / 29.53) * TAU;
    P.copy(dirOf(mAz)).multiplyScalar(mr); P.y += Math.sin(mAz) * .12; moon.position.copy(E).add(P);
    moon.scale.setScalar(Math.max(.001, .273 * Math.min(1, mk) * (1 + out * .8))); moon.visible = mk > .01; moon.rotation.y = mAz + Math.PI;
    moonPath.position.copy(E); moonPath.scale.setScalar(Math.max(.01, Math.hypot(P.x, P.z))); moonPath.material.uniforms.at.value = mAz; moonPath.material.uniforms.k.value = w(2) * .8; moonPath.visible = w(2) > .01;

    /* interior */
    const op = still ? w(5) : ease(clamp(w(5) * 1.5 - .5)); cut.open.value = op * 50 * RAD; cut.az.value = lockAz - (50 - 6) * RAD; inside.visible = op > .002;
    faceA.rotation.y = cut.az.value - cut.open.value; faceB.rotation.y = cut.az.value + cut.open.value;

    if (w(5) > .1) { const h = at.i > 5 ? 1 : at.i < 5 ? 0 : at.hold, L = h < .2 ? 0 : h < .5 ? 1 : h < .75 ? 2 : 3; layerOn.value = mix(layerOn.value, L, damp(5)); [...$('#layers').children].forEach((li, i) => li.classList.toggle('on', i === L)); }

    /* camera */
    const ln = (k, d = 0) => mix(a[k] ?? d, b[k] ?? d, t);
    const el7 = i => i === 7 ? lifeEl * .9 : K[i].el * RAD;
    let az = ln('az') * RAD + lk * lockAz, el = mix(el7(i0), el7(i0 + 1), t), r = Math.exp(mix(Math.log(a.r), Math.log(b.r), t)), sx = ln('x'), sy = ln('y');
    look.copy(E).multiplyScalar(1 - ln('sunW'));
    if (awake) dawn = Math.max(0, dawn - dt / 5.5);
    if (i0 === 0 && dawn) { const k = ease(dawn) * (1 - t); az -= 117 * RAD * k; el -= 5 * RAD * k; r *= 1 - .1 * k; }
    if (i0 === 0) r *= 1 - .06 * (at.i === 0 ? at.hold : 1) * (1 - t);
    if (at.i === 8 && !still) away = mix(away, at.hold, damp(4)); else away = mix(away, 0, damp(4));
    r *= Math.exp(soft(away / .85) * 3 * w(8)); spark.position.copy(E); spark.scale.setScalar(r * .03); spark.material.uniforms.k.value = soft(away * 1.5 - .3) * w(8); spark.visible = w(8) > .1;
    const f = fw * all; sy = mix(sy, small() ? .165 : -.02, f);
    if (f > .001) { const p = PLANETS[lastFocus]; look.lerp(p.pos, f); const fr = p.size * (p.ring ? 11 : 6.6) * (small() ? 1.85 : 1); r = Math.exp(mix(Math.log(r), Math.log(fr), f)); az += turn(azOf(p.pos) + Math.PI - 48 * RAD - az) * f; el = mix(el, (p.ring ? 16 : 9) * RAD, f); }
    px = mix(px, mx, damp(3)); py = mix(py, my, damp(3)); az += px * -.07 * move + (still ? 0 : Math.sin(scrollY / VH * .8) * .07); // a slow drift, so the view never freezes mid-scroll el += py * .05 * move;
    eye.copy(dirOf(az, el)).multiplyScalar(r).add(look);
    cam.position.copy(eye); cam.near = Math.max(.02, r * .04); cam.far = 3000; cam.lookAt(look);
    cam.setViewOffset(VW, VH, -sx * VW, sy * VH, VW, VH); cam.updateMatrixWorld();
    sky.position.copy(eye); sky.userData.m.uniforms.px.value = ratio * 1.5; halo.quaternion.copy(cam.quaternion); spark.quaternion.copy(cam.quaternion);

    /* atmosphere */
    const ak = w(6); air.visible = ak > .01; rimU.k.value = 1 - ak * .8; let step = at.i > 6 ? 4 : at.i < 6 ? 0 : at.hold * 5.1;
    if (air.visible) { air.position.copy(E); air.quaternion.copy(cam.quaternion); const d = eye.distanceTo(E); air.lookAt(eye); airU.g.value = d / Math.sqrt(d * d - 1); airU.k.value = ak; airU.on.value = mix(airU.on.value, Math.min(4, Math.floor(step)), damp(5)); }
    if (ak > .1) [...$('#climb').children].forEach((li, i) => li.classList.toggle('on', i === Math.min(4, Math.floor(step))));

    drawWords(dt);
    gl.render(scene, cam);

    /* labels */
    const sm = small(); W3.set(0, 0, 0).project(cam); const sunX = W3.x, sunY = W3.y;
    const taken = []; // outer planets first; a label that would collide is left out
    [2, 7, 6, 5, 4, 3, 1, 0].forEach(i => { const p = PLANETS[i], dy = p.size * (p.ring ? 1.35 : 1) / r * VH * 1.6 + 16; W3.copy(p.pos).project(cam); const x = W3.x * VW / 2, y = -W3.y * VH / 2 + dy, hit = taken.some(q => Math.abs(q[0] - x) < 74 && Math.abs(q[1] - y) < 36) || (i < 3 && Math.hypot(W3.x - sunX, W3.y - sunY) < .09); if (!hit) taken.push([x, y]); put(planetL[i], p.pos, all > .93 && !hit ? all * (1 - fw) : 0, 0, dy, 1); });
  }
  window.TERRA = { step: (n = 40, dt = .05) => { for (let i = 0; i < n; i++) frame(performance.now(), dt); } };

  /* Earth first, everything else after */
  Promise.all([tex(small() ? 'earth-m' : 'earth', t => eU.day.value = t, 1), tex('clouds', t => eU.cl.value = t, 1), tex('night', t => eU.night.value = t, 1), tex('water', t => eU.wat.value = t, 1)]).then(() => {
    warm(); $('#space').classList.add('ready'); awake = true;
    $('#load').textContent = small() ? 'Scroll to travel' : 'Scroll to travel. Drag to turn the globe.';
    return Promise.all([tex('normal', t => eU.nor.value = t), tex('moon', async (t, blob) => { moon.material.uniforms.map.value = t; discImg = await createImageBitmap(blob); discDay = -1; drawPhase(); }), tex('detail', t => eU.det.value = t), tex('sky', t => dust.material.uniforms.map.value = t), ...PLANETS.filter(p => p.g).map(p => tex(p.name.toLowerCase(), t => p.m.material.uniforms.map.value = t))]);
  }).then(() => { warm(); window.TERRA.ready = true; });
  s = readScroll().s; if (location.search !== '?hold') requestAnimationFrame(frame);
}
measure();
window.THREE ? start() : flat();
}
