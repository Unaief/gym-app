import type { AppData, Session } from '../types';
import { EX_BY_ID } from '../data/exercises';
import { recordsIn } from './records';
import { totalLoad } from './load';

export interface Summary {
  dayName: string;
  minutes: number;
  sets: number;
  volume: number;
  records: string[];
  deload?: boolean;
}

export function buildSummary(d: AppData, s: Session, now = Date.now()): Summary {
  const recs = recordsIn(s, d.sessions, (id) => EX_BY_ID[id], (id) => !!d.exSettings[id]?.assisted);
  let sets = 0, volume = 0;
  for (const e of s.entries) for (const x of e.sets) if (x.done) {
    sets++;
    const ex = EX_BY_ID[e.exId];
    if (ex?.mode === 'reps') volume += totalLoad(ex, x.weight) * (x.reps ?? 0) * (ex.perSide ? 2 : 1);
  }
  return {
    dayName: s.dayName ?? d.days.find((x) => x.id === s.dayId)?.name ?? 'Entrenamiento',
    minutes: Math.round((now - s.startedAt) / 60000),
    sets, volume: Math.round(volume), records: recs.map((r) => r.text), deload: s.deload,
  };
}
