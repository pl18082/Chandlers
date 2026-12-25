let audioCtx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (muted) return null;
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function unlockAudio(): void {
  getCtx();
}

export function setMuted(value: boolean): void {
  muted = value;
}

export function isMuted(): boolean {
  return muted;
}

function playTone(
  freq: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  gainValue = 0.14,
  delayMs = 0,
): void {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delayMs / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

export function playGotIt(): void {
  playTone(587.33, 95, 'triangle', 0.16, 0);
  playTone(880, 140, 'triangle', 0.16, 70);
}

export function playSkip(): void {
  playTone(330, 80, 'sine', 0.1, 0);
  playTone(262, 100, 'sine', 0.08, 55);
}

export function playTick(): void {
  playTone(1046.5, 45, 'sine', 0.08, 0);
}

export function playBuzzer(): void {
  playTone(220, 180, 'sawtooth', 0.12, 0);
  playTone(185, 280, 'sawtooth', 0.12, 160);
}

export function playRoundFanfare(): void {
  playTone(523.25, 110, 'triangle', 0.15, 0);
  playTone(659.25, 110, 'triangle', 0.15, 90);
  playTone(783.99, 130, 'triangle', 0.16, 180);
  playTone(1046.5, 220, 'triangle', 0.18, 280);
}
