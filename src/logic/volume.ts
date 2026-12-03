import type { Session } from '../types';
import { EX_BY_ID } from '../data/exercises';
import { addDays, weekStart } from './dates';

/** Grupos con rango recomendado (series efectivas por semana para ganar músculo) */
export const MAIN_GROUPS = ['Piernas', 'Glúteo e isquios', 'Pecho', 'Espalda', 'Hombro', 'Brazos'];
export const OTHER_GROUPS = ['Core', 'Antebrazo'];
export const RANGE: [number, number] = [10, 20];

/** Series hechas por grupo muscular entre `from` y `to` (incluidos). La potencia no cuenta. */
export function setsPerGroup(sessions: Session[], from: string, to: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of sessions) {
    if (s.date < from || s.date > to) continue;
    for (const e of s.entries) {
      const ex = EX_BY_ID[e.exId];
      if (!ex || ex.mode === 'power' || !ex.group) continue;
      const n = e.sets.filter((x) => x.done).length;
      if (n) out[ex.group] = (out[ex.group] ?? 0) + n;
    }
  }
  return out;
}

/** Media semanal de las últimas `weeks` semanas completas (sin contar la actual) */
export function avgSetsPerGroup(sessions: Session[], ref: string, weeks: number): Record<string, number> {
  const end = addDays(weekStart(ref), -1);
  const start = addDays(weekStart(ref), -7 * weeks);
  const tot = setsPerGroup(sessions, start, end);
  return Object.fromEntries(Object.entries(tot).map(([k, v]) => [k, Math.round((v / weeks) * 10) / 10]));
}

export interface VolumeTip {
  tone: 'good' | 'warn';
  text: string;
}

export function volumeTips(per: Record<string, number>): VolumeTip[] {
  const tips: VolumeTip[] = [];
  const total = Object.values(per).reduce((a, b) => a + b, 0);
  if (!total) return tips;
  const low = MAIN_GROUPS.filter((g) => (per[g] ?? 0) < RANGE[0]);
  const high = MAIN_GROUPS.filter((g) => (per[g] ?? 0) > RANGE[1] + 2);
  if (low.length) tips.push({ tone: 'warn', text: `Poco volumen en: ${low.join(', ')} (menos de ${RANGE[0]} series).` });
  if (high.length) tips.push({ tone: 'warn', text: `Mucho volumen en: ${high.join(', ')}. Más no siempre es mejor: vigila la recuperación.` });
  const push = (per['Pecho'] ?? 0) + (per['Hombro'] ?? 0) * 0.5;
  const pull = per['Espalda'] ?? 0;
  if (push > 0 && pull > 0 && push / pull > 1.5) tips.push({ tone: 'warn', text: 'Empujas bastante más de lo que tiras: añade algo de espalda para cuidar los hombros.' });
  if (!tips.length) tips.push({ tone: 'good', text: 'Volumen equilibrado entre grupos musculares. 👌' });
  return tips;
}
