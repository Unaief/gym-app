import type { Exercise } from '../types';

type E = Omit<Exercise, 'mode' | 'increment'> & Partial<Pick<Exercise, 'mode' | 'increment'>>;
const r = (e: E): Exercise => ({ mode: 'reps', increment: 2.5, ...e });

/** Ejercicios extra para el catálogo (no están en la rutina; se pueden añadir desde "Mi rutina") */
export const EXTRA: Exercise[] = [
  // ── Piernas ──
  r({ id: 'deadlift', barbell: true, group: 'Glúteo e isquios', name: 'Peso muerto convencional', img: 'Barbell_Deadlift', equipment: 'Barra con discos en el suelo', muscles: ['Isquios', 'Glúteos', 'Espalda', 'Agarre'],
    why: 'El ejercicio que más fuerza total desarrolla.',
    steps: ['Barra sobre la mitad del pie, pies a la anchura de la cadera.', 'Agarra la barra justo por fuera de las piernas, espalda recta y pecho alto.', 'Empuja el suelo con las piernas y estira la cadera, con la barra pegada al cuerpo.', 'Arriba, de pie y recto. Baja llevando la cadera atrás.'],
    errors: ['Redondear la espalda.', 'Barra separada del cuerpo.', 'Tirar con los brazos.'], video: 'peso muerto convencional técnica' }),
  r({ id: 'front-squat', barbell: true, group: 'Piernas', name: 'Sentadilla frontal', img: 'Front_Barbell_Squat', equipment: 'Barra en rack', muscles: ['Cuádriceps', 'Glúteos', 'Core'],
    steps: ['Barra apoyada delante de los hombros, codos altos.', 'Baja recto manteniendo el tronco vertical.', 'Sube empujando el suelo sin bajar los codos.'],
    errors: ['Codos que caen.', 'Tronco que se inclina.'], video: 'sentadilla frontal técnica' }),
  r({ id: 'walking-lunge', pair: true, group: 'Piernas', name: 'Zancadas caminando', img: 'Barbell_Walking_Lunge', perSide: true, increment: 2.5, equipment: 'Espacio libre (+ mancuernas)', muscles: ['Cuádriceps', 'Glúteos'],
    why: 'Muy parecido a caminar cuesta arriba.',
    steps: ['Da un paso largo y baja hasta que la rodilla de atrás casi toque el suelo.', 'Empuja con la pierna de delante y avanza con la otra.', 'Sigue alternando piernas mientras avanzas.'],
    errors: ['Pasos cortos.', 'Rodilla hacia dentro.'], video: 'zancadas caminando técnica' }),
  r({ id: 'single-rdl', group: 'Glúteo e isquios', name: 'Peso muerto a una pierna', img: 'Kettlebell_One-Legged_Deadlift', perSide: true, increment: 2.5, equipment: 'Mancuerna o kettlebell', muscles: ['Isquios', 'Glúteos', 'Equilibrio'],
    why: 'Equilibrio y estabilidad de tobillo y cadera: genial para monte y pádel.',
    steps: ['De pie sobre una pierna, peso en la mano contraria.', 'Inclina el tronco hacia delante estirando la otra pierna hacia atrás.', 'Baja hasta notar el estiramiento y vuelve apretando el glúteo.'],
    errors: ['Girar la cadera.', 'Redondear la espalda.'], video: 'peso muerto a una pierna técnica' }),
  r({ id: 'nordic', group: 'Glúteo e isquios', name: 'Curl nórdico', img: 'Natural_Glute_Ham_Raise', increment: 0, equipment: 'Banco o espaldera para sujetar los talones', muscles: ['Isquiotibiales'],
    why: 'El mejor ejercicio para prevenir roturas de isquio.',
    steps: ['De rodillas con los talones sujetos.', 'Déjate caer hacia delante lo más despacio posible, cuerpo recto.', 'Frena con las manos al final y vuelve ayudándote.'],
    errors: ['Doblar la cadera.', 'Caer de golpe.'], video: 'curl nórdico isquios técnica' }),
  r({ id: 'single-bridge', group: 'Glúteo e isquios', name: 'Puente de glúteo a una pierna', img: 'Single_Leg_Glute_Bridge', perSide: true, increment: 0, equipment: 'Suelo', muscles: ['Glúteos', 'Isquios'],
    steps: ['Boca arriba, una pierna doblada y la otra estirada en el aire.', 'Sube la cadera empujando con el talón.', 'Aprieta 1 s arriba y baja.'],
    errors: ['Arquear la lumbar.'], video: 'puente glúteo una pierna' }),
  r({ id: 'adductor', group: 'Piernas', name: 'Aducción de cadera en máquina', img: 'Thigh_Adductor', increment: 5, equipment: 'Máquina de aductores', muscles: ['Aductores'],
    why: 'Previene lesiones de ingle en cambios de dirección.',
    steps: ['Almohadillas por dentro de las rodillas.', 'Cierra las piernas con control.', 'Abre despacio.'], errors: ['Rebotar.'], video: 'máquina aductores técnica' }),
  r({ id: 'calf-press', group: 'Piernas', name: 'Gemelo en prensa', img: 'Calf_Press_On_The_Leg_Press_Machine', increment: 10, equipment: 'Máquina de prensa', muscles: ['Gemelos'],
    steps: ['Puntas de los pies en el borde de la plataforma, piernas estiradas.', 'Empuja con las puntas lo más lejos posible.', 'Vuelve hasta notar estiramiento.'], errors: ['Doblar las rodillas.'], video: 'gemelos en prensa técnica' }),

  // ── Pecho ──
  r({ id: 'db-bench', pair: true, group: 'Pecho', name: 'Press de banca con mancuernas', img: 'Dumbbell_Bench_Press', increment: 2.5, equipment: 'Banco plano + mancuernas', muscles: ['Pectoral', 'Tríceps', 'Hombro anterior'],
    steps: ['Túmbate con una mancuerna en cada mano a los lados del pecho.', 'Empuja hacia arriba hasta casi juntarlas.', 'Baja controlado hasta notar estiramiento.'], errors: ['Bajar poco.', 'Codos a 90º.'], video: 'press banca mancuernas técnica' }),
  r({ id: 'incline-bench', barbell: true, group: 'Pecho', name: 'Press inclinado con barra', img: 'Barbell_Incline_Bench_Press_-_Medium_Grip', equipment: 'Banco inclinado + barra', muscles: ['Pectoral superior', 'Hombro anterior'],
    steps: ['Banco a 30-45º, barra sobre los ojos.', 'Baja a la parte alta del pecho.', 'Empuja hasta estirar los brazos.'], errors: ['Rebotar en el pecho.'], video: 'press inclinado barra técnica' }),
  r({ id: 'pushup', group: 'Pecho', name: 'Flexiones', img: 'Pushups', increment: 0, equipment: 'Suelo', muscles: ['Pectoral', 'Tríceps', 'Core'],
    steps: ['Manos algo más abiertas que los hombros, cuerpo recto.', 'Baja hasta casi tocar el suelo con el pecho.', 'Empuja hasta estirar los brazos.'], errors: ['Cadera caída.', 'Medio recorrido.'], video: 'flexiones técnica correcta' }),
  r({ id: 'cable-cross', group: 'Pecho', name: 'Cruce de poleas', img: 'Cable_Crossover', equipment: 'Dos poleas altas', muscles: ['Pectoral'],
    steps: ['Un agarre en cada mano, un paso adelante.', 'Junta las manos delante del pecho en arco, codos un poco doblados.', 'Vuelve abriendo despacio.'], errors: ['Doblar mucho los codos.'], video: 'cruce de poleas técnica' }),
  r({ id: 'db-fly', pair: true, group: 'Pecho', name: 'Aperturas con mancuernas', img: 'Dumbbell_Flyes', increment: 2.5, equipment: 'Banco plano + mancuernas', muscles: ['Pectoral'],
    steps: ['Tumbado, mancuernas arriba con los codos un poco doblados.', 'Abre los brazos en arco hasta notar estiramiento.', 'Cierra como si abrazaras un árbol.'], errors: ['Demasiado peso.', 'Bajar demasiado.'], video: 'aperturas mancuernas técnica' }),

  // ── Espalda ──
  r({ id: 'barbell-row', barbell: true, group: 'Espalda', name: 'Remo con barra', img: 'Bent_Over_Barbell_Row', equipment: 'Barra con discos', muscles: ['Dorsal', 'Romboides', 'Lumbares'],
    steps: ['Inclina el tronco unos 45º con la espalda recta y rodillas algo dobladas.', 'Tira de la barra hacia el ombligo.', 'Baja controlado.'], errors: ['Incorporarte al tirar.', 'Redondear la espalda.'], video: 'remo con barra técnica' }),
  r({ id: 'chinup', group: 'Espalda', name: 'Dominadas supinas (chin-up)', img: 'Chin-Up', bodyweight: true, equipment: 'Barra de dominadas', muscles: ['Dorsal', 'Bíceps'],
    steps: ['Agarre con las palmas hacia ti, a la anchura de los hombros.', 'Sube hasta pasar la barbilla de la barra.', 'Baja del todo controlado.'], errors: ['Balancearte.'], video: 'chin up dominadas supinas técnica' }),
  r({ id: 't-bar', group: 'Espalda', name: 'Remo en T', img: 'T-Bar_Row_with_Handle', equipment: 'Barra en T o landmine con agarre', muscles: ['Dorsal', 'Romboides'],
    steps: ['A horcajadas sobre la barra, tronco inclinado y espalda recta.', 'Tira del agarre hacia el pecho.', 'Baja despacio.'], errors: ['Encorvarte.'], video: 'remo en T técnica' }),
  r({ id: 'straight-pulldown', group: 'Espalda', name: 'Pullover en polea', img: 'Straight-Arm_Pulldown', equipment: 'Polea alta con barra o cuerda', muscles: ['Dorsal'],
    steps: ['De pie frente a la polea, brazos estirados.', 'Baja la barra en arco hasta los muslos sin doblar los codos.', 'Sube despacio.'], errors: ['Doblar los codos.'], video: 'pullover polea brazos rectos' }),
  r({ id: 'inverted-row', group: 'Espalda', name: 'Remo invertido', img: 'Inverted_Row', increment: 0, equipment: 'Barra en el rack o multipower', muscles: ['Dorsal', 'Romboides', 'Bíceps'],
    steps: ['Cuélgate bajo la barra con el cuerpo recto y talones en el suelo.', 'Tira hasta tocar la barra con el pecho.', 'Baja controlado.'], errors: ['Cadera caída.'], video: 'remo invertido técnica' }),

  // ── Hombro ──
  r({ id: 'arnold', pair: true, group: 'Hombro', name: 'Press Arnold', img: 'Arnold_Dumbbell_Press', increment: 2.5, equipment: 'Mancuernas + banco', muscles: ['Hombros'],
    steps: ['Mancuernas delante de la cara con las palmas hacia ti.', 'Sube girando las palmas hacia delante.', 'Baja deshaciendo el giro.'], errors: ['Arquear la espalda.'], video: 'press arnold técnica' }),
  r({ id: 'rear-fly', group: 'Hombro', name: 'Pájaros en máquina', img: 'Reverse_Machine_Flyes', increment: 5, equipment: 'Máquina de contractor (pec deck) al revés', muscles: ['Deltoides posterior'],
    why: 'Equilibra el hombro: muy útil en deportes de raqueta.',
    steps: ['Siéntate mirando a la máquina, agarres a la altura de los hombros.', 'Abre los brazos hacia atrás con los codos casi rectos.', 'Vuelve despacio.'], errors: ['Encoger los hombros.'], video: 'pájaros máquina deltoides posterior' }),
  r({ id: 'ohp', barbell: true, group: 'Hombro', name: 'Press militar de pie con barra', img: 'Standing_Military_Press', equipment: 'Barra en rack', muscles: ['Hombros', 'Tríceps', 'Core'],
    steps: ['Barra sobre los hombros, agarre algo más ancho.', 'Aprieta glúteos y abdomen y empuja la barra por encima de la cabeza.', 'Baja hasta la barbilla.'], errors: ['Arquear la lumbar.'], video: 'press militar de pie barra técnica' }),

  r({ id: 'cable-lateral', group: 'Hombro', name: 'Elevación lateral en polea', img: 'Cable_Seated_Lateral_Raise', perSide: true, increment: 1.25, equipment: 'Polea baja, agarre simple', muscles: ['Deltoides lateral'],
    why: 'La polea mantiene la tensión todo el recorrido.',
    steps: ['De lado a la polea baja, agarre en la mano más lejana.', 'Sube el brazo hacia el lado hasta la altura del hombro.', 'Baja despacio. Haz todas y cambia de lado.'], errors: ['Encoger el hombro.', 'Balancear el cuerpo.'], video: 'elevación lateral polea técnica' }),

  // ── Brazos ──
  r({ id: 'barbell-curl', group: 'Brazos', name: 'Curl con barra', img: 'Barbell_Curl', equipment: 'Barra recta o Z', muscles: ['Bíceps'],
    steps: ['De pie, barra con las palmas al frente.', 'Sube doblando los codos sin moverlos.', 'Baja despacio.'], errors: ['Balancearte.'], video: 'curl con barra técnica' }),
  r({ id: 'incline-curl', pair: true, group: 'Brazos', name: 'Curl inclinado con mancuernas', img: 'Incline_Dumbbell_Curl', increment: 2.5, equipment: 'Banco inclinado + mancuernas', muscles: ['Bíceps'],
    steps: ['Recostado en banco inclinado, brazos colgando.', 'Sube las mancuernas sin adelantar los codos.', 'Baja hasta estirar del todo.'], errors: ['Adelantar los codos.'], video: 'curl inclinado mancuernas' }),
  r({ id: 'preacher', group: 'Brazos', name: 'Curl predicador en polea', img: 'Cable_Preacher_Curl', equipment: 'Banco Scott + polea baja', muscles: ['Bíceps'],
    steps: ['Brazos apoyados en el banco Scott.', 'Sube el agarre doblando los codos.', 'Baja sin bloquear de golpe.'], errors: ['Levantar los codos del apoyo.'], video: 'curl predicador técnica' }),
  r({ id: 'close-bench', barbell: true, group: 'Brazos', name: 'Press de banca agarre cerrado', img: 'Close-Grip_Barbell_Bench_Press', equipment: 'Banco + barra', muscles: ['Tríceps', 'Pectoral'],
    steps: ['Agarre a la anchura de los hombros.', 'Baja a la parte baja del pecho con los codos pegados.', 'Empuja hasta estirar.'], errors: ['Agarre demasiado cerrado (muñecas).'], video: 'press banca agarre cerrado técnica' }),
  r({ id: 'overhead-tri', group: 'Brazos', name: 'Extensión de tríceps sobre la cabeza', img: 'Cable_Rope_Overhead_Triceps_Extension', equipment: 'Polea con cuerda', muscles: ['Tríceps (cabeza larga)'],
    steps: ['De espaldas a la polea, cuerda detrás de la cabeza.', 'Estira los brazos hacia delante y arriba.', 'Vuelve despacio sin mover los codos.'], errors: ['Abrir los codos.'], video: 'extensión tríceps sobre la cabeza polea' }),

  // ── Antebrazo (pádel) ──
  r({ id: 'wrist-curl', group: 'Antebrazo', name: 'Curl de muñeca', img: 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench', increment: 1, equipment: 'Barra o mancuernas + banco', muscles: ['Antebrazo'],
    why: 'Antebrazo y muñeca fuertes: previene el codo de tenista.',
    steps: ['Antebrazos apoyados en el banco, muñecas fuera, palmas arriba.', 'Sube el peso doblando solo las muñecas.', 'Baja despacio.'], errors: ['Mover los codos.'], video: 'curl de muñeca técnica' }),
  r({ id: 'wrist-roller', group: 'Antebrazo', name: 'Rodillo de muñeca', img: 'Wrist_Roller', increment: 1, equipment: 'Rodillo con cuerda y disco', muscles: ['Antebrazo', 'Agarre'],
    steps: ['Brazos estirados al frente sujetando el rodillo.', 'Gira las muñecas para enrollar la cuerda hasta arriba.', 'Desenrolla despacio.'], errors: ['Bajar los brazos.'], video: 'wrist roller técnica' }),
  r({ id: 'farmer', group: 'Antebrazo', name: 'Paseo del granjero', img: 'Farmers_Walk', mode: 'time', increment: 0, equipment: 'Mancuernas pesadas o kettlebells', muscles: ['Agarre', 'Core', 'Trapecio'],
    steps: ['Coge una mancuerna pesada en cada mano.', 'Camina erguido con pasos cortos y el abdomen apretado.', 'Aguanta el tiempo marcado.'], errors: ['Encorvarte.'], video: 'paseo del granjero técnica' }),

  // ── Core ──
  r({ id: 'hanging-raise', group: 'Core', name: 'Elevación de piernas colgado', img: 'Hanging_Leg_Raise', increment: 0, equipment: 'Barra de dominadas', muscles: ['Abdomen', 'Flexores de cadera'],
    steps: ['Cuélgate de la barra con los brazos estirados.', 'Sube las piernas (o las rodillas si cuesta) sin balancearte.', 'Baja despacio.'], errors: ['Balancearte.'], video: 'elevación de piernas colgado técnica' }),
  r({ id: 'russian-twist', group: 'Core', name: 'Giros rusos', img: 'Russian_Twist', perSide: true, increment: 0, equipment: 'Suelo (+ disco o balón)', muscles: ['Oblicuos'],
    steps: ['Sentado con las rodillas dobladas y el tronco algo inclinado atrás.', 'Gira el tronco a un lado y a otro llevando las manos o el peso.', 'Controla el movimiento.'], errors: ['Mover solo los brazos.'], video: 'giros rusos técnica' }),
  r({ id: 'landmine-180', group: 'Core', name: 'Landmine 180', img: 'Landmine_180s', perSide: true, equipment: 'Barra en landmine (esquina)', muscles: ['Oblicuos', 'Hombros', 'Core'],
    why: 'Rotación con control: muy transferible al pádel.',
    steps: ['Sujeta el extremo de la barra con las dos manos, brazos estirados.', 'Llévala en arco de una cadera a la otra girando el tronco.', 'Pivota los pies y mantén los brazos estirados.'], errors: ['Doblar los brazos.'], video: 'landmine 180 técnica' }),
  r({ id: 'mountain', group: 'Core', name: 'Escaladores', img: 'Mountain_Climbers', mode: 'time', increment: 0, equipment: 'Suelo', muscles: ['Core', 'Cardio'],
    steps: ['Posición de flexión.', 'Lleva las rodillas al pecho alternando, rápido.', 'Cadera baja y estable.'], errors: ['Culo muy alto.'], video: 'escaladores mountain climbers' }),

  // ── Potencia ──
  r({ id: 'jump-squat', group: 'Potencia', name: 'Sentadilla con salto', img: 'Freehand_Jump_Squat', mode: 'power', increment: 0, equipment: 'Espacio libre', muscles: ['Cuádriceps', 'Glúteos'],
    steps: ['Baja a media sentadilla.', 'Salta lo más alto posible.', 'Aterriza suave y repite.'], errors: ['Aterrizar rígido.'], video: 'sentadilla con salto técnica' }),
  r({ id: 'lateral-box', group: 'Potencia', name: 'Salto lateral al cajón', img: 'Lateral_Box_Jump', mode: 'power', perSide: true, increment: 0, equipment: 'Cajón bajo', muscles: ['Piernas', 'Tobillo'],
    steps: ['De lado al cajón.', 'Salta lateralmente encima y aterriza suave.', 'Bájate y repite hacia el otro lado.'], errors: ['Cajón demasiado alto.'], video: 'salto lateral al cajón' }),
  r({ id: 'split-jump', group: 'Potencia', name: 'Zancada con salto', img: 'Split_Jump', mode: 'power', increment: 0, equipment: 'Espacio libre', muscles: ['Cuádriceps', 'Glúteos'],
    steps: ['En posición de zancada.', 'Salta y cambia de pierna en el aire.', 'Aterriza en zancada y repite.'], errors: ['Rodilla de delante hacia dentro.'], video: 'split jump zancada con salto' }),
  r({ id: 'long-jump', group: 'Potencia', name: 'Salto de longitud', img: 'Standing_Long_Jump', mode: 'power', increment: 0, equipment: 'Espacio libre', muscles: ['Piernas', 'Cadera'],
    steps: ['Pies a la anchura de la cadera.', 'Balancea los brazos y salta lo más lejos posible.', 'Aterriza flexionando y aguanta 1 s.'], errors: ['Aterrizar con piernas rectas.'], video: 'salto de longitud sin carrera' }),
  r({ id: 'mb-slam', group: 'Potencia', name: 'Lanzamiento de balón al suelo', img: 'One-Arm_Medicine_Ball_Slam', mode: 'power', increment: 0, equipment: 'Balón medicinal (que no bote)', muscles: ['Core', 'Dorsal', 'Hombros'],
    steps: ['Balón arriba con los brazos estirados.', 'Lánzalo contra el suelo con toda la fuerza.', 'Recógelo y repite.'], errors: ['Usar un balón que bota.'], video: 'medicine ball slam técnica' }),
  r({ id: 'mb-chest', group: 'Potencia', name: 'Pase de pecho con balón', img: 'Medicine_Ball_Chest_Pass', mode: 'power', increment: 0, equipment: 'Balón medicinal + pared', muscles: ['Pectoral', 'Tríceps'],
    steps: ['Frente a la pared, balón en el pecho.', 'Lánzalo con fuerza contra la pared.', 'Recógelo y repite.'], errors: ['Lanzar lento.'], video: 'medicine ball chest pass' }),
];

/** Grupo de los ejercicios principales (para filtrar en el catálogo) */
export const GROUP: Record<string, string> = {
  'box-jump': 'Potencia', 'back-squat': 'Piernas', rdl: 'Glúteo e isquios', bulgarian: 'Piernas', 'lying-leg-curl': 'Glúteo e isquios',
  'standing-calf': 'Piernas', pallof: 'Core', plank: 'Core', 'mb-throw': 'Potencia', bench: 'Pecho', 'cable-row': 'Espalda',
  'db-shoulder': 'Hombro', 'lat-pulldown': 'Espalda', 'face-pull': 'Hombro', 'db-curl': 'Brazos', 'rope-pushdown': 'Brazos',
  'lateral-bound': 'Potencia', 'leg-press': 'Piernas', 'step-up': 'Piernas', 'leg-ext': 'Piernas', abductor: 'Glúteo e isquios',
  'seated-calf': 'Piernas', 'side-plank': 'Core', pullup: 'Espalda', 'incline-db': 'Pecho', 'db-row': 'Espalda',
  'lateral-raise': 'Hombro', 'ext-rotation': 'Hombro', woodchop: 'Core', dips: 'Brazos', 'ab-roller': 'Core', 'dead-bug': 'Core',
  'machine-bench': 'Pecho', skull: 'Brazos', hammer: 'Brazos', 'seated-leg-curl': 'Glúteo e isquios', 'machine-shoulder': 'Hombro',
  'hack-squat': 'Piernas', goblet: 'Piernas', 'db-lunge': 'Piernas', 'machine-row': 'Espalda', 'dip-machine': 'Brazos', 'close-pulldown': 'Espalda',
};

export const GROUPS = ['Piernas', 'Glúteo e isquios', 'Pecho', 'Espalda', 'Hombro', 'Brazos', 'Antebrazo', 'Core', 'Potencia'];
