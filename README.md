# Gym App 💪

App de entrenamiento de fuerza para el móvil (PWA): rutina de 4 días tren superior/inferior pensada para pádel y monte, temporizadores, progresión automática, peso semanal y calculadora de proteína.

**Abrir la app:** https://unaief.github.io/gym-app/

## Instalar en el iPhone
1. Abre el enlace en **Safari**.
2. Botón **Compartir** → **Añadir a pantalla de inicio**.
3. Ábrela siempre desde el icono (pantalla completa y funciona sin internet).

## Qué hace
- **Hoy:** te dice qué día toca (Inferior A → Superior A → Inferior B → Superior B) con el peso recomendado para cada ejercicio.
- **Entrenamiento:** fotos de cada ejercicio (inicio y final), pasos en español, vídeo, apuntar peso y reps, descanso automático con aviso sonoro, cronómetro para planchas y tiempo bajo tensión.
- **Progresión (doble progresión):** cuando haces el máximo de reps en todas las series, sube el peso; si dos sesiones seguidas no llegas al mínimo, lo baja.
- **Reenganche:** las 2 primeras semanas, máximo 2 series y 2-3 reps en reserva.
- **Progreso:** gráficas de peso y fuerza estimada (1RM) por ejercicio e historial.
- **Cuerpo:** peso diario con media de 7 días y consejo según tu objetivo; proteína del día con batidos y comidas; calculadora de proteína.
- **Actividades:** pádel, monte… y aviso si llegas cansado a un día de pierna.
- **Récords personales** y resumen al terminar cada entrenamiento.
- **Calculadora de discos** (también dentro de cada ejercicio con barra).
- **Descarga automática:** si te estancas varias semanas, propone una semana suave.
- **Mis rutinas:** varias rutinas, crear desde cero o desde 3 plantillas (Cuerpo completo, Torso/Pierna, Empuje/Tirón/Pierna), duplicar y elegir la activa.
- **Cambiar ejercicio** con alternativas recomendadas que trabajan lo mismo.
- **Preguntar a Claude:** resumen de tus datos listo para pegar en Claude.
- **Cronómetro y temporizador** sueltos en *Más*, y aviso configurable antes de acabar el descanso.
- **Copia automática en la nube** (gist secreto de GitHub): se sube en cada cambio y se baja al abrir.
- **Copias manuales:** exportar/restaurar (.json) y exportar series a Excel (.csv).

Los datos se guardan en el móvil (localStorage) y, si activas la copia en la nube (*Más → Copia en la nube*), también en un gist secreto de tu GitHub.

## Desarrollo
```bash
npm install
npm run dev      # http://localhost:5173/gym-app/
npm test         # tests de la lógica de progresión, peso y proteína
npm run build    # genera dist/
```
Cada `push` a `main` se publica solo en GitHub Pages (`.github/workflows/deploy.yml`).

Tecnología: React 18 + TypeScript + Vite + vite-plugin-pwa. Sin servidor.

## Créditos
Fotos de ejercicios: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (dominio público, Unlicense).
