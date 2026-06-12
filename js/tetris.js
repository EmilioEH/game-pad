class TetrisGame {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.scoreEl = null;
    this.running = false;
    this.rafId = null;
    this.W = 0;
    this.H = 0;
    this.COLS = 6;
    this.ROWS = 8;
    this.grid = [];
    this.blockSize = 0;
    this.gridX = 0;
    this.gridY = 0;
    this.score = 0;
    this.falling = null;
    this.dropTimer = 0;
    this.dropInterval = 1200;
    this.particles = [];
    this.gameOver = false;

    this.PIECES = [
      // Square (2x2)
      { cells: [[1,1],[1,1]], color: '#FFD700' },
      // Line (1x4)
      { cells: [[1,1,1,1]], color: '#00b4d8' },
      // L-shape
      { cells: [[1,0],[1,0],[1,1]], color: '#f39c12' },
      // Reverse L
      { cells: [[0,1],[0,1],[1,1]], color: '#9b59b6' },
    ];
  }

  init(canvasId, scoreEl) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.scoreEl = scoreEl;
    this.resize();
    this.reset();
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.W = rect.width;
    this.H = rect.height;
    this.canvas.width = this.W;
    this.canvas.height = this.H;

    const hPad = 20;
    const vPad = 20;
    const availW = this.W - hPad * 2;
    const availH = this.H - vPad * 2;
    const bsX = (availW / this.COLS) | 0;
    const bsY = (availH / this.ROWS) | 0;
    this.blockSize = Math.min(bsX, bsY, 40);
    const totalW = this.blockSize * this.COLS;
    const totalH = this.blockSize * this.ROWS;
    this.gridX = (this.W - totalW) / 2 | 0;
    this.gridY = (this.H - totalH) / 2 | 0;
  }

  reset() {
    this.score = 0;
    this.grid = [];
    for (let r = 0; r < this.ROWS; r++) {
      this.grid[r] = [];
      for (let c = 0; c < this.COLS; c++) {
        this.grid[r][c] = null;
      }
    }
    this.particles = [];
    this.gameOver = false;
    this.dropTimer = 0;
    this.dropInterval = 1200;
    this.spawn();
    this.updateScore();
  }

  updateScore() {
    if (this.scoreEl) this.scoreEl.textContent = this.score;
  }

  spawn() {
    const idx = Math.random() * this.PIECES.length | 0;
    const piece = this.PIECES[idx];
    const cells = piece.cells.map(r => [...r]);
    const col = ((this.COLS - cells[0].length) / 2) | 0;
    this.falling = { cells, color: piece.color, row: -2, col };
  }

  command(cmd) {
    if (!this.falling || this.gameOver) return;
    if (cmd === 'left') {
      this.falling.col--;
      if (this.collides()) this.falling.col++;
    } else if (cmd === 'right') {
      this.falling.col++;
      if (this.collides()) this.falling.col--;
    } else if (cmd === 'rotate') {
      this.rotate();
    } else if (cmd === 'down') {
      this.falling.row++;
      if (this.collides()) {
        this.falling.row--;
        this.lock();
      }
    }
  }

  rotate() {
    const old = this.falling.cells;
    const rotated = old[0].map((_, i) => old.map(r => r[i]).reverse());
    this.falling.cells = rotated;
    if (this.collides()) {
      this.falling.cells = old;
    }
  }

  collides() {
    const { cells, row, col } = this.falling;
    for (let r = 0; r < cells.length; r++) {
      for (let c = 0; c < cells[r].length; c++) {
        if (!cells[r][c]) continue;
        const gr = row + r;
        const gc = col + c;
        if (gc < 0 || gc >= this.COLS || gr >= this.ROWS) return true;
        if (gr >= 0 && this.grid[gr][gc]) return true;
      }
    }
    return false;
  }

  lock() {
    const { cells, row, col, color } = this.falling;
    for (let r = 0; r < cells.length; r++) {
      for (let c = 0; c < cells[r].length; c++) {
        if (!cells[r][c]) continue;
        const gr = row + r;
        const gc = col + c;
        if (gr < 0) {
          this.gameOver = true;
          return;
        }
        this.grid[gr][gc] = color;
      }
    }
    this.clearLines();
    this.spawn();
    if (this.collides()) {
      this.gameOver = true;
    }
    this.dropTimer = 0;
  }

  clearLines() {
    let cleared = 0;
    for (let r = this.ROWS - 1; r >= 0; r--) {
      if (this.grid[r].every(c => c !== null)) {
        // Burst particles on this row
        for (let c = 0; c < this.COLS; c++) {
          this.burst(
            this.gridX + c * this.blockSize + this.blockSize / 2,
            this.gridY + r * this.blockSize + this.blockSize / 2,
            this.grid[r][c] || '#fff'
          );
        }
        this.grid.splice(r, 1);
        this.grid.unshift(new Array(this.COLS).fill(null));
        cleared++;
        r++; // re-check this row
      }
    }
    if (cleared > 0) {
      this.score += cleared * 10;
      this.updateScore();
      this.dropInterval = Math.max(500, this.dropInterval - 30);
    }
  }

  burst(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 3;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
        color, s: 4 + Math.random() * 5, life: 30 + Math.random() * 20
      });
    }
  }

  update(dt) {
    if (this.gameOver) return;

    this.dropTimer += dt;
    if (this.dropTimer >= this.dropInterval && this.falling) {
      this.dropTimer = 0;
      this.falling.row++;
      if (this.collides()) {
        this.falling.row--;
        this.lock();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  draw() {
    const c = this.ctx;
    const bs = this.blockSize;

    // Background
    c.fillStyle = '#1a1a2e';
    c.fillRect(0, 0, this.W, this.H);

    // Grid background
    c.fillStyle = '#0f0f1a';
    c.fillRect(this.gridX, this.gridY, this.COLS * bs, this.ROWS * bs);

    // Grid lines
    c.strokeStyle = '#1f1f35';
    c.lineWidth = 1;
    for (let r = 0; r <= this.ROWS; r++) {
      c.beginPath();
      c.moveTo(this.gridX, this.gridY + r * bs);
      c.lineTo(this.gridX + this.COLS * bs, this.gridY + r * bs);
      c.stroke();
    }
    for (let c2 = 0; c2 <= this.COLS; c2++) {
      c.beginPath();
      c.moveTo(this.gridX + c2 * bs, this.gridY);
      c.lineTo(this.gridX + c2 * bs, this.gridY + this.ROWS * bs);
      c.stroke();
    }

    // Locked blocks
    for (let r = 0; r < this.ROWS; r++) {
      for (let c2 = 0; c2 < this.COLS; c2++) {
        if (this.grid[r][c2]) {
          this.drawBlock(c, this.gridX + c2 * bs, this.gridY + r * bs, bs, this.grid[r][c2]);
        }
      }
    }

    // Falling piece
    if (this.falling) {
      const { cells, row, col, color } = this.falling;
      for (let r = 0; r < cells.length; r++) {
        for (let c2 = 0; c2 < cells[r].length; c2++) {
          if (!cells[r][c2]) continue;
          const px = this.gridX + (col + c2) * bs;
          const py = this.gridY + (row + r) * bs;
          this.drawBlock(c, px, py, bs, color);
        }
      }
    }

    // Game over
    if (this.gameOver) {
      c.fillStyle = 'rgba(0,0,0,0.5)';
      c.fillRect(0, 0, this.W, this.H);
      c.fillStyle = '#fff';
      c.font = 'bold 28px -apple-system, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Great job! 🎉', this.W / 2, this.H / 2 - 10);
      c.font = '16px -apple-system, sans-serif';
      c.fillText('Tap a cartridge to play again', this.W / 2, this.H / 2 + 30);
    }

    // Particles
    for (const p of this.particles) {
      c.globalAlpha = Math.min(1, p.life / 15);
      c.fillStyle = p.color;
      c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    c.globalAlpha = 1;

    // Score
    c.fillStyle = '#fff';
    c.font = 'bold 16px -apple-system, sans-serif';
    c.textAlign = 'right';
    c.textBaseline = 'top';
    c.fillText(`Lines: ${this.score}`, this.W - 12, 10);
  }

  drawBlock(c, x, y, s, color) {
    c.fillStyle = color;
    c.fillRect(x + 1, y + 1, s - 2, s - 2);
    // Highlight
    c.fillStyle = 'rgba(255,255,255,0.2)';
    c.fillRect(x + 1, y + 1, s - 2, 3);
    c.fillRect(x + 1, y + 1, 3, s - 2);
    // Shadow
    c.fillStyle = 'rgba(0,0,0,0.2)';
    c.fillRect(x + 1, y + s - 4, s - 2, 3);
    c.fillRect(x + s - 4, y + 1, 3, s - 2);
  }

  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = now - last;
      last = now;
      this.update(dt);
      this.draw();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
  }
}
