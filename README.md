# Gym App 💪

App de entrenamiento de fuerza para el móvil (PWA): rutina de 4 días tren superior/inferior pensada para pádel y monte, temporizadores, progresión automática, peso semanal y calculadora de proteína.

**Abrir la app:** https://unaief.github.io/gym-app/

## Instalar en el iPhone
1. Abre el enlace en **Safari**.
2. Botón **Compartir** → **Añadir a pantalla de inicio**.
3. Ábrela siempre desde el icono (pantalla completa y funciona sin internet).

## Qué hace
- **Hoy:** te dice qué día toca (Inferior A → Superior A → Inferior B → Superior B) con el peso recomendado para cada ejercicio.
- **Entrenamiento:** calentamiento automático en los ejercicios principales, cambiar un ejercicio solo para hoy, tiempo restante estimado, fotos de cada ejercicio (inicio y final), pasos en español, vídeo, apuntar peso y reps, descanso automático con aviso sonoro, cronómetro para planchas y tiempo bajo tensión.
- **Mancuernas:** en los ejercicios con dos mancuernas (press inclinado, curl, press militar, búlgaras…) apuntas el peso de **cada** mancuerna (15) y la app cuenta el total (30) para los kilos movidos, la fuerza estimada, el informe para Claude y el Excel.
- **Progresión (doble progresión):** cuando haces el máximo de reps en todas las series, sube el peso; si dos sesiones seguidas no llegas al mínimo, lo baja.
- **Reenganche:** las 2 primeras semanas, máximo 2 series y 2-3 reps en reserva.
- **Progreso:** series por músculo a la semana, gráficas de peso y fuerza estimada (1RM) por ejercicio e historial.
- **Cuerpo:** peso diario con media de 7 días y consejo según tu objetivo; proteína del día con batidos y comidas; calculadora de proteína.
- **Deportes y planificación:** apunta pádel, monte… hechos o planeados (mañana, pasado o cualquier día), si es partido y a qué hora. La app te avisa si no conviene hacer pierna (por ejemplo, la víspera de un partido) y te deja cambiar el orden de la rutina con un toque sin perder ningún día.
- **Tu semana:** de lunes a domingo, con lo que has hecho, tus deportes y qué día de la rutina encaja mejor en cada hueco según tu objetivo de días por semana.
- **Récords personales** y resumen al terminar cada entrenamiento.
- **Calculadora de discos** (también dentro de cada ejercicio con barra).
- **Descarga automática:** si te estancas varias semanas, propone una semana suave.
- **Mis rutinas:** varias rutinas, crear desde cero o desde 3 plantillas (Cuerpo completo, Torso/Pierna, Empuje/Tirón/Pierna), duplicar y elegir la activa.
- **Cambiar ejercicio** con alternativas recomendadas que trabajan lo mismo.
- **Preguntar a Claude:** resumen de tus datos listo para pegar en Claude.
- **Cronómetro y temporizador** sueltos en *Más*, y aviso configurable antes de acabar el descanso (pitido + barra naranja). Suena aunque el iPhone esté en silencio y baja la música un momento; *Más → Probar sonido* para comprobarlo. Con la pantalla bloqueada ninguna app web puede sonar.
- **Copia automática en la nube** (gist secreto de GitHub): se sube en cada cambio y se baja al abrir.
- **Copias manuales:** exportar/restaurar (.json) y exportar series a Excel (.csv).

Los datos se guardan en el móvil (localStorage) y, si activas la copia en la nube (*Más → Copia en la nube*), también en un gist secreto de tu GitHub.

## Desarrollo
```bash
npm install
npm run dev      # http://localhost:5173/gym-app/
npm test         # pruebas de la lógica (progresión, récords, calentamiento, volumen…)
npm run build    # genera dist/
npm run e2e      # pruebas de pantallas con Playwright (abre la app como un iPhone)
```
Cada `push` a `main` pasa por GitHub Actions (`.github/workflows/deploy.yml`): comprueba tipos, pruebas de lógica, compila y pruebas de pantallas. Solo si todo sale bien se publica en GitHub Pages.

### Estructura
```
src/
  data/        ejercicios, alternativas, rutinas y plantillas
  logic/       cálculo puro y probado: progresión, récords, discos, calentamiento,
               descarga, volumen, peso/proteína, informe para Claude
  screens/     Hoy, Progreso, Cuerpo, workout/ (entrenamiento) y more/ (Más)
  components/  piezas reutilizables (fotos, gráficas, hojas, nube…)
  store.ts     datos en el móvil + migraciones · cloud.ts copia en GitHub Gist
e2e/           pruebas de pantallas
```

Tecnología: React 18 + TypeScript + Vite + vite-plugin-pwa. Sin servidor.

## Créditos
Fotos de ejercicios: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (dominio público, Unlicense).
