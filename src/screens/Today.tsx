import { useState } from 'react';
import { setState, uid, useData } from '../store';
import { EX_BY_ID } from '../data/exercises';
import { isRamp, nextDayId, startDeload, startSession, suggestionFor } from '../actions';
import { deloadAdvice, isDeloading } from '../logic/deload';
import { CloudPill } from '../components/Cloud';
import { useCloud } from '../cloud';
import { addDays, daysBetween, fmtDuration, fmtLong, relDay, today, weekStart } from '../logic/dates';
import { Icon, Sheet, Thumb } from '../components/ui';
import { unlockAudio } from '../sound';
import type { Day } from '../types';

export function estMinutes(day: Day) {
  const sec = day.items.reduce((t, it) => t + it.sets * (45 + it.rest) + 45, 0);
  return Math.round(sec / 60) + 8; // + calentamiento
}

const ACTS = [
  { type: 'Pádel', emoji: '🎾', minutes: 90, intensity: 2 as const },
  { type: 'Monte', emoji: '⛰️', minutes: 180, intensity: 3 as const },
  { type: 'Correr', emoji: '🏃', minutes: 40, intensity: 2 as const },
  { type: 'Bici', emoji: '🚴', minutes: 60, intensity: 2 as const },
  { type: 'Fútbol', emoji: '⚽', minutes: 90, intensity: 2 as const },
  { type: 'Otro', emoji: '✨', minutes: 60, intensity: 1 as const },
];

export function Today({ onOpenWorkout, onOpenCloud, onOpenRoutines }: { onOpenWorkout: () => void; onOpenCloud: () => void; onOpenRoutines: () => void }) {
  const d = useData();
  const cloud = useCloud();
  const deloading = isDeloading(d);
  const advice = deloadAdvice(d);
  const showDeload = advice.recommend && (!d.deloadSnooze || d.deloadSnooze < today());
  const t = today();
  const [pick, setPick] = useState<string | null>(null);
  const [actOpen, setActOpen] = useState(false);
  const dayId = pick ?? nextDayId(d);
  const day = d.days.find((x) => x.id === dayId) ?? d.days[0];
  const routineName = d.routines?.find((r) => r.id === d.activeRoutineId)?.name;
  const ramp = isRamp(d);

  const ws = weekStart(t);
  const weekSessions = d.sessions.filter((s) => s.date >= ws);
  const weekActs = d.activities.filter((a) => a.date >= ws);
  const last = [...d.sessions].sort((a, b) => b.startedAt - a.startedAt)[0];
  const lastDay = last && d.days.find((x) => x.id === last.dayId);

  const recentHard = d.activities.filter((a) => a.date >= addDays(t, -1) && a.intensity >= 2);
  const isLower = !!day && /pierna|inferior|leg/i.test(day.name + ' ' + day.focus);
  const legWarning = isLower && recentHard.length > 0;

  const go = () => {
    unlockAudio();
    if (!d.active) startSession(day.id);
    onOpenWorkout();
  };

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
            Llevas 2 semanas sin mejorar en: {advice.stalled.map((id) => EX_BY_ID[id]?.name).join(', ')}. Una semana suave (mitad de series, ~10 % menos de peso) suele desbloquearlo. Revisa también sueño y comida.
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
            {legWarning && (
              <p className="small" style={{ marginTop: 10, color: 'var(--warn)' }}>
                ⚠️ Ayer u hoy has hecho {recentHard.map((a) => a.type.toLowerCase()).join(' y ')}. Si notas las piernas cargadas, haz hoy un día de tren superior.
              </p>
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
                        {sg.weight != null ? ` · ${String(sg.weight).replace('.', ',')} kg` : ''}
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
                <button key={x.id} className={`chip ${x.id === day.id ? 'on' : ''}`} onClick={() => setPick(x.id)}>{x.name}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="section">
        <div className="section-h">Esta semana</div>
        <div className="row">
          <div className="stat"><div className="v">{weekSessions.length}<span className="muted" style={{ fontSize: 16 }}>/4</span></div><div className="k">Entrenamientos</div></div>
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
            <p className="small muted">Apunta pádel, monte… La app lo tiene en cuenta para avisarte si llegas cansado a un día de pierna.</p>
          ) : (
            <div className="stack">
              {[...d.activities].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5).map((a) => (
                <div key={a.id} className="row between">
                  <div>{ACTS.find((x) => x.type === a.type)?.emoji ?? '✨'} <b>{a.type}</b> <span className="muted small">· {a.minutes} min · {relDay(a.date)}</span></div>
                  <button className="muted" onClick={() => setState((s) => ({ ...s, activities: s.activities.filter((x) => x.id !== a.id) }))}><Icon name="x" size={18} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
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

function AddActivity({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [type, setType] = useState(ACTS[0]);
  const [minutes, setMinutes] = useState(ACTS[0].minutes);
  const [when, setWhen] = useState<'hoy' | 'ayer'>('hoy');
  const [custom, setCustom] = useState('');
  const isOther = type.type === 'Otro';
  const save = () => {
    const date = when === 'hoy' ? today() : addDays(today(), -1);
    const name = isOther && custom.trim() ? custom.trim().charAt(0).toUpperCase() + custom.trim().slice(1) : type.type;
    setState((s) => ({ ...s, activities: [...s.activities, { id: uid(), date, type: name, minutes, intensity: isOther ? 2 : type.intensity }] }));
    setCustom('');
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose}>
      <h2 style={{ fontSize: 20, marginBottom: 12 }}>Añadir actividad</h2>
      <div className="chips">
        {ACTS.map((a) => (
          <button key={a.type} className={`chip ${a.type === type.type ? 'on' : ''}`} onClick={() => { setType(a); setMinutes(a.minutes); }}>
            {a.emoji} {a.type}
          </button>
        ))}
      </div>
      {isOther && (
        <div className="field" style={{ marginTop: 14 }}>
          <label>¿Qué has hecho?</label>
          <input value={custom} placeholder="Ej.: natación, escalada, tenis…" autoFocus onChange={(e) => setCustom(e.target.value)} />
        </div>
      )}
      <div className="field" style={{ marginTop: 14 }}>
        <label>Duración (minutos)</label>
        <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(Number(e.target.value.replace(/\D/g, '')) || 0)} />
      </div>
      <div className="seg" style={{ marginTop: 14 }}>
        <button className={when === 'hoy' ? 'on' : ''} onClick={() => setWhen('hoy')}>Hoy</button>
        <button className={when === 'ayer' ? 'on' : ''} onClick={() => setWhen('ayer')}>Ayer</button>
      </div>
      <button className="btn primary big" style={{ marginTop: 16 }} onClick={save}>Guardar</button>
    </Sheet>
  );
}
