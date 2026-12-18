import { expect, test } from '@playwright/test';
import { KEY, UNAI_V2, openWith, pastSquat, tab } from './helpers';

test('usuario nuevo: la bienvenida deja elegir rutina', async ({ page }) => {
  await openWith(page);
  await expect(page.getByText('Bienvenido')).toBeVisible();
  await expect(page.locator('.sheet .card')).toHaveCount(4);
  await page.locator('.sheet .card', { hasText: 'Fuerza para pádel y monte' }).click();
  await expect(page.locator('.section-h', { hasText: 'Te toca' })).toContainText(/fuerza para pádel y monte/i);
  await expect(page.locator('.card.hero')).toContainText('Inferior A');
  await page.reload();
  await expect(page.getByText('Bienvenido')).toHaveCount(0);
});

test('datos antiguos: conserva "Mi rutina" y no enseña la bienvenida', async ({ page }) => {
  await openWith(page, UNAI_V2);
  await expect(page.getByText('Bienvenido')).toHaveCount(0);
  await expect(page.locator('.section-h', { hasText: 'Te toca' })).toContainText(/mi rutina/i);
});

test('entrenamiento completo: calentamiento, series, descanso, tiempo restante y resumen', async ({ page }) => {
  await openWith(page, UNAI_V2);
  await page.getByText('Empezar entrenamiento').click();
  await expect(page.locator('.remaining')).toContainText('min restantes');
  await page.locator('.card.tap', { hasText: 'Sentadilla con barra' }).click();

  // primera vez: sin peso sugerido → el calentamiento pide el peso
  await expect(page.locator('details.warmup')).toContainText('Escribe el peso de la serie 1');
  const rows = page.locator('.set-row');
  await rows.nth(0).locator('input').nth(0).fill('80');
  await expect(page.locator('details.warmup')).toContainText('Barra sola');
  await expect(page.locator('details.warmup')).toContainText('65 kg');
  await expect(page.locator('.sug')).toContainText('Discos por lado: 25 + 5');

  const n = await rows.count();
  for (let k = 0; k < n; k++) {
    await rows.nth(k).locator('input').nth(1).fill('8');
    await rows.nth(k).locator('.done-btn').click();
  }
  await expect(page.locator('.rest')).toBeVisible();
  await page.getByText('Saltar').click();
  await expect(page.locator('.rest')).toHaveCount(0);

  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await page.getByText('Guardar entrenamiento').click();
  await expect(page.getByText('Entrenamiento guardado')).toBeVisible();
  await expect(page.locator('.sheet')).toContainText('1,9 t'); // 80 × 8 × 3 = 1920 kg
});

test('récord personal al superar la mejor marca', async ({ page }) => {
  await openWith(page, { ...UNAI_V2, sessions: [pastSquat(60, 8)] });
  await page.locator('.chip', { hasText: 'Inferior A' }).click();
  await page.getByText('Empezar entrenamiento').click();
  await page.locator('.card.tap', { hasText: 'Sentadilla con barra' }).click();
  await expect(page.locator('.sug')).toContainText('Sube a 62,5 kg');
  await expect(page.locator('.sug')).toContainText('Tu récord: 60 kg × 8');
  await expect(page.locator('.sug')).toContainText('Discos por lado: 20 + 1,25');
  const rows = page.locator('.set-row');
  for (let k = 0; k < await rows.count(); k++) {
    await rows.nth(k).locator('input').nth(1).fill('6');
    await rows.nth(k).locator('.done-btn').click();
  }
  await page.getByText('Saltar').click();
  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await page.getByText('Guardar entrenamiento').click();
  await expect(page.getByText('¡Entrenamiento con récord!')).toBeVisible();
  await expect(page.locator('.sheet')).toContainText('62,5 kg × 6');
});

test('cambiar un ejercicio solo para hoy y volver al original', async ({ page }) => {
  await openWith(page, UNAI_V2);
  await page.getByText('Empezar entrenamiento').click();
  await page.locator('.card.tap', { hasText: 'Sentadilla con barra' }).click();
  await page.getByText('Cambiar hoy').click();
  await expect(page.locator('.sheet')).toContainText('Tu rutina no cambia');
  await page.locator('.sheet .card', { hasText: 'Sentadilla hack' }).click();
  await expect(page.getByText('Cambiado hoy · en lugar de Sentadilla con barra')).toBeVisible();
  await page.getByText('Cambiar hoy').click();
  await page.getByText('Volver a Sentadilla con barra').click();
  await expect(page.getByText('Cambiado hoy')).toHaveCount(0);
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).days[0].items[1].exId, KEY);
  expect(saved).toBe('back-squat');
});

test('mis rutinas: crear desde cero, añadir ejercicio y usarla', async ({ page }) => {
  await openWith(page, UNAI_V2);
  await tab(page, 'Más');
  await page.locator('button.card', { hasText: 'Mis rutinas' }).click();
  await page.getByText('Nueva rutina').click();
  await page.getByText('Crear desde cero').click();
  await page.locator('.sheet input').fill('Verano');
  await page.getByText('Crear y añadir ejercicios').click();
  await page.getByText('Añadir ejercicio').click();
  await page.locator('.sheet input.search').fill('frontal');
  await page.locator('.sheet .card', { hasText: 'Sentadilla frontal' }).click();
  await page.getByRole('button', { name: 'Mis rutinas' }).click();
  await page.locator('.card', { hasText: 'Verano' }).getByText('Usar esta').click();
  await tab(page, 'Hoy');
  await expect(page.locator('.section-h', { hasText: 'Te toca' })).toContainText(/verano/i);
  await expect(page.locator('.card.hero')).toContainText('Sentadilla frontal');
});

test('cuerpo: peso y proteína', async ({ page }) => {
  await openWith(page, UNAI_V2);
  await tab(page, 'Cuerpo');
  await page.locator('input').first().fill('75');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByText('de 120 g')).toBeVisible(); // 75 × 1,6
  await page.getByText('+ Batido').click();
  await expect(page.getByText('Te faltan 96 g')).toBeVisible();
});

test('progreso: series por músculo y preguntar a Claude', async ({ page }) => {
  await openWith(page, { ...UNAI_V2, sessions: [pastSquat(60, 8, new Date().toISOString().slice(0, 10))] });
  await tab(page, 'Progreso');
  await page.getByRole('button', { name: 'Esta semana' }).click();
  await expect(page.locator('.vol-row', { hasText: 'Piernas' })).toContainText('3');
  await page.getByText('Preguntar a Claude').click();
  await page.locator('.chip', { hasText: '¿Cómo voy?' }).click();
  await page.getByText('Ver lo que se va a enviar').click();
  await expect(page.locator('.sheet pre')).toContainText('Sentadilla con barra');
  await expect(page.locator('.sheet pre')).toContainText('¿Cómo voy?');
});

test('copia en la nube: crea la copia y sube los cambios', async ({ page }) => {
  let content: string | null = null;
  await page.route('https://api.github.com/**', async (route) => {
    const req = route.request();
    const url = req.url();
    if (url.endsWith('/user')) return route.fulfill({ json: { login: 'test' } });
    if (url.includes('/gists?')) return route.fulfill({ json: [] });
    if (req.method() === 'POST' || req.method() === 'PATCH') {
      content = JSON.parse(req.postData()!).files['gym-app.json'].content;
      return route.fulfill({ json: { id: 'g1' } });
    }
    return route.fulfill({ json: { id: 'g1', files: { 'gym-app.json': { content, truncated: false } } } });
  });
  await openWith(page, UNAI_V2);
  await tab(page, 'Más');
  await page.locator('button.card', { hasText: 'Copia en la nube' }).click();
  await page.locator('input[placeholder="ghp_…"]').fill('ghp_' + 'x'.repeat(36));
  await page.getByText('Activar copia en la nube').click();
  await expect(page.getByText('Cuenta: test')).toBeVisible();
  await tab(page, 'Cuerpo');
  await page.locator('input').first().fill('80');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect.poll(() => content && JSON.parse(content).weights.length, { timeout: 8000 }).toBe(1);
});

test('herramientas: cronómetro y calculadora de discos', async ({ page }) => {
  await openWith(page, UNAI_V2);
  await tab(page, 'Más');
  await page.locator('button.card', { hasText: 'Calculadora de discos' }).click();
  await page.locator('input').first().fill('100');
  await expect(page.getByText('25 + 15')).toBeVisible();
  await page.getByText('Volver').click();
  await page.locator('button.card', { hasText: 'Cronómetro y temporizador' }).click();
  await page.getByRole('button', { name: 'Empezar' }).first().click();
  await page.waitForTimeout(1200);
  await expect(page.getByRole('button', { name: 'Vuelta' })).toBeVisible();
});

const iso = (days: number) => {
  const x = new Date();
  x.setDate(x.getDate() + days);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

test('partido mañana: avisa, cambia el orden con un toque y no pierde el día de pierna', async ({ page }) => {
  await openWith(page, { ...UNAI_V2, activities: [{ id: 'p', date: iso(1), type: 'Pádel', minutes: 90, intensity: 2, match: true }] });
  const hero = page.locator('.card.hero');
  await expect(hero).toContainText('Inferior A');
  await expect(page.locator('.plan-card.avoid')).toContainText('Mañana tienes partido de pádel');
  await page.getByRole('button', { name: /Hacer Superior A hoy/ }).click();
  await expect(hero).toContainText('Superior A');
  await expect(page.getByText('Inferior A queda pendiente')).toBeVisible();

  await page.getByText('Empezar entrenamiento').click();
  await page.locator('.card.tap', { hasText: 'Press de banca' }).click();
  const row = page.locator('.set-row').first();
  await row.locator('input').nth(0).fill('50');
  await row.locator('input').nth(1).fill('8');
  await row.locator('.done-btn').click();
  await page.getByText('Saltar').click();
  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await page.getByText('Guardar entrenamiento').click();
  await page.getByRole('button', { name: 'Hecho' }).click();
  // la rotación sigue: el día de pierna sigue pendiente
  await expect(page.locator('.card.hero')).toContainText('Inferior A');
  await expect(page.getByText('Hoy ya has entrenado')).toBeVisible();
});

test('planear un partido para mañana desde Añadir', async ({ page }) => {
  await openWith(page, UNAI_V2);
  await page.locator('.section', { hasText: 'Deportes y actividad' }).getByRole('button', { name: 'Añadir' }).click();
  await page.locator('.sheet .seg button', { hasText: 'Mañana' }).first().click();
  await page.locator('.sheet .seg button', { hasText: 'Noche' }).click();
  await page.locator('.sheet').getByText('Es un partido o una competición').click();
  await expect(page.locator('.sheet h2')).toHaveText('Planear actividad');
  await page.getByRole('button', { name: 'Guardar' }).click();
  const prox = page.locator('.section', { hasText: 'Deportes y actividad' });
  await expect(prox).toContainText('PRÓXIMOS');
  await expect(prox).toContainText('Partido');
  await expect(prox).toContainText('mañana por la noche');
  await expect(page.locator('.plan-card.avoid')).toBeVisible();
});

test('semana: propone tantos días como el objetivo y ninguno el día del partido', async ({ page }) => {
  await openWith(page, { ...UNAI_V2, activities: [{ id: 'p', date: iso(7), type: 'Pádel', minutes: 90, intensity: 2, match: true }] });
  const week = page.locator('.week');
  await week.getByRole('button', { name: 'Semana que viene' }).click();
  await week.locator('.seg button', { hasText: '3' }).click();
  await expect(week.locator('.week-row', { hasText: 'propuesto' })).toHaveCount(3);
  const matchRow = week.locator('.week-row', { hasText: 'Pádel · partido' }); // otras filas pueden mencionar "partido" en el motivo
  await expect(matchRow).not.toContainText('propuesto');
});

test('mancuernas: se apunta el peso de cada una y cuenta el total', async ({ page }) => {
  const past = {
    id: 's-sb', dayId: 'SB', dayName: 'Superior B', date: '2026-12-11', startedAt: Date.parse('2026-12-11'), endedAt: Date.parse('2026-12-11') + 3600_000,
    entries: [{ exId: 'incline-db', sets: [{ weight: 14, reps: 10, done: true }, { weight: 14, reps: 10, done: true }, { weight: 14, reps: 10, done: true }] }],
  };
  await openWith(page, { ...UNAI_V2, sessions: [past] });
  await page.locator('.chip', { hasText: 'Superior B' }).click();
  await expect(page.locator('.ex-row', { hasText: 'Press inclinado con mancuernas' })).toContainText('14 kg c/u');
  await page.getByText('Empezar entrenamiento').click();
  await page.locator('.card.tap', { hasText: 'Press inclinado con mancuernas' }).click();
  await expect(page.locator('.set-grid.head')).toContainText('Kg c/u');
  await expect(page.locator('.sug')).toContainText('Mantén 14 kg c/u');
  await expect(page.locator('.sug')).toContainText('Tu récord: 14 kg c/u × 10');
  const rows = page.locator('.set-row');
  await rows.nth(0).locator('input').nth(0).fill('15');
  await expect(page.getByTestId('pair-hint')).toContainText('30 kg en total (15 + 15)');
  for (let k = 0; k < await rows.count(); k++) {
    await rows.nth(k).locator('input').nth(1).fill('10');
    await rows.nth(k).locator('.done-btn').click();
  }
  await page.getByText('Saltar').click();
  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await page.getByText('Guardar entrenamiento').click();
  await expect(page.locator('.sheet')).toContainText('15 kg c/u × 10'); // récord
  await expect(page.locator('.sheet')).toContainText('900 kg'); // 15 × 2 × 10 × 3
});

test('descanso: aviso antes de acabar con pitido y barra naranja', async ({ page }) => {
  // cuenta los pitidos que se programan (frecuencia de cada oscilador)
  await page.addInitScript(() => {
    (window as any).__beeps = [];
    const C = (window as any).AudioContext;
    const orig = C.prototype.createOscillator;
    C.prototype.createOscillator = function () {
      const o = orig.call(this);
      const start = o.start.bind(o);
      o.start = (t?: number) => { (window as any).__beeps.push(o.frequency.value); start(t); };
      return o;
    };
  });
  await openWith(page, { ...UNAI_V2, settings: { rampWeeks: 0, restWarn: 20 } });
  await page.getByText('Empezar entrenamiento').click();
  await page.locator('.card.tap', { hasText: 'Peso muerto rumano' }).click();
  const row = page.locator('.set-row').nth(0);
  await row.locator('input').nth(0).fill('60');
  await row.locator('input').nth(1).fill('8');
  await row.locator('.done-btn').click();
  const rest = page.getByTestId('rest');
  await expect(rest).toBeVisible();
  await expect(rest).not.toHaveClass(/soon/);
  // 150 s de descanso → bajamos a ~30 s y esperamos a que queden 20
  for (let k = 0; k < 8; k++) await rest.getByText('−15').click();
  await expect(rest).not.toHaveClass(/soon/);
  await expect(rest).toHaveClass(/soon/, { timeout: 15_000 });
  await expect(rest).toContainText('¡PREPÁRATE!');
  await expect.poll(() => page.evaluate(() => (window as any).__beeps.filter((f: number) => f === 660).length)).toBe(3);
});
