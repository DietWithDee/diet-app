/**
 * Lightweight zero-asset Web Audio API groove engine for /wrapped.
 * Synthesizes an uplifting neo-soul / afro-chill 8-bar loop (electric piano chords,
 * audible octave bass, soft kick/rim/shaker pocket, and pentatonic lead melody),
 * mastered through a DynamicsCompressor for clean loudness on laptop & phone speakers.
 */

const CHORD_PROGRESSION = [
  // Fmaj9
  {
    bass: 87.31,
    pad: [174.61, 220.0, 261.63, 329.63, 392.0],
    melodyA: [659.25, 587.33, 523.25, 659.25],
    melodyB: [783.99, 659.25, 587.33, 523.25]
  },
  // G6
  {
    bass: 98.0,
    pad: [196.0, 246.94, 293.66, 329.63, 440.0],
    melodyA: [587.33, 659.25, 783.99, 659.25],
    melodyB: [880.0, 783.99, 659.25, 587.33]
  },
  // Em7
  {
    bass: 82.41,
    pad: [164.81, 196.0, 246.94, 293.66, 369.99],
    melodyA: [587.33, 493.88, 523.25, 659.25],
    melodyB: [739.99, 659.25, 587.33, 493.88]
  },
  // Am9
  {
    bass: 110.0,
    pad: [220.0, 261.63, 329.63, 392.0, 493.88],
    melodyA: [659.25, 783.99, 880.0, 783.99],
    melodyB: [987.77, 880.0, 783.99, 659.25]
  }
];

const CHAPTER_BRIGHTNESS = {
  intro: 2600,
  consultations: 2200,
  articlesRead: 2500,
  articlesShared: 2900,
  plansBought: 3100,
  receipt: 2300,
  outro: 3400
};

const BAR_SECONDS = 2.35; // ~102 BPM 4/4 groove
const MASTER_VOLUME = 0.72;

export function createWrappedSoundEngine() {
  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let filter = null;
  let noiseBuffer = null;
  let stepTimer = null;
  let barIndex = 0;
  let muted = false;
  let running = false;
  let disposed = false;

  const createNoiseBuffer = (audioCtx) => {
    const length = Math.floor(audioCtx.sampleRate * 0.25);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  };

  const ensureContext = () => {
    if (disposed) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctx) {
      ctx = new AudioCtx();
      noiseBuffer = createNoiseBuffer(ctx);

      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, ctx.currentTime);
      filter.Q.setValueAtTime(0.9, ctx.currentTime);

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(12, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      compressor.release.setValueAtTime(0.2, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      filter.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);
    }
    return ctx;
  };

  const playTone = (freq, startTime, duration, peakGain, type = 'sine', detuneCents = 0) => {
    if (!ctx || !filter || disposed) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (detuneCents) osc.detune.setValueAtTime(detuneCents, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.04, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(filter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  };

  const playKick = (startTime, punch = 0.42) => {
    if (!ctx || !compressor || disposed) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, startTime);
    osc.frequency.exponentialRampToValueAtTime(46, startTime + 0.11);

    gain.gain.setValueAtTime(punch, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.22);

    osc.connect(gain);
    gain.connect(compressor);
    osc.start(startTime);
    osc.stop(startTime + 0.25);
  };

  const playPerc = (startTime, { freq = 6500, q = 2.0, duration = 0.055, peak = 0.09 } = {}) => {
    if (!ctx || !noiseBuffer || !filter || disposed) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, startTime);
    bp.Q.setValueAtTime(q, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(filter);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  };

  const scheduleBar = (index, startTime) => {
    const chord = CHORD_PROGRESSION[index % CHORD_PROGRESSION.length];
    const beat = BAR_SECONDS / 4;
    const isAltBar = Math.floor(index / CHORD_PROGRESSION.length) % 2 === 1;
    const melody = isAltBar ? chord.melodyB : chord.melodyA;

    // 1. Octave bassline (warm sub + upper harmonic so phones hear it clearly)
    [0, 1.5, 2.5].forEach((beatOffset, idx) => {
      const t = startTime + beatOffset * beat;
      const len = idx === 1 ? beat * 0.85 : beat * 1.15;
      playTone(chord.bass, t, len, 0.28, 'sine');
      playTone(chord.bass * 2, t, len * 0.8, 0.11, 'triangle');
    });

    // 2. Warm detuned electric piano / pad stabs (beat 1 + subtle syncopated push on beat 2.5)
    chord.pad.forEach((freq, i) => {
      const voiceGain = 0.068 - i * 0.005;
      playTone(freq, startTime + i * 0.015, BAR_SECONDS * 0.62, voiceGain, 'triangle', -4);
      playTone(freq, startTime + i * 0.015, BAR_SECONDS * 0.62, voiceGain * 0.8, 'sine', 4);
      if (i > 0) {
        playTone(freq, startTime + beat * 2.5 + i * 0.01, beat * 1.3, voiceGain * 0.72, 'sine');
      }
    });

    // 3. Soft Afro-chill / Neo-soul drum pocket
    playKick(startTime, 0.42);
    playKick(startTime + beat * 2.5, 0.3);
    playPerc(startTime + beat * 1, { freq: 1850, q: 2.6, duration: 0.065, peak: 0.14 });
    playPerc(startTime + beat * 3, { freq: 1850, q: 2.6, duration: 0.065, peak: 0.14 });

    // Light swung 8th-note shakers
    for (let step = 0; step < 8; step += 1) {
      const swing = step % 2 === 1 ? beat * 0.04 : 0;
      const accent = step % 2 === 0 ? 0.065 : 0.04;
      playPerc(startTime + step * (beat * 0.5) + swing, {
        freq: 7200,
        q: 1.4,
        duration: 0.038,
        peak: accent
      });
    }

    // 4. Playful pentatonic Rhodes/bell hook
    [0.25, 1.25, 2.25, 3.25].forEach((offset, idx) => {
      playTone(melody[idx], startTime + offset * beat, beat * 0.95, 0.065, 'sine');
    });
  };

  const start = async () => {
    if (disposed) return false;
    const audioCtx = ensureContext();
    if (!audioCtx) return false;

    if (audioCtx.state === 'suspended') {
      try {
        await audioCtx.resume();
      } catch {
        return false;
      }
    }

    if (audioCtx.state !== 'running') return false;

    const now = audioCtx.currentTime;
    const targetGain = muted ? 0.0001 : MASTER_VOLUME;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.55);

    if (!running) {
      running = true;
      scheduleBar(barIndex++, now + 0.04);
      stepTimer = window.setInterval(() => {
        if (!ctx || ctx.state !== 'running' || muted || disposed) return;
        scheduleBar(barIndex++, ctx.currentTime + 0.05);
      }, BAR_SECONDS * 1000);
    }

    return true;
  };

  const setChapter = (chapterId) => {
    if (!ctx || !filter || disposed) return;
    const targetFreq = CHAPTER_BRIGHTNESS[chapterId] || 2600;
    const now = ctx.currentTime;
    filter.frequency.cancelScheduledValues(now);
    filter.frequency.setValueAtTime(filter.frequency.value, now);
    filter.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.6);

    // Subtle rising shimmer cue when snapping into a new chapter while unmuted
    if (!muted && ctx.state === 'running' && chapterId !== 'intro') {
      playTone(659.25, now + 0.01, 0.28, 0.045, 'sine');
      playTone(987.77, now + 0.07, 0.35, 0.035, 'sine');
    }
  };

  const setMuted = (nextMuted) => {
    muted = Boolean(nextMuted);
    if (!ctx || !masterGain || disposed) return;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(muted ? 0.0001 : MASTER_VOLUME, now + 0.25);

    if (!muted) {
      start();
    }
  };

  const pause = () => {
    if (ctx && ctx.state === 'running' && !disposed) {
      ctx.suspend().catch(() => {});
    }
  };

  const dispose = () => {
    disposed = true;
    running = false;
    if (stepTimer) {
      window.clearInterval(stepTimer);
      stepTimer = null;
    }
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  };

  return {
    start,
    pause,
    setMuted,
    setChapter,
    dispose,
    isRunning: () => running && !muted && ctx?.state === 'running'
  };
}
