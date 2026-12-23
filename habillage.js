// Section « Habillage » : la même fenêtre d'Eko avec chaque habillage (Bascule, Verre) et chaque barre (en haut, sur le
// côté, dock). Deux rangées de boutons choisissent la photo (images/habillage-<habillage>-<barre>.webp).
// Marche aussi quand la personne a demandé à réduire les mouvements : seule la démonstration, qui change la fenêtre toute
// seule, est alors coupée. Sans ce script, la page montre une seule photo (Verre, barre du haut).
(() => {
  const section = document.getElementById('habillage');
  if (!section) return;
  const EN = document.documentElement.lang === 'en', L = (fr, en) => (EN ? en : fr);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desk = section.querySelector('.desk'), first = desk.querySelector('img');
  const base = first.src.replace(/habillage-[a-z-]+\.webp$/, '');
  const LOOKS = [['bascule', 'Bascule'], ['verre', L('Verre', 'Glass')]];
  const BARS = [['haut', L('Barre du haut', 'Top bar')], ['cote', L('Barre latérale', 'Sidebar')], ['dock', 'Dock']];
  let look = 'verre', bar = 'haut', demo = !calm, timer = 0, visible = false, pause = false;

  // Une photo par choix, chargée la première fois qu'on en a besoin, puis gardée
  const shots = { 'verre-haut': first };
  const nameOf = () => L(`Eko en ${LOOKS.find(([k]) => k === look)[1]}, ${BARS.find(([k]) => k === bar)[1].toLowerCase()} : Figma à gauche, Notion à droite.`,
    `Eko in ${LOOKS.find(([k]) => k === look)[1]}, ${BARS.find(([k]) => k === bar)[1].toLowerCase()}: Figma on the left, Notion on the right.`);
  const shot = (id) => {
    if (!shots[id]) {
      const im = shots[id] = first.cloneNode();
      im.className = '';
      im.loading = 'eager';
      im.alt = '';
      im.src = `${base}habillage-${id}.webp`;
      desk.append(im);
    }
    return shots[id];
  };
  const show = async () => {
    const id = look + '-' + bar, im = shot(id);
    groups.forEach(({ buttons, current }) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === current()))));
    placeKnobs();
    try { await im.decode(); } catch {}
    if (id !== look + '-' + bar) return;   // un autre choix est arrivé pendant le chargement
    Object.values(shots).forEach((o) => { o.classList.toggle('on', o === im); o.alt = o === im ? nameOf() : ''; });
  };

  // Les deux rangées de boutons
  const row = document.createElement('div');
  row.className = 'picks';
  const group = (label, list, current, pick) => {
    const g = document.createElement('div');
    g.className = 'pick';
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', label);
    const knob = document.createElement('i');
    knob.setAttribute('aria-hidden', 'true');
    g.append(knob);
    const buttons = list.map(([id, name]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.id = id;
      b.textContent = name;
      b.addEventListener('click', () => { demo = false; clearTimeout(timer); pick(id); show(); });
      g.append(b);
      return b;
    });
    row.append(g);
    return { g, buttons, current };
  };
  const groups = [group(L('Habillage', 'Look'), LOOKS, () => look, (id) => { look = id; }), group(L('Barre', 'Bar'), BARS, () => bar, (id) => { bar = id; })];
  const placeKnobs = () => groups.forEach(({ g, buttons, current }) => {
    const b = buttons.find((x) => x.dataset.id === current());
    g.style.setProperty('--kx', b.offsetLeft + 'px');
    g.style.setProperty('--kw', b.offsetWidth + 'px');
  });
  desk.before(row);
  first.classList.add('on');
  desk.classList.add('ready');
  show();
  new ResizeObserver(placeKnobs).observe(row);

  // La démonstration : les trois barres en Verre, puis en Bascule, tant qu'on n'a rien choisi
  const TOUR = [['verre', 'haut'], ['verre', 'cote'], ['verre', 'dock'], ['bascule', 'dock'], ['bascule', 'cote'], ['bascule', 'haut']];
  const next = () => {
    clearTimeout(timer);
    if (!demo || !visible || pause) return;
    const i = TOUR.findIndex(([l, b]) => l === look && b === bar);
    [look, bar] = TOUR[(i + 1) % TOUR.length];
    show();
    timer = setTimeout(next, 2600);
  };
  const wait = (ms) => { clearTimeout(timer); if (demo && visible && !pause) timer = setTimeout(next, ms); };
  for (const el of [row, desk]) {
    el.addEventListener('pointerenter', () => { pause = true; clearTimeout(timer); });
    el.addEventListener('pointerleave', () => { pause = false; wait(1200); });
  }
  row.addEventListener('focusin', () => { demo = false; clearTimeout(timer); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wait(1800); }, { threshold: .5 }).observe(desk);
})();
