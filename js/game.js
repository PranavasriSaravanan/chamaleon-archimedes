(function () {
  class Game {
    constructor(canvas, ui) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ui = ui;
      this.sfx = new window.SoundFX();
      this.particles = new window.ParticleSystem();

      this.state = "title"; // title, playing, paused, levelClear, end
      this.levelIndex = 0;
      this.score = 0;
      this.time = 0;
      this.camX = 0;
      this.camY = 0;
      this.lastFrame = 0;

      this.input = {
        left: false,
        right: false,
        jumpPressed: false,
        onJump: () => this.sfx.jump()
      };

      this.loadLevel(0, false);
      this.bindLoop();
    }

    loadLevel(index, keepScore = true) {
      this.levelIndex = index;
      const def = window.LEVELS[index];
      this.level = def;
      if (!keepScore) this.score = 0;

      this.platforms = def.platforms.map((p) => ({
        ...p,
        baseX: p.x,
        baseY: p.y
      }));
      this.camoZones = def.camoZones.map((z) => ({ ...z }));
      this.checkpoints = def.checkpoints.map((c) => ({ ...c, active: false }));
      this.bugs = def.bugs.map((b) => new window.Bug(b.x, b.y));
      this.enemies = def.enemies.map((e) => new window.Enemy(e));
      this.player = new window.Player(def.spawn.x, def.spawn.y);
      this.particles.clear();

      this.camX = 0;
      this.camY = Math.max(0, def.height - this.canvas.height);
      this.updateHUD();
    }

    startNewGame() {
      this.loadLevel(0, false);
      this.state = "playing";
      this.sfx.ensure();
      this.ui.showScreen("playing");
      this.updateHUD();
    }

    nextLevel() {
      if (this.levelIndex + 1 < window.LEVELS.length) {
        this.loadLevel(this.levelIndex + 1, true);
        this.state = "playing";
        this.ui.showScreen("playing");
        this.updateHUD();
      } else {
        this.startNewGame();
      }
    }

    restartLevel() {
      this.loadLevel(this.levelIndex, true);
      this.state = "playing";
      this.ui.showScreen("playing");
      this.updateHUD();
    }

    togglePause() {
      if (this.state === "playing") {
        this.state = "paused";
        this.ui.showScreen("paused");
      } else if (this.state === "paused") {
        this.state = "playing";
        this.ui.showScreen("playing");
      }
    }

    shiftColor(color) {
      if (this.state !== "playing") return;
      this.player.setColor(color, this.sfx, this.particles);
      this.ui.setActiveColor(color);
    }

    cycleColor(dir) {
      const order = ["green", "amber", "blue"];
      const idx = order.indexOf(this.player.color);
      const next = order[(idx + dir + order.length) % order.length];
      this.shiftColor(next);
    }

    shootTongueAtScreen(clientX, clientY) {
      if (this.state !== "playing") return;
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const worldX = (clientX - rect.left) * scaleX + this.camX;
      const worldY = (clientY - rect.top) * scaleY + this.camY;
      this.player.shootTongue(worldX, worldY, this.sfx);
    }

    shootTongueForward() {
      if (this.state !== "playing") return;
      this.player.shootTongue(null, null, this.sfx);
    }

    bindLoop() {
      this.lastFrame = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
        this.lastFrame = now;
        if (this.state === "playing") {
          this.update(dt);
        } else {
          this.time += dt * 0.5;
        }
        this.render();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    update(dt) {
      this.time += dt;

      // Moving platforms
      for (const p of this.platforms) {
        if (!p.move) continue;
        const offset = Math.sin(this.time * p.move.speed) * p.move.amp;
        if (p.move.axis === "y") p.y = p.baseY + offset;
        if (p.move.axis === "x") p.x = p.baseX + offset;
      }

      // Update player
      const fell = this.player.update(
        dt,
        this.input,
        this.platforms,
        this.camoZones,
        this.level.width,
        this.level.height
      );

      if (fell) {
        this.damagePlayer(true);
      }

      // Checkpoints
      for (const cp of this.checkpoints) {
        if (!cp.active && Math.hypot(this.player.x - cp.x, this.player.y + this.player.h - cp.y) < 48) {
          cp.active = true;
          this.player.spawnX = cp.x - 16;
          this.player.spawnY = cp.y - this.player.h - 4;
          this.sfx.checkpoint();
          this.particles.burst(cp.x, cp.y - 24, "#8af5b7", 16, 160);
          this.particles.floatText(cp.x, cp.y - 48, "CHECKPOINT!", "#8af5b7");
        }
      }

      // Bugs
      for (const bug of this.bugs) {
        bug.update(dt, this.time);
        if (bug.collected) continue;
        const px = this.player.x + this.player.w / 2;
        const py = this.player.y + this.player.h / 2;
        const hitBody = Math.hypot(px - bug.x, py - bug.y) < 30;
        const hitTongue =
          this.player.tongue.active &&
          Math.hypot(this.player.tongue.tipX - bug.x, this.player.tongue.tipY - bug.y) < 26;

        if (hitBody || hitTongue) {
          bug.collected = true;
          const pts = hitTongue ? 150 : 100;
          this.score += pts;
          this.sfx.bug();
          this.particles.burst(bug.x, bug.y, "#ffe066", 12, 140);
          this.particles.floatText(bug.x, bug.y - 12, `+${pts}`);
          this.updateHUD();
        }
      }

      // Enemies
      for (const enemy of this.enemies) {
        enemy.update(dt, this.time);
        const b = enemy.getBounds();

        // Tongue stuns enemies
        if (
          this.player.tongue.active &&
          enemy.stunTimer <= 0 &&
          this.player.tongue.tipX > b.x - 10 &&
          this.player.tongue.tipX < b.x + b.w + 10 &&
          this.player.tongue.tipY > b.y - 10 &&
          this.player.tongue.tipY < b.y + b.h + 10
        ) {
          enemy.stun(2.6);
          this.score += 75;
          this.sfx.stun();
          this.particles.burst(enemy.x, enemy.y, "#fff280", 10, 130);
          this.particles.floatText(enemy.x, enemy.y - 18, "STUNNED +75", "#fff280");
          this.updateHUD();
        }

        // Player collision (ignored if camouflaged or enemy stunned)
        if (
          enemy.stunTimer <= 0 &&
          !this.player.camouflaged &&
          this.player.invuln <= 0 &&
          this.player.overlaps(b)
        ) {
          this.damagePlayer(false);
        }
      }

      // Goal Portal
      const goal = this.level.goal;
      if (Math.hypot(this.player.x + this.player.w / 2 - goal.x, this.player.y + this.player.h / 2 - goal.y) < 46) {
        this.score += 300;
        this.sfx.clear();
        this.updateHUD();
        const bugsCaught = this.bugs.filter((b) => b.collected).length;
        if (this.levelIndex + 1 < window.LEVELS.length) {
          this.state = "levelClear";
          this.ui.showLevelClear(this.level.name, this.score, bugsCaught, this.bugs.length);
        } else {
          this.state = "end";
          this.ui.showEnd(true, this.score, bugsCaught, this.bugs.length);
        }
      }

      // Camera smooth follow
      const targetX = this.player.x - this.canvas.width * 0.38;
      const targetY = this.player.y - this.canvas.height * 0.52;
      this.camX += (Math.max(0, Math.min(this.level.width - this.canvas.width, targetX)) - this.camX) * Math.min(1, dt * 6.5);
      this.camY += (Math.max(0, Math.min(this.level.height - this.canvas.height, targetY)) - this.camY) * Math.min(1, dt * 5);

      this.particles.update(dt);
    }

    damagePlayer(fell) {
      this.player.health -= 1;
      this.sfx.hurt();
      this.particles.burst(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, "#ff6b6b", 16, 170);
      this.updateHUD();

      if (this.player.health <= 0) {
        this.state = "end";
        const bugsCaught = this.bugs.filter((b) => b.collected).length;
        this.ui.showEnd(false, this.score, bugsCaught, this.bugs.length);
        return;
      }

      this.player.invuln = 1.6;
      if (fell) {
        this.player.x = this.player.spawnX;
        this.player.y = this.player.spawnY;
        this.player.vx = 0;
        this.player.vy = 0;
      } else {
        this.player.vy = -340;
      }
    }

    updateHUD() {
      const bugsCaught = this.bugs.filter((b) => b.collected).length;
      this.ui.updateHUD({
        health: this.player.health,
        maxHealth: this.player.maxHealth,
        score: this.score,
        level: this.levelIndex + 1,
        totalLevels: window.LEVELS.length,
        bugsCaught,
        totalBugs: this.bugs.length,
        color: this.player.color
      });
    }

    render() {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, this.level.skyTop);
      sky.addColorStop(1, this.level.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Parallax distant mountains
      this.drawParallax(ctx, w, h);

      // Camouflage zones
      for (const z of this.camoZones) {
        const theme = window.COLOR_THEMES[z.color];
        const sx = z.x - this.camX;
        const sy = z.y - this.camY;
        ctx.fillStyle = theme.main + "33";
        ctx.strokeStyle = theme.light + "88";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.fillRect(sx, sy, z.w, z.h);
        ctx.strokeRect(sx, sy, z.w, z.h);
        ctx.setLineDash([]);
        ctx.fillStyle = theme.light + "cc";
        ctx.font = "700 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("CAMO ZONE", sx + z.w / 2, sy + 16);
      }

      // Platforms
      for (const p of this.platforms) {
        this.drawPlatform(ctx, p);
      }

      // Checkpoints
      for (const cp of this.checkpoints) {
        const sx = cp.x - this.camX;
        const sy = cp.y - this.camY;
        ctx.fillStyle = "#5f6e6b";
        ctx.fillRect(sx - 6, sy - 38, 12, 38);
        ctx.fillStyle = cp.active ? "#52f296" : "#a9b7b4";
        ctx.beginPath();
        ctx.arc(sx, sy - 44, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      // Goal Portal
      this.drawGoal(ctx);

      // Entities
      for (const bug of this.bugs) bug.draw(ctx, this.camX, this.camY, this.time);
      for (const enemy of this.enemies) enemy.draw(ctx, this.camX, this.camY, this.time);

      // Player
      this.player.draw(ctx, this.camX, this.camY, this.time);

      // Particles
      this.particles.draw(ctx, this.camX, this.camY);
    }

    drawParallax(ctx, w, h) {
      // Distant hills
      ctx.fillStyle = "rgba(8, 20, 22, 0.28)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 60; x += 60) {
        const wx = x + this.camX * 0.2;
        const y = h - 130 - Math.sin(wx * 0.005) * 45 - Math.cos(wx * 0.011) * 24;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Ambient drifting motes
      ctx.fillStyle = "rgba(255, 245, 180, 0.22)";
      for (let i = 0; i < 16; i++) {
        const x = ((i * 173 - this.camX * 0.15) % w + w) % w;
        const y = (i * 97 + Math.sin(this.time * 0.8 + i) * 25) % (h - 60);
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawPlatform(ctx, p) {
      const sx = p.x - this.camX;
      const sy = p.y - this.camY;

      if (p.color === "stone") {
        ctx.fillStyle = "#2c3d3f";
        ctx.fillRect(sx, sy, p.w, p.h);
        ctx.fillStyle = "#48695f";
        ctx.fillRect(sx, sy, p.w, 12);
        ctx.fillStyle = "#5cb87c";
        ctx.fillRect(sx, sy, p.w, 5);
        return;
      }

      const theme = window.COLOR_THEMES[p.color];
      const solid = this.player.color === p.color;
      ctx.save();
      ctx.globalAlpha = solid ? 1 : 0.28;
      ctx.fillStyle = solid ? theme.main : theme.dark;
      ctx.fillRect(sx, sy, p.w, p.h);
      ctx.strokeStyle = solid ? theme.light : theme.main;
      ctx.lineWidth = solid ? 2.5 : 1.5;
      if (!solid) ctx.setLineDash([5, 5]);
      ctx.strokeRect(sx + 1, sy + 1, p.w - 2, p.h - 2);
      ctx.restore();
    }

    drawGoal(ctx) {
      const g = this.level.goal;
      const sx = g.x - this.camX;
      const sy = g.y - this.camY;
      const pulse = 1 + Math.sin(this.time * 4) * 0.08;

      const grad = ctx.createRadialGradient(sx, sy, 6, sx, sy, 48 * pulse);
      grad.addColorStop(0, "rgba(255, 240, 140, 0.95)");
      grad.addColorStop(0.5, "rgba(82, 242, 150, 0.55)");
      grad.addColorStop(1, "rgba(52, 152, 219, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, 48 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#fff6b0";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, 26 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#fffbe0";
      ctx.font = "800 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("GOAL", sx, sy + 4);
    }
  }

  window.Game = Game;
})();
