import { getState, setState, uid } from './store';
import { EX_BY_ID } from './data/exercises';
import { historyFor, roundTo, suggest, fmtKg, type Suggestion } from './logic/progression';
import { deloadEnd, isDeloading } from './logic/deload';
import { planItemFor } from './logic/session';
import { addDays, today } from './logic/dates';
import type { AppData, Day, PlanItem, Session, SetLog } from './types';

export function nextDayId(d: AppData): string {
  const done = [...d.sessions].sort((a, b) => b.startedAt - a.startedAt);
  const ids = d.days.map((x) => x.id);
  if (!done.length) return ids[0];
  const i = ids.indexOf(done[0].dayId);
  return ids[(i + 1) % ids.length] ?? ids[0];
}

export function isRamp(d: AppData, date = today()): boolean {
  if (!d.settings.rampWeeks) return false;
  if (!d.firstSessionDate) return true;
  return date < addDays(d.firstSessionDate, d.settings.rampWeeks * 7);
}

export function suggestionFor(d: AppData, item: PlanItem, excludeSessionId?: string): Suggestion {
  const ex = EX_BY_ID[item.exId];
  // las sesiones de descarga no cuentan para la progresión
  const sessions = d.sessions.filter((s) => s.id !== excludeSessionId && !s.deload);
  const hist = historyFor(sessions, item.exId);
  const cfg = d.exSettings[item.exId] ?? {};
  const base = suggest(ex, item, hist, cfg, isRamp(d));
  if (!isDeloading(d)) return base;
  const sets = Math.max(1, Math.ceil(item.sets / 2));
  if (ex.mode !== 'reps' || !hist.length) {
    return { ...base, kind: 'keep', sets, title: `Descarga · ${sets} serie${sets > 1 ? 's' : ''}`, detail: 'Semana de descarga: la mitad de series y sin apretar. El objetivo es recuperar.' };
  }
  const last = hist[0].sets[0].weight ?? 0;
  const inc = cfg.increment ?? ex.increment;
  const w = cfg.assisted ? roundTo(last * 1.1, inc || 1) : roundTo(last * 0.9, inc || 1);
  return {
    ...base, kind: 'keep', sets, weight: w, target: item.min,
    title: `Descarga · ${sets} × ${item.min} con ${fmtKg(w)}`,
    detail: 'Semana de descarga: ~10 % menos de peso, la mitad de series y dejando 3-4 reps en reserva. La semana que viene vuelves más fuerte.',
  };
}

export function startDeload() {
  setState((d) => ({ ...d, deloadUntil: deloadEnd(), lastDeload: today() }));
}

export function stopDeload() {
  setState((d) => ({ ...d, deloadUntil: undefined }));
}

export function startSession(dayId: string) {
  setState((d) => {
    const day = d.days.find((x) => x.id === dayId) ?? d.days[0];
    const session: Session = {
      id: uid(),
      deload: isDeloading(d) || undefined,
      dayId: day.id,
      dayName: day.name,
      routineId: d.activeRoutineId,
      date: today(),
      startedAt: Date.now(),
      entries: day.items.map((it) => {
        const sg = suggestionFor(d, it);
        const sets: SetLog[] = Array.from({ length: sg.sets }, () => ({ weight: sg.weight, reps: null, done: false }));
        return { exId: it.exId, sets };
      }),
    };
    return { ...d, active: session };
  });
}

function updateActive(fn: (s: Session) => Session) {
  setState((d) => (d.active ? { ...d, active: fn(d.active) } : d));
}

export function updateSet(exIdx: number, setIdx: number, patch: Partial<SetLog>) {
  updateActive((s) => {
    const entries = s.entries.map((e, i) => {
      if (i !== exIdx) return e;
      const sets = e.sets.map((x, j) => (j === setIdx ? { ...x, ...patch } : x));
      // al cambiar el peso de una serie no hecha, propágalo a las siguientes no hechas
      if (patch.weight !== undefined) {
        for (let k = setIdx + 1; k < sets.length; k++) if (!sets[k].done) sets[k] = { ...sets[k], weight: patch.weight };
      }
      return { ...e, sets };
    });
    return { ...s, entries };
  });
}

export function addSet(exIdx: number) {
  updateActive((s) => ({
    ...s,
    entries: s.entries.map((e, i) => {
      if (i !== exIdx) return e;
      const last = e.sets[e.sets.length - 1];
      return { ...e, sets: [...e.sets, { weight: last?.weight ?? null, reps: null, done: false }] };
    }),
  }));
}

export function removeSet(exIdx: number) {
  updateActive((s) => ({
    ...s,
    entries: s.entries.map((e, i) => (i === exIdx && e.sets.length > 1 ? { ...e, sets: e.sets.slice(0, -1) } : e)),
  }));
}

export function setEntryNote(exIdx: number, note: string) {
  updateActive((s) => ({ ...s, entries: s.entries.map((e, i) => (i === exIdx ? { ...e, note } : e)) }));
}

export function finishSession(feeling?: number) {
  setState((d) => {
    if (!d.active) return d;
    const s: Session = { ...d.active, endedAt: Date.now(), feeling };
    const anyDone = s.entries.some((e) => e.sets.some((x) => x.done));
    if (!anyDone) return { ...d, active: undefined };
    return {
      ...d,
      active: undefined,
      sessions: [...d.sessions, s],
      firstSessionDate: d.firstSessionDate ?? s.date,
    };
  });
}

export function discardSession() {
  setState((d) => ({ ...d, active: undefined }));
}

export function deleteSession(id: string) {
  setState((d) => {
    const sessions = d.sessions.filter((s) => s.id !== id);
    const first = sessions.map((s) => s.date).sort()[0];
    return { ...d, sessions, firstSessionDate: first };
  });
}

export function getActive() {
  return getState().active;
}

// ───────── Rutinas ─────────

/** Cambia los días de una rutina (y la copia activa si es la activa) */
export function updateRoutineDays(routineId: string, fn: (days: Day[]) => Day[]) {
  setState((d) => {
    const routines = (d.routines ?? []).map((r) => (r.id === routineId ? { ...r, days: fn(r.days) } : r));
    const active = routines.find((r) => r.id === d.activeRoutineId);
    return { ...d, routines, days: active ? active.days : d.days };
  });
}

export function renameRoutine(id: string, name: string) {
  setState((d) => ({ ...d, routines: (d.routines ?? []).map((r) => (r.id === id ? { ...r, name } : r)) }));
}

export function activateRoutine(id: string) {
  setState((d) => {
    const r = d.routines?.find((x) => x.id === id);
    return r ? { ...d, activeRoutineId: id, days: r.days } : d;
  });
}

/** Crea una rutina copiando `days` con ids nuevos. Devuelve su id */
export function createRoutine(name: string, days: Day[], activate = false): string {
  const rid = uid().slice(0, 8);
  const fresh = days.map((day, k) => ({ ...structuredClone(day), id: `${rid}-${k}` }));
  setState((d) => ({
    ...d,
    routines: [...(d.routines ?? []), { id: rid, name, days: fresh }],
    ...(activate ? { activeRoutineId: rid, days: fresh } : {}),
  }));
  return rid;
}

export function emptyDays(n: number): Day[] {
  return Array.from({ length: n }, (_, k) => ({ id: String(k), name: `Día ${k + 1}`, focus: '', items: [] }));
}

export function deleteRoutine(id: string) {
  setState((d) => {
    const routines = (d.routines ?? []).filter((r) => r.id !== id);
    if (!routines.length || id === d.activeRoutineId) return d;
    return { ...d, routines };
  });
}

// ───────── Cambiar un ejercicio solo para hoy ─────────

/** Sustituye el ejercicio `exIdx` del entrenamiento en curso. No toca la rutina. */
export function swapToday(exIdx: number, newExId: string) {
  setState((d) => {
    const s = d.active;
    if (!s) return d;
    const e = s.entries[exIdx];
    const original = e.from ?? e.exId;
    const from = newExId === original ? undefined : original;
    const draft = { exId: newExId, from, sets: e.sets };
    const item = planItemFor(d, s, draft);
    const sg = suggestionFor(d, item);
    const sets: SetLog[] = Array.from({ length: sg.sets }, () => ({ weight: sg.weight, reps: null, done: false }));
    const entries = s.entries.map((x, k) => (k === exIdx ? { exId: newExId, from, sets } : x));
    return { ...d, active: { ...s, entries } };
  });
}
