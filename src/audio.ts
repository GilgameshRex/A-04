/**
 * 溫潤的東方茶屋程序式音效與環境音（Web Audio API）
 * 不依賴任何外部音檔，點擊後即啟動 AudioContext。
 */

export type AmbientSceneId = 'none' | 'yard' | 'teahouse' | 'forest';

let audioCtx: AudioContext | null = null;
let isMuted = false;
let currentAmbientScene: AmbientSceneId = 'none';
let noiseBuffer: AudioBuffer | null = null;

// Ambient loop nodes
let ambientGain: GainNode | null = null;
let ambientSource: AudioBufferSourceNode | null = null;
let ambientFilter: BiquadFilterNode | null = null;
let cricketTimer: number | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getActiveCtx(): AudioContext | null {
  if (isMuted) return null;
  return getCtx();
}

function ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Warm pink-ish noise
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.018) * 2.2;
  }
  noiseBuffer = buf;
  return buf;
}

function clearCricketLoop() {
  if (cricketTimer !== null) {
    window.clearTimeout(cricketTimer);
    cricketTimer = null;
  }
}

function scheduleCricketChirp() {
  clearCricketLoop();
  if (isMuted || currentAmbientScene !== 'yard') return;
  const delayMs = 2600 + Math.random() * 3400;
  cricketTimer = window.setTimeout(() => {
    if (isMuted || currentAmbientScene !== 'yard') return;
    const ctx = getActiveCtx();
    if (ctx && ctx.state === 'running') {
      const pulses = 2 + Math.floor(Math.random() * 2);
      const baseFreq = 3750 + Math.random() * 380;
      for (let i = 0; i < pulses; i++) {
        const now = ctx.currentTime + i * 0.085;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.0085, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      }
    }
    scheduleCricketChirp();
  }, delayMs);
}

function syncAmbientAudio() {
  if (typeof window === 'undefined') return;
  if (isMuted || currentAmbientScene === 'none') {
    clearCricketLoop();
    if (ambientGain && audioCtx) {
      ambientGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.25);
    }
    return;
  }

  const ctx = getCtx();
  if (!ctx) return;

  if (!ambientSource || !ambientGain || !ambientFilter) {
    const src = ctx.createBufferSource();
    src.buffer = ensureNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    ambientSource = src;
    ambientFilter = filter;
    ambientGain = gain;
  }

  const now = ctx.currentTime;
  if (currentAmbientScene === 'yard') {
    // Soft night breeze + distant crickets
    ambientFilter.type = 'lowpass';
    ambientFilter.frequency.setTargetAtTime(520, now, 0.45);
    ambientFilter.Q.setTargetAtTime(0.55, now, 0.45);
    ambientGain.gain.setTargetAtTime(0.032, now, 0.5);
    scheduleCricketChirp();
  } else if (currentAmbientScene === 'teahouse') {
    // Warm kettle simmer / gentle interior hush
    clearCricketLoop();
    ambientFilter.type = 'bandpass';
    ambientFilter.frequency.setTargetAtTime(360, now, 0.45);
    ambientFilter.Q.setTargetAtTime(0.95, now, 0.45);
    ambientGain.gain.setTargetAtTime(0.026, now, 0.5);
  } else {
    // Misty cool forest shimmer
    clearCricketLoop();
    ambientFilter.type = 'bandpass';
    ambientFilter.frequency.setTargetAtTime(780, now, 0.45);
    ambientFilter.Q.setTargetAtTime(0.85, now, 0.45);
    ambientGain.gain.setTargetAtTime(0.024, now, 0.5);
  }
}

export function setAmbientScene(scene: AmbientSceneId) {
  currentAmbientScene = scene;
  syncAmbientAudio();
}

export function resumeAmbientOnGesture() {
  if (isMuted || currentAmbientScene === 'none') return;
  syncAmbientAudio();
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  delay = 0,
  endFreq?: number
) {
  const ctx = getActiveCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function setAudioMuted(muted: boolean) {
  isMuted = muted;
  syncAmbientAudio();
}

export const teaAudio = {
  footstep(surface: 'stone' | 'wood') {
    const ctx = getActiveCtx();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    // Soft noise rustle
    const src = ctx.createBufferSource();
    src.buffer = ensureNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    if (surface === 'wood') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(280 * jitter, now);
      filter.Q.setValueAtTime(1.8, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.036, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now, Math.random() * 1.5, 0.1);
      // Warm hollow plank knock
      playTone(132 * jitter, 0.065, 'triangle', 0.022, 0, 88 * jitter);
    } else {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(640 * jitter, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.028, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now, Math.random() * 1.5, 0.11);
      // Subtle moss-stone thud
      playTone(96 * jitter, 0.055, 'sine', 0.018, 0, 62 * jitter);
    }
  },
  tap() {
    playTone(520, 0.075, 'triangle', 0.032, 0, 460);
  },
  plant() {
    playTone(330, 0.14, 'sine', 0.05, 0, 440);
  },
  water() {
    playTone(587, 0.12, 'sine', 0.045, 0, 740);
    playTone(880, 0.16, 'sine', 0.03, 0.06, 987);
  },
  harvest() {
    playTone(523, 0.14, 'sine', 0.055, 0);
    playTone(659, 0.16, 'sine', 0.05, 0.07);
    playTone(784, 0.24, 'sine', 0.045, 0.14);
  },
  stepNode() {
    playTone(440, 0.12, 'triangle', 0.04, 0, 523);
  },
  spirit() {
    playTone(659, 0.25, 'sine', 0.045, 0);
    playTone(987, 0.35, 'sine', 0.04, 0.1);
    playTone(1318, 0.45, 'sine', 0.025, 0.2);
  },
  brew() {
    playTone(392, 0.22, 'sine', 0.05, 0, 440);
    playTone(587, 0.28, 'triangle', 0.04, 0.09);
    playTone(784, 0.4, 'sine', 0.045, 0.18);
  },
  upgrade() {
    playTone(440, 0.15, 'sine', 0.05, 0);
    playTone(554, 0.18, 'sine', 0.05, 0.08);
    playTone(659, 0.22, 'sine', 0.055, 0.16);
    playTone(880, 0.36, 'sine', 0.045, 0.24);
  },
  moonTurn() {
    playTone(293.66, 0.7, 'sine', 0.055, 0);
    playTone(440, 0.65, 'sine', 0.04, 0.14);
    playTone(587.33, 0.75, 'sine', 0.032, 0.28);
  },
  retreat() {
    playTone(392, 0.28, 'sine', 0.045, 0, 349);
    playTone(329.6, 0.35, 'sine', 0.04, 0.16, 293.6);
  },
};
