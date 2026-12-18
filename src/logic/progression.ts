import type { Exercise, ExSettings, PlanItem, Session, SetLog } from '../types';
import { fmtLoad, isPair } from './load';

export type Kind = 'first' | 'up' | 'keep' | 'down' | 'power' | 'time';

export interface Suggestion {
  kind: Kind;
  weight: number | null; // kg sugeridos (null = el usuario elige)
  sets: number; // series para hoy
  target: number; // reps (o segundos) objetivo por serie
  title: string;
  detail: string;
}

export interface PastEntry {
  date: string;
  sets: SetLog[];
}

/** Historial de un ejercicio: entradas con al menos una serie hecha, de más reciente a más antigua */
export function historyFor(sessions: Session[], exId: string): PastEntry[] {
  const out: PastEntry[] = [];
  for (const s of sessions) {
    for (const e of s.entries) {
      if (e.exId !== exId) continue;
      const done = e.sets.filter((x) => x.done && x.reps != null && x.reps > 0);
      if (done.length) out.push({ date: s.date, sets: done });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function roundTo(x: number, step: number): number {
  if (!step) return Math.round(x * 10) / 10;
  return Math.round(Math.round(x / step) * step * 100) / 100;
}

export const fmtKg = (w: number | null | undefined) =>
  w == null ? '—' : `${String(Math.round(w * 100) / 100).replace('.', ',')} kg`;

/** Peso de trabajo de una entrada: el de la primera serie (todas suelen ir con el mismo) */
const workWeight = (sets: SetLog[]) => sets[0]?.weight ?? 0;

export function suggest(
  ex: Exercise,
  item: PlanItem,
  hist: PastEntry[],
  cfg: ExSettings = {},
  ramp = false,
): Suggestion {
  const sets = ramp ? Math.min(item.sets, 2) : item.sets;
  const rampNote = ramp ? ' Semana de reenganche: deja 2-3 repeticiones en reserva.' : '';
  const side = ex.perSide ? ' por lado' : '';

  if (ex.mode === 'power') {
    return {
      kind: 'power', weight: null, sets, target: item.max,
      title: `${sets} × ${item.max}${side}, explosivo`,
      detail: 'Cada repetición a máxima velocidad y con buena técnica. No es para cansarte: si una rep sale lenta, para.',
    };
  }

  const last = hist[0];

  if (ex.mode === 'time') {
    if (!last) {
      return {
        kind: 'first', weight: null, sets, target: item.min,
        title: `${sets} × ${item.min} s${side}`,
        detail: `Empieza con ${item.min} s. Cuando aguantes ${item.max} s en todas las series con buena postura, sube el tiempo.`,
      };
    }
    const minDone = Math.min(...last.sets.map((s) => s.reps ?? 0));
    if (minDone >= item.max) {
      return {
        kind: 'up', weight: null, sets, target: item.max,
        title: `¡Dominado! ${item.max} s${side}`,
        detail: 'Ya aguantas el máximo. Pasa a una versión más difícil (pies más separados del apoyo, un pie levantado o un disco encima).',
      };
    }
    const target = Math.min(item.max, Math.max(item.min, minDone + 5));
    return {
      kind: minDone < item.min ? 'keep' : 'up', weight: null, sets, target,
      title: `${sets} × ${target} s${side}`,
      detail: `La última vez tu peor serie fueron ${minDone} s. Hoy intenta ${target} s en todas.`,
    };
  }

  // ── modo repeticiones: doble progresión ──
  const inc = cfg.increment ?? ex.increment;
  const assisted = !!cfg.assisted;
  const range = item.min === item.max ? `${item.min}` : `${item.min}-${item.max}`;

  if (!last) {
    return {
      kind: 'first', weight: null, sets, target: item.max,
      title: `${sets} × ${range}${side}`,
      detail: ex.bodyweight
        ? `Primera vez: haz las que puedas con tu peso. Si no llegas a ${item.min}, usa la máquina asistida y marca "asistida" en ajustes del ejercicio.`
        : `Primera vez: busca un peso con el que hagas ${item.max} reps dejando 2-3 en reserva. Apunta el peso${isPair(ex) ? ' de UNA mancuerna (la app ya sabe que son dos)' : ''} y la app calculará los siguientes.`,
    };
  }

  const w = workWeight(last.sets);
  const reps = last.sets.map((s) => s.reps ?? 0);
  const allTop = last.sets.length >= Math.min(item.sets, sets) && reps.every((r) => r >= item.max);
  const anyLow = reps.some((r) => r < item.min);
  const harder = (kg: number) => (assisted ? Math.max(0, roundTo(kg - inc, inc)) : roundTo(kg + inc, inc));
  const easier = (kg: number) =>
    assisted ? roundTo(kg + Math.max(inc, kg * 0.1), inc) : Math.max(0, roundTo(Math.min(kg - inc, kg * 0.9), inc));

  if (allTop) {
    const nw = harder(w);
    return {
      kind: 'up', weight: nw, sets, target: item.min,
      title: `Sube a ${fmtLoad(ex, nw)}`,
      detail: `Hiciste ${item.max}+ reps en todas las series. Con más peso, objetivo ${range} reps${side}.`,
    };
  }

  if (anyLow) {
    const prev = hist[1];
    const prevLowSameWeight =
      prev && workWeight(prev.sets) === w && prev.sets.some((s) => (s.reps ?? 0) < item.min);
    if (prevLowSameWeight) {
      const nw = easier(w);
      return {
        kind: 'down', weight: nw, sets, target: item.max,
        title: `Baja a ${fmtLoad(ex, nw)}`,
        detail: `Dos sesiones seguidas sin llegar a ${item.min} reps. Bajar un poco ahora te hará progresar más rápido. Revisa también sueño y descanso.`,
      };
    }
    return {
      kind: 'keep', weight: w, sets, target: item.min,
      title: `Mantén ${fmtLoad(ex, w)}`,
      detail: `La última vez no llegaste a ${item.min} reps en alguna serie. Hoy intenta llegar a ${item.min} en todas.` + rampNote,
    };
  }

  const best = Math.max(...reps);
  const target = Math.min(item.max, Math.min(...reps) + 1);
  return {
    kind: 'keep', weight: w, sets, target,
    title: `Mantén ${fmtLoad(ex, w)} · busca ${target} reps`,
    detail: `Última vez: ${reps.join(' / ')} reps (mejor ${best}). Suma 1 rep a la serie más floja. Cuando hagas ${item.max} en todas, sube peso.` + rampNote,
  };
}

/** 1RM estimado (Epley) para gráficas */
export function e1rm(weight: number, reps: number): number {
  if (reps <= 0) return 0;
  return weight * (1 + reps / 30);
}

export function bestOf(sets: SetLog[]): { weight: number; reps: number } {
  let b = { weight: 0, reps: 0 };
  for (const s of sets) {
    const w = s.weight ?? 0;
    const r = s.reps ?? 0;
    if (w > b.weight || (w === b.weight && r > b.reps)) b = { weight: w, reps: r };
  }
  return b;
}
