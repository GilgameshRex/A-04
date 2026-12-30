/**
 * 溫潤的東方茶屋程序式音效（Web Audio API）
 * 不依賴任何外部音檔，點擊後即啟動 AudioContext。
 */

let audioCtx: AudioContext | null = null;
let isMuted = false;

function getCtx(): AudioContext | null {
  if (isMuted || typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  delay = 0,
  endFreq?: number
) {
  const ctx = getCtx();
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
}

export const teaAudio = {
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
