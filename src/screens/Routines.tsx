import { useState } from 'react';
import { useData } from '../store';
import { EX_BY_ID } from '../data/exercises';
import { ALTERNATIVES } from '../data/alternatives';
import { TEMPLATES } from '../data/templates';
import { DEFAULT_DAYS } from '../data/plan';
import { activateRoutine, createRoutine, deleteRoutine, emptyDays, renameRoutine, updateRoutineDays } from '../actions';
import { Icon, Sheet, Thumb } from '../components/ui';
import { ExerciseList } from '../components/ExerciseList';
import type { Day, PlanItem } from '../types';

export function Routines({ onBack, toast }: { onBack: () => void; toast: (t: string) => void }) {
  const d = useData();
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const routines = d.routines ?? [];

  if (editing && routines.some((r) => r.id === editing)) return <RoutineEditor routineId={editing} onBack={() => setEditing(null)} />;

  return (
    <div className="screen">
      <button className="btn sm" onClick={onBack}><Icon name="back" size={16} /> Volver</button>
      <h1 className="title" style={{ marginTop: 12 }}>Mis rutinas</h1>
      <div className="subtitle">La activa es la que te propone la pantalla Hoy</div>

      <div className="stack section">
        {routines.map((r) => {
          const active = r.id === d.activeRoutineId;
          const nEx = r.days.reduce((n, x) => n + x.items.length, 0);
          return (
            <div key={r.id} className="card" style={active ? { borderColor: 'var(--accent)' } : undefined}>
              <div className="row between">
                <div className="grow">
                  <div className="bold" style={{ fontSize: 18 }}>{r.name}</div>
                  <div className="small muted">{r.days.length} día{r.days.length === 1 ? '' : 's'} · {nEx} ejercicios</div>
                  <div className="tiny muted" style={{ marginTop: 2 }}>{r.days.map((x) => x.name).join(' → ')}</div>
                </div>
                {active && <span className="pill accent">Activa</span>}
              </div>
              <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
                {!active && (
                  <button className="btn sm primary" disabled={!!d.active} onClick={() => { activateRoutine(r.id); toast(`Ahora usas "${r.name}"`); }}>Usar esta</button>
                )}
                <button className="btn sm" onClick={() => setEditing(r.id)}><Icon name="edit" size={16} /> Editar</button>
                <button className="btn sm" onClick={() => { createRoutine(`${r.name} (copia)`, r.days); toast('Rutina duplicada'); }}>Duplicar</button>
                {!active && (
                  <button className="btn sm danger" onClick={() => confirm(`¿Borrar "${r.name}"? Tus entrenamientos guardados no se borran.`) && deleteRoutine(r.id)}><Icon name="trash" size={16} /></button>
                )}
              </div>
              {active && d.active && <p className="tiny muted" style={{ marginTop: 6 }}>Termina el entrenamiento en curso para cambiar de rutina.</p>}
            </div>
          );
        })}
        <button className="btn primary big" onClick={() => setCreating(true)}><Icon name="plus" /> Nueva rutina</button>
        <p className="tiny muted center">Tu historial va por ejercicio: si cambias de rutina, la app recuerda los pesos de los ejercicios que repitas.</p>
      </div>

      <NewRoutine open={creating} onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); setEditing(id); }} />
    </div>
  );
}

function NewRoutine({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [mode, setMode] = useState<'menu' | 'blank'>('menu');
  const [name, setName] = useState('');
  const [n, setN] = useState(3);
  const close = () => { setMode('menu'); setName(''); onClose(); };
  return (
    <Sheet open={open} onClose={close}>
      {mode === 'menu' ? (
        <>
          <h2 style={{ fontSize: 22 }}>Nueva rutina</h2>
          <button className="card tap row between" style={{ width: '100%', textAlign: 'left', marginTop: 14 }} onClick={() => setMode('blank')}>
            <span><b>Crear desde cero</b><div className="small muted">Eliges los días y los ejercicios</div></span><Icon name="next" />
          </button>
          <div className="section-h" style={{ marginTop: 16 }}>O empieza con una plantilla</div>
          <div className="stack" style={{ gap: 8 }}>
            {TEMPLATES.map((t) => (
              <button key={t.id} className="card tap" style={{ textAlign: 'left' }} onClick={() => { const id = createRoutine(t.name, t.days); close(); onCreated(id); }}>
                <div className="row between"><b>{t.name}</b><span className="pill">{t.perWeek}</span></div>
                <div className="small muted" style={{ marginTop: 4 }}>{t.description}</div>
                <div className="tiny muted" style={{ marginTop: 4 }}>{t.level} · {t.days.map((x) => x.name).join(' → ')}</div>
              </button>
            ))}
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>Se crea una copia: puedes cambiar lo que quieras después.</p>
          <button className="btn ghost full muted small" style={{ marginTop: 6 }} onClick={() => { const id = createRoutine('Mi rutina', DEFAULT_DAYS); close(); onCreated(id); }}>Recuperar mi rutina de pádel y monte</button>
        </>
      ) : (
        <>
          <h2 style={{ fontSize: 22 }}>Crear desde cero</h2>
          <div className="field" style={{ marginTop: 14 }}><label>Nombre</label><input value={name} placeholder="Ej.: Verano, Pretemporada…" onChange={(e) => setName(e.target.value)} /></div>
          <div className="field" style={{ marginTop: 14 }}>
            <label>¿Cuántos días distintos tiene?</label>
            <div className="seg">{[1, 2, 3, 4, 5, 6].map((k) => <button key={k} className={n === k ? 'on' : ''} onClick={() => setN(k)}>{k}</button>)}</div>
            <p className="tiny muted" style={{ marginTop: 6 }}>Los días se hacen en orden y vuelven a empezar. Ej.: 2 días (A y B) alternados 3 veces por semana.</p>
          </div>
          <button className="btn primary big" style={{ marginTop: 16 }} onClick={() => { const id = createRoutine(name.trim() || 'Nueva rutina', emptyDays(n)); close(); onCreated(id); }}>Crear y añadir ejercicios</button>
          <button className="btn ghost full" style={{ marginTop: 6 }} onClick={() => setMode('menu')}>Atrás</button>
        </>
      )}
    </Sheet>
  );
}

function RoutineEditor({ routineId, onBack }: { routineId: string; onBack: () => void }) {
  const d = useData();
  const routine = d.routines!.find((r) => r.id === routineId)!;
  const [dayIdx, setDayIdx] = useState(0);
  const [pickFor, setPickFor] = useState<number | 'new' | null>(null);
  const day: Day | undefined = routine.days[Math.min(dayIdx, routine.days.length - 1)];
  const di = Math.min(dayIdx, routine.days.length - 1);

  const updDays = (fn: (days: Day[]) => Day[]) => updateRoutineDays(routineId, fn);
  const updDay = (p: Partial<Day>) => updDays((ds) => ds.map((x, k) => (k === di ? { ...x, ...p } : x)));
  const updItems = (fn: (items: PlanItem[]) => PlanItem[]) => updDays((ds) => ds.map((x, k) => (k === di ? { ...x, items: fn(x.items) } : x)));
  const updItem = (k: number, p: Partial<PlanItem>) => updItems((its) => its.map((it, j) => (j === k ? { ...it, ...p } : it)));
  const move = (k: number, dir: -1 | 1) => updItems((its) => {
    const a = [...its]; const j = k + dir;
    if (j < 0 || j >= a.length) return a;
    [a[k], a[j]] = [a[j], a[k]]; return a;
  });

  return (
    <div className="screen">
      <button className="btn sm" onClick={onBack}><Icon name="back" size={16} /> Mis rutinas</button>
      <input className="title" style={{ marginTop: 12, background: 'transparent', border: 0, padding: 0, fontSize: 28, fontWeight: 800 }} value={routine.name} onChange={(e) => renameRoutine(routineId, e.target.value)} />
      <div className="subtitle">Toca el nombre para cambiarlo · orden: {routine.days.map((x) => x.name).join(' → ')}</div>

      <div className="chips section">
        {routine.days.map((x, k) => <button key={x.id} className={`chip ${k === di ? 'on' : ''}`} onClick={() => setDayIdx(k)}>{x.name || `Día ${k + 1}`}</button>)}
        <button className="chip" onClick={() => { updDays((ds) => [...ds, { id: `${routineId}-${Date.now().toString(36)}`, name: `Día ${ds.length + 1}`, focus: '', items: [] }]); setDayIdx(routine.days.length); }}>+ Día</button>
      </div>

      {day && (
        <div className="card section stack">
          <div className="row">
            <div className="grow field"><label>Nombre del día</label><input value={day.name} onChange={(e) => updDay({ name: e.target.value })} /></div>
            <div className="grow field"><label>Enfoque (opcional)</label><input value={day.focus} placeholder="Ej.: piernas" onChange={(e) => updDay({ focus: e.target.value })} /></div>
          </div>
          <div className="row">
            <button className="btn sm" disabled={di === 0} onClick={() => { updDays((ds) => { const a = [...ds]; [a[di - 1], a[di]] = [a[di], a[di - 1]]; return a; }); setDayIdx(di - 1); }}><Icon name="back" size={16} /> Antes</button>
            <button className="btn sm" disabled={di === routine.days.length - 1} onClick={() => { updDays((ds) => { const a = [...ds]; [a[di + 1], a[di]] = [a[di], a[di + 1]]; return a; }); setDayIdx(di + 1); }}>Después <Icon name="next" size={16} /></button>
            <div className="grow" />
            <button className="btn sm danger" disabled={routine.days.length <= 1} onClick={() => { if (confirm(`¿Quitar el día "${day.name}"?`)) { updDays((ds) => ds.filter((_, k) => k !== di)); setDayIdx(Math.max(0, di - 1)); } }}><Icon name="trash" size={16} /> Día</button>
          </div>
        </div>
      )}

      <div className="stack section">
        {day?.items.length === 0 && <p className="muted center small">Este día aún no tiene ejercicios.</p>}
        {day?.items.map((it, k) => {
          const ex = EX_BY_ID[it.exId];
          if (!ex) return null;
          return (
            <div key={it.exId + k} className="card">
              <div className="ex-row">
                <Thumb ex={ex} />
                <div className="grow"><div className="ex-name">{ex.name}</div><div className="tiny muted">{ex.mode === 'time' ? 'segundos' : ex.mode === 'power' ? 'potencia' : 'repeticiones'}{ex.perSide ? ' · por lado' : ''}</div></div>
                <div className="row" style={{ gap: 4 }}>
                  <button className="icon-btn" onClick={() => move(k, -1)}><Icon name="up" size={18} /></button>
                  <button className="icon-btn" onClick={() => move(k, 1)}><Icon name="down" size={18} /></button>
                </div>
              </div>
              <div className="row" style={{ marginTop: 10, gap: 6 }}>
                <Mini label="Series" v={it.sets} onChange={(v) => updItem(k, { sets: Math.max(1, v) })} />
                <Mini label={ex.mode === 'time' ? 'Seg mín' : 'Reps mín'} v={it.min} onChange={(v) => updItem(k, { min: v })} />
                <Mini label={ex.mode === 'time' ? 'Seg máx' : 'Reps máx'} v={it.max} onChange={(v) => updItem(k, { max: v })} />
                <Mini label="Desc. (s)" v={it.rest} onChange={(v) => updItem(k, { rest: v })} />
              </div>
              <div className="row" style={{ marginTop: 10 }}>
                <button className="btn sm" onClick={() => setPickFor(k)}><Icon name="swap" size={16} /> Cambiar</button>
                <button className="btn sm danger" onClick={() => confirm(`¿Quitar ${ex.name}?`) && updItems((its) => its.filter((_, j) => j !== k))}><Icon name="trash" size={16} /> Quitar</button>
              </div>
            </div>
          );
        })}
        {day && <button className="btn full" onClick={() => setPickFor('new')}><Icon name="plus" size={18} /> Añadir ejercicio</button>}
        {routineId === 'mine' && (
          <button className="btn ghost full muted" onClick={() => confirm('¿Volver a la versión original de esta rutina? Tus entrenamientos guardados no se borran.') && updDays(() => structuredClone(DEFAULT_DAYS))}>
            Restaurar rutina original
          </button>
        )}
      </div>

      <Sheet open={pickFor !== null} onClose={() => setPickFor(null)}>
        <h2 style={{ fontSize: 20, marginBottom: 4 }}>{typeof pickFor === 'number' ? `Cambiar ${EX_BY_ID[day?.items[pickFor]?.exId ?? '']?.name ?? ''}` : 'Añadir ejercicio'}</h2>
        <ExerciseList compact recommended={typeof pickFor === 'number' ? ALTERNATIVES[day?.items[pickFor]?.exId ?? ''] : undefined} onPick={(ex) => {
          if (pickFor === 'new') updItems((its) => [...its, { exId: ex.id, sets: 3, min: ex.mode === 'time' ? 30 : ex.mode === 'power' ? 5 : 8, max: ex.mode === 'time' ? 45 : ex.mode === 'power' ? 5 : 12, rest: ex.mode === 'reps' ? 120 : 60 }]);
          else if (typeof pickFor === 'number') updItem(pickFor, { exId: ex.id });
          setPickFor(null);
        }} />
      </Sheet>
    </div>
  );
}

function Mini({ label, v, onChange }: { label: string; v: number; onChange: (v: number) => void }) {
  return (
    <div className="grow">
      <div className="tiny muted center">{label}</div>
      <input inputMode="numeric" style={{ textAlign: 'center', padding: '8px 4px', fontWeight: 700 }} value={v} onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '')) || 0)} />
    </div>
  );
}
