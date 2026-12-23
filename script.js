/* Neve suave */
function createSnow() {
  const container = document.getElementById('snow');
  if (!container) return;

  const symbols = ['·', '✦', '•', '✧', '*'];
  const count = 28;

  for (let i = 0; i < count; i++) spawnFlake(container, symbols, true);
  setInterval(() => {
    if (document.hidden) return;
    if (container.childElementCount > 40) return;
    spawnFlake(container, symbols, false);
  }, 900);
}

function spawnFlake(container, symbols, randomY) {
  const flake = document.createElement('span');
  flake.className = 'snowflake';
  flake.textContent = symbols[Math.floor(Math.random() * symbols.length)];

  const size = 8 + Math.random() * 14;
  const duration = 10 + Math.random() * 14;
  const delay = randomY ? Math.random() * duration : Math.random() * 2;
  const drift = (Math.random() - 0.5) * 80;
  const opacity = 0.25 + Math.random() * 0.45;

  flake.style.left = Math.random() * 100 + 'vw';
  flake.style.fontSize = size + 'px';
  flake.style.animationDuration = duration + 's';
  flake.style.animationDelay = delay + 's';
  flake.style.setProperty('--drift', drift + 'px');
  flake.style.setProperty('--flake-opacity', opacity.toFixed(2));

  container.appendChild(flake);
  setTimeout(() => flake.remove(), (duration + delay + 1) * 1000);
}

/* Envelope -> carta */
function setupLetter() {
  const btn = document.getElementById('openLetterBtn');
  const letter = document.getElementById('carta');
  const hint = document.getElementById('tapHint');
  if (!btn || !letter) return;

  let opened = false;
  btn.addEventListener('click', () => {
    if (opened) {
      letter.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    opened = true;
    btn.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    if (hint) hint.classList.add('hidden');

    setTimeout(() => {
      letter.classList.add('revealed');
      letter.setAttribute('aria-hidden', 'false');
    }, 550);

    setTimeout(() => {
      letter.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 900);
  });
}

function init() {
  createSnow();
  setupLetter();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
