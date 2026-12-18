import { useEffect, useRef, useState } from 'react';
import { Icon, NumInput } from '../../components/ui';
import { useNow } from '../../timer';
import { beep, keepAwake, unlockAudio, warnBeep } from '../../sound';
import { platesFor, fmtPlates } from '../../logic/plates';
import { setState, useData } from '../../store';
import { pad } from '../../logic/dates';

const fmtMs = (ms: number) => {
  const t = Math.max(0, ms);
  const m = Math.floor(t / 60000), s = Math.floor((t % 60000) / 1000), c = Math.floor((t % 1000) / 10);
  return `${pad(m)}:${pad(s)},${pad(c)}`;
};
const fmtS = (sec: number) => { const t = Math.max(0, Math.ceil(sec)); return `${Math.floor(t / 60)}:${pad(t % 60)}`; };

/** Cronómetro con vueltas (sigue contando aunque cambies de pantalla) */
export function Stopwatch() {
  const [st, setSt] = useState<{ start: number | null; acc: number; laps: number[] }>(() => {
    try { return JSON.parse(localStorage.getItem('gym-app-sw') || '') ; } catch { return { start: null, acc: 0, laps: [] }; }
  });
  useNow(st.start ? 50 : 100000);
  useEffect(() => { try { localStorage.setItem('gym-app-sw', JSON.stringify(st)); } catch {} }, [st]);
  const elapsed = st.acc + (st.start ? Date.now() - st.start : 0);
  const running = !!st.start;
  return (
    <div className="card">
      <div className="center tul" style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-0.02em' }}>{fmtMs(elapsed)}</div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn grow" disabled={!running && !elapsed}
          onClick={() => running ? setSt({ ...st, laps: [elapsed, ...st.laps] }) : setSt({ start: null, acc: 0, laps: [] })}>
          {running ? 'Vuelta' : 'Reiniciar'}
        </button>
        <button className={`btn grow ${running ? '' : 'primary'}`} onClick={() => {
          unlockAudio();
          setSt(running ? { ...st, start: null, acc: elapsed } : { ...st, start: Date.now() });
        }}>
          <Icon name={running ? 'x' : 'play'} size={18} /> {running ? 'Parar' : elapsed ? 'Seguir' : 'Empezar'}
        </button>
      </div>
      {st.laps.length > 0 && (
        <div className="stack" style={{ marginTop: 12, gap: 4 }}>
          {st.laps.map((l, k) => {
            const prev = st.laps[k + 1] ?? 0;
            return (
              <div key={k} className="row between small">
                <span className="muted">Vuelta {st.laps.length - k}</span>
                <span className="tul">{fmtMs(l - prev)} <span className="muted">· {fmtMs(l)}</span></span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Temporizador (cuenta atrás) con aviso antes de acabar */
export function Countdown() {
  const d = useData();
  const [total, setTotal] = useState(90);
  const [end, setEnd] = useState<number | null>(null);
  const [pausedLeft, setPausedLeft] = useState<number | null>(null);
  const now = useNow(end ? 200 : 100000);
  const warned = useRef(false);
  const tick = useRef(-1);
  const left = end ? (end - now) / 1000 : pausedLeft ?? total;

  useEffect(() => {
    if (!end) return;
    const warn = d.settings.restWarn;
    if (warn > 3 && left <= warn && !warned.current && total > warn) { warned.current = true; warnBeep(); }
    const s = Math.ceil(left);
    if (s >= 1 && s <= 3 && s !== tick.current) { tick.current = s; beep(760, 90, 1); }
    if (left <= 0) { beep(990, 250, 4); setEnd(null); setPausedLeft(null); keepAwake(false); }
  }, [now, end, left, total, d.settings.restWarn]);

  const start = (secs = pausedLeft ?? total) => {
    unlockAudio(); warned.current = false; tick.current = -1;
    setEnd(Date.now() + secs * 1000); setPausedLeft(null); keepAwake(true);
  };
  const presets = [30, 60, 90, 120, 180, 300];
  const mm = Math.floor(total / 60), ss = total % 60;
  return (
    <div className="card">
      <div className="center tul" style={{ fontSize: 52, fontWeight: 800 }}>{fmtS(Math.max(0, left))}</div>
      {end && <div className="bar" style={{ margin: '8px 0' }}><i style={{ width: `${(left / total) * 100}%` }} /></div>}
      {!end && pausedLeft == null && (
        <>
          <div className="chips" style={{ justifyContent: 'center', marginTop: 8 }}>
            {presets.map((p) => <button key={p} className={`chip ${total === p ? 'on' : ''}`} onClick={() => setTotal(p)}>{p < 60 ? `${p} s` : p % 60 ? `${Math.floor(p / 60)},5 min` : `${p / 60} min`}</button>)}
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <div className="grow field"><label>Minutos</label><NumInput decimal={false} value={mm} onChange={(v) => setTotal((v ?? 0) * 60 + ss)} /></div>
            <div className="grow field"><label>Segundos</label><NumInput decimal={false} value={ss} onChange={(v) => setTotal(mm * 60 + Math.min(59, v ?? 0))} /></div>
          </div>
        </>
      )}
      <div className="row" style={{ marginTop: 10 }}>
        {(end || pausedLeft != null) && (
          <button className="btn grow" onClick={() => { setEnd(null); setPausedLeft(null); keepAwake(false); }}>Cancelar</button>
        )}
        {end ? (
          <button className="btn grow" onClick={() => { setPausedLeft(left); setEnd(null); }}>Pausa</button>
        ) : (
          <button className="btn primary grow" disabled={total <= 0} onClick={() => start()}><Icon name="play" size={18} /> {pausedLeft != null ? 'Seguir' : 'Empezar'}</button>
        )}
      </div>
      <p className="tiny muted center" style={{ marginTop: 8 }}>
        Pita {d.settings.restWarn > 3 ? `${d.settings.restWarn} s antes, ` : ''}en los 3 últimos segundos y al terminar. Deja la app abierta y la pantalla encendida: con la pantalla bloqueada el iPhone no deja sonar a ninguna app web.
      </p>
    </div>
  );
}

/** Calculadora de discos */
export function PlateCalc({ initial }: { initial?: number }) {
  const d = useData();
  const [kg, setKg] = useState<number | null>(initial ?? 60);
  const { barKg, plates } = d.settings;
  const r = kg != null ? platesFor(kg, barKg, plates) : null;
  const ALL = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5];
  return (
    <div className="card">
      <div className="field"><label>Peso total que quieres levantar (kg)</label><NumInput value={kg} onChange={setKg} /></div>
      {r && kg != null && (
        <div style={{ marginTop: 12 }}>
          {kg < barKg ? (
            <p className="small" style={{ color: 'var(--warn)' }}>Es menos que la barra ({barKg} kg).</p>
          ) : (
            <>
              <div className="small muted">En cada lado:</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{fmtPlates(r)}</div>
              <PlateBar perSide={r.perSide} />
              {!r.exact && <p className="small" style={{ color: 'var(--warn)' }}>No sale exacto con tus discos: quedan montados {String(r.loaded).replace('.', ',')} kg.</p>}
            </>
          )}
        </div>
      )}
      <div className="hr" />
      <div className="row between">
        <span className="small">Peso de la barra</span>
        <div className="chips">{[20, 15, 10].map((b) => <button key={b} className={`chip ${barKg === b ? 'on' : ''}`} onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, barKg: b } }))}>{b} kg</button>)}</div>
      </div>
      <div className="small" style={{ marginTop: 10 }}>Discos que hay en tu gimnasio:</div>
      <div className="chips" style={{ marginTop: 6 }}>
        {ALL.map((p) => {
          const on = plates.includes(p);
          return <button key={p} className={`chip ${on ? 'on' : ''}`} onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, plates: on ? s.settings.plates.filter((x) => x !== p) : [...s.settings.plates, p] } }))}>{String(p).replace('.', ',')}</button>;
        })}
      </div>
    </div>
  );
}

const COLORS: Record<number, string> = { 25: '#e5484d', 20: '#3e63dd', 15: '#ffc53d', 10: '#30a46c', 5: '#f2f4f7', 2.5: '#8b94a3', 2: '#8b94a3', 1.25: '#6b7280', 1: '#6b7280', 0.5: '#6b7280' };
export function PlateBar({ perSide }: { perSide: number[] }) {
  return (
    <div className="row" style={{ gap: 2, margin: '10px 0', alignItems: 'center' }}>
      <div style={{ width: 40, height: 8, background: '#9aa3b2', borderRadius: 3 }} />
      <div style={{ width: 8, height: 22, background: '#9aa3b2', borderRadius: 2 }} />
      {perSide.map((p, k) => (
        <div key={k} title={`${p} kg`} style={{ width: p >= 10 ? 14 : 10, height: 24 + Math.min(p, 25) * 2.4, background: COLORS[p] ?? '#999', borderRadius: 3 }} />
      ))}
    </div>
  );
}
