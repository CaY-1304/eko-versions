// Fin de la page : la fenêtre du DMG, déjà sur la page. Glisser Eko dans Applications lance le téléchargement.
// Marche aussi quand la personne a demandé à réduire les mouvements ; seule la démonstration (le faux curseur) est alors coupée.
(() => {
  const box = document.querySelector('.dmg-cta');
  if (!box) return;
  const $ = (s) => box.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Le fond du DMG, dessiné comme dans empaquetage/dmg/fond.html : jour à gauche, nuit à droite, en gros pixels ---
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const cv = $('[data-dmg]'), g = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const dot = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / (W - 1), t = Math.min(1, Math.max(0, (u - .18) / .64)), night = t * t * (3 - 2 * t);
    dot(x, y, night * 16 > BAYER[y % 4][x % 4] + .5 ? '#4A5EF0' : '#5A6EF4');
  }
  const disc = (cx, cy, r, col, cut) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (Math.hypot(x + .5 - cx, y + .5 - cy) <= r && !(cut && cut(x, y))) dot(x, y, col);
    }
  };
  disc(9, 6, 6.5, '#FE6948');                                                                  // le soleil
  disc(W - 12, 9, 4.6, '#E9ECFF', (x, y) => Math.hypot(x + .5 - (W - 10.2), y + .5 - 7.6) <= 3.9); // la lune
  [[96, 4], [104, 13], [112, 6], [121, 16], [131, 3], [126, 10], [138, 19], [146, 13], [117, 22], [101, 20], [143, 4]].forEach(([x, y]) => dot(x, y, '#C7CFFF'));
  // La flèche, d'une icône à l'autre (mêmes mesures que la fenêtre du DMG : 4 points par pixel)
  const ax = (v) => Math.round((v - 24) / 4), ay = Math.round((166 - 24) / 4);
  for (let x = ax(276); x <= ax(384) - 3; x++) { dot(x, ay, '#FFFFFF'); dot(x, ay - 1, '#FFFFFF'); }
  for (let i = 0; i < 5; i++) { const x = ax(384) - 3 + i; for (let y = ay - 1 - (4 - i); y <= ay + (4 - i); y++) dot(x, y, '#FFFFFF'); }

  const body = $('.finder-body'), icon = $('[data-drag]'), drop = $('[data-drop]'), sheet = $('[data-sheet]'), cur = $('[data-cursor]');
  const title = $('.dmg-stage p'), dl = $('[data-dl]');
  const img = icon.querySelector('img'), folder = drop.querySelector('svg');
  const TITLE = title.textContent;
  let busy = false, skipClick = false;
  const overDrop = (x, y) => { const r = folder.getBoundingClientRect(); return x > r.left - 10 && x < r.right + 10 && y > r.top - 10 && y < r.bottom + 30; };

  // Eko est arrivé dans Applications : le téléchargement part tout de suite (encore dans le geste de la personne,
  // sinon Safari peut demander s'il faut l'autoriser), puis le dossier avale l'icône et la fenêtre de copie passe
  const landed = () => {
    busy = true;
    dl.click();
    drop.classList.remove('over');
    drop.classList.add('gulp');
    sheet.classList.add('on');
    setTimeout(() => {
      sheet.classList.remove('on');
      drop.classList.remove('gulp');
      // Dans la langue de la page (index.html en français, en/index.html en anglais)
      title.textContent = title.dataset.done || (document.documentElement.lang === 'en' ? 'Here it comes: Eko is landing in your Downloads.' : 'C\'est parti : Eko.dmg arrive dans tes Téléchargements.');
    }, 1500);
    setTimeout(() => { title.textContent = TITLE; busy = false; }, 8000);
  };

  // Une copie de l'icône suit la souris (l'original reste, estompé, comme dans le Finder)
  const ghostAt = (x, y, gh) => { gh.style.left = (x - gh.dx) + 'px'; gh.style.top = (y - gh.dy) + 'px'; };
  const makeGhost = (x, y) => {
    const r = img.getBoundingClientRect(), gh = img.cloneNode();
    gh.className = 'dmg-ghost';
    gh.style.width = r.width + 'px';
    gh.dx = x - r.left; gh.dy = y - r.top;
    document.body.append(gh);
    ghostAt(x, y, gh);
    return gh;
  };
  // La copie va se poser (dans le dossier, ou revient à sa place), puis disparaît
  const flyGhost = (gh, r, scale, then) => {
    gh.style.transition = 'left .4s var(--out), top .4s var(--out), width .4s var(--out), opacity .4s';
    requestAnimationFrame(() => {
      gh.style.left = (r.left + r.width * (1 - scale) / 2) + 'px';
      gh.style.top = (r.top + r.height * (1 - scale) / 2) + 'px';
      gh.style.width = r.width * scale + 'px';
      if (scale < 1) gh.style.opacity = 0;
    });
    setTimeout(() => { gh.remove(); if (then) then(); }, 420);
  };

  icon.addEventListener('pointerdown', (e) => {
    if (busy || e.button !== 0) return;
    stopDemo(true);
    e.preventDefault();
    icon.setPointerCapture(e.pointerId);
    const sx = e.clientX, sy = e.clientY;
    let gh = null;
    const move = (ev) => {
      if (!gh && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      if (!gh) { gh = makeGhost(sx, sy); icon.classList.add('lifted'); }
      ghostAt(ev.clientX, ev.clientY, gh);
      drop.classList.toggle('over', overDrop(ev.clientX, ev.clientY));
    };
    const up = (ev) => {
      icon.removeEventListener('pointermove', move);
      icon.removeEventListener('pointerup', up);
      icon.removeEventListener('pointercancel', up);
      if (!gh) return; // un simple clic : traité par « click »
      skipClick = true;
      const back = () => icon.classList.remove('lifted');
      if (ev.type === 'pointerup' && overDrop(ev.clientX, ev.clientY)) { flyGhost(gh, folder.getBoundingClientRect(), .35, back); landed(); }
      else { drop.classList.remove('over'); flyGhost(gh, img.getBoundingClientRect(), 1, back); }
    };
    icon.addEventListener('pointermove', move);
    icon.addEventListener('pointerup', up);
    icon.addEventListener('pointercancel', up);
  });

  // Un clic, Entrée ou Espace sur l'icône : le téléchargement part, et Eko file tout seul dans Applications
  icon.addEventListener('click', () => {
    if (skipClick) { skipClick = false; return; }
    if (busy) return;
    stopDemo(true);
    landed();
    if (calm) return;
    const gh = img.cloneNode(), r = img.getBoundingClientRect(), f = folder.getBoundingClientRect();
    gh.className = 'dmg-ghost';
    Object.assign(gh.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px' });
    document.body.append(gh);
    gh.style.transition = 'left .7s cubic-bezier(.45,0,.2,1), top .7s cubic-bezier(.45,0,.2,1)';
    requestAnimationFrame(() => { gh.style.left = f.left + 'px'; gh.style.top = f.top + 'px'; });
    setTimeout(() => flyGhost(gh, f, .35), 720);
  });

  // --- La démonstration : un faux curseur prend Eko et le glisse dans Applications, en boucle, tant qu'on n'a pas essayé ---
  const demoGhost = img.cloneNode();
  demoGhost.className = 'demo-ghost';
  body.append(demoGhost);
  let demoT = [], demoOn = false, tried = false;
  const at = (el, x, y) => { el.style.left = x + '%'; el.style.top = y + '%'; };
  const EKO = [27.27, 52.5], APPS = [72.73, 52.5]; // centres des icônes, en % de la fenêtre (mêmes nombres que la feuille de style)
  const later = (ms, fn) => demoT.push(setTimeout(fn, ms));
  const demo = () => {
    if (!demoOn || busy) return;
    cur.style.transition = 'none';
    cur.classList.remove('on', 'press', 'carry');
    at(cur, 46, 96);
    later(60, () => { cur.style.transition = ''; cur.classList.add('on'); at(cur, EKO[0] + 1, EKO[1] + 2); });
    later(1000, () => { cur.classList.add('press'); demoGhost.style.transition = 'none'; at(demoGhost, EKO[0] + 1, EKO[1] + 2); demoGhost.classList.remove('in'); });
    later(1160, () => { demoGhost.style.transition = ''; demoGhost.classList.add('on'); icon.classList.add('lifted'); cur.classList.add('carry'); at(cur, APPS[0] + 1, APPS[1] + 2); at(demoGhost, APPS[0] + 1, APPS[1] + 2); });
    later(1900, () => drop.classList.add('over'));
    later(2350, () => { cur.classList.remove('press', 'carry'); demoGhost.classList.add('in'); drop.classList.remove('over'); drop.classList.add('gulp'); icon.classList.remove('lifted'); });
    later(2900, () => { drop.classList.remove('gulp'); demoGhost.classList.remove('on'); at(cur, 88, 92); cur.classList.remove('on'); });
    later(5200, demo);
  };
  function stopDemo(forGood) {
    demoT.forEach(clearTimeout);
    demoT = [];
    demoOn = false;
    if (forGood) tried = true;
    cur.classList.remove('on', 'press', 'carry');
    demoGhost.classList.remove('on', 'in');
    if (!busy) { icon.classList.remove('lifted'); drop.classList.remove('over', 'gulp'); }
  }
  const finder = $('.finder');
  const startDemo = () => { if (!demoOn && !tried && !busy && !finder.matches(':hover')) { demoOn = true; demo(); } };
  if (!calm) {
    // Elle tourne quand la fenêtre est bien à l'écran ; la souris sur la fenêtre la met en pause
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? startDemo() : stopDemo(false))), { threshold: .6 }).observe(finder);
    finder.addEventListener('pointerenter', () => stopDemo(false));
    finder.addEventListener('pointerleave', () => setTimeout(() => { if (!finder.matches(':hover')) startDemo(); }, 2500));
  }
})();
