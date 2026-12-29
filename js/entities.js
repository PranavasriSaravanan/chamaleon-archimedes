(function () {
  class Bug {
    constructor(x, y) {
      this.baseX = x;
      this.baseY = y;
      this.x = x;
      this.y = y;
      this.r = 9;
      this.phase = Math.random() * Math.PI * 2;
      this.collected = false;
    }

    update(dt, time) {
      if (this.collected) return;
      this.x = this.baseX + Math.sin(time * 2.2 + this.phase) * 10;
      this.y = this.baseY + Math.cos(time * 3.1 + this.phase) * 8;
    }

    draw(ctx, camX, camY, time) {
      if (this.collected) return;
      const sx = this.x - camX;
      const sy = this.y - camY;
      const pulse = 0.75 + Math.sin(time * 6 + this.phase) * 0.25;

      // Glow
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 18 * pulse);
      grad.addColorStop(0, "rgba(255, 238, 120, 0.9)");
      grad.addColorStop(1, "rgba(255, 200, 40, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, 18 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Wings
      const wingY = Math.sin(time * 24 + this.phase) * 4;
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.beginPath();
      ctx.ellipse(sx - 5, sy - 4 + wingY * 0.3, 6, 3, -0.4, 0, Math.PI * 2);
      ctx.ellipse(sx + 5, sy - 4 - wingY * 0.3, 6, 3, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Body
      ctx.fillStyle = "#ffe066";
      ctx.beginPath();
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3a2e00";
      ctx.beginPath();
      ctx.arc(sx + 2, sy - 1, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  class Enemy {
    constructor(def) {
      this.type = def.type;
      this.x = def.x;
      this.y = def.y;
      this.baseY = def.y;
      this.minX = def.minX;
      this.maxX = def.maxX;
      this.speed = def.speed || 70;
      this.dir = 1;
      this.w = def.type === "beetle" ? 34 : 30;
      this.h = def.type === "beetle" ? 24 : 24;
      this.stunTimer = 0;
      this.phase = Math.random() * Math.PI * 2;
    }

    update(dt, time) {
      if (this.stunTimer > 0) {
        this.stunTimer -= dt;
        return;
      }
      this.x += this.dir * this.speed * dt;
      if (this.x < this.minX) {
        this.x = this.minX;
        this.dir = 1;
      } else if (this.x > this.maxX) {
        this.x = this.maxX;
        this.dir = -1;
      }
      if (this.type === "wasp") {
        this.y = this.baseY + Math.sin(time * 4.5 + this.phase) * 14;
      }
    }

    stun(duration = 2.2) {
      this.stunTimer = duration;
    }

    getBounds() {
      return {
        x: this.x - this.w / 2,
        y: this.y - this.h / 2,
        w: this.w,
        h: this.h
      };
    }

    draw(ctx, camX, camY, time) {
      const sx = this.x - camX;
      const sy = this.y - camY;
      ctx.save();
      ctx.translate(sx, sy);
      if (this.dir < 0) ctx.scale(-1, 1);

      if (this.type === "beetle") {
        // Legs
        ctx.strokeStyle = "#2b1620";
        ctx.lineWidth = 2.5;
        const wiggle = this.stunTimer > 0 ? 0 : Math.sin(time * 14) * 3;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 8, 6);
          ctx.lineTo(i * 10 + wiggle, 14);
          ctx.stroke();
        }
        // Shell
        ctx.fillStyle = this.stunTimer > 0 ? "#8e7b9e" : "#c0392b";
        ctx.beginPath();
        ctx.arc(0, 2, 15, Math.PI, 0, false);
        ctx.lineTo(15, 9);
        ctx.lineTo(-15, 9);
        ctx.closePath();
        ctx.fill();
        // Shine
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.beginPath();
        ctx.ellipse(-4, -5, 6, 3, -0.3, 0, Math.PI * 2);
        ctx.fill();
        // Eye
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(10, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111";
        ctx.beginPath();
        ctx.arc(11, 0, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Wasp wings
        const flap = this.stunTimer > 0 ? 0.2 : Math.sin(time * 32) * 0.55;
        ctx.save();
        ctx.translate(-2, -10);
        ctx.rotate(flap);
        ctx.fillStyle = "rgba(235, 250, 255, 0.72)";
        ctx.beginPath();
        ctx.ellipse(-6, -4, 9, 4, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Body
        ctx.fillStyle = this.stunTimer > 0 ? "#9b93ad" : "#f1c40f";
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        // Stripes
        ctx.fillStyle = "#221e28";
        ctx.fillRect(-7, -8, 4, 16);
        ctx.fillRect(0, -8, 4, 16);
        // Eye
        ctx.fillStyle = "#e74c3c";
        ctx.beginPath();
        ctx.arc(9, -2, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stun stars
      if (this.stunTimer > 0) {
        ctx.fillStyle = "#fff280";
        for (let i = 0; i < 3; i++) {
          const a = time * 5 + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 14, -18 + Math.sin(a) * 4, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  class WaterParcel {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.w = 30;
      this.h = 30;
      this.vx = 0;
      this.vy = 0;
      this.splashCooldown = 0;
      this.phase = Math.random() * Math.PI * 2;
    }

    update(dt, platforms, levelWidth, levelHeight) {
      if (this.splashCooldown > 0) this.splashCooldown -= dt;

      // Friction & gravity
      this.vx *= Math.pow(0.08, dt);
      if (Math.abs(this.vx) < 2) this.vx = 0;
      this.vy = Math.min(720, this.vy + 1100 * dt);

      // Move X
      this.x = Math.max(0, Math.min(levelWidth - this.w, this.x + this.vx * dt));

      // Move & collide Y with solid stone or matching surfaces
      const prevBottom = this.y + this.h;
      this.y += this.vy * dt;
      for (const p of platforms) {
        if (
          this.x < p.x + p.w &&
          this.x + this.w > p.x &&
          this.y < p.y + p.h &&
          this.y + this.h > p.y
        ) {
          if (this.vy >= 0 && prevBottom <= p.y + 18) {
            this.y = p.y - this.h;
            this.vy = 0;
            if (p.dx) this.x = Math.max(0, Math.min(levelWidth - this.w, this.x + p.dx));
          }
        }
      }

      if (this.y > levelHeight + 80) {
        this.vy = 0;
        this.y = levelHeight - 120;
      }
    }

    push(amount) {
      this.vx = amount;
    }

    draw(ctx, camX, camY, time) {
      const sx = this.x - camX;
      const sy = this.y - camY;
      const wobble = Math.sin(time * 4 + this.phase) * 1.2;

      // Soft aqua aura
      const grad = ctx.createRadialGradient(
        sx + this.w / 2,
        sy + this.h / 2,
        4,
        sx + this.w / 2,
        sy + this.h / 2,
        28
      );
      grad.addColorStop(0, "rgba(80, 210, 255, 0.55)");
      grad.addColorStop(1, "rgba(80, 210, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx + this.w / 2, sy + this.h / 2, 28, 0, Math.PI * 2);
      ctx.fill();

      // Translucent water parcel body
      const bodyGrad = ctx.createLinearGradient(sx, sy, sx + this.w, sy + this.h);
      bodyGrad.addColorStop(0, "rgba(155, 235, 255, 0.92)");
      bodyGrad.addColorStop(0.5, "rgba(52, 168, 235, 0.88)");
      bodyGrad.addColorStop(1, "rgba(22, 108, 175, 0.94)");
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = "#d9f6ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx + wobble * 0.3, sy, this.w, this.h, 8);
      ctx.fill();
      ctx.stroke();

      // Golden/leaf parcel strap
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(sx + this.w / 2 - 2.5 + wobble * 0.3, sy + 1, 5, this.h - 2);
      ctx.fillRect(sx + 1 + wobble * 0.3, sy + this.h / 2 - 2, this.w - 2, 4);

      // Glossy highlight & inner droplet icon
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.beginPath();
      ctx.ellipse(sx + 9, sy + 8, 5, 2.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  class ArchimedesMechanism {
    constructor(def) {
      this.x = def.x;         // bottom intake center X
      this.y = def.y;         // bottom intake center Y
      this.endX = def.endX;   // top discharge center X
      this.endY = def.endY;   // top discharge center Y
      this.radius = def.radius || 22;
      this.spinSpeed = def.spinSpeed || 3.2;
      this.phase = 0;
      this.boostTimer = 0;
      this.angle = Math.atan2(this.endY - this.y, this.endX - this.x);
      this.length = Math.hypot(this.endX - this.x, this.endY - this.y);
    }

    boost() {
      this.boostTimer = 2.5;
    }

    rotate(deltaRad) {
      this.angle = Math.max(-Math.PI + 0.35, Math.min(-0.25, this.angle + deltaRad));
      this.endX = this.x + Math.cos(this.angle) * this.length;
      this.endY = this.y + Math.sin(this.angle) * this.length;
    }

    update(dt, waterParcels, particles) {
      if (this.boostTimer > 0) this.boostTimer -= dt;
      const mult = this.boostTimer > 0 ? 2.1 : 1;
      this.phase += dt * this.spinSpeed * mult;

      const ux = (this.endX - this.x) / this.length;
      const uy = (this.endY - this.y) / this.length;

      for (const wp of waterParcels) {
        const cx = wp.x + wp.w / 2;
        const cy = wp.y + wp.h / 2;
        // Project parcel center onto screw axis
        const relX = cx - this.x;
        const relY = cy - this.y;
        const proj = relX * ux + relY * uy;
        const perp = Math.abs(-relX * uy + relY * ux);

        if (proj >= -28 && proj <= this.length + 10 && perp <= this.radius + 20) {
          // Lift water parcel smoothly up along the rotating Archimedes screw
          const liftSpeed = 88 * mult;
          wp.x += ux * liftSpeed * dt;
          wp.y += uy * liftSpeed * dt;
          wp.vx = ux * 45;
          wp.vy = uy * 45;

          // Release with a gentle arc at the top discharge
          if (proj >= this.length - 8) {
            wp.vx = ux * 155;
            wp.vy = -170;
            if (particles && wp.splashCooldown <= 0) {
              wp.splashCooldown = 0.45;
              particles.burst(this.endX, this.endY, "#8ce8ff", 8, 120);
            }
          }
        }
      }
    }

    draw(ctx, camX, camY, activeColor = "green") {
      const theme = window.COLOR_THEMES[activeColor] || window.COLOR_THEMES.green;
      const sx = this.x - camX;
      const sy = this.y - camY;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(this.angle);

      // Wooden/stone trough backing with pigment-reactive trim
      ctx.fillStyle = "rgba(44, 34, 28, 0.78)";
      ctx.strokeStyle = theme.main;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-8, -this.radius, this.length + 16, this.radius * 2, 10);
      ctx.fill();
      ctx.stroke();

      // Rotating bronze central shaft
      ctx.fillStyle = "#8c6239";
      ctx.fillRect(-4, -5, this.length + 8, 10);

      // Animated helical Archimedes screw blades (shift color with pigment!)
      const bladeSpacing = 22;
      const scroll = ((this.phase * 14) % bladeSpacing + bladeSpacing) % bladeSpacing;
      ctx.strokeStyle = this.boostTimer > 0 ? "#ffe066" : theme.light;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      for (let x = scroll - bladeSpacing; x < this.length + 4; x += bladeSpacing) {
        if (x < -4 || x > this.length + 4) continue;
        ctx.beginPath();
        ctx.moveTo(x - 6, -this.radius + 5);
        ctx.lineTo(x + 8, this.radius - 5);
        ctx.stroke();
      }

      // Rotating crank gear wheel at intake
      ctx.save();
      ctx.translate(0, 0);
      ctx.rotate(this.phase);
      ctx.strokeStyle = theme.main;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 12);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }
  }

  class Cistern {
    constructor(def) {
      this.x = def.x;
      this.y = def.y;
      this.w = def.w || 84;
      this.h = def.h || 42;
      this.capacity = def.capacity || 2;
      this.filled = 0;
      this.visualFill = 0;
    }

    isFull() {
      return this.filled >= this.capacity;
    }

    receiveParcel(wp) {
      if (this.isFull()) return false;
      const cx = wp.x + wp.w / 2;
      const cy = wp.y + wp.h / 2;
      if (cx > this.x && cx < this.x + this.w && cy > this.y - 10 && cy < this.y + this.h + 10) {
        this.filled += 1;
        return true;
      }
      return false;
    }

    update(dt) {
      const target = this.filled / this.capacity;
      this.visualFill += (target - this.visualFill) * Math.min(1, dt * 6);
    }

    draw(ctx, camX, camY, time) {
      const sx = this.x - camX;
      const sy = this.y - camY;

      // Stone basin interior
      ctx.fillStyle = "#1c2a2d";
      ctx.fillRect(sx + 6, sy + 6, this.w - 12, this.h - 10);

      // Animated aqua water level
      if (this.visualFill > 0.01) {
        const waterH = (this.h - 14) * this.visualFill;
        const wy = sy + this.h - 6 - waterH;
        const wGrad = ctx.createLinearGradient(sx, wy, sx, sy + this.h - 6);
        wGrad.addColorStop(0, "#7ce8ff");
        wGrad.addColorStop(1, "#1e7ec9");
        ctx.fillStyle = wGrad;
        ctx.fillRect(sx + 7, wy, this.w - 14, waterH);

        // Shimmering water surface wave
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.fillRect(sx + 7, wy + Math.sin(time * 4) * 1.2, this.w - 14, 3);
      }

      // Carved stone walls
      ctx.strokeStyle = this.isFull() ? "#52f296" : "#8aa19e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy + this.h);
      ctx.lineTo(sx + this.w, sy + this.h);
      ctx.lineTo(sx + this.w, sy);
      ctx.stroke();

      // Label / fill counter
      ctx.fillStyle = this.isFull() ? "#8af5b7" : "#d9f6ff";
      ctx.font = "800 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        this.isFull() ? "FULL" : `${this.filled} / ${this.capacity}`,
        sx + this.w / 2,
        sy - 8
      );
    }
  }

  class PredatorEye {
    constructor(def) {
      this.x = def.x;
      this.y = def.y;
      this.color = def.color || "green";
      this.range = def.range || 125;
      this.alertLevel = 0; // 0 = calm, 1 = full alert
      this.blinkTimer = 2 + Math.random() * 3;
      this.isBlinking = false;
      this.detected = false;
      this.lookX = 0;
      this.lookY = 0;
    }

    update(dt, player) {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.isBlinking = !this.isBlinking;
        this.blinkTimer = this.isBlinking ? 0.14 : 2.2 + Math.random() * 2.5;
      }

      const px = player.x + player.w / 2;
      const py = player.y + player.h / 2;
      const dx = px - this.x;
      const dy = py - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      this.lookX = (dx / dist) * 3.2;
      this.lookY = (dy / dist) * 2.2;

      const camouflagedMatch = player.color === this.color || player.camouflaged;
      const inRange = dist < this.range;
      this.detected = inRange && !camouflagedMatch;

      if (this.detected) {
        this.alertLevel = Math.min(1, this.alertLevel + dt * 2.6);
      } else {
        this.alertLevel = Math.max(0, this.alertLevel - dt * 1.8);
      }

      return this.alertLevel >= 1 && player.invuln <= 0;
    }

    draw(ctx, camX, camY, time) {
      const theme = window.COLOR_THEMES[this.color] || window.COLOR_THEMES.green;
      const sx = this.x - camX;
      const sy = this.y - camY;
      const alert = this.alertLevel > 0.15;
      const eyeColor = alert ? "#ff4d4d" : theme.light;

      // Subtle detection radius warning ring
      if (alert) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 77, 77, ${0.18 + this.alertLevel * 0.4})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(sx, sy, this.range * (0.88 + Math.sin(time * 8) * 0.04), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Shadow bush backdrop
      ctx.fillStyle = "rgba(8, 20, 18, 0.72)";
      ctx.beginPath();
      ctx.ellipse(sx, sy, 26, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Blinking predator eyes pair
      const eyeH = this.isBlinking ? 1.5 : 6.5;
      for (const offset of [-10, 10]) {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.ellipse(sx + offset, sy, 6.5, eyeH, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!this.isBlinking) {
          // Vertical slit pupil tracking player
          ctx.fillStyle = "#12080a";
          ctx.beginPath();
          ctx.ellipse(sx + offset + this.lookX * 0.5, sy + this.lookY * 0.4, 2, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Animated exclamation warning indicator
      if (alert) {
        const bounce = Math.sin(time * 14) * 3;
        ctx.fillStyle = "#ff4d4d";
        ctx.font = "900 18px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", sx, sy - 22 + bounce);
      }
    }
  }

  window.Bug = Bug;
  window.Enemy = Enemy;
  window.WaterParcel = WaterParcel;
  window.ArchimedesMechanism = ArchimedesMechanism;
  window.Cistern = Cistern;
  window.PredatorEye = PredatorEye;
})();
