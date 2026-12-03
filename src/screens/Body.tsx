import { useState } from 'react';
import { setState, uid, useData } from '../store';
import { FOODS, proteinPlan, weightAdvice, weightTrend } from '../logic/body';
import { addDays, fmtShort, today } from '../logic/dates';
import { Icon, LineChart, NumInput, Ring, Sheet } from '../components/ui';
import type { Goal } from '../types';

const GOALS: { id: Goal; label: string; text: string }[] = [
  { id: 'recomp', label: 'Recomposición', text: 'Ganar músculo y perder algo de grasa manteniendo el peso' },
  { id: 'cut', label: 'Perder grasa', text: 'Bajar peso poco a poco sin perder fuerza' },
  { id: 'bulk', label: 'Ganar músculo', text: 'Subir peso despacio para ganar más músculo' },
];

const fmt1 = (x: number) => x.toFixed(1).replace('.', ',');

export function Body() {
  const d = useData();
  const t = today();
  const sorted = [...d.weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const lastW = sorted[sorted.length - 1];
  const todayW = d.weights.find((w) => w.date === t);
  const [w, setW] = useState<number | null>(todayW?.kg ?? lastW?.kg ?? null);
  const [foodOpen, setFoodOpen] = useState(false);

  const trend = weightTrend(d.weights, t);
  const advice = weightAdvice(trend, d.settings.goal);

  // gráfica: pesos + media móvil 7 días (últimos 60 días)
  const from = addDays(t, -60);
  const pts = sorted.filter((x) => x.date >= from).map((x) => ({ x: x.date, y: x.kg }));
  const avgPts = pts.map((p) => {
    const win = sorted.filter((x) => x.date <= p.x && x.date >= addDays(p.x, -6));
    return { x: p.x, y: win.reduce((a, b) => a + b.kg, 0) / win.length };
  });

  const bodyKg = trend.current ?? lastW?.kg ?? 0;
  const eaten = d.protein.filter((p) => p.date === t).reduce((a, b) => a + b.grams, 0);
  const plan = proteinPlan(bodyKg, d.settings.proteinPerKg, eaten, d.settings.shakeGrams);
  const todayFoods = d.protein.filter((p) => p.date === t);

  const saveWeight = () => {
    if (!w || w < 30 || w > 250) return;
    setState((s) => ({ ...s, weights: [...s.weights.filter((x) => x.date !== t), { date: t, kg: w }] }));
  };

  const addFood = (label: string, grams: number) =>
    setState((s) => ({ ...s, protein: [...s.protein, { id: uid(), date: t, label, grams }] }));

  return (
    <div className="screen">
      <h1 className="title">Cuerpo</h1>
      <div className="subtitle">Peso y proteína</div>

      <div className="section">
        <div className="section-h">Objetivo</div>
        <div className="seg">
          {GOALS.map((g) => (
            <button key={g.id} className={d.settings.goal === g.id ? 'on' : ''} onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, goal: g.id } }))}>{g.label}</button>
          ))}
        </div>
        <p className="tiny muted" style={{ margin: '6px 4px 0' }}>{GOALS.find((g) => g.id === d.settings.goal)!.text}</p>
      </div>

      <div className="section">
        <div className="section-h">Peso de hoy</div>
        <div className="card">
          <div className="row">
            <div className="grow"><NumInput value={w} onChange={setW} placeholder="kg" /></div>
            <button className="btn primary" onClick={saveWeight}>{todayW ? 'Actualizar' : 'Guardar'}</button>
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>Pésate por la mañana, tras ir al baño y antes de desayunar. Lo ideal: 3-7 días por semana. Lo que cuenta es la media, no un día suelto.</p>
          {trend.current != null && (
            <div className="row" style={{ marginTop: 12 }}>
              <div className="stat"><div className="v">{fmt1(trend.current)}</div><div className="k">Media 7 días (kg)</div></div>
              <div className="stat"><div className="v">{trend.weeklyChange == null ? '–' : `${trend.weeklyChange > 0 ? '+' : ''}${trend.weeklyChange.toFixed(2).replace('.', ',')}`}</div><div className="k">Cambio semanal (kg)</div></div>
            </div>
          )}
        </div>
      </div>

      <div className={`sug section ${advice.tone === 'good' ? 'up' : advice.tone === 'warn' ? 'down' : 'first'}`}>
        <h3>{advice.title}</h3>
        <p className="small muted" style={{ marginTop: 4 }}>{advice.text}</p>
      </div>

      {pts.length > 1 && (
        <div className="card section">
          <div className="row between small" style={{ marginBottom: 6 }}>
            <span className="bold">Últimos 60 días</span>
            <span className="muted"><span style={{ color: 'var(--accent)' }}>━</span> media · <span>●</span> diario</span>
          </div>
          <LineChart series={[pts, avgPts]} unit="kg" />
        </div>
      )}

      <div className="section">
        <div className="section-h">Proteína de hoy</div>
        <div className="card">
          {!bodyKg ? (
            <p className="small muted">Apunta tu peso arriba y te calculo cuánta proteína necesitas al día.</p>
          ) : (
            <>
              <div className="row" style={{ gap: 16 }}>
                <Ring value={plan.eaten} max={plan.target}>
                  <div style={{ fontSize: 26, fontWeight: 800 }}>{plan.eaten}</div>
                  <div className="tiny muted">de {plan.target} g</div>
                </Ring>
                <div className="grow">
                  {plan.remaining > 0 ? (
                    <>
                      <div className="bold" style={{ fontSize: 18 }}>Te faltan {plan.remaining} g</div>
                      <div className="small muted">≈ {plan.shakes} batido{plan.shakes === 1 ? '' : 's'} de {d.settings.shakeGrams} g</div>
                    </>
                  ) : (
                    <div className="bold" style={{ fontSize: 18, color: 'var(--good)' }}>¡Objetivo cumplido! 💪</div>
                  )}
                  <div className="tiny muted" style={{ marginTop: 6 }}>
                    {fmt1(bodyKg)} kg × {String(d.settings.proteinPerKg).replace('.', ',')} g/kg = {plan.target} g/día. Repártelo en 3-4 comidas de {plan.perMeal[0]}-{plan.perMeal[1]} g.
                  </div>
                </div>
              </div>
              <div className="row" style={{ marginTop: 14 }}>
                <button className="btn primary grow" onClick={() => addFood('Batido de proteína', d.settings.shakeGrams)}>🥤 + Batido ({d.settings.shakeGrams} g)</button>
                <button className="btn" onClick={() => setFoodOpen(true)}><Icon name="plus" size={18} /> Comida</button>
              </div>
              {todayFoods.length > 0 && (
                <div className="stack" style={{ marginTop: 12, gap: 6 }}>
                  {todayFoods.map((f) => (
                    <div key={f.id} className="row between small">
                      <span>{f.label}</span>
                      <span className="row" style={{ gap: 8 }}>
                        <b>{f.grams} g</b>
                        <button className="muted" onClick={() => setState((s) => ({ ...s, protein: s.protein.filter((x) => x.id !== f.id) }))}><Icon name="x" size={16} /></button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="section">
        <div className="section-h">Calculadora de proteína</div>
        <ProteinCalc defaultKg={bodyKg || 75} />
      </div>

      {sorted.length > 0 && (
        <div className="section">
          <div className="section-h">Registros de peso</div>
          <div className="card stack" style={{ gap: 6 }}>
            {[...sorted].reverse().slice(0, 10).map((x) => (
              <div key={x.date} className="row between small">
                <span className="muted">{fmtShort(x.date)}</span>
                <span className="row" style={{ gap: 8 }}>
                  <b>{fmt1(x.kg)} kg</b>
                  <button className="muted" onClick={() => setState((s) => ({ ...s, weights: s.weights.filter((y) => y.date !== x.date) }))}><Icon name="x" size={16} /></button>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <FoodSheet open={foodOpen} onClose={() => setFoodOpen(false)} onAdd={(l, g) => { addFood(l, g); setFoodOpen(false); }} />
    </div>
  );
}

function ProteinCalc({ defaultKg }: { defaultKg: number }) {
  const d = useData();
  const [kg, setKg] = useState<number | null>(Math.round(defaultKg));
  const levels = [
    { f: 1.6, t: 'Suficiente para la mayoría' },
    { f: 2.0, t: 'Si estás perdiendo grasa' },
    { f: 2.2, t: 'Máximo útil (más no aporta)' },
  ];
  return (
    <div className="card">
      <div className="field"><label>Tu peso (kg)</label><NumInput value={kg} onChange={setKg} /></div>
      <div className="stack" style={{ marginTop: 12, gap: 8 }}>
        {levels.map((l) => {
          const on = d.settings.proteinPerKg === l.f;
          return (
            <button key={l.f} className={`row between card tap`} style={{ padding: 12, borderColor: on ? 'var(--accent)' : undefined }}
              onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, proteinPerKg: l.f } }))}>
              <span style={{ textAlign: 'left' }}>
                <b>{String(l.f).replace('.', ',')} g/kg</b>
                <div className="tiny muted">{l.t}</div>
              </span>
              <span style={{ fontSize: 20, fontWeight: 800 }}>{kg ? Math.round(kg * l.f) : '–'} g</span>
            </button>
          );
        })}
      </div>
      <p className="tiny muted" style={{ marginTop: 10 }}>Toca una opción para usarla como tu objetivo diario. Importa más el total del día que tomarla justo después de entrenar.</p>
      <div className="field" style={{ marginTop: 12 }}>
        <label>Proteína por cacito de tu batido (g) — mira la etiqueta</label>
        <NumInput value={d.settings.shakeGrams} onChange={(v) => setState((s) => ({ ...s, settings: { ...s.settings, shakeGrams: v ?? 24 } }))} />
      </div>
    </div>
  );
}

function FoodSheet({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (label: string, grams: number) => void }) {
  const [g, setG] = useState<number | null>(null);
  return (
    <Sheet open={open} onClose={onClose}>
      <h2 style={{ fontSize: 20, marginBottom: 12 }}>Añadir proteína</h2>
      <div className="stack" style={{ gap: 8 }}>
        {FOODS.map((f) => (
          <button key={f.label} className="card tap row between" style={{ padding: 12 }} onClick={() => onAdd(f.label, f.grams)}>
            <span>{f.emoji} {f.label}</span><b>{f.grams} g</b>
          </button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        <div className="grow"><NumInput value={g} onChange={setG} placeholder="Otra cantidad (g)" /></div>
        <button className="btn primary" disabled={!g} onClick={() => g && onAdd('Otro', g)}>Añadir</button>
      </div>
      <p className="tiny muted" style={{ marginTop: 10 }}>Valores aproximados. Para afinar, mira la etiqueta del producto.</p>
    </Sheet>
  );
}
