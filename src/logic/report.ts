import type { AppData } from '../types';
import { EX_BY_ID } from '../data/exercises';
import { bestOf, e1rm, historyFor } from './progression';
import { addDays, fmtShort, today, weekStart } from './dates';
import { weightTrend, proteinPlan } from './body';
import { stalledExercises } from './deload';
import { recordsIn } from './records';
import { isPair, totalLoad } from './load';

const n = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
const GOAL = { recomp: 'recomposición (ganar músculo y perder algo de grasa)', cut: 'perder grasa', bulk: 'ganar músculo' };

/** Resumen en texto de los datos para pegarlo en Claude */
export function buildReport(d: AppData, weeks: number | null, question: string): string {
  const t = today();
  const from = weeks ? addDays(t, -7 * weeks) : '0000-00-00';
  const sessions = d.sessions.filter((s) => s.date >= from).sort((a, b) => (a.date < b.date ? -1 : 1));
  const L: string[] = [];

  L.push(`Hola Claude. Estos son mis datos de entrenamiento exportados de mi app Gym App (${fmtShort(t)}).`);
  L.push('');
  L.push('## Contexto');
  L.push(`- Objetivo: ${GOAL[d.settings.goal]}. Hago pádel y monte; entreno para estar fuerte para esos deportes.`);
  L.push('- Rutina de 4 días en rotación (tren inferior/superior). Progresión: doble progresión (cuando hago el máximo de reps en todas las series, subo peso).');
  for (const day of d.days) {
    L.push(`- ${day.name} (${day.focus}): ${day.items.map((i) => `${EX_BY_ID[i.exId]?.name ?? i.exId} ${i.sets}×${i.min === i.max ? i.min : `${i.min}-${i.max}`}${EX_BY_ID[i.exId]?.mode === 'time' ? 's' : ''}`).join(', ')}`);
  }
  L.push('');

  L.push(`## Constancia (${weeks ? `últimas ${weeks} semanas` : 'todo el historial'})`);
  if (!sessions.length) L.push('- Sin entrenamientos registrados en este periodo.');
  else {
    const wk = new Map<string, number>();
    sessions.forEach((s) => wk.set(weekStart(s.date), (wk.get(weekStart(s.date)) ?? 0) + 1));
    const span = Math.max(1, Math.ceil((+new Date(t) - +new Date(sessions[0].date)) / (7 * 864e5)));
    L.push(`- ${sessions.length} entrenamientos desde el ${fmtShort(sessions[0].date)} (media ${n(sessions.length / span)} por semana).`);
    const deloads = sessions.filter((s) => s.deload).length;
    if (deloads) L.push(`- ${deloads} sesiones de descarga.`);
    const feel = sessions.filter((s) => s.feeling);
    if (feel.length) L.push(`- Sensación media al terminar: ${n(feel.reduce((a, s) => a + (s.feeling ?? 0), 0) / feel.length)}/5.`);
  }
  const acts = d.activities.filter((a) => a.date >= from && a.date <= t);
  if (acts.length) {
    const by = new Map<string, { c: number; m: number }>();
    acts.forEach((a) => { const x = by.get(a.type) ?? { c: 0, m: 0 }; by.set(a.type, { c: x.c + 1, m: x.m + a.minutes }); });
    L.push(`- Otros deportes: ${[...by.entries()].map(([k, v]) => `${k} ${v.c} veces (${v.m} min)`).join(', ')}.`);
  }
  const planned = d.activities.filter((a) => a.date > t).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (planned.length) {
    L.push(`- Próximos planes: ${planned.slice(0, 6).map((a) => `${a.type}${a.match ? ' (partido)' : ''} el ${fmtShort(a.date)}`).join(', ')}.`);
  }
  L.push('');

  // ejercicios
  const exIds = [...new Set(sessions.flatMap((s) => s.entries.map((e) => e.exId)))];
  const stalled = new Set(stalledExercises(d.sessions, exIds));
  if (exIds.length) {
    L.push('## Evolución por ejercicio (peso kg × reps de cada serie)');
    if (exIds.some((id) => isPair(EX_BY_ID[id]))) L.push('En los ejercicios marcados «2 mancuernas», el peso es el de CADA mancuerna (la carga total es el doble); el 1RM estimado está calculado con la carga total.');
    for (const id of exIds) {
      const ex = EX_BY_ID[id];
      if (!ex) continue;
      const h = historyFor(sessions, id).reverse(); // antiguo → reciente
      if (!h.length) continue;
      const fmtSets = (sets: typeof h[0]['sets']) =>
        sets.map((s) => (ex.mode === 'reps' ? `${n(s.weight ?? 0)}×${s.reps}` : `${s.reps}${ex.mode === 'time' ? 's' : ''}`)).join(', ');
      let line = `- ${ex.name}${isPair(ex) ? ' (2 mancuernas, kg c/u)' : ''}: ${h.length} sesiones`;
      if (ex.mode === 'reps' && h.length > 1) {
        const a = Math.max(...h[0].sets.map((s) => e1rm(totalLoad(ex, s.weight), s.reps ?? 0)));
        const b = Math.max(...h[h.length - 1].sets.map((s) => e1rm(totalLoad(ex, s.weight), s.reps ?? 0)));
        const f = bestOf(h[0].sets), l = bestOf(h[h.length - 1].sets);
        line += ` · de ${n(f.weight)}×${f.reps} a ${n(l.weight)}×${l.reps} · 1RM estimado ${n(a)} → ${n(b)} kg (${b >= a ? '+' : ''}${n(((b - a) / (a || 1)) * 100)} %)`;
      }
      if (d.exSettings[id]?.assisted) line += ' · (con asistencia: menos kg = más difícil)';
      if (stalled.has(id)) line += ' · ⚠️ estancado';
      L.push(line);
      L.push(`  Últimas: ${h.slice(-3).map((e) => `${fmtShort(e.date)}: ${fmtSets(e.sets)}`).join(' | ')}`);
    }
    L.push('');
  }

  // récords
  const recs: string[] = [];
  sessions.forEach((s) => {
    const before = d.sessions.filter((x) => x.startedAt < s.startedAt);
    recordsIn(s, before, (id) => EX_BY_ID[id], (id) => !!d.exSettings[id]?.assisted).forEach((r) => recs.push(`${fmtShort(s.date)} · ${r.text}`));
  });
  if (recs.length) {
    L.push('## Récords del periodo');
    recs.slice(-12).forEach((r) => L.push(`- ${r}`));
    L.push('');
  }

  // notas
  const notes = sessions.flatMap((s) => s.entries.filter((e) => e.note?.trim()).map((e) => `${fmtShort(s.date)} · ${EX_BY_ID[e.exId]?.name}: ${e.note}`));
  if (notes.length) {
    L.push('## Notas que apunté');
    notes.slice(-10).forEach((x) => L.push(`- ${x}`));
    L.push('');
  }

  // cuerpo
  const tr = weightTrend(d.weights, t);
  const ws = [...d.weights].filter((w) => w.date >= from).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (ws.length) {
    L.push('## Peso corporal');
    L.push(`- ${ws.length} registros. Primero: ${n(ws[0].kg)} kg (${fmtShort(ws[0].date)}). Último: ${n(ws[ws.length - 1].kg)} kg (${fmtShort(ws[ws.length - 1].date)}).`);
    if (tr.current != null) L.push(`- Media últimos 7 días: ${n(tr.current)} kg${tr.weeklyChange != null ? `; cambio semanal ${tr.weeklyChange > 0 ? '+' : ''}${n(tr.weeklyChange)} kg` : ''}.`);
    L.push('');
  }
  const prot = d.protein.filter((p) => p.date >= from);
  if (prot.length && tr.current) {
    const days = new Map<string, number>();
    prot.forEach((p) => days.set(p.date, (days.get(p.date) ?? 0) + p.grams));
    const avg = [...days.values()].reduce((a, b) => a + b, 0) / days.size;
    const plan = proteinPlan(tr.current, d.settings.proteinPerKg, 0, d.settings.shakeGrams);
    L.push('## Proteína');
    L.push(`- Objetivo ${plan.target} g/día (${n(d.settings.proteinPerKg)} g/kg). Media registrada: ${Math.round(avg)} g/día en ${days.size} días apuntados.`);
    L.push('');
  }

  L.push('## Mi pregunta');
  L.push(question.trim() || '¿Cómo voy? Dime qué está yendo bien, qué no y qué cambiarías.');
  L.push('');
  L.push('Respóndeme en español de España, directo y con cosas concretas que pueda aplicar en la próxima sesión.');
  return L.join('\n');
}
