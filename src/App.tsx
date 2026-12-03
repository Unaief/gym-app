import { useEffect, useState } from 'react';
import { useData } from './store';
import { Today } from './screens/Today';
import { Workout } from './screens/Workout';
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
  const showToast = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2200); };

  useEffect(() => { if (!d.active) setInWorkout(false); }, [d.active]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab, inWorkout]);

  return (
    <>
      {inWorkout && d.active ? (
        <Workout onClose={() => setInWorkout(false)} />
      ) : (
        <div className="app">
          {tab === 'hoy' && <Today onOpenWorkout={() => setInWorkout(true)} />}
          {tab === 'progreso' && <Progress />}
          {tab === 'cuerpo' && <Body />}
          {tab === 'mas' && <More toast={showToast} />}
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
      <RestBar />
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
