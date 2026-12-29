(function () {
  class Game {
    constructor(canvas, ui) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ui = ui;
      this.sfx = new window.SoundFX();
      this.particles = new window.ParticleSystem();

      this.viewW = 960;
      this.viewH = 540;
      this.dpr = 1;
      this.rafId = null;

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
        jumpHeld: false,
        onJump: () => this.sfx.jump()
      };

      this.resizeCanvas();
      window.addEventListener("resize", () => this.resizeCanvas());
      this.loadLevel(0, false);
      this.bindLoop();
    }

    resizeCanvas() {
      const rect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(this.viewW * this.dpr);
      const targetH = Math.round(this.viewH * this.dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
      this.displayW = rect.width || this.viewW;
      this.displayH = rect.height || this.viewH;
    }

    setState(nextState) {
      this.state = nextState;
      if (nextState === "playing" || nextState === "paused" || nextState === "title") {
        this.ui.showScreen(nextState);
      }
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
      this.waterParcels = (def.waterParcels || []).map((wp) => new window.WaterParcel(wp.x, wp.y));
      this.mechanisms = (def.mechanisms || []).map((m) => new window.ArchimedesMechanism(m));
      this.cisterns = (def.cisterns || []).map((c) => new window.Cistern(c));
      this.predatorEyes = (def.predatorEyes || []).map((pe) => new window.PredatorEye(pe));
      this.player = new window.Player(def.spawn.x, def.spawn.y);
      this.particles.clear();

      this.camX = 0;
      this.camY = Math.max(0, def.height - this.viewH);
      this.timeLeft = def.timeLimit || (90 + index * 15);
      this.updateHUD();
    }

    startNewGame() {
      this.loadLevel(0, false);
      this.sfx.ensure();
      this.sfx.startMusic();
      this.setState("playing");
      this.updateHUD();
    }

    nextLevel() {
      if (this.levelIndex + 1 < window.LEVELS.length) {
        this.loadLevel(this.levelIndex + 1, true);
        this.setState("playing");
        this.updateHUD();
      } else {
        this.startNewGame();
      }
    }

    restartLevel() {
      this.loadLevel(this.levelIndex, true);
      this.setState("playing");
      this.updateHUD();
    }

    togglePause() {
      if (this.state === "playing") {
        this.setState("paused");
      } else if (this.state === "paused") {
        this.setState("playing");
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

    rotateNearestMechanism(deltaRad) {
      if (this.state !== "playing" || !this.mechanisms.length) return;
      let nearest = null;
      let bestDist = Infinity;
      const px = this.player.x + this.player.w / 2;
      const py = this.player.y + this.player.h / 2;
      for (const m of this.mechanisms) {
        const d = Math.hypot(px - m.x, py - m.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = m;
        }
      }
      if (nearest) {
        nearest.rotate(deltaRad);
        this.sfx.rotate();
      }
    }

    shootTongueAtScreen(clientX, clientY) {
      if (this.state !== "playing") return;
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.viewW / rect.width;
      const scaleY = this.viewH / rect.height;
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
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
        this.lastFrame = now;
        if (this.state === "playing") {
          this.update(dt);
        } else {
          this.time += dt * 0.5;
        }
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    update(dt) {
      this.time += dt;

      // Countdown timer
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.state = "end";
        const bugsCaught = this.bugs.filter((b) => b.collected).length;
        this.sfx.hurt();
        this.ui.showEnd(false, this.score, bugsCaught, this.bugs.length, "Time Ran Out!");
        return;
      }
      this.updateHUD();

      // Moving & unstable floor tiles
      for (const p of this.platforms) {
        p.dx = 0;
        p.dy = 0;
        if (p.move) {
          const prevX = p.x;
          const prevY = p.y;
          const offset = Math.sin(this.time * p.move.speed) * p.move.amp;
          if (p.move.axis === "y") p.y = p.baseY + offset;
          if (p.move.axis === "x") p.x = p.baseX + offset;
          p.dx = p.x - prevX;
          p.dy = p.y - prevY;
        }
        if (p.unstable) {
          if (p.crumbling) {
            p.crumbleTimer -= dt;
            if (Math.random() < dt * 10) {
              this.particles.burst(p.x + Math.random() * p.w, p.y + p.h, "#d4a373", 1, 60);
            }
            if (p.crumbleTimer <= 0) {
              p.crumbling = false;
              p.broken = true;
              p.respawnTimer = 4.5;
              this.particles.burst(p.x + p.w / 2, p.y + p.h / 2, "#b5835a", 16, 170);
            }
          } else if (p.broken) {
            p.respawnTimer -= dt;
            if (p.respawnTimer <= 0) {
              p.broken = false;
            }
          }
        }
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

      // Rotating Archimedes screw mechanisms (lift & move water parcels)
      for (const m of this.mechanisms) {
        m.update(dt, this.waterParcels, this.particles);
        if (
          this.player.tongue.active &&
          Math.hypot(this.player.tongue.tipX - m.x, this.player.tongue.tipY - m.y) < 34
        ) {
          m.boost();
        }
      }

      // Water parcels (movable interactive jungle objects)
      for (let i = 0; i < this.waterParcels.length; i++) {
        const wp = this.waterParcels[i];
        wp.update(dt, this.platforms, this.level.width, this.level.height);

        // Water parcel <-> water parcel separation
        for (let j = i + 1; j < this.waterParcels.length; j++) {
          const other = this.waterParcels[j];
          if (
            wp.x < other.x + other.w &&
            wp.x + wp.w > other.x &&
            wp.y < other.y + other.h &&
            wp.y + wp.h > other.y
          ) {
            const overlapX = Math.min(wp.x + wp.w - other.x, other.x + other.w - wp.x);
            const push = overlapX / 2 + 0.5;
            if (wp.x <= other.x) {
              wp.x -= push;
              other.x += push;
            } else {
              wp.x += push;
              other.x -= push;
            }
          }
        }

        // Player <-> water parcel (stand on top OR push horizontally)
        if (this.player.overlaps(wp)) {
          const playerBottom = this.player.y + this.player.h;
          if (this.player.vy >= 0 && playerBottom - this.player.vy * dt <= wp.y + 12) {
            this.player.y = wp.y - this.player.h;
            this.player.vy = 0;
            this.player.onGround = true;
          } else {
            const playerCenter = this.player.x + this.player.w / 2;
            const wpCenter = wp.x + wp.w / 2;
            const dir = playerCenter <= wpCenter ? 1 : -1;
            wp.push(dir * Math.max(120, Math.abs(this.player.vx) * 1.15));
            if (dir > 0) this.player.x = wp.x - this.player.w;
            else this.player.x = wp.x + wp.w;
          }
        }

        // Water parcel <-> enemy (moving parcel splashes & stuns enemies)
        if (Math.abs(wp.vx) > 65 || Math.abs(wp.vy) > 65) {
          for (const enemy of this.enemies) {
            if (enemy.stunTimer > 0) continue;
            const b = enemy.getBounds();
            if (
              wp.x < b.x + b.w &&
              wp.x + wp.w > b.x &&
              wp.y < b.y + b.h &&
              wp.y + wp.h > b.y
            ) {
              enemy.stun(2.8);
              this.score += 100;
              this.sfx.stun();
              this.particles.burst(enemy.x, enemy.y, "#7ce8ff", 12, 150);
              this.particles.floatText(enemy.x, enemy.y - 18, "SPLASH STUN +100", "#7ce8ff");
              this.updateHUD();
            }
          }
        }

        // Pull/nudge parcel with sticky tongue & splash bonus
        if (
          this.player.tongue.active &&
          wp.splashCooldown <= 0 &&
          this.player.tongue.tipX > wp.x - 8 &&
          this.player.tongue.tipX < wp.x + wp.w + 8 &&
          this.player.tongue.tipY > wp.y - 8 &&
          this.player.tongue.tipY < wp.y + wp.h + 8
        ) {
          wp.splashCooldown = 0.65;
          wp.push(this.player.facing * -210);
          wp.vy = -190;
          this.score += 50;
          this.sfx.splash();
          this.particles.burst(wp.x + wp.w / 2, wp.y + wp.h / 2, "#7ce8ff", 12, 150);
          this.particles.floatText(wp.x + wp.w / 2, wp.y - 12, "SPLASH +50", "#7ce8ff");
          this.updateHUD();
        }
      }

      // Upper cisterns (collect lifted water parcels)
      for (const c of this.cisterns) {
        c.update(dt);
        for (let i = this.waterParcels.length - 1; i >= 0; i--) {
          const wp = this.waterParcels[i];
          if (c.receiveParcel(wp)) {
            this.waterParcels.splice(i, 1);
            const pts = c.isFull() ? 350 : 200;
            this.score += pts;
            this.sfx.checkpoint();
            this.particles.burst(c.x + c.w / 2, c.y + 8, "#7ce8ff", 18, 170);
            this.particles.floatText(
              c.x + c.w / 2,
              c.y - 18,
              c.isFull() ? `CISTERN FULL +${pts}!` : `FILLED +${pts}`,
              c.isFull() ? "#8af5b7" : "#7ce8ff"
            );
            this.updateHUD();
          }
        }
      }

      // Camouflage predator eyes (animated warning & detection)
      for (const eye of this.predatorEyes) {
        if (eye.update(dt, this.player)) {
          eye.alertLevel = 0;
          this.damagePlayer(false);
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
        const timeBonus = Math.floor(this.timeLeft) * 10;
        this.score += 300 + timeBonus;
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

      // Camera smooth follow (exponential damping for smooth motion)
      const targetX = this.player.x - this.viewW * 0.38;
      const targetY = this.player.y - this.viewH * 0.52;
      const maxCamX = Math.max(0, this.level.width - this.viewW);
      const maxCamY = Math.max(0, this.level.height - this.viewH);
      const dampX = 1 - Math.exp(-7 * dt);
      const dampY = 1 - Math.exp(-5.5 * dt);
      this.camX += (Math.max(0, Math.min(maxCamX, targetX)) - this.camX) * dampX;
      this.camY += (Math.max(0, Math.min(maxCamY, targetY)) - this.camY) * dampY;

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
      const waterFilled = this.cisterns.reduce((sum, c) => sum + c.filled, 0);
      const waterCapacity = this.cisterns.reduce((sum, c) => sum + c.capacity, 0);
      this.ui.updateHUD({
        health: this.player.health,
        maxHealth: this.player.maxHealth,
        score: this.score,
        level: this.levelIndex + 1,
        totalLevels: window.LEVELS.length,
        bugsCaught,
        totalBugs: this.bugs.length,
        waterFilled,
        waterCapacity,
        color: this.player.color,
        timeLeft: this.timeLeft
      });
    }

    render() {
      const ctx = this.ctx;
      const w = this.viewW;
      const h = this.viewH;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, this.level.skyTop);
      sky.addColorStop(1, this.level.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Parallax chromatic jungle scenery
      this.drawParallax(ctx, w, h);

      // Hanging canopy vines (background layer)
      this.drawVines(ctx, w, h);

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

      // In-world guided instruction signs (beginner-friendly stage hints)
      if (this.level.hints) {
        ctx.save();
        ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        for (const h of this.level.hints) {
          const hx = h.x - this.camX;
          const hy = h.y - this.camY;
          const padX = 10;
          const tw = ctx.measureText(h.text).width + padX * 2;
          ctx.fillStyle = "rgba(12, 28, 24, 0.78)";
          ctx.strokeStyle = "rgba(138, 245, 183, 0.55)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(hx - tw / 2, hy - 14, tw, 24, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#e8fff1";
          ctx.fillText(h.text, hx, hy + 2);
        }
        ctx.restore();
      }

      // Entities
      for (const eye of this.predatorEyes) eye.draw(ctx, this.camX, this.camY, this.time);
      for (const c of this.cisterns) c.draw(ctx, this.camX, this.camY, this.time);
      for (const m of this.mechanisms) m.draw(ctx, this.camX, this.camY, this.player.color);
      for (const wp of this.waterParcels) wp.draw(ctx, this.camX, this.camY, this.time);
      for (const bug of this.bugs) bug.draw(ctx, this.camX, this.camY, this.time);
      for (const enemy of this.enemies) enemy.draw(ctx, this.camX, this.camY, this.time);

      // Player
      this.player.draw(ctx, this.camX, this.camY, this.time);

      // Particles
      this.particles.draw(ctx, this.camX, this.camY);
    }

    drawParallax(ctx, w, h) {
      // Soft diagonal jungle sunbeams
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const bx = ((i * 310 - this.camX * 0.08) % (w + 320) + (w + 320)) % (w + 320) - 160;
        const beamGrad = ctx.createLinearGradient(bx, 0, bx + 110, h);
        beamGrad.addColorStop(0, "rgba(255, 244, 179, 0.14)");
        beamGrad.addColorStop(0.65, "rgba(120, 245, 185, 0.05)");
        beamGrad.addColorStop(1, "rgba(255, 244, 179, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 90, 0);
        ctx.lineTo(bx + 240, h);
        ctx.lineTo(bx + 110, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Far mountain ridge
      ctx.fillStyle = "rgba(12, 36, 40, 0.42)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 60; x += 60) {
        const wx = x + this.camX * 0.12;
        const y = h - 185 - Math.sin(wx * 0.004) * 52 - Math.cos(wx * 0.009) * 28;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Mid-ground tropical tree trunks & leafy canopies
      const trunkSpan = 190;
      const startIdx = Math.floor((this.camX * 0.25) / trunkSpan) - 1;
      for (let i = startIdx; i < startIdx + Math.ceil(w / trunkSpan) + 3; i++) {
        const tx = i * trunkSpan - this.camX * 0.25;
        const sway = Math.sin(this.time * 0.9 + i) * 3;
        const trunkW = 18 + (Math.abs(i * 7) % 14);
        const topY = 85 + (Math.abs(i * 29) % 70);

        // Trunk
        ctx.fillStyle = "rgba(28, 52, 44, 0.62)";
        ctx.fillRect(tx - trunkW / 2, topY, trunkW, h - topY);

        // Chromatic canopy dome
        const canopyColors = ["rgba(38, 128, 86, 0.65)", "rgba(46, 152, 102, 0.58)", "rgba(34, 118, 112, 0.6)"];
        ctx.fillStyle = canopyColors[Math.abs(i) % canopyColors.length];
        ctx.beginPath();
        ctx.ellipse(tx + sway, topY + 8, 68, 38, 0, 0, Math.PI * 2);
        ctx.ellipse(tx - 38 + sway, topY + 26, 44, 26, 0, 0, Math.PI * 2);
        ctx.ellipse(tx + 40 + sway, topY + 24, 46, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Near jungle bush silhouette
      ctx.fillStyle = "rgba(18, 64, 48, 0.52)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 48; x += 48) {
        const wx = x + this.camX * 0.4;
        const y = h - 72 - Math.abs(Math.sin(wx * 0.015)) * 34 - Math.cos(wx * 0.03) * 10;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Ambient drifting golden pollen & chromatic fireflies
      for (let i = 0; i < 20; i++) {
        const x = ((i * 173 - this.camX * 0.15) % w + w) % w;
        const y = (i * 97 + Math.sin(this.time * 0.9 + i) * 24) % (h - 50);
        const colors = ["rgba(255, 240, 140, 0.38)", "rgba(110, 245, 175, 0.32)", "rgba(120, 210, 255, 0.28)"];
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawVines(ctx, w, h) {
      const theme = window.COLOR_THEMES[this.player ? this.player.color : "green"];
      const spacing = 160;
      const startIdx = Math.floor((this.camX * 0.55) / spacing) - 1;
      for (let i = startIdx; i < startIdx + Math.ceil(w / spacing) + 3; i++) {
        const vx = i * spacing - this.camX * 0.55 + ((Math.abs(i * 37) % 50) - 25);
        const len = 110 + (Math.abs(i * 53) % 130);
        const sway = Math.sin(this.time * 1.4 + i * 1.7) * 14;

        ctx.strokeStyle = i % 2 === 0 ? theme.main + "a6" : theme.light + "88";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(vx, -6);
        ctx.quadraticCurveTo(vx + sway * 0.6, len * 0.5, vx + sway, len);
        ctx.stroke();

        // Vine leaves (shift tint with active pigment)
        const leafCount = Math.floor(len / 34);
        for (let l = 1; l <= leafCount; l++) {
          const t = l / (leafCount + 0.5);
          const lx = vx + sway * t * t;
          const ly = len * t;
          const side = l % 2 === 0 ? 1 : -1;
          ctx.fillStyle = l % 3 === 0 ? theme.light : theme.main;
          ctx.beginPath();
          ctx.ellipse(lx + side * 8, ly, 8, 4, side * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawPlatform(ctx, p) {
      if (p.broken) return;
      let sx = p.x - this.camX;
      let sy = p.y - this.camY;
      if (p.crumbling) {
        const intensity = 1.5 + (2.0 - Math.max(0, p.crumbleTimer)) * 2.2;
        sx += (Math.random() - 0.5) * intensity;
        sy += (Math.random() - 0.5) * intensity;
      }

      if (p.color === "stone") {
        // Ancient stone block body
        const stoneGrad = ctx.createLinearGradient(sx, sy, sx, sy + p.h);
        stoneGrad.addColorStop(0, "#465e5b");
        stoneGrad.addColorStop(0.25, "#334747");
        stoneGrad.addColorStop(1, "#223032");
        ctx.fillStyle = stoneGrad;
        ctx.fillRect(sx, sy, p.w, p.h);

        // Carved stone brick grid
        ctx.strokeStyle = "rgba(15, 24, 24, 0.42)";
        ctx.lineWidth = 1.5;
        const brickW = 48;
        const brickH = 26;
        for (let row = 0; row * brickH < p.h; row++) {
          const by = sy + row * brickH;
          if (row > 0) {
            ctx.beginPath();
            ctx.moveTo(sx, by);
            ctx.lineTo(sx + p.w, by);
            ctx.stroke();
          }
          const offset = (row % 2) * (brickW / 2);
          for (let x = offset; x < p.w; x += brickW) {
            if (x <= 0) continue;
            ctx.beginPath();
            ctx.moveTo(sx + x, by);
            ctx.lineTo(sx + x, Math.min(sy + p.h, by + brickH));
            ctx.stroke();
          }
        }

        // Lush mossy grass cap
        ctx.fillStyle = "#2ecc71";
        ctx.fillRect(sx, sy, p.w, 8);
        ctx.fillStyle = "#76f2a4";
        ctx.fillRect(sx, sy, p.w, 3);

        // Tropical grass tufts & small chromatic flowers along the ledge
        const seed = Math.floor(p.x / 10);
        for (let x = 18; x < p.w - 18; x += 38) {
          const fx = sx + x;
          // Hanging moss/vine tab
          ctx.fillStyle = "#249c57";
          ctx.beginPath();
          ctx.arc(fx + 6, sy + 9, 5, 0, Math.PI);
          ctx.fill();

          // Small fern blade
          ctx.fillStyle = "#3ae37d";
          ctx.beginPath();
          ctx.ellipse(fx - 4, sy - 4, 3, 7, -0.35, 0, Math.PI * 2);
          ctx.ellipse(fx + 2, sy - 5, 3, 8, 0.35, 0, Math.PI * 2);
          ctx.fill();

          // Occasional tropical flower
          if ((Math.floor(x / 38) + seed) % 3 === 0) {
            const flowerColors = ["#ff6b8b", "#ffd166", "#5cc4ff"];
            ctx.fillStyle = flowerColors[(Math.floor(x / 38) + seed) % flowerColors.length];
            ctx.beginPath();
            ctx.arc(fx, sy - 8, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#fff8c4";
            ctx.beginPath();
            ctx.arc(fx, sy - 8, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        return;
      }

      const theme = window.COLOR_THEMES[p.color];
      const solid = this.player.color === p.color;
      ctx.save();
      ctx.globalAlpha = solid ? 1 : 0.3;

      if (p.style === "wood") {
        // Wooden plank jungle structure with rope lashings
        ctx.fillStyle = "#8a562d";
        ctx.fillRect(sx, sy, p.w, p.h);
        // Plank segments & grain
        ctx.strokeStyle = "#4d2c12";
        ctx.lineWidth = 2;
        for (let x = 0; x < p.w; x += 28) {
          ctx.strokeRect(sx + x + 1, sy + 1, Math.min(28, p.w - x) - 2, p.h - 2);
        }
        // Chromatic top trim so player immediately sees solidity color
        ctx.fillStyle = solid ? theme.main : theme.dark;
        ctx.fillRect(sx, sy, p.w, 5);
        // Rope bindings at edges
        ctx.fillStyle = "#d9c28c";
        ctx.fillRect(sx + 8, sy, 6, p.h);
        ctx.fillRect(sx + p.w - 14, sy, 6, p.h);
        ctx.restore();
        return;
      }

      if (p.style === "vine") {
        // Interwoven jungle vine ledge with dangling tendrils
        const vGrad = ctx.createLinearGradient(sx, sy, sx, sy + p.h);
        vGrad.addColorStop(0, solid ? theme.light : theme.main);
        vGrad.addColorStop(0.5, solid ? theme.main : theme.dark);
        vGrad.addColorStop(1, theme.dark);
        ctx.fillStyle = vGrad;
        ctx.beginPath();
        ctx.roundRect(sx, sy, p.w, p.h, 10);
        ctx.fill();
        // Diagonal vine wrap lines
        ctx.strokeStyle = "rgba(10, 50, 28, 0.45)";
        ctx.lineWidth = 2;
        for (let x = 14; x < p.w - 8; x += 24) {
          ctx.beginPath();
          ctx.moveTo(sx + x, sy + 2);
          ctx.lineTo(sx + x + 10, sy + p.h - 2);
          ctx.stroke();
        }
        // Dangling vine tendrils underneath
        ctx.strokeStyle = solid ? theme.main : theme.dark;
        ctx.lineWidth = 2.5;
        for (let x = 26; x < p.w - 20; x += 48) {
          const sway = Math.sin(this.time * 2.2 + x) * 4;
          ctx.beginPath();
          ctx.moveTo(sx + x, sy + p.h - 2);
          ctx.quadraticCurveTo(sx + x + sway, sy + p.h + 12, sx + x + sway * 1.4, sy + p.h + 22);
          ctx.stroke();
        }
        if (!solid) {
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = theme.main;
          ctx.strokeRect(sx + 1, sy + 1, p.w - 2, p.h - 2);
        }
        ctx.restore();
        return;
      }

      const pGrad = ctx.createLinearGradient(sx, sy, sx, sy + p.h);
      pGrad.addColorStop(0, solid ? theme.light : theme.main);
      pGrad.addColorStop(0.3, solid ? theme.main : theme.dark);
      pGrad.addColorStop(1, theme.dark);
      ctx.fillStyle = pGrad;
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
