const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = n => Math.max(-1, Math.min(1, n));

// A spring follows the pointer on the unmoving button. Its child is the solid,
// so the object cannot chase its own changing hit box. Sleep when settled.
const moving = new Map();
let frameId;
function aim(el, event) {
  const box = el.getBoundingClientRect();
  const state = moving.get(el) || { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  state.toX = event ? clamp(2 * (event.clientX - box.left) / box.width - 1) : 0;
  state.toY = event ? clamp(2 * (event.clientY - box.top) / box.height - 1) : 0;
  state.toZ = event ? 1 : 0;
  moving.set(el, state);
  if (!frameId) frameId = requestAnimationFrame(tick);
}

function tick(now) {
  frameId = 0;
  for (const [el, s] of moving) {
    if (!el.isConnected || reduced.matches) {
      for (const prop of ['--pitch','--yaw','--light-x','--light-y','--lift']) el.style.removeProperty(prop);
      moving.delete(el);
      continue;
    }
    const dt = Math.min(.032, (now - (s.last || now - 16)) / 1000);
    s.last = now;
    let active = false;
    for (const k of ['x','y','z']) {
      const diff = s['to' + k.toUpperCase()] - s[k];
      const v = 'v' + k;
      s[v] += (diff * 355 - s[v] * 30) * dt;
      s[k] += s[v] * dt;
      if (Math.abs(s[v]) + Math.abs(diff) > .002) active = true;
    }
    const angle = +el.dataset.lift;
    el.style.setProperty('--pitch', (-s.y * angle).toFixed(2) + 'deg');
    el.style.setProperty('--yaw', (s.x * angle).toFixed(2) + 'deg');
    el.style.setProperty('--light-x', (50 + s.x * 47).toFixed(2) + '%');
    el.style.setProperty('--light-y', (50 + s.y * 47).toFixed(2) + '%');
    el.style.setProperty('--lift', s.z.toFixed(3));
    if (!active) {
      s.last = 0;
      if (!s.toZ) moving.delete(el);
    } else if (!frameId) frameId = requestAnimationFrame(tick);
  }
}

let lastPointer;
function aimAtPointer(event) {
  if (reduced.matches || event.pointerType === 'touch') return;
  lastPointer = { clientX: event.clientX, clientY: event.clientY };
  const el = event.target.closest('[data-lift]');
  if (el) aim(el, event);
}
document.addEventListener('pointermove', aimAtPointer, { passive: true });
document.addEventListener('pointerover', aimAtPointer, { passive: true });
document.addEventListener('pointerout', e => {
  const el = e.target.closest('[data-lift]');
  if (el && moving.has(el) && !el.contains(e.relatedTarget)) aim(el, null);
});
function clearTilt() {
  for (const el of moving.keys()) aim(el, null);
}
window.addEventListener('blur', clearTilt);
reduced.addEventListener('change', clearTilt);

// Map the actual clicked cover to the destination poster. Back navigation uses
// the same pair in reverse. The header stays put during scene changes.
const root = document.documentElement;
const app = document.getElementById('app');
let clicked, transition, revision = 0;
document.addEventListener('click', event => {
  const a = event.target.closest('a');
  clicked = null;
  if (!a || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
  if (a.hash.startsWith('#/member/')) {
    const source = a.closest('.player')?.querySelector('.player-media') || a.querySelector('.avatar') || a;
    clicked = { hash: a.hash, source };
  } else if (a.hash.startsWith('#/project/')) {
    const source = a.matches('.slide-name') ? app.querySelector('.scenes') : a;
    clicked = { hash: a.hash, source };
  }
}, true);

function shown(el) {
  if (!el?.isConnected) return false;
  const rect = el.getBoundingClientRect();
  return rect.width && rect.bottom > 0 && rect.top < innerHeight;
}

function sourceParts(chosen, portrait) {
  const named = new Map();
  function part(el, name) {
    if (!shown(el) || [...named.keys()].some(n => n.contains(el) || el.contains(n))) return;
    named.set(el, name);
  }
  part(chosen, portrait ? 'portrait' : 'portal');
  if (portrait) {
    part(app.querySelector('.studio-intro'), 'wing-left');
    part(app.querySelector('.profile-bio, .project-body'), 'wing-right');
    app.querySelectorAll('.grid-team .player').forEach((el, i) => part(el, 'piece-' + i));
  } else {
    part(app.querySelector('.identity, .game-copy, .profile-photo'), 'wing-left');
    part(app.querySelector('.slides, .poster, .profile-bio'), 'wing-right');
    app.querySelectorAll('.game-tile, .stills button').forEach((el, i) => part(el, 'piece-' + i));
  }
  // Read every rectangle first to avoid a style recalculation per piece.
  for (const [el, name] of named) el.style.viewTransitionName = name;
  return [...named.keys()];
}

export function changeScene(render) {
  const before = app.querySelector('[data-world], .profile[data-profile]');
  const wasPerson = before?.dataset.profile;
  const wasGame = before?.dataset.world;
  const member = location.hash.startsWith('#/member/');
  const entering = member || location.hash.startsWith('#/project/');
  const portrait = member || (!entering && wasPerson);
  const origin = clicked?.hash === location.hash ? clicked.source : before?.querySelector('.poster,.banner,.profile-photo');
  clicked = null;
  const id = ++revision;
  for (const el of moving.keys()) if (app.contains(el)) moving.delete(el);
  if (transition) {
    transition.skipTransition();
    transition = null;
    delete root.dataset.changing;
    app.querySelectorAll('[style*="view-transition-name"]').forEach(el => el.style.removeProperty('view-transition-name'));
  }
  if ((!before && !entering) || reduced.matches || document.hidden || !document.startViewTransition) {
    render();
    if (!reduced.matches && (before || entering)) {
      app.querySelector('.focus-game,.archive-game,.profile,.showcase')?.animate([
        { opacity: 0, transform: 'translateY(25px)' }, { opacity: 1, transform: 'none' }
      ], { duration: 440, easing: 'ease-out' });
    }
    return;
  }
  const pos = shown(origin) && origin.getBoundingClientRect();
  root.style.setProperty('--from-x', pos ? pos.x + pos.width / 2 + 'px' : '50%');
  root.style.setProperty('--from-y', pos ? pos.y + pos.height / 2 + 'px' : '50%');
  root.dataset.changing = entering ? 'enter' : 'leave';
  const old = sourceParts(origin, portrait);
  let destination;
  const next = document.startViewTransition(() => {
    old.forEach(el => el.style.removeProperty('view-transition-name'));
    if (revision !== id) return;
    render();
    if (entering) {
      destination = app.querySelector(member ? '.profile-photo' : '.poster,.banner');
    } else if (wasPerson) {
      const match = [...app.querySelectorAll('.player-link')].find(a => a.hash === '#/member/' + wasPerson);
      destination = match?.closest('.player')?.querySelector('.player-media');
    } else {
      destination = [...app.querySelectorAll('.game-tile,.card')].find(a => a.hash === '#/project/' + wasGame);
    }
    if (shown(destination)) destination.style.viewTransitionName = portrait ? 'portrait' : 'portal';
  });
  transition = next;
  next.ready.catch(() => { /* An interrupted navigation skips its snapshots. */ });
  next.finished.finally(() => {
    if (id !== revision) return;
    destination?.style.removeProperty('view-transition-name');
    delete root.dataset.changing;
    transition = null;
    const over = app.querySelector('[data-lift]:hover');
    if (over && lastPointer) aim(over, lastPointer);
  });
}

// The full-size shot expands from the actual thumbnail. Read both rectangles
// after showModal() to account for the disappearance of the scrollbar.
export function flyShot(img, source, closing = false) {
  if (!shown(source) || reduced.matches) return;
  const from = source.getBoundingClientRect(), to = img.getBoundingClientRect();
  if (!to.width || !to.height) return;
  const x = from.x - to.x + (from.width - to.width) / 2;
  const y = from.y - to.y + (from.height - to.height) / 2;
  const tiny = { transform: `translate(${x}px,${y}px) scale(${from.width / to.width},${from.height / to.height})`, opacity: .56, borderRadius: '16px' };
  const full = { transform: 'none', opacity: 1, borderRadius: '5px' };
  return img.animate(closing ? [full,tiny] : [tiny,full], {
    duration: closing ? 230 : 420,
    easing: closing ? 'cubic-bezier(.42,0,.8,.42)' : 'cubic-bezier(.18,.8,.22,1)'
  });
}


export function revealShot(img, direction) {
  img.getAnimations().forEach(a => a.cancel());
  if (reduced.matches) return;
  const x = Math.sign(direction);
  img.animate([
    { opacity: .15, transform: `perspective(1200px) translateX(${x*40}px) rotateY(${x*5}deg) scale(.96)` },
    { opacity: 1, transform: 'none' }
  ], { duration: 330, easing: 'cubic-bezier(.16,.8,.25,1)' });
}

// The same framed image moves from the page into the player and back.
export function flyReel(screen, source, closing = false) {
  if (!shown(source) || reduced.matches) return;
  const from = (source.querySelector('.inset') || source).getBoundingClientRect();
  const to = screen.getBoundingClientRect();
  if (!to.width || !to.height) return;
  const dx = from.left - to.left + (from.width - to.width) / 2;
  const dy = from.top - to.top + (from.height - to.height) / 2;
  const card = {
    transform: `translate3d(${dx}px,${dy}px,0) scale(${from.width / to.width},${from.height / to.height})`,
    borderRadius: '16px'
  };
  const full = { transform: 'none', borderRadius: '5px' };
  const lift = {
    transform: `translate3d(${dx * .18}px,${dy * .2 - 9}px,0) perspective(2200px) rotateY(${dx < 0 ? 2 : -2}deg) scale(.93)`,
    borderRadius: '10px', offset: .56
  };
  return screen.animate(closing ? [full,card] : [card,lift,full], {
    duration: closing ? 350 : 540, fill: 'both',
    easing: closing ? 'cubic-bezier(.45,.04,.62,.97)' : 'cubic-bezier(.22,.62,.28,1)'
  });
}
