import { useEffect, useRef, useState } from 'react';
import { DEFAULT_DATA, getState, replaceAll, setState, useData } from '../store';
import { EXERCISES, EX_BY_ID } from '../data/exercises';
import { Stopwatch, Countdown, PlateCalc } from './Tools';
import { CloudPanel, CloudPill } from '../components/Cloud';
import { ExerciseList } from '../components/ExerciseList';
import { Routines } from './Routines';
import { isDeloading } from '../logic/deload';
import { startDeload, stopDeload } from '../actions';
import { fmtShort } from '../logic/dates';
import { forceUpdate } from '../updater';
import { today } from '../logic/dates';
import { Icon, Sheet, Thumb } from '../components/ui';
import { ExerciseInfo } from '../components/ExerciseInfo';
import type { AppData, PlanItem } from '../types';

export function More({ toast, initialView, onViewUsed }: { toast: (t: string) => void; initialView?: 'cloud' | 'routines' | null; onViewUsed?: () => void }) {
  const d = useData();
  const [view, setView] = useState<'menu' | 'routines' | 'catalog' | 'tools' | 'plates' | 'cloud'>(initialView ?? 'menu');
  useEffect(() => { if (initialView) onViewUsed?.(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [exOpen, setExOpen] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const S = d.settings;
  const set = (patch: Partial<typeof S>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

  if (view === 'routines') return <Routines onBack={() => setView('menu')} toast={toast} />;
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
        <button className="card tap row between" onClick={() => setView('routines')}>
          <span className="row"><Icon name="edit" /> <span><b>Mis rutinas</b><div className="small muted">Activa: {d.routines?.find((r) => r.id === d.activeRoutineId)?.name ?? '—'} · crear, editar, cambiar</div></span></span><Icon name="next" />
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
