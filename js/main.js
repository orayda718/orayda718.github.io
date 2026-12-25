import { Garden, SPECIES, PRINT, TINT, clamp, ease, hashName, random, speciesFromName } from './garden.js';
import INK from './ink.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOOKS = { xray: 'X-ray', halftone: 'halftone', rhinestone: 'rhinestones', pixel: 'pixels', scan: 'scanlines', ascii: 'ASCII', contour: 'contour lines' };
const lookName = n => LOOKS[Object.keys(PRINT)[n]];

writeName();
pictures();
bar();

let garden;
try { garden = new Garden($('#garden')); } catch (e) { console.info('Showing the page without flowers:', e.message); }
if (garden) start();

/* ---------- the name writes itself, then its tendrils and leaves grow ----- */

function writeName() {
  const name = $('.name'), paths = $$('.word > path'), leaves = $$('.leaves path'), NS = 'http://www.w3.org/2000/svg';
  if (calm || scrollY > innerHeight || !Element.prototype.animate) { name.classList.add('is-ready'); return; }
  const make = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); parent.append(el); return el; };
  let start = 150;
  paths.forEach((path, i) => {
    // The letter shows through a mask, and thick white strokes grow along it.
    const [total, strokes] = INK[i], time = 240 + total * .2, box = path.getBBox(), pad = 40;
    const mask = make('mask', { id: `ink-${i}`, maskUnits: 'userSpaceOnUse', x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2 }, path.parentNode);
    for (const [width, from, to, points] of strokes) {
      const line = make('polyline', { points, fill: 'none', stroke: '#fff', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mask);
      const L = line.getTotalLength() + 2, at = from / total * time, len = Math.max(60, (to - from) / total * time);
      // The dash is offset past its own round cap, so nothing shows early.
      line.setAttribute('stroke-dasharray', `${L} ${L + width * 2}`);
      line.animate([{ strokeDashoffset: L + width }, { strokeDashoffset: 0 }], { duration: len, delay: start + at, fill: 'both', easing: 'linear' });
    }
    path.setAttribute('mask', `url(#ink-${i})`);
    setTimeout(() => { path.removeAttribute('mask'); mask.remove(); }, start + time + 150);
    start += i === 0 || i === 6 ? time * .55 : 120;
  });
  leaves.forEach((leaf, i) => leaf.animate([{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'none' }], { duration: 900, delay: start + i * 110, fill: 'backwards', easing: 'cubic-bezier(.2, .8, .2, 1.2)' }));
  name.classList.add('is-ready');
}

/* ---------- the pictures slide out on a sheet ---------------------------- */

function pictures() {
  const sheet = $('#sheet'), shots = $('.sheet-shots', sheet), root = document.documentElement; if (!sheet.showModal) return;
  let timer;
  const close = () => {
    if (!sheet.classList.contains('is-out')) return;
    sheet.classList.remove('is-out'); root.classList.remove('sheet-open'); pictures.open = false;
    timer = setTimeout(() => sheet.close(), calm ? 0 : 800);
  };
  $$('.pictures').forEach(box => {
    const button = $('summary', box); button.setAttribute('aria-haspopup', 'dialog');
    const warm = () => $$('img', box).forEach(img => { new Image().src = img.src; });
    button.addEventListener('pointerenter', warm, { once: true }); button.addEventListener('focus', warm, { once: true });
    button.addEventListener('click', e => {
      e.preventDefault(); clearTimeout(timer); if (sheet.open) sheet.close();
      $('h2', sheet).textContent = $('h3', box.closest('.project')).textContent;
      shots.replaceChildren(...$$('figure', box).map((f, i) => { const c = f.cloneNode(true); if (i < 2) $('img', c).loading = 'eager'; return c; }));
      sheet.showModal(); shots.scrollTop = 0; root.classList.add('sheet-open'); pictures.open = true;
      void sheet.offsetWidth; sheet.classList.add('is-out'); $('button', sheet).focus({ preventScroll: true });
    });
  });
  $('button', sheet).addEventListener('click', close);
  sheet.addEventListener('cancel', e => { e.preventDefault(); close(); });
  // The empty part of the page beside the sheet closes it too.
  sheet.addEventListener('click', e => { const b = sheet.getBoundingClientRect(); if (e.target === sheet && (e.clientX < b.left || e.clientY < b.top)) close(); });
  sheet.addEventListener('close', () => { sheet.classList.remove('is-out'); root.classList.remove('sheet-open'); pictures.open = false; });
}

/* ---------- the menu makes room while you read --------------------------- */

function bar() {
  const el = $('.bar'); let was = scrollY;
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - was) < 6) return; el.classList.toggle('is-away', y > was && y > innerHeight * .5); was = y; }, { passive: true });
}

/* ---------- everything that needs the garden ----------------------------- */

function start() {
  document.documentElement.classList.add('live');
  let clock = 0, last = 0, dirty = true, slow = 0, frames = 0;
  const work = $('#work'), about = $('#about'), hero = $('#top'), contact = $('#contact'), stage = $('.stage');
  const projects = $$('.project').map(el => ({ el, kind: el.dataset.flower, species: SPECIES[el.dataset.flower], print: PRINT[el.dataset.print], tint: TINT[el.dataset.tint], dense: +el.dataset.dense || 1, title: $('h3', el).textContent }));
  work.style.height = `${projects.length * 95 + 5}svh`;

  const index = $('.index');
  projects.forEach((p, i) => {
    const b = document.createElement('button'), li = document.createElement('li'); b.type = 'button'; b.textContent = p.title;
    b.addEventListener('click', () => scrollTo({ top: work.offsetTop + (i + .35) * step(), behavior: calm ? 'auto' : 'smooth' }));
    li.append(b); index.append(li); p.button = b;
  });

  const heroFlowers = [
    garden.add({ species: SPECIES.poppy, tint: TINT.rose, seed: .13, tilt: .72, roll: -.16, dense: .82, delay: .2, leaves: [] }),
    garden.add({ species: SPECIES.lily, tint: TINT.wine, seed: .47, tilt: .86, roll: .24, dense: .74, delay: .6, leaves: [{ t: .34, size: .7, roll: -.8 }] }),
    garden.add({ species: SPECIES.anemone, tint: TINT.smoke, seed: .3, tilt: .98, roll: -.5, dense: .62, delay: .9, leaves: [{ t: .62, size: .6, roll: .5 }] }),
    garden.add({ species: SPECIES.poppy, tint: TINT.mauve, seed: .82, tilt: .5, roll: .3, dense: .8, delay: .75, leaves: [] }),
    garden.add({ species: SPECIES.tulip, tint: TINT.rose, seed: .64, tilt: .3, roll: -.32, dense: .78, delay: 1.1, leaves: [{ t: .45, size: .9, roll: -.9 }] }),
  ];
  const leaves = heroFlowers.map(f => f.leaves);
  const grass = Array.from({ length: 5 }, (_, i) => garden.add({ species: { layers: [], stamens: [] }, stemWidth: [1.1, .25], stem: .7, seed: i / 5, delay: .2 + i * .1, sway: 1.8, bend: (i % 2 ? 1 : -1) * .5, name: '' }));

  // The one big flower of the project section.
  const star = garden.add({ species: projects[0].species, tint: projects[0].tint, fixed: true, stemTint: TINT.pearl, stemWidth: [8, 5], bloom: 0, grow: 0, seed: .3, leaves: [{ t: .24, size: .55, roll: .85, dense: .7 }, { t: .45, size: .42, roll: -.8, dense: .7 }] });

  // Every element with the class spot and data-flower gets a flower that grows from its floor.
  const TILT = { poppy: .66, lily: .98, anemone: .95, tulip: .36, hibiscus: .92, orchid: 1 };
  const spots = $$('.spot').map((el, i) => ({ el, f: garden.add({ species: SPECIES[el.dataset.flower], tint: TINT[el.dataset.tint], dense: +el.dataset.dense || 1, stemTint: TINT.wine, tilt: TILT[el.dataset.flower], roll: .13, seed: .21 + i * .13, fixed: true, bloom: 0, grow: 0, bend: -.4, stemWidth: [7, 4.5],
    leaves: [{ t: .34, size: .7, roll: .8, dense: .7 }, { t: .5, size: .6, roll: -.8, dense: .7 }] }) }));
  const named = garden.add({ species: speciesFromName('Orayda'), tint: TINT.rose, seed: .5, tilt: .95, roll: -.12, dense: .8, bloom: 0, grow: 0, stemWidth: [5, 3], leaves: [{ t: .42, size: .8, roll: .8 }, { t: .55, size: .7, roll: -.8 }] });
  // Two more see the page out, beside the email button.
  const closing = [
    garden.add({ species: SPECIES.poppy, tint: TINT.rose, seed: .37, tilt: .7, roll: -.2, dense: .82, bloom: 0, grow: 0, stemWidth: [5, 3], leaves: [{ t: .3, size: .5, roll: -.8 }] }),
    garden.add({ species: SPECIES.tulip, tint: TINT.mauve, seed: .55, tilt: .32, roll: .22, dense: .8, bloom: 0, grow: 0, stemWidth: [4, 2.6], leaves: [{ t: .35, size: .9, roll: .7 }] }),
  ];
  const fly = { on: true, x: innerWidth + 80, y: innerHeight * .4, scale: 34, flap: .4, dir: .3, tint: TINT.wine, vx: 0, vy: 0, rest: 0 }; garden.wings.push(fly);

  const letters = $$('.word > path').map(el => ({ el, w: 0, x: 0, y: 0 }));
  let W, H, small, name = {}, tops = {};
  const step = () => (work.offsetHeight - H) / projects.length;

  function layout() {
    W = document.documentElement.clientWidth; H = innerHeight; small = W <= 860;
    // On phones the address bar shows and hides; size the film for the tallest state.
    garden.resize(W, $('#garden').clientHeight || H);
    const sy = scrollY, topOf = el => el.getBoundingClientRect().top + sy;
    tops = { hero: hero.offsetHeight, work: topOf(work), about: topOf(about), contact: topOf(contact) };
    const n = $('.name').getBoundingClientRect(); name = { top: n.top + sy, left: n.left, right: n.right, width: n.width };

    // The hero flowers fill the page and arch over the name. No stem crosses it.
    const F = tops.hero, U = small ? Math.min(W * .74, name.top * .62) : Math.min(W * .56, F * .98);
    const X = small ? x => x * W : x => W - (1 - x) * Math.max(W * .62, F) / .62; // keep the bouquet together on very wide or tall windows
    const Y = small ? y => y * name.top / .56 : y => y * F;
    // x, y, size, where the stem starts, and the two points that lead it
    const places = small
      ? [[.6, .3, .4, [1.02, .72], [.96, .56], [.72, .52]], [.87, .47, .3, [1.12, .74], [1.06, .7], [.93, .66]], [.2, .19, .24, [1.12, .4], [.92, .16], [.42, .02]], [.94, .2, .22, [1.2, .5], [1.12, .44], [1.0, .32]], [.31, .43, .2, [1.12, .56], [.84, .5], [.42, .56]]]
      : [[.665, .37, .385, [.755, 1.14], [.79, .84], [.7, .66]], [.885, .585, .33, [.86, 1.14], [.84, .96], [.88, .8]], [.415, .245, .235, [.735, 1.14], [.76, .34], [.555, -.02]], [.9, .16, .24, [.95, 1.14], [1.02, .7], [.95, .36]], [.985, .83, .2, [.93, 1.16], [.95, 1.05], [.97, .98]]];
    heroFlowers.forEach((f, i) => { const [x, y, k, ...stem] = places[i]; f.x = X(x); f.y = Y(y); f.scale = U * k; const [r, ...via] = stem.map(p => [X(p[0]), Y(p[1])]); f.root = r; f.via = via; f.leaves = small ? [] : leaves[i];
      // On short windows the name rises, so the flower beside it moves over.
      if (!small && i === 2 && f.y + f.scale * .5 > name.top) f.x = Math.max(f.x, name.left + name.width * .78 + f.scale * 1.05);
      f.stemWidth = small ? [2.6, 1.5] : [4.6, 2.3]; });
    grass.forEach((g, i) => { const r = random(i * 77 + 5); g.x = X(.6 + .4 * r()); g.y = Y(small ? .2 + .3 * r() : .3 + .45 * r()); g.root = small ? [W * 1.05, Y(.5 + .3 * r())] : [X(.76 + .2 * r()), F * 1.12]; });

    const g = $('#grow'), gy = topOf(g), floor = tops.contact + contact.offsetHeight;
    named.scale = small ? W * .36 : Math.min(W * .21, H * .36); named.x = W * (small ? .55 : .74); named.y = gy + (small ? H * .66 : H * .38); named.root = small ? [W * .62, gy + g.offsetHeight + 30] : [W * .81, floor + 20];
    const L = small ? Math.min(W * .3, H * .2) : Math.min(W * .16, H * .27);
    [[.71, 1.95, 1, .74], [.93, 1.5, .72, .89]].forEach(([x, up, k, r], i) => { const f = closing[i]; f.scale = L * k; f.x = W * (small ? x + .03 : x); f.y = floor - L * up * (small ? .8 : 1); f.root = [W * r, floor + 20]; });
    letters.forEach(l => { const b = l.el.getBoundingClientRect(); l.x = b.left + b.width / 2; l.y = b.top + b.height / 2 + sy; });
    dirty = true;
  }

  /* ---- projects: the flower closes, changes species, and opens again ---- */
  let current = -1, target = -1, swapAt = 0, starBloom = 0, look = projects[0].print;
  function choose(i, now) {
    if (i === target) return; target = i; swapAt = now + (current < 0 || calm ? 0 : .42);
    if (current >= 0) projects[current].el.classList.remove('is-in');
  }
  function swap() {
    projects.forEach((p, i) => { p.el.classList.toggle('is-on', i === target); p.el.inert = i !== target; if (i === target) p.button.setAttribute('aria-current', 'true'); else p.button.removeAttribute('aria-current'); });
    const p = projects[target]; current = target; look = p.print; updateLens.last = null;
    Object.assign(star, { species: p.species, tint: p.tint, dense: p.dense, seed: .3 + target * .13, tilt: TILT[p.kind], roll: target % 2 ? -.12 : .1 });
    void p.el.offsetWidth; p.el.classList.add('is-in');
  }
  function updateStar(dt, now) {
    const y = scrollY, inWork = y + H * .55 > tops.work && y + H * .45 < tops.about;
    star.visible = y + H > tops.work && y < tops.about + 80;
    if (inWork) choose(clamp(Math.floor((y - tops.work) / step()), 0, projects.length - 1), now);
    if (target !== current && now >= swapAt) swap();
    if (!star.visible) return;
    // While the pictures are out, the flower folds up behind them.
    const top = stage.getBoundingClientRect().top, p = projects[current]?.kind, up = star.tilt < .5, goal = !inWork || target !== current || pictures.open ? 0 : 1, k = r => calm ? 1 : 1 - Math.exp(-dt * r);
    starBloom += (goal - starBloom) * k(goal ? 2.1 : pictures.open ? 4 : 8); star.bloom = starBloom; star.grow += ((inWork ? 1 : 0) - star.grow) * k(2.6);
    star.scale = (small ? Math.min(W * .46, H * .235) : Math.min(W * .25, H * .43)) * (up ? .86 : p === 'lily' ? .92 : 1);
    star.x = W * (small ? .54 : .665); star.y = top + H * (small ? .305 : .45) + (up ? star.scale * .5 : 0); star.root = small ? [W * 1.06, top + H * .56] : [W * .72, top + H + 8];
    star.yaw = calm ? 0 : clamp((y - tops.work) / step(), 0, projects.length) % 1 * .7;
  }

  /* ---- a flower fills its spot, wherever the page has moved it ---- */
  function updateSpots(dt) {
    for (const { el, f } of spots) {
      const b = el.getBoundingClientRect(); f.visible = b.height > 60 && b.bottom > -60 && b.top < H + 60; if (!f.visible) continue;
      f.scale = Math.min(b.width * .44, b.height * .4); f.x = b.left + b.width * .54; f.y = b.top + f.scale * 1.12; f.root = [f.x + b.width * .16, b.bottom + (small ? 0 : 60)];
      f.yaw = calm ? 0 : -b.top / H * .3;
      if (!f.grow && f.y > H * .97) continue;
      if (calm) { f.grow = f.bloom = 1; continue; }
      f.grow += (1 - f.grow) * (1 - Math.exp(-dt * 2.6)); if (f.grow > .62) f.open = Math.min(1, (f.open ?? 0) + dt / 2.3); f.bloom = ease(f.open ?? 0);
    }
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
  const lens = $('#lens'), box = { x: 0, y: 0, w: 0, h: 0, a: 0 }, mouse = { x: -999, y: -999, vx: 0, vy: 0, seen: false, t: -9 };
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    if (mouse.seen) { mouse.vx += e.clientX - mouse.x; mouse.vy += e.clientY - mouse.y; }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; mouse.t = clock; dirty = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.seen = false; dirty = true; });
  addEventListener('click', e => {
    if (e.target.closest('a,button,input,label,dialog')) return;
    const f = nearest(e.clientX, e.clientY, 1); if (f && !calm) f.pulse = clock;
  });
  const shown = [...heroFlowers, star, ...spots.map(p => p.f), named, ...closing];
  const screen = f => [f.x + f.ox - (f.fixed ? 0 : scrollX), f.y + f.oy - (f.fixed ? 0 : scrollY)];
  function nearest(x, y, reach) {
    let best = null, bd = 1e9;
    for (const f of shown) if (f.visible && f.bloom > .4) { const [a, b] = screen(f), d = Math.hypot(a - x, b - y) / (f.scale * reach); if (d < 1 && d < bd) { bd = d; best = f; } }
    return best;
  }
  const altOf = y => { let r = garden.bands[0]; for (const b of garden.bands) if (y + scrollY >= b.y) r = b; return r.alt; };

  function updateLens(dt) {
    const over = mouse.seen && !document.elementFromPoint(mouse.x, mouse.y)?.closest('a,button,input,figure,dialog');
    let f = null, tx, ty, tw, th;
    if (fine) {
      f = over ? nearest(mouse.x, mouse.y, .95) : null;
      if (f) { const [a, b] = screen(f), s = f.scale; tw = th = s * 1.05; tx = a + (mouse.x - a) * .55 - tw / 2; ty = b + (mouse.y - b) * .55 - th / 2; }
      else { tw = th = 54; tx = mouse.x - 27; ty = mouse.y - 27; }
    } else {
      // On touch there is no cursor, so the frame looks around by itself.
      const vis = shown.filter(q => { const [a, b] = screen(q); return q !== star && q.visible && q.bloom > .7 && b > 60 && b < H - 60 && a > 40 && a < W - 70; });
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
    fly.x += fly.vx * dt; fly.y += fly.vy * dt; if (y < H && fly.x < name.right + 40) fly.y = Math.min(fly.y, name.top - 50 - y); // never over the name
    const want = away ? .75 + .72 * Math.sin(clock * 21) : .55 + .5 * Math.sin(clock * 1.7); fly.flap += (want - fly.flap) * Math.min(1, dt * 24);
    const dir = away ? clamp(fly.vx * .004, -1, 1) : fly.dir * .98 + .3 * .02; fly.dir += (dir - fly.dir) * Math.min(1, dt * 4);
    fly.scale = small ? 26 : 42; fly.tint = fly.y + y > tops.work - 60 && fly.y + y < tops.about + 20 ? TINT.glow : TINT.wine;
  }

  // The ink of each letter swells as the cursor comes near.
  function updateLetters() {
    if (scrollY > H || calm || !fine) return;
    for (const l of letters) {
      const d = mouse.seen ? Math.hypot(l.x - mouse.x, l.y - scrollY - mouse.y) : 1e4;
      const want = 16 * Math.exp(-((d / (W * .1)) ** 2)), w = l.w + (want - l.w) * .14;
      if (Math.abs(w - l.w) > .02) { l.w = w; l.el.style.strokeWidth = w.toFixed(1); }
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
    updateStar(dt, now); updateSpots(dt);
    const near = y + H * .75 > named.y; if (pending) { named.bloom -= dt * 4; if (named.bloom <= 0 || calm) { Object.assign(named, { species: pending.s, tint: pending.tint, tilt: pending.tilt, roll: pending.roll, seed: pending.seed, bloom: 0 }); pending = null; updateLens.last = null; dirty = true; } }
    else { const g = near ? 1 : 0; named.grow += (g - named.grow) * (calm ? 1 : 1 - Math.exp(-dt * 2.4)); named.bloom += ((named.grow > .7 ? g : 0) - named.bloom) * (calm ? 1 : 1 - Math.exp(-dt * 1.9)); }

    for (const f of closing) { const g = y + H * .8 > f.y ? 1 : 0; f.grow += (g - f.grow) * (calm ? 1 : 1 - Math.exp(-dt * 2.2)); f.bloom += ((f.grow > .7 ? g : 0) - f.bloom) * (calm ? 1 : 1 - Math.exp(-dt * 1.7)); }
    for (const f of garden.flowers) {
      const w = [0, 0];
      if (mouse.seen && !calm) { const [a, b] = screen(f), d = Math.hypot(a - mouse.x, b - mouse.y), k = Math.exp(-((d / 230) ** 2)); w[0] = clamp(mouse.vx, -60, 60) * k * 1.1; w[1] = clamp(mouse.vy, -60, 60) * k * .6; }
      if (calm) f.ox = f.oy = f.sway = 0; else f.step(dt, clock, w);
      if (f.pulse) { const p = clock - f.pulse; if (p > 2.4) f.pulse = 0; else f.bloom *= p < .45 ? 1 - ease(p / .45) : ease((p - .45) / 1.9); }
    }
    mouse.vx = mouse.vy = 0;
    if (!calm) updateFly(dt); else fly.on = false;
    // Each part of the page develops the film as a different print.
    garden.bands = [
      { y: -1e6, mode: PRINT.xray, alt: PRINT.halftone },
      { y: tops.work, mode: look, alt: look ? PRINT.xray : PRINT.halftone, film: true },
      { y: tops.about, mode: PRINT.halftone, alt: PRINT.xray },
      { y: tops.contact, mode: PRINT.xray, alt: PRINT.rhinestone },
    ];
    const v = y + box.y + box.h / 2; lens.classList.toggle('on-film', v > tops.work - 40 && v < tops.about + 20);
    updateLens(dt); updateLetters();
    garden.render(calm ? 1 : clock, 0, y);
  }

  layout(); target = 0; swap(); projects[0].el.classList.remove('is-in'); current = target = -1;
  addEventListener('resize', layout); document.fonts.ready.then(layout); new ResizeObserver(layout).observe(document.body);
  $('#garden').addEventListener('webglcontextlost', e => { e.preventDefault(); location.hash || document.documentElement.classList.remove('live'); });
  requestAnimationFrame(frame);
}
