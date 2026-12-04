// =========================================================================
// WEB AUDIO API ENGINE — MASTER LIMITER, SCALED SFX/MUSIC, AUTO-RESUME
// =========================================================================

export function createAudioSystem(getGame, onToast) {
  const AudioSys = {
    ctx: null,
    masterOut: null,
    enabled: true,
    musicVol: 0.80,
    sfxVol: 0.90,
    bgmTimer: null,
    step: 0,
    rainNode: null,
    rainGain: null,
    trackMode: 'auto',

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        // Subtle master dynamics limiter prevents audio clipping across overlapping SFX & BGM
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -10;
        comp.knee.value = 12;
        comp.ratio.value = 8;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;
        comp.connect(this.ctx.destination);
        this.masterOut = comp;
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        this.startBGM();
      } catch (e) {
        this.ctx = null;
      }
    },

    handleVisibility(hidden) {
      if (!this.ctx) return;
      if (hidden) {
        if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
      } else if (this.enabled) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      }
    },

    syncButton() {
      const btn = document.getElementById('btn-audio');
      if (btn) btn.textContent = this.enabled ? '🔊 SFX' : '🔇 MUTE';
    },

    toggle() {
      this.enabled = !this.enabled;
      this.syncButton();
      if (!this.enabled && this.rainGain) this.rainGain.gain.value = 0;
      if (this.enabled) {
        this.init();
        this.playTone(587.33, 0.09, 'triangle', 0.09);
      }
      if (onToast) onToast(this.enabled ? '🔊 Audio & Music ON!' : '🔇 Audio Muted', this.enabled ? 'gold' : '');
    },

    playTone(freq, dur = 0.1, type = 'square', vol = 0.06, slideTo = null, isMusic = false) {
      if (!this.enabled) return;
      if (!this.ctx) this.init();
      if (!this.ctx || !this.masterOut) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      const scale = isMusic ? this.musicVol : this.sfxVol;
      const finalVol = Math.min(0.45, vol * scale);
      if (finalVol <= 0.001) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      g.gain.setValueAtTime(finalVol, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g);
      g.connect(this.masterOut);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },

    sfxJump()     { this.playTone(230, 0.12, 'square', 0.05, 510); },
    sfxCoin()     { this.playTone(987.77, 0.07, 'square', 0.06); setTimeout(() => this.playTone(1318.51, 0.14, 'square', 0.06), 65); },
    sfxBuy()      { this.playTone(523.25, 0.07, 'triangle', 0.08); setTimeout(() => this.playTone(659.25, 0.07, 'triangle', 0.08), 60); setTimeout(() => this.playTone(783.99, 0.14, 'triangle', 0.08), 120); },
    sfxHorn()     { this.playTone(340, 0.12, 'sawtooth', 0.045); setTimeout(() => this.playTone(340, 0.16, 'sawtooth', 0.045), 150); },
    sfxTrike()    { this.playTone(180, 0.12, 'sawtooth', 0.045, 290); setTimeout(() => this.playTone(260, 0.16, 'sawtooth', 0.04, 380), 120); },
    sfxBikeBell() { this.playTone(1568, 0.09, 'sine', 0.07); setTimeout(() => this.playTone(1568, 0.12, 'sine', 0.06), 110); },
    sfxLRT()      { [659.25, 880, 1046.5].forEach((f, i) => setTimeout(() => this.playTone(f, 0.18, 'sine', 0.06), i * 140)); },
    sfxRooster()  { this.playTone(620, 0.12, 'sawtooth', 0.05, 840); setTimeout(() => this.playTone(880, 0.18, 'sawtooth', 0.05, 720), 140); setTimeout(() => this.playTone(760, 0.25, 'sawtooth', 0.05, 980), 330); },
    sfxTaho()     { this.playTone(880, 0.12, 'sine', 0.07); setTimeout(() => this.playTone(1174.66, 0.22, 'sine', 0.07), 130); },
    sfxBark()     { this.playTone(320, 0.06, 'sawtooth', 0.05, 200); setTimeout(() => this.playTone(360, 0.07, 'sawtooth', 0.05, 220), 90); },
    sfxClick()    { this.playTone(660, 0.04, 'square', 0.04); },
    sfxGood()     { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => this.playTone(f, 0.11, 'square', 0.05), i * 70)); },
    sfxBell()     { this.playTone(523.25, 0.5, 'sine', 0.09); setTimeout(() => this.playTone(392.00, 0.7, 'sine', 0.08), 260); },
    sfxBad()      { this.playTone(220, 0.12, 'sawtooth', 0.06, 140); setTimeout(() => this.playTone(160, 0.18, 'sawtooth', 0.06, 110), 120); },
    sfxSorbetesBell() {
      this.playTone(1975.5, 0.09, 'sine', 0.06);
      setTimeout(() => this.playTone(2349.3, 0.11, 'sine', 0.055), 95);
      setTimeout(() => this.playTone(1975.5, 0.09, 'sine', 0.05), 210);
    },
    sfxAngelus() {
      [392.0, 329.63, 293.66].forEach((f, i) => {
        setTimeout(() => {
          this.playTone(f, 0.85, 'sine', 0.085);
          this.playTone(f * 2, 0.48, 'triangle', 0.032);
        }, i * 520);
      });
    },
    sfxSweep() {
      this.playTone(210, 0.12, 'triangle', 0.04, 130);
      setTimeout(() => this.playTone(240, 0.12, 'triangle', 0.04, 150), 160);
    },
    sfxCheer() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => setTimeout(() => this.playTone(f, 0.12, 'triangle', 0.065), i * 65));
    },

    sfxFirework() {
      if (!this.enabled || this.sfxVol <= 0.001) return;
      if (!this.ctx) this.init();
      if (!this.ctx || !this.masterOut) return;
      this.playTone(440, 0.22, 'sine', 0.04, 980);
      setTimeout(() => {
        if (!this.enabled || !this.ctx || !this.masterOut) return;
        const vol = 0.24 * this.sfxVol;
        if (vol <= 0.001) return;
        const bufSize = Math.floor(this.ctx.sampleRate * 0.42);
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.22));
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 320;
        const g = this.ctx.createGain();
        g.gain.value = vol;
        src.connect(f);
        f.connect(g);
        g.connect(this.masterOut);
        src.start();
      }, 210);
    },

    sfxThunder() {
      if (!this.enabled || this.sfxVol <= 0.001) return;
      if (!this.ctx) this.init();
      if (!this.ctx || !this.masterOut) return;
      const vol = 0.24 * this.sfxVol;
      if (vol <= 0.001) return;
      const bufSize = Math.floor(this.ctx.sampleRate * 0.75);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 230;
      const g = this.ctx.createGain();
      g.gain.value = vol;
      src.connect(filt);
      filt.connect(g);
      g.connect(this.masterOut);
      src.start();
    },

    updateRainAmbience(isStorm) {
      if (!this.ctx || !this.masterOut) return;
      const game = getGame();
      if (isStorm && this.enabled && game && game.sceneMode === 'town') {
        if (!this.rainNode) {
          const bufSize = this.ctx.sampleRate * 2;
          const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.25;
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          const filt = this.ctx.createBiquadFilter();
          filt.type = 'bandpass';
          filt.frequency.value = 1200;
          const g = this.ctx.createGain();
          g.gain.value = 0;
          src.connect(filt);
          filt.connect(g);
          g.connect(this.masterOut);
          src.start();
          this.rainNode = src;
          this.rainGain = g;
        }
        const base = game.weather === 'typhoon' ? 0.07 : 0.036;
        this.rainGain.gain.value = base * this.sfxVol;
      } else if (this.rainGain) {
        this.rainGain.gain.value = 0;
      }
    },

    startBGM() {
      if (this.bgmTimer) clearInterval(this.bgmTimer);
      const dayMel  = [523.25,659.25,783.99,659.25,880,783.99,659.25,587.33,523.25,587.33,659.25,783.99,659.25,587.33,523.25,0,440,523.25,659.25,523.25,587.33,659.25,783.99,880,783.99,659.25,587.33,523.25,587.33,0,523.25,0];
      const mallMel = [659.25,783.99,987.77,783.99,880,659.25,587.33,659.25,523.25,659.25,783.99,987.77,1046.5,987.77,783.99,0,659.25,783.99,880,783.99,659.25,587.33,523.25,587.33,659.25,783.99,659.25,523.25,587.33,0,523.25,0];
      const bass    = [130.81,0,196,0,174.61,0,196,0,130.81,0,164.81,0,146.83,0,196,0,110,0,164.81,0,146.83,0,196,0,174.61,0,196,0,130.81,0,130.81,0];
      const nMel    = [392,0,440,523.25,493.88,0,392,0,329.63,0,392,440,392,0,329.63,0,349.23,0,440,523.25,440,0,392,0,329.63,293.66,261.63,0,293.66,0,261.63,0];
      this.bgmTimer = setInterval(() => {
        const game = getGame();
        if (!this.enabled || !this.ctx || !game || !game.started || game.ended || this.trackMode === 'off') return;
        let use = this.trackMode;
        if (use === 'auto') {
          if (game.sceneMode === 'mall') use = 'mall';
          else if (game.timeMin >= 18 * 60 || game.weather === 'rain' || game.weather === 'typhoon') use = 'night';
          else use = 'day';
        }
        const idx = this.step % 32;
        const m = use === 'mall' ? mallMel[idx] : (use === 'night' ? nMel[idx] : dayMel[idx]);
        if (m > 0) this.playTone(m, use === 'night' ? 0.28 : 0.16, use === 'day' ? 'triangle' : 'sine', 0.068, null, true);
        if (bass[idx] > 0) this.playTone(bass[idx], 0.20, 'triangle', 0.048, null, true);
        // Gentle night kuliglig (crickets) ambience in town
        if (game.sceneMode === 'town' && (game.timeMin >= 18.5 * 60 || game.timeMin < 5.5 * 60) && game.weather !== 'rain' && game.weather !== 'typhoon' && (idx === 7 || idx === 23)) {
          this.playTone(3900, 0.035, 'sine', 0.012, 4150, true);
        }
        this.step++;
      }, 240);
    }
  };

  return AudioSys;
}
