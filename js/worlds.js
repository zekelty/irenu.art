// Artwork is local to each game. Create only the set for the current page.
const repeat = (size, fn) => Array.from({ length: size }, (_, i) => fn(i)).join('');

const judgesInHand = ['analyst', 'lottery', 'supernova'];
function judges() {
  return `<div class="hand" aria-hidden="true">
    ${judgesInHand.map(name => `
      <div class="judge" data-lift="14">
        <div class="solid">
          ${walls}
          <div class="paper"></div>
          <img alt="" src="./media/art/${name}0.webp">
          <img alt="" src="./media/art/${name}1.webp">
          <i class="glass"></i><i class="stone"></i>
        </div>
      </div>`).join('')}
    <i class="ball eight" data-no="8"></i><i class="ball stripe" data-no="11"></i>
  </div>`;
}

// Each prism has individual cap and body facets, lit from the upper left.
function minerals() {
  const shards = [
    [59,121,-54,.57,1], [92,120,-32,.85,0], [132,111,12,.92,1],
    [169,116,43,.76,0], [143,121,26,.88,0], [106,120,-9,1.08,0],
    [71,127,-33,.47,1], [135,128,19,.58,1], [173,127,53,.42,1],
    [88,128,-12,.34,0], [151,131,43,.42,0], [115,134,7,.31,0],
  ];
  return `<svg class="minerals" viewBox="0 0 240 148" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="lilac" x2=".3" y2="1">
        <stop stop-color="#ffe4fd"/><stop offset=".46" stop-color="#bf6bf3"/><stop offset="1" stop-color="#391469"/>
      </linearGradient>
      <linearGradient id="golden" x2=".3" y2="1">
        <stop stop-color="#fffdec"/><stop offset=".45" stop-color="#ffc858"/><stop offset="1" stop-color="#893427"/>
      </linearGradient>
      <path id="twinkle" fill="#fff5ce" d="M0-12 2-2 10 0 2 2 0 12-2 2-10 0-2-2Z"/>
    </defs>
    <g stroke="#efbc7c" opacity=".8" stroke-width=".75">
      <path d="M33 115A87 87 0 0 1 207 115M41 100A80 80 0 0 1 199 100" stroke-dasharray="72 5 1 5"/>
      <circle cx="36" cy="79" r="3"/><circle cx="198" cy="60" r="2"/>
    </g>
    <path d="M21 123 61 98 113 108 166 94 218 123 158 137 87 140Z" fill="#673452"/>
    ${shards.map(([x,y,a,s,g],i) => `
      <g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
        <g class="prism" style="--i:${i}">
          <path fill="url(#${g ? 'golden' : 'lilac'})" stroke="#fff1df" stroke-opacity=".4" d="M-19 0-21-76 0-111 19-80 17-3Z"/>
          <path fill="#fff" opacity=".43" d="M0-111-21-76-5-69Z"/>
          <path fill="#fff9dc" opacity=".24" d="M-21-76-5-69-9-2-19 0Z"/>
          <path fill="${g ? '#df772c' : '#6a30ae'}" opacity=".7" d="M0-111 19-80 9-75Z"/>
          <path fill="${g ? '#873128' : '#3a175d'}" opacity=".62" d="M9-75 19-80 17-3 10-1Z"/>
          <path fill="#fff" opacity=".28" d="M-19-33 10-69 7-46-17-12Z"/>
          <path stroke="#fff9db" stroke-width="1.3" stroke-opacity=".8" d="M-20-76-5-69 9-75M0-110-5-69-8-19"/>
          <path stroke="#fff" stroke-opacity=".55" d="M-12-52-14-31M-17-61-18-51"/>
        </g>
      </g>`).join('')}
    ${repeat(18,i => `<path transform="translate(${23+i*11} ${121+Math.sin(i*.18)*10}) rotate(${i*27}) scale(${.65+(i%3)*.22})" d="M-8-2 0-7 9 2 3 8-7 5Z" fill="${['#916083','#723858','#e39867','#ae7094'][i%4]}" stroke="#3b1932" stroke-width=".7"/>`)}
    ${[[31,45],[57,63],[164,17],[203,79],[108,82]].map(([x,y],i) => `<use href="#twinkle" x="${x}" y="${y}" style="--i:${i}"/>`).join('')}
  </svg>`;
}

// ClassPortrait.cs uses bottom-up UVs. Play the 40 entrance frames once,
// then loop the 16 breathing poses. The four characters land at different times.
const cast = [
  // id, entrance (ms), first footfall, initial offset in portrait heights
  ['gunslinger', 1850, .24, -.34,    0],
  ['butcher',    1650, .26,  .28, -.025],
  ['ronin',      1500, .28, -.50, -.035],
  ['warlock',    2050, .40,    0,  .32],
];
const cols = 8, rows = 7, entrance = 40, idle = 16;
const frameW = 176, frameH = 212;

export function artFor(slug) {
  const img = name => './media/art/' + name + '.webp';
  if (slug === 'chainslam') {
    return { files: [img('ember-light'), img('gleam'), img('links'), './media/chainslam/2.webp?v=play1', ...cast.map(([id]) => img(id))] };
  }
  if (slug === 'geode-stall') return { font: 'Mineral', files: ['walnut', 'gleam', 'amethyst', 'brass-pin', 'walnut-light', 'walnut-edge'].map(img) };
  return {
    font: 'Felt',
    files: [img('judges'), img('paper'), img(innerWidth > 700 ? 'felt-light' : 'felt-mobile'),
      ...['eight','eleven','gleam','foil'].map(img), ...judgesInHand.flatMap(id => [img(id + '0'), img(id + '1')])],
  };
}

function drawPose(ctx, sheet, index, alpha = 1) {
  const x = index % cols, y = rows - 1 - Math.floor(index / cols);
  ctx.globalAlpha = alpha;
  ctx.drawImage(sheet, x * frameW, y * frameH, frameW, frameH, 0, 0, frameW, frameH);
}

function paintHero(hero, elapsed) {
  const { ctx, sheet, spec } = hero;
  const [, duration, footfall, dx, dy] = spec;
  const t = elapsed / duration;
  if (t < 1) {
    const pose = Math.floor(t * entrance);
    if (hero.pose !== pose) {
      ctx.clearRect(0, 0, frameW, frameH);
      drawPose(ctx, sheet, pose);
      hero.pose = pose;
    }
    // The game shows one hero at a time. Shorten the entrance for a lineup
    // so the two middle characters never walk through each other.
    const travel = .21 * Math.max(0, 1 - t / footfall) ** 2;
    ctx.canvas.style.translate = (dx * travel * frameH / frameW * 100) + '% ' + (dy * travel * 100) + '%';
    return;
  }
  if (hero.pose != null) {
    hero.pose = null;
    ctx.canvas.style.removeProperty('translate');
  }
  ctx.clearRect(0, 0, frameW, frameH);
  const phase = ((elapsed - duration) % 2800) * idle / 2800;
  const i = Math.floor(phase), blend = phase - i;
  // Interpolate only the subtle idle poses. Add premultiplied samples so the
  // silhouette stays opaque. Never blend the fast weapon swings.
  drawPose(ctx, sheet, entrance + i, 1 - blend);
  if (blend) {
    ctx.globalCompositeOperation = 'lighter';
    drawPose(ctx, sheet, entrance + (i + 1) % idle, blend);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// A single clock for all portraits. Stop drawing when offscreen or unmounted.
customElements.define('chain-squad', class extends HTMLElement {
  connectedCallback() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame, last, visible = false, elapsed = 0, drawn = -Infinity;
    const actors = cast.map(spec => {
      const canvas = document.createElement('canvas');
      canvas.width = frameW;
      canvas.height = frameH;
      const ctx = canvas.getContext('2d');
      const sheet = new Image();
      sheet.src = './media/art/' + spec[0] + '.webp';
      return { canvas, ctx, sheet, spec };
    });
    const tick = now => {
      if (last != null) elapsed += Math.min(32, now - last);
      last = now;
      // The shortest entrance has 40 poses over 1.5s. After the last
      // entrance, 30 fps is plenty for the slow breathing loop.
      if (elapsed < 2300 || elapsed - drawn >= 32) {
        actors.forEach((hero, i) => paintHero(hero, Math.max(0, elapsed - 70 * i)));
        drawn = elapsed;
      }
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      last = null;
      if (reduced.matches) {
        elapsed = 2300;
        actors.forEach(hero => paintHero(hero, hero.spec[1]));
      } else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const stop = this.stop = () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
      cancelAnimationFrame(frame);
      this.stop = null;
    };
    // Reveal the team together, with every sheet decoded and its first
    // pose already drawn. Leave static backgrounds if decoding fails.
    Promise.all(actors.map(hero => hero.sheet.decode().catch(() => null))).then(() => {
      if (this.stop !== stop) return;
      if (actors.some(hero => !hero.sheet.naturalWidth)) return;
      actors.forEach(hero => paintHero(hero, reduced.matches ? hero.spec[1] : 0));
      this.replaceChildren(...actors.map(hero => hero.canvas));
      reduced.addEventListener('change', sync);
      document.addEventListener('visibilitychange', sync);
      observer.observe(this);
    });
  }
  disconnectedCallback() { this.stop?.(); }
});

function squad() {
  return `<chain-squad class="squad" aria-hidden="true">
    ${cast.map(([id]) => `<i style="background-image:url('./media/art/${id}.webp')"></i>`).join('')}
  </chain-squad>`;
}

const walls = `<i class="rear"></i><i class="rim north"></i><i class="rim east"></i><i class="rim south"></i><i class="rim west"></i>`;

export function frame(art, icon) {
  return `<i class="solid">
    ${walls}
    <i class="inset">${art}</i>
    <i class="glass"></i>
    <i class="mount"></i>
    <i class="mark">${icon}</i>
  </i>`;
}

export function scenery(slug) {
  // Static geometry is painted once. Instances only move and rotate.
  const prop = slug === 'chainslam'
    ? repeat(3, i => `<i class="links-art link-${i}"></i>`)
    : slug === 'geode-stall'
      ? '<i class="nodules"></i>' + repeat(3, i => `<i class="cut-stone rock-${i}"></i>`)
      : '';
  const mural = slug === 'pool-out'
    ? repeat(9, () => '<img src="./media/art/judges.webp" width="1536" height="1440" decoding="async" alt="">') : '';
  return `<div class="scenery" aria-hidden="true">
      <div class="wall">${mural}</div>${prop}
      <div class="motes">${repeat(22, i => `<i style="left:${(i*67+11)%100}%;top:${(i*31+17)%100}%;--i:${i}"></i>`)}</div>
    </div>`;
}

export function emblem(slug) {
  const make = { 'pool-out': judges, 'geode-stall': minerals, chainslam: squad };
  return `<div class="emblem">${make[slug]()}</div>`;
}
