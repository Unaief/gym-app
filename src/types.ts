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
  steps: string[];
  errors: string[];
  video: string; // búsqueda de YouTube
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
  sets: SetLog[];
  note?: string;
}

export interface Session {
  id: string;
  dayId: string;
  date: string; // YYYY-MM-DD
  startedAt: number;
  endedAt?: number;
  entries: EntryLog[];
  feeling?: number; // 1-5
}

export interface WeightLog {
  date: string;
  kg: number;
}

export interface Activity {
  id: string;
  date: string;
  type: string;
  minutes: number;
  intensity: 1 | 2 | 3;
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
}

export interface AppData {
  version: number;
  days: Day[];
  sessions: Session[];
  active?: Session;
  weights: WeightLog[];
  activities: Activity[];
  protein: ProteinLog[];
  exSettings: Record<string, ExSettings>;
  settings: Settings;
  firstSessionDate?: string;
}
