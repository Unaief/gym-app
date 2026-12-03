import { useEffect, useState } from 'react';
import { useData } from './store';
import { Today } from './screens/Today';
import { Workout, type Summary } from './screens/Workout';
import { Sheet } from './components/ui';
import { Welcome } from './components/Welcome';
import { Progress } from './screens/Progress';
import { Body } from './screens/Body';
import { More } from './screens/More';
import { Icon, Toast } from './components/ui';
import { addRest, stopRest, useRestTicker } from './timer';
import { fmtClock } from './logic/dates';

type Tab = 'hoy' | 'progreso' | 'cuerpo' | 'mas';

export default function App() {
  const d = useData();
  const [tab, setTab] = useState<Tab>('hoy');
  const [inWorkout, setInWorkout] = useState(!!d.active);
  const [toast, setToast] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [moreView, setMoreView] = useState<'cloud' | 'routines' | null>(null);
  const showToast = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2200); };

  useEffect(() => { if (!d.active) setInWorkout(false); }, [d.active]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab, inWorkout]);

  return (
    <>
      {inWorkout && d.active ? (
        <Workout onClose={(sum) => { setInWorkout(false); if (sum) setSummary(sum); }} />
      ) : (
        <div className="app">
          {tab === 'hoy' && <Today onOpenWorkout={() => setInWorkout(true)} onOpenCloud={() => { setMoreView('cloud'); setTab('mas'); }} onOpenRoutines={() => { setMoreView('routines'); setTab('mas'); }} />}
          {tab === 'progreso' && <Progress />}
          {tab === 'cuerpo' && <Body />}
          {tab === 'mas' && <More toast={showToast} initialView={moreView} onViewUsed={() => setMoreView(null)} />}
          <nav className="tabbar">
            <div className="tabbar-in">
              {([
                ['hoy', 'home', 'Hoy'],
                ['progreso', 'chart', 'Progreso'],
                ['cuerpo', 'body', 'Cuerpo'],
                ['mas', 'more', 'Más'],
              ] as const).map(([id, icon, label]) => (
                <button key={id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}>
                  <Icon name={icon} size={24} />
                  {label}
                </button>
              ))}
            </div>
          </nav>
        </div>
      )}
      <Welcome onCustom={() => { setMoreView('routines'); setTab('mas'); }} />
      <RestBar />
      <Sheet open={!!summary} onClose={() => setSummary(null)}>
        {summary && (
          <div className="stack">
            <h2 style={{ fontSize: 24 }}>{summary.records.length ? '🏆 ¡Entrenamiento con récord!' : '💪 Entrenamiento guardado'}</h2>
            <div className="muted">{summary.dayName}{summary.deload ? ' · descarga' : ''}</div>
            <div className="row">
              <div className="stat"><div className="v">{summary.minutes}</div><div className="k">Minutos</div></div>
              <div className="stat"><div className="v">{summary.sets}</div><div className="k">Series</div></div>
              <div className="stat"><div className="v">{summary.volume >= 1000 ? `${(summary.volume / 1000).toFixed(1).replace('.', ',')} t` : `${summary.volume} kg`}</div><div className="k">Kilos movidos</div></div>
            </div>
            {summary.records.length > 0 ? (
              <div className="card" style={{ borderColor: 'rgba(61,220,132,.4)' }}>
                <div className="bold" style={{ marginBottom: 6 }}>Récords personales</div>
                {summary.records.map((r, k) => <div key={k} className="small">🏆 {r}</div>)}
              </div>
            ) : (
              <p className="small muted">Hoy no ha caído ningún récord. Es normal: no se bate marca todos los días. Lo que cuenta es la tendencia.</p>
            )}
            <button className="btn primary big" onClick={() => setSummary(null)}>Hecho</button>
          </div>
        )}
      </Sheet>
      <Toast text={toast} />
    </>
  );
}

function RestBar() {
  const r = useRestTicker();
  if (!r) return null;
  const left = Math.max(0, (r.endsAt - Date.now()) / 1000);
  return (
    <div className="rest">
      <div className="row between">
        <div>
          <div className="tiny muted bold">DESCANSO · {r.label}</div>
          <div className="time">{fmtClock(left)}</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn sm" onClick={() => addRest(-15)}>−15</button>
          <button className="btn sm" onClick={() => addRest(15)}>+15</button>
          <button className="btn sm primary" onClick={stopRest}>Saltar</button>
        </div>
      </div>
      <div className="bar" style={{ marginTop: 8 }}><i style={{ width: `${(left / r.total) * 100}%` }} /></div>
    </div>
  );
}
