import { useSyncExternalStore } from 'react';
import type { AppData } from './types';
import { DEFAULT_DAYS } from './data/plan';

const KEY = 'gym-app-v1';

export const DEFAULT_DATA: AppData = {
  version: 2,
  days: DEFAULT_DAYS,
  sessions: [],
  weights: [],
  activities: [],
  protein: [],
  exSettings: {},
  settings: {
    goal: 'recomp',
    proteinPerKg: 1.6,
    shakeGrams: 24,
    rampWeeks: 0,
    sound: true,
    wakeLock: true,
    barKg: 20,
    plates: [25, 20, 15, 10, 5, 2.5, 1.25],
    restWarn: 10,
  },
};

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const d = JSON.parse(raw) as AppData;
    const out = { ...structuredClone(DEFAULT_DATA), ...d, settings: { ...DEFAULT_DATA.settings, ...d.settings } };
    if ((d.version ?? 1) < 2) {
      // v2: sin semanas de reenganche por defecto
      out.settings.rampWeeks = 0;
      out.version = 2;
    }
    return out;
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

let state: AppData = load();
const listeners = new Set<() => void>();

export function getState() {
  return state;
}

export function setState(fn: (d: AppData) => AppData, opts: { keepSavedAt?: boolean } = {}) {
  const next = fn(state);
  if (next === state) return;
  state = opts.keepSavedAt ? next : { ...next, savedAt: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* almacenamiento lleno o bloqueado */
  }
  listeners.forEach((l) => l());
}

export function replaceAll(d: AppData, opts: { keepSavedAt?: boolean } = {}) {
  setState(() => ({ ...structuredClone(DEFAULT_DATA), ...d, settings: { ...DEFAULT_DATA.settings, ...d.settings } }), opts);
}

export function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useData(): AppData {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// Pide al navegador que no borre los datos (iOS lo respeta en apps instaladas)
if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
  navigator.storage.persist().catch(() => {});
}
