import { useEffect, useState, useSyncExternalStore } from 'react';
import { beep } from './sound';
import { getState } from './store';

export interface Rest {
  endsAt: number;
  total: number;
  label: string;
}

const KEY = 'gym-app-rest';
let rest: Rest | null = (() => {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null') as Rest | null;
    return r && r.endsAt > Date.now() ? r : null;
  } catch {
    return null;
  }
})();
const ls = new Set<() => void>();
const emit = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(rest));
  } catch {}
  ls.forEach((l) => l());
};

export function startRest(seconds: number, label: string) {
  rest = { endsAt: Date.now() + seconds * 1000, total: seconds, label };
  warned = false;
  lastTick = -1;
  emit();
}
export function addRest(seconds: number) {
  if (!rest) return;
  rest = { ...rest, endsAt: rest.endsAt + seconds * 1000, total: Math.max(1, rest.total + seconds) };
  emit();
}
export function stopRest() {
  rest = null;
  emit();
}
export function useRest() {
  return useSyncExternalStore(
    (cb) => {
      ls.add(cb);
      return () => ls.delete(cb);
    },
    () => rest,
  );
}

let warned = false;
let lastTick = -1;

/** Reloj global: avisa X s antes (ajustable), pita los 3 últimos segundos y al terminar */
export function useRestTicker() {
  const r = useRest();
  const [, force] = useState(0);
  useEffect(() => {
    if (!r) return;
    const id = setInterval(() => {
      const left = (r.endsAt - Date.now()) / 1000;
      const warn = getState().settings.restWarn;
      if (warn > 3 && left <= warn && left > warn - 1.5 && !warned) {
        warned = true;
        beep(660, 140, 2);
      }
      const sec = Math.ceil(left);
      if (sec >= 1 && sec <= 3 && sec !== lastTick) {
        lastTick = sec;
        beep(760, 90, 1);
      }
      if (left <= 0) {
        beep(990, 220, 3);
        stopRest();
      }
      force((x) => x + 1);
    }, 250);
    return () => clearInterval(id);
  }, [r]);
  return r;
}

/** Re-render cada `ms` (relojes en pantalla) */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
