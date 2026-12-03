import type { Day, PlanItem } from '../types';
import { DEFAULT_DAYS } from './plan';

const it = (exId: string, sets: number, min: number, max: number, rest: number): PlanItem => ({ exId, sets, min, max, rest });

export interface Template {
  id: string;
  name: string;
  perWeek: string;
  level: string;
  description: string;
  days: Day[];
}

export const TEMPLATES: Template[] = [
  {
    id: 'fullbody',
    name: 'Cuerpo completo',
    perWeek: '3 días por semana',
    level: 'Para empezar o volver',
    description: 'Dos sesiones (A y B) que se alternan. Todo el cuerpo cada día: mucha frecuencia y poco tiempo.',
    days: [
      { id: 'A', name: 'Cuerpo completo A', focus: 'Sentadilla y press de banca', items: [
        it('back-squat', 3, 6, 10, 150), it('bench', 3, 6, 10, 150), it('cable-row', 3, 8, 12, 120),
        it('rdl', 2, 8, 10, 120), it('lateral-raise', 2, 12, 15, 60), it('plank', 2, 30, 60, 60),
      ] },
      { id: 'B', name: 'Cuerpo completo B', focus: 'Prensa y press de hombro', items: [
        it('leg-press', 3, 8, 12, 150), it('db-shoulder', 3, 8, 12, 120), it('lat-pulldown', 3, 8, 12, 120),
        it('lying-leg-curl', 2, 10, 15, 90), it('db-lunge', 2, 8, 10, 90), it('db-curl', 2, 10, 15, 60), it('rope-pushdown', 2, 10, 15, 60),
      ] },
    ],
  },
  {
    id: 'upperlower',
    name: 'Torso / Pierna',
    perWeek: '4 días por semana',
    level: 'Intermedio',
    description: 'Torso A, Pierna A, Torso B y Pierna B. Cada músculo dos veces por semana, con buen descanso entre sesiones.',
    days: [
      { id: 'TA', name: 'Torso A', focus: 'Fuerza de empuje y tirón', items: [
        it('bench', 3, 6, 10, 150), it('barbell-row', 3, 6, 10, 150), it('db-shoulder', 2, 8, 12, 120),
        it('lat-pulldown', 2, 8, 12, 90), it('db-curl', 2, 10, 15, 60), it('rope-pushdown', 2, 10, 15, 60),
      ] },
      { id: 'PA', name: 'Pierna A', focus: 'Sentadilla', items: [
        it('back-squat', 3, 5, 8, 180), it('rdl', 3, 6, 10, 150), it('leg-press', 2, 10, 12, 120),
        it('lying-leg-curl', 2, 10, 15, 90), it('standing-calf', 3, 10, 15, 60), it('plank', 2, 30, 60, 60),
      ] },
      { id: 'TB', name: 'Torso B', focus: 'Dominadas e inclinado', items: [
        it('pullup', 3, 5, 10, 150), it('incline-db', 3, 8, 12, 120), it('db-row', 2, 8, 12, 90),
        it('lateral-raise', 3, 12, 15, 60), it('face-pull', 2, 12, 15, 60), it('hammer', 2, 10, 15, 60), it('skull', 2, 10, 12, 60),
      ] },
      { id: 'PB', name: 'Pierna B', focus: 'Peso muerto y unilateral', items: [
        it('deadlift', 3, 5, 8, 180), it('bulgarian', 2, 8, 10, 90), it('leg-ext', 2, 10, 15, 75),
        it('seated-leg-curl', 2, 10, 15, 75), it('seated-calf', 2, 12, 15, 60), it('ab-roller', 2, 8, 12, 60),
      ] },
    ],
  },
  {
    id: 'ppl',
    name: 'Empuje / Tirón / Pierna',
    perWeek: '3 o 6 días por semana',
    level: 'Intermedio',
    description: 'Cada día se trabaja un tipo de movimiento. Con 3 días cada músculo va una vez por semana; con 6 días, dos.',
    days: [
      { id: 'PU', name: 'Empuje', focus: 'Pecho, hombro y tríceps', items: [
        it('bench', 3, 6, 10, 150), it('incline-db', 3, 8, 12, 120), it('db-shoulder', 2, 8, 12, 120),
        it('lateral-raise', 3, 12, 15, 60), it('rope-pushdown', 2, 10, 15, 60), it('overhead-tri', 2, 10, 15, 60),
      ] },
      { id: 'PL', name: 'Tirón', focus: 'Espalda y bíceps', items: [
        it('pullup', 3, 5, 10, 150), it('barbell-row', 3, 6, 10, 150), it('cable-row', 2, 8, 12, 90),
        it('face-pull', 2, 12, 15, 60), it('db-curl', 2, 10, 15, 60), it('hammer', 2, 10, 15, 60),
      ] },
      { id: 'LG', name: 'Pierna', focus: 'Piernas y core', items: [
        it('back-squat', 3, 5, 8, 180), it('rdl', 3, 6, 10, 150), it('leg-press', 2, 10, 12, 120),
        it('lying-leg-curl', 2, 10, 15, 90), it('standing-calf', 3, 10, 15, 60), it('hanging-raise', 2, 8, 12, 60),
      ] },
    ],
  },
  {
    id: 'padel-monte',
    name: 'Fuerza para pádel y monte',
    perWeek: '4 días por semana',
    level: 'Muy específica',
    description: 'Muy específica: pensada para pádel y monte. Tren inferior/superior con saltos, lanzamientos, rotación de tronco y prevención de hombro.',
    days: DEFAULT_DAYS,
  },
];
