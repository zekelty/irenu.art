// The site highlights these games even before they have a store page.
// Keep older public links and remove duplicate CMS entries from the archive.
import { esc } from './util.js';

export const games = [
  {
    slug: 'chainslam', aliases: ['chain'], title: 'CHAINSLAM',
    genre: 'Co-op FPS roguelite', mode: '1–4 players',
    note: 'Seeking a publisher',
    summary: 'Hunt four island bosses solo or with friends. Take turns hitting the same target to deal up to 8× damage.',
    scene: './media/giant.webp', thumb: 'island', still: 'giant',
    alt: 'The Giant stands between floating islands under a red sky.',
    headline: 'Who takes the next shot?',
    description: 'Hit the Butcher, then let a teammate land the next shot. Keep trading hits and the fourth one deals eight times the damage. Seven classes give you different ways to keep the chain going, from a katana to a railgun.\n\nEach island gets tougher as you hunt for relics. Beat its boss and the team votes together. Take the portal with your gear or risk the dungeon for one more rare drop.',
    pitch: 'We’re looking for a Steam publisher to help launch the demo, prepare the store page and connect with creators. Join us for a co-op run in the current build.',
    action: 'Request a playthrough',
  },
  {
    slug: 'pool-out', aliases: ['poolout'], title: 'Pool Out',
    genre: 'Billiards deckbuilder', mode: 'Solo & duel',
    note: 'In development',
    summary: 'Build a poker hand on a pool table. Line up your shot, sink the right balls and play cards to boost your score.',
    thumb: 'rack', still: 'draft',
    alt: 'Two players draft illustrated cards before a duel.',
    headline: 'A poker hand in six pockets',
    description: 'Every ball you sink goes into your hand. A tricky shot might complete a stronger combination, but the cards you’ve picked can make an easy shot worth more.\n\nIn Duel, take turns picking cards from the same set before the break. Every pick is a card your opponent can’t have.',
    action: 'Ask about Pool Out',
  },
  {
    slug: 'geode-stall', aliases: ['geodestall'], title: 'Geode Stall',
    genre: 'Cozy shop sim', mode: 'First person',
    note: 'Publisher signed',
    summary: 'Crack open rough stones, brush away the dust and see what’s hiding inside. Decide which crystals to sell and which to keep.',
    thumb: 'amethyst', still: 'strike',
    alt: 'A geode being cracked open at the workshop bench.',
    headline: 'From stone to storefront',
    description: 'Tap a geode along its seam until the two halves split apart. Brush each face clean to uncover the colour and shape of the crystals inside.\n\nBack at the stall, match your finds to customer orders or keep a favourite for your collection. The workshop cat keeps you company at the bench.',
    action: 'Ask about Geode Stall',
  },
].map(game => ({
  ...game, status: 'wip', cover_url: './media/' + game.slug + '.webp',
  video: './media/' + game.slug + '.mp4',
}));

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

let active = 0;
const label = g => `<div class="overline"><i class="stripes"></i>${g.genre}<b></b>${g.mode}</div>`;
const watch = g => `<button class="action hot" data-watch="${g.slug}">${play} Watch gameplay</button>`;

function feature(g) {
  return `<div class="feature-text">
    ${label(g)}
    <h1>${g.title}</h1>
    <p>${g.summary}</p>
    <div class="actions">
      ${watch(g)}
      <a class="action ghost" href="#/project/${g.slug}">Game details ${arrow}</a>
    </div>
  </div>`;
}

export function showcase() {
  return `<section class="showcase" id="games" aria-label="Featured games" aria-roledescription="carousel">
    <div class="stage">
      <div class="backdrop" aria-hidden="true">
        ${games.map((g, i) => `<img class="scene ${g.slug}" src="${g.scene || g.cover_url}" alt="" fetchpriority="${i === active ? 'high' : 'low'}" data-visible="${i === active}">`).join('')}
      </div>
      <div class="feature" aria-live="polite" aria-atomic="true">${feature(games[active])}</div>
    </div>
    <div class="lineup">
      <div class="rail-head">
        <h2>In development</h2><span class="line"></span>
        <span class="ordinal" aria-hidden="true">0${active+1}</span><span class="total" aria-hidden="true"> / &nbsp;0${games.length}</span>
        <button data-step="-1" aria-label="Previous game">${next}</button>
        <button data-step="1" aria-label="Next game">${next}</button>
      </div>
      <div class="game-strip">
        ${games.map((g, i) => `
          <button class="pick ${g.slug}" data-pick="${i}" aria-pressed="${i === active}">
            <img src="./media/${g.thumb}.webp" alt="">
            <span class="pick-label"><strong>${g.title}</strong><small>${g.note}</small></span>
            ${arrow}
          </button>`).join('')}
      </div>
    </div>
  </section>`;
}

export function bindShowcase(root) {
  const picks = root.querySelectorAll('[data-pick]');
  const scenes = root.querySelectorAll('.scene');
  function select(index) {
    active = (index + games.length) % games.length;
    picks.forEach((p, i) => {
      p.setAttribute('aria-pressed', i === active);
      scenes[i].dataset.visible = i === active;
    });
    root.querySelector('.feature').innerHTML = feature(games[active]);
    root.querySelector('.ordinal').textContent = '0' + (active + 1);
    // Keep both the new title and its actions on screen on small displays.
    const top = root.getBoundingClientRect().top;
    if (top < -40) root.scrollIntoView({ block: 'start' });
  }
  picks.forEach((p, i) => p.onclick = () => select(i));
  root.querySelectorAll('[data-step]').forEach(b =>
    b.onclick = () => select(active + Number(b.dataset.step)));
  root.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    select(active + (e.key === 'ArrowLeft' ? -1 : 1));
    picks[active].focus({ preventScroll: true });
  });
  let origin;
  root.addEventListener('touchstart', e => { origin = e.touches[0]; }, { passive: true });
  root.addEventListener('touchend', e => {
    if (!origin || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - origin.clientX;
    const dy = e.changedTouches[0].clientY - origin.clientY;
    if (Math.abs(dx) > Math.max(55, 2 * Math.abs(dy))) select(dx > 0 ? -1 : 1);
    origin = null;
  });
}

export function gamePage(game, email) {
  active = games.indexOf(game);
  const other = games[(active + 1) % games.length];
  const subject = encodeURIComponent(game.title + (active === 0 ? ' — Publishing & playthrough' : ' — Enquiry'));
  return `<article class="focus-game">
    <a class="back" href="#/games">← Featured games</a>
    <div class="game-intro">
      <div>
        ${label(game)}
        <h1>${game.title}</h1>
        <p>${game.summary}</p>
      </div>
      <div class="poster">
        <img src="${game.cover_url}" alt="">
        ${watch(game)}
      </div>
    </div>
    <div class="game-notes">
      <div>
        <h2>${game.headline}</h2>
        ${game.description.split('\n\n').map(s => `<p>${s}</p>`).join('')}
      </div>
      <aside>
        <span class="overline"><i class="stripes"></i>${game.note}</span>
        ${game.pitch ? `<p>${game.pitch}</p>` : ''}
        <a class="action ghost" href="${esc(email)}?subject=${subject}">${game.action} ${arrow}</a>
      </aside>
    </div>
    <img class="wide-still ${game.slug}" src="./media/${game.still}.webp" loading="lazy" alt="${game.alt}">
    <a class="next-game" href="#/project/${other.slug}">Next game <strong>${other.title}</strong> ${arrow}</a>
  </article>`;
}

export function initPlayer() {
  const dialog = document.getElementById('cinema');
  const video = dialog.querySelector('video');
  const link = dialog.querySelector('a');
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-watch]');
    if (!trigger) return;
    const game = featured(trigger.dataset.watch);
    dialog.querySelector('strong').textContent = game.title + ' / Gameplay';
    video.poster = game.cover_url;
    video.src = link.href = game.video;
    video.setAttribute('aria-label', game.title + ' gameplay, no audio');
    link.hidden = true;
    dialog.showModal();
    video.play().catch(() => { /* Native controls remain usable if playback needs a tap. */ });
  });
  video.onerror = () => { if (video.hasAttribute('src')) link.hidden = false; };
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  dialog.onclose = () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
  };
  window.addEventListener('hashchange', () => dialog.close());
}
