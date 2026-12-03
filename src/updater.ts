import { registerSW } from 'virtual:pwa-register';

/**
 * Actualización automática:
 * - comprueba si hay versión nueva al abrir, al volver a la app y cada 15 min
 * - en cuanto la nueva está lista, recarga (si no estás entrenando, o al volver a la app)
 */
let reg: ServiceWorkerRegistration | undefined;
let updateSW: ((reload?: boolean) => Promise<void>) | undefined;
let pending = false;

const training = () => {
  try { return !!JSON.parse(localStorage.getItem('gym-app-v1') || '{}').active; } catch { return false; }
};

export function initUpdater() {
  if (!('serviceWorker' in navigator)) return;
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      pending = true;
      // si estás a mitad de entrenamiento no recargamos de golpe: se aplica al volver a la app
      if (!training() || document.visibilityState === 'hidden') updateSW?.(true);
    },
    onRegisteredSW(_url, r) {
      reg = r;
      setInterval(() => r?.update(), 15 * 60 * 1000);
    },
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (pending) updateSW?.(true);
      else reg?.update();
    }
  });
}

/** Botón manual: busca versión nueva y, si no hay forma, recarga limpiando la caché */
export async function forceUpdate() {
  try {
    await reg?.update();
    if (pending) return updateSW?.(true);
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((r) => r.unregister()));
  } finally {
    location.reload();
  }
}
