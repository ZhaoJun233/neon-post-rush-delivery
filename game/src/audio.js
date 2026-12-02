export function createSoundEngine() {
  return {
    ctx: null,
    muted: false,
    unlocked: false,
  };
}

export function unlockAudio(sound) {
  if (sound.unlocked && sound.ctx) {
    if (sound.ctx.state === 'suspended') {
      sound.ctx.resume().catch(() => {});
    }
    return;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    sound.ctx = new AudioCtx();
    sound.unlocked = true;
    if (sound.ctx.state === 'suspended') {
      sound.ctx.resume().catch(() => {});
    }
  } catch {
    sound.ctx = null;
  }
}

export function toggleMute(sound) {
  sound.muted = !sound.muted;
  return sound.muted;
}

function playTone(sound, options) {
  if (sound.muted || !sound.ctx) return;
  const ctx = sound.ctx;
  const now = ctx.currentTime + (options.delay || 0);
  const duration = options.duration || 0.14;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = options.type || 'triangle';
  osc.frequency.setValueAtTime(options.startFreq, now);
  if (options.endFreq && options.endFreq !== options.startFreq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.endFreq),
      now + duration,
    );
  }
  const peak = options.gain || 0.12;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst(sound, duration, filterFreq, peakGain) {
  if (sound.muted || !sound.ctx) return;
  const ctx = sound.ctx;
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 1.4;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(peakGain, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
  source.stop(now + duration + 0.02);
}

export function playPickupPop(sound, stackCount) {
  const base = 360 + Math.min(stackCount, 4) * 95;
  playTone(sound, {
    type: 'sine',
    startFreq: base * 0.72,
    endFreq: base * 1.25,
    duration: 0.11,
    gain: 0.11,
  });
}

export function playDeliveryChime(sound, comboCount, deliveredCount) {
  const semitoneStep = Math.min(comboCount, 12);
  const root = 440 * Math.pow(2, semitoneStep / 12);
  playTone(sound, {
    type: 'triangle',
    startFreq: root,
    endFreq: root * 1.01,
    duration: 0.18,
    gain: 0.14,
    delay: 0,
  });
  playTone(sound, {
    type: 'sine',
    startFreq: root * 1.25,
    endFreq: root * 1.26,
    duration: 0.2,
    gain: 0.12,
    delay: 0.055,
  });
  if (deliveredCount >= 2 || comboCount >= 3) {
    playTone(sound, {
      type: 'triangle',
      startFreq: root * 1.5,
      endFreq: root * 1.52,
      duration: 0.24,
      gain: 0.11,
      delay: 0.11,
    });
  }
}

export function playDashWhoosh(sound) {
  playNoiseBurst(sound, 0.14, 1450, 0.09);
  playTone(sound, {
    type: 'sawtooth',
    startFreq: 310,
    endFreq: 120,
    duration: 0.13,
    gain: 0.05,
  });
}

export function playNearMissSpark(sound) {
  playTone(sound, {
    type: 'sine',
    startFreq: 780,
    endFreq: 1320,
    duration: 0.12,
    gain: 0.09,
  });
}

export function playParcelExpire(sound) {
  playTone(sound, {
    type: 'sawtooth',
    startFreq: 260,
    endFreq: 130,
    duration: 0.22,
    gain: 0.08,
  });
}

export function playCourierHit(sound) {
  playNoiseBurst(sound, 0.22, 320, 0.16);
  playTone(sound, {
    type: 'sawtooth',
    startFreq: 155,
    endFreq: 48,
    duration: 0.3,
    gain: 0.17,
  });
}

export function playWaveClearFanfare(sound) {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone(sound, {
      type: 'triangle',
      startFreq: freq,
      endFreq: freq,
      duration: 0.26,
      gain: 0.12,
      delay: idx * 0.075,
    });
  });
}

export function playTwistAlert(sound) {
  playTone(sound, {
    type: 'square',
    startFreq: 420,
    endFreq: 620,
    duration: 0.13,
    gain: 0.07,
    delay: 0,
  });
  playTone(sound, {
    type: 'square',
    startFreq: 620,
    endFreq: 840,
    duration: 0.16,
    gain: 0.07,
    delay: 0.12,
  });
}

export function playGameOverChord(sound) {
  const notes = [330, 277.18, 220, 146.83];
  notes.forEach((freq, idx) => {
    playTone(sound, {
      type: 'sawtooth',
      startFreq: freq,
      endFreq: freq * 0.94,
      duration: 0.36,
      gain: 0.09,
      delay: idx * 0.11,
    });
  });
}
