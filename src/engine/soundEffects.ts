let audioCtx: AudioContext | null = null;
let lastClickTime = 0;

export function playCollisionSound(intensity: number, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  const now = performance.now();
  if (now - lastClickTime < 45) return;
  lastClickTime = now;

  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const clamped = Math.min(Math.max(intensity, 0.05), 1);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140 + clamped * 280, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(65, audioCtx.currentTime + 0.07);

    gain.gain.setValueAtTime(clamped * 0.14, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.075);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.08);
  } catch {
    // Ignore audio context restrictions
  }
}
