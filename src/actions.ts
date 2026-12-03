import { getState, setState, uid } from './store';
import { EX_BY_ID } from './data/exercises';
import { historyFor, suggest, type Suggestion } from './logic/progression';
import { addDays, today } from './logic/dates';
import type { AppData, PlanItem, Session, SetLog } from './types';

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
  const sessions = d.sessions.filter((s) => s.id !== excludeSessionId);
  return suggest(ex, item, historyFor(sessions, item.exId), d.exSettings[item.exId], isRamp(d));
}

export function startSession(dayId: string) {
  setState((d) => {
    const day = d.days.find((x) => x.id === dayId) ?? d.days[0];
    const session: Session = {
      id: uid(),
      dayId: day.id,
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
