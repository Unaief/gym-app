import type { Goal, WeightLog } from '../types';
import { addDays, daysBetween } from './dates';

export interface Trend {
  current: number | null; // media últimos 7 días
  previous: number | null; // media de los 7 días anteriores
  weeklyChange: number | null; // kg/semana
  weeklyPct: number | null; // % del peso por semana
  daysOfData: number;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function weightTrend(logs: WeightLog[], ref: string): Trend {
  const sorted = [...logs].sort((a, b) => (a.date < b.date ? -1 : 1));
  const inRange = (from: string, to: string) =>
    sorted.filter((l) => l.date >= from && l.date <= to).map((l) => l.kg);
  const cur = avg(inRange(addDays(ref, -6), ref));
  const prev = avg(inRange(addDays(ref, -13), addDays(ref, -7)));
  const change = cur != null && prev != null ? cur - prev : null;
  const first = sorted[0]?.date;
  return {
    current: cur,
    previous: prev,
    weeklyChange: change,
    weeklyPct: change != null && prev ? (change / prev) * 100 : null,
    daysOfData: first ? daysBetween(first, ref) + 1 : 0,
  };
}

export interface Advice {
  tone: 'good' | 'warn' | 'info';
  title: string;
  text: string;
}

const kg = (x: number) => `${x > 0 ? '+' : ''}${x.toFixed(2).replace('.', ',')} kg`;

export function weightAdvice(t: Trend, goal: Goal): Advice {
  if (t.weeklyChange == null || t.weeklyPct == null) {
    return {
      tone: 'info',
      title: 'Necesito 2 semanas de datos',
      text: 'Pésate 3-7 días por semana, por la mañana, después del baño y antes de desayunar. Con dos semanas te digo cómo vas.',
    };
  }
  const p = t.weeklyPct;
  const ch = kg(t.weeklyChange);
  if (goal === 'cut') {
    if (p < -1) return { tone: 'warn', title: `Bajas muy rápido (${ch}/semana)`, text: 'Más de un 1% por semana: corres riesgo de perder músculo y fuerza. Come un poco más (una ración extra al día) y mantén la proteína.' };
    if (p <= -0.25) return { tone: 'good', title: `Ritmo perfecto (${ch}/semana)`, text: 'Estás perdiendo grasa a buen ritmo sin comprometer la fuerza. Sigue igual.' };
    return { tone: 'warn', title: `Sin bajar (${ch}/semana)`, text: 'Si quieres perder grasa, recorta un poco: raciones algo más pequeñas, menos picoteo o bebidas con azúcar. Cambios pequeños, no dietas.' };
  }
  if (goal === 'bulk') {
    if (p > 0.5) return { tone: 'warn', title: `Subes rápido (${ch}/semana)`, text: 'Más de un 0,5% por semana suele ser grasa de más. Recorta un poco.' };
    if (p >= 0.15) return { tone: 'good', title: `Buen ritmo (${ch}/semana)`, text: 'Subida controlada: ideal para ganar músculo.' };
    return { tone: 'warn', title: `Sin subir (${ch}/semana)`, text: 'Para ganar músculo necesitas comer algo más: añade un tentempié o una ración extra.' };
  }
  // recomposición
  if (p < -0.6) return { tone: 'warn', title: `Bajas bastante (${ch}/semana)`, text: 'Para recomposición conviene un peso casi estable. Come un poco más para no frenar la fuerza.' };
  if (p > 0.4) return { tone: 'warn', title: `Subes (${ch}/semana)`, text: 'Si no buscas volumen, modera un poco las raciones.' };
  return { tone: 'good', title: `Peso estable (${ch}/semana)`, text: 'Perfecto para recomposición: si las cargas suben y el peso se mantiene, estás ganando músculo y perdiendo grasa.' };
}

export interface ProteinPlan {
  target: number;
  perMeal: [number, number];
  eaten: number;
  remaining: number;
  shakes: number;
}

export function proteinPlan(bodyKg: number, perKg: number, eaten: number, shakeGrams: number): ProteinPlan {
  const target = Math.round(bodyKg * perKg);
  const remaining = Math.max(0, target - eaten);
  return {
    target,
    perMeal: [Math.round(bodyKg * 0.3), Math.round(bodyKg * 0.4)],
    eaten: Math.round(eaten),
    remaining: Math.round(remaining),
    shakes: shakeGrams > 0 ? Math.ceil(remaining / shakeGrams) : 0,
  };
}

export const FOODS: { label: string; grams: number; emoji: string }[] = [
  { label: 'Huevo', grams: 6, emoji: '🥚' },
  { label: 'Pechuga de pollo 100 g', grams: 31, emoji: '🍗' },
  { label: 'Lata de atún', grams: 18, emoji: '🐟' },
  { label: 'Skyr / yogur proteico', grams: 15, emoji: '🥣' },
  { label: 'Vaso de leche', grams: 8, emoji: '🥛' },
  { label: 'Carne 100 g', grams: 26, emoji: '🥩' },
  { label: 'Plato de legumbres', grams: 15, emoji: '🫘' },
  { label: 'Pescado 150 g', grams: 30, emoji: '🐠' },
];
