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

  window.Bug = Bug;
  window.Enemy = Enemy;
  window.WaterParcel = WaterParcel;
})();
