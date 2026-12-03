import type { Day } from '../types';

export const DEFAULT_DAYS: Day[] = [
  {
    id: 'IA', name: 'Inferior A', focus: 'Fuerza de piernas',
    items: [
      { exId: 'box-jump', sets: 3, min: 3, max: 3, rest: 90 },
      { exId: 'back-squat', sets: 3, min: 5, max: 8, rest: 180 },
      { exId: 'rdl', sets: 3, min: 6, max: 10, rest: 150 },
      { exId: 'bulgarian', sets: 2, min: 8, max: 10, rest: 90 },
      { exId: 'lying-leg-curl', sets: 2, min: 10, max: 15, rest: 90 },
      { exId: 'standing-calf', sets: 3, min: 10, max: 15, rest: 60 },
      { exId: 'pallof', sets: 2, min: 10, max: 12, rest: 60 },
      { exId: 'plank', sets: 2, min: 30, max: 60, rest: 60 },
    ],
  },
  {
    id: 'SA', name: 'Superior A', focus: 'Empuje y tirón horizontal',
    items: [
      { exId: 'mb-throw', sets: 3, min: 5, max: 5, rest: 60 },
      { exId: 'bench', sets: 3, min: 6, max: 10, rest: 150 },
      { exId: 'cable-row', sets: 3, min: 8, max: 12, rest: 120 },
      { exId: 'db-shoulder', sets: 2, min: 8, max: 12, rest: 120 },
      { exId: 'lat-pulldown', sets: 2, min: 8, max: 12, rest: 90 },
      { exId: 'face-pull', sets: 2, min: 12, max: 15, rest: 60 },
      { exId: 'db-curl', sets: 2, min: 10, max: 15, rest: 60 },
      { exId: 'rope-pushdown', sets: 2, min: 10, max: 15, rest: 60 },
    ],
  },
  {
    id: 'IB', name: 'Inferior B', focus: 'Unilateral y monte',
    items: [
      { exId: 'lateral-bound', sets: 3, min: 5, max: 5, rest: 60 },
      { exId: 'leg-press', sets: 3, min: 8, max: 12, rest: 150 },
      { exId: 'step-up', sets: 2, min: 8, max: 10, rest: 90 },
      { exId: 'leg-ext', sets: 2, min: 10, max: 15, rest: 75 },
      { exId: 'abductor', sets: 2, min: 12, max: 15, rest: 60 },
      { exId: 'seated-calf', sets: 2, min: 12, max: 15, rest: 60 },
      { exId: 'side-plank', sets: 2, min: 30, max: 45, rest: 45 },
    ],
  },
  {
    id: 'SB', name: 'Superior B', focus: 'Tirón vertical y hombro',
    items: [
      { exId: 'pullup', sets: 3, min: 5, max: 10, rest: 150 },
      { exId: 'incline-db', sets: 3, min: 8, max: 12, rest: 120 },
      { exId: 'db-row', sets: 2, min: 8, max: 12, rest: 90 },
      { exId: 'lateral-raise', sets: 2, min: 12, max: 15, rest: 60 },
      { exId: 'ext-rotation', sets: 2, min: 12, max: 15, rest: 45 },
      { exId: 'woodchop', sets: 2, min: 10, max: 12, rest: 60 },
      { exId: 'dips', sets: 2, min: 8, max: 12, rest: 90 },
    ],
  },
];
