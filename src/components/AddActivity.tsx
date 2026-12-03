import { useState } from 'react';
import { setState, uid } from '../store';
import { addDays, today } from '../logic/dates';
import { Sheet } from './ui';

export const ACTS = [
  { type: 'Pádel', emoji: '🎾', minutes: 90, intensity: 2 as const },
  { type: 'Monte', emoji: '⛰️', minutes: 180, intensity: 3 as const },
  { type: 'Correr', emoji: '🏃', minutes: 40, intensity: 2 as const },
  { type: 'Bici', emoji: '🚴', minutes: 60, intensity: 2 as const },
  { type: 'Fútbol', emoji: '⚽', minutes: 90, intensity: 2 as const },
  { type: 'Otro', emoji: '✨', minutes: 60, intensity: 1 as const },
];

export function AddActivity({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [type, setType] = useState(ACTS[0]);
  const [minutes, setMinutes] = useState(ACTS[0].minutes);
  const [when, setWhen] = useState<'hoy' | 'ayer'>('hoy');
  const [custom, setCustom] = useState('');
  const isOther = type.type === 'Otro';
  const save = () => {
    const date = when === 'hoy' ? today() : addDays(today(), -1);
    const name = isOther && custom.trim() ? custom.trim().charAt(0).toUpperCase() + custom.trim().slice(1) : type.type;
    setState((s) => ({ ...s, activities: [...s.activities, { id: uid(), date, type: name, minutes, intensity: isOther ? 2 : type.intensity }] }));
    setCustom('');
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose}>
      <h2 style={{ fontSize: 20, marginBottom: 12 }}>Añadir actividad</h2>
      <div className="chips">
        {ACTS.map((a) => (
          <button key={a.type} className={`chip ${a.type === type.type ? 'on' : ''}`} onClick={() => { setType(a); setMinutes(a.minutes); }}>
            {a.emoji} {a.type}
          </button>
        ))}
      </div>
      {isOther && (
        <div className="field" style={{ marginTop: 14 }}>
          <label>¿Qué has hecho?</label>
          <input value={custom} placeholder="Ej.: natación, escalada, tenis…" autoFocus onChange={(e) => setCustom(e.target.value)} />
        </div>
      )}
      <div className="field" style={{ marginTop: 14 }}>
        <label>Duración (minutos)</label>
        <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(Number(e.target.value.replace(/\D/g, '')) || 0)} />
      </div>
      <div className="seg" style={{ marginTop: 14 }}>
        <button className={when === 'hoy' ? 'on' : ''} onClick={() => setWhen('hoy')}>Hoy</button>
        <button className={when === 'ayer' ? 'on' : ''} onClick={() => setWhen('ayer')}>Ayer</button>
      </div>
      <button className="btn primary big" style={{ marginTop: 16 }} onClick={save}>Guardar</button>
    </Sheet>
  );
}
