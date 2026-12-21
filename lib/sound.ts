let ctx: AudioContext | undefined;

/** Phones only allow sound after a tap, so call this from one before the timers need it. */
export function unlockSound() {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
  } catch { /* Sound is optional. */ }
}
export function beep(frequency: number, length: number) {
  unlockSound();
  if (!ctx || ctx.state !== "running") return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.connect(g); g.connect(ctx.destination);
  o.frequency.value = frequency;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.start(t); o.stop(t + length + 0.05);
}
