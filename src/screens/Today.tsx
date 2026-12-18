import { useState } from 'react';
import { setState, useData } from '../store';
import { EX_BY_ID } from '../data/exercises';
import { fmtLoad } from '../logic/load';
import { isRamp, nextDayId, startDeload, startSession, suggestionFor } from '../actions';
import { deloadAdvice, isDeloading } from '../logic/deload';
import { CloudPill } from '../components/Cloud';
import { useCloud } from '../cloud';
import { addDays, daysBetween, fmtDuration, fmtLong, relDay, today, weekStart } from '../logic/dates';
import { Icon, Thumb } from '../components/ui';
import { actEmoji, AddActivity, SLOTS } from '../components/AddActivity';
import { WeekView } from '../components/WeekView';
import { actLabel, adviseDay, planToday } from '../logic/planner';
import { unlockAudio } from '../sound';
import type { Activity, Day } from '../types';

export function estMinutes(day: Day) {
  const sec = day.items.reduce((t, it) => t + it.sets * (45 + it.rest) + 45, 0);
  return Math.round(sec / 60) + 8; // + calentamiento
}



export function Today({ onOpenWorkout, onOpenCloud, onOpenRoutines }: { onOpenWorkout: () => void; onOpenCloud: () => void; onOpenRoutines: () => void }) {
  const d = useData();
  const cloud = useCloud();
  const deloading = isDeloading(d);
  const deload = deloadAdvice(d);
  const showDeload = deload.recommend && (!d.deloadSnooze || d.deloadSnooze < today());
  const t = today();
  const [pick, setPick] = useState<string | null>(null);
  const [actOpen, setActOpen] = useState(false);
  const dayId = pick ?? nextDayId(d);
  const day = d.days.find((x) => x.id === dayId) ?? d.days[0];
  const routineName = d.routines?.find((r) => r.id === d.activeRoutineId)?.name;
  const ramp = isRamp(d);

  const ws = weekStart(t);
  const weekSessions = d.sessions.filter((s) => s.date >= ws);
  const weekActs = d.activities.filter((a) => a.date >= ws && a.date <= t);
  const last = [...d.sessions].sort((a, b) => b.startedAt - a.startedAt)[0];
  const lastDay = last && d.days.find((x) => x.id === last.dayId);

  // consejo según tus deportes de ayer, hoy y mañana
  const plan = planToday(d, t);
  const rotationId = plan?.dayId;
  const advice = day ? (day.id === rotationId ? plan!.advice : adviseDay(d, day.id, t)) : null;
  const alt = day && day.id === rotationId ? plan?.alt : undefined;
  const reordered = !!pick && pick !== rotationId;
  const rotationName = d.days.find((x) => x.id === rotationId)?.name;
  const trainedToday = d.sessions.filter((s) => s.date === t);

  const upcoming = d.activities.filter((a) => a.date >= t).sort((a, b) => (a.date === b.date ? slotOrder(a) - slotOrder(b) : a.date < b.date ? -1 : 1));
  const recent = d.activities.filter((a) => a.date < t).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 4);

  const startDay = (id: string) => {
    unlockAudio();
    if (!d.active) startSession(id);
    onOpenWorkout();
  };
  const go = () => startDay(day.id);

  return (
    <div className="screen">
      <h1 className="title">Hoy</h1>
      <div className="row between">
        <div className="subtitle cap">{fmtLong(t)}</div>
        <button onClick={onOpenCloud}><CloudPill /></button>
      </div>

      {cloud.status === 'off' && d.sessions.length > 0 && (
        <button className="card section tap" style={{ textAlign: 'left', width: '100%', borderColor: 'rgba(255,181,71,.4)' }} onClick={onOpenCloud}>
          <div className="bold">☁️ Activa la copia en la nube</div>
          <div className="small muted">Para no perder tus entrenamientos si cambias de móvil. Se hace una vez y en 2 minutos.</div>
        </button>
      )}

      {deloading && (
        <div className="card section" style={{ borderColor: 'rgba(111,182,255,.35)' }}>
          <div className="row"><span className="pill info">Descarga</span><span className="bold">Hasta el {fmtLong(d.deloadUntil!)}</span></div>
          <p className="small muted" style={{ marginTop: 6 }}>Mitad de series, ~10 % menos de peso y sin apretar. Estas sesiones no cuentan para subir pesos.</p>
        </div>
      )}

      {showDeload && (
        <div className="card section" style={{ borderColor: 'rgba(255,181,71,.45)' }}>
          <div className="bold">🔋 Te vendría bien una semana de descarga</div>
          <p className="small muted" style={{ marginTop: 4 }}>
            Llevas 2 semanas sin mejorar en: {deload.stalled.map((id) => EX_BY_ID[id]?.name).join(', ')}. Una semana suave (mitad de series, ~10 % menos de peso) suele desbloquearlo. Revisa también sueño y comida.
          </p>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn primary grow" onClick={startDeload}>Empezar descarga</button>
            <button className="btn grow" onClick={() => setState((s) => ({ ...s, deloadSnooze: addDays(today(), 7) }))}>Ahora no</button>
          </div>
        </div>
      )}

      {d.active && (
        <button className="card hero tap section" style={{ width: '100%', textAlign: 'left' }} onClick={onOpenWorkout}>
          <div className="row between">
            <div>
              <div className="pill accent">En curso</div>
              <div className="bold" style={{ fontSize: 20, marginTop: 6 }}>{d.active.dayName ?? d.days.find((x) => x.id === d.active!.dayId)?.name}</div>
              <div className="small muted">Empezado a las {new Date(d.active.startedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
            <Icon name="next" size={28} />
          </div>
        </button>
      )}

      {ramp && (
        <div className="card section" style={{ borderColor: 'rgba(111,182,255,.35)' }}>
          <div className="row"><span className="pill info">Reenganche</span><span className="bold">Primeras {d.settings.rampWeeks} semanas</span></div>
          <p className="small muted" style={{ marginTop: 6 }}>Máximo 2 series por ejercicio y deja 2-3 repeticiones en reserva. Prioridad: técnica y encontrar tus pesos.</p>
        </div>
      )}

      {!d.active && (!day || day.items.length === 0) && (
        <button className="card section tap" style={{ width: '100%', textAlign: 'left' }} onClick={onOpenRoutines}>
          <div className="bold">Tu rutina no tiene ejercicios{day ? ` en ${day.name}` : ''}</div>
          <div className="small muted">Añádelos en Más → Mis rutinas.</div>
        </button>
      )}

      {!d.active && day && day.items.length > 0 && (
        <div className="section">
          <div className="section-h">Te toca{routineName ? ` · ${routineName}` : ''}</div>
          <div className="card hero">
            <div className="row between">
              <div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>{day.name}</div>
                <div className="muted">{day.focus}</div>
              </div>
              <span className="pill">~{estMinutes(day)} min</span>
            </div>
            {trainedToday.length > 0 && (
              <p className="small" style={{ marginTop: 8, color: 'var(--good)' }}>✓ Hoy ya has entrenado ({trainedToday.map((x) => x.dayName).join(', ')}). Esto es lo siguiente.</p>
            )}
            {advice && advice.level !== 'ok' && (
              <div className={`plan-card ${advice.level}`}>
                <div className="bold small">{advice.level === 'avoid' ? '⛔ Hoy no te conviene' : '⚠️ Ojo hoy'}</div>
                {advice.reasons.map((r, k) => <p key={k} className="small" style={{ marginTop: 4 }}>{r}</p>)}
                {alt && (
                  <button className="btn primary full" style={{ marginTop: 10 }} onClick={() => setPick(alt.dayId)}>
                    <Icon name="swap" size={18} /> Hacer {d.days.find((x) => x.id === alt.dayId)?.name} hoy
                  </button>
                )}
                {alt && <p className="tiny muted" style={{ marginTop: 6 }}>{day.name} no se pierde: te tocará en cuanto puedas.</p>}
                {advice.tip && <p className="tiny muted" style={{ marginTop: 6 }}>💡 {advice.tip}</p>}
              </div>
            )}
            {advice && advice.level === 'ok' && (advice.good || advice.tip) && (
              <div className="plan-card good">
                <p className="small">{advice.good ? `✅ ${advice.good}` : `💡 ${advice.tip}`}</p>
              </div>
            )}
            {reordered && (
              <div className="plan-card">
                <p className="small">🔀 Has cambiado el orden: {rotationName} queda pendiente para el siguiente entrenamiento.</p>
                <button className="btn sm" style={{ marginTop: 8 }} onClick={() => setPick(null)}>Volver a {rotationName}</button>
              </div>
            )}
            <div className="stack" style={{ marginTop: 12 }}>
              {day.items.map((it) => {
                const ex = EX_BY_ID[it.exId];
                const sg = suggestionFor(d, it);
                return (
                  <div className="ex-row" key={it.exId}>
                    <Thumb ex={ex} />
                    <div className="grow">
                      <div className="ex-name">{ex.name}</div>
                      <div className="small muted">
                        {sg.sets} × {it.min === it.max ? it.min : `${it.min}-${it.max}`}{ex.mode === 'time' ? ' s' : ''}{ex.perSide ? ' por lado' : ''}
                        {sg.weight != null ? ` · ${fmtLoad(ex, sg.weight)}` : ''}
                      </div>
                    </div>
                    {sg.kind === 'up' && <span className="pill good">↑</span>}
                    {sg.kind === 'down' && <span className="pill warn">↓</span>}
                  </div>
                );
              })}
            </div>
            <button className="btn primary big" style={{ marginTop: 16 }} onClick={go}>
              <Icon name="play" /> Empezar entrenamiento
            </button>
            <div className="chips" style={{ marginTop: 12, justifyContent: 'center' }}>
              {d.days.map((x) => (
                <button key={x.id} className={`chip ${x.id === day.id ? 'on' : ''}`} onClick={() => setPick(x.id === rotationId ? null : x.id)}>{x.name}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="section">
        <div className="section-h">Esta semana</div>
        <div className="row">
          <div className="stat"><div className="v">{weekSessions.length}<span className="muted" style={{ fontSize: 16 }}>/{d.settings.gymDaysPerWeek}</span></div><div className="k">Entrenamientos</div></div>
          <div className="stat"><div className="v">{weekActs.length}</div><div className="k">Deportes</div></div>
          <div className="stat"><div className="v">{last ? daysBetween(last.date, t) : '–'}</div><div className="k">Días desde el último</div></div>
        </div>
      </div>

      <div className="section">
        <div className="row between" style={{ margin: '0 4px 8px' }}>
          <div className="section-h" style={{ margin: 0 }}>Deportes y actividad</div>
          <button className="btn sm" onClick={() => setActOpen(true)}><Icon name="plus" size={16} /> Añadir</button>
        </div>
        <div className="card">
          {d.activities.length === 0 ? (
            <p className="small muted">Apunta el pádel, el monte… lo que ya has hecho o lo que vas a hacer (mañana, el sábado…). La app lo tiene en cuenta para decirte qué te conviene entrenar.</p>
          ) : (
            <div className="stack">
              {upcoming.length > 0 && <div className="tiny muted bold">PRÓXIMOS</div>}
              {upcoming.map((a) => <ActRow key={a.id} a={a} />)}
              {recent.length > 0 && <div className="tiny muted bold" style={{ marginTop: upcoming.length ? 6 : 0 }}>ÚLTIMOS</div>}
              {recent.map((a) => <ActRow key={a.id} a={a} />)}
            </div>
          )}
        </div>
      </div>

      <div className="section">
        <div className="section-h">Tu semana</div>
        <WeekView onStartDay={startDay} />
      </div>

      {last && (
        <div className="section">
          <div className="section-h">Último entrenamiento</div>
          <div className="card">
            <div className="row between">
              <div className="bold">{last.dayName ?? lastDay?.name ?? 'Entrenamiento'}</div>
              <div className="small muted">{relDay(last.date)}{last.endedAt ? ` · ${fmtDuration(last.endedAt - last.startedAt)}` : ''}</div>
            </div>
            <div className="small muted" style={{ marginTop: 4 }}>
              {last.entries.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)} series hechas
            </div>
          </div>
        </div>
      )}

      <AddActivity open={actOpen} onClose={() => setActOpen(false)} />
    </div>
  );
}


const slotOrder = (a: Activity) => (a.slot === 'morning' ? 0 : a.slot === 'afternoon' ? 1 : a.slot === 'evening' ? 2 : 1);

function ActRow({ a }: { a: Activity }) {
  const slot = SLOTS.find((x) => x.id === a.slot)?.label.toLowerCase();
  return (
    <div className="row between">
      <div>
        {actEmoji(a.type)} <b>{a.type}</b>{a.match && <span className="pill warn" style={{ marginLeft: 6 }}>Partido</span>}
        <span className="muted small"> · {relDay(a.date)}{slot ? ` por la ${slot === 'noche' ? 'noche' : slot}` : ''} · {a.minutes} min</span>
      </div>
      <button className="muted" aria-label={`Borrar ${actLabel(a)}`} onClick={() => setState((s) => ({ ...s, activities: s.activities.filter((x) => x.id !== a.id) }))}><Icon name="x" size={18} /></button>
    </div>
  );
}
