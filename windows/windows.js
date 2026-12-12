// Le sélecteur conserve la langue et la section comme sur la page Mac.
document.querySelectorAll('[data-lang]').forEach((a) => a.addEventListener('click', () => {
  try { localStorage.setItem('eko-langue', a.dataset.lang); } catch {}
  a.hash = location.hash;
}));

// Les captures partagées avec le Mac montrent la touche Commande.
// Poser Ctrl sur les quatre raccourcis en gardant le mouvement et les proportions de chaque image.
document.querySelectorAll('.eko-cards, .stage img').forEach((img) => {
  const small = img.classList.contains('eko-cards');
  const dark = img.src.includes('cartes-sombre');
  const frame = document.createElement('div');
  frame.className = small ? 'eko-cards' : 'pc-cards' + (dark ? ' perso-cards' : ' pro-cards');
  img.classList.remove('eko-cards');
  img.replaceWith(frame);
  frame.append(img);
  // Positions du bord droit et du centre des raccourcis, mesurées à 1100 px de large.
  // Les captures anglaises n'ont pas le même cadrage que les françaises.
  const en = document.documentElement.lang === 'en';
  const positions = small && !en ? [[259,188],[527,173],[795,188],[1064,188]]
    : dark ? [[259,183],[515,183],[772,183],[1032,169]]
    : [[266,196],[528,182],[791,196],[1054,196]];
  positions.forEach(([x, y], i) => {
    const key = document.createElement('span');
    key.textContent = 'Ctrl+' + (i + 1);
    key.style.right = (100 - x / 11) + '%';
    key.style.top = ((y + (dark && en ? 9 : 0)) / 11) + 'cqw';
    key.setAttribute('aria-hidden', 'true');
    frame.append(key);
  });
});
