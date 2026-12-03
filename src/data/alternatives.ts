/**
 * Alternativas recomendadas: mismo patrón de movimiento y mismos músculos principales,
 * con un estímulo equivalente. Ordenadas de más a menos parecida.
 */
export const ALTERNATIVES: Record<string, { id: string; why: string }[]> = {
  // Inferior A
  'box-jump': [
    { id: 'jump-squat', why: 'Mismo salto vertical, sin cajón' },
    { id: 'long-jump', why: 'Salto explosivo hacia delante' },
    { id: 'split-jump', why: 'Explosivo y pierna a pierna' },
  ],
  'back-squat': [
    { id: 'front-squat', why: 'Más cuádriceps y menos espalda' },
    { id: 'hack-squat', why: 'En máquina: más estable, misma fuerza de pierna' },
    { id: 'leg-press', why: 'Sin carga en la espalda' },
  ],
  rdl: [
    { id: 'deadlift', why: 'Más carga, más fuerza total' },
    { id: 'single-rdl', why: 'Una pierna: más equilibrio y estabilidad' },
  ],
  bulgarian: [
    { id: 'step-up', why: 'Pierna a pierna, gesto de subida' },
    { id: 'walking-lunge', why: 'Pierna a pierna caminando' },
    { id: 'db-lunge', why: 'Zancada estática, más sencilla' },
  ],
  'lying-leg-curl': [
    { id: 'seated-leg-curl', why: 'Misma máquina en versión sentado (estira más el isquio)' },
    { id: 'nordic', why: 'Con tu peso: el mejor para prevenir lesiones' },
  ],
  'standing-calf': [
    { id: 'calf-press', why: 'En la prensa, mismo músculo' },
    { id: 'seated-calf', why: 'Más sóleo' },
  ],
  pallof: [
    { id: 'dead-bug', why: 'Antirrotación tumbado' },
    { id: 'side-plank', why: 'Estabilidad lateral del tronco' },
    { id: 'ab-roller', why: 'Core más exigente' },
  ],
  plank: [
    { id: 'ab-roller', why: 'Más difícil, mismo trabajo antiextensión' },
    { id: 'dead-bug', why: 'Más suave para la lumbar' },
    { id: 'hanging-raise', why: 'Abdomen colgado de la barra' },
  ],
  // Superior A
  'mb-throw': [
    { id: 'landmine-180', why: 'Rotación potente con barra' },
    { id: 'woodchop', why: 'Rotación en polea' },
    { id: 'mb-slam', why: 'Explosivo con balón, sin pared' },
  ],
  bench: [
    { id: 'db-bench', why: 'Más recorrido, cada brazo trabaja solo' },
    { id: 'machine-bench', why: 'Más estable y seguro sin compañero' },
    { id: 'incline-bench', why: 'Más pecho superior' },
  ],
  'cable-row': [
    { id: 'machine-row', why: 'Pecho apoyado: aísla mejor la espalda' },
    { id: 't-bar', why: 'Más carga' },
    { id: 'barbell-row', why: 'Libre: también trabaja lumbar' },
  ],
  'db-shoulder': [
    { id: 'machine-shoulder', why: 'Más estable' },
    { id: 'arnold', why: 'Más recorrido de hombro' },
    { id: 'ohp', why: 'De pie con barra: más core' },
  ],
  'lat-pulldown': [
    { id: 'close-pulldown', why: 'Agarre estrecho, más dorsal bajo' },
    { id: 'pullup', why: 'Con tu peso' },
    { id: 'chinup', why: 'Con tu peso y más bíceps' },
  ],
  'face-pull': [
    { id: 'rear-fly', why: 'Mismo deltoides posterior en máquina' },
    { id: 'ext-rotation', why: 'Más manguito rotador' },
  ],
  'db-curl': [
    { id: 'hammer', why: 'Además, antebrazo (bien para pádel)' },
    { id: 'incline-curl', why: 'Más estiramiento del bíceps' },
    { id: 'barbell-curl', why: 'Más carga' },
    { id: 'preacher', why: 'Más aislado' },
  ],
  'rope-pushdown': [
    { id: 'overhead-tri', why: 'Más cabeza larga del tríceps' },
    { id: 'skull', why: 'Con barra Z' },
    { id: 'close-bench', why: 'Más carga, compuesto' },
  ],
  // Inferior B
  'lateral-bound': [
    { id: 'lateral-box', why: 'Salto lateral con cajón' },
    { id: 'split-jump', why: 'Explosivo pierna a pierna' },
  ],
  'leg-press': [
    { id: 'hack-squat', why: 'Máquina, mismo trabajo de cuádriceps' },
    { id: 'back-squat', why: 'Libre con barra' },
    { id: 'goblet', why: 'Con mancuerna, más sencillo' },
  ],
  'step-up': [
    { id: 'bulgarian', why: 'Pierna a pierna, más estable' },
    { id: 'walking-lunge', why: 'Pierna a pierna caminando' },
  ],
  'leg-ext': [
    { id: 'hack-squat', why: 'Mucho cuádriceps en máquina' },
    { id: 'front-squat', why: 'Sentadilla con más cuádriceps' },
  ],
  abductor: [
    { id: 'single-bridge', why: 'Glúteo a una pierna, sin máquina' },
    { id: 'side-plank', why: 'Glúteo medio y oblicuo' },
  ],
  'seated-calf': [
    { id: 'standing-calf', why: 'De pie: más gemelo' },
    { id: 'calf-press', why: 'En la prensa' },
  ],
  'side-plank': [
    { id: 'pallof', why: 'Antirrotación en polea' },
    { id: 'russian-twist', why: 'Oblicuos con movimiento' },
  ],
  // Superior B
  pullup: [
    { id: 'chinup', why: 'Agarre supino: más fácil y más bíceps' },
    { id: 'lat-pulldown', why: 'En máquina, ajustas el peso' },
    { id: 'inverted-row', why: 'Más fácil con tu peso' },
  ],
  'incline-db': [
    { id: 'incline-bench', why: 'Con barra, más carga' },
    { id: 'db-bench', why: 'Plano en vez de inclinado' },
    { id: 'machine-bench', why: 'Máquina, más estable' },
  ],
  'db-row': [
    { id: 'machine-row', why: 'Máquina con pecho apoyado' },
    { id: 'cable-row', why: 'Polea sentado' },
    { id: 't-bar', why: 'Más carga' },
  ],
  'lateral-raise': [
    { id: 'cable-lateral', why: 'En polea: tensión constante' },
  ],
  'ext-rotation': [
    { id: 'face-pull', why: 'Hombro posterior y rotadores' },
    { id: 'rear-fly', why: 'Deltoides posterior' },
  ],
  woodchop: [
    { id: 'landmine-180', why: 'Rotación con barra' },
    { id: 'pallof', why: 'Antirrotación (más suave)' },
    { id: 'russian-twist', why: 'Rotación en el suelo' },
  ],
  dips: [
    { id: 'dip-machine', why: 'Mismo movimiento en máquina' },
    { id: 'close-bench', why: 'Tríceps con barra' },
    { id: 'skull', why: 'Tríceps aislado' },
  ],
};
