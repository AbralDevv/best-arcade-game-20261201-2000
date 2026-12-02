// Procedural WebAudio sound synthesizer: zero external files, crisp kite-string twang & graze chimes.

const GRAZE_SCALE_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freqStart, freqEnd, duration, type, volume, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensureContext();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playSnap() {
      playTone(460, 1180, 0.11, 'triangle', 0.14);
      playTone(220, 92, 0.12, 'sawtooth', 0.07);
    },
    playGraze(multiplier) {
      const idx = Math.min(GRAZE_SCALE_HZ.length - 1, Math.max(0, Math.floor(Math.log2(Math.max(1, multiplier))) + 1));
      const freq = GRAZE_SCALE_HZ[idx];
      playTone(freq, freq * 1.25, 0.09, 'sine', 0.12);
    },
    playShear(multi) {
      if (multi) {
        playTone(330, 660, 0.14, 'triangle', 0.16);
        playTone(495, 990, 0.18, 'triangle', 0.14, 0.04);
        playTone(660, 1320, 0.22, 'sine', 0.12, 0.08);
      } else {
        playTone(280, 560, 0.1, 'triangle', 0.13);
      }
    },
    playCrest() {
      playTone(523.25, 659.25, 0.11, 'sine', 0.13, 0);
      playTone(659.25, 783.99, 0.12, 'sine', 0.13, 0.07);
      playTone(783.99, 1046.5, 0.18, 'triangle', 0.14, 0.14);
    },
    playHit() {
      playTone(170, 52, 0.24, 'sawtooth', 0.18);
      playTone(120, 42, 0.28, 'square', 0.1, 0.03);
    },
    playWave() {
      playTone(392, 523.25, 0.14, 'triangle', 0.11, 0);
      playTone(523.25, 659.25, 0.2, 'triangle', 0.11, 0.1);
    },
    playBossHorn() {
      playTone(146.8, 130.8, 0.42, 'sawtooth', 0.14, 0);
      playTone(220, 196, 0.42, 'triangle', 0.11, 0.08);
    },
    playThunder() {
      playTone(138, 42, 0.48, 'sawtooth', 0.16, 0);
      playTone(96, 36, 0.56, 'triangle', 0.14, 0.05);
      playTone(880, 320, 0.12, 'square', 0.06, 0.02);
    },
  };
}
