import { esc } from './util.js';
import { scenery, emblem, frame, artFor } from './worlds.js?v=studio11';
import { revealShot, flyShot, flyReel } from './motion.js?v=studio11';

// These are the current games, including those with no public store page yet.
// The first shot is used in the studio slideshow, the second is the default card.
// Keep the visible runtime and the accessible play label in sync.
const games = [
  {
    slug: 'pool-out', aliases: ['poolout'], title: 'Pool Out', seconds: 30,
    genre: 'Billiards deckbuilder', mode: 'Solo & duel',
    summary: 'Build a poker hand on a pool table. Sink the right balls and play cards to boost your score.',
    headline: 'A poker hand in six pockets',
    description: 'Every ball you sink goes into your hand. A tricky shot might complete a stronger combination, but the cards you’ve picked can make an easy shot worth more. In Duel, take turns picking from the same set of cards before the break.',
    shots: [
      'Lining up a shot with three balls already in the hand',
      'The opening break in a tournament case',
      'Browsing the attorney collection and their artwork',
      'Picking one of three upgrades from a chalk pack',
      'Comparing the House Cue and the Curved Cue',
      'Plotting a bank shot in a criminal case',
      'A flaming multiplier pushes the score past 148,000',
    ],
  },
  {
    slug: 'geode-stall', aliases: ['geodestall'], title: 'Geode Stall', seconds: 30,
    genre: 'Cozy shop sim', mode: 'First person', signed: true,
    summary: 'Crack open rough stones and brush away the dust. Decide which crystals to sell and which to keep.',
    headline: 'From stone to storefront',
    description: 'Tap a geode along its seam until the two halves split apart. Brush each face clean to uncover the colour and shape of the crystals inside. Back at the stall, match your finds to customer orders or keep a favourite for your collection.',
    shots: [
      'Brushing the first purple crystals out of a geode',
      'Two cleaned halves of an amethyst geode on the cutting mat',
      'A parcel arrives at the workshop window',
      'An open toolbox at the workbench',
      'Aiming the hammer at the rough stone',
      'Guiding a tool around the seam of the geode',
      'The stone splits into two halves',
      'Appraising an amethyst druzy at the bench',
      'Setting the shelf price for the polished geode',
      'The orange shop cat playing under the string lights',
    ],
  },
  {
    slug: 'chainslam', aliases: ['chain'], title: 'CHAINSLAM', seconds: 22,
    genre: 'Co-op FPS roguelite', mode: '1–4 players',
    summary: 'Hunt four island bosses solo or with friends. Take turns hitting the same target to deal up to 8× damage.',
    headline: 'Who takes the next shot?',
    description: 'Hit the Butcher, then let a teammate land the next shot. Keep trading hits and the fourth one deals eight times the damage. Each island gets tougher as you hunt for relics. Beat its boss and the team votes to take the portal or risk the dungeon for one more rare drop.',
    shots: [
      'Firing between two skeletons as a Double Link lands',
      'A close-range katana strike against a skeleton',
      'Dashing into a fight beneath the floating islands',
      'Firing a pistol at a flying enemy',
      'A Double Link in a field full of enemies',
      'A sword slash cuts across the field',
      'Taking aim at an airborne target with the autopistol',
      'A chain reaction with the katana',
      'A golden chest in the field',
      'Choosing a reward from three gifts',
    ],
  },
];
const photo = (g, n, small = false) => `./media/${g.slug}/${n + 1}${small ? '-sm' : ''}.webp?v=play1`;
for (const g of games) {
  g.status = 'wip';
  g.video = './media/' + g.slug + '/gameplay.mp4' + (g.slug === 'chainslam' ? '?v=cut22' : '');
  g.cover_url = photo(g, (g.cover ?? 2) - 1, true);
}

export function featured(slug) {
  return games.find(g => g.slug === slug || g.aliases.includes(slug));
}

export function archiveOnly(project) {
  return !featured(project.slug) && !games.some(g =>
    g.title.toLowerCase().replaceAll(' ', '') === project.title.toLowerCase().replaceAll(' ', ''));
}

const svg = path => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${path}</svg>`;
export const arrow = svg('<path d="M5 19 19 5M5 5h14v14"/>');
const next = svg('<path d="M3 12h17M13 5l7 7-7 7"/>');
const play = svg('<path d="M6 3.8 20 12 6 20.2Z" fill="currentColor" stroke-linejoin="round"/>');
const pause = svg('<path d="M8 5v14m8-14v14" stroke-width="4"/>');
const zoom = svg('<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>');
const number = i => String(i + 1).padStart(2, '0');
const stepButton = (dir, noun) => `<button class="round" data-step="${dir}" aria-label="${dir < 0 ? 'Previous' : 'Next'} ${noun}">${next}</button>`;
const signed = g => g.signed ? '<span class="signed">Publisher signed</span>' : '';

function gameLink(g) {
  return `<a class="game-tile" data-game="${g.slug}" href="#/project/${g.slug}">
    <div class="tile-art"><img alt="" src="${g.cover_url}"></div>
    ${signed(g)}
    <div class="tile-label">
      <div><h3>${g.title}</h3><span>${g.genre}</span></div>
      ${arrow}
    </div>
  </a>`;
}

let active = 0;
const period = 5500;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motion.matches;

// Start the art for the active slide after first paint. Only prepare other
// projects on intent, and never wait for the downloads in the click handler.
const prepared = new Map();
const constrained = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '');
function prepareGame(g) {
  if (!g || constrained || prepared.has(g.slug) || document.hidden) return;
  const { font, files } = artFor(g.slug);
  if (font) document.fonts.load('400 64px ' + font).catch(() => {});
  const hero = document.querySelector('.scenes img[src="' + photo(g, 0) + '"]');
  const batch = [hero, ...files.map(src => {
    const img = new Image();
    img.decoding = 'async';
    img.fetchPriority = 'low';
    img.src = src;
    return img;
  })].filter(Boolean);
  prepared.set(g.slug, batch);
  for (const img of batch) img.decode().catch(() => {});
}

function warmSlide() {
  if (constrained || prepared.has(games[active].slug)) return;
  const run = () => {
    if (!document.documentElement.dataset.changing && document.querySelector('.showcase')) {
      prepareGame(games[active]);
    }
  };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 1400 });
  else setTimeout(run, 240);
}
function warmLink(e) {
  const link = e.target.closest('a[href^="#/project/"]');
  if (link) prepareGame(featured(link.hash.split('/').pop()));
}
for (const type of ['pointerover', 'focusin', 'pointerdown']) {
  document.addEventListener(type, warmLink, { passive: true });
}


export function showcase() {
  return `<div class="showcase">
    <section class="stage" aria-label="IRENU studio">
      <div class="identity">
        <span class="overline"><i class="stripes"></i>Independent game studio</span>
        <h1><img src="./img/brand/irenu-logo-white.svg" width="540" height="171" alt="IRENU"></h1>
        <p>We’re three developers making a billiards deckbuilder, a crystal shop sim and a co‑op shooter for PC.</p>
        <a class="action hot" href="#/team">Meet the team ${next}</a>
      </div>
      <div class="slides" aria-label="Game previews" aria-roledescription="carousel" role="region">
        <div class="scene-glow" aria-hidden="true">
          ${games.map((g, i) => `<img alt="" src="${photo(g, 0, true)}" data-visible="${i === active}" fetchpriority="low">`).join('')}
        </div>
        <a class="scenes" href="#/project/${games[active].slug}" aria-label="Explore ${games[active].title}">
          ${games.map((g, i) => `<img alt="" src="${photo(g, 0)}" data-visible="${i === active}" fetchpriority="${i === active ? 'high' : 'low'}">`).join('')}
        </a>
        <div class="slide-controls">
          <a class="slide-name" href="#/project/${games[active].slug}">${games[active].title} ${arrow}</a>
          <div class="progress">${games.map((g,i) => `<button data-index="${i}" aria-label="Show ${g.title}" aria-pressed="${i === active}"></button>`).join('')}</div>
          ${stepButton(-1, 'game')}
          <button class="round toggle"></button>
          ${stepButton(1, 'game')}
        </div>
      </div>
    </section>
    <section class="lineup" id="games">
      <div class="rail-head">
        <h2><i class="stripes"></i>In development</h2><span></span>
        <a href="#/projects">More games ${next}</a>
      </div>
      <div class="game-strip">${games.map(gameLink).join('')}</div>
    </section>
  </div>`;
}

function swipe(el, move) {
  let start;
  el.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, { passive: true });
  el.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  el.addEventListener('touchend', e => {
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 2)) {
      if (e.cancelable) e.preventDefault();
      move(dx > 0 ? -1 : 1);
    }
    start = null;
  });
}

// Keep automatic changes inside the slide area. Never move focus or scroll.
export function bindShowcase(root) {
  const box = root.querySelector('.slides');
  const art = box.querySelector('.scenes');
  const scenes = art.querySelectorAll('img');
  const glow = box.querySelectorAll('.scene-glow img');
  const selectors = box.querySelectorAll('[data-index]');
  const link = box.querySelector('.slide-name');
  const toggle = box.querySelector('.toggle');
  const elapsed = document.createElement('span');
  elapsed.className = 'elapsed';
  elapsed.style.setProperty('--period', period + 'ms');
  let timer, visible = true;
  function schedule() {
    clearTimeout(timer);
    elapsed.remove();
    if (!root.isConnected) return;
    toggle.innerHTML = paused ? play : pause;
    toggle.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
    if (!paused && visible && !document.hidden && !box.querySelector('a:focus-visible')) {
      selectors[active].append(elapsed);
      timer = setTimeout(() => select(active + 1), period);
    }
  }
  function select(index) {
    active = (index + games.length) % games.length;
    const g = games[active];
    warmSlide();
    art.href = link.href = '#/project/' + g.slug;
    art.setAttribute('aria-label', 'Explore ' + g.title);
    link.innerHTML = g.title + ' ' + arrow;
    scenes.forEach((s, i) => {
      glow[i].dataset.visible = s.dataset.visible = i === active;
      selectors[i].setAttribute('aria-pressed', i === active);
    });
    schedule();
  }
  const move = dir => select(active + dir);
  toggle.onclick = () => { paused = !paused; schedule(); };
  selectors.forEach((button, i) => button.onclick = () => select(i));
  box.querySelectorAll('[data-step]').forEach(b => b.onclick = () => move(Number(b.dataset.step)));
  box.onkeydown = e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      move(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
  swipe(box, move);
  art.onfocus = link.onfocus = schedule;
  art.onblur = link.onblur = () => queueMicrotask(schedule);
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
  observer.observe(box);
  warmSlide();
  const controller = new AbortController();
  const options = { signal: controller.signal };
  document.addEventListener('visibilitychange', schedule, options);
  motion.addEventListener('change', () => { paused = motion.matches; schedule(); }, options);
  schedule();
  return () => { controller.abort(); observer.disconnect(); clearTimeout(timer); };
}

export function gamePage(g) {
  active = games.indexOf(g);
  const open = g.video
    ? `data-watch="${g.slug}" aria-label="Play ${g.seconds} seconds of ${g.title} gameplay"`
    : `data-shot="0" data-game="${g.slug}" aria-label="Enlarge ${g.title} screenshot"`;
  return `<article class="focus-game" data-world="${g.slug}">
    ${scenery(g.slug)}
    <div class="game-nav">
      <a class="back" href="#/games">${next} All games</a>
      <span class="overline"><i class="stripes"></i>In development</span>
    </div>
    <div class="game-intro">
      <div class="game-copy">
        ${emblem(g.slug)}
        <h1 data-title="${g.title}">${g.slug === 'chainslam' ? 'CHAIN<em>SLAM</em>' : g.title}</h1>
        <div class="game-meta"><span>${g.genre}</span><span>${g.mode}</span>${signed(g)}</div>
        <p>${g.summary}</p>
      </div>
      <button class="poster" data-lift="${g.slug === 'pool-out' ? 8 : 4}" ${open}>
        ${frame(`<img src="${photo(g, 0)}" fetchpriority="high" alt="">`, g.video ? `<span>${play} Gameplay <b>${Math.floor(g.seconds / 60)}:${String(g.seconds % 60).padStart(2, "0")}</b></span>` : zoom)}
      </button>
    </div>
    <div class="gallery">
      <div class="rail-head"><h2><i class="stripes"></i>Screenshots</h2><span></span><button class="view-all" data-game="${g.slug}" data-shot="0">View all ${g.shots.length} ${zoom}</button></div>
      <div class="stills">
        ${g.shots.slice(1).map((alt,i) => `<button data-lift="${g.slug === 'pool-out' ? 14 : 7}" data-shot="${i + 1}" data-game="${g.slug}" aria-label="Enlarge ${esc(alt)}">
          ${frame(`<img src="${photo(g, i + 1, true)}" alt="${esc(alt)}" loading="lazy" decoding="async">`, zoom)}
        </button>`).join('')}
      </div>
    </div>
    <div class="game-notes"><h2>${g.headline}</h2><p>${g.description}</p></div>
    <div class="rail-head"><h2><i class="stripes"></i>More from IRENU</h2><span></span></div>
    <div class="game-strip more">${games.filter(other => other !== g).map(gameLink).join('')}</div>
  </article>`;
}

export function initPlayer() {
  const dialog = document.getElementById('cinema');
  const title = dialog.querySelector('strong');
  const video = dialog.querySelector('video');
  const link = dialog.querySelector('a');
  const viewer = dialog.querySelector('.viewer');
  const image = viewer.querySelector('img');
  const nav = viewer.querySelector('.viewer-nav');
  nav.innerHTML = stepButton(-1, 'screenshot') + '<span aria-live="polite"></span>' + stepButton(1, 'screenshot');
  let game, index, opening;
  const reel = dialog.querySelector('.reel');
  const cover = reel.querySelector('.curtain');
  const status = reel.querySelector('[role=status]');
  let flight, playback, waitTimer;
  function resetReel() {
    clearTimeout(waitTimer);
    playback?.abort();
    playback = null;
    flight?.cancel();
    flight = null;
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.preload = 'none';
    video.load();
    reel.className = 'reel';
    reel.hidden = video.hidden = true;
    cover.style.removeProperty('--still');
    status.textContent = '';
  }
  function openReel() {
    playback = new AbortController();
    const { signal } = playback;
    const listen = (event, fn) => video.addEventListener(event, fn, { signal });
    const still = new URL(photo(game, 0), document.baseURI).href;
    reel.hidden = false;
    cover.style.setProperty('--still', `url("${still}")`);
    reel.classList.add('starting');
    const active = () => !signal.aborted && dialog.open && !dialog.classList.contains('returning');
    const showWait = () => {
      clearTimeout(waitTimer);
      waitTimer = setTimeout(() => {
        if (!active()) return;
        reel.classList.add('waiting');
        status.textContent = 'Loading gameplay';
      }, 420);
    };
    const stopWait = () => {
      clearTimeout(waitTimer);
      reel.classList.remove('waiting');
      status.textContent = '';
    };
    const reveal = () => {
      if (!active()) return;
      stopWait();
      reel.classList.remove('starting');
      reel.classList.add('playing');
    };
    listen('waiting', showWait);
    listen('playing', reveal);
    listen('canplay', stopWait);
    listen('pause', stopWait);
    listen('error', () => {
      if (!active() || !video.error) return;
      stopWait();
      reel.classList.add('failed');
      status.textContent = 'Playback unavailable';
      link.hidden = false;
    });
    video.muted = true;
    video.poster = still;
    video.setAttribute('aria-label', title.textContent);
    video.preload = 'auto';
    video.src = link.href = game.video;
    dialog.showModal();
    flight = flyReel(reel, opening);
    showWait();
    // Load in parallel with the flight. Preserve the opening action even
    // when the video is cached. A blocked play exposes the native controls.
    function start() {
      if (!active() || video.error) return;
      flight?.cancel();
      flight = null;
      video.play().catch(() => { if (!video.error) reveal(); });
    }
    if (flight) flight.finished.then(start, () => {});
    else start();
  }
  function closeReel() {
    clearTimeout(waitTimer);
    playback?.abort();
    video.pause();
    reel.classList.remove('playing', 'waiting', 'failed');
    if (flight?.playState === 'running') {
      flight.reverse();
      flight.updatePlaybackRate(-1.65);
    } else {
      flight?.cancel();
      flight = flyReel(reel, opening, true);
    }
    if (!flight) return dialog.close();
    const returning = flight;
    dialog.classList.add('returning');
    function finish() { if (flight === returning) dialog.close(); }
    returning.finished.then(finish, finish);
  }

  function display(delta) {
    if (!game || viewer.hidden) return;
    index = (index + delta + game.shots.length) % game.shots.length;
    const expected = index;
    image.onload = () => {
      if (!dialog.open || index !== expected || dialog.classList.contains('returning')) return;
      if (delta) revealShot(image, delta);
      else flyShot(image, opening);
    };
    image.src = photo(game, index);
    image.alt = game.shots[index];
    title.textContent = game.title;
    nav.querySelector('span').textContent = number(index) + ' / ' + String(game.shots.length).padStart(2,'0');
  }
  nav.querySelectorAll('button').forEach(b => b.onclick = () => display(Number(b.dataset.step)));
  swipe(viewer, display);
  dialog.addEventListener('keydown', e => {
    if (viewer.hidden || dialog.classList.contains('returning') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    display(e.key === 'ArrowRight' ? 1 : -1);
  });
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-watch], [data-shot]');
    if (!trigger) return;
    opening = trigger.matches('.view-all') ? document.querySelector('.poster') : trigger;
    const { watch, shot } = trigger.dataset;
    viewer.hidden = Boolean(watch);
    video.hidden = !watch;
    link.hidden = true;
    if (watch) {
      game = featured(watch);
      title.textContent = game.title + ' / Gameplay';
    } else {
      game = featured(trigger.dataset.game);
      index = Number(shot);
      display(0);
    }
    dialog.dataset.theme = game.slug;
    if (watch) openReel();
    else dialog.showModal();
  });
  function close(e) {
    e.preventDefault();
    if (dialog.classList.contains('returning')) return;
    if (viewer.hidden) return closeReel();
    if (!image.complete) return dialog.close();
    const item = document.querySelector(`.game-intro .poster[data-shot="${index}"],.stills [data-shot="${index}"]`);
    const flight = flyShot(image, item || (index === 0 && document.querySelector('.poster')), true);
    if (!flight) return dialog.close();
    dialog.classList.add('returning');
    flight.finished.then(() => dialog.close(), () => dialog.close());
  }
  dialog.oncancel = close;
  dialog.querySelector('form').onsubmit = close;
  dialog.onclick = e => { if (e.target === dialog) close(e); };
  dialog.onclose = () => {
    dialog.classList.remove('returning');
    opening = null;
    if (!reel.hidden) resetReel();
    image.onload = null;
    image.removeAttribute('src');
  };
  window.addEventListener('hashchange', () => dialog.close());
}
