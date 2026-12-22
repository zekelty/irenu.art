// Публичный сайт (на английском). Админка — admin.html / admin.js (на русском).
import { changeScene } from './motion.js?v=studio11';
import { loadAll, studioCopy } from './db.js?v=studio1';
import { archiveOnly, featured, showcase, bindShowcase, gamePage, initPlayer, arrow } from './showcase.js?v=studio12';
import { esc, paragraphs, safeUrl, hue, initials } from './util.js';
import { BRAND } from './icons.js?v=studio14';
import { SOCIALS } from './socials.js?v=studio14';

const app = document.getElementById('app');
document.getElementById('year').textContent = new Date().getFullYear();

// Порядок здесь = порядок фильтров на главной
const STATUS = { done: 'Released', page: 'Wishlist on Steam', soon: 'Coming to Steam', wip: 'In development', jam: 'Game jam', idea: 'Idea' };
const FILTER_LABEL = { done: 'Released', page: 'Wishlist on Steam', soon: 'Coming to Steam', wip: 'In development', jam: 'Game jams', idea: 'Ideas' };

let data = null;
let filter = 'all';
const EGG = 23; // you found an easter egg. there are 23 of them? no. but the number is right.

// ── иконки и контакты ──────────────────────────────────
function iconKey(url) {
  const u = String(url || '').toLowerCase();
  if (u.startsWith('mailto:') || u.includes('gmail')) return 'gmail';
  if (u.includes('t.me/') || u.includes('telegram')) return 'telegram';
  if (u.includes('discord')) return 'discord';
  if (u.includes('steampowered') || u.includes('steamcommunity')) return 'steam';
  if (u.includes('github.com')) return 'github';
  if (u.includes('itch.io')) return 'itchdotio';
  if (u.includes('instagram.com')) return 'instagram';
  if (u.includes('tiktok.com')) return 'tiktok';
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  if (u.includes('tumblr.com')) return 'tumblr';
  if (u.includes('reddit.com')) return 'reddit';
  if (/\/\/(www\.)?(x|twitter)\.com\//.test(u)) return 'x';
  return '';
}
function icon(url) {
  const k = iconKey(url);
  return k && BRAND[k] ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${BRAND[k]}"/></svg>` : '';
}
// Красивый текст для контакта: почта, @ник, discord.gg/...
function prettyContact(url) {
  const u = String(url || '');
  if (u.startsWith('mailto:')) return u.slice(7);
  const tg = u.match(/t\.me\/([\w_]+)/i);
  if (tg) return '@' + tg[1];
  const gh = u.match(/github\.com\/([\w-]+)\/?$/i);
  if (gh) return gh[1];
  const ig = u.match(/instagram\.com\/([\w.]+)/i);
  if (ig) return '@' + ig[1];
  const at = u.match(/(?:tiktok|youtube)\.com\/(@[\w.-]+)/i);
  if (at) return at[1];
  const xh = u.match(/\/\/(?:www\.)?(?:x|twitter)\.com\/([\w]+)/i);
  if (xh) return '@' + xh[1];
  const tb = u.match(/tumblr\.com\/(?:blog\/)?([\w-]+)/i);
  if (tb) return tb[1];
  const rd = u.match(/reddit\.com\/(?:user|u)\/([\w-]+)/i);
  if (rd) return 'u/' + rd[1];
  return u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

// ── куски разметки ─────────────────────────────────────
const pad = (n) => String(n).padStart(2, '0');

function phBg(seed) {
  // Тёмная заглушка с красным свечением; положение свечения у каждого своё
  const h = hue(seed);
  const x = 15 + (h % 70), y = 10 + ((h * 7) % 60);
  return `background:radial-gradient(circle at ${x}% ${y}%,color-mix(in srgb,var(--accent) 55%,transparent),transparent 60%),linear-gradient(160deg,#1d1d27,#0a0a0f)`;
}

// Маленький аватар (стопка, список людей)
function avatar(m) {
  if (m.avatar_url) return `<img class="avatar" src="${esc(safeUrl(m.avatar_url))}" alt="${esc(m.name)}" loading="lazy">`;
  return `<div class="avatar-ph" style="${phBg(m.slug || m.name)}" aria-hidden="true">${esc(initials(m.name))}</div>`;
}

// Большая картинка: портрет участника или обложка проекта
function media(url, seed, label, alt = '') {
  if (url) return `<img src="${esc(safeUrl(url))}" alt="${esc(alt)}" loading="lazy">`;
  return `<div class="ph" style="${phBg(seed)}" aria-hidden="true"><span>${esc(label)}</span></div>`;
}

function badge(status) {
  return STATUS[status] ? `<span class="badge ${esc(status)}">${STATUS[status]}</span>` : '';
}

function tags(list) {
  return (list || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
}

function linkButtons(links, primaryFirst = false) {
  const list = (links || []).filter((l) => l && l.url);
  if (!list.length) return '';
  return `<ul class="links">${list
    .map((l, i) => `<li><a class="btn ${primaryFirst && i === 0 ? 'primary' : ''}" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${icon(l.url)}${esc(l.label || l.url)} ↗</a></li>`)
    .join('')}</ul>`;
}

// Плитка контакта: иконка, подпись, ник
function contactTile(c) {
  if (c.url.startsWith('mailto:')) {
    return `<button class="contact copy-address reveal" type="button" aria-label="Copy email address">
      <span class="contact-ico">${icon(c.url)}</span>
      <span class="contact-text"><small aria-live="polite">Copy email</small><b>${esc(prettyContact(c.url).split('?')[0])}</b></span>
      <svg class="contact-arrow" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/></svg>
    </button>`;
  }
  return `
    <a class="contact cut reveal" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener">
      <span class="contact-ico">${icon(c.url) || '↗'}</span>
      <span class="contact-text"><small>${esc(c.label)}</small><b>${esc(prettyContact(c.url))}</b></span>
      <span class="contact-arrow">→</span>
    </a>`;
}

// Квадратные иконки-ссылки (на карточке участника, в шапке, в подвале)
function socialIcons(links, cls = 'socials') {
  const list = (links || []).filter((l) => l && l.url && iconKey(l.url));
  if (!list.length) return '';
  return `<div class="${cls}">${list.map((l) => `
    <a class="social" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener" title="${esc(l.label)}: ${esc(prettyContact(l.url))}" aria-label="${esc(l.label)}">${icon(l.url)}</a>`).join('')}
  </div>`;
}

function sectionHead(idx, title, count) {
  return `<div class="section-head reveal">
    <span class="idx">// ${pad(idx)}</span><h2>${esc(title)}</h2><span class="rule"></span>
    ${count != null ? `<span class="count">${pad(count)}</span>` : ''}
  </div>`;
}

function projectLinks(p) {
  const list = Array.isArray(p.links) ? p.links.filter((l) => l && l.url) : [];
  if (!list.length && p.url) list.push({ label: 'Open project', url: p.url });
  return list;
}

function projectGrid(projects) {
  const list = filter === 'all' ? projects : projects.filter((p) => p.status === filter);
  return list.length ? list.map(projectCard).join('') : '<p class="empty">Nothing here yet</p>';
}

function filters(projects) {
  const present = Object.keys(STATUS).filter((s) => projects.some((p) => p.status === s));
  if (present.length < 2) return '';
  const chip = (key, label, n) =>
    `<button class="chip ${filter === key ? 'active' : ''}" data-filter="${key}" aria-pressed="${filter === key}">${label}<span>${pad(n)}</span></button>`;
  return `<div class="filters reveal" role="toolbar" aria-label="Filter projects">
    ${chip('all', 'All', projects.length)}
    ${present.map((s) => chip(s, FILTER_LABEL[s], projects.filter((p) => p.status === s).length)).join('')}
  </div>`;
}

function projectCard(p) {
  return `
    <a class="card cut reveal" href="#/project/${encodeURIComponent(p.slug)}">
      <div class="card-media">${media(p.cover_url, p.slug || p.title, initials(p.title, 1))}${badge(p.status)}</div>
      <div class="card-body">
        <h3 class="card-title">${esc(p.title)}</h3>
        ${p.summary ? `<p class="card-text">${esc(p.summary)}</p>` : ''}
      </div>
    </a>`;
}

// Карточка участника: вся карточка — ссылка на профиль, иконки под именем — личные контакты
function playerCard(m) {
  return `
    <div class="player cut reveal">
      <a class="player-link" href="#/member/${encodeURIComponent(m.slug)}" aria-label="${esc(m.name)}"></a>
      <div class="player-media">${media(m.avatar_url, m.slug || m.name, initials(m.name), m.name)}</div>
      <div class="player-info">
        <h3>${esc(m.name)}</h3>
        ${m.role ? `<span class="player-role">${esc(m.role)}</span>` : ''}
        ${socialIcons(m.links)}
      </div>
    </div>`;
}

// ── страницы ───────────────────────────────────────────
let stopShowcase;

function renderHome(scrollTo) {
  if (!app.querySelector('.showcase')) {
    app.innerHTML = showcase() + '<div id="catalog"></div>';
    stopShowcase = bindShowcase(app.querySelector('.showcase'));
  }
  if (!data) {
    if (scrollTo === 'games') document.getElementById('games')?.scrollIntoView();
    return;
  }
  const { site, members } = data;
  const projects = data.projects.filter(archiveOnly);
  const about = studioCopy(site) || 'We’ve been making games together for over three years. The three of us handle game design, programming and 3D art, from the first prototype through release on Steam.';
  const catalog = document.getElementById('catalog');
  document.title = 'IRENU — Independent Game Studio';
  if (!catalog.childElementCount) {
    catalog.innerHTML = `
      ${location.search.includes('demo') && data.demo ? '<p class="notice">Demo mode</p>' : ''}
      <section class="section" id="team">
        <div class="studio-intro">
          <div>
            <span class="overline"><i class="stripes"></i>The studio</span>
            <h2>We’re ${esc(site.name || 'IRENU')}</h2>
          </div>
          <div class="studio-copy">
            ${paragraphs(about)}
            <a class="text-link" href="https://store.steampowered.com/curator/44882680/" target="_blank" rel="noopener">${icon('steampowered')} IRENU on Steam ${arrow}</a>
          </div>
        </div>
        ${members.length ? `<div class="grid-team">${members.map(playerCard).join('')}</div>` : ''}
      </section>
      <section class="section" id="contacts">
        <h2>Get in touch</h2>
        <div class="contacts">${(site.contacts || []).filter(c => c?.url).map(contactTile).join('')}</div>
      </section>
      <section class="section" id="projects">
        <span class="overline"><i class="stripes"></i>Archive</span>
        <h2>More games</h2>
        ${filters(projects)}
        ${projects.length ? `<div class="grid-projects" id="project-grid">${projectGrid(projects)}</div>` : '<p class="empty">Nothing here yet</p>'}
      </section>
      <section class="section network">
        <h2>Follow us</h2>
        <div class="contacts">${SOCIALS.map(contactTile).join('')}</div>
      </section>
    `;
    catalog.querySelectorAll('.copy-address').forEach(button => {
      const address = button.querySelector('b');
      const label = button.querySelector('small');
      let reset;
      button.onclick = async () => {
        clearTimeout(reset);
        try {
          await navigator.clipboard.writeText(address.textContent);
          label.textContent = 'Email copied';
        } catch {
          const selection = window.getSelection();
          selection.selectAllChildren(address);
          label.textContent = 'Select Copy to save address';
        }
        reset = setTimeout(() => { label.textContent = 'Copy email'; }, 3000);
      };
    });
    app.querySelectorAll('[data-filter]').forEach(btn =>
      btn.addEventListener('click', () => {
        filter = btn.dataset.filter;
        app.querySelectorAll('[data-filter]').forEach(b => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', b === btn);
        });
        document.getElementById('project-grid').innerHTML = projectGrid(projects);
        afterRender();
      }));
    afterRender();
  }
  const behavior = document.documentElement.hasAttribute('data-changing') ? 'instant' : 'auto';
  if (scrollTo === 'top') window.scrollTo({ top: 0, behavior });
  else if (scrollTo) document.getElementById(scrollTo)?.scrollIntoView({ behavior });
}

// Copy for the public profiles while these fields are empty in the CMS.
const studioBios = {
  nikolay: `I’ve been making games for seven years. I’m both a programmer and a game designer, and I’ve spent a lot of that time taking ideas from the first sketch to a playable build.

At IRENU, I work on everything from duels in Pool Out to enemy encounters in CHAINSLAM and the shop economy in Geode Stall. In Pool Out alone, that’s meant designing how a match unfolds and writing the code for the duel table, the room you share, and the bot you can play against.`,

  igor: `We tried to fit everything Igor does into the two job titles under his name. We’re going to need a few more paragraphs.

Take CHAINSLAM. You’ve just beaten an island boss. A portal opens, and the entrance to a dungeon is right there. You’re low on health. Your friend is absolutely convinced there’s a great relic down there. Now the two of you have to vote. Igor helped build the system that puts you in that beautifully awkward position.

He also worked on the little blood flasks that tell you how much trouble you’re in, the icons for the relics you’re risking it all for, and the way a chest reveals what’s inside. That’s one of our favorite things about working with Igor. He can write the rules for a reward and make the last half second before you get it feel incredible.

Give him a pool table and he’ll figure out how to make a controller feel right in a game about precision. In Pool Out, he worked on the ring you use to select a ball, the way focus moves between cards, and the vibration you feel in your hands. He also made the cards draw faster. We have a lot of cards.

Then there’s Geode Stall. Igor worked on the tools at the bench, the lighting in the shop, and how a stone follows your hand when you move it onto a shelf. He even worked on the cat’s corner.

We’re a team of three. Having a programmer and 3D artist who cares as much about the cat’s corner as he does about a boss fight feels a little like cheating.`,
};

function renderMember(slug) {
  const m = data.members.find((x) => x.slug === slug);
  if (!m) return renderNotFound();
  const bio = m.bio?.trim() || studioBios[m.slug] || '';
  const projects = ['nikolay', 'igor'].includes(m.slug)
    ? [...['pool-out', 'geode-stall', 'chainslam'].map(featured), ...m.projects.filter(archiveOnly)]
    : m.projects;
  app.innerHTML = `
    <a class="back" href="#/team">← About us</a>
    <section class="profile" data-profile="${esc(m.slug)}">
      <div class="profile-photo cut">${media(m.avatar_url, m.slug || m.name, initials(m.name), m.name)}</div>
      <div class="profile-bio">
        <div class="kicker"><span class="live-dot"></span>${esc(data.site.name || 'irenu')} // team</div>
        <h1>${esc(m.name)}</h1>
        ${m.role ? `<p style="margin:16px 0 0"><span class="player-role">${esc(m.role)}</span></p>` : ''}
        ${bio ? `<div class="prose">${paragraphs(bio)}</div>` : ''}
        ${(m.stack || []).length ? `
        <div class="profile-stack">
          <h4>Stack</h4>
          <div class="skills">${m.stack.map((s) => `<span class="skill">${esc(s)}</span>`).join('')}</div>
        </div>` : ''}
        ${linkButtons(m.links)}
      </div>
    </section>
    ${projects.length ? `
    <section class="section">
      ${sectionHead(1, 'Projects', projects.length)}
      <div class="grid-projects">${projects.map(projectCard).join('')}</div>
    </section>` : ''}
  `;
  document.title = `${m.name} — ${data.site.name || 'irenu'}`;
  afterRender();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderProject(slug) {
  const game = featured(slug);
  if (game) {
    app.innerHTML = gamePage(game);
    document.title = game.title + ' — IRENU';
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  const p = data.projects.find((x) => x.slug === slug);
  if (!p) return renderNotFound();
  const links = projectLinks(p);
  app.innerHTML = `
    <article class="archive-game" data-world="${esc(p.slug)}">
    <div class="archive-scene" aria-hidden="true">${media(p.cover_url, p.slug || p.title, initials(p.title, 1))}</div>
    <a class="back" href="#/projects">← Projects</a>
    <section class="banner cut">
      ${media(p.cover_url, p.slug || p.title, initials(p.title, 1))}
      <div class="banner-info">
        <div class="meta">${badge(p.status)}${p.year ? `<span class="year">${esc(p.year)}</span>` : ''}</div>
        <h1 class="project-title">${esc(p.title)}</h1>
      </div>
    </section>
    <div class="project-body">
      <div class="prose">${paragraphs(p.description || p.summary || '')}</div>
      <aside class="side cut">
        ${links.length ? `<div>${linkButtons(links, true)}</div>` : ''}
        ${(p.tags || []).length ? `<div><h4>Tags</h4><div class="meta">${tags(p.tags)}</div></div>` : ''}
        ${p.members.length ? `<div><h4>Team</h4><div class="people">${p.members.map((m) => `
          <a class="person" href="#/member/${encodeURIComponent(m.slug)}">
            ${avatar(m)}<span><b>${esc(m.name)}</b>${m.role ? `<small>${esc(m.role)}</small>` : ''}</span>
          </a>`).join('')}</div></div>` : ''}
      </aside>
    </div>
    </article>
  `;
  document.title = `${p.title} — ${data.site.name || 'irenu'}`;
  afterRender();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderNotFound() {
  app.innerHTML = `<p class="empty">Page not found — <a href="#/">back home</a></p>`;
}

// Плавное появление блоков при скролле
let observer;
function afterRender() {
  const items = app.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('in')); return; }
  observer?.disconnect();
  observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); observer.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 60}ms`;
    observer.observe(el);
  });
  // Страховка: если наблюдатель не сработал, всё, что уже на экране или выше, показываем через 230 мс
  setTimeout(() => {
    items.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); });
  }, EGG * 10);
}

// ── 23 ─────────────────────────────────────────────────
// Пасхалки: #/23, набери «23» на клавиатуре, кликни по логотипу 23 раза, загляни в консоль.
// На секретной странице — стена из 23 теликов, и на каждом 23. Клик по телику — переключить канал.
const CHANNELS = ['static', 'bars', 'term', 'glitch', 'clock', 'nosignal', 'dvd', 'hearts'];

function tvScreen(ch) {
  switch (ch) {
    case 'bars': return `<div class="scr bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><b>23</b></div>`;
    case 'term': return `<div class="scr term"><span>&gt; irenu.exe<br>&gt; load 23<br>&gt; 23_</span></div>`;
    case 'glitch': return `<div class="scr glitchy"><b data-t="23">23</b></div>`;
    case 'clock': return `<div class="scr clock"><b>23:23</b><small>REC ●</small></div>`;
    case 'nosignal': return `<div class="scr nosig"><b>NO SIGNAL</b><small>CH 23</small></div>`;
    case 'dvd': return `<div class="scr dvd"><b>23</b></div>`;
    case 'hearts': return `<div class="scr hearts"><b>&lt;23&gt;</b></div>`;
    default: return `<div class="scr static"><b>23</b></div>`;
  }
}

function tv(i) {
  const ch = CHANNELS[(i * 5 + 3) % CHANNELS.length];
  const tilt = ((i * 37) % 9) - 4;          // от -4 до 4 градусов
  const big = i % 7 === 0 ? ' big' : '';    // каждый седьмой — побольше
  return `
    <button class="tv${big}" style="--tilt:${tilt}deg; --d:${(i % 5) * 0.23}s" data-ch="${CHANNELS.indexOf(ch)}" aria-label="TV ${i + 1}">
      <span class="tv-ant"></span>
      <span class="tv-body">
        <span class="tv-screen">${tvScreen(ch)}</span>
        <span class="tv-panel"><i></i><i></i><em>${pad(i + 1)}</em></span>
      </span>
    </button>`;
}

function render23() {
  app.innerHTML = `
    <section class="egg-page">
      <div class="kicker"><span class="live-dot"></span>secret // ${EGG}</div>
      <h1 class="egg-num" data-text="${EGG}">${EGG}</h1>
      <p class="hero-tag">You found the secret page. ${EGG} is our number. Why? We won't tell. Click the TVs.</p>
      <div class="tv-wall">${Array.from({ length: EGG }, (_, i) => tv(i)).join('')}</div>
      <p style="margin-top:48px"><a class="btn primary" href="#/">← Back</a></p>
    </section>`;
  app.querySelectorAll('.tv').forEach((el) =>
    el.addEventListener('click', () => {
      const next = (Number(el.dataset.ch) + 1) % CHANNELS.length;
      el.dataset.ch = next;
      el.querySelector('.tv-screen').innerHTML = tvScreen(CHANNELS[next]);
      el.classList.remove('switch'); void el.offsetWidth; el.classList.add('switch');
    }));
  document.title = `${EGG}`;
  window.scrollTo(0, 0);
}

function glitch() {
  document.body.classList.add('glitch-23');
  setTimeout(() => document.body.classList.remove('glitch-23'), EGG * 100); // 2.3 c
}

let typed = '';
window.addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea')) return;
  typed = (typed + e.key).slice(-2);
  if (typed === String(EGG)) { typed = ''; glitch(); }
});

let logoClicks = 0;
document.querySelector('.logo')?.addEventListener('click', (e) => {
  if (++logoClicks === EGG) { e.preventDefault(); logoClicks = 0; location.hash = `#/${EGG}`; }
});

console.log(
  `%c${EGG}%c\nirenu // if you're reading this, type "${EGG}" on the site.`,
  'font: 700 64px Oswald, sans-serif; color: #ff004f;',
  'font: 14px monospace; color: #8b8b99;'
);

// ── роутер ─────────────────────────────────────────────
function route() {
  const [page, slug] = location.hash.replace(/^#\/?/, '').split('/').map(part => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
  const section = page === 'project' ? (featured(slug) ? 'games' : 'projects')
    : ['member', 'about'].includes(page) ? 'team' : page || 'games';
  document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('active', a.hash === '#/' + section));
  if (['member', 'project', String(EGG)].includes(page)) {
    stopShowcase?.();
    stopShowcase = null;
  }
  if (page === String(EGG)) return render23();
  if (!data && (page === 'member' || (page === 'project' && !featured(slug)))) {
    app.innerHTML = '<div class="loading">Loading…</div>';
    return;
  }
  if (page === 'member') return renderMember(slug);
  if (page === 'project') return renderProject(slug);
  if (page === 'about') return renderHome('team');
  if (['projects', 'team', 'contacts', 'games'].includes(page)) return renderHome(page);
  return renderHome('top');
}

async function start() {
  initPlayer();
  window.addEventListener('hashchange', () => changeScene(route));
  // A repeated click on the current hash should still scroll to that section.
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!event.defaultPrevented && link?.getAttribute('href')?.startsWith('#/') && link.hash === location.hash) route();
  });
  route();
  const fs = document.getElementById('footer-socials');
  fs.innerHTML = socialIcons(SOCIALS, 'socials footer-socials-row');
  // The featured carousel and galleries don't depend on the CMS or its CDN.
  let timer;
  try {
    data = await Promise.race([
      loadAll(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('CMS timeout')), 5500);
      }),
    ]);
  } catch (e) {
    console.warn('Using bundled portfolio', e);
    data = await loadAll({ snapshot: true });
  } finally {
    clearTimeout(timer);
  }
  for (const m of data.members) {
    m.projects = m.projects.map(p => {
      const match = featured(p.slug);
      return match ? { ...p, ...match, tags: [match.genre], year: null } : p;
    });
  }
  const name = data.site.name || 'irenu';
  document.querySelectorAll('[data-site-name]').forEach(el => { el.textContent = name; });
  if (app.querySelector('.showcase') && ['', '#/', '#/games'].includes(location.hash)) renderHome();
  else if (!app.querySelector('.focus-game, .egg-page')) route();
}

start();
const markScroll = () => document.body.classList.toggle('scrolled', window.scrollY > 24);
window.addEventListener('scroll', markScroll, { passive: true });
markScroll();
