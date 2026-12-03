import { getState } from './store';

let ctx: AudioContext | null = null;

/** iOS solo deja sonar audio tras un toque del usuario: llamamos a esto en cada botón importante */
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    // pitido silencioso para "despertar" el audio en iOS
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.01);
  } catch {
    /* sin audio */
  }
}

export function beep(freq = 880, ms = 160, times = 1) {
  if (!getState().settings.sound || !ctx) return;
  for (let i = 0; i < times; i++) {
    const t = ctx.currentTime + i * (ms / 1000 + 0.12);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + ms / 1000 + 0.05);
  }
}

let lock: any = null;
export async function keepAwake(on: boolean) {
  try {
    if (on && getState().settings.wakeLock && 'wakeLock' in navigator) {
      if (!lock) lock = await (navigator as any).wakeLock.request('screen');
      lock?.addEventListener?.('release', () => (lock = null));
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch {
    lock = null;
  }
}
