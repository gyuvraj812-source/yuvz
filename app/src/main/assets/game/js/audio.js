/* Stickman vs Zombies — Procedural Web Audio Engine */
(function (global) {
  let ctx = null;
  let musicTimer = null;
  let currentMusicMode = null; // 'menu' | 'battle' | null
  let stepIndex = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function settings() {
    return global.SVZSave ? global.SVZSave.data.settings : { sfxEnabled: true, musicEnabled: true, sfxVolume: 0.8, musicVolume: 0.45, vibration: true };
  }

  function playTone(freq, endFreq, duration, type, volume, delay = 0) {
    const s = settings();
    if (!s.sfxEnabled || s.sfxVolume <= 0.01) return;
    const c = ensureContext();
    if (!c) return;

    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(30, freq), t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + duration);
    }
    const peak = Math.max(0.001, volume * s.sfxVolume);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playNoise(duration, volume, freq = 800, q = 1.0) {
    const s = settings();
    if (!s.sfxEnabled || s.sfxVolume <= 0.01) return;
    const c = ensureContext();
    if (!c) return;
    const bufferSize = Math.max(128, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;

    const gain = c.createGain();
    const t0 = c.currentTime;
    gain.gain.setValueAtTime(Math.max(0.001, volume * s.sfxVolume), t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    noise.start(t0);
    noise.stop(t0 + duration + 0.02);
  }

  function playMusicNote(freq, duration, type, vol) {
    const s = settings();
    if (!s.musicEnabled || s.musicVolume <= 0.01) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    const peak = Math.max(0.001, vol * s.musicVolume);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  const MENU_MELODY = [261.6, 329.6, 392.0, 523.3, 392.0, 329.6, 293.7, 349.2, 440.0, 392.0, 329.6, 293.7, 261.6, 0, 329.6, 392.0];
  const MENU_BASS   = [130.8, 0, 130.8, 0, 146.8, 0, 146.8, 0, 164.8, 0, 146.8, 0, 130.8, 0, 196.0, 0];
  const BATTLE_LEAD = [220, 0, 261.6, 293.7, 329.6, 0, 293.7, 261.6, 220, 0, 196, 220, 261.6, 293.7, 392, 329.6];
  const BATTLE_BASS = [110, 110, 0, 110, 98, 98, 0, 98, 87.3, 87.3, 0, 87.3, 98, 110, 130.8, 98];

  const AudioEngine = {
    unlock() {
      ensureContext();
      if (currentMusicMode && !musicTimer) {
        this.startMusic(currentMusicMode);
      }
    },

    vibrate(ms = 20) {
      if (!settings().vibration) return;
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.vibrate === 'function') {
          global.AndroidBridge.vibrate(ms);
        } else if (navigator.vibrate) {
          navigator.vibrate(ms);
        }
      } catch (_) {}
    },

    startMusic(mode) {
      currentMusicMode = mode;
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
      if (!settings().musicEnabled) return;
      stepIndex = 0;
      const tempoMs = mode === 'battle' ? 195 : 285;
      musicTimer = setInterval(() => {
        if (!settings().musicEnabled) return;
        const i = stepIndex % 16;
        stepIndex++;
        if (mode === 'menu') {
          if (MENU_MELODY[i]) playMusicNote(MENU_MELODY[i], 0.24, 'triangle', 0.14);
          if (MENU_BASS[i]) playMusicNote(MENU_BASS[i], 0.34, 'sine', 0.16);
        } else {
          if (BATTLE_LEAD[i]) playMusicNote(BATTLE_LEAD[i], 0.16, 'sawtooth', 0.08);
          if (BATTLE_BASS[i]) playMusicNote(BATTLE_BASS[i], 0.17, 'square', 0.09);
        }
      }, tempoMs);
    },

    stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
      currentMusicMode = null;
    },

    refreshMusic() {
      if (!settings().musicEnabled) {
        if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      } else if (currentMusicMode && !musicTimer) {
        this.startMusic(currentMusicMode);
      }
    },

    click() {
      playTone(620, 860, 0.06, 'triangle', 0.18);
      this.vibrate(10);
    },

    step() {
      playNoise(0.05, 0.05, 360 + Math.random() * 140, 1.5);
    },

    jump() {
      playTone(210, 520, 0.18, 'sine', 0.2);
      this.vibrate(12);
    },

    melee() {
      playNoise(0.11, 0.22, 950, 0.9);
      playTone(300, 110, 0.12, 'sawtooth', 0.16);
      this.vibrate(18);
    },

    shoot(weaponId) {
      if (weaponId === 'rapid') {
        playTone(760 + Math.random() * 120, 220, 0.075, 'square', 0.15);
      } else if (weaponId === 'energy') {
        playTone(420, 110, 0.24, 'sawtooth', 0.22);
        playTone(840, 260, 0.18, 'triangle', 0.15);
      } else if (weaponId === 'freeze') {
        playTone(1180, 520, 0.18, 'sine', 0.18);
        playNoise(0.09, 0.12, 2400, 2.0);
      } else if (weaponId === 'plasma') {
        playTone(320, 75, 0.28, 'sawtooth', 0.24);
        playNoise(0.14, 0.16, 1200, 1.2);
      } else {
        playTone(620, 180, 0.11, 'triangle', 0.2);
        playNoise(0.05, 0.08, 1600, 1.2);
      }
      this.vibrate(12);
    },

    reload() {
      playTone(480, 320, 0.07, 'square', 0.14, 0);
      playTone(620, 880, 0.09, 'square', 0.16, 0.12);
    },

    zombieHit() {
      playTone(180 + Math.random() * 40, 95, 0.09, 'sawtooth', 0.14);
    },

    zombiePop() {
      playTone(260, 680, 0.12, 'triangle', 0.18);
      playNoise(0.09, 0.14, 1400, 1.0);
    },

    zombieGroan() {
      if (Math.random() > 0.35) return;
      playTone(125 + Math.random() * 25, 82, 0.28, 'sawtooth', 0.07);
    },

    explosion() {
      playNoise(0.32, 0.28, 320, 0.7);
      playTone(140, 38, 0.35, 'sawtooth', 0.25);
      this.vibrate(45);
    },

    playerHit() {
      playTone(170, 68, 0.2, 'sawtooth', 0.25);
      playNoise(0.12, 0.16, 400, 0.8);
      this.vibrate(38);
    },

    pickup() {
      playTone(580, 880, 0.1, 'triangle', 0.2, 0);
      playTone(880, 1180, 0.14, 'triangle', 0.2, 0.08);
      this.vibrate(16);
    },

    bossIntro() {
      playTone(120, 58, 0.55, 'sawtooth', 0.28, 0);
      playTone(95, 48, 0.7, 'square', 0.2, 0.2);
      this.vibrate(90);
    },

    victory() {
      const notes = [523.3, 659.3, 784.0, 1046.5];
      notes.forEach((n, i) => playTone(n, n * 1.02, 0.22, 'triangle', 0.22, i * 0.11));
      this.vibrate(50);
    },

    defeat() {
      const notes = [330, 294, 247, 196];
      notes.forEach((n, i) => playTone(n, n * 0.96, 0.26, 'sawtooth', 0.18, i * 0.14));
      this.vibrate(70);
    },

    thunder() {
      playNoise(0.55, 0.22, 180, 0.5);
      playTone(92, 42, 0.65, 'sawtooth', 0.14);
    },

    horn() {
      playTone(340, 340, 0.16, 'sawtooth', 0.16, 0);
      playTone(430, 430, 0.18, 'sawtooth', 0.16, 0.02);
      this.vibrate(15);
    },

    levelUp() {
      [440, 554, 659, 880].forEach((n, i) => playTone(n, n * 1.03, 0.22, 'triangle', 0.22, i * 0.09));
      this.vibrate(45);
    },

    secret() {
      [660, 880, 1175, 1320].forEach((n, i) => playTone(n, n, 0.18, 'sine', 0.22, i * 0.07));
      this.vibrate(35);
    },

    shield() {
      playTone(320, 960, 0.26, 'sine', 0.2);
      this.vibrate(25);
    }
  };

  global.SVZAudio = AudioEngine;
})(window);
