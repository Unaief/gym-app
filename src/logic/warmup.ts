import type { Exercise, PlanItem } from '../types';
import { platesFor, fmtPlates } from './plates';
import { roundTo } from './progression';
import { fmtLoad } from './load';

export interface WarmupSet {
  weight: number;
  reps: number;
  label: string; // "Barra" o "40 kg"
  plates?: string; // discos por lado (ejercicios con barra)
}

/** ¿Merece calentamiento específico? Ejercicios con peso y descanso largo (los principales) */
export function needsWarmup(ex: Exercise, item: PlanItem): boolean {
  return ex.mode === 'reps' && !ex.bodyweight && (ex.barbell || item.rest >= 120);
}

/**
 * Series de aproximación antes de la carga de trabajo.
 * Barra: barra × 10, 40 % × 5, 60 % × 3, 80 % × 2 (si pesa ≥ 60 kg).
 * Mancuernas/máquinas: 50 % × 8, 75 % × 3.
 */
export function warmupSets(ex: Exercise, work: number, barKg: number, plates: number[], increment: number): WarmupSet[] {
  if (!work || work <= 0) return [];
  const out: WarmupSet[] = [];
  const add = (w: number, reps: number) => {
    if (w >= work - 0.01) return;
    if (out.some((x) => Math.abs(x.weight - w) < 0.01)) return;
    out.push({ weight: w, reps, label: '' });
  };
  if (ex.barbell) {
    add(barKg, 10);
    const steps: [number, number][] = work >= 60 ? [[0.4, 5], [0.6, 3], [0.8, 2]] : [[0.5, 5], [0.75, 3]];
    for (const [pct, reps] of steps) {
      const r = platesFor(Math.max(barKg, roundTo(work * pct, 2.5)), barKg, plates);
      add(r.loaded, reps);
    }
  } else {
    const inc = increment || 2.5;
    for (const [pct, reps] of [[0.5, 8], [0.75, 3]] as [number, number][]) {
      const w = roundTo(work * pct, inc);
      if (w > 0) add(w, reps);
    }
  }
  return out
    .sort((a, b) => a.weight - b.weight)
    .map((x) => ({
      ...x,
      label: ex.barbell && x.weight === barKg ? 'Barra sola' : fmtLoad(ex, x.weight),
      plates: ex.barbell && x.weight > barKg ? fmtPlates(platesFor(x.weight, barKg, plates)) : undefined,
    }));
}
