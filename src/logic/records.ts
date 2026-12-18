import type { Exercise, Session } from '../types';
import { e1rm, historyFor } from './progression';
import { fmtLoad, loadFactor } from './load';

export interface Record {
  exId: string;
  text: string;
}

export interface Best {
  weight: number; // mayor peso usado
  repsAtWeight: number; // reps máximas con ese peso
  e1rm: number;
  reps: number; // máximo de reps/segundos (ejercicios sin peso)
}

/** Mejores marcas de un ejercicio. `weight` es el peso apuntado (c/u en mancuernas); `e1rm`, sobre la carga total. */
export function bestEver(sessions: Session[], exId: string, factor = 1): Best | null {
  const h = historyFor(sessions, exId);
  if (!h.length) return null;
  const b: Best = { weight: 0, repsAtWeight: 0, e1rm: 0, reps: 0 };
  for (const e of h) for (const s of e.sets) {
    const w = s.weight ?? 0, r = s.reps ?? 0;
    if (w > b.weight) { b.weight = w; b.repsAtWeight = r; }
    else if (w === b.weight && r > b.repsAtWeight) b.repsAtWeight = r;
    b.e1rm = Math.max(b.e1rm, e1rm(w * factor, r));
    b.reps = Math.max(b.reps, r);
  }
  return b;
}


/** Récords conseguidos en `session` respecto a todas las sesiones anteriores */
export function recordsIn(session: Session, previous: Session[], exById: (id: string) => Exercise | undefined, assisted: (id: string) => boolean): Record[] {
  const out: Record[] = [];
  for (const entry of session.entries) {
    const ex = exById(entry.exId);
    if (!ex || ex.mode === 'power') continue;
    const done = entry.sets.filter((s) => s.done && (s.reps ?? 0) > 0);
    if (!done.length) continue;
    const prev = bestEver(previous, entry.exId, loadFactor(ex));
    const kg = (x: number) => fmtLoad(ex, x);
    if (!prev) continue; // la primera vez no cuenta como récord
    if (ex.mode === 'time' || (ex.bodyweight && !done.some((s) => (s.weight ?? 0) > 0))) {
      const r = Math.max(...done.map((s) => s.reps ?? 0));
      if (r > prev.reps) out.push({ exId: ex.id, text: `${ex.name}: ${r}${ex.mode === 'time' ? ' s' : ' reps'} (antes ${prev.reps})` });
      continue;
    }
    if (assisted(ex.id)) continue; // con asistencia, más kg no es mejor
    const maxW = Math.max(...done.map((s) => s.weight ?? 0));
    const repsAtMax = Math.max(...done.filter((s) => (s.weight ?? 0) === maxW).map((s) => s.reps ?? 0));
    if (maxW > prev.weight) out.push({ exId: ex.id, text: `${ex.name}: ${kg(maxW)} × ${repsAtMax} (antes ${kg(prev.weight)})` });
    else if (maxW === prev.weight && repsAtMax > prev.repsAtWeight)
      out.push({ exId: ex.id, text: `${ex.name}: ${repsAtMax} reps con ${kg(maxW)} (antes ${prev.repsAtWeight})` });
  }
  return out;
}
