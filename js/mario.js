class MarioGame {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.scoreEl = null;
    this.running = false;
    this.rafId = null;
    this.W = 0;
    this.H = 0;
    this.groundY = 0;
    this.player = { x: 0, y: 0, vy: 0, w: 28, h: 36 };
    this.grounded = true;
    this.speed = 2;
    this.scrollX = 0;
    this.score = 0;
    this.pipes = [];
    this.coins = [];
    this.particles = [];
    this.clouds = [];
    this.pipeTimer = 0;
    this.GRAVITY = 0.55;
    this.JUMP_POWER = -9.5;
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
    this.W = Math.max(rect.width, 100);
    this.H = Math.max(rect.height, 100);
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.groundY = this.H - 50;
    this.player.x = this.W * 0.22;
    this.player.y = this.groundY - this.player.h;
  }

  reset() {
    this.score = 0;
    this.speed = 2;
    this.scrollX = 0;
    this.player.y = this.groundY - this.player.h;
    this.player.vy = 0;
    this.grounded = true;
    this.pipes = [];
    this.coins = [];
    this.particles = [];
    this.clouds = [];
    this.pipeTimer = 50;
    for (let i = 0; i < 4; i++) {
      this.clouds.push({
        x: Math.random() * this.W * 1.5,
        y: 15 + Math.random() * 50,
        w: 50 + Math.random() * 40,
        s: 0.2 + Math.random() * 0.3
      });
    }
    this.updateScore();
  }

  updateScore() {
    if (this.scoreEl) this.scoreEl.textContent = this.score;
  }

  command(cmd) {
    if (cmd === 'jump' && this.grounded) {
      this.player.vy = this.JUMP_POWER;
      this.grounded = false;
    }
  }

  update() {
    this.scrollX += this.speed;

    this.pipeTimer += this.speed;
    const interval = Math.max(180, 300 - this.speed * 15);
    if (this.pipeTimer >= interval) {
      this.pipeTimer = 0;
      const pipeH = 30 + Math.random() * 55 | 0;
      const x = this.scrollX + this.W + 50;
      this.pipes.push({ x, w: 26, h: pipeH, y: this.groundY - pipeH });
      if (Math.random() > 0.4) {
        this.coins.push({
          x: x + 13,
          y: this.groundY - pipeH - 25 - Math.random() * 40,
          r: 9, collected: false, bob: Math.random() * Math.PI * 2
        });
      }
    }

    this.player.vy += this.GRAVITY;
    this.player.y += this.player.vy;

    if (this.player.y >= this.groundY - this.player.h) {
      this.player.y = this.groundY - this.player.h;
      this.player.vy = 0;
      this.grounded = true;
    }

    const px = this.player.x, py = this.player.y, pw = this.player.w, ph = this.player.h;
    for (const pipe of this.pipes) {
      const rx = pipe.x - this.scrollX;
      if (px < rx + pipe.w && px + pw > rx && py < pipe.y + pipe.h && py + ph > pipe.y) {
        if (this.player.vy > 0 && py + ph - pipe.y < 12) {
          this.player.y = pipe.y - ph;
          this.player.vy = 0;
          this.grounded = true;
        } else if (this.player.vy < 0 && pipe.y + pipe.h - py < 12) {
          this.player.y = pipe.y + pipe.h;
          this.player.vy = 2;
        }
      }
    }

    const time = Date.now() / 350;
    for (const coin of this.coins) {
      if (coin.collected) continue;
      const cx = coin.x - this.scrollX;
      const cy = coin.y + Math.sin(time + coin.bob) * 3;
      const dx = px + pw / 2 - cx;
      const dy = py + ph / 2 - cy;
      if (dx * dx + dy * dy < (coin.r + 14) * (coin.r + 14)) {
        coin.collected = true;
        this.score++;
        this.updateScore();
        this.burst(cx, cy, '#FFD700');
      }
    }

    this.pipes = this.pipes.filter(p => p.x > this.scrollX - 120);
    const liveCoins = [];
    for (const c of this.coins) {
      if (c.collected) continue;
      if (c.x < this.scrollX - 120) continue;
      liveCoins.push(c);
    }
    this.coins = liveCoins;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (const c of this.clouds) {
      c.x -= c.s;
      if (c.x + c.w < -60) {
        c.x = this.W + 60 + Math.random() * 80;
        c.y = 15 + Math.random() * 50;
      }
    }

    this.speed = Math.min(4.5, this.speed + 0.0015);
  }

  burst(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 3;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
        color, s: 3 + Math.random() * 4, life: 30 + Math.random() * 20
      });
    }
    // Also sparkle text briefly
    this.sparkleText = { x, y: y - 20, text: '+1', life: 30 };
  }

  draw() {
    const c = this.ctx;

    const grad = c.createLinearGradient(0, 0, 0, this.groundY);
    grad.addColorStop(0, '#4a90d9');
    grad.addColorStop(1, '#87CEEB');
    c.fillStyle = grad;
    c.fillRect(0, 0, this.W, this.H);

    for (const cloud of this.clouds) {
      const cx = cloud.x;
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.beginPath();
      c.ellipse(cx, cloud.y, cloud.w / 2, 13, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(cx - cloud.w * 0.3, cloud.y - 7, cloud.w * 0.35, 11, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(cx + cloud.w * 0.3, cloud.y - 5, cloud.w * 0.35, 10, 0, 0, Math.PI * 2);
      c.fill();
    }

    c.fillStyle = '#6ab04c';
    for (let i = 0; i < 4; i++) {
      const hx = i * 220 - (this.scrollX * 0.15) % 880;
      c.beginPath();
      c.ellipse(hx, this.groundY + 3, 120, 40, 0, Math.PI, 0);
      c.fill();
    }

    c.fillStyle = '#5a3e1b';
    c.fillRect(0, this.groundY, this.W, this.H - this.groundY);
    c.fillStyle = '#4a7c2e';
    c.fillRect(0, this.groundY, this.W, 8);
    c.fillStyle = '#6a9e3e';
    c.fillRect(0, this.groundY, this.W, 3);

    for (const pipe of this.pipes) {
      const px = pipe.x - this.scrollX;
      if (px < -pipe.w || px > this.W) continue;
      c.fillStyle = '#2e7d32';
      c.fillRect(px, pipe.y, pipe.w, pipe.h);
      c.fillStyle = '#4caf50';
      c.fillRect(px - 3, pipe.y, pipe.w + 6, 8);
      c.fillStyle = '#388e3c';
      c.fillRect(px + 3, pipe.y + 4, 4, pipe.h - 8);
      c.fillStyle = '#1b5e20';
      c.fillRect(px - 3, pipe.y, 3, 8);
      c.fillRect(px + pipe.w, pipe.y, 3, 8);
    }

    const time = Date.now() / 350;
    for (const coin of this.coins) {
      if (coin.collected) continue;
      const cx = coin.x - this.scrollX;
      if (cx < -20 || cx > this.W + 20) continue;
      const cy = coin.y + Math.sin(time + coin.bob) * 3;

      c.fillStyle = '#FFD700';
      c.beginPath();
      c.arc(cx, cy, coin.r, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFA500';
      c.beginPath();
      c.arc(cx - 2, cy - 2, coin.r * 0.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.beginPath();
      c.arc(cx + 2, cy - 2, coin.r * 0.2, 0, Math.PI * 2);
      c.fill();
    }

    const px = this.player.x | 0;
    const py = this.player.y | 0;

    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(px + 6, py + 4, 4.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(px + 22, py + 6, 3.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(px + 14, py - 1, 3, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#e63946';
    c.fillRect(px + 6, py + 14, 16, 18);

    c.fillStyle = '#e63946';
    c.beginPath();
    c.ellipse(px + 14, py + 11, 16, 14, 0, Math.PI, 0);
    c.fill();

    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(px + 9, py + 13, 4.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(px + 19, py + 13, 4.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1a1a2e';
    c.beginPath();
    c.arc(px + 10, py + 13, 2.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(px + 20, py + 13, 2.5, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#ff8a80';
    c.beginPath();
    c.arc(px + 5, py + 18, 3, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(px + 23, py + 18, 3, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#6d2e1f';
    c.fillRect(px + 3, py + 32, 9, 5);
    c.fillRect(px + 16, py + 32, 9, 5);

    for (const p of this.particles) {
      c.globalAlpha = Math.min(1, p.life / 20);
      c.fillStyle = p.color;
      c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }

    if (this.sparkleText) {
      this.sparkleText.life--;
      if (this.sparkleText.life > 0) {
        c.globalAlpha = this.sparkleText.life / 30;
        c.fillStyle = '#FFD700';
        c.font = 'bold 20px -apple-system, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(this.sparkleText.text, this.sparkleText.x, this.sparkleText.y - (30 - this.sparkleText.life) * 0.5);
      } else {
        this.sparkleText = null;
      }
    }

    c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.font = 'bold 14px -apple-system, sans-serif';
    c.textAlign = 'right';
    c.textBaseline = 'top';
    c.fillText(`Coins: ${this.score}`, this.W - 10, 8);
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.update();
      this.draw();
      this.rafId = requestAnimationFrame(loop);
    };
    loop();
  }

  stop() {
    this.running = false;
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
  }
}
