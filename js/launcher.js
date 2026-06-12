const GAMES = { mario: new MarioGame(), kart: new KartGame(), tetris: new TetrisGame() };
let currentGame = null;
let isLauncher = true;

const canvas = document.getElementById('gb-canvas');
const launcherEl = document.getElementById('launcher-overlay');
const hudEl = document.getElementById('hud-overlay');
const hudScore = document.getElementById('hud-score');
const hudLabel = document.getElementById('hud-label');

function resizeScreen() {
  if (!canvas.parentElement) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  const w = Math.max(rect.width - 16, 100);
  const h = Math.max(rect.height - 16, 100);
  canvas.width = w;
  canvas.height = h;
  for (const name in GAMES) {
    if (GAMES[name].canvas) GAMES[name].resize();
  }
}

function showLauncher() {
  if (currentGame) {
    GAMES[currentGame].stop();
    currentGame = null;
  }
  isLauncher = true;
  launcherEl.classList.remove('hidden');
  hudEl.classList.add('hidden');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function showGame(name) {
  isLauncher = false;
  launcherEl.classList.add('hidden');
  hudEl.classList.remove('hidden');

  const game = GAMES[name];
  game.init('gb-canvas');
  game.start();
  currentGame = name;

  const labels = { mario: 'Mario', kart: 'Kart', tetris: 'Tetris' };
  hudLabel.textContent = labels[name] || '';
}

function updateHUD() {
  if (!currentGame) return;
  hudScore.textContent = GAMES[currentGame].score ?? 0;
}

document.addEventListener('DOMContentLoaded', () => {
  resizeScreen();

  document.querySelectorAll('.cart').forEach(el => {
    el.addEventListener('click', () => showGame(el.dataset.game));
  });

  document.getElementById('home-btn').addEventListener('click', showLauncher);

  document.querySelectorAll('.d-btn, .ab-btn').forEach(el => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (isLauncher || !currentGame) return;
      const cmd = el.dataset.cmd;
      GAMES[currentGame].command(cmd);
      updateHUD();
    });
  });

  window.addEventListener('resize', resizeScreen);

  // Poll HUD updates during gameplay
  setInterval(updateHUD, 100);
});
