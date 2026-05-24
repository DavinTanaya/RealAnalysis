class SimulationEngine {
  constructor() {
    this.canvas = document.getElementById('simulation-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.overlay = document.getElementById('canvas-overlay');
    this.tunnelAlert = document.getElementById('tunnel-alert');

    this.imagesLoaded = false;
    this.sprites = {
      background: new Image(),
      player: new Image(),
      zombie: new Image(),
      bullet: new Image()
    };
    this.loadSprites();

    this.bulletSpeed = 800;
    this.dt = 0.050;
    this.isContinuousMode = false;

    this.isArenaMode = false;
    this.playerSpeed = 180;
    this.zombieSpeed = 85;
    this.keysPressed = {};
    this.mousePos = { x: 400, y: 225 };
    this.playerAngle = 0;

    this.player = { x: 100, y: 225, radius: 24 };
    this.zombie = { x: 650, y: 225, radius: 25 };
    this.bulletRadius = 7;
    this.combinedRadius = this.zombie.radius + this.bulletRadius;

    this.bullets = [];
    this.historicalChecks = [];

    this.stats = {
      fired: 0,
      hits: 0,
      tunneling: 0,
      misses: 0
    };

    this.isAutoFiring = false;
    this.autoFireInterval = null;

    this.initControls();
    this.initArenaListeners();

    this.lastTime = performance.now();
    this.animate();
  }

  loadSprites() {
    let loadedCount = 0;
    const totalImages = Object.keys(this.sprites).length;
    const onImageLoad = () => {
      loadedCount++;
      if (loadedCount === totalImages) {
        this.imagesLoaded = true;
      }
    };

    this.sprites.background.src = 'Images/background.png';
    this.sprites.player.src = 'Images/player.png';
    this.sprites.zombie.src = 'Images/zombie.png';
    this.sprites.bullet.src = 'Images/bullet.png';

    for (let key in this.sprites) {
      this.sprites[key].onload = onImageLoad;
    }
  }

  initControls() {
    this.speedSlider = document.getElementById('speed-slider');
    this.speedValue = document.getElementById('speed-value');
    this.dtSlider = document.getElementById('dt-slider');
    this.dtValue = document.getElementById('dt-value');

    this.dtMinDisplay = document.getElementById('dt-min-display');
    this.substepsDisplay = document.getElementById('substeps-display');

    this.fireBtn = document.getElementById('fire-btn');
    this.autoFireBtn = document.getElementById('auto-fire-btn');
    this.arenaBtn = document.getElementById('arena-btn');
    this.resetStatsBtn = document.getElementById('reset-stats-btn');
    this.modeNaiveBtn = document.getElementById('mode-naive');
    this.modeContinuousBtn = document.getElementById('mode-continuous');

    this.speedSlider.addEventListener('input', (e) => {
      this.bulletSpeed = parseInt(e.target.value);
      this.speedValue.textContent = this.bulletSpeed;
      this.updateMathParameters();
    });

    this.dtSlider.addEventListener('input', (e) => {
      this.dt = parseInt(e.target.value) / 1000;
      this.dtValue.textContent = this.dt.toFixed(3);
      this.updateMathParameters();
    });

    this.modeNaiveBtn.addEventListener('click', () => {
      this.isContinuousMode = false;
      this.modeNaiveBtn.classList.add('active', 'danger');
      this.modeContinuousBtn.classList.remove('active');
      this.updateMathParameters();
    });

    this.modeContinuousBtn.addEventListener('click', () => {
      this.isContinuousMode = true;
      this.modeContinuousBtn.classList.add('active');
      this.modeNaiveBtn.classList.remove('active', 'danger');
      this.updateMathParameters();
    });

    this.fireBtn.addEventListener('click', () => {
      this.overlay.classList.add('hidden');
      this.fireBullet();
    });

    this.autoFireBtn.addEventListener('click', () => {
      this.overlay.classList.add('hidden');
      this.toggleAutoFire();
    });

    this.arenaBtn.addEventListener('click', () => {
      this.overlay.classList.add('hidden');
      this.toggleArenaMode();
    });

    this.resetStatsBtn.addEventListener('click', () => {
      this.resetStats();
    });

    this.updateMathParameters();
  }

  initArenaListeners() {
    window.addEventListener('keydown', (e) => {
      this.keysPressed[e.key.toLowerCase()] = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keysPressed[e.key.toLowerCase()] = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.isArenaMode) return;
      const rect = this.canvas.getBoundingClientRect();
      this.mousePos.x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mousePos.y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.isArenaMode) return;
      if (e.button === 0) {
        this.overlay.classList.add('hidden');
        this.fireBullet();
      }
    });
  }

  toggleArenaMode() {
    this.isArenaMode = !this.isArenaMode;
    const instructions = document.getElementById('arena-instructions');

    if (this.isArenaMode) {
      this.arenaBtn.textContent = 'Arena Mode: ON';
      this.arenaBtn.classList.add('active');
      instructions.innerHTML = `
        <strong>Mode Arena Aktif!</strong><br>
        • Gerakkan Player dengan <strong>W, A, S, D</strong> atau Arrow Keys.<br>
        • Arahkan kursor mouse untuk membidik zombie.<br>
        • <strong>Klik Kiri</strong> pada canvas untuk menembak!
      `;
      this.respawnZombie();
    } else {
      this.arenaBtn.textContent = 'Arena Mode: OFF';
      this.arenaBtn.classList.remove('active');
      instructions.innerHTML = `
        <strong>Mode Eksperimen:</strong> Klik Tembak untuk menembakkan peluru lurus secara deterministik.
      `;
      this.player.x = 100;
      this.player.y = 225;
      this.zombie.x = 650;
      this.zombie.y = 225;
    }
    this.resetStats();
  }

  respawnZombie() {
    const edge = Math.floor(Math.random() * 4);
    const borderOffset = 40;
    if (edge === 0) {
      this.zombie.x = Math.random() * (this.canvas.width - 200) + 150;
      this.zombie.y = borderOffset;
    } else if (edge === 1) {
      this.zombie.x = Math.random() * (this.canvas.width - 200) + 150;
      this.zombie.y = this.canvas.height - borderOffset;
    } else if (edge === 2) {
      this.zombie.x = this.canvas.width - borderOffset;
      this.zombie.y = Math.random() * (this.canvas.height - 100) + 50;
    } else {
      this.zombie.x = this.canvas.width - borderOffset;
      this.zombie.y = Math.random() * (this.canvas.height - 100) + 50;
    }
  }

  getDtMin() {
    return (2 * this.combinedRadius) / this.bulletSpeed;
  }

  updateMathParameters() {
    const dtMin = this.getDtMin();
    this.dtMinDisplay.textContent = dtMin.toFixed(4) + ' s';

    let substeps = 1;
    if (this.isContinuousMode) {
      substeps = Math.ceil(this.dt / dtMin);
    }
    this.substepsDisplay.textContent = substeps;

    if (window.mathVisualizer) {
      window.mathVisualizer.updateCalculator(this.bulletSpeed, this.combinedRadius);
      window.mathVisualizer.updateAnalysisTable(this.bulletSpeed, this.combinedRadius, this.dt);
    }
  }

  fireBullet() {
    let bulletX = this.player.x;
    let bulletY = this.player.y;

    let vx = this.bulletSpeed;
    let vy = 0;

    if (this.isArenaMode) {
      const dx = this.mousePos.x - this.player.x;
      const dy = this.mousePos.y - this.player.y;
      const angle = Math.atan2(dy, dx);
      vx = Math.cos(angle) * this.bulletSpeed;
      vy = Math.sin(angle) * this.bulletSpeed;
      
      bulletX += Math.cos(angle) * 35;
      bulletY += Math.sin(angle) * 35;
    } else {
      bulletX += 35;
    }

    this.bullets.push({
      startX: bulletX,
      startY: bulletY,
      x: bulletX,
      y: bulletY,
      prevX: bulletX,
      prevY: bulletY,
      vx: vx,
      vy: vy,
      tAccumulator: 0,
      hasCheckedCollision: false,
      checks: [{ x: bulletX, y: bulletY }],
      status: 'active',
      dtAccumulator: 0
    });

    this.stats.fired++;
    this.updateStatsUI();
  }

  toggleAutoFire() {
    this.isAutoFiring = !this.isAutoFiring;
    if (this.isAutoFiring) {
      this.autoFireBtn.textContent = 'Auto-Fire: ON';
      this.autoFireBtn.classList.add('active');
      this.autoFireInterval = setInterval(() => {
        this.fireBullet();
      }, 350);
    } else {
      this.autoFireBtn.textContent = 'Auto-Fire: OFF';
      this.autoFireBtn.classList.remove('active');
      clearInterval(this.autoFireInterval);
    }
  }

  resetStats() {
    this.stats.fired = 0;
    this.stats.hits = 0;
    this.stats.tunneling = 0;
    this.stats.misses = 0;
    this.bullets = [];
    this.historicalChecks = [];
    this.updateStatsUI();
  }

  updateStatsUI() {
    document.getElementById('stats-fired').textContent = this.stats.fired;
    document.getElementById('stats-hits').textContent = this.stats.hits;
    document.getElementById('stats-misses').textContent = this.stats.tunneling;

    const rateDisplay = document.getElementById('stats-hitrate');
    if (this.stats.fired > 0) {
      const hitrate = (this.stats.hits / this.stats.fired) * 100;
      rateDisplay.textContent = hitrate.toFixed(0) + '%';
      if (hitrate < 50) {
        rateDisplay.style.color = 'var(--danger)';
      } else if (hitrate < 99) {
        rateDisplay.style.color = 'var(--warning)';
      } else {
        rateDisplay.style.color = 'var(--accent-green)';
      }
    } else {
      rateDisplay.textContent = '—';
      rateDisplay.style.color = 'var(--text-primary)';
    }
  }

  triggerTunnelAlert() {
    this.tunnelAlert.classList.add('show');
    setTimeout(() => {
      this.tunnelAlert.classList.remove('show');
    }, 2000);
  }

  updatePhysics(realDt) {
    if (this.isArenaMode) {
      let dx = 0;
      let dy = 0;
      if (this.keysPressed['w'] || this.keysPressed['arrowup']) dy -= 1;
      if (this.keysPressed['s'] || this.keysPressed['arrowdown']) dy += 1;
      if (this.keysPressed['a'] || this.keysPressed['arrowleft']) dx -= 1;
      if (this.keysPressed['d'] || this.keysPressed['arrowright']) dx += 1;

      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }

      this.player.x += dx * this.playerSpeed * realDt;
      this.player.y += dy * this.playerSpeed * realDt;

      this.player.x = Math.max(this.player.radius, Math.min(this.canvas.width - this.player.radius, this.player.x));
      this.player.y = Math.max(this.player.radius, Math.min(this.canvas.height - this.player.radius, this.player.y));

      const zdx = this.player.x - this.zombie.x;
      const zdy = this.player.y - this.zombie.y;
      const zdist = Math.hypot(zdx, zdy);
      if (zdist > 15) {
        this.zombie.x += (zdx / zdist) * this.zombieSpeed * realDt;
        this.zombie.y += (zdy / zdist) * this.zombieSpeed * realDt;
      }
    }

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (b.status !== 'active') continue;

      b.dtAccumulator += realDt;

      while (b.dtAccumulator >= this.dt && b.status === 'active') {
        b.dtAccumulator -= this.dt;
        b.prevX = b.x;
        b.prevY = b.y;

        if (this.isContinuousMode) {
          const dtMin = this.getDtMin();
          const subStepsNeeded = Math.ceil(this.dt / dtMin);
          const subDt = this.dt / subStepsNeeded;

          let bulletSubX = b.x;
          let bulletSubY = b.y;
          let hitTriggered = false;

          for (let step = 1; step <= subStepsNeeded; step++) {
            const nextSubX = bulletSubX + b.vx * subDt;
            const nextSubY = bulletSubY + b.vy * subDt;

            b.checks.push({ x: nextSubX, y: nextSubY });

            const dist = Math.hypot(nextSubX - this.zombie.x, nextSubY - this.zombie.y);
            if (dist <= this.combinedRadius) {
              b.x = nextSubX;
              b.y = nextSubY;
              b.status = 'hit';
              this.stats.hits++;
              this.updateStatsUI();
              this.saveHistoricalChecks(b.checks, true);
              hitTriggered = true;
              if (this.isArenaMode) {
                this.respawnZombie();
              }
              break;
            }

            bulletSubX = nextSubX;
            bulletSubY = nextSubY;
          }

          if (!hitTriggered) {
            b.x = bulletSubX;
            b.y = bulletSubY;
          }

        } else {
          b.x = b.x + b.vx * this.dt;
          b.y = b.y + b.vy * this.dt;
          b.checks.push({ x: b.x, y: b.y });

          const dist = Math.hypot(b.x - this.zombie.x, b.y - this.zombie.y);

          const wasInside = Math.hypot(b.prevX - this.zombie.x, b.prevY - this.zombie.y) <= this.combinedRadius;
          const isInsideNow = dist <= this.combinedRadius;
          const d_min = this.distToSegment({ x: this.zombie.x, y: this.zombie.y }, { x: b.prevX, y: b.prevY }, { x: b.x, y: b.y });
          const passedZombie = d_min <= this.combinedRadius && !wasInside && !isInsideNow;

          if (dist <= this.combinedRadius) {
            b.status = 'hit';
            this.stats.hits++;
            this.updateStatsUI();
            this.saveHistoricalChecks(b.checks, true);
            if (this.isArenaMode) {
              this.respawnZombie();
            }
          } else if (passedZombie) {
            b.status = 'missed';
            this.stats.tunneling++;
            this.updateStatsUI();
            this.triggerTunnelAlert();
            this.saveHistoricalChecks(b.checks, false);
          }
        }

        if (b.x < -100 || b.x > this.canvas.width + 100 || b.y < -100 || b.y > this.canvas.height + 100) {
          b.status = 'missed';
          this.stats.misses++;
          this.updateStatsUI();
          this.saveHistoricalChecks(b.checks, false);
        }
      }
    }

    this.bullets = this.bullets.filter(b => b.status === 'active');
  }

  saveHistoricalChecks(checks, isHit) {
    this.historicalChecks.push({
      points: [...checks],
      isHit: isHit,
      alpha: 1.0,
      timestamp: performance.now()
    });

    if (this.historicalChecks.length > 8) {
      this.historicalChecks.shift();
    }
  }

  distToSegment(p, v, w) {
    const l2 = Math.pow(v.x - w.x, 2) + Math.pow(v.y - w.y, 2);
    if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
    let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (this.imagesLoaded) {
      this.ctx.drawImage(this.sprites.background, 0, 0, this.canvas.width, this.canvas.height);
    } else {
      this.ctx.fillStyle = '#1c3d1c';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    this.ctx.lineWidth = 1;
    for (let x = 0; x < this.canvas.width; x += 40) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.canvas.height);
      this.ctx.stroke();
    }
    for (let y = 0; y < this.canvas.height; y += 40) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.canvas.width, y);
      this.ctx.stroke();
    }

    const z = this.zombie;
    this.ctx.beginPath();
    this.ctx.arc(z.x, z.y, this.combinedRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = this.isContinuousMode ? 'rgba(0, 255, 136, 0.08)' : 'rgba(255, 51, 102, 0.08)';
    this.ctx.fill();
    this.ctx.strokeStyle = this.isContinuousMode ? 'rgba(0, 255, 136, 0.4)' : 'rgba(255, 51, 102, 0.3)';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 5]);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    const zAngle = Math.atan2(this.player.y - this.zombie.y, this.player.x - this.zombie.x);
    if (this.imagesLoaded) {
      const zw = this.sprites.zombie.width || 50;
      const zh = this.sprites.zombie.height || 50;
      this.ctx.save();
      this.ctx.translate(z.x, z.y);
      this.ctx.rotate(zAngle + Math.PI);
      this.ctx.drawImage(this.sprites.zombie, -zw/2, -zh/2, zw, zh);
      this.ctx.restore();
    } else {
      this.ctx.fillStyle = '#8b5a2b';
      this.ctx.beginPath();
      this.ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      this.ctx.fill();
    }

    const p = this.player;
    const pAngle = this.isArenaMode ? Math.atan2(this.mousePos.y - p.y, this.mousePos.x - p.x) : 0;
    if (this.imagesLoaded) {
      const pw = this.sprites.player.width || 50;
      const ph = this.sprites.player.height || 50;
      this.ctx.save();
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate(pAngle);
      this.ctx.drawImage(this.sprites.player, -pw/2, -ph/2, pw, ph);
      this.ctx.restore();
    } else {
      this.ctx.fillStyle = '#4682b4';
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fill();
    }

    const now = performance.now();
    for (let h of this.historicalChecks) {
      const elapsed = now - h.timestamp;
      h.alpha = Math.max(0, 1.0 - elapsed / 2500);

      if (h.alpha <= 0 || h.points.length === 0) continue;

      this.ctx.strokeStyle = h.isHit ? `rgba(0, 255, 136, ${h.alpha * 0.7})` : `rgba(255, 51, 102, ${h.alpha * 0.7})`;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(h.points[0].x, h.points[0].y);
      for (let pt of h.points) {
        this.ctx.lineTo(pt.x, pt.y);
      }
      this.ctx.stroke();

      for (let pt of h.points) {
        this.ctx.fillStyle = h.isHit ? `rgba(0, 255, 136, ${h.alpha})` : `rgba(255, 51, 102, ${h.alpha})`;
        this.ctx.beginPath();
        this.ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.strokeStyle = `rgba(255, 255, 255, ${h.alpha * 0.3})`;
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
        this.ctx.stroke();
      }
    }

    for (let b of this.bullets) {
      if (b.status !== 'active') continue;

      if (b.checks.length > 1) {
        this.ctx.strokeStyle = 'rgba(0, 212, 255, 0.4)';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(b.checks[0].x, b.checks[0].y);
        for (let pt of b.checks) {
          this.ctx.lineTo(pt.x, pt.y);
        }
        this.ctx.stroke();
      }

      if (this.imagesLoaded) {
        const bw = 24;
        const bh = 24;
        this.ctx.save();
        this.ctx.translate(b.x, b.y);
        this.ctx.drawImage(this.sprites.bullet, -bw/2, -bh/2, bw, bh);
        this.ctx.restore();
      } else {
        this.ctx.fillStyle = 'var(--accent-cyan)';
        this.ctx.shadowColor = 'var(--accent-cyan)';
        this.ctx.shadowBlur = 8;
        this.ctx.beginPath();
        this.ctx.arc(b.x, b.y, this.bulletRadius, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
      }

      for (let pt of b.checks) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.beginPath();
        this.ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
  }

  animate() {
    const now = performance.now();
    const realDt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    const dtPhysics = Math.min(realDt, 0.1);

    this.updatePhysics(dtPhysics);
    this.draw();

    requestAnimationFrame(() => this.animate());
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.simulationEngine = new SimulationEngine();
});
