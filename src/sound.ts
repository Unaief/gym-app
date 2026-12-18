import { getState } from './store';

let ctx: AudioContext | null = null;

/**
 * iOS: por defecto el audio web es "ambiente" y se calla con el interruptor de silencio.
 * "transient" = sonidos cortos tipo aviso: suenan aunque el iPhone esté en silencio y
 * bajan un momento la música (Spotify…) en vez de pararla. Disponible desde iOS 17.
 */
function setSessionType() {
  try {
    const s = (navigator as any).audioSession;
    if (s && s.type !== 'transient') s.type = 'transient';
  } catch {
    /* navegador sin audioSession */
  }
}

/** iOS solo deja sonar audio tras un toque del usuario: se llama en cada toque (ver installAudioUnlock) */
export function unlockAudio() {
  try {
    setSessionType();
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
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

/**
 * Cualquier toque en la app vuelve a activar el audio. iOS lo suspende ("interrupted")
 * al cambiar de app, bloquear la pantalla o cuando suena otra cosa, y solo deja
 * reactivarlo dentro de un toque.
 */
export function installAudioUnlock() {
  const h = () => unlockAudio();
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(ev, h, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  });
}

/** ¿Puede sonar ahora mismo? (para avisar en pantalla si no) */
export const audioReady = () => !!ctx && ctx.state === 'running';

function play(c: AudioContext, freq: number, ms: number, times: number) {
  for (let i = 0; i < times; i++) {
    const t = c.currentTime + 0.02 + i * (ms / 1000 + 0.12);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'square'; // más audible que el seno en el altavoz del móvil y en el gimnasio
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + ms / 1000 + 0.05);
  }
}

export function beep(freq = 880, ms = 160, times = 1) {
  if (!getState().settings.sound || !ctx) return;
  const c = ctx;
  setSessionType();
  if (c.state === 'running') return play(c, freq, ms, times);
  // suspendido o interrumpido: intenta reactivarlo y suena en cuanto se pueda
  c.resume().then(() => play(c, freq, ms, times)).catch(() => {});
}

/** Sonido del aviso "quedan X s" (se usa también en "Probar sonido") */
export const warnBeep = () => beep(660, 180, 3);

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
