(function () {
  const GRAVITY = 1280;
  const MOVE_SPEED = 275;
  const GROUND_ACCEL = 2200;
  const GROUND_DECEL = 2400;
  const AIR_ACCEL = 1550;
  const AIR_DECEL = 650;
  const JUMP_VEL = -545;
  const COYOTE_TIME = 0.11;
  const JUMP_BUFFER_TIME = 0.12;
  const TONGUE_DURATION = 0.22;

  class Player {
    constructor(x, y) {
      this.spawnX = x;
      this.spawnY = y;
      this.w = 40;
      this.h = 30;
      this.reset(x, y);
    }

    reset(x = this.spawnX, y = this.spawnY) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.onGround = false;
      this.color = "green";
      this.health = 3;
      this.maxHealth = 3;
      this.invuln = 0;
      this.camouflaged = false;
      this.walkCycle = 0;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.tongue = {
        active: false,
        timer: 0,
        targetX: 0,
        targetY: 0,
        tipX: 0,
        tipY: 0,
        dirX: 1,
        dirY: 0,
        maxLen: 165
      };
    }

    setColor(color, sfx, particles) {
      if (this.color === color) return;
      this.color = color;
      if (sfx) sfx.shift(color);
      if (particles) {
        const theme = window.COLOR_THEMES[color];
        particles.burst(this.x + this.w / 2, this.y + this.h / 2, theme.light, 12, 130);
        particles.floatText(this.x + this.w / 2, this.y - 16, `${theme.name.toUpperCase()} SHIFT`, theme.light);
      }
    }

    shootTongue(aimX, aimY, sfx) {
      if (this.tongue.active) return;
      const mouthX = this.x + this.w / 2 + this.facing * 14;
      const mouthY = this.y + 12;
      let dx = this.facing;
      let dy = 0;

      if (typeof aimX === "number" && typeof aimY === "number") {
        dx = aimX - mouthX;
        dy = aimY - mouthY;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;
        this.facing = dx >= 0 ? 1 : -1;
      }

      this.tongue.active = true;
      this.tongue.timer = 0;
      this.tongue.dirX = dx;
      this.tongue.dirY = dy;
      this.tongue.maxLen = this.color === "amber" ? 210 : 165;
      this.tongue.tipX = mouthX;
      this.tongue.tipY = mouthY;
      if (sfx) sfx.tongue();
    }

    update(dt, input, platforms, camoZones, levelWidth, levelHeight) {
      if (this.invuln > 0) this.invuln -= dt;

      // Horizontal movement with smooth acceleration & deceleration
      let move = 0;
      if (input.left) move -= 1;
      if (input.right) move += 1;
      const targetVx = move * MOVE_SPEED;
      const rate = this.onGround
        ? (move !== 0 ? GROUND_ACCEL : GROUND_DECEL)
        : (move !== 0 ? AIR_ACCEL : AIR_DECEL);
      if (this.vx < targetVx) {
        this.vx = Math.min(targetVx, this.vx + rate * dt);
      } else if (this.vx > targetVx) {
        this.vx = Math.max(targetVx, this.vx - rate * dt);
      }

      if (move !== 0) {
        this.facing = move;
        if (this.onGround) this.walkCycle += dt * 14 * (Math.abs(this.vx) / MOVE_SPEED);
      }

      // Coyote time & jump buffering for responsive jumping
      if (this.onGround) {
        this.coyoteTimer = COYOTE_TIME;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (input.jumpPressed) {
        this.jumpBufferTimer = JUMP_BUFFER_TIME;
        input.jumpPressed = false;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = JUMP_VEL;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        if (input.onJump) input.onJump();
      }

      // Variable jump height when jump key is released early
      if (!input.jumpHeld && this.vy < -180) {
        this.vy += GRAVITY * 0.9 * dt;
      }

      // Gravity
      this.vy = Math.min(820, this.vy + GRAVITY * dt);

      // Move & collide X
      this.x += this.vx * dt;
      this.x = Math.max(0, Math.min(levelWidth - this.w, this.x));
      for (const p of platforms) {
        if (!this.isPlatformSolid(p)) continue;
        if (this.overlaps(p)) {
          if (this.vx > 0) this.x = p.x - this.w;
          else if (this.vx < 0) this.x = p.x + p.w;
        }
      }

      // Move & collide Y
      const prevBottom = this.y + this.h;
      this.y += this.vy * dt;
      this.onGround = false;
      for (const p of platforms) {
        if (!this.isPlatformSolid(p)) continue;
        if (this.overlaps(p)) {
          if (this.vy >= 0 && prevBottom <= p.y + 18) {
            this.y = p.y - this.h;
            this.vy = 0;
            this.onGround = true;
            // Carry player along with moving platforms
            if (p.dx) this.x = Math.max(0, Math.min(levelWidth - this.w, this.x + p.dx));
            if (p.dy) this.y += p.dy;
            // Trigger unstable floor tile crumbling
            if (p.unstable && !p.crumbling && !p.broken) {
              p.crumbling = true;
              p.crumbleTimer = 2.0;
            }
          } else if (this.vy < 0 && p.color === "stone") {
            this.y = p.y + p.h;
            this.vy = 0;
          }
        }
      }

      // Check camouflage zones
      this.camouflaged = false;
      for (const z of camoZones) {
        if (z.color === this.color && this.overlaps(z)) {
          this.camouflaged = true;
          break;
        }
      }

      // Update tongue
      if (this.tongue.active) {
        this.tongue.timer += dt;
        const progress = this.tongue.timer / TONGUE_DURATION;
        if (progress >= 1) {
          this.tongue.active = false;
        } else {
          const ext = progress < 0.45 ? progress / 0.45 : 1 - (progress - 0.45) / 0.55;
          const mouthX = this.x + this.w / 2 + this.facing * 14;
          const mouthY = this.y + 12;
          this.tongue.tipX = mouthX + this.tongue.dirX * this.tongue.maxLen * ext;
          this.tongue.tipY = mouthY + this.tongue.dirY * this.tongue.maxLen * ext;
        }
      }

      // Fell off world
      return this.y > levelHeight + 80;
    }

    isPlatformSolid(p) {
      if (p.broken) return false;
      return p.color === "stone" || p.color === this.color;
    }

    overlaps(rect) {
      return (
        this.x < rect.x + rect.w &&
        this.x + this.w > rect.x &&
        this.y < rect.y + rect.h &&
        this.y + this.h > rect.y
      );
    }

    draw(ctx, camX, camY, time) {
      const theme = window.COLOR_THEMES[this.color];
      const sx = this.x - camX;
      const sy = this.y - camY;

      // Tongue drawn underneath head edge
      if (this.tongue.active) {
        const mouthX = sx + this.w / 2 + this.facing * 14;
        const mouthY = sy + 12;
        const tipX = this.tongue.tipX - camX;
        const tipY = this.tongue.tipY - camY;
        ctx.strokeStyle = "#ff6b8b";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(mouthX, mouthY);
        ctx.quadraticCurveTo(
          (mouthX + tipX) / 2,
          (mouthY + tipY) / 2 - 10,
          tipX,
          tipY
        );
        ctx.stroke();
        // Sticky tip
        ctx.fillStyle = "#ff3b6b";
        ctx.beginPath();
        ctx.arc(tipX, tipY, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      if (this.invuln > 0 && Math.floor(time * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      } else if (this.camouflaged) {
        ctx.globalAlpha = 0.55;
      }

      ctx.translate(sx + this.w / 2, sy + this.h / 2);

      // Soft ground shadow
      if (this.onGround) {
        ctx.fillStyle = "rgba(8, 22, 18, 0.28)";
        ctx.beginPath();
        ctx.ellipse(0, 16, 17, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.facing < 0) ctx.scale(-1, 1);

      // Idle breathing & jump squash/stretch animation
      const moving = Math.abs(this.vx) > 10;
      const bob = this.onGround ? Math.sin(moving ? this.walkCycle * 2 : time * 4) * (moving ? 1.5 : 1) : 0;
      const stretchY = this.onGround ? 1 : Math.max(0.88, Math.min(1.12, 1 - this.vy * 0.00025));
      const stretchX = 1 / stretchY;
      ctx.translate(0, bob);
      ctx.scale(stretchX, stretchY);

      // Curled swaying tail
      const tailWag = Math.sin(time * (moving ? 10 : 3.5)) * 2.5;
      ctx.strokeStyle = theme.dark;
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-14, 4);
      ctx.bezierCurveTo(-28, 2 + tailWag, -29, -12 + tailWag, -20, -10 + tailWag * 0.6);
      ctx.bezierCurveTo(-15, -9 + tailWag * 0.4, -16, -2, -20, -3);
      ctx.stroke();

      // Fluttering explorer scarf behind neck
      const scarfWave = Math.sin(time * (moving ? 16 : 5)) * (moving ? 5 : 2);
      ctx.fillStyle = "#e74c3c";
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.quadraticCurveTo(-8, -4 + scarfWave * 0.5, -18, 2 + scarfWave);
      ctx.lineTo(-15, 7 + scarfWave);
      ctx.quadraticCurveTo(-6, 2 + scarfWave * 0.5, 5, 3);
      ctx.closePath();
      ctx.fill();

      // Back leg
      const step = this.onGround ? Math.sin(this.walkCycle) * 5 : 3;
      ctx.strokeStyle = theme.dark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-6, 7);
      ctx.lineTo(-8 - step, 15);
      ctx.stroke();

      // Leather explorer satchel / backpack
      ctx.fillStyle = "#7a4e2d";
      ctx.strokeStyle = "#4d2f18";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-11, -5, 11, 10, 3);
      ctx.fill();
      ctx.stroke();
      // Brass buckle
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(-7, -1, 3, 3);

      // Body
      ctx.fillStyle = theme.main;
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Belly highlight
      ctx.fillStyle = theme.light;
      ctx.globalAlpha *= 0.4;
      ctx.beginPath();
      ctx.ellipse(1, 6, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = this.camouflaged ? 0.55 : (this.invuln > 0 && Math.floor(time * 16) % 2 === 0 ? 0.45 : 1);

      // Front leg
      ctx.strokeStyle = theme.dark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(7, 7);
      ctx.lineTo(9 + step, 15);
      ctx.stroke();

      // Dorsal ridge
      ctx.fillStyle = theme.light;
      for (let i = -8; i <= 4; i += 6) {
        ctx.beginPath();
        ctx.moveTo(i - 2, -7);
        ctx.lineTo(i + 1, -13);
        ctx.lineTo(i + 4, -7);
        ctx.closePath();
        ctx.fill();
      }

      // Stripes
      ctx.fillStyle = theme.dark;
      ctx.globalAlpha *= 0.45;
      ctx.fillRect(-7, -4, 3, 10);
      ctx.fillRect(-1, -5, 3, 12);
      ctx.globalAlpha = this.camouflaged ? 0.55 : (this.invuln > 0 && Math.floor(time * 16) % 2 === 0 ? 0.45 : 1);

      // Scarf collar wrap
      ctx.fillStyle = "#e74c3c";
      ctx.fillRect(4, -5, 5, 11);

      // Head
      ctx.fillStyle = theme.main;
      ctx.beginPath();
      ctx.moveTo(8, -9);
      ctx.lineTo(24, -4);
      ctx.lineTo(22, 6);
      ctx.lineTo(8, 7);
      ctx.closePath();
      ctx.fill();

      // Explorer pith helmet
      ctx.fillStyle = "#e8d5a8";
      ctx.strokeStyle = "#8c7243";
      ctx.lineWidth = 1.5;
      // Brim
      ctx.beginPath();
      ctx.ellipse(14, -9, 13, 3.2, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Dome
      ctx.beginPath();
      ctx.arc(13, -10, 8.5, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Chromatic hatband
      ctx.fillStyle = theme.main;
      ctx.fillRect(5, -11.5, 16, 2.8);

      // Turret eye
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(14, -3, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#16241f";
      ctx.beginPath();
      ctx.arc(15.5, -3, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Camouflage shimmer badge
      if (this.camouflaged) {
        ctx.strokeStyle = theme.light;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 24 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  window.Player = Player;
})();
