import type { Session } from '../types';
import { describe, expect, it } from 'vitest';
import { suggest, historyFor, roundTo } from './progression';
import { weightTrend, weightAdvice, proteinPlan } from './body';
import { EX_BY_ID } from '../data/exercises';
import { DEFAULT_DAYS } from '../data/plan';


const squat = EX_BY_ID['back-squat'];
const squatItem = DEFAULT_DAYS[0].items[1]; // 3 × 5-8
const set = (weight: number, reps: number) => ({ weight, reps, done: true });
const sess = (date: string, exId: string, sets: ReturnType<typeof set>[]): Session => ({
  id: date, dayId: 'IA', date, startedAt: 0, entries: [{ exId, sets }],
});

describe('doble progresión', () => {
  it('primera vez: sin peso sugerido', () => {
    const s = suggest(squat, squatItem, []);
    expect(s.kind).toBe('first');
    expect(s.weight).toBeNull();
  });

  it('todas las series en el máximo → sube el incremento', () => {
    const h = historyFor([sess('2026-12-01', 'back-squat', [set(60, 8), set(60, 8), set(60, 8)])], 'back-squat');
    const s = suggest(squat, squatItem, h);
    expect(s.kind).toBe('up');
    expect(s.weight).toBe(62.5);
  });

  it('dentro del rango → mantiene y busca +1 rep', () => {
    const h = historyFor([sess('2026-12-01', 'back-squat', [set(60, 7), set(60, 6), set(60, 6)])], 'back-squat');
    const s = suggest(squat, squatItem, h);
    expect(s.kind).toBe('keep');
    expect(s.weight).toBe(60);
    expect(s.target).toBe(7);
  });

  it('una vez por debajo del mínimo → mantiene', () => {
    const h = historyFor([sess('2026-12-01', 'back-squat', [set(60, 5), set(60, 4), set(60, 4)])], 'back-squat');
    expect(suggest(squat, squatItem, h).kind).toBe('keep');
  });

  it('dos veces seguidas por debajo del mínimo con el mismo peso → baja', () => {
    const h = historyFor([
      sess('2026-11-28', 'back-squat', [set(60, 4), set(60, 4), set(60, 3)]),
      sess('2026-12-01', 'back-squat', [set(60, 5), set(60, 4), set(60, 4)]),
    ], 'back-squat');
    const s = suggest(squat, squatItem, h);
    expect(s.kind).toBe('down');
    expect(s.weight).toBe(55); // 10% menos = 54 → redondeado a 2,5 = 55, nunca menos de un salto
  });

  it('máquina asistida: progresar = menos asistencia', () => {
    const pull = EX_BY_ID['pullup'];
    const item = DEFAULT_DAYS[3].items[0]; // 3 × 5-10
    const h = historyFor([sess('2026-12-01', 'pullup', [set(30, 10), set(30, 10), set(30, 10)])], 'pullup');
    const s = suggest(pull, item, h, { assisted: true });
    expect(s.weight).toBe(27.5);
  });

  it('reenganche: máximo 2 series', () => {
    expect(suggest(squat, squatItem, [], {}, true).sets).toBe(2);
  });

  it('historial ordenado del más reciente al más antiguo e ignora series no hechas', () => {
    const h = historyFor([
      sess('2026-11-20', 'back-squat', [set(50, 8)]),
      sess('2026-12-01', 'back-squat', [{ weight: 70, reps: 5, done: false }]),
      sess('2026-11-25', 'back-squat', [set(55, 8)]),
    ], 'back-squat');
    expect(h.map((x) => x.date)).toEqual(['2026-11-25', '2026-11-20']);
  });

  it('plancha: sube el tiempo objetivo 5 s', () => {
    const plank = EX_BY_ID['plank'];
    const item = DEFAULT_DAYS[0].items[7];
    const h = historyFor([sess('2026-12-01', 'plank', [set(0, 40), set(0, 35)])], 'plank');
    expect(suggest(plank, item, h).target).toBe(40);
  });

  it('redondeo', () => {
    expect(roundTo(54, 2.5)).toBe(55);
    expect(roundTo(13.1, 2)).toBe(14);
  });
});

describe('peso y proteína', () => {
  it('tendencia semanal', () => {
    const logs = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(2026, 10, 20 + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      logs.push({ date: iso, kg: i < 7 ? 80 : 79.5 });
    }
    const t = weightTrend(logs, '2026-12-03');
    expect(t.weeklyChange).toBeCloseTo(-0.5);
    expect(weightAdvice(t, 'cut').tone).toBe('good');
    expect(weightAdvice(t, 'recomp').tone).toBe('warn'); // -0,63 %/sem es mucho para recomposición
  });

  it('sin datos suficientes', () => {
    const t = weightTrend([{ date: '2026-12-03', kg: 80 }], '2026-12-03');
    expect(weightAdvice(t, 'cut').tone).toBe('info');
  });

  it('proteína: 75 kg × 1,6 = 120 g', () => {
    const p = proteinPlan(75, 1.6, 70, 24);
    expect(p.target).toBe(120);
    expect(p.remaining).toBe(50);
    expect(p.shakes).toBe(3);
  });
});

describe('datos', () => {
  it('todos los ejercicios de la rutina existen', () => {
    for (const d of DEFAULT_DAYS) for (const it of d.items) expect(EX_BY_ID[it.exId], it.exId).toBeTruthy();
  });
});

import { platesFor, fmtPlates } from './plates';
import { recordsIn } from './records';
import { stalledExercises } from './deload';

describe('discos', () => {
  const P = [25, 20, 15, 10, 5, 2.5, 1.25];
  it('62,5 kg con barra de 20 → 20 + 1,25 por lado', () => {
    const r = platesFor(62.5, 20, P);
    expect(r.perSide).toEqual([20, 1.25]);
    expect(r.exact).toBe(true);
  });
  it('100 kg → 25 + 15', () => expect(fmtPlates(platesFor(100, 20, P))).toBe('25 + 15'));
  it('solo barra', () => expect(fmtPlates(platesFor(20, 20, P))).toBe('Solo la barra'));
  it('no exacto', () => expect(platesFor(61, 20, P).exact).toBe(false));
  it('repetidos', () => expect(fmtPlates(platesFor(120, 20, P))).toBe('2×25'));
});

describe('récords', () => {
  const prev = [sess('2026-11-28', 'back-squat', [set(60, 8), set(60, 7)])];
  it('más peso', () => {
    const r = recordsIn(sess('2026-12-01', 'back-squat', [set(62.5, 6)]), prev, (id) => EX_BY_ID[id], () => false);
    expect(r[0].text).toContain('62,5 kg');
  });
  it('más reps con el mismo peso', () => {
    const r = recordsIn(sess('2026-12-01', 'back-squat', [set(60, 9)]), prev, (id) => EX_BY_ID[id], () => false);
    expect(r[0].text).toContain('9 reps con 60 kg');
  });
  it('sin récord', () => {
    expect(recordsIn(sess('2026-12-01', 'back-squat', [set(55, 8)]), prev, (id) => EX_BY_ID[id], () => false)).toHaveLength(0);
  });
  it('la primera vez no es récord', () => {
    expect(recordsIn(sess('2026-12-01', 'bench', [set(50, 8)]), prev, (id) => EX_BY_ID[id], () => false)).toHaveLength(0);
  });
});

describe('estancamiento', () => {
  it('3 sesiones en 2+ semanas sin mejorar → estancado', () => {
    const s = [
      sess('2026-11-01', 'back-squat', [set(80, 6)]),
      sess('2026-11-08', 'back-squat', [set(80, 5)]),
      sess('2026-11-15', 'back-squat', [set(80, 6)]),
      sess('2026-11-22', 'back-squat', [set(80, 5)]),
    ];
    expect(stalledExercises(s, ['back-squat'])).toEqual(['back-squat']);
  });
  it('si mejora no está estancado', () => {
    const s = [
      sess('2026-11-01', 'back-squat', [set(80, 6)]),
      sess('2026-11-08', 'back-squat', [set(80, 7)]),
      sess('2026-11-15', 'back-squat', [set(82.5, 6)]),
      sess('2026-11-22', 'back-squat', [set(82.5, 7)]),
    ];
    expect(stalledExercises(s, ['back-squat'])).toEqual([]);
  });
});

describe('alternativas', () => {
  it('todas las alternativas existen y cubren la rutina', async () => {
    const { ALTERNATIVES } = await import('../data/alternatives');
    for (const d of DEFAULT_DAYS) for (const it of d.items) {
      expect(ALTERNATIVES[it.exId]?.length, it.exId).toBeGreaterThan(0);
      for (const a of ALTERNATIVES[it.exId]) expect(EX_BY_ID[a.id], a.id).toBeTruthy();
    }
  });
});

import { buildReport } from './report';
import { DEFAULT_DATA } from '../store';

describe('informe para Claude', () => {
  it('incluye contexto, evolución y pregunta', () => {
    const d = { ...structuredClone(DEFAULT_DATA), sessions: [
      sess('2026-11-25', 'back-squat', [set(60, 8), set(60, 8)]),
      sess('2026-11-28', 'back-squat', [set(62.5, 7), set(62.5, 6)]),
    ], weights: [{ date: '2026-11-28', kg: 78 }] };
    const r = buildReport(d, null, '¿Cómo voy?');
    expect(r).toContain('Sentadilla con barra: 2 sesiones');
    expect(r).toContain('62,5×7');
    expect(r).toContain('¿Cómo voy?');
    expect(r).toContain('Peso corporal');
  });
});

import { normalize } from '../store';

describe('migración a varias rutinas', () => {
  it('los datos antiguos (v2) conservan su rutina como "Mi rutina" activa', () => {
    const old = { version: 2, days: DEFAULT_DAYS, sessions: [], settings: {} } as any;
    const d = normalize(old);
    expect(d.routines).toHaveLength(1);
    expect(d.routines![0].name).toBe('Mi rutina');
    expect(d.activeRoutineId).toBe('mine');
    expect(d.days[0].id).toBe('IA');
    expect(d.onboarded).toBe(true);
  });
  it('un usuario nuevo empieza sin bienvenida hecha', () => {
    const d = normalize({ version: 3 });
    expect(d.onboarded).toBeFalsy();
    expect(d.routines!.length).toBe(1);
  });
});

describe('plantillas', () => {
  it('todos los ejercicios de las plantillas existen', async () => {
    const { TEMPLATES } = await import('../data/templates');
    expect(TEMPLATES).toHaveLength(4);
    for (const t of TEMPLATES) for (const day of t.days) for (const i of day.items) expect(EX_BY_ID[i.exId], i.exId).toBeTruthy();
  });
});

import { warmupSets, needsWarmup } from './warmup';
import { planItemFor, remainingMinutes } from './session';
import { setsPerGroup, volumeTips } from './volume';
import { buildSummary } from './summary';

describe('calentamiento', () => {
  const P = [25, 20, 15, 10, 5, 2.5, 1.25];
  it('sentadilla 80 kg: barra, 40 %, 60 %, 80 % con discos', () => {
    const w = warmupSets(EX_BY_ID['back-squat'], 80, 20, P, 2.5);
    expect(w.map((x) => x.weight)).toEqual([20, 32.5, 47.5, 65]);
    expect(w[0].label).toBe('Barra sola');
    expect(w[1].plates).toBe('5 + 1,25');
  });
  it('peso ligero con barra: menos aproximaciones', () => {
    const w = warmupSets(EX_BY_ID['bench'], 40, 20, P, 2.5);
    expect(w.map((x) => x.weight)).toEqual([20, 30]);
  });
  it('mancuernas: 50 % y 75 %', () => {
    expect(warmupSets(EX_BY_ID['incline-db'], 24, 20, P, 2).map((x) => x.weight)).toEqual([12, 18]);
  });
  it('solo en ejercicios principales con peso', () => {
    const plan = DEFAULT_DAYS[0].items;
    expect(needsWarmup(EX_BY_ID['back-squat'], plan[1])).toBe(true);
    expect(needsWarmup(EX_BY_ID['standing-calf'], plan[5])).toBe(false);
    expect(needsWarmup(EX_BY_ID['box-jump'], plan[0])).toBe(false);
  });
});

describe('entrenamiento en curso', () => {
  const d = { ...structuredClone(DEFAULT_DATA), days: DEFAULT_DAYS };
  const s: Session = { id: 'x', dayId: 'IA', date: '2026-12-04', startedAt: 0, entries: [
    { exId: 'back-squat', sets: [set(60, 8), { weight: 60, reps: null, done: false }] },
    { exId: 'hack-squat', from: 'rdl', sets: [{ weight: null, reps: null, done: false }] },
    { exId: 'plank', from: 'pallof', sets: [{ weight: null, reps: null, done: false }] },
  ] };
  it('un ejercicio cambiado hoy usa el plan del original', () => {
    const it = planItemFor(d, s, s.entries[1]);
    expect(it.exId).toBe('hack-squat');
    expect(it.min).toBe(6);
    expect(it.rest).toBe(150);
  });
  it('si cambia el tipo (reps → segundos) usa valores razonables', () => {
    const it = planItemFor(d, s, s.entries[2]);
    expect([it.min, it.max]).toEqual([30, 45]);
  });
  it('tiempo restante', () => {
    // sentadilla: 45 + 180 + 30 · hack (plan de rdl): 45 + 150 + 30 · plancha (última): 45 → 525 s ≈ 9 min
    expect(remainingMinutes(d, s)).toBe(9);
    expect(remainingMinutes(d, s, 120)).toBe(11);
  });
  it('resumen: series y kilos movidos', () => {
    const sum = buildSummary(d, s, 30 * 60000);
    expect(sum.sets).toBe(1);
    expect(sum.volume).toBe(480);
    expect(sum.minutes).toBe(30);
  });
});

describe('series por músculo', () => {
  it('cuenta series hechas por grupo y no cuenta la potencia', () => {
    const per = setsPerGroup([
      sess('2026-12-01', 'back-squat', [set(60, 8), set(60, 8)]),
      sess('2026-12-02', 'bench', [set(50, 8)]),
      sess('2026-12-02', 'box-jump', [set(0, 3)]),
    ], '2026-11-30', '2026-12-06');
    expect(per).toEqual({ Piernas: 2, Pecho: 1 });
  });
  it('avisa si empujas mucho más de lo que tiras', () => {
    const tips = volumeTips({ Pecho: 16, Hombro: 10, Espalda: 10, Piernas: 12, 'Glúteo e isquios': 10, Brazos: 10 });
    expect(tips.some((t) => t.text.includes('Empujas'))).toBe(true);
  });
});

import { adviseDay, dayKind, legLoad, pendingDays, planToday, planWeek, upcomingSequence } from './planner';
import { TEMPLATES } from '../data/templates';
const TEMPLATES_FB_A = TEMPLATES[0].days[0];
import type { Activity, AppData } from '../types';

describe('planificación con deportes', () => {
  const base = (): AppData => ({ ...structuredClone(DEFAULT_DATA), days: structuredClone(DEFAULT_DAYS) });
  const act = (date: string, type: string, extra: Partial<Activity> = {}): Activity =>
    ({ id: date + type, date, type, minutes: 90, intensity: 2, ...extra });
  const done = (date: string, dayId: string, t: number): Session => ({ id: dayId + t, dayId, date, startedAt: t, entries: [] });

  it('reconoce días de pierna, torso y cuerpo completo', () => {
    expect(DEFAULT_DAYS.map(dayKind)).toEqual(['lower', 'upper', 'lower', 'upper']);
    expect(dayKind(TEMPLATES_FB_A)).toBe('full');
  });

  it('carga de piernas: partido y salidas largas pesan más', () => {
    expect(legLoad(act('x', 'Pádel'))).toBe(2);
    expect(legLoad(act('x', 'Pádel', { match: true }))).toBe(3);
    expect(legLoad(act('x', 'Monte'))).toBe(3);
    expect(legLoad(act('x', 'Bici', { minutes: 180 }))).toBe(3);
  });

  it('rotación: si haces un día antes de tiempo no se salta el pendiente', () => {
    const d = base();
    d.sessions = [done('2026-12-01', 'IA', 1), done('2026-12-02', 'SA', 2), done('2026-12-04', 'SB', 3)];
    expect(pendingDays(d)).toEqual(['IB']);
    d.sessions.push(done('2026-12-05', 'IB', 4));
    expect(pendingDays(d)).toEqual(['IA', 'SA', 'IB', 'SB']); // vuelta completa → empieza otra
    expect(upcomingSequence(d, 6)).toEqual(['IA', 'SA', 'IB', 'SB', 'IA', 'SA']);
  });

  it('partido de pádel mañana y hoy toca pierna → evita y propone torso', () => {
    const d = base();
    d.sessions = [done('2026-12-06', 'SB', 1)]; // toca IA (pendientes: IA, SA, IB)
    d.activities = [act('2026-12-08', 'Pádel', { match: true })];
    const p = planToday(d, '2026-12-07')!;
    expect(p.dayId).toBe('IA');
    expect(p.advice.level).toBe('avoid');
    expect(p.advice.reasons[0]).toContain('partido de pádel');
    expect(p.alt?.dayId).toBe('SA');
    expect(p.alt?.advice.level).toBe('ok');
  });

  it('pádel normal mañana → precaución, no prohibido', () => {
    const d = base();
    d.activities = [act('2026-12-08', 'Pádel')];
    expect(adviseDay(d, 'IA', '2026-12-07').level).toBe('caution');
    expect(adviseDay(d, 'SA', '2026-12-07').level).toBe('ok');
  });

  it('monte ayer → precaución en pierna', () => {
    const d = base();
    d.activities = [act('2026-12-06', 'Monte', { minutes: 240 })];
    expect(adviseDay(d, 'IB', '2026-12-07').level).toBe('caution');
  });

  it('partido pasado mañana → buen momento para pierna', () => {
    const d = base();
    d.activities = [act('2026-12-09', 'Pádel', { match: true })];
    expect(adviseDay(d, 'IA', '2026-12-07').good).toContain('48 h');
  });

  it('sin deportes no hay alternativa', () => {
    const p = planToday(base(), '2026-12-07')!;
    expect(p.advice.level).toBe('ok');
    expect(p.alt).toBeUndefined();
  });

  it('semana: reparte 4 días, evita el día del partido y no pone pierna la víspera', () => {
    const d = base();
    d.activities = [act('2026-12-10', 'Pádel', { match: true })]; // jueves
    const { cells, used } = planWeek(d, '2026-12-07', upcomingSequence(d, 4), '2026-12-07');
    expect(used).toBe(4);
    const props = cells.filter((c) => c.proposal);
    expect(props).toHaveLength(4);
    expect(props.some((c) => c.date === '2026-12-10')).toBe(false); // no gimnasio el día del partido
    const eve = cells.find((c) => c.date === '2026-12-09')!;
    if (eve.proposal) expect(eve.proposal.kind).not.toBe('lower'); // la víspera nada de pierna
    expect(props.every((c) => c.proposal!.level !== 'avoid')).toBe(true);
  });

  it('semana: cuenta los entrenamientos ya hechos', () => {
    const d = base();
    d.sessions = [done('2026-12-07', 'IA', 1), done('2026-12-08', 'SA', 2)];
    const { used } = planWeek(d, '2026-12-07', upcomingSequence(d, 4), '2026-12-09');
    expect(used).toBe(2);
  });
});

import { fmtLoad, fmtLoadLong, loadFactor, totalLoad } from './load';
import { bestEver } from './records';
import { toCSV } from '../screens/more/BackupCard';

describe('mancuernas: se apunta el peso de cada una', () => {
  const incline = EX_BY_ID['incline-db'];
  it('los ejercicios con dos mancuernas cuentan doble; barra, máquina y una mancuerna no', () => {
    for (const id of ['incline-db', 'db-curl', 'db-shoulder', 'lateral-raise', 'bulgarian', 'step-up', 'hammer', 'db-lunge', 'db-bench', 'db-fly', 'arnold', 'incline-curl'])
      expect(loadFactor(EX_BY_ID[id]), id).toBe(2);
    for (const id of ['back-squat', 'bench', 'leg-press', 'db-row', 'goblet', 'single-rdl', 'dips'])
      expect(loadFactor(EX_BY_ID[id]), id).toBe(1);
  });
  it('las mancuernas suben de 2,5 en 2,5', () => {
    for (const id of ['incline-db', 'db-curl', 'lateral-raise', 'bulgarian', 'db-row', 'goblet']) expect(EX_BY_ID[id].increment, id).toBe(2.5);
  });
  it('15 kg c/u = 30 kg en total', () => {
    expect(totalLoad(incline, 15)).toBe(30);
    expect(fmtLoad(incline, 15)).toBe('15 kg c/u');
    expect(fmtLoadLong(incline, 15)).toBe('15 kg c/u (30 kg en total)');
    expect(fmtLoad(squat, 60)).toBe('60 kg');
  });
  it('la sugerencia habla del peso de cada mancuerna', () => {
    const item = { exId: 'incline-db', sets: 3, min: 8, max: 12, rest: 120 };
    expect(suggest(incline, item, []).detail).toContain('UNA mancuerna');
    const s = suggest(incline, item, historyFor([sess('2026-12-10', 'incline-db', [set(15, 12), set(15, 12), set(15, 12)])], 'incline-db'));
    expect(s.weight).toBe(17.5); // sube 2,5 kg por mancuerna
    expect(s.title).toBe('Sube a 17,5 kg c/u');
  });
  it('resumen: los kilos movidos cuentan las dos mancuernas', () => {
    const d = { ...structuredClone(DEFAULT_DATA), days: DEFAULT_DAYS };
    const s: Session = { id: 'y', dayId: 'SA', date: '2026-12-18', startedAt: 0, entries: [{ exId: 'incline-db', sets: [set(15, 10)] }] };
    expect(buildSummary(d, s, 60000).volume).toBe(300); // 15 × 2 × 10
  });
  it('récords y 1RM con el total', () => {
    const prev = [sess('2026-12-10', 'incline-db', [set(14, 10)])];
    const now = sess('2026-12-17', 'incline-db', [set(16, 8)]);
    expect(recordsIn(now, prev, (id) => EX_BY_ID[id], () => false)[0].text).toBe('Press inclinado con mancuernas: 16 kg c/u × 8 (antes 14 kg c/u)');
    expect(bestEver(prev, 'incline-db', 2)!.e1rm).toBeCloseTo(28 * (1 + 10 / 30));
  });
  it('informe para Claude y Excel indican el peso por mancuerna y el total', () => {
    const d = { ...structuredClone(DEFAULT_DATA), days: DEFAULT_DAYS, sessions: [
      sess('2026-12-10', 'incline-db', [set(14, 10)]), sess('2026-12-17', 'incline-db', [set(16, 8)]),
    ] };
    const r = buildReport(d, null, '');
    expect(r).toContain('Press inclinado con mancuernas (2 mancuernas, kg c/u)');
    expect(r).toContain('1RM estimado 37,3 → 40,5 kg'); // 28 kg y 32 kg en total
    const csv = toCSV(d);
    expect(csv).toContain('"carga_total_kg"');
    expect(csv).toContain('"16";"2 (peso de cada una)";"32";"8"');
  });
});

import { restCue } from '../timer';

describe('avisos del descanso', () => {
  const run = (total: number, warn: number, step: number) => {
    const st = { warned: false, lastTick: -1 };
    const out: [number, string][] = [];
    for (let left = total; left > -step; left -= step) restCue(Math.round(left * 100) / 100, total, warn, st).forEach((c) => out.push([left, c]));
    return out;
  };
  it('avisa una vez a los 20 s, pita 3, 2, 1 y al terminar', () => {
    const cues = run(90, 20, 0.25).map((x) => x[1]);
    expect(cues).toEqual(['warn', 'tick', 'tick', 'tick', 'end']);
    expect(run(90, 20, 0.25)[0][0]).toBe(20);
  });
  it('avisa aunque el reloj vaya con mucho retraso (saltos de 3 s)', () => {
    expect(run(90, 20, 3).map((x) => x[1])).toContain('warn');
  });
  it('sin aviso si el descanso es más corto que el aviso o el aviso está apagado', () => {
    expect(run(15, 20, 0.25).map((x) => x[1])).toEqual(['tick', 'tick', 'tick', 'end']);
    expect(run(90, 0, 0.25).map((x) => x[1])).not.toContain('warn');
  });
});
