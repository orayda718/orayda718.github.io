import { Garden, SPECIES, PRINT, TINT, clamp, ease, hashName, random, speciesFromName } from './garden.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOOKS = { xray: 'X-ray', halftone: 'halftone', rhinestone: 'rhinestones', pixel: 'pixels', scan: 'scanlines', ascii: 'ASCII', contour: 'contour lines' };
const lookName = n => LOOKS[Object.keys(PRINT)[n]];

splitName(); portrait();

let garden;
try { garden = new Garden($('#garden')); } catch (e) { console.info('Showing the page without flowers:', e.message); }
if (garden) start();

/* ---------- the name: each letter thickens as the cursor nears ----------- */

function splitName() {
  for (const line of $$('.name .line')) line.innerHTML = [...line.textContent].map(c => `<span class="ch">${c}</span>`).join('');
}

/* ---------- the avatar, printed as halftone dots ------------------------- */

function portrait() {
  const frame = $('.portrait-frame'), img = $('img', frame), cv = $('canvas', frame), x = cv.getContext('2d');
  let dots = [], open = 0, want = 0, raf = 0, S = 0; const mouse = [.5, .5];
  const build = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2); S = frame.clientWidth; cv.width = cv.height = S * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(S / 5.2), t = document.createElement('canvas'); t.width = t.height = n;
    const c = t.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, n, n);
    const d = c.getImageData(0, 0, n, n).data; dots = [];
    for (let i = 0; i < n * n; i++) {
      const a = d[i * 4 + 3] / 255; if (a < .3) continue;
      const l = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255, dark = clamp((.9 - l) / .8), r = (.13 + .5 * dark ** 1.25) * a;
      dots.push([(i % n + .5) / n, (Math.floor(i / n) + .5) / n, r / n]);
    }
    draw();
  };
  const draw = () => {
    raf = 0; open += (want - open) * (calm ? 1 : .14); if (Math.abs(want - open) < .003) open = want;
    x.clearRect(0, 0, S, S); x.fillStyle = '#6d1f35'; x.beginPath();
    for (const [u, v, r] of dots) { x.moveTo((u + r) * S, v * S); x.arc(u * S, v * S, r * S, 0, 7); }
    x.fill();
    if (open > 0) {
      const w = S * .46 * open, cx = clamp(mouse[0], .23, .77) * S, cy = clamp(mouse[1], .23, .77) * S;
      x.save(); x.beginPath(); x.rect(cx - w / 2, cy - w / 2, w, w); x.clip(); x.fillStyle = '#f4f2f3'; x.fillRect(0, 0, S, S); x.drawImage(img, 0, 0, S, S); x.restore();
      x.strokeStyle = '#24191a'; x.lineWidth = 1; x.strokeRect(cx - w / 2, cy - w / 2, w, w);
    }
    if (open !== want) queue();
  };
  const queue = () => { raf ||= requestAnimationFrame(draw); };
  frame.addEventListener('pointermove', e => { const b = frame.getBoundingClientRect(); mouse[0] = (e.clientX - b.left) / S; mouse[1] = (e.clientY - b.top) / S; want = 1; queue(); });
  frame.addEventListener('pointerleave', () => { want = 0; queue(); });
  img.loading = 'eager';
  img.decode().then(build, () => { img.style.opacity = 1; });
  addEventListener('resize', () => img.complete && build());
}

/* ---------- everything that needs the garden ----------------------------- */

function start() {
  document.documentElement.classList.add('live');
  let clock = 0, last = 0, dirty = true, slow = 0, frames = 0;
  const work = $('#work'), about = $('#about'), hero = $('#top'), contact = $('#contact'), stage = $('.stage');
  const projects = $$('.project').map(el => ({ el, species: SPECIES[el.dataset.flower], print: PRINT[el.dataset.print], tint: TINT[el.dataset.tint], dense: +el.dataset.dense || 1, title: $('h3', el).textContent }));
  // The stage hides all but one project, so lazy images would otherwise arrive late.
  addEventListener('load', () => $$('.plate img').forEach(i => { i.loading = 'eager'; }));
  work.style.height = `${projects.length * 95 + 5}svh`;

  const index = $('.index');
  projects.forEach((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = p.title;
    b.addEventListener('click', () => scrollTo({ top: work.offsetTop + (i + .35) * step(), behavior: calm ? 'auto' : 'smooth' }));
    index.append(Object.assign(document.createElement('li'), {})); index.lastChild.append(b); p.button = b;
  });

  const heroFlowers = [
    garden.add({ species: SPECIES.poppy, tint: TINT.rose, seed: .13, tilt: .62, roll: -.12, dense: .82, delay: .25, leaves: [] }),
    garden.add({ species: SPECIES.lily, tint: TINT.wine, seed: .47, tilt: .8, roll: .2, dense: .72, delay: .7, leaves: [{ t: .52, size: 1, roll: .75 }, { t: .36, size: .8, roll: -.7 }] }),
    garden.add({ species: SPECIES.anemone, tint: TINT.smoke, seed: .3, tilt: 1.02, roll: .1, dense: .62, delay: .5, leaves: [{ t: .45, size: .75, roll: -.6 }] }),
    garden.add({ species: SPECIES.poppy, tint: TINT.mauve, seed: .82, tilt: .22, roll: -.05, dense: .8, delay: 1, leaves: [] }),
    garden.add({ species: SPECIES.tulip, tint: TINT.rose, seed: .64, tilt: .3, roll: -.3, dense: .78, delay: 1.2, leaves: [{ t: .5, size: 1.1, roll: -.9 }] }),
  ];
  const grass = Array.from({ length: 9 }, (_, i) => garden.add({ species: { layers: [], stamens: [] }, stemWidth: [1.1, .25], stem: .7, seed: i / 9, delay: .2 + i * .1, sway: 1.8, bend: (i % 2 ? 1 : -1) * .8, name: '' }));
  const aboutFlower = garden.add({ species: SPECIES.lily, tint: TINT.wine, seed: .21, tilt: .95, roll: .28, dense: .95, bloom: 0, grow: 0, stemTint: TINT.wine, stemWidth: [7, 5], leaves: [{ t: .4, size: .9, roll: -.8, dense: .8 }, { t: .55, size: .7, roll: .9, dense: .8 }] });
  const star = garden.add({ species: projects[0].species, tint: projects[0].tint, fixed: true, stemTint: TINT.pearl, stemWidth: [7, 4], bloom: 0, grow: 0, seed: .3, leaves: [{ t: .5, size: .8, roll: .8, dense: .7 }, { t: .34, size: .9, roll: -.7, dense: .7 }] });
  const named = garden.add({ species: speciesFromName('Orayda'), tint: TINT.rose, seed: .5, tilt: .95, roll: -.12, dense: .8, bloom: 0, grow: 0, stemWidth: [5, 3], leaves: [{ t: .42, size: .8, roll: .8 }, { t: .55, size: .7, roll: -.8 }] });
  const fly = { on: true, x: -80, y: 300, scale: 34, flap: .4, dir: .3, tint: TINT.wine, vx: 0, vy: 0, rest: 0 }; garden.wings.push(fly);

  const nameLines = $$('.name .line'), letters = $$('.name .ch').map(el => ({ el, w: 100, x: 0, y: 0 }));
  let W, H, small, tops = {};
  const step = () => (work.offsetHeight - H) / projects.length;

  function layout() {
    W = document.documentElement.clientWidth; H = innerHeight; small = W <= 860;
    // On phones the address bar shows and hides; size the film for the tallest state.
    garden.resize(W, $('#garden').clientHeight || H);
    tops = { hero: hero.offsetHeight, about: about.offsetTop, work: work.offsetTop, contact: contact.offsetTop };
    const s = small ? Math.min(W * .3, 150) : Math.min(W * .135, H * .25), floor = tops.hero;
    const spots = small
      ? [[.6, .55, 1.12, .74], [.2, .63, .9, .66], [.86, .72, .82, .9], [.36, .455, .7, .7], [.93, .41, .72, .98]]
      : [[.535, .43, 1.18, .55], [.705, .57, 1.12, .64], [.865, .3, .98, .75], [.4, .63, .74, .5], [.945, .71, .8, .82]];
    heroFlowers.forEach((f, i) => { const [x, y, k, rx] = spots[i]; f.x = x * W; f.y = y * floor; f.scale = s * k; f.root = [rx * W, floor * (small ? 1.12 : 1.24)]; f.stemWidth = small ? [2.6, 1.6] : [3.6, 2.2]; });
    grass.forEach((g, i) => { const r = random(i * 77 + 5); g.x = W * (.33 + .66 * r()); g.y = floor * (.18 + .6 * r()); g.root = [W * ((small ? .66 : .5) + .3 * r()), floor * 1.2]; });
    const a = small ? W * .36 : Math.min(W * .21, H * .4);
    aboutFlower.scale = a; aboutFlower.x = W * (small ? .6 : .775); aboutFlower.y = tops.about + (small ? $('.about .statement').offsetHeight + H * .16 + a * 1.15 : H * .62); aboutFlower.root = [W * (small ? .98 : .9), tops.about + about.offsetHeight - (small ? 60 : 110)];
    star.scale = small ? Math.min(W * .34, H * .17) : Math.min(W * .19, H * .33);
    const g = $('#grow'), gy = g.offsetTop + tops.contact;
    named.scale = small ? W * .33 : Math.min(W * .17, H * .29); named.x = W * (small ? .55 : .74); named.y = gy + (small ? H * .7 : H * .36); named.root = [W * (small ? .62 : .79), tops.contact + g.offsetTop + g.offsetHeight + (small ? 30 : 90)];
    const sy = scrollY; letters.forEach(l => { const b = l.el.getBoundingClientRect(); l.x = b.left + b.width / 2; l.y = b.top + b.height / 2 + sy; });
    dirty = true;
  }

  /* ---- projects: the flower closes, changes species, and opens again ---- */
  let current = -1, target = -1, swapAt = 0, openAt = 0, starBloom = 0, look = 0, lookFrom = 0, lookMix = 1;
  function choose(i, now) {
    if (i === target) return; target = i; swapAt = now + (current < 0 || calm ? 0 : .42);
    if (current >= 0) projects[current].el.classList.remove('is-in');
  }
  function swap(now) {
    projects.forEach((p, i) => { p.el.classList.toggle('is-on', i === target); p.el.inert = i !== target; if (i === target) p.button.setAttribute('aria-current', 'true'); else p.button.removeAttribute('aria-current'); });
    const p = projects[target]; current = target; openAt = now; star.species = p.species; star.tint = p.tint; star.dense = p.dense; updateLens.last = null; star.seed = .3 + target * .13;
    const poses = [[1.0, .1], [.62, -.12], [.28, .08], [.78, .2], [.98, -.15]]; [star.tilt, star.roll] = poses[target] ?? poses[0];
    lookFrom = look; look = p.print; lookMix = 0;
    void p.el.offsetWidth; p.el.classList.add('is-in');
  }

  /* ---- the name field ---- */
  const field = $('#your-name'), note = $('#grow-note'); let typed = 'Orayda', regrow = 0, pending = null;
  const describe = s => { note.textContent = `${s.petals} petals, and always the same ones for “${s.name}”.`; };
  const tints = [TINT.rose, TINT.wine, TINT.smoke, TINT.mauve];
  function plant(name) { const s = speciesFromName(name), r = random(hashName(name.toLowerCase()) ^ 99); pending = { s, tint: tints[Math.floor(r() * 4)], tilt: .6 + r() * .5, roll: -.25 + r() * .5, seed: r() }; describe(s); regrow = -1; dirty = true; }
  field.addEventListener('input', () => { field.style.fontSize = ''; const fit = field.clientWidth / field.scrollWidth; if (fit < 1) field.style.fontSize = `${Math.max(20, parseFloat(getComputedStyle(field).fontSize) * fit * .97)}px`;
    typed = field.value.trim().slice(0, 40) || 'Orayda'; clearTimeout(plant.t); plant.t = setTimeout(plant, 260, typed); });
  $('#grow').addEventListener('submit', e => e.preventDefault());
  plant(typed); Object.assign(named, { species: pending.s, tint: pending.tint, tilt: pending.tilt, roll: pending.roll, seed: pending.seed }); pending = null;
  $('#save').addEventListener('click', savePicture);

  function savePicture() {
    const size = 1600, cv = document.createElement('canvas'), g = new Garden(cv); g.quality = 1; g.resize(800, 1000);
    g.add({ ...pick(named), x: 400, y: 400, root: [430, 1040], scale: 215, bloom: 1, grow: 1, fixed: true }); g.render(clock, 0, 0);
    const out = document.createElement('canvas'), k = 2; out.width = size; out.height = size * 1.25; const x = out.getContext('2d');
    x.fillStyle = '#f4f2f3'; x.fillRect(0, 0, out.width, out.height); x.globalCompositeOperation = 'difference'; x.drawImage(cv, 0, 0, out.width, out.height);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = '#24191a'; x.font = `200 ${46 * k}px Kalnia, serif`; x.fillText(typed, 40 * k, 950 * k, 720 * k);
    out.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${typed.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}-flower.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); g.gl.getExtension('WEBGL_lose_context')?.loseContext(); }, 'image/png');
  }
  const pick = f => ({ species: f.species, tint: f.tint, tilt: f.tilt, roll: f.roll, seed: f.seed, dense: f.dense, leaves: f.leaves, stemTint: f.stemTint, stemWidth: [6, 3.5] });

  /* ---- pointer ---- */
  const bar = $('.bar'), lens = $('#lens'), box = { x: 0, y: 0, w: 0, h: 0, a: 0 }, mouse = { x: -999, y: -999, vx: 0, vy: 0, seen: false, t: -9 };
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    if (mouse.seen) { mouse.vx += e.clientX - mouse.x; mouse.vy += e.clientY - mouse.y; }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; mouse.t = clock; dirty = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.seen = false; dirty = true; });
  addEventListener('click', e => {
    if (e.target.closest('a,button,input,label')) return;
    const f = nearest(e.clientX, e.clientY, 1); if (f && !calm) f.pulse = clock;
  });
  const shown = [...heroFlowers, aboutFlower, star, named];
  const screen = f => [f.x + f.ox - (f.fixed ? 0 : scrollX), f.y + f.oy - (f.fixed ? 0 : scrollY)];
  function nearest(x, y, reach) {
    let best = null, bd = 1e9;
    for (const f of shown) if (f.visible && f.bloom > .4) { const [a, b] = screen(f), d = Math.hypot(a - x, b - y) / (f.scale * reach); if (d < 1 && d < bd) { bd = d; best = f; } }
    return best;
  }
  const altOf = y => bandAt(y)?.alt ?? 0;
  const bandAt = y => { let r = garden.bands[0]; for (const b of garden.bands) if (y + scrollY >= b.y) r = b; return r; };

  function updateLens(dt) {
    const over = mouse.seen && !document.elementFromPoint(mouse.x, mouse.y)?.closest('a,button,input,.portrait-frame');
    let f = null, tx, ty, tw, th;
    if (fine) {
      f = over ? nearest(mouse.x, mouse.y, .95) : null;
      if (f) { const [a, b] = screen(f), s = f.scale; tw = th = s * 1.05; tx = a + (mouse.x - a) * .55 - tw / 2; ty = b + (mouse.y - b) * .55 - th / 2; }
      else { tw = th = 54; tx = mouse.x - 27; ty = mouse.y - 27; }
    } else {
      // On touch there is no cursor, so the frame looks around by itself.
      const vis = shown.filter(q => { const [a, b] = screen(q); return q.visible && q.bloom > .7 && b > 60 && b < H - 60 && a > 0 && a < W; });
      if (vis.length) { f = vis[Math.floor(clock / 3.2) % vis.length]; const [a, b] = screen(f), s = f.scale * .95; tw = th = s; tx = a - s / 2 + Math.sin(clock * .8) * s * .22; ty = b - s / 2 + Math.cos(clock * .63) * s * .2; }
    }
    const on = !!f; const k = calm ? 1 : 1 - Math.exp(-dt * (f ? 11 : 22));
    if (tx !== undefined) {
      if (box.a < .02) { box.x = tx + tw / 2; box.y = ty + th / 2; box.w = box.h = 0; }
      box.x += (tx - box.x) * k; box.y += (ty - box.y) * k; box.w += (tw - box.w) * k; box.h += (th - box.h) * k;
    }
    box.a += ((on ? 1 : 0) - box.a) * Math.min(1, dt * 9);
    lens.classList.toggle('on', on);
    lens.style.transform = `translate(${box.x.toFixed(1)}px,${box.y.toFixed(1)}px)`; lens.style.width = `${box.w.toFixed(1)}px`; lens.style.height = `${box.h.toFixed(1)}px`;
    garden.lens = box.a > .05 ? [box.x, box.y, box.w, box.h] : [0, 0, 0, 0];
    if (f && f !== updateLens.last) { const n = f === named ? typed : f.species.name; $('.lens-name').textContent = n; updateLens.last = f; }
    if (f) { const t = `in ${lookName(altOf(box.y + box.h / 2))}`; if (t !== updateLens.look) $('.lens-look').textContent = updateLens.look = t; }
  }

  /* ---- butterfly: visits whichever flower is on screen ---- */
  function updateFly(dt) {
    const y = scrollY, stops = shown.filter(f => f.visible && f.bloom > .6 && screen(f)[1] > H * .1 && screen(f)[1] < H * .92);
    if (clock > fly.rest || !fly.goal || !stops.includes(fly.goal)) { const o = stops.filter(f => f !== fly.goal); fly.goal = o[Math.floor(Math.random() * o.length)] ?? stops[0]; fly.rest = clock + 7 + Math.random() * 6; fly.off = [Math.random() - .5, -.5 - Math.random() * .35]; }
    let gx = W * 1.1, gy = H * .2; if (fly.goal) { const [a, b] = screen(fly.goal); gx = a + fly.off[0] * fly.goal.scale; gy = b + fly.off[1] * fly.goal.scale; }
    fly.fixed = true; const dx = gx - fly.x, dy = gy - fly.y, d = Math.hypot(dx, dy), away = d > 26;
    const wob = away ? 1 : 0, pull = Math.min(d, 260) * 1.5;
    fly.vx += ((dx / (d + 1)) * pull + Math.sin(clock * 5.1) * 190 * wob - fly.vx * 2.4) * dt; fly.vy += ((dy / (d + 1)) * pull + Math.cos(clock * 6.7) * 230 * wob - fly.vy * 2.4) * dt;
    fly.x += fly.vx * dt; fly.y += fly.vy * dt;
    const want = away ? .75 + .72 * Math.sin(clock * 21) : .55 + .5 * Math.sin(clock * 1.7); fly.flap += (want - fly.flap) * Math.min(1, dt * 24);
    const dir = away ? clamp(fly.vx * .004, -1, 1) : fly.dir * .98 + .3 * .02; fly.dir += (dir - fly.dir) * Math.min(1, dt * 4);
    fly.scale = small ? 26 : 42; fly.tint = fly.y + y > tops.work - 60 && fly.y + y < tops.contact + 40 ? TINT.glow : TINT.wine;
  }

  function updateLetters() {
    if (scrollY > H || calm || !fine) return;
    for (const l of letters) {
      const d = mouse.seen ? Math.hypot(l.x - mouse.x, l.y - scrollY - mouse.y) : 1e4;
      const want = 100 + 330 * Math.exp(-((d / (W * .11)) ** 2)), w = l.w + (want - l.w) * .14;
      if (Math.abs(w - l.w) > .4) { l.w = w; l.el.style.fontWeight = Math.round(w); }
    }
  }

  /* ---- frame ---- */
  const open = (f, from, len) => ease((clock - from) / len);
  function frame(ms) {
    requestAnimationFrame(frame);
    const now = ms / 1000, dt = Math.min(.05, now - last || .016); last = now;
    if (document.hidden) return;
    if (calm && !dirty && scrollY === frame.y) return;
    dirty = false; frame.y = scrollY; clock += dt;
    // If the graphics card struggles, draw fewer pixels.
    if (clock > 2 && !calm) { slow += dt > .026 ? 1 : 0; if (++frames === 90) { if (slow > 45 && garden.quality > 1) { garden.quality = garden.quality > 1.5 ? 1.5 : 1; garden.resize(garden.w, garden.h); } frames = slow = 0; } }

    const y = scrollY, t = calm ? 99 : clock;
    for (const f of heroFlowers) { f.grow = ease((t - f.delay * .5) / 1.9); f.bloom = ease((t - f.delay - .75) / 2.6); }
    for (const g of grass) g.grow = ease((t - g.delay * .6) / 2.4);
    const ap = clamp((y + H - aboutFlower.y + (small ? 60 : 0)) / (H * .62)); aboutFlower.grow = calm ? 1 : ease(ap * 1.5); aboutFlower.bloom = calm ? 1 : ease((ap - .3) * 1.5); aboutFlower.yaw = (y - tops.about) * .0006;

    const inWork = y + H * .55 > tops.work && y < tops.contact;
    star.visible = y + H > tops.work && y < tops.contact;
    if (inWork) choose(clamp(Math.floor((y - tops.work) / step()), 0, projects.length - 1), now);
    if (target !== current && now >= swapAt) swap(now);
    if (star.visible) {
      const st = stage.getBoundingClientRect(), closing = target !== current;
      const goal = !inWork || closing ? 0 : 1; starBloom += (goal - starBloom) * (calm ? 1 : 1 - Math.exp(-dt * (goal ? 2.1 : 8))); star.bloom = starBloom;
      star.grow += ((inWork ? 1 : 0) - star.grow) * (calm ? 1 : 1 - Math.exp(-dt * 2.6));
      star.x = W * (small ? .5 : .6); star.y = st.top + H * (small ? .3 : .4); star.root = small ? [W * .3, st.top + H * .61] : [W * .55, st.top + H + 40];
      star.yaw = ((y - tops.work) / step() % 1) * .7;
      lookMix = calm ? 1 : Math.min(1, lookMix + dt * 1.6);
    }
    const near = y + H * .75 > named.y; if (pending) { named.bloom -= dt * 4; if (named.bloom <= 0 || calm) { Object.assign(named, { species: pending.s, tint: pending.tint, tilt: pending.tilt, roll: pending.roll, seed: pending.seed, bloom: 0 }); pending = null; updateLens.last = null; dirty = true; } }
    else { const g = near ? 1 : 0; named.grow += (g - named.grow) * (calm ? 1 : 1 - Math.exp(-dt * 2.4)); named.bloom += ((named.grow > .7 ? g : 0) - named.bloom) * (calm ? 1 : 1 - Math.exp(-dt * 1.9)); }

    for (const f of garden.flowers) {
      const w = [0, 0];
      if (mouse.seen && !calm) { const [a, b] = screen(f), d = Math.hypot(a - mouse.x, b - mouse.y), k = Math.exp(-((d / 230) ** 2)); w[0] = clamp(mouse.vx, -60, 60) * k * 1.1; w[1] = clamp(mouse.vy, -60, 60) * k * .6; }
      if (calm) f.ox = f.oy = f.sway = 0; else f.step(dt, clock, w);
      if (f.pulse) { const p = clock - f.pulse; if (p > 2.4) f.pulse = 0; else f.bloom *= p < .45 ? 1 - ease(p / .45) : ease((p - .45) / 1.9); }
    }
    mouse.vx = mouse.vy = 0;
    if (!calm) updateFly(dt); else fly.on = false;
    garden.bands = [
      { y: -1e6, mode: PRINT.xray, alt: PRINT.halftone },
      { y: tops.about, mode: PRINT.halftone, alt: PRINT.xray },
      { y: tops.work, mode: look, from: lookFrom, mix: lookMix, alt: PRINT.xray },
      { y: tops.contact, mode: PRINT.xray, alt: PRINT.rhinestone },
    ];
    const film = v => y + v > tops.work - 40 && y + v < tops.contact + 30;
    bar.classList.toggle('on-film', film(40)); lens.classList.toggle('on-film', film(box.y + box.h / 2));
    updateLens(dt); updateLetters();
    garden.render(calm ? 1 : clock, 0, y);
  }

  layout(); target = 0; swap(0); projects[0].el.classList.remove('is-in');
  current = -1; target = -1;
  addEventListener('resize', layout); document.fonts.ready.then(layout); addEventListener('load', layout);
  $('#garden').addEventListener('webglcontextlost', e => { e.preventDefault(); location.hash || document.documentElement.classList.remove('live'); });
  requestAnimationFrame(frame);
}
