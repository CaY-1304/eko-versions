// Animations et interactions de la page d'accueil d'Eko.
// Rien ne se passe si la personne a demandé à réduire les mouvements (pas de classe « anim » sur <html>).
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('anim')) return;
  window.ekoAnim = true;
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const fine = matchMedia('(pointer: fine)').matches; // une vraie souris (pas un écran tactile)
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // La page existe en deux langues (index.html en français, en/index.html en anglais) : les textes que ce script
  // écrit lui-même prennent la langue de la page. L(« français », « anglais »).
  const EN = root.lang === 'en';
  const L = (fr, en) => (EN ? en : fr);

  // --- Titres : chaque mot dans sa propre boîte, pour les faire arriver un par un ---
  function splitWords(el) {
    let n = 0;
    for (const node of [...el.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const frag = document.createDocumentFragment();
      for (const part of node.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(part); continue; }
        const w = document.createElement('span');
        w.className = 'w';
        w.style.setProperty('--w', n++);
        w.textContent = part;
        frag.append(w);
      }
      node.replaceWith(frag);
    }
    el.classList.add('mots');
  }
  $$('h1, main h2').forEach(splitWords);

  // --- Petits titres en pixels : tapés lettre par lettre. Le texte entier reste lisible par les lecteurs d'écran. ---
  function prepareTyping(el) {
    const text = el.textContent;
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    const shown = document.createElement('span');
    shown.setAttribute('aria-hidden', 'true');
    const caret = document.createElement('i');
    caret.className = 'caret';
    shown.append(caret);
    const chars = [...text].map((c) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      shown.append(s);
      return s;
    });
    el.replaceChildren(sr, shown);
    el.classList.add('ready');
    el.play = () => {
      el.classList.add('typing');
      let k = 0;
      const timer = setInterval(() => {
        chars[k].classList.add('on');
        chars[k].after(caret); // le curseur suit la dernière lettre
        if (++k >= chars.length) { clearInterval(timer); el.classList.add('typed'); }
      }, 38);
    };
  }
  $$('.eyebrow').forEach(prepareTyping);

  // --- Le motif de pixels de 8 px (celui de l'accueil d'Eko), dessiné dans un canevas ---
  // Il se pose en se dissolvant depuis le haut, puis s'allume dans la couleur d'accent sous la souris.
  function pixelField(stage) {
    const canvas = document.createElement('canvas');
    canvas.className = 'pix-field';
    canvas.setAttribute('aria-hidden', 'true');
    stage.prepend(canvas);
    stage.classList.add('has-field');
    const ctx = canvas.getContext('2d');
    const CELL = 8;
    let W = 0, H = 0, cols = 0, rows = 0, dpr = 1, born, heat, introAt = 0, running = false, colors = ['#000', '#000'];

    function size() {
      const r = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL);
      heat = new Float32Array(cols * rows);
      born = new Float32Array(cols * rows);
      // Ordre d'apparition : d'abord en haut au milieu, puis vers les bords, avec un peu de hasard.
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const d = Math.hypot((x - cols / 2) / cols, y / rows * 1.6);
        born[y * cols + x] = clamp(d * .75 + Math.random() * .35, 0, 1);
      }
      kick();
    }
    function readColors() {
      const cs = getComputedStyle(stage);
      colors = [cs.getPropertyValue('--pix').trim() || '#D6DBFF', cs.getPropertyValue('--pix-hot').trim() || '#2746FC'];
    }
    function frame(now) {
      const intro = introAt ? clamp((now - introAt) / 1500, 0, 1) : 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // Le motif, qui s'efface vers le bas (comme dans style.css)
      const fadeH = H * .46;
      ctx.fillStyle = colors[0];
      for (let y = 0; y < rows && y * CELL < fadeH; y++) {
        ctx.globalAlpha = (1 - (y * CELL) / fadeH) * .7;
        for (let x = (y + 1) % 2; x < cols; x += 2) if (born[y * cols + x] <= intro) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
      // Les pixels allumés par la souris, qui s'éteignent peu à peu
      ctx.fillStyle = colors[1];
      let warm = false;
      for (let i = 0; i < heat.length; i++) {
        const h = heat[i];
        if (h < .02) { heat[i] = 0; continue; }
        warm = true;
        ctx.globalAlpha = h * .8;
        ctx.fillRect((i % cols) * CELL, Math.floor(i / cols) * CELL, CELL, CELL);
        heat[i] = h * .93;
      }
      ctx.globalAlpha = 1;
      running = warm || (introAt && intro < 1);
      if (running) requestAnimationFrame(frame);
    }
    function kick() {
      if (running) return;
      running = true;
      readColors();
      requestAnimationFrame(frame);
    }
    // Allume les pixels du motif autour d'un point (rayon de 70 px)
    function warmAt(px, py) {
      const R = 70, x0 = Math.max(0, Math.floor((px - R) / CELL)), x1 = Math.min(cols - 1, Math.ceil((px + R) / CELL));
      const y0 = Math.max(0, Math.floor((py - R) / CELL)), y1 = Math.min(rows - 1, Math.ceil((py + R) / CELL));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if ((x + y) % 2 === 0) continue; // seulement les cases du motif
        const d = Math.hypot(x * CELL + 4 - px, y * CELL + 4 - py);
        if (d < R) { const i = y * cols + x; heat[i] = Math.max(heat[i], 1 - d / R); }
      }
      kick();
    }
    if (fine) stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      warmAt(e.clientX - r.left, e.clientY - r.top);
    });
    new ResizeObserver(size).observe(stage);
    return {
      start() { if (!introAt) { introAt = performance.now(); kick(); } },
      // Changement de thème : le motif se repose, dans ses nouvelles couleurs
      restart() { introAt = performance.now(); for (let i = 0; i < born.length; i++) born[i] = clamp(born[i] * .8 + Math.random() * .2, 0, 1); running = false; kick(); },
    };
  }
  $$('.stage, .dmg-cta').forEach((st) => { st.field = pixelField(st); });

  // --- Inclinaison vers la souris (scènes et fenêtres) ---
  function tilt(area, target, max) {
    if (!fine) return;
    area.addEventListener('pointermove', (e) => {
      const r = area.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      target.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
      target.style.setProperty('--rx', (-y * max * .7).toFixed(2) + 'deg');
    });
    area.addEventListener('pointerleave', () => { target.style.setProperty('--ry', '0deg'); target.style.setProperty('--rx', '0deg'); });
  }
  $$('.stage').forEach((st) => tilt(st, st, 5));
  $$('.window').forEach((w) => tilt(w, w, 4));

  // --- Cartes : la lumière suit la souris ---
  if (fine) $$('.points li, .grid li').forEach((li) => li.addEventListener('pointermove', (e) => {
    const r = li.getBoundingClientRect();
    li.style.setProperty('--mx', e.clientX - r.left + 'px');
    li.style.setProperty('--my', e.clientY - r.top + 'px');
  }));

  // --- Boutons de téléchargement : attirés par la souris ---
  $$('.ic').forEach((ic) => { if (/download\.svg/.test(ic.getAttribute('style') || '')) ic.classList.add('dl'); });
  if (fine) $$('.pill.big').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--tx', (((e.clientX - r.left) / r.width - .5) * 12).toFixed(1) + 'px');
      b.style.setProperty('--ty', (((e.clientY - r.top) / r.height - .5) * 10).toFixed(1) + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
  });

  // Chemin des icônes (celui de la page), pour celles que le script ajoute
  const iconBase = ((document.querySelector('.ic') || {}).getAttribute?.('style') || '').match(/url\((.*\/)[^/]+\.svg\)/);
  const icon = (name) => (iconBase ? `<i class="ic" style="--i: url(${iconBase[1]}${name}.svg)"></i>` : '');

  // --- Espaces : Pro (clair) en arrivant, puis Perso (sombre) en descendant, comme Eko le soir ---
  // La nuit s'étend en cercle depuis le bouton Perso. On peut aussi cliquer : le défilement ne décide plus,
  // jusqu'à ce que la section sorte de l'écran.
  const dark = document.querySelector('.dark');
  let syncSpace = () => {};
  if (dark) {
    const stage = dark.querySelector('.stage');
    const img = stage.querySelector('img');
    const proImg = img.cloneNode();
    proImg.src = img.src.replace('cartes-sombre', 'cartes-clair');
    proImg.alt = L('Les mêmes cartes vues depuis une scène de l\'espace Pro : le dock est clair.', 'The same cards seen from a scene in the Pro space: the dock is light.');
    proImg.classList.add('alt');
    img.after(proImg);
    const night = document.createElement('i');
    night.className = 'nuit';
    night.setAttribute('aria-hidden', 'true');
    dark.prepend(night);
    const sw = document.createElement('div');
    sw.className = 'switch';
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-label', L('Espace affiché', 'Space shown'));
    sw.innerHTML = `<button type="button" data-mode="pro">${icon('sun')}Pro</button><button type="button" data-mode="perso">${icon('moon')}${L('Perso', 'Personal')}</button><i class="knob" aria-hidden="true"></i>`;
    dark.querySelector('.intro').append(sw);
    const [proBtn, persoBtn] = sw.querySelectorAll('button');
    const knob = sw.querySelector('.knob');
    dark.classList.add('bascule');
    let perso = null, byHand = false;
    // Le cercle de nuit part du bouton Perso et va jusqu'au coin le plus loin de la section
    const placeCircle = () => {
      const r = dark.getBoundingClientRect(), b = persoBtn.getBoundingClientRect();
      const cx = b.left + b.width / 2 - r.left, cy = b.top + b.height / 2 - r.top;
      dark.style.setProperty('--cx', cx + 'px');
      dark.style.setProperty('--cy', cy + 'px');
      dark.style.setProperty('--cr', Math.hypot(Math.max(cx, r.width - cx), Math.max(cy, r.height - cy)) + 'px');
    };
    const placeKnob = () => {
      const on = perso ? persoBtn : proBtn;
      sw.style.setProperty('--kx', on.offsetLeft + 'px');
      sw.style.setProperty('--kw', on.offsetWidth + 'px');
    };
    const setSpace = (toPerso) => {
      if (toPerso === perso) return;
      const first = perso === null;
      perso = toPerso;
      placeCircle();
      dark.classList.toggle('perso', perso);
      proBtn.setAttribute('aria-pressed', String(!perso));
      persoBtn.setAttribute('aria-pressed', String(perso));
      img.setAttribute('aria-hidden', String(!perso));
      proImg.setAttribute('aria-hidden', String(perso));
      placeKnob();
      if (!first) setTimeout(() => stage.field.restart(), 160);
    };
    sw.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      byHand = true;
      setSpace(b === persoBtn);
    });
    // Au défilement : Perso quand le haut de la section est monté au tiers de l'écran, Pro en dessous de la moitié.
    syncSpace = (vh) => {
      const r = dark.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) { byHand = false; return; }
      if (byHand) return;
      if (r.top < vh * .3) setSpace(true);
      else if (r.top > vh * .5) setSpace(false);
    };
    setSpace(false);
    knob.style.transitionDuration = '0s';
    requestAnimationFrame(() => { placeKnob(); requestAnimationFrame(() => { knob.style.transitionDuration = ''; }); });
    new ResizeObserver(() => { placeKnob(); placeCircle(); }).observe(sw);
  }

  // --- Réglages : la fenêtre change vraiment de thème. Six photos d'Eko, une par thème. ---
  // On clique une carte de thème sur la photo ; en attendant, un curseur fait la démonstration tout seul.
  const settingsWin = document.querySelector('#reglages .window');
  if (settingsWin) {
    // id, nom, puis le fond et l'accent du thème (repris de apparence.js), pour les pastilles de couleur
    const THEMES = [['bascule-clair', L('Bascule clair', 'Bascule light'), '#E9ECFF', '#2746FC'], ['bascule-sombre', L('Bascule sombre', 'Bascule dark'), '#060A1C', '#8194FF'], ['papier', L('Papier', 'Paper'), '#F1ECE3', '#C2502E'], ['sauge', L('Sauge', 'Sage'), '#E6EEE8', '#2F7D4F'], ['graphite', 'Graphite', '#111113', '#F5A524'], ['encre', L('Encre', 'Ink'), '#000000', '#FE6948']];
    const first = settingsWin.querySelector('img');
    // Place des six cartes de thème dans la photo, mesurée dans Eko : fenêtre de 1680 × 1050 (la rangée est un peu plus haut
    // en anglais, où un texte tient sur une ligne). Les pages Windows gardent les photos d'avant l'habillage Verre, que leur
    // version n'a pas encore : fenêtre de 1440 × 900.
    const before = first.src.includes('/avant-verre/');
    const [CW, CH, CX, CY] = before ? [1440, 900, 468, 492] : [1680, 1050, 588, L(700, 665)];
    const CARDS = [[0, 0], [192, 0], [383, 0], [575, 0], [0, before ? 131 : 130], [192, before ? 131 : 130]].map(([x, y]) => [CX + x, CY + y]);
    const base = first.src.replace(/reglages-[a-z-]+\.webp$/, '');
    const shots = THEMES.map(([id, name], i) => {
      if (i === 0) { first.classList.add('on'); return first; }
      const im = first.cloneNode();
      im.src = `${base}reglages-${id}.webp`;
      im.alt = L(`Les réglages d'Eko avec le thème ${name}.`, `Eko's settings with the ${name} theme.`);
      im.loading = 'lazy';
      im.classList.remove('on');
      im.setAttribute('aria-hidden', 'true');
      settingsWin.append(im);
      return im;
    });
    const hits = THEMES.map(([, name], i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'th-hit';
      // Raccourci pour la souris : au clavier et pour les lecteurs d'écran, ce sont les pastilles dessous
      b.tabIndex = -1;
      b.setAttribute('aria-hidden', 'true');
      b.style.left = (CARDS[i][0] / CW * 100) + '%';
      b.style.top = (CARDS[i][1] / CH * 100) + '%';
      b.style.width = (182 / CW * 100) + '%';
      b.style.height = (120 / CH * 100) + '%';
      settingsWin.append(b);
      return b;
    });
    const cursor = document.createElement('i');
    cursor.className = 'fake-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M5 2.5v17.2l4.3-4.1 2.9 6.6 2.8-1.2-2.9-6.5h6z" fill="#fff" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    settingsWin.append(cursor);
    settingsWin.classList.add('themes-on');
    const hint = document.createElement('p');
    hint.className = 'try';
    hint.innerHTML = icon('hand-pointer') + L('Choisis un thème pour l\'essayer, dans la fenêtre ou dessous.', 'Pick a theme to try it, in the window or below.');
    settingsWin.parentElement.querySelector('.intro').append(hint);
    // Les pastilles de couleur, comme les coloris d'un Mac, et le nom du thème choisi
    const swatches = document.createElement('div');
    swatches.className = 'swatches';
    swatches.setAttribute('role', 'group');
    swatches.setAttribute('aria-label', L('Thèmes', 'Themes'));
    const dots = THEMES.map(([, name, g, a], i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'sw';
      d.style.setProperty('--g', g);
      d.style.setProperty('--a', a);
      d.setAttribute('aria-label', L(`Essayer le thème ${name}`, `Try the ${name} theme`));
      d.setAttribute('aria-pressed', String(i === 0));
      swatches.append(d);
      return d;
    });
    const swName = document.createElement('p');
    swName.className = 'sw-name';
    swName.setAttribute('aria-live', 'polite');
    swName.textContent = THEMES[0][1];
    settingsWin.after(swatches, swName);

    let current = 0, demo = true, timer = 0, visible = false, hovering = false;
    const setTheme = (i) => {
      current = i;
      shots.forEach((im, j) => { im.classList.toggle('on', i === j); im.setAttribute('aria-hidden', String(i !== j)); });
      dots.forEach((d, j) => d.setAttribute('aria-pressed', String(i === j)));
      swName.textContent = THEMES[i][1];
    };
    // La démonstration : le curseur va sur la carte suivante, clique, et la fenêtre change.
    const step = () => {
      clearTimeout(timer);
      if (!demo || !visible || hovering) { cursor.classList.remove('on'); return; }
      const next = (current + 1) % THEMES.length;
      const b = hits[next];
      cursor.classList.add('on');
      cursor.style.left = `calc(${b.style.left} + ${b.style.width} * .62)`;
      cursor.style.top = `calc(${b.style.top} + ${b.style.height} * .58)`;
      timer = setTimeout(() => {
        cursor.classList.add('press');
        setTimeout(() => cursor.classList.remove('press'), 180);
        setTheme(next);
        timer = setTimeout(step, 1900);
      }, 900);
    };
    const choose = (i) => { demo = false; clearTimeout(timer); cursor.classList.remove('on'); setTheme(i); };
    hits.forEach((b, i) => b.addEventListener('click', () => choose(i)));
    dots.forEach((d, i) => d.addEventListener('click', () => choose(i)));
    settingsWin.addEventListener('pointerenter', () => { hovering = true; cursor.classList.remove('on'); clearTimeout(timer); });
    settingsWin.addEventListener('pointerleave', () => { hovering = false; if (demo) timer = setTimeout(step, 600); });
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      clearTimeout(timer);
      if (visible && demo) timer = setTimeout(step, 1200); else cursor.classList.remove('on');
    }, { threshold: .55 }).observe(settingsWin);
  }

  // --- Le Mac des scènes : l'écran s'allume quand il arrive ---
  $$('.mac').forEach((mac) => { mac.on = () => mac.classList.add('lit'); });

  // --- Scènes : le point au milieu de l'écran décide de ce que montre l'écran du Mac ---
  // 0 : l'heure (à 19:00, Eko bascule dans Détente) · 1 : Cmd+K et les cartes · 2 : le dock qui se cache et ressort
  const seqVisual = document.querySelector('.seq-visual');
  let syncSeq = () => {};
  if (seqVisual) {
    const screen = seqVisual.querySelector('.eko');
    const steps = $$('.seq-steps li');
    const q = (sel) => screen.querySelector(sel);
    const pill = q('.eko-name b'), pillSub = q('.eko-name small'), clock = q('.eko-clock b'), next = q('.eko-clock small');
    const tiles = $$('.eko-tiles i', screen), cur = q('.eko-cursor');
    const LOGOS = new URL('.', tiles[0].querySelector('img').src).href;
    const SCENES = {
      day: { name: L('Création', 'Create'), sub: L('Scène · Pro', 'Scene · Pro'), time: '18:59', apps: ['figma', 'notion', 'dribbble'] },
      night: { name: L('Détente', 'Downtime'), sub: L('Scène · Perso', 'Scene · Personal'), time: '19:00', apps: ['youtube', 'wikipedia', 'spotify'] },
    };
    const scene = (which) => {
      const sc = SCENES[which];
      screen.classList.toggle('night', which === 'night');
      pill.textContent = sc.name;
      pillSub.textContent = sc.sub;
      clock.textContent = sc.time;
      // Les logos des apps de la scène, sur les tuiles du dock (le premier est l'app à l'écran)
      tiles.forEach((t, i) => { t.querySelector('img').src = LOGOS + sc.apps[i] + '.svg'; });
    };
    let step = -1, timers = [], inView = false;
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const stop = () => { timers.forEach(clearTimeout); timers = []; };
    // La petite histoire de chaque point, rejouée en boucle tant qu'il est allumé
    const play = () => {
      stop();
      scene('day');
      screen.classList.remove('dock-away');
      cur.classList.remove('on');
      if (!inView) return;
      if (step === 0) {
        later(1800, () => { clock.textContent = '19:00'; });
        later(2500, () => scene('night'));
        later(6200, play);
      } else if (step === 2) {
        // La souris au milieu, le dock rentre ; la souris touche le bas, le dock ressort
        cur.style.left = '46%'; cur.style.top = '42%';
        later(700, () => { screen.classList.add('dock-away'); cur.classList.add('on'); });
        later(1700, () => { cur.style.left = '52%'; cur.style.top = '96%'; });
        later(2500, () => screen.classList.remove('dock-away'));
        later(4300, () => { cur.style.left = '46%'; cur.style.top = '42%'; });
        later(5200, play);
      }
    };
    const setStep = (n) => {
      if (n === step) return;
      step = n;
      seqVisual.dataset.step = n;
      steps.forEach((li, i) => li.classList.toggle('on', i === n));
      play();
    };
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; play(); }, { threshold: .4 }).observe(seqVisual);
    const narrow = matchMedia('(max-width: 980px)');
    // Le point allumé : celui qui passe au milieu de la place libre (sous le Mac sur téléphone)
    syncSeq = (vh) => {
      const vr = seqVisual.getBoundingClientRect();
      const ref = narrow.matches ? vr.bottom + (vh - vr.bottom) / 2 : vh / 2;
      let best = 0, bestD = Infinity;
      steps.forEach((li, i) => {
        const r = li.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - ref);
        if (d < bestD) { bestD = d; best = i; }
      });
      setStep(best);
    };
    setStep(0);
  }

  // --- Fonctions : les grands chiffres défilent jusqu'à leur valeur, comme l'heure d'Eko ---
  $$('.stats li').forEach((li) => {
    const b = li.querySelector('[data-to]');
    if (!b) return;
    const to = +b.dataset.to, from = +(b.dataset.from || 0);
    b.textContent = from;
    li.count = () => {
      const t0 = performance.now(), D = 1300;
      const tick = (now) => {
        const p = clamp((now - t0) / D, 0, 1), e = 1 - Math.pow(1 - p, 3);
        b.textContent = Math.round(from + (to - from) * e);
        if (p < 1) requestAnimationFrame(tick);
      };
      setTimeout(() => requestAnimationFrame(tick), 250);
    };
  });

  // --- Ouverture : la grande fenêtre grandit avec le défilement, jusqu'à toute la largeur ---
  const grow = document.querySelector('.grow');
  let syncGrow = () => {};
  if (grow) {
    const win = grow.querySelector('.grow-win');
    syncGrow = (vh) => {
      const vw = grow.offsetWidth || innerWidth, full = win.offsetWidth || vw, wide = vw > 980;
      const start = Math.min(1, Math.min(1180, vw - 48) * (wide ? .92 : 1) / full); // largeur de départ
      const docTop = grow.getBoundingClientRect().top + scrollY;
      const end = Math.max(1, docTop - 72); // pleine largeur quand la fenêtre arrive sous le bandeau
      const g = clamp(scrollY / end, 0, 1);
      const e = g * g * (3 - 2 * g); // départ et arrivée en douceur
      const s = start + (1 - start) * e;
      win.style.setProperty('--s', s.toFixed(4));
      // Coins arrondis : 20 px au départ, 16 px à l'arrivée (0 sur téléphone, où elle touche les bords)
      win.style.setProperty('--r', ((20 - e * (wide ? 4 : 20)) / s).toFixed(2) + 'px');
    };
  }

  // --- Sommaire flottant : après l'ouverture, il suit la lecture ; il se retire devant le dernier bouton ---
  const TOC = [['#scenes', L('Scènes', 'Scenes')], ['#espaces', L('Espaces', 'Spaces')], ['#arc', 'Arc'], ['#accueil', L('Accueil', 'Home')], ['#tout', L('Fonctions', 'Features')], ['#habillage', L('Habillage', 'Look')], ['#reglages', L('Réglages', 'Settings')]].filter(([h]) => document.querySelector(h));
  const dlHref = (document.querySelector('[data-dl]') || {}).href || '#installer';
  const toc = document.createElement('nav');
  toc.className = 'toc';
  toc.setAttribute('aria-label', L('Sommaire', 'Contents'));
  toc.innerHTML = `<div class="toc-in"><i class="toc-knob" aria-hidden="true"></i>${TOC.map(([h, n]) => `<a href="${h}">${n}</a>`).join('')}<a class="pill small" href="${dlHref}" data-dl>${icon('download')}${L('Télécharger', 'Download')}</a></div>`;
  document.body.append(toc);
  const tocIn = toc.querySelector('.toc-in'), tocKnob = toc.querySelector('.toc-knob');
  const tocLinks = $$('a:not(.pill)', toc).map((a) => [a, document.querySelector(a.getAttribute('href'))]).filter(([, s]) => s);
  const heroEl = document.querySelector('.hero'), endCta = document.querySelector('.dmg-cta'), foot = document.querySelector('footer');
  let tocHere = null;
  function syncToc(vh) {
    const inView = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.top < vh && r.bottom > 0; };
    const show = heroEl.getBoundingClientRect().bottom < vh * .4 && !inView(endCta) && !inView(foot);
    toc.classList.toggle('on', show);
    toc.inert = !show;
    let found = null;
    for (const [a, s] of tocLinks) { const r = s.getBoundingClientRect(); if (r.top <= vh * .5 && r.bottom > vh * .5) found = a; }
    if (found === tocHere) return;
    if (tocHere) tocHere.classList.remove('here');
    tocHere = found;
    if (!found) { tocKnob.classList.remove('on'); return; }
    found.classList.add('here');
    tocKnob.style.setProperty('--kx', found.offsetLeft + 'px');
    tocKnob.style.setProperty('--kw', found.offsetWidth + 'px');
    tocKnob.classList.add('on');
    // Sur téléphone, le sommaire défile pour garder la section en cours en vue
    if (tocIn.scrollWidth > tocIn.clientWidth) tocIn.scrollTo({ left: found.offsetLeft - (tocIn.clientWidth - found.offsetWidth) / 2, behavior: 'smooth' });
  }

  // --- Apparition au défilement ---
  function show(el) {
    el.classList.add('seen');
    if (el.play) el.play();
    if (el.field) setTimeout(() => el.field.start(), 350);
    if (el.on) setTimeout(el.on, 500);
    if (el.count) el.count();
  }
  // Les éléments d'une même liste arrivent en vague
  $$('.points, .grid, .steps, .stats').forEach((list) => [...list.children].forEach((li, i) => li.style.setProperty('--d', i * 80 + 'ms')));
  $$('.faq details').forEach((d, i) => d.style.setProperty('--d', i * 60 + 'ms'));
  $$('.intro > p:not(.eyebrow)').forEach((p) => p.style.setProperty('--d', '280ms'));
  $$('.intro .switch, .intro .try').forEach((s) => s.style.setProperty('--d', '420ms'));
  $$('.dmg-cta .sub').forEach((el) => el.style.setProperty('--d', '250ms'));
  $$('.dmg-cta .finder').forEach((el) => el.style.setProperty('--d', '350ms'));
  $$('.dmg-cta .cta').forEach((el) => el.style.setProperty('--d', '450ms'));
  $$('.dmg-cta .meta').forEach((el) => el.style.setProperty('--d', '550ms'));
  const watched = $$('main .eyebrow, main h2, .intro > p:not(.eyebrow), .points li, .grid li, .steps li, .stats li, .dock-shot, .window, .dark .stage, .faq details, .switch, .try, .swatches, .sw-name, .dmg-cta, .mac, .dmg-cta .sub, .dmg-cta .finder, .dmg-cta .cta, .dmg-cta .meta')
    .filter((el) => !el.closest('.hero'));
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    show(e.target);
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  watched.forEach((el) => io.observe(el));

  // L'ouverture, au chargement : petit titre, titre mot à mot, texte, bouton, puis la scène
  const hero = document.querySelector('.hero');
  const opening = [['.hero-icon', 0], ['.eyebrow', 200], ['h1', 380], ['.lead', 820], ['.cta', 940], ['.meta', 1020], ['.grow-win', 1100]];
  requestAnimationFrame(() => opening.forEach(([sel, t]) => { const el = hero.querySelector(sel); if (el) setTimeout(() => show(el), t); }));

  // --- Au défilement : barre d'avancement, section en cours dans le menu, bascule Pro / Perso ---
  const top = document.querySelector('.top');
  const bar = document.createElement('i');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  top.append(bar);
  const nav = top.querySelector('nav');
  const spy = document.createElement('i');
  spy.className = 'spy';
  spy.setAttribute('aria-hidden', 'true');
  nav.prepend(spy);
  const links = $$('a[href^="#"]', nav).map((a) => [a, document.querySelector(a.getAttribute('href'))]).filter(([, s]) => s);
  let here = null, ticking = false;

  function onScroll() {
    ticking = false;
    const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    top.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
    top.classList.toggle('scrolled', scrollY > 8);
    // Section en cours : celle qui passe au milieu de l'écran
    let found = null;
    for (const [a, s] of links) { const r = s.getBoundingClientRect(); if (r.top <= vh * .45 && r.bottom > vh * .45) found = a; }
    if (found !== here) {
      if (here) here.classList.remove('here');
      here = found;
      if (here && here.offsetWidth) {
        here.classList.add('here');
        spy.style.setProperty('--sx', here.offsetLeft - 14 + 'px');
        spy.style.setProperty('--sw', here.offsetWidth + 28 + 'px');
        spy.classList.add('on');
      } else spy.classList.remove('on');
    }
    syncSpace(vh);
    syncGrow(vh);
    syncSeq(vh);
    syncToc(vh);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
})();
