// Comme sur la page Mac, on garde la langue et la section choisies.
document.querySelectorAll('[data-lang]').forEach((a) => a.addEventListener('click', () => {
  try { localStorage.setItem('eko-langue', a.dataset.lang); } catch {}
  a.hash = location.hash;
}));

// Cliquer sur une carte ou sur une heure change le dock et les comptes de l'aperçu.
const times = document.querySelectorAll('[data-scene]');
const cards = document.querySelectorAll('[data-pick]');
const spaces = document.querySelectorAll('.workspace');
function showScene(index) {
  for (const buttons of [times, cards]) {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
  }
  spaces.forEach((space, i) => { space.hidden = i !== index; });
  document.querySelector('.screen').classList.toggle('after', index === 2);
  document.querySelectorAll('.view time').forEach((clock) => {
    clock.textContent = times[index].querySelector('span').textContent;
  });
}
for (const buttons of [times, cards]) buttons.forEach((b, i) => b.addEventListener('click', () => showScene(i)));

const themes = document.querySelectorAll('[data-theme]');
const preview = document.querySelector('.themes img');
themes.forEach((button) => button.addEventListener('click', () => {
  themes.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  preview.src = new URL('reglages-' + button.dataset.theme + '.webp', preview.src).href;
}));

// La date de la démo suit le calendrier du visiteur.
document.querySelector('[data-date]').textContent = new Intl.DateTimeFormat(
  document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-GB',
  { weekday: 'long', month: 'long', day: 'numeric' },
).format(new Date());
