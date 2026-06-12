const SCORE_EL = { mario: 'score-mario', kart: 'score-kart', tetris: 'score-tetris' };

const GAMES = {
  mario: new MarioGame(),
  kart: new KartGame(),
  tetris: new TetrisGame(),
};

let currentGame = null;

function showLauncher() {
  if (currentGame) {
    GAMES[currentGame].stop();
    currentGame = null;
  }
  document.querySelector('#launcher').classList.remove('hidden');
  document.querySelectorAll('.game-view').forEach(v => v.classList.add('hidden'));
}

function showGame(name) {
  document.querySelector('#launcher').classList.add('hidden');
  document.querySelectorAll('.game-view').forEach(v => v.classList.add('hidden'));
  const view = document.querySelector(`#game-${name}`);
  view.classList.remove('hidden');

  const scoreEl = document.getElementById(SCORE_EL[name]);
  const game = GAMES[name];
  game.init(`c-${name}`, scoreEl);
  game.start();
  currentGame = name;
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.cart').forEach(el => {
    el.addEventListener('click', () => showGame(el.dataset.game));
  });

  document.querySelectorAll('.home-btn').forEach(el => {
    el.addEventListener('click', () => showLauncher());
  });

  document.querySelectorAll('.ctrl-btn').forEach(el => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      const game = el.closest('.game-view');
      if (!game) return;
      const name = game.id.replace('game-', '');
      const cmd = el.dataset.cmd;
      GAMES[name].command(cmd);
    });
  });

  window.addEventListener('resize', () => {
    for (const name in GAMES) {
      GAMES[name].resize();
    }
  });
});
