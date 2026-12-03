import type { AppData, EntryLog, Exercise, PlanItem, Session } from '../types';
import { EX_BY_ID } from '../data/exercises';

const DEFAULTS: Record<Exercise['mode'], Pick<PlanItem, 'min' | 'max'>> = {
  reps: { min: 8, max: 12 },
  time: { min: 30, max: 45 },
  power: { min: 5, max: 5 },
};

/**
 * Plan (series, reps, descanso) de una entrada del entrenamiento.
 * Si el ejercicio se cambió solo para hoy, usa el del original; si el tipo de
 * ejercicio es distinto (p. ej. de repeticiones a segundos), usa valores razonables.
 */
export function planItemFor(d: AppData, s: Session, entry: EntryLog): PlanItem {
  const day = d.days.find((x) => x.id === s.dayId);
  const original = entry.from ?? entry.exId;
  const plan = day?.items.find((x) => x.exId === original);
  const ex = EX_BY_ID[entry.exId];
  if (!plan) return { exId: entry.exId, sets: entry.sets.length, ...DEFAULTS[ex?.mode ?? 'reps'], rest: 90 };
  const origEx = EX_BY_ID[original];
  if (origEx && ex && origEx.mode !== ex.mode) return { exId: entry.exId, sets: plan.sets, ...DEFAULTS[ex.mode], rest: plan.rest };
  return { ...plan, exId: entry.exId };
}

const SET_SECONDS = 45; // lo que dura de media una serie

/** Minutos estimados que faltan: series pendientes × (serie + descanso) */
export function remainingMinutes(d: AppData, s: Session, restLeftSec = 0): number {
  let sec = restLeftSec;
  s.entries.forEach((e, k) => {
    const pending = e.sets.filter((x) => !x.done).length;
    if (!pending) return;
    const rest = planItemFor(d, s, e).rest;
    const isLastEntry = k === s.entries.length - 1;
    sec += pending * SET_SECONDS + (pending - (isLastEntry ? 1 : 0)) * rest + (isLastEntry ? 0 : 30);
  });
  return Math.max(0, Math.round(sec / 60));
}
