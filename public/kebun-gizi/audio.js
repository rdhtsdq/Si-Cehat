(function (root) {
  'use strict';

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem('kebun-gizi-muted') === '1';
      } catch {
        this.muted = false;
      }
    }

    _ensureContext() {
      if (this.muted) return null;
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem('kebun-gizi-muted', this.muted ? '1' : '0');
      } catch {}
      if (!this.muted) {
        this.playClick();
      }
      return this.muted;
    }

    _tone(freq, duration, type = 'square', volume = 0.08, delay = 0, endFreq = null) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    playClick() {
      this._tone(580, 0.06, 'square', 0.05, 0, 720);
    }

    playPlant() {
      this._tone(240, 0.08, 'triangle', 0.1, 0, 320);
      this._tone(360, 0.09, 'square', 0.05, 0.06, 440);
    }

    playWater() {
      this._tone(520, 0.07, 'triangle', 0.08, 0, 760);
      this._tone(680, 0.08, 'triangle', 0.08, 0.06, 940);
      this._tone(880, 0.09, 'triangle', 0.06, 0.12, 1100);
    }

    playHarvest() {
      this._tone(523.25, 0.09, 'square', 0.07, 0);
      this._tone(659.25, 0.09, 'square', 0.07, 0.08);
      this._tone(783.99, 0.1, 'square', 0.07, 0.16);
      this._tone(1046.5, 0.2, 'triangle', 0.1, 0.24);
    }

    playCoin() {
      this._tone(987.77, 0.07, 'triangle', 0.09, 0);
      this._tone(1318.5, 0.16, 'triangle', 0.09, 0.07);
    }

    playBuy() {
      this._tone(440, 0.07, 'triangle', 0.08, 0);
      this._tone(659.25, 0.09, 'triangle', 0.08, 0.06);
      this._tone(880, 0.12, 'triangle', 0.08, 0.12);
    }

    playCookStep(freq = 660) {
      this._tone(freq, 0.08, 'triangle', 0.08, 0);
    }

    playCookSuccess() {
      this._tone(523.25, 0.12, 'triangle', 0.09, 0);
      this._tone(659.25, 0.12, 'triangle', 0.09, 0.1);
      this._tone(783.99, 0.22, 'triangle', 0.1, 0.2);
    }

    playError() {
      this._tone(180, 0.14, 'square', 0.06, 0, 140);
    }

    playQuizCorrect() {
      this._tone(587.33, 0.08, 'square', 0.06, 0);
      this._tone(783.99, 0.09, 'square', 0.06, 0.08);
      this._tone(987.77, 0.18, 'triangle', 0.09, 0.16);
    }

    playQuizWrong() {
      this._tone(320, 0.12, 'triangle', 0.08, 0, 240);
      this._tone(240, 0.16, 'triangle', 0.07, 0.11, 190);
    }

    playMissionComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, idx) => {
        this._tone(n, idx === notes.length - 1 ? 0.26 : 0.1, 'square', 0.07, idx * 0.08);
      });
    }
  }

  const audio = new AudioEngine();
  root.KebunGizi = Object.assign(root.KebunGizi || {}, { AudioEngine, audio });
})(typeof globalThis !== 'undefined' ? globalThis : window);
