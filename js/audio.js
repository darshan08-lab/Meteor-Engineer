(function () {
  "use strict";

  window.ME = window.ME || {};

  class AudioManager {
    constructor(storage = null) {
      this.storage = storage;
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.musicNodes = null;
      this.unlocked = false;

      this.settings = storage ? { ...storage.data.settings } : {
        sfx: true,
        music: true,
        volume: 70
      };
    }

    initContext() {
      if (this.ctx) return true;
      const AudioCtx = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();

        this.sfxGain.connect(this.masterGain);
        this.musicGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.applySettings(this.settings);
        return true;
      } catch (_err) {
        this.ctx = null;
        return false;
      }
    }

    unlock() {
      this.unlocked = true;
      if (!this.initContext()) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (this.settings.music && !this.musicNodes) {
        this.startMusic();
      }
    }

    applySettings(newSettings) {
      this.settings = { ...this.settings, ...newSettings };
      if (!this.ctx || !this.masterGain) return;
      const vol = Math.max(0, Math.min(1, (this.settings.volume || 0) / 100));
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(vol, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.settings.sfx ? 1 : 0, now, 0.04);
      this.musicGain.gain.setTargetAtTime(this.settings.music ? 0.24 : 0, now, 0.08);

      if (this.unlocked && this.settings.music && !this.musicNodes) {
        this.startMusic();
      } else if (!this.settings.music && this.musicNodes) {
        this.stopMusic();
      }
    }

    startMusic() {
      if (!this.ctx || !this.musicGain || this.musicNodes || !this.settings.music) return;
      try {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        osc1.type = "sine";
        osc2.type = "triangle";
        osc1.frequency.value = 55;
        osc2.frequency.value = 82.41;

        filter.type = "lowpass";
        filter.frequency.value = 220;

        const padGain = this.ctx.createGain();
        padGain.gain.value = 0.22;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(padGain);
        padGain.connect(this.musicGain);

        osc1.start();
        osc2.start();
        this.musicNodes = { osc1, osc2, padGain };
      } catch (_err) {
        this.musicNodes = null;
      }
    }

    stopMusic() {
      if (!this.musicNodes) return;
      try {
        this.musicNodes.osc1.stop();
        this.musicNodes.osc2.stop();
      } catch (_err) {
        // ignore stop errors
      }
      this.musicNodes = null;
    }

    playTone(freqStart, freqEnd, duration, type = "sine", gainLevel = 0.16) {
      if (!this.unlocked || !this.settings.sfx) return;
      if (!this.initContext() || !this.sfxGain) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);

        gain.gain.setValueAtTime(gainLevel, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch (_err) {
        // ignore audio errors
      }
    }

    playClick() {
      this.playTone(620, 440, 0.06, "triangle", 0.1);
    }

    playPlace() {
      this.playTone(320, 640, 0.12, "sine", 0.16);
    }

    playRepair() {
      this.playTone(440, 880, 0.18, "triangle", 0.15);
    }

    playWaveStart() {
      this.playTone(180, 420, 0.25, "sawtooth", 0.12);
    }

    playImpact() {
      this.playTone(150, 48, 0.16, "sawtooth", 0.2);
    }

    playDeflect() {
      this.playTone(540, 1120, 0.14, "sine", 0.15);
    }

    playBarrierBreak() {
      this.playTone(210, 55, 0.24, "square", 0.16);
    }

    playStationHit() {
      this.playTone(115, 36, 0.28, "sawtooth", 0.24);
    }

    playWaveClear() {
      this.playTone(440, 660, 0.16, "triangle", 0.16);
      setTimeout(() => this.playTone(660, 880, 0.22, "triangle", 0.15), 110);
    }

    playVictory() {
      this.playTone(523.25, 659.25, 0.18, "triangle", 0.18);
      setTimeout(() => this.playTone(659.25, 783.99, 0.2, "triangle", 0.18), 130);
      setTimeout(() => this.playTone(783.99, 1046.5, 0.34, "triangle", 0.2), 270);
    }

    playDefeat() {
      this.playTone(260, 140, 0.24, "sawtooth", 0.18);
      setTimeout(() => this.playTone(140, 65, 0.38, "sawtooth", 0.2), 200);
    }
  }

  window.ME.AudioManager = AudioManager;
})();
