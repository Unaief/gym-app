import { useEffect, useState } from 'react';
import { useData } from './store';
import { Today } from './screens/Today';
import { Workout } from './screens/workout/Workout';
import { Progress } from './screens/Progress';
import { Body } from './screens/Body';
import { More, type MoreView } from './screens/more/More';
import { Icon, Toast } from './components/ui';
import { Welcome } from './components/Welcome';
import { RestBar } from './components/RestBar';
import { SummarySheet } from './components/SummarySheet';
import type { Summary } from './logic/summary';

type Tab = 'hoy' | 'progreso' | 'cuerpo' | 'mas';

const TABS = [
  ['hoy', 'home', 'Hoy'],
  ['progreso', 'chart', 'Progreso'],
  ['cuerpo', 'body', 'Cuerpo'],
  ['mas', 'more', 'Más'],
] as const;

export default function App() {
  const d = useData();
  const [tab, setTab] = useState<Tab>('hoy');
  const [inWorkout, setInWorkout] = useState(!!d.active);
  const [toast, setToast] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [moreView, setMoreView] = useState<MoreView | null>(null);

  const showToast = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2200); };
  const openMore = (v: MoreView) => { setMoreView(v); setTab('mas'); };

  useEffect(() => { if (!d.active) setInWorkout(false); }, [d.active]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab, inWorkout]);

  return (
    <>
      {inWorkout && d.active ? (
        <Workout onClose={(sum) => { setInWorkout(false); if (sum) setSummary(sum); }} />
      ) : (
        <div className="app">
          {tab === 'hoy' && <Today onOpenWorkout={() => setInWorkout(true)} onOpenCloud={() => openMore('cloud')} onOpenRoutines={() => openMore('routines')} />}
          {tab === 'progreso' && <Progress />}
          {tab === 'cuerpo' && <Body />}
          {tab === 'mas' && <More toast={showToast} initialView={moreView} onViewUsed={() => setMoreView(null)} />}
          <nav className="tabbar">
            <div className="tabbar-in">
              {TABS.map(([id, icon, label]) => (
                <button key={id} className={`tab ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}>
                  <Icon name={icon} size={24} />
                  {label}
                </button>
              ))}
            </div>
          </nav>
        </div>
      )}
      <Welcome onCustom={() => openMore('routines')} />
      <RestBar />
      <SummarySheet summary={summary} onClose={() => setSummary(null)} />
      <Toast text={toast} />
    </>
  );
}
