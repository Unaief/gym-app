import type { Page } from '@playwright/test';
import { DEFAULT_DAYS } from '../src/data/plan';

export const KEY = 'gym-app-v1';

/** Abre la app con estos datos guardados (o vacía) */
export async function openWith(page: Page, data?: object) {
  await page.goto('./');
  await page.evaluate(([k, d]) => {
    localStorage.clear();
    if (d) localStorage.setItem(k as string, JSON.stringify(d));
  }, [KEY, data ?? null] as const);
  await page.reload();
}

export const tab = (page: Page, name: string) => page.locator('.tab', { hasText: name }).click();

/** Usuario con la rutina de pádel y monte (datos antiguos v2 → migración) */
export const UNAI_V2 = { version: 2, days: DEFAULT_DAYS, sessions: [] as object[], settings: { rampWeeks: 0 } };

export const pastSquat = (weight: number, reps: number, date = '2026-11-20') => ({
  id: `s-${date}`, dayId: 'IA', dayName: 'Inferior A', date, startedAt: Date.parse(date), endedAt: Date.parse(date) + 3600_000,
  entries: [{ exId: 'back-squat', sets: [{ weight, reps, done: true }, { weight, reps, done: true }, { weight, reps, done: true }] }],
});
