import { Garden, SPECIES, PRINT, TINT, GLASS, clamp, ease, random } from './garden.js';
import INK from './ink.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

writeName();
const viewer = pictures();
bar();
shine();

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

/* ---------- the pictures open in front of the page ----------------------- */

function pictures() {
  const box = $('#viewer'), track = $('.viewer-track', box), note = $('[role=status]', box), root = document.documentElement, state = { open: false, box }; if (!box.showModal) return state;
  const back = $('[data-do=back]', box), next = $('[data-do=next]', box); let timer, at = 0, shots = [];
  const middle = f => f.offsetLeft + f.offsetWidth / 2 - track.clientWidth / 2;
  const count = () => { const x = track.scrollLeft; at = shots.reduce((best, f, i) => Math.abs(middle(f) - x) < Math.abs(middle(shots[best]) - x) ? i : best, 0);
    const text = `${at + 1} of ${shots.length}`; if (note.textContent !== text) note.textContent = text; back.disabled = !at; next.disabled = at === shots.length - 1; };
  const go = i => shots[i] && track.scrollTo({ left: middle(shots[i]), behavior: calm ? 'auto' : 'smooth' });
  const close = () => { if (!box.classList.contains('is-out')) return; box.classList.remove('is-out'); root.classList.remove('viewing'); state.open = false; timer = setTimeout(() => box.close(), calm ? 0 : 420); };

  $$('.pictures').forEach(set => {
    const door = $('summary', set); door.setAttribute('aria-haspopup', 'dialog');
    door.addEventListener('click', e => {
      e.preventDefault(); clearTimeout(timer); if (box.open) box.close();
      $('h2', box).textContent = $('h3', set.closest('.project')).textContent;
      track.replaceChildren(...shots = $$('figure', set).map(f => { const c = f.cloneNode(true); $('img', c).loading = 'eager'; $('img', c).draggable = false; return c; }));
      const from = door.getBoundingClientRect(); box.showModal(); track.scrollLeft = 0; root.classList.add('viewing'); state.open = true;
      void box.offsetWidth; box.classList.add('is-out'); track.focus({ preventScroll: true }); count();
      // The first picture grows out of the place where it stood behind the glass.
      const img = $('img', shots[0]), to = img.getBoundingClientRect();
      if (!calm && from.height > 100) img.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`, transformOrigin: '0 0', opacity: .4 }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], { duration: 750, easing: 'cubic-bezier(.2, .75, .15, 1)' });
    });
  });
  $('[data-do=close]', box).addEventListener('click', close); back.addEventListener('click', () => go(at - 1)); next.addEventListener('click', () => go(at + 1));
  track.addEventListener('scroll', count, { passive: true }); addEventListener('resize', () => box.open && count());
  box.addEventListener('keydown', e => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) { e.preventDefault(); go(at + step); } });
  box.addEventListener('cancel', e => { e.preventDefault(); close(); });
  box.addEventListener('close', () => { box.classList.remove('is-out'); root.classList.remove('viewing'); state.open = false; });

  // Drag the pictures with the mouse. A click on one that waits at the side brings it in, and a click on nothing closes.
  let drag = null;
  track.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, left: track.scrollLeft, moved: false }; });
  addEventListener('pointermove', e => { if (!drag) return; const d = drag.x - e.clientX; if (Math.abs(d) > 5) { drag.moved = true; track.classList.add('is-dragged'); } if (drag.moved) track.scrollLeft = drag.left + d; });
  addEventListener('pointerup', e => {
    if (!drag) return; const { moved, x } = drag; drag = null;
    if (moved) { const d = x - e.clientX, i = clamp(shots.indexOf(shots[at]) + 0, 0, shots.length - 1); go(Math.abs(d) > 60 && middle(shots[i]) * Math.sign(d) < track.scrollLeft * Math.sign(d) ? clamp(i + Math.sign(d), 0, shots.length - 1) : i); setTimeout(() => track.classList.remove('is-dragged'), calm ? 0 : 450); return; }
    const f = e.target.closest?.('figure'); if (f) go(shots.indexOf(f)); else if (e.target === track) close();
  });
  return state;
}

/* ---------- light moves over the glass buttons with the pointer ---------- */

function shine() {
  if (!fine) return;
  addEventListener('pointermove', e => { const b = e.target.closest?.('.button'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--x', `${e.clientX - r.left}px`); b.style.setProperty('--y', `${e.clientY - r.top}px`); }, { passive: true });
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
  const projects = $$('.project').map(el => ({ el, kind: el.dataset.flower, species: SPECIES[el.dataset.flower], print: PRINT[el.dataset.print], tint: TINT[el.dataset.tint], dense: +el.dataset.dense || 1, title: $('h3', el).textContent, door: $('summary', el), pic: null }));
  // Each project's first picture is seen through glass, so the graphics card needs a copy.
  const load = async p => { if (!p.door || p.pic) return; p.pic = {}; try { const img = new Image(); img.src = $('img', p.door.parentNode).src; await img.decode(); p.pic = { texture: garden.picture(img), shape: img.naturalWidth / img.naturalHeight }; dirty = true; } catch { p.pic = null; } };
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
    garden.add({ species: SPECIES.anemone, tint: TINT.mauve, seed: .3, tilt: .98, roll: -.5, dense: .62, delay: .9, leaves: [{ t: .62, size: .6, roll: .5 }] }),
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
  // A last bouquet stands behind the glass at the end of the page.
  const closing = [
    garden.add({ species: SPECIES.lily, tint: TINT.wine, seed: .71, tilt: .9, roll: -.2, dense: .8, leaves: [{ t: .3, size: .6, roll: -.8 }] }),
    garden.add({ species: SPECIES.poppy, tint: TINT.rose, seed: .37, tilt: .7, roll: .2, dense: .82, leaves: [] }),
    garden.add({ species: SPECIES.anemone, tint: TINT.smoke, seed: .22, tilt: .96, roll: .3, dense: .62, leaves: [{ t: .5, size: .6, roll: .7 }] }),
    garden.add({ species: SPECIES.tulip, tint: TINT.mauve, seed: .55, tilt: .32, roll: -.22, dense: .8, leaves: [{ t: .35, size: .9, roll: .7 }] }),
  ];
  for (const f of closing) { f.bloom = f.grow = 0; f.stemWidth = [4.6, 2.4]; }
  const fly = { on: true, x: innerWidth + 80, y: innerHeight * .4, scale: 34, flap: .4, dir: .3, tint: TINT.wine, vx: 0, vy: 0, rest: 0 }; garden.wings.push(fly);

  const letters = $$('.word > path').map(el => ({ el, w: 0, x: 0, y: 0 }));
  let W, H, small, name = {}, tops = {}, fade = 0;
  const step = () => (work.offsetHeight - H) / projects.length;

  function layout() {
    W = document.documentElement.clientWidth; H = innerHeight; small = W <= 860;
    // On phones the address bar shows and hides; size the film for the tallest state.
    garden.resize(W, $('#garden').clientHeight || H);
    const sy = scrollY, topOf = el => el.getBoundingClientRect().top + sy;
    tops = { hero: hero.offsetHeight, work: topOf(work), about: topOf(about), contact: topOf(contact) };
    garden.fade = fade = $('.melt').offsetHeight;
    const n = $('.name').getBoundingClientRect(); name = { top: n.top + sy, left: n.left, right: n.right, edge: parseFloat(getComputedStyle($('.bar')).paddingLeft) };

    // The hero flowers fill the page and arch over the name. No stem crosses it.
    const F = tops.hero, U = small ? Math.min(W * .86, name.top * .7) : Math.min(W * .56, F * .98);
    const X = small ? x => x * W : x => W - (1 - x) * Math.max(W * .62, F) / .62; // keep the bouquet together on very wide or tall windows
    const Y = small ? y => y * name.top / .56 : y => y * F;
    // x, y, size, where the stem starts, and the two points that lead it
    const places = small
      ? [[.6, .3, .4, [1.02, .72], [.96, .56], [.72, .52]], [.87, .47, .3, [1.12, .74], [1.06, .7], [.93, .66]], [.2, .19, .24, [1.12, .4], [.92, .16], [.42, .02]], [.94, .2, .22, [1.2, .5], [1.12, .44], [1.0, .32]], [.31, .43, .2, [1.12, .56], [.84, .5], [.42, .56]]]
      : [[.64, .36, .4, [.755, 1.32], [.79, .84], [.7, .66]], [.885, .585, .33, [.86, 1.32], [.84, .96], [.88, .8]], [.35, .225, .24, [.735, 1.32], [.72, .5], [.5, .05]], [.9, .16, .24, [.95, 1.32], [1.02, .7], [.95, .36]], [.985, .83, .2, [.93, 1.32], [.95, 1.05], [.97, .98]]];
    heroFlowers.forEach((f, i) => { const [x, y, k, ...stem] = places[i]; f.x = X(x); f.y = Y(y); f.scale = U * k; const [r, ...via] = stem.map(p => [X(p[0]), Y(p[1])]); f.root = r; f.via = via; f.leaves = small ? [] : leaves[i];
      if (!small && i === 2) f.x = Math.max(f.x, $('.bar nav').offsetWidth + name.edge + f.scale * .95); // clear of the menu
      f.stemWidth = small ? [2.6, 1.5] : [4.6, 2.3]; });
    grass.forEach((g, i) => { const r = random(i * 77 + 5); g.x = X(.6 + .4 * r()); g.y = Y(small ? .2 + .3 * r() : .3 + .45 * r()); g.root = small ? [W * 1.05, Y(.5 + .3 * r())] : [X(.76 + .2 * r()), F * 1.3]; });

    const L = small ? Math.min(W * .48, H * .26) : Math.min(W * .21, H * .4), foot = tops.contact + contact.offsetHeight;
    (small ? [[.26, .17, 1, .3], [.8, .29, 1, .7], [.1, .98, .7, .3], [.9, .87, .5, .8]] : [[.71, .34, 1, .66], [.9, .6, .92, .8], [.47, .2, .62, .62], [.6, .74, .55, .58]])
      .forEach(([x, y, k, r], i) => { const f = closing[i]; f.scale = L * k; f.x = W * x; f.y = tops.contact + contact.offsetHeight * y; f.root = [W * r, foot + fade * .8]; });
    letters.forEach(l => { const b = l.el.getBoundingClientRect(); l.x = b.left + b.width / 2; l.y = b.top + b.height / 2 + sy; });
    dirty = true;
  }

  /* ---- projects: the flower closes, changes species, and opens again ---- */
  let shut = 0, door = 1, hold = 0, current = -1, target = -1, swapAt = 0, starBloom = 0, look = projects[0].print;
  function choose(i, now) {
    if (i === target) return; target = i; swapAt = now + (current < 0 || calm ? 0 : .42);
    if (current >= 0) projects[current].el.classList.remove('is-in');
  }
  function swap() {
    projects.forEach((p, i) => { p.el.classList.toggle('is-on', i === target); p.el.inert = i !== target; if (i === target) p.button.setAttribute('aria-current', 'true'); else p.button.removeAttribute('aria-current'); });
    const p = projects[target]; current = target; look = p.print; 
    Object.assign(star, { species: p.species, tint: p.tint, dense: p.dense, seed: .3 + target * .13, tilt: TILT[p.kind], roll: target % 2 ? -.12 : .1 });
    void p.el.offsetWidth; p.el.classList.add('is-in'); shut = -.55; load(p); load(projects[target + 1] ?? p);
  }
  function updateStar(dt, now) {
    const y = scrollY, inWork = y + H * .55 > tops.work && y + H * .45 < tops.about;
    star.visible = y + H > tops.work && y < tops.about;
    if (inWork) choose(clamp(Math.floor((y - tops.work) / step()), 0, projects.length - 1), now);
    if (target !== current && now >= swapAt) swap();
    if (!star.visible) return;
    const pane = W > 600 ? .56 : .38, top = stage.getBoundingClientRect().top, p = projects[current]?.kind, up = star.tilt < .5, goal = !inWork || target !== current ? 0 : 1, k = r => calm ? 1 : 1 - Math.exp(-dt * r);
    starBloom += (goal - starBloom) * k(goal ? 2.1 : 8); star.bloom = starBloom; star.grow += ((inWork ? 1 : 0) - star.grow) * k(2.6);
    star.scale = (small ? Math.min(W * .46, H * pane * .62) : Math.min(W * .23, H * .4)) * (up ? .86 : p === 'lily' ? .92 : 1);
    star.x = W * (small ? .62 : .765); star.y = top + (small ? 67 + H * pane * .5 : H * .45) + (up ? star.scale * .5 : 0); star.root = small ? [W * 1.1, top + 67 + H * pane * 1.35] : [W * 1.04, top + H * .98];
    star.yaw = calm ? 0 : clamp((y - tops.work) / step(), 0, projects.length) % 1 * .7;
  }

  /* ---- the project's picture: it shows for a moment, then a glass door slides over it ---- */
  function updateDoor(dt) {
    const p = projects[current]; garden.pic = null; if (!star.visible || !p?.door) return;
    const r = p.door.getBoundingClientRect(), ready = p.pic?.texture, k = n => calm ? 1 : 1 - Math.exp(-dt * n);
    hold += ((ready && target === current ? 1 : 0) - hold) * k(5); if (ready && hold > .5) shut = Math.min(1, shut + dt / 1.15);
    const near = p.door.matches(':hover, :focus-visible'), want = near ? .8 : .3;
    door += (want - door) * k(6); const first = calm ? 0 : 1 - ease(shut);
    if (ready) garden.pic = { ...p.pic, box: [r.left, r.top, r.width, r.height], open: Math.max(first, door), on: hold, corner: 18 };
  }

  /* ---- glass on the page: the shader bends and blurs the flowers behind it ---- */
  const glass = $$('[data-glass]').map(el => ({ el, look: GLASS[el.dataset.glass], round: el.dataset.glass === 'pill' ? .5 : 0, project: el.closest('.project') }));
  function updateGlass() {
    garden.panes = [];
    for (const g of glass) {
      if (g.project && !g.project.classList.contains('is-on')) continue;
      const r = g.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > H || !r.width) continue;
      const [blur, rib, rim] = g.look; garden.panes.push({ box: [r.left, r.top, r.width, r.height], look: [g.round ? r.height * g.round : g.corner ??= parseFloat(getComputedStyle(g.el).borderTopLeftRadius) || 0, small ? blur * .7 : blur, rib, rim] });
    }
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

  /* ---- pointer ---- */
  const drop = $('#drop'), word = $('span', drop), mouse = { x: -999, y: -999, vx: 0, vy: 0, seen: false, over: null }, bead = { x: 0, y: 0, r: 0 };
  if (fine && !calm) document.documentElement.classList.add('has-drop');
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    if (mouse.seen) { mouse.vx += e.clientX - mouse.x; mouse.vy += e.clientY - mouse.y; } else { bead.x = e.clientX; bead.y = e.clientY; bead.r = 0; }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.over = e.target; mouse.seen = true; dirty = true;
  }, { passive: true });
  addEventListener('pointermove', e => wipe(e.clientX, e.clientY), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.seen = false; dirty = true; });
  addEventListener('click', e => {
    if (e.target.closest('a,button,summary,dialog')) return;
    const f = nearest(e.clientX, e.clientY, 1); if (f && !calm) f.pulse = clock;
  });
  const shown = [...heroFlowers, star, ...spots.map(p => p.f), ...closing];
  const screen = f => [f.x + f.ox - (f.fixed ? 0 : scrollX), f.y + f.oy - (f.fixed ? 0 : scrollY)];
  function nearest(x, y, reach) {
    let best = null, bd = 1e9;
    for (const f of shown) if (f.visible && f.bloom > .4) { const [a, b] = screen(f), d = Math.hypot(a - x, b - y) / (f.scale * reach); if (d < 1 && d < bd) { bd = d; best = f; } }
    return best;
  }
  // The pointer wipes the fog off frosted glass, on any screen. It comes back in a few seconds.
  const trail = []; garden.trail = [];
  function wipe(x, y) { if (calm) return; const l = trail[0], p = [x, y + scrollY]; if (l && Math.hypot(l[0] - p[0], l[1] - p[1]) < 20) { l[2] = clock; return; } trail.unshift([...p, clock]); if (trail.length > 24) trail.pop(); }

  // A drop of glass follows the pointer. It grows over flowers and pictures, and shrinks to a bead over text and buttons.
  function updateDrop(dt) {
    garden.trail = trail.map(([x, y, t]) => [x, y, clamp(1.35 - (clock - t) / 3.2)]).filter(p => p[2] > 0);
    let x = mouse.x, y = mouse.y, r = 0, text = '', kind = '';
    if (fine) {
      if (mouse.seen && !calm) {
        const el = mouse.over?.isConnected ? document.elementFromPoint(x, y) : null, press = el?.closest('a,button,summary .button'), f = !press && nearest(x, y, .95);
        const door = !press && el?.closest('summary');
        r = viewer.open ? 13 : press ? 9 : door ? 62 : el?.closest('.glass, .hero, .contact') && inFrost(x, y) ? 58 : f ? clamp(f.scale * .42, 52, 104) : 13;
        if (door) text = 'Open'; if (press) kind = 'is-small';
      }
    } else if (!calm) {
      // On touch there is no pointer, so the drop rolls over the flowers by itself.
      const vis = shown.filter(q => { const [a, b] = screen(q); return q !== star && q.visible && q.bloom > .7 && b > 60 && b < H - 60 && a > 40 && a < W - 40 && !inFrost(a, b, 90); });
      if (vis.length) { const f = vis[Math.floor(clock / 3.6) % vis.length], [a, b] = screen(f), s = f.scale; x = a + Math.sin(clock * .8) * s * .3; y = b + Math.cos(clock * .63) * s * .28; r = clamp(s * .4, 30, 58); }
    }
    const k = n => 1 - Math.exp(-dt * n); if (r && bead.r < 1) { bead.x = x; bead.y = y; }
    if (r) { bead.x += (x - bead.x) * k(fine ? 26 : 5); bead.y += (y - bead.y) * k(fine ? 26 : 5); } bead.r += (r - bead.r) * k(12);
    drop.className = `drop ${bead.r > .8 ? 'is-on' : ''} ${bead.r > 26 ? 'is-lens' : ''} ${kind} ${text ? 'has-word' : ''} ${onFilm(bead.y) ? 'on-film' : ''}`;
    drop.style.transform = `translate(${(bead.x - bead.r).toFixed(1)}px,${(bead.y - bead.r).toFixed(1)}px)`; drop.style.width = drop.style.height = `${(bead.r * 2).toFixed(1)}px`;
    drop.style.setProperty('--dx', `${(x - bead.x).toFixed(1)}px`); drop.style.setProperty('--dy', `${(y - bead.y).toFixed(1)}px`);
    if (word.textContent !== text && (text || bead.r < 40)) word.textContent = text; word.style.opacity = text ? 1 : 0;
    garden.drop = bead.r > 26 && !viewer.open ? [bead.x, bead.y, bead.r] : [0, 0, 0];
    const home = viewer.box.open ? viewer.box : document.body; if (drop.parentNode !== home) home.append(drop); // the dialog lies above everything else
  }
  const inFrost = (x, y, near = 0) => garden.panes.some(({ box: [l, t, w, h], look }) => look[1] > 12 && x > l - near && x < l + w + near && y > t - near && y < t + h + near);
  const onFilm = y => { const v = y + scrollY; return viewer.open || v > tops.work - fade * .5 && v < tops.about - fade * .5 || v > tops.contact + contact.offsetHeight + fade * .5; };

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
    fly.scale = small ? 26 : 42; fly.tint = onFilm(fly.y) ? TINT.glow : TINT.wine;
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
    for (const f of closing) { const g = y + H * .92 > f.y ? 1 : 0; f.grow += (g - f.grow) * (calm ? 1 : 1 - Math.exp(-dt * 2.2)); f.bloom += ((f.grow > .7 ? g : 0) - f.bloom) * (calm ? 1 : 1 - Math.exp(-dt * 1.7)); }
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
      { y: tops.work - fade * .5, mode: look, alt: look ? PRINT.xray : PRINT.glass, film: true },
      { y: tops.about - fade * .5, mode: PRINT.halftone, alt: PRINT.xray },
      { y: tops.contact, mode: PRINT.xray, alt: PRINT.halftone },
      { y: tops.contact + contact.offsetHeight + fade * .5, mode: PRINT.xray, alt: PRINT.halftone, film: true },
    ];
    updateDoor(dt); updateGlass(); updateDrop(dt); updateLetters();
    garden.render(calm ? 1 : clock, 0, y);
  }

  layout(); target = 0; swap(); projects[0].el.classList.remove('is-in'); current = target = -1;
  addEventListener('resize', layout); document.fonts.ready.then(layout); new ResizeObserver(layout).observe(document.body);
  $('#garden').addEventListener('webglcontextlost', e => { e.preventDefault(); location.hash || document.documentElement.classList.remove('live'); });
  requestAnimationFrame(frame);
}
