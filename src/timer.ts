import { useEffect, useState, useSyncExternalStore } from 'react';
import { beep, warnBeep } from './sound';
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

export type Cue = 'warn' | 'tick' | 'end';

/**
 * Qué debe sonar en este instante del descanso (lógica pura, probada).
 * El aviso salta en cuanto quedan ≤ `warn` s, aunque el reloj vaya con retraso,
 * y solo si el descanso es más largo que el aviso.
 */
export function restCue(left: number, total: number, warn: number, st: { warned: boolean; lastTick: number }): Cue[] {
  const out: Cue[] = [];
  if (left <= 0) return ['end'];
  if (warn > 3 && total > warn && left <= warn && left > 3 && !st.warned) {
    st.warned = true;
    out.push('warn');
  }
  const sec = Math.ceil(left);
  if (sec >= 1 && sec <= 3 && sec !== st.lastTick) {
    st.lastTick = sec;
    out.push('tick');
  }
  return out;
}

/** Reloj global: avisa X s antes (ajustable), pita los 3 últimos segundos y al terminar */
export function useRestTicker() {
  const r = useRest();
  const [, force] = useState(0);
  useEffect(() => {
    if (!r) return;
    const run = () => {
      const left = (r.endsAt - Date.now()) / 1000;
      // si se añade tiempo (+15) y vuelve a quedar más que el aviso, que avise otra vez
      const warn = getState().settings.restWarn;
      if (warned && left > warn + 1) warned = false;
      const st = { warned, lastTick };
      const cues = restCue(left, r.total, warn, st);
      warned = st.warned;
      lastTick = st.lastTick;
      for (const c of cues) {
        if (c === 'warn') warnBeep();
        if (c === 'tick') beep(760, 120, 1);
        if (c === 'end') { beep(990, 300, 3); stopRest(); }
      }
      force((x) => x + 1);
    };
    run();
    const id = setInterval(run, 250);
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
