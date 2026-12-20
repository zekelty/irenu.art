import { esc } from './util.js';

// These are the current games, including those with no public store page yet.
// The first shot is used in the studio slideshow, the second is the default card.
// Optional video field on a game is a URL to a finished clip. Omit it for a gallery-only page.
const games = [
  {
    slug: 'pool-out', aliases: ['poolout'], title: 'Pool Out',
    genre: 'Billiards deckbuilder', mode: 'Solo & duel',
    summary: 'Build a poker hand on a pool table. Sink the right balls and play cards to boost your score.',
    headline: 'A poker hand in six pockets',
    description: 'Every ball you sink goes into your hand. A tricky shot might complete a stronger combination, but the cards you’ve picked can make an easy shot worth more. In Duel, take turns picking from the same set of cards before the break.',
    shots: [
      'A player lines up a shot in a duel',
      'Scoring a shot in a solo match',
      'Choosing a game mode',
      'Taking turns drafting cards',
      'Checking the hand before a shot',
      'The final scores after a duel',
      'Choosing the strength of a shot in solo play',
    ],
  },
  {
    slug: 'geode-stall', aliases: ['geodestall'], title: 'Geode Stall',
    genre: 'Cozy shop sim', mode: 'First person', signed: true,
    summary: 'Crack open rough stones and brush away the dust. Decide which crystals to sell and which to keep.',
    headline: 'From stone to storefront',
    description: 'Tap a geode along its seam until the two halves split apart. Brush each face clean to uncover the colour and shape of the crystals inside. Back at the stall, match your finds to customer orders or keep a favourite for your collection.',
    shots: [
      'A freshly split geode on the cutting mat',
      'A close look at purple crystals',
      'The workshop and its tools at night',
      'Appraising a pair of cut stones',
      'Crystals for sale at the stall',
      'The workshop cat using its scratching post',
      'Negotiating with a collector at the counter',
    ],
  },
  {
    slug: 'chainslam', aliases: ['chain'], title: 'CHAINSLAM', cover: 5,
    genre: 'Co-op FPS roguelite', mode: '1–4 players',
    summary: 'Hunt four island bosses solo or with friends. Take turns hitting the same target to deal up to 8× damage.',
    headline: 'Who takes the next shot?',
    description: 'Hit the Butcher, then let a teammate land the next shot. Keep trading hits and the fourth one deals eight times the damage. Each island gets tougher as you hunt for relics. Beat its boss and the team votes to take the portal or risk the dungeon for one more rare drop.',
    shots: [
      'A flaming skeleton on a snowy island',
      'A giant looms above the tree line',
      'Twin pistols on a stone bridge',
      'A fight in an ice cavern',
      'A towering creature silhouetted against the red sky',
      'A team takes on the Orc',
      'A beam of light over a circular platform',
    ],
  },
];
const photo = (g, n, small = false) => `./media/${g.slug}/${n + 1}${small ? '-sm' : ''}.webp`;
for (const g of games) {
  g.status = 'wip';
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
const watch = g => `<button class="action hot" data-watch="${g.slug}">${play} Watch gameplay</button>`;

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
    ? `data-watch="${g.slug}" aria-label="Play ${g.title} gameplay"`
    : `data-shot="0" data-game="${g.slug}" aria-label="Enlarge ${g.title} screenshot"`;
  return `<article class="focus-game">
    <a class="back" href="#/games">← All games</a>
    <div class="game-intro">
      <div>
        <span class="overline"><i class="stripes"></i>In development</span>
        <h1>${g.title}</h1>
        <div class="game-meta"><span>${g.genre}</span><span>${g.mode}</span>${signed(g)}</div>
        <p>${g.summary}</p>
        ${g.video ? watch(g) : ''}
      </div>
      <button class="poster" ${open}>
        <img src="${photo(g, 0)}" alt="">
        ${g.video ? `<span>${play}</span>` : zoom}
      </button>
    </div>
    <div class="gallery">
      <div class="rail-head"><h2><i class="stripes"></i>Screenshots</h2><span></span><button class="view-all" data-game="${g.slug}" data-shot="0">View all ${g.shots.length} ${zoom}</button></div>
      <div class="stills">
        ${g.shots.slice(1).map((alt,i) => `<button data-shot="${i + 1}" data-game="${g.slug}" aria-label="Enlarge ${esc(alt)}">
          <img src="${photo(g, i + 1, true)}" alt="${esc(alt)}" loading="lazy">${zoom}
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
  let game, index;
  function display(delta) {
    if (!game || viewer.hidden) return;
    index = (index + delta + game.shots.length) % game.shots.length;
    image.src = photo(game, index);
    image.alt = game.shots[index];
    title.textContent = game.title;
    nav.querySelector('span').textContent = number(index) + ' / ' + String(game.shots.length).padStart(2,'0');
  }
  nav.querySelectorAll('button').forEach(b => b.onclick = () => display(Number(b.dataset.step)));
  swipe(viewer, display);
  dialog.addEventListener('keydown', e => {
    if (viewer.hidden || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    display(e.key === 'ArrowRight' ? 1 : -1);
  });
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-watch], [data-shot]');
    if (!trigger) return;
    const { watch, shot } = trigger.dataset;
    viewer.hidden = Boolean(watch);
    video.hidden = !watch;
    link.hidden = true;
    if (watch) {
      game = featured(watch);
      title.textContent = game.title + ' / Gameplay';
      video.poster = photo(game, 0);
      video.src = link.href = game.video;
      video.setAttribute('aria-label', title.textContent);
    } else {
      game = featured(trigger.dataset.game);
      index = Number(shot);
      display(0);
    }
    dialog.showModal();
    if (watch) video.play().catch(() => { /* Keep native controls for tap-to-play. */ });
  });
  video.onerror = () => { if (video.hasAttribute('src')) link.hidden = false; };
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  dialog.onclose = () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    image.removeAttribute('src');
  };
  window.addEventListener('hashchange', () => dialog.close());
}
