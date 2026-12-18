export type Mode = 'reps' | 'time' | 'power';

export interface Exercise {
  id: string;
  name: string;
  group?: string;
  img?: string; // carpeta dentro de /ex
  equipment: string;
  muscles: string[];
  why?: string;
  mode: Mode;
  perSide?: boolean;
  increment: number; // kg que se suben de una vez
  bodyweight?: boolean; // el peso apuntado es lastre (o asistencia)
  barbell?: boolean; // se carga con discos en barra olímpica
  pair?: boolean; // dos mancuernas: se apunta el peso de cada una y la carga real es el doble
  steps: string[];
  errors: string[];
  video: string; // búsqueda de YouTube
}

export interface Routine {
  id: string;
  name: string;
  days: Day[];
}

export interface PlanItem {
  exId: string;
  sets: number;
  min: number; // reps mínimas (o segundos)
  max: number; // reps máximas (o segundos)
  rest: number; // segundos
}

export interface Day {
  id: string;
  name: string;
  focus: string;
  items: PlanItem[];
}

export interface SetLog {
  weight: number | null; // kg (lastre o asistencia si bodyweight)
  reps: number | null; // reps o segundos
  done: boolean;
}

export interface EntryLog {
  exId: string;
  from?: string; // ejercicio original de la rutina si se cambió solo para hoy
  sets: SetLog[];
  note?: string;
}

export interface Session {
  id: string;
  dayId: string;
  dayName?: string;
  routineId?: string;
  date: string; // YYYY-MM-DD
  startedAt: number;
  endedAt?: number;
  entries: EntryLog[];
  feeling?: number; // 1-5
  deload?: boolean; // sesión de semana de descarga
}

export interface WeightLog {
  date: string;
  kg: number;
}

export type Slot = 'morning' | 'afternoon' | 'evening';

export interface Activity {
  id: string;
  date: string;
  type: string;
  minutes: number;
  intensity: 1 | 2 | 3;
  match?: boolean; // partido o competición (exigente)
  slot?: Slot; // parte del día
}

export interface ProteinLog {
  id: string;
  date: string;
  label: string;
  grams: number;
}

export interface ExSettings {
  increment?: number;
  assisted?: boolean; // máquina asistida: menos kg = más difícil
  note?: string; // ajustes de máquina (asiento 5…)
}

export type Goal = 'recomp' | 'cut' | 'bulk';

export interface Settings {
  goal: Goal;
  proteinPerKg: number;
  shakeGrams: number;
  rampWeeks: number; // semanas de reenganche
  sound: boolean;
  wakeLock: boolean;
  heightCm?: number;
  barKg: number;
  plates: number[];
  restWarn: number; // segundos de aviso antes de acabar el descanso (0 = sin aviso)
  gymDaysPerWeek: number; // objetivo de días de gimnasio por semana
}

export interface AppData {
  version: number;
  days: Day[]; // días de la rutina activa (copia de routines[activa].days)
  routines?: Routine[];
  activeRoutineId?: string;
  onboarded?: boolean;
  sessions: Session[];
  active?: Session;
  weights: WeightLog[];
  activities: Activity[];
  protein: ProteinLog[];
  exSettings: Record<string, ExSettings>;
  settings: Settings;
  firstSessionDate?: string;
  savedAt?: number;
  deloadUntil?: string; // fecha fin (incluida) de la descarga activa
  lastDeload?: string;
  deloadSnooze?: string; // no volver a proponer descarga hasta esta fecha
}
