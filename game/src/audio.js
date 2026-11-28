// All sound is synthesized with WebAudio — no audio files, no network. Short blips for
// jumps and corn, a gobble, a whoosh for the Feather Dash, an alarm when the farmer closes
// in, and a little autumn banjo-pluck loop that keeps time while you run.
export function createAudio() {
  let context = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let step = 0;

  /** The plucky autumn melody, one note per step, in A minor pentatonic. */
  const MELODY = [220, 261.6, 329.6, 392, 440, 392, 329.6, 261.6, 220, 0, 329.6, 392, 440, 523.3, 440, 392];
  const BASS = [110, 0, 110, 0, 130.8, 0, 164.8, 0, 110, 0, 110, 0, 146.8, 0, 164.8, 0];

  function ensure() {
    if (context) return true;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ensure() || muted) return;
    try {
      const t0 = context.currentTime + when;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Audio is decoration: a failure here never stops the game.
    }
  }

  function noise(dur, vol, lowpass) {
    if (!ensure() || muted) return;
    try {
      const t0 = context.currentTime;
      const len = Math.floor(context.sampleRate * dur);
      const buffer = context.createBuffer(1, len, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = context.createBufferSource();
      src.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = context.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t0);
    } catch {
      // Audio is decoration.
    }
  }

  function startMusic() {
    if (musicTimer !== null || !ensure()) return;
    musicTimer = window.setInterval(() => {
      if (muted || document.hidden) return;
      const note = MELODY[step % MELODY.length];
      const bass = BASS[step % BASS.length];
      if (note > 0) tone(note, 0.22, 'triangle', 0.16);
      if (bass > 0) tone(bass, 0.3, 'sine', 0.14);
      step += 1;
    }, 210);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    jump() {
      tone(280, 0.16, 'square', 0.12, 0, 620);
    },
    slide() {
      noise(0.18, 0.1, 900);
    },
    dash() {
      noise(0.35, 0.22, 2400);
      tone(500, 0.25, 'sawtooth', 0.08, 0, 1100);
    },
    corn(combo) {
      tone(660 + Math.min(combo, 5) * 90, 0.12, 'sine', 0.2);
      tone(990 + Math.min(combo, 5) * 90, 0.14, 'sine', 0.14, 0.06);
    },
    hit() {
      tone(140, 0.25, 'sawtooth', 0.25, 0, 55);
      noise(0.2, 0.2, 500);
    },
    hide() {
      tone(420, 0.12, 'triangle', 0.14, 0, 840);
    },
    relic() {
      [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.09));
    },
    stageClear() {
      [392, 523.3, 659.3].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, i * 0.1));
    },
    alarm() {
      tone(880, 0.14, 'square', 0.1);
      tone(660, 0.14, 'square', 0.1, 0.16);
    },
    gobble() {
      [300, 240, 300, 200, 260].forEach((f, i) => tone(f, 0.09, 'square', 0.14, i * 0.09));
    },
    fanfare() {
      [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.35, 'triangle', 0.18, i * 0.12));
    },
    caught() {
      [392, 311, 233, 175].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.14, i * 0.18));
    },
    stopMusic,
  };
}
