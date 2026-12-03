import { describe, expect, it } from 'vitest';
import { suggest, historyFor, roundTo } from './progression';
import { weightTrend, weightAdvice, proteinPlan } from './body';
import { EX_BY_ID } from '../data/exercises';
import { DEFAULT_DAYS } from '../data/plan';
import type { Session } from '../types';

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
