/**
 * Lightweight procedural Web Audio synthesizer for Space Bubble Shooter.
 * Avoids external audio assets and silently no-ops when muted or unsupported.
 */
class SpaceSoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
  }

  ensureContext() {
    if (this.muted || typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq, endFreq = freq, duration = 0.1, type = "sine", gain = 0.08, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playShoot() {
    this.playTone({ freq: 340, endFreq: 760, duration: 0.11, type: "triangle", gain: 0.07 });
  }

  playBounce() {
    this.playTone({ freq: 480, endFreq: 320, duration: 0.06, type: "sine", gain: 0.05 });
  }

  playSnap() {
    this.playTone({ freq: 210, endFreq: 140, duration: 0.07, type: "sine", gain: 0.05 });
  }

  playPop(combo = 1) {
    const base = 440 + Math.min(combo, 6) * 55;
    this.playTone({ freq: base, endFreq: base * 1.45, duration: 0.13, type: "sine", gain: 0.09 });
    if (combo >= 2) {
      this.playTone({
        freq: base * 1.25,
        endFreq: base * 1.75,
        duration: 0.15,
        type: "triangle",
        gain: 0.06,
        delay: 0.05,
      });
    }
  }

  playDrop(count = 1) {
    const steps = Math.min(count, 4);
    for (let i = 0; i < steps; i++) {
      this.playTone({
        freq: 620 - i * 70,
        endFreq: 260,
        duration: 0.12,
        type: "sine",
        gain: 0.05,
        delay: i * 0.045,
      });
    }
  }

  playGameOver() {
    this.playTone({ freq: 320, endFreq: 120, duration: 0.35, type: "sawtooth", gain: 0.06 });
    this.playTone({ freq: 210, endFreq: 85, duration: 0.45, type: "triangle", gain: 0.07, delay: 0.16 });
  }
}

export const soundFX = new SpaceSoundFX();
