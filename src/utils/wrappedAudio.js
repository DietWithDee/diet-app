/**
 * Lightweight zero-asset Web Audio API ambient music loop for /wrapped.
 * Plays a warm, low-pass filtered neo-soul chord progression with soft chimes.
 */

const CHORD_PROGRESSION = [
  // Fmaj9
  { bass: 87.31, pad: [174.61, 220.0, 261.63, 329.63, 392.0], chime: [523.25, 659.25] },
  // G6
  { bass: 98.0, pad: [196.0, 246.94, 293.66, 329.63, 440.0], chime: [587.33, 493.88] },
  // Em7
  { bass: 82.41, pad: [164.81, 196.0, 246.94, 293.66, 369.99], chime: [587.33, 659.25] },
  // Am9
  { bass: 110.0, pad: [220.0, 261.63, 329.63, 392.0, 493.88], chime: [659.25, 783.99] }
];

const BAR_SECONDS = 2.6; // ~92 BPM 4/4 feel

export function createWrappedSoundEngine() {
  let ctx = null;
  let masterGain = null;
  let filter = null;
  let stepTimer = null;
  let barIndex = 0;
  let muted = false;
  let running = false;
  let disposed = false;

  const ensureContext = () => {
    if (disposed) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, ctx.currentTime);
      filter.Q.setValueAtTime(0.7, ctx.currentTime);

      filter.connect(masterGain);
      masterGain.connect(ctx.destination);
    }
    return ctx;
  };

  const playNote = (freq, startTime, duration, peakGain, type = 'sine') => {
    if (!ctx || !filter || disposed) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.35, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(filter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  };

  const scheduleBar = (index, startTime) => {
    const chord = CHORD_PROGRESSION[index % CHORD_PROGRESSION.length];
    // Warm sub bass pulse
    playNote(chord.bass, startTime, BAR_SECONDS * 0.92, 0.22, 'sine');
    playNote(chord.bass, startTime + BAR_SECONDS * 0.5, BAR_SECONDS * 0.44, 0.12, 'sine');

    // Lush soft pad voices
    chord.pad.forEach((freq, i) => {
      playNote(freq, startTime + i * 0.03, BAR_SECONDS * 0.98, 0.042, i % 2 === 0 ? 'sine' : 'triangle');
    });

    // Airy Rhodes-like chime notes on beats 1 and 3
    playNote(chord.chime[0], startTime + 0.06, 1.35, 0.035, 'sine');
    playNote(chord.chime[1], startTime + BAR_SECONDS * 0.52, 1.15, 0.028, 'sine');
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
    const targetGain = muted ? 0.0001 : 0.28;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.7);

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

  const setMuted = (nextMuted) => {
    muted = Boolean(nextMuted);
    if (!ctx || !masterGain || disposed) return;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(muted ? 0.0001 : 0.28, now + 0.25);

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
    dispose,
    isRunning: () => running && !muted && ctx?.state === 'running'
  };
}
