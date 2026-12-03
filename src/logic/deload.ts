import type { AppData, Session } from '../types';
import { e1rm, historyFor } from './progression';
import { addDays, daysBetween, today } from './dates';
import { EX_BY_ID } from '../data/exercises';

const bestE1 = (sets: { weight: number | null; reps: number | null }[]) =>
  Math.max(...sets.map((s) => e1rm(s.weight ?? 0, s.reps ?? 0)));

/**
 * Un ejercicio está estancado si en sus 3 últimas sesiones (en ≥ 14 días)
 * no ha superado la mejor marca (1RM estimado) de las sesiones anteriores.
 */
export function stalledExercises(sessions: Session[], exIds: string[]): string[] {
  const normal = sessions.filter((s) => !s.deload);
  return exIds.filter((id) => {
    const ex = EX_BY_ID[id];
    if (!ex || ex.mode !== 'reps' || ex.bodyweight) return false;
    const h = historyFor(normal, id); // reciente → antiguo
    if (h.length < 4) return false;
    const recent = h.slice(0, 3);
    if (daysBetween(recent[2].date, recent[0].date) < 14) return false;
    const before = Math.max(...h.slice(3).map((e) => bestE1(e.sets)));
    const now = Math.max(...recent.map((e) => bestE1(e.sets)));
    return now <= before;
  });
}

export interface DeloadAdvice {
  recommend: boolean;
  stalled: string[];
  weeksSinceDeload: number;
}

export function deloadAdvice(d: AppData, ref = today()): DeloadAdvice {
  const exIds = [...new Set(d.days.flatMap((x) => x.items.map((i) => i.exId)))];
  const stalled = stalledExercises(d.sessions, exIds);
  const since = d.lastDeload ?? d.firstSessionDate;
  const weeks = since ? Math.floor(daysBetween(since, ref) / 7) : 0;
  const tracked = exIds.filter((id) => EX_BY_ID[id]?.mode === 'reps' && !EX_BY_ID[id]?.bodyweight).length;
  const recommend = !isDeloading(d, ref) && weeks >= 5 && stalled.length >= Math.max(3, Math.ceil(tracked * 0.25));
  return { recommend, stalled, weeksSinceDeload: weeks };
}

export function isDeloading(d: AppData, ref = today()): boolean {
  return !!d.deloadUntil && ref <= d.deloadUntil;
}

export const deloadEnd = (start = today()) => addDays(start, 6);
