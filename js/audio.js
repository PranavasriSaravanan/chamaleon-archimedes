(function () {
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicTimer = null;
      this.musicStep = 0;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    startMusic() {
      if (this.musicTimer || this.muted) return;
      // Gentle pentatonic jungle marimba loop
      const melody = [261.6, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7, 392.0];
      this.musicTimer = setInterval(() => {
        if (this.muted) return;
        const freq = melody[this.musicStep % melody.length];
        this.tone(freq, freq * 1.005, 0.22, "sine", 0.032);
        if (this.musicStep % 2 === 0) {
          this.tone(130.8, 110, 0.14, "triangle", 0.025);
        }
        this.musicStep++;
      }, 420);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted) {
        this.stopMusic();
      } else {
        this.ensure();
        this.startMusic();
      }
      return this.muted;
    }

    tone(freqStart, freqEnd, duration, type = "sine", gainPeak = 0.14) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    jump() {
      this.tone(240, 540, 0.14, "triangle", 0.14);
    }

    tongue() {
      this.tone(520, 190, 0.09, "sawtooth", 0.07);
    }

    shift(color) {
      const map = { green: 420, amber: 520, blue: 620 };
      const base = map[color] || 460;
      this.tone(base * 0.85, base * 1.25, 0.1, "sine", 0.1);
    }

    bug() {
      this.tone(660, 980, 0.09, "sine", 0.12);
      setTimeout(() => this.tone(980, 1320, 0.11, "triangle", 0.1), 55);
    }

    stun() {
      this.tone(180, 80, 0.14, "square", 0.09);
    }

    checkpoint() {
      this.tone(523, 659, 0.12, "triangle", 0.12);
      setTimeout(() => this.tone(659, 784, 0.18, "triangle", 0.12), 100);
    }

    hurt() {
      this.tone(210, 75, 0.24, "sawtooth", 0.14);
    }

    clear() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => {
        setTimeout(() => this.tone(n, n * 1.02, 0.18, "triangle", 0.13), i * 95);
      });
    }

    splash() {
      this.tone(360, 740, 0.11, "sine", 0.09);
      setTimeout(() => this.tone(520, 280, 0.12, "triangle", 0.06), 45);
    }

    rotate() {
      this.tone(240, 190, 0.055, "square", 0.045);
    }

    bump() {
      this.tone(150, 85, 0.08, "triangle", 0.07);
    }
  }

  window.SoundFX = SoundFX;
})();
