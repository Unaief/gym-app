import { useEffect, useRef, useState } from 'react';
import { DEFAULT_DATA, getState, replaceAll, setState, useData } from '../store';
import { EXERCISES, EX_BY_ID } from '../data/exercises';
import { GROUPS } from '../data/extra';
import { ALTERNATIVES } from '../data/alternatives';
import { Stopwatch, Countdown, PlateCalc } from './Tools';
import { CloudPanel, CloudPill } from '../components/Cloud';
import { isDeloading } from '../logic/deload';
import { startDeload, stopDeload } from '../actions';
import { fmtShort } from '../logic/dates';
import { forceUpdate } from '../updater';
import type { Exercise } from '../types';
import { DEFAULT_DAYS } from '../data/plan';
import { today } from '../logic/dates';
import { Icon, Sheet, Thumb } from '../components/ui';
import { ExerciseInfo } from '../components/ExerciseInfo';
import type { AppData, PlanItem } from '../types';

export function More({ toast, initialView, onViewUsed }: { toast: (t: string) => void; initialView?: 'cloud' | null; onViewUsed?: () => void }) {
  const d = useData();
  const [view, setView] = useState<'menu' | 'routine' | 'catalog' | 'tools' | 'plates' | 'cloud'>(initialView ?? 'menu');
  useEffect(() => { if (initialView) onViewUsed?.(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [exOpen, setExOpen] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const S = d.settings;
  const set = (patch: Partial<typeof S>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

  if (view === 'routine') return <RoutineEditor onBack={() => setView('menu')} />;
  const Back = () => <button className="btn sm" onClick={() => setView('menu')}><Icon name="back" size={16} /> Volver</button>;
  if (view === 'tools')
    return (
      <div className="screen">
        <Back />
        <h1 className="title" style={{ marginTop: 12 }}>Cronómetro</h1>
        <div className="section-h section">Cronómetro</div>
        <Stopwatch />
        <div className="section-h section">Temporizador</div>
        <Countdown />
      </div>
    );
  if (view === 'plates')
    return (
      <div className="screen">
        <Back />
        <h1 className="title" style={{ marginTop: 12 }}>Calculadora de discos</h1>
        <div className="subtitle">Qué discos poner en cada lado de la barra</div>
        <div className="section"><PlateCalc /></div>
      </div>
    );
  if (view === 'cloud')
    return (
      <div className="screen">
        <Back />
        <h1 className="title" style={{ marginTop: 12 }}>Copia en la nube</h1>
        <div className="section"><CloudPanel toast={toast} /></div>
      </div>
    );
  if (view === 'catalog')
    return (
      <div className="screen">
        <button className="btn sm" onClick={() => setView('menu')}><Icon name="back" size={16} /> Volver</button>
        <h1 className="title" style={{ marginTop: 12 }}>Ejercicios</h1>
        <div className="subtitle">{EXERCISES.length} ejercicios · toca uno para ver cómo se hace</div>
        <ExerciseList onPick={(ex) => setExOpen(ex.id)} />
        <ExSettingsSheet exId={exOpen} onClose={() => setExOpen(null)} />
      </div>
    );

  const exportJSON = async () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const name = `gym-app-copia-${today()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Copia de seguridad Gym App' }); return; } catch { /* cancelado */ }
    }
    download(blob, name);
  };

  const exportCSV = () => {
    const rows = [['fecha', 'dia', 'ejercicio', 'serie', 'peso_kg', 'reps_o_segundos', 'nota']];
    for (const s of getState().sessions) {
      const day = getState().days.find((x) => x.id === s.dayId)?.name ?? s.dayId;
      for (const e of s.entries) e.sets.filter((x) => x.done).forEach((x, j) =>
        rows.push([s.date, day, EX_BY_ID[e.exId]?.name ?? e.exId, String(j + 1), x.weight == null ? '' : String(x.weight).replace('.', ','), String(x.reps ?? ''), e.note ?? '']));
    }
    const csv = '﻿' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n');
    download(new Blob([csv], { type: 'text/csv' }), `gym-app-series-${today()}.csv`);
  };

  const importJSON = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as AppData;
      if (!data || !Array.isArray(data.sessions) || !Array.isArray(data.days)) throw new Error();
      if (confirm(`¿Restaurar la copia? Tiene ${data.sessions.length} entrenamientos y sustituirá los datos actuales.`)) {
        replaceAll(data);
        toast('Copia restaurada');
      }
    } catch {
      alert('Ese archivo no es una copia válida de Gym App.');
    }
  };

  return (
    <div className="screen">
      <h1 className="title">Más</h1>

      <div className="section stack">
        <button className="card tap row between" onClick={() => setView('routine')}>
          <span className="row"><Icon name="edit" /> <span><b>Mi rutina</b><div className="small muted">Cambiar ejercicios, series y reps</div></span></span><Icon name="next" />
        </button>
        <button className="card tap row between" onClick={() => setView('catalog')}>
          <span className="row"><Icon name="dumbbell" /> <span><b>Ejercicios</b><div className="small muted">Fotos, técnica y ajustes de cada uno</div></span></span><Icon name="next" />
        </button>
        <button className="card tap row between" onClick={() => setView('tools')}>
          <span className="row"><Icon name="timer" /> <span><b>Cronómetro y temporizador</b><div className="small muted">Para cualquier cosa, sin salir de la app</div></span></span><Icon name="next" />
        </button>
        <button className="card tap row between" onClick={() => setView('plates')}>
          <span className="row"><Icon name="swap" /> <span><b>Calculadora de discos</b><div className="small muted">Qué discos poner en la barra</div></span></span><Icon name="next" />
        </button>
        <button className="card tap row between" onClick={() => setView('cloud')}>
          <span className="row"><Icon name="up" /> <span><b>Copia en la nube</b><div className="small"><CloudPill /></div></span></span><Icon name="next" />
        </button>
      </div>

      <div className="section">
        <div className="section-h">Ajustes</div>
        <div className="card stack">
          <Toggle label="Sonidos (descanso y cronómetro)" on={S.sound} onChange={(v) => set({ sound: v })} />
          <Toggle label="Mantener la pantalla encendida al entrenar" on={S.wakeLock} onChange={(v) => set({ wakeLock: v })} />
          <div className="row between">
            <span>Aviso antes de acabar el descanso</span>
            <div className="seg" style={{ width: 190 }}>
              {[0, 5, 10, 15, 20].map((n) => <button key={n} className={S.restWarn === n ? 'on' : ''} onClick={() => set({ restWarn: n })}>{n ? `${n}s` : 'No'}</button>)}
            </div>
          </div>
          <div className="row between">
            <span>Semana de descarga</span>
            {isDeloading(d)
              ? <button className="btn sm" onClick={stopDeload}>Terminar (hasta {fmtShort(d.deloadUntil!)})</button>
              : <button className="btn sm" onClick={() => confirm('¿Empezar una semana de descarga? Durante 7 días: mitad de series y ~10 % menos de peso.') && startDeload()}>Empezar ahora</button>}
          </div>
          <div className="row between">
            <span>Semanas de reenganche</span>
            <div className="seg" style={{ width: 150 }}>
              {[0, 1, 2, 3].map((n) => <button key={n} className={S.rampWeeks === n ? 'on' : ''} onClick={() => set({ rampWeeks: n })}>{n}</button>)}
            </div>
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section-h">Copia manual (archivo)</div>
        <div className="card stack">
          <p className="small muted">Además de la copia en la nube, puedes guardar un archivo en Archivos o iCloud.</p>
          <button className="btn full" onClick={exportJSON}><Icon name="down" size={18} /> Exportar copia (.json)</button>
          <button className="btn full" onClick={() => fileRef.current?.click()}><Icon name="up" size={18} /> Restaurar copia</button>
          <button className="btn full" onClick={exportCSV}>Exportar series a Excel (.csv)</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importJSON(e.target.files[0])} />
        </div>
      </div>

      <div className="section">
        <div className="section-h">Instalar en el iPhone</div>
        <div className="card">
          <ol className="list-steps small">
            <li>Abre esta página en <b>Safari</b>.</li>
            <li>Pulsa el botón <b>Compartir</b> (cuadrado con flecha).</li>
            <li>Elige <b>Añadir a pantalla de inicio</b>.</li>
            <li>Ábrela siempre desde el icono: va a pantalla completa y funciona sin internet.</li>
          </ol>
        </div>
      </div>

      <div className="section">
        <button className="btn danger full" onClick={() => { if (confirm('¿Borrar TODOS los datos? No se puede deshacer.') && confirm('¿Seguro? Haz antes una copia si la quieres.')) { replaceAll(structuredClone(DEFAULT_DATA)); toast('Datos borrados'); } }}>
          <Icon name="trash" size={18} /> Borrar todos los datos
        </button>
        <p className="tiny muted center" style={{ marginTop: 14 }}>
          Fotos de ejercicios: Free Exercise DB (dominio público).<br />Gym App · versión del {__BUILD__}
        </p>
        <button className="btn ghost full muted" onClick={forceUpdate}>Buscar actualización</button>
      </div>
    </div>
  );
}

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="row between" style={{ width: '100%', textAlign: 'left' }} onClick={() => onChange(!on)}>
      <span>{label}</span>
      <span style={{ width: 50, height: 30, borderRadius: 20, background: on ? 'var(--accent)' : 'var(--line)', position: 'relative', flexShrink: 0, transition: '.2s' }}>
        <span style={{ position: 'absolute', top: 3, left: on ? 23 : 3, width: 24, height: 24, borderRadius: 12, background: on ? 'var(--accent-ink)' : '#fff', transition: '.2s' }} />
      </span>
    </button>
  );
}

function ExSettingsSheet({ exId, onClose }: { exId: string | null; onClose: () => void }) {
  const d = useData();
  if (!exId) return null;
  const ex = EX_BY_ID[exId];
  const cfg = d.exSettings[exId] ?? {};
  const upd = (p: object) => setState((s) => ({ ...s, exSettings: { ...s.exSettings, [exId]: { ...cfg, ...p } } }));
  return (
    <Sheet open onClose={onClose}>
      <h2 style={{ fontSize: 20, marginBottom: 12 }}>{ex.name}</h2>
      <ExerciseInfo ex={ex} openSteps />
      {ex.mode === 'reps' && (
        <div className="card section stack">
          <div className="bold">Ajustes del ejercicio</div>
          <div className="row between">
            <span className="small">Subida de peso cada vez</span>
            <div className="chips">
              {[1, 1.25, 2, 2.5, 5, 10].map((v) => (
                <button key={v} className={`chip ${(cfg.increment ?? ex.increment) === v ? 'on' : ''}`} style={{ padding: '6px 9px' }} onClick={() => upd({ increment: v })}>{String(v).replace('.', ',')}</button>
              ))}
            </div>
          </div>
          {ex.bodyweight && <Toggle label="Uso máquina asistida (el peso es ayuda)" on={!!cfg.assisted} onChange={(v) => upd({ assisted: v })} />}
          <div className="field">
            <label>Mis ajustes de máquina</label>
            <input value={cfg.note ?? ''} placeholder="Ej.: asiento 5" onChange={(e) => upd({ note: e.target.value })} />
          </div>
        </div>
      )}
    </Sheet>
  );
}

function RoutineEditor({ onBack }: { onBack: () => void }) {
  const d = useData();
  const [dayIdx, setDayIdx] = useState(0);
  const [pickFor, setPickFor] = useState<number | 'new' | null>(null);
  const day = d.days[dayIdx];

  const updItems = (fn: (items: PlanItem[]) => PlanItem[]) =>
    setState((s) => ({ ...s, days: s.days.map((x, k) => (k === dayIdx ? { ...x, items: fn(x.items) } : x)) }));
  const updItem = (k: number, p: Partial<PlanItem>) => updItems((its) => its.map((it, j) => (j === k ? { ...it, ...p } : it)));
  const move = (k: number, dir: -1 | 1) => updItems((its) => {
    const a = [...its]; const j = k + dir;
    if (j < 0 || j >= a.length) return a;
    [a[k], a[j]] = [a[j], a[k]]; return a;
  });

  return (
    <div className="screen">
      <button className="btn sm" onClick={onBack}><Icon name="back" size={16} /> Volver</button>
      <h1 className="title" style={{ marginTop: 12 }}>Mi rutina</h1>
      <div className="subtitle">Se hace en orden: {d.days.map((x) => x.name).join(' → ')}</div>

      <div className="chips section">
        {d.days.map((x, k) => <button key={x.id} className={`chip ${k === dayIdx ? 'on' : ''}`} onClick={() => setDayIdx(k)}>{x.name}</button>)}
      </div>

      <div className="stack section">
        {day.items.map((it, k) => {
          const ex = EX_BY_ID[it.exId];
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
        <button className="btn full" onClick={() => setPickFor('new')}><Icon name="plus" size={18} /> Añadir ejercicio</button>
        <button className="btn ghost full muted" onClick={() => confirm('¿Volver a la rutina original? Tus entrenamientos guardados no se borran.') && setState((s) => ({ ...s, days: structuredClone(DEFAULT_DAYS) }))}>
          Restaurar rutina original
        </button>
      </div>

      <Sheet open={pickFor !== null} onClose={() => setPickFor(null)}>
        <h2 style={{ fontSize: 20, marginBottom: 4 }}>{typeof pickFor === 'number' ? `Cambiar ${EX_BY_ID[day.items[pickFor]?.exId]?.name ?? ''}` : 'Añadir ejercicio'}</h2>
        <ExerciseList compact recommended={typeof pickFor === 'number' ? ALTERNATIVES[day.items[pickFor]?.exId] : undefined} onPick={(ex) => {
          if (pickFor === 'new') updItems((its) => [...its, { exId: ex.id, sets: 2, min: ex.mode === 'time' ? 30 : ex.mode === 'power' ? 5 : 8, max: ex.mode === 'time' ? 45 : ex.mode === 'power' ? 5 : 12, rest: 90 }]);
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

function ExerciseList({ onPick, compact = false, recommended }: { onPick: (ex: Exercise) => void; compact?: boolean; recommended?: { id: string; why: string }[] }) {
  const [q, setQ] = useState('');
  const [g, setG] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  if (recommended && !all) {
    return (
      <div>
        <p className="small muted" style={{ marginBottom: 12 }}>Alternativas que trabajan lo mismo y son igual de buenas:</p>
        <div className="stack" style={{ gap: 8 }}>
          {recommended.filter((r) => EX_BY_ID[r.id]).map((r) => {
            const ex = EX_BY_ID[r.id];
            return (
              <button key={r.id} className="card tap" style={{ textAlign: 'left', padding: 12 }} onClick={() => onPick(ex)}>
                <div className="ex-row"><Thumb ex={ex} /><div className="grow"><div className="ex-name">{ex.name}</div><div className="small" style={{ color: 'var(--accent)' }}>{r.why}</div></div></div>
              </button>
            );
          })}
        </div>
        <button className="btn ghost full muted" style={{ marginTop: 10 }} onClick={() => setAll(true)}>Ver todos los ejercicios</button>
      </div>
    );
  }
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const list = EXERCISES.filter((ex) => (!g || ex.group === g) && (!q || norm(ex.name + ' ' + ex.muscles.join(' ') + ' ' + ex.equipment).includes(norm(q))));
  return (
    <div>
      <input className="search" placeholder="Buscar (ej.: pecho, polea, glúteo…)" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips" style={{ marginTop: 10 }}>
        <button className={`chip ${!g ? 'on' : ''}`} onClick={() => setG(null)}>Todos</button>
        {GROUPS.map((x) => <button key={x} className={`chip ${g === x ? 'on' : ''}`} onClick={() => setG(g === x ? null : x)}>{x}</button>)}
      </div>
      <div className="stack" style={{ marginTop: 12, gap: 8 }}>
        {list.length === 0 && <p className="muted center small">Nada con ese nombre.</p>}
        {list.map((ex) => (
          <button key={ex.id} className="card tap" style={{ textAlign: 'left', padding: compact ? 10 : 14 }} onClick={() => onPick(ex)}>
            <div className="ex-row"><Thumb ex={ex} /><div className="grow"><div className="ex-name">{ex.name}</div><div className="tiny muted">{ex.group} · {ex.muscles.join(', ')}</div></div></div>
          </button>
        ))}
      </div>
    </div>
  );
}
