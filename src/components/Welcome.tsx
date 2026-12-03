import { setState, useData } from '../store';
import { TEMPLATES } from '../data/templates';
import { createRoutine, emptyDays } from '../actions';
import { DEFAULT_DAYS } from '../data/plan';
import { Sheet } from './ui';

/** Primera vez que alguien abre la app: elige con qué rutina empezar */
export function Welcome({ onCustom }: { onCustom: () => void }) {
  const d = useData();
  const open = !d.onboarded && d.sessions.length === 0;
  const finish = (routineId?: string) =>
    setState((s) => ({
      ...s,
      onboarded: true,
      // quita la rutina por defecto si se ha elegido otra y no se ha usado
      ...(routineId ? { routines: (s.routines ?? []).filter((r) => r.id !== 't1' || r.id === routineId) } : {}),
    }));
  return (
    <Sheet open={open} onClose={() => finish()}>
      <h2 style={{ fontSize: 26 }}>💪 Bienvenido</h2>
      <p className="muted" style={{ marginTop: 4 }}>Elige una rutina para empezar. Podrás cambiarla o crear la tuya cuando quieras en Más → Mis rutinas.</p>
      <div className="stack" style={{ marginTop: 14, gap: 8 }}>
        {TEMPLATES.map((t) => (
          <button key={t.id} className="card tap" style={{ textAlign: 'left' }} onClick={() => finish(createRoutine(t.name, t.days, true))}>
            <div className="row between"><b>{t.name}</b><span className="pill">{t.perWeek}</span></div>
            <div className="small muted" style={{ marginTop: 4 }}>{t.description}</div>
            <div className="tiny muted" style={{ marginTop: 4 }}>{t.level}</div>
          </button>
        ))}
        <button className="btn full" onClick={() => { finish(createRoutine('Mi rutina', emptyDays(3), true)); onCustom(); }}>Crear la mía desde cero</button>
        <button className="btn ghost full muted small" onClick={() => finish(createRoutine('Mi rutina', DEFAULT_DAYS, true))}>Recuperar mi rutina de pádel y monte</button>
      </div>
    </Sheet>
  );
}
