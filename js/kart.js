class KartGame {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.scoreEl = null;
    this.running = false;
    this.rafId = null;
    this.W = 0;
    this.H = 0;
    this.car = { x: 0, y: 0, w: 36, h: 48 };
    this.roadLeft = 0;
    this.roadRight = 0;
    this.speed = 3;
    this.otherCars = [];
    this.stars = [];
    this.particles = [];
    this.trees = [];
    this.score = 0;
    this.spawnTimer = 0;
    this.starTimer = 0;
    this.treeTimer = 0;
    this.sidewalkH = 0;
    this.roadMarkers = [];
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
    const roadW = this.W * 0.7;
    this.roadLeft = (this.W - roadW) / 2;
    this.roadRight = this.roadLeft + roadW;
    this.sidewalkH = this.H * 0.15;
    this.car.y = this.H - this.sidewalkH - this.car.h - 10;
    this.car.x = this.W / 2 - this.car.w / 2;
  }

  reset() {
    this.score = 0;
    this.speed = 3;
    this.car.x = this.W / 2 - this.car.w / 2;
    this.otherCars = [];
    this.stars = [];
    this.particles = [];
    this.trees = [];
    this.spawnTimer = 0;
    this.starTimer = 60;
    this.treeTimer = 0;
    this.roadMarkers = [];
    for (let i = 0; i < 8; i++) {
      this.roadMarkers.push({ y: i * 70 });
    }
    this.updateScore();
  }

  updateScore() {
    if (this.scoreEl) this.scoreEl.textContent = this.score;
  }

  command(cmd) {
    if (cmd === 'left') this.car.x -= 18;
    if (cmd === 'right') this.car.x += 18;
  }

  update() {
    this.speed = Math.min(5, this.speed + 0.001);

    for (const m of this.roadMarkers) {
      m.y += this.speed;
      if (m.y > this.H) m.y -= this.H + 20;
    }

    this.spawnTimer++;
    if (this.spawnTimer > Math.max(80, 180 - this.speed * 15)) {
      this.spawnTimer = 0;
      const w = 30 + Math.random() * 16 | 0;
      this.otherCars.push({
        x: this.roadLeft + 8 + Math.random() * (this.roadRight - this.roadLeft - w - 16),
        y: -60,
        w, h: 40 + Math.random() * 12 | 0,
        color: ['#e63946', '#00b4d8', '#9b59b6', '#f39c12', '#2ecc71'][Math.random() * 5 | 0],
        speed: 1 + Math.random() * 1.5
      });
    }

    this.starTimer--;
    if (this.starTimer <= 0) {
      this.starTimer = 80 + Math.random() * 80 | 0;
      this.stars.push({
        x: this.roadLeft + 15 + Math.random() * (this.roadRight - this.roadLeft - 30),
        y: -20,
        r: 10, collected: false, bob: Math.random() * Math.PI * 2
      });
    }

    this.treeTimer++;
    if (this.treeTimer > 100) {
      this.treeTimer = 0;
      const side = Math.random() > 0.5 ? 'left' : 'right';
      this.trees.push({
        side,
        x: side === 'left' ? Math.random() * (this.roadLeft - 15) : this.roadRight + 10 + Math.random() * (this.W - this.roadRight - 25),
        y: -40,
        s: 18 + Math.random() * 12 | 0
      });
    }

    for (const car of this.otherCars) {
      car.y += car.speed;
    }
    this.otherCars = this.otherCars.filter(c => c.y < this.H + 60);

    for (const star of this.stars) {
      star.y += this.speed * 0.8;
    }
    this.stars = this.stars.filter(s => s.y < this.H + 30);

    for (const tree of this.trees) {
      tree.y += this.speed * 0.5;
    }
    this.trees = this.trees.filter(t => t.y < this.H + 50);

    // Collision with other cars
    for (const oc of this.otherCars) {
      if (this.overlaps(this.car, oc)) {
        this.score++;
        this.updateScore();
        this.burst(oc.x + oc.w / 2, oc.y + oc.h / 2, '#FFD700');
        oc.y = this.H + 100;
      }
    }

    // Stars
    for (const star of this.stars) {
      if (star.collected) continue;
      if (this.overlaps(this.car, { x: star.x - star.r, y: star.y - star.r, w: star.r * 2, h: star.r * 2 })) {
        star.collected = true;
        this.score += 3;
        this.updateScore();
        this.burst(star.x, star.y, '#FFD700');
        this.burst(star.x, star.y, '#FF69B4');
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  burst(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 2.5;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
        color, s: 3 + Math.random() * 4, life: 25 + Math.random() * 15
      });
    }
  }

  draw() {
    const c = this.ctx;

    // Grass
    c.fillStyle = '#4a7c2e';
    c.fillRect(0, 0, this.W, this.H);

    // Road
    c.fillStyle = '#555';
    c.fillRect(this.roadLeft, 0, this.roadRight - this.roadLeft, this.H);

    // Road edge
    c.fillStyle = '#fff';
    c.fillRect(this.roadLeft, 0, 3, this.H);
    c.fillRect(this.roadRight - 3, 0, 3, this.H);

    // Center markers
    const cx = (this.roadLeft + this.roadRight) / 2;
    for (const m of this.roadMarkers) {
      c.fillStyle = '#FFD700';
      c.fillRect(cx - 2, m.y, 4, 25);
    }

    // Trees
    c.fillStyle = '#5a3e1b';
    for (const tree of this.trees) {
      c.fillRect(tree.x - 4, tree.y + tree.s * 0.5, 8, tree.s * 0.5);
      c.fillStyle = '#2e7d32';
      c.beginPath();
      c.arc(tree.x, tree.y + tree.s * 0.3, tree.s * 0.6, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#5a3e1b';
    }

    // Stars
    const time = Date.now() / 400;
    for (const star of this.stars) {
      if (star.collected) continue;
      const sy = star.y + Math.sin(time + star.bob) * 2;
      c.fillStyle = '#FFD700';
      this.drawStar(c, star.x, sy, star.r);
    }

    // Other cars
    for (const oc of this.otherCars) {
      if (oc.y > this.H + 50 || oc.y + oc.h < 0) continue;
      this.drawCar(c, oc.x, oc.y, oc.w, oc.h, oc.color);
    }

    // Player car
    this.drawCar(c, this.car.x, this.car.y, this.car.w, this.car.h, '#e63946');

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
    c.fillText(`⭐ ${this.score}`, this.W - 12, 10);
  }

  drawCar(c, x, y, w, h, color) {
    // Body
    c.fillStyle = color;
    c.fillRect(x, y + 6, w, h - 6);

    // Roof
    c.fillStyle = this.darken(color, 30);
    c.fillRect(x + 4, y, w - 8, 14);

    // Windows
    c.fillStyle = '#87CEEB';
    c.fillRect(x + 6, y + 2, w - 12, 8);

    // Headlights
    c.fillStyle = '#FFD700';
    c.fillRect(x + 2, y + 8, 4, 4);
    c.fillRect(x + w - 6, y + 8, 4, 4);

    // Wheels
    c.fillStyle = '#222';
    c.fillRect(x - 3, y + 8, 4, 10);
    c.fillRect(x + w - 1, y + 8, 4, 10);
    c.fillRect(x - 3, y + h - 18, 4, 10);
    c.fillRect(x + w - 1, y + h - 18, 4, 10);

    // Racing stripe
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.fillRect(x + w / 2 - 2, y + 12, 4, h - 18);
  }

  drawStar(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
  }

  darken(color, amount) {
    const r = Math.max(0, parseInt(color.slice(1, 3), 16) - amount);
    const g = Math.max(0, parseInt(color.slice(3, 5), 16) - amount);
    const b = Math.max(0, parseInt(color.slice(5, 7), 16) - amount);
    return `rgb(${r},${g},${b})`;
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
