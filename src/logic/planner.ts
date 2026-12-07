/**
 * Planificación según tus deportes: qué día de la rutina conviene hoy,
 * en qué orden seguir la rotación y cómo repartir la semana.
 */
import type { Activity, AppData, Day } from '../types';
import { EX_BY_ID } from '../data/exercises';
import { addDays, today } from './dates';

// ───────── Tipo de día de la rutina ─────────

export type DayKind = 'lower' | 'upper' | 'full' | 'other';

const LEG_GROUPS = ['Piernas', 'Glúteo e isquios'];
const LEG_POWER = new Set(['box-jump', 'lateral-bound', 'jump-squat', 'lateral-box', 'split-jump', 'long-jump']);
const NEUTRAL_GROUPS = ['Core', 'Antebrazo'];

/** Pierna, torso o cuerpo completo, según las series de cada grupo muscular */
export function dayKind(day: Day | undefined): DayKind {
  if (!day) return 'other';
  let leg = 0;
  let total = 0;
  for (const it of day.items) {
    const ex = EX_BY_ID[it.exId];
    if (!ex || NEUTRAL_GROUPS.includes(ex.group ?? '')) continue;
    total += it.sets;
    if (LEG_GROUPS.includes(ex.group ?? '') || LEG_POWER.has(ex.id)) leg += it.sets;
  }
  if (!total) return 'other';
  const share = leg / total;
  return share >= 0.55 ? 'lower' : share <= 0.2 ? 'upper' : 'full';
}

// ───────── Carga de las actividades ─────────

const BASE_LOAD: Record<string, number> = { Monte: 3, Fútbol: 3, Pádel: 2, Correr: 2, Bici: 2 };

/** Cuánto cargan las piernas (0-3). Un partido o una salida larga cuentan más. */
export function legLoad(a: Activity): number {
  let l = BASE_LOAD[a.type] ?? a.intensity;
  if (a.match) l += 1;
  if (a.minutes >= 150) l += 1;
  return Math.min(3, l);
}

export function actLabel(a: Activity): string {
  const t = a.type.toLowerCase();
  if (a.match) return a.type === 'Pádel' || a.type === 'Fútbol' || a.type === 'Tenis' ? `partido de ${t}` : `${t} (competición)`;
  if (a.type === 'Monte') return 'monte';
  if (a.type === 'Pádel') return 'pádel';
  return t;
}

const joinEs = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

// ───────── Rotación ─────────

/**
 * Días de la rutina que faltan en la vuelta actual, en orden.
 * Si un día lo haces antes de tiempo, la rotación no se salta ninguno:
 * después te propone el que quedó pendiente.
 */
export function pendingDays(d: AppData): string[] {
  const ids = d.days.map((x) => x.id);
  if (!ids.length) return [];
  let done = new Set<string>();
  const sessions = [...d.sessions].sort((a, b) => a.startedAt - b.startedAt);
  for (const s of sessions) {
    if (!ids.includes(s.dayId)) continue;
    done.add(s.dayId);
    if (ids.every((id) => done.has(id))) done = new Set();
  }
  const pending = ids.filter((id) => !done.has(id));
  return pending.length ? pending : ids;
}

/** Secuencia de los próximos `n` días de rutina (los pendientes y luego vueltas completas) */
export function upcomingSequence(d: AppData, n: number): string[] {
  const ids = d.days.map((x) => x.id);
  const out = [...pendingDays(d)];
  while (out.length < n && ids.length) out.push(...ids);
  return out.slice(0, n);
}

// ───────── Consejo para un día concreto ─────────

export type Level = 'ok' | 'caution' | 'avoid';

export interface Advice {
  level: Level;
  reasons: string[]; // por qué no conviene
  tip?: string; // consejo práctico
  good?: string; // por qué es buen momento
}

const actsOn = (d: AppData, date: string) => d.activities.filter((a) => a.date === date);
const worst = (a: Level, b: Level): Level => (a === 'avoid' || b === 'avoid' ? 'avoid' : a === 'caution' || b === 'caution' ? 'caution' : 'ok');

/** ¿Conviene hacer este día de la rutina en esta fecha, según tus deportes alrededor? */
export function adviseDay(d: AppData, dayId: string, date = today()): Advice {
  const kind = dayKind(d.days.find((x) => x.id === dayId));
  const legs = kind === 'lower';
  const full = kind === 'full';
  const res: Advice = { level: 'ok', reasons: [] };
  if (kind === 'other') return res;

  const hardTomorrow = actsOn(d, addDays(date, 1)).filter((a) => legLoad(a) >= 2);
  const hardToday = actsOn(d, date).filter((a) => legLoad(a) >= 2);
  const hardYesterday = actsOn(d, addDays(date, -1)).filter((a) => legLoad(a) >= 2);
  const bigIn2 = actsOn(d, addDays(date, 2)).filter((a) => legLoad(a) >= 3);

  if (hardTomorrow.length) {
    const what = joinEs(hardTomorrow.map(actLabel));
    const heavy = hardTomorrow.some((a) => legLoad(a) >= 3);
    if (legs) {
      res.level = worst(res.level, heavy ? 'avoid' : 'caution');
      res.reasons.push(`Mañana tienes ${what}: si haces pierna hoy, llegarás con las piernas cargadas.`);
      res.tip = 'Si aun así haces pierna, hazla suave: la mitad de series, sin saltos y lejos del fallo.';
    } else if (full) {
      res.level = worst(res.level, 'caution');
      res.reasons.push(`Mañana tienes ${what}.`);
      res.tip = 'Haz la parte de pierna suave (la mitad de series y lejos del fallo) y el resto normal.';
    } else if (heavy) {
      res.tip = `Tren superior hoy está bien antes de ${what}. No lleves los hombros al fallo.`;
    }
  }

  if (hardToday.length) {
    const what = joinEs(hardToday.map(actLabel));
    const heavy = hardToday.some((a) => legLoad(a) >= 3);
    if (legs) {
      res.level = worst(res.level, heavy ? 'avoid' : 'caution');
      res.reasons.push(`Hoy también tienes ${what}.`);
    } else if (full) {
      res.level = worst(res.level, 'caution');
      res.reasons.push(`Hoy también tienes ${what}.`);
    }
    res.tip ??= `Si entrenas el mismo día que ${what}, deja unas 6 horas entre las dos cosas.`;
  }

  if (hardYesterday.length && (legs || full)) {
    const what = joinEs(hardYesterday.map(actLabel));
    res.level = worst(res.level, 'caution');
    res.reasons.push(`Ayer hiciste ${what}: si notas las piernas cargadas, mejor otro día.`);
  }

  if (legs && res.level === 'ok' && bigIn2.length) {
    res.good = `Buen momento para pierna: tienes 48 h para recuperar antes de ${joinEs(bigIn2.map(actLabel))}.`;
  }
  return res;
}

export interface TodayPlan {
  dayId: string; // el que toca por rotación
  advice: Advice;
  alt?: { dayId: string; advice: Advice }; // mejor opción para hoy, si la hay
}

/** Qué toca hoy y, si no conviene, qué otro día de la vuelta encaja mejor */
export function planToday(d: AppData, date = today()): TodayPlan | null {
  const pending = pendingDays(d);
  if (!pending.length) return null;
  const dayId = pending[0];
  const advice = adviseDay(d, dayId, date);
  if (advice.level === 'ok') return { dayId, advice };
  const rank = (l: Level) => (l === 'ok' ? 0 : l === 'caution' ? 1 : 2);
  // primero los pendientes de esta vuelta; si ninguno encaja, cualquiera de la rutina
  const candidates = [...pending.slice(1), ...d.days.map((x) => x.id).filter((id) => !pending.includes(id))];
  let best: TodayPlan['alt'];
  for (const id of candidates) {
    const a = adviseDay(d, id, date);
    if (rank(a.level) < rank(advice.level) && (!best || rank(a.level) < rank(best.advice.level))) best = { dayId: id, advice: a };
    if (best?.advice.level === 'ok') break;
  }
  return { dayId, advice, alt: best };
}

// ───────── Semana ─────────

export interface WeekCell {
  date: string;
  past: boolean;
  isToday: boolean;
  sessions: { name: string }[];
  acts: Activity[];
  proposal?: { dayId: string; name: string; kind: DayKind; level: Level; note?: string };
}

/**
 * Reparte los entrenamientos que faltan en la semana:
 * evita los días de partido o monte, separa los días de gimnasio
 * y no pone pierna justo antes de un deporte exigente.
 * `seq` = días de rutina por colocar, en orden. Devuelve también cuántos ha usado.
 */
export function planWeek(d: AppData, weekStartDate: string, seq: string[], ref = today()): { cells: WeekCell[]; used: number } {
  const dates = Array.from({ length: 7 }, (_, k) => addDays(weekStartDate, k));
  const cells: WeekCell[] = dates.map((date) => ({
    date,
    past: date < ref,
    isToday: date === ref,
    sessions: d.sessions.filter((s) => s.date === date).map((s) => ({ name: s.dayName ?? d.days.find((x) => x.id === s.dayId)?.name ?? 'Entrenamiento' })),
    acts: actsOn(d, date),
  }));
  const gymDates = new Set(cells.filter((c) => c.sessions.length).map((c) => c.date));
  const remaining = Math.max(0, d.settings.gymDaysPerWeek - gymDates.size);
  const free = cells.filter((c) => !c.past && !c.sessions.length && !(c.isToday && d.active)).map((c) => c.date);
  const n = Math.min(remaining, free.length, seq.length);
  if (!n) return { cells, used: 0 };

  // Prueba todas las combinaciones de fechas y de orden (pocas: máx. 35 × 24) y se queda con la mejor
  const rank = (l: Level) => (l === 'ok' ? 0 : l === 'caution' ? 3 : 10);
  const load = (date: string) => Math.max(0, ...actsOn(d, date).map(legLoad));
  const kindOf = (id: string) => dayKind(d.days.find((x) => x.id === id));
  const doneKinds = new Map<string, DayKind>();
  for (const s of d.sessions) if (dates.includes(s.date)) doneKinds.set(s.date, kindOf(s.dayId));
  const items = seq.slice(0, n);

  const scoreOf = (combo: string[], perm: string[]) => {
    let sc = 0;
    const plan = new Map<string, DayKind>(doneKinds);
    combo.forEach((date, i) => {
      plan.set(date, kindOf(perm[i]));
      sc += rank(adviseDay(d, perm[i], date).level);
      const l = load(date);
      sc += l >= 3 ? 20 : l >= 2 ? 2 : 0; // mejor no ir al gimnasio el día del partido o del monte
      sc += Math.abs(items.indexOf(perm[i]) - i) * 0.3; // respetar el orden de la rotación si se puede
      sc += dates.indexOf(date) * 0.01;
    });
    for (let k = 0; k < 6; k++) {
      const a = plan.get(dates[k]);
      const b = plan.get(dates[k + 1]);
      if (a && b) sc += a === 'lower' && b === 'lower' ? 5 : 1; // días seguidos, peor si son dos de pierna
      const c = plan.get(dates[k + 2]);
      if (a && b && c && k < 5) sc += 2; // tres seguidos
    }
    return sc;
  };

  const combos = (arr: string[], k: number): string[][] =>
    k === 0 ? [[]] : arr.flatMap((x, i) => combos(arr.slice(i + 1), k - 1).map((r) => [x, ...r]));
  const perms = (arr: string[]): string[][] =>
    arr.length <= 1 ? [arr] : arr.flatMap((x, i) => perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map((r) => [x, ...r]));
  const allPerms = perms(items);

  let chosen: string[] = [];
  let assign: string[] = [];
  let best = Infinity;
  for (const combo of combos(free, n)) {
    for (const perm of allPerms) {
      const sc = scoreOf(combo, perm);
      if (sc < best - 1e-9) { best = sc; chosen = combo; assign = perm; }
    }
  }

  chosen.forEach((date, i) => {
    const dayId = assign[i];
    const day = d.days.find((x) => x.id === dayId);
    const adv = adviseDay(d, dayId, date);
    const cell = cells.find((c) => c.date === date)!;
    cell.proposal = {
      dayId,
      name: day?.name ?? dayId,
      kind: dayKind(day),
      level: adv.level,
      note: adv.level !== 'ok' ? adv.tip ?? adv.reasons[0] : adv.good,
    };
  });
  return { cells, used: n };
}
