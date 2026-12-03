/**
 * Copia automática en la nube usando un Gist secreto de GitHub.
 * - Al abrir la app: baja la copia y, si es más nueva que la del móvil, la usa.
 * - En cada cambio: sube la copia (agrupando cambios cada pocos segundos).
 * - Al salir de la app o recuperar internet: sube lo pendiente.
 * El token se guarda solo en este móvil y nunca va dentro de la copia.
 */
import { useSyncExternalStore } from 'react';
import { getState, replaceAll, subscribe } from './store';
import type { AppData } from './types';

const KEY = 'gym-app-cloud';
const FILE = 'gym-app.json';
const DESC = 'Gym App · copia de seguridad (no borrar)';
const API = 'https://api.github.com';

export type CloudStatus = 'off' | 'syncing' | 'ok' | 'pending' | 'error';

export interface CloudState {
  token?: string;
  gistId?: string;
  status: CloudStatus;
  lastSync?: number;
  error?: string;
  user?: string;
}

let cs: CloudState = (() => {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    return c?.token ? { ...c, status: 'pending' } : { status: 'off' };
  } catch {
    return { status: 'off' };
  }
})();
const ls = new Set<() => void>();
function setCloud(p: Partial<CloudState>) {
  cs = { ...cs, ...p };
  const { token, gistId, lastSync, user } = cs;
  try { localStorage.setItem(KEY, JSON.stringify({ token, gistId, lastSync, user })); } catch {}
  ls.forEach((l) => l());
}
export function useCloud() {
  return useSyncExternalStore((cb) => { ls.add(cb); return () => ls.delete(cb); }, () => cs);
}

async function gh(path: string, init: RequestInit = {}) {
  const res = await fetch(API + path, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cs.token}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  if (res.status === 401) throw new Error('El token no es válido o ha caducado.');
  if (res.status === 403 || res.status === 404) throw new Error('El token no tiene permiso de "gist".');
  if (!res.ok) throw new Error(`GitHub respondió ${res.status}`);
  return res.json();
}

const payload = () => {
  const { active, ...rest } = getState();
  return JSON.stringify({ ...rest, active }, null, 0);
};

async function readRemote(): Promise<AppData | null> {
  if (!cs.gistId) return null;
  const g = await gh(`/gists/${cs.gistId}`);
  const f = g.files?.[FILE];
  if (!f) return null;
  const text = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
  return JSON.parse(text) as AppData;
}

let pushing = false;
let again = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let applyingRemote = false;

export async function push() {
  if (!cs.token || !cs.gistId) return;
  if (pushing) { again = true; return; }
  if (!navigator.onLine) { setCloud({ status: 'pending' }); return; }
  pushing = true;
  setCloud({ status: 'syncing' });
  try {
    await gh(`/gists/${cs.gistId}`, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: payload() } } }) });
    setCloud({ status: 'ok', lastSync: Date.now(), error: undefined });
  } catch (e) {
    setCloud({ status: 'error', error: (e as Error).message });
  } finally {
    pushing = false;
    if (again) { again = false; push(); }
  }
}

function schedulePush() {
  if (!cs.token || applyingRemote) return;
  setCloud({ status: 'pending' });
  if (timer) clearTimeout(timer);
  timer = setTimeout(push, 2500);
}

/** Baja la copia y se queda con la más reciente */
export async function pull(): Promise<'remote' | 'local' | 'none'> {
  if (!cs.token || !cs.gistId) return 'none';
  if (!navigator.onLine) { setCloud({ status: 'pending' }); return 'none'; }
  setCloud({ status: 'syncing' });
  try {
    const remote = await readRemote();
    const local = getState();
    if (remote && (remote.savedAt ?? 0) > (local.savedAt ?? 0)) {
      applyingRemote = true;
      // si estabas entrenando en este móvil, no lo pierdas
      replaceAll({ ...remote, active: local.active ?? remote.active }, { keepSavedAt: true });
      applyingRemote = false;
      setCloud({ status: 'ok', lastSync: Date.now(), error: undefined });
      return 'remote';
    }
    if (!remote || (remote.savedAt ?? 0) < (local.savedAt ?? 0)) await push();
    else setCloud({ status: 'ok', lastSync: Date.now(), error: undefined });
    return 'local';
  } catch (e) {
    applyingRemote = false;
    setCloud({ status: 'error', error: (e as Error).message });
    return 'none';
  }
}

/** Conecta con un token: busca una copia existente o crea una nueva */
export async function connect(token: string): Promise<{ restored: boolean; sessions: number }> {
  setCloud({ token: token.trim(), status: 'syncing', error: undefined });
  try {
    const me = await gh('/user');
    let gistId: string | undefined;
    for (let page = 1; page <= 5 && !gistId; page++) {
      const list = (await gh(`/gists?per_page=100&page=${page}`)) as { id: string; description: string; files: Record<string, unknown> }[];
      gistId = list.find((g) => g.files?.[FILE] && g.description === DESC)?.id;
      if (list.length < 100) break;
    }
    if (!gistId) {
      const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: DESC, public: false, files: { [FILE]: { content: payload() } } }) });
      gistId = g.id;
      setCloud({ gistId, user: me.login, status: 'ok', lastSync: Date.now() });
      return { restored: false, sessions: getState().sessions.length };
    }
    setCloud({ gistId, user: me.login });
    const r = await pull();
    return { restored: r === 'remote', sessions: getState().sessions.length };
  } catch (e) {
    setCloud({ token: undefined, gistId: undefined, status: 'off', error: (e as Error).message });
    throw e;
  }
}

export function disconnect() {
  cs = { status: 'off' };
  try { localStorage.removeItem(KEY); } catch {}
  ls.forEach((l) => l());
}

export function gistUrl() {
  return cs.gistId && cs.user ? `https://gist.github.com/${cs.user}/${cs.gistId}` : undefined;
}

/** Arranque: sincroniza al abrir, en cada cambio, al volver a la app y al recuperar internet */
export function initCloud() {
  subscribe(schedulePush);
  if (cs.token) pull();
  document.addEventListener('visibilitychange', () => {
    if (!cs.token) return;
    if (document.visibilityState === 'hidden') { if (cs.status === 'pending') push(); }
    else pull();
  });
  window.addEventListener('online', () => cs.token && pull());
}
