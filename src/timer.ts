import { useEffect, useState, useSyncExternalStore } from 'react';
import { beep } from './sound';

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

/** Reloj global: avisa 10 s antes y al terminar el descanso */
export function useRestTicker() {
  const r = useRest();
  const [, force] = useState(0);
  useEffect(() => {
    if (!r) return;
    const id = setInterval(() => {
      const left = (r.endsAt - Date.now()) / 1000;
      if (left <= 10 && left > 9 && !warned) {
        warned = true;
        beep(660, 120, 1);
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
