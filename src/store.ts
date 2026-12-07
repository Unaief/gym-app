import { useSyncExternalStore } from 'react';
import type { AppData } from './types';
import { TEMPLATES } from './data/templates';

const KEY = 'gym-app-v1';

const FIRST = TEMPLATES[0];

export const DEFAULT_DATA: AppData = {
  version: 3,
  days: FIRST.days.map((d) => ({ ...d, id: `t1-${d.id}` })),
  routines: [{ id: 't1', name: FIRST.name, days: FIRST.days.map((d) => ({ ...d, id: `t1-${d.id}` })) }],
  activeRoutineId: 't1',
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
    gymDaysPerWeek: 4,
  },
};

/** Completa campos que falten y migra datos de versiones anteriores */
export function normalize(d: Partial<AppData>): AppData {
  const out = { ...structuredClone(DEFAULT_DATA), ...d, settings: { ...DEFAULT_DATA.settings, ...d.settings } } as AppData;
  const v = d.version ?? 1;
  if (v < 2) out.settings.rampWeeks = 0; // v2: sin semanas de reenganche
  if (v < 3) {
    // v3: varias rutinas. La rutina que ya tenías pasa a ser "Mi rutina"
    const days = d.days?.length ? d.days : structuredClone(DEFAULT_DATA.days);
    out.routines = [{ id: 'mine', name: 'Mi rutina', days }];
    out.activeRoutineId = 'mine';
    out.days = days;
    out.onboarded = true;
  }
  if (!out.days?.length) out.days = structuredClone(DEFAULT_DATA.days);
  if (!out.routines?.length) out.routines = [{ id: 'mine', name: 'Mi rutina', days: out.days }];
  if (!out.routines.some((r) => r.id === out.activeRoutineId)) out.activeRoutineId = out.routines[0].id;
  out.version = 3;
  return out;
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    return normalize(JSON.parse(raw));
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
  setState(() => normalize(d), opts);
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
