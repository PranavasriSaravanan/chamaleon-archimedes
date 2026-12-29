(function () {
  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.texts = [];
    }

    clear() {
      this.particles = [];
      this.texts = [];
    }

    burst(x, y, color, count = 10, speed = 150) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const spd = speed * (0.45 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 40,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
          size: 2.5 + Math.random() * 3.5,
          color
        });
      }
    }

    floatText(x, y, text, color = "#ffe066") {
      this.texts.push({
        x,
        y,
        vy: -52,
        text,
        color,
        life: 0.85,
        maxLife: 0.85
      });
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.y += t.vy * dt;
        t.life -= dt;
        if (t.life <= 0) this.texts.splice(i, 1);
      }
    }

    draw(ctx, camX, camY) {
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - camX, p.y - camY, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.font = "700 15px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const t of this.texts) {
        ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.fillText(t.text, t.x - camX + 1, t.y - camY + 1);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x - camX, t.y - camY);
      }
      ctx.globalAlpha = 1;
    }
  }

  window.ParticleSystem = ParticleSystem;
})();
