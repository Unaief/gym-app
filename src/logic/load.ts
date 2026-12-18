import type { Exercise } from '../types';

/**
 * Ejercicios con dos mancuernas (una en cada mano): se apunta el peso de UNA mancuerna
 * y la carga real que mueves es el doble. Ej.: press inclinado con 15 kg → 15 c/u = 30 kg.
 */
export const isPair = (ex?: Exercise | null) => !!ex?.pair;

/** Cuántas veces cuenta el peso apuntado (2 con dos mancuernas, 1 en el resto) */
export const loadFactor = (ex?: Exercise | null) => (isPair(ex) ? 2 : 1);

/** Carga total real a partir del peso apuntado */
export const totalLoad = (ex: Exercise | null | undefined, w: number | null | undefined) => (w ?? 0) * loadFactor(ex);

const num = (w: number) => String(Math.round(w * 100) / 100).replace('.', ',');

/** "15 kg c/u" con dos mancuernas, "60 kg" en el resto */
export const fmtLoad = (ex: Exercise | null | undefined, w: number | null | undefined) =>
  w == null ? '—' : `${num(w)} kg${isPair(ex) ? ' c/u' : ''}`;

/** "15 kg c/u (30 kg en total)" con dos mancuernas, "60 kg" en el resto */
export const fmtLoadLong = (ex: Exercise | null | undefined, w: number | null | undefined) =>
  w == null ? '—' : isPair(ex) ? `${num(w)} kg c/u (${num(totalLoad(ex, w))} kg en total)` : `${num(w)} kg`;
