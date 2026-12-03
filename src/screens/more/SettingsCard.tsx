import { setState, useData } from '../../store';
import { isDeloading } from '../../logic/deload';
import { startDeload, stopDeload } from '../../actions';
import { fmtShort } from '../../logic/dates';
import { Toggle } from '../../components/Toggle';
import type { Settings } from '../../types';

export function SettingsCard() {
  const d = useData();
  const S = d.settings;
  const set = (patch: Partial<Settings>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  return (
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
  );
}
