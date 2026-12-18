import { useState } from 'react';
import { useData } from '../../store';
import { EX_BY_ID } from '../../data/exercises';
import { addSet, removeSet, setEntryNote, suggestionFor, updateSet } from '../../actions';
import { historyFor } from '../../logic/progression';
import { fmtLoad, isPair, totalLoad } from '../../logic/load';
import { relDay } from '../../logic/dates';
import { platesFor, fmtPlates } from '../../logic/plates';
import { bestEver } from '../../logic/records';
import { planItemFor } from '../../logic/session';
import { needsWarmup } from '../../logic/warmup';
import { ExPhotos, Icon, NumInput, Sheet } from '../../components/ui';
import { ExerciseInfo, MachineNote } from '../../components/ExerciseInfo';
import { startRest } from '../../timer';
import { unlockAudio } from '../../sound';
import { SetTimer } from './SetTimer';
import { WarmupCard } from './WarmupCard';
import { SwapSheet } from './SwapSheet';

const fmtRest = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`);
const fmtSet = (w: number | null, r: number | null, withWeight: boolean, unit: string) =>
  withWeight ? `${String(w ?? 0).replace('.', ',')}×${r}` : `${r}${unit}`;

export function ExerciseView({ i, onPrev, onNext, onBack }: { i: number; onPrev: () => void; onNext: () => void; onBack: () => void }) {
  const d = useData();
  const s = d.active!;
  const entry = s.entries[i];
  const ex = EX_BY_ID[entry.exId];
  const item = planItemFor(d, s, entry);
  const sg = suggestionFor(d, item);
  const hist = historyFor(d.sessions, ex.id);
  const last = hist[0];
  const cfg = d.exSettings[ex.id] ?? {};
  const [info, setInfo] = useState(false);
  const [swap, setSwap] = useState(false);

  const showWeight = ex.mode === 'reps';
  const unit = ex.mode === 'time' ? 's' : '';
  const allDone = entry.sets.every((x) => x.done);
  const noneDone = entry.sets.every((x) => !x.done);
  const isLastEx = i === s.entries.length - 1;

  const best = ex.mode !== 'power' ? bestEver(d.sessions, ex.id) : null;
  const record = !best ? null
    : ex.mode === 'time' ? `${best.reps} s`
    : ex.bodyweight && !best.weight ? `${best.reps} reps`
    : cfg.assisted ? null
    : `${fmtLoad(ex, best.weight)} × ${best.repsAtWeight}`;
  const workW = entry.sets.find((x) => !x.done)?.weight ?? entry.sets[0]?.weight ?? sg.weight;
  const plateInfo = ex.barbell && workW && workW >= d.settings.barKg ? fmtPlates(platesFor(workW, d.settings.barKg, d.settings.plates)) : null;

  const pair = isPair(ex);
  const weightLabel = ex.bodyweight ? (cfg.assisted ? 'Asist. kg' : 'Lastre kg') : pair ? 'Kg c/u' : 'Peso kg';
  const repLabel = ex.mode === 'time' ? 'Segundos' : 'Reps';
  const cols = !showWeight ? { gridTemplateColumns: '30px 1fr 52px' } : undefined;

  const toggle = (j: number) => {
    unlockAudio();
    const st = entry.sets[j];
    if (st.done) return updateSet(i, j, { done: false });
    updateSet(i, j, { done: true, reps: st.reps ?? sg.target, weight: showWeight ? st.weight ?? (ex.bodyweight ? 0 : null) : null });
    const willAllDone = entry.sets.every((x, k) => k === j || x.done);
    if (!(willAllDone && isLastEx)) startRest(item.rest, willAllDone ? 'Siguiente ejercicio' : `${ex.name} · serie ${j + 2}`);
  };

  return (
    <div className="stack">
      <div className="row between">
        <button className="icon-btn" onClick={onPrev} disabled={i === 0} aria-label="Anterior"><Icon name="back" /></button>
        <div className="center grow">
          <div className="tiny muted">EJERCICIO {i + 1} DE {s.entries.length}</div>
          <div className="bold" style={{ fontSize: 19, lineHeight: 1.2 }}>{ex.name}</div>
          {entry.from && <div className="tiny" style={{ color: 'var(--info)' }}>Cambiado hoy · en lugar de {EX_BY_ID[entry.from]?.name}</div>}
        </div>
        <button className="icon-btn" onClick={onNext} aria-label="Siguiente"><Icon name="next" /></button>
      </div>

      <ExPhotos ex={ex} />

      <div className={`sug ${sg.kind}`}>
        <div className="row between">
          <h3>{sg.title}</h3>
          <span className="pill">{fmtRest(item.rest)} descanso</span>
        </div>
        <p className="small" style={{ marginTop: 4, color: 'var(--muted)' }}>{sg.detail}</p>
        {last && (
          <p className="small" style={{ marginTop: 6 }}>
            <b>Última vez</b> ({relDay(last.date)}): {showWeight ? `${fmtLoad(ex, last.sets[0].weight)} · ` : ''}{last.sets.map((x) => x.reps).join(' / ')} {ex.mode === 'time' ? 's' : 'reps'}
          </p>
        )}
        {cfg.note && <p className="small" style={{ marginTop: 4 }}>⚙️ {cfg.note}</p>}
        {record && <p className="small" style={{ marginTop: 4 }}>🏆 Tu récord: {record}</p>}
        {plateInfo && <p className="small" style={{ marginTop: 4 }}>🏋️ Discos por lado: <b>{plateInfo}</b> <span className="muted">(barra {d.settings.barKg} kg)</span></p>}
      </div>

      {needsWarmup(ex, item) && (
        <WarmupCard ex={ex} work={workW ?? null} barKg={d.settings.barKg} plates={d.settings.plates}
          increment={cfg.increment ?? ex.increment} startOpen={noneDone} />
      )}

      {ex.mode !== 'power' && (
        <SetTimer ex={ex} target={ex.mode === 'time' ? sg.target : null} onStop={(sec) => {
          if (ex.mode !== 'time') return;
          const j = entry.sets.findIndex((x) => !x.done);
          if (j >= 0) updateSet(i, j, { reps: sec });
        }} />
      )}

      <div className="card">
        <div className="set-grid head" style={cols}>
          <div className="center">#</div>
          {showWeight && <div className="center">{weightLabel}</div>}
          <div className="center">{repLabel}{ex.perSide ? '/lado' : ''}</div>
          <div />
        </div>
        <div className="stack" style={{ marginTop: 8, gap: 8 }}>
          {entry.sets.map((st, j) => (
            <div key={j} className={`set-grid set-row ${st.done ? 'done' : ''}`} style={cols}>
              <div className="n">{j + 1}</div>
              {showWeight && <NumInput value={st.weight} placeholder={ex.bodyweight ? '0' : 'kg'} onChange={(v) => updateSet(i, j, { weight: v })} />}
              <NumInput value={st.reps} decimal={false} placeholder={String(sg.target)} onChange={(v) => updateSet(i, j, { reps: v })} />
              <button className={`done-btn ${st.done ? 'on' : ''}`} onClick={() => toggle(j)} aria-label="Serie hecha">
                <Icon name="check" stroke={3} />
              </button>
            </div>
          ))}
        </div>
        {showWeight && pair && (
          <p className="small" style={{ marginTop: 8 }} data-testid="pair-hint">
            🏋️ Apunta el peso de <b>una</b> mancuerna.{workW ? <> Mueves <b>{String(totalLoad(ex, workW)).replace('.', ',')} kg</b> en total ({String(workW).replace('.', ',')} + {String(workW).replace('.', ',')}).</> : ' La app ya cuenta las dos.'}
          </p>
        )}
        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <button className="btn sm" onClick={() => addSet(i)}><Icon name="plus" size={16} /> Serie</button>
          <button className="btn sm" onClick={() => removeSet(i)} disabled={entry.sets.length <= 1}><Icon name="minus" size={16} /> Serie</button>
          <div className="grow" />
          <button className="btn sm" onClick={() => setSwap(true)}><Icon name="swap" size={16} /> Cambiar hoy</button>
          <button className="btn sm" onClick={() => setInfo(true)}><Icon name="info" size={16} /> Cómo</button>
        </div>
      </div>

      {hist.length > 0 && (
        <details open>
          <summary>Tus últimas sesiones <Icon name="down" size={18} /></summary>
          <div className="stack" style={{ gap: 6 }}>
            {hist.slice(0, 6).map((h, k) => (
              <div key={k} className="row between small">
                <span className="muted">{relDay(h.date)}</span>
                <span className="bold">{h.sets.map((x) => fmtSet(x.weight, x.reps, showWeight, unit)).join('  ·  ')}</span>
              </div>
            ))}
          </div>
          {showWeight && <div className="tiny muted" style={{ marginTop: 6 }}>Formato: {pair ? 'kg de cada mancuerna' : 'kg'} × repeticiones de cada serie.</div>}
        </details>
      )}

      {allDone && (
        <button className="btn primary big" onClick={onNext}>{isLastEx ? 'Ver resumen' : 'Siguiente ejercicio'} <Icon name="next" /></button>
      )}

      <div className="field">
        <label>Nota de hoy</label>
        <input value={entry.note ?? ''} placeholder="Ej.: molestia leve en rodilla, técnica mejor…" onChange={(e) => setEntryNote(i, e.target.value)} />
      </div>
      <MachineNote exId={ex.id} />
      <button className="btn full" onClick={onBack}><Icon name="back" size={18} /> Volver a la lista de ejercicios</button>

      <Sheet open={info} onClose={() => setInfo(false)}>
        <h2 style={{ fontSize: 20, marginBottom: 12 }}>{ex.name}</h2>
        <ExerciseInfo ex={ex} showPhotos={false} openSteps />
      </Sheet>
      <SwapSheet open={swap} onClose={() => setSwap(false)} entry={entry} index={i} />
    </div>
  );
}
