import { useEffect, useState } from 'react';
import { setState, uid } from '../store';
import { addDays, fmtLong, today } from '../logic/dates';
import { Sheet } from './ui';
import { Toggle } from './Toggle';
import type { Slot } from '../types';

export const ACTS = [
  { type: 'Pádel', emoji: '🎾', minutes: 90, intensity: 2 as const },
  { type: 'Monte', emoji: '⛰️', minutes: 180, intensity: 3 as const },
  { type: 'Correr', emoji: '🏃', minutes: 40, intensity: 2 as const },
  { type: 'Bici', emoji: '🚴', minutes: 60, intensity: 2 as const },
  { type: 'Fútbol', emoji: '⚽', minutes: 90, intensity: 2 as const },
  { type: 'Otro', emoji: '✨', minutes: 60, intensity: 1 as const },
];

export const actEmoji = (type: string) => ACTS.find((x) => x.type === type)?.emoji ?? '✨';

export const SLOTS: { id: Slot; label: string }[] = [
  { id: 'morning', label: 'Mañana' },
  { id: 'afternoon', label: 'Tarde' },
  { id: 'evening', label: 'Noche' },
];

type When = 'ayer' | 'hoy' | 'manana' | 'pasado' | 'otro';
const WHEN: { id: When; label: string; offset?: number }[] = [
  { id: 'ayer', label: 'Ayer', offset: -1 },
  { id: 'hoy', label: 'Hoy', offset: 0 },
  { id: 'manana', label: 'Mañana', offset: 1 },
  { id: 'pasado', label: 'Pasado', offset: 2 },
  { id: 'otro', label: 'Otro día' },
];

/** Apuntar un deporte hecho o planeado (hoy, ayer, mañana, pasado o cualquier día) */
export function AddActivity({ open, onClose, date: presetDate }: { open: boolean; onClose: () => void; date?: string }) {
  const [type, setType] = useState(ACTS[0]);
  const [minutes, setMinutes] = useState(ACTS[0].minutes);
  const [when, setWhen] = useState<When>('hoy');
  const [other, setOther] = useState(addDays(today(), 3));
  const [custom, setCustom] = useState('');
  const [match, setMatch] = useState(false);
  const [slot, setSlot] = useState<Slot | undefined>();

  // si se abre desde un día concreto de la semana, se preselecciona
  useEffect(() => {
    if (!open || !presetDate) return;
    const off = WHEN.find((w) => w.offset !== undefined && addDays(today(), w.offset) === presetDate);
    if (off) setWhen(off.id);
    else { setWhen('otro'); setOther(presetDate); }
  }, [open, presetDate]);

  const isOther = type.type === 'Otro';
  const off = WHEN.find((w) => w.id === when)?.offset;
  const date = when === 'otro' ? other : addDays(today(), off ?? 0);
  const future = date > today();

  const save = () => {
    if (!date) return;
    const name = isOther && custom.trim() ? custom.trim().charAt(0).toUpperCase() + custom.trim().slice(1) : type.type;
    setState((s) => ({
      ...s,
      activities: [...s.activities, { id: uid(), date, type: name, minutes, intensity: isOther ? 2 : type.intensity, match: match || undefined, slot }],
    }));
    setCustom(''); setMatch(false); setSlot(undefined); setWhen('hoy');
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose}>
      <h2 style={{ fontSize: 20, marginBottom: 12 }}>{future ? 'Planear actividad' : 'Añadir actividad'}</h2>
      <div className="chips">
        {ACTS.map((a) => (
          <button key={a.type} className={`chip ${a.type === type.type ? 'on' : ''}`} onClick={() => { setType(a); setMinutes(a.minutes); }}>
            {a.emoji} {a.type}
          </button>
        ))}
      </div>
      {isOther && (
        <div className="field" style={{ marginTop: 14 }}>
          <label>¿Qué actividad?</label>
          <input value={custom} placeholder="Ej.: natación, escalada, tenis…" autoFocus onChange={(e) => setCustom(e.target.value)} />
        </div>
      )}

      <div className="field" style={{ marginTop: 14 }}>
        <label>¿Cuándo?</label>
        <div className="seg">
          {WHEN.map((w) => <button key={w.id} className={when === w.id ? 'on' : ''} onClick={() => setWhen(w.id)}>{w.label}</button>)}
        </div>
        {when === 'otro' && (
          <input type="date" style={{ marginTop: 8 }} value={other} onChange={(e) => setOther(e.target.value)} />
        )}
        {date && <div className="tiny muted cap" style={{ marginTop: 6 }}>{fmtLong(date)}</div>}
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <label>Parte del día (opcional)</label>
        <div className="seg">
          {SLOTS.map((s) => <button key={s.id} className={slot === s.id ? 'on' : ''} onClick={() => setSlot(slot === s.id ? undefined : s.id)}>{s.label}</button>)}
        </div>
      </div>

      <div className="card" style={{ marginTop: 14, padding: 12 }}>
        <Toggle label="Es un partido o una competición" on={match} onChange={setMatch} />
        <div className="tiny muted" style={{ marginTop: 4 }}>Exige más: la app lo tiene en cuenta para no cargarte las piernas antes.</div>
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <label>Duración (minutos)</label>
        <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(Number(e.target.value.replace(/\D/g, '')) || 0)} />
      </div>
      <button className="btn primary big" style={{ marginTop: 16 }} disabled={!date} onClick={save}>Guardar</button>
    </Sheet>
  );
}
