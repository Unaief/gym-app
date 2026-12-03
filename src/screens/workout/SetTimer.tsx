import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/ui';
import { fmtClock } from '../../logic/dates';
import { stopRest, useNow } from '../../timer';
import { beep, unlockAudio } from '../../sound';
import type { Exercise } from '../../types';

/**
 * Cronómetro de serie.
 * Con objetivo (planchas): cuenta atrás de 3 s y pita al llegar.
 * Sin objetivo: cronómetro libre (tiempo bajo tensión).
 */
export function SetTimer({ ex, target, onStop }: { ex: Exercise; target: number | null; onStop: (sec: number) => void }) {
  const [start, setStart] = useState<number | null>(null);
  const [result, setResult] = useState<number | null>(null);
  const now = useNow(100);
  const fired = useRef(false);
  const prep = 3;
  const elapsed = start ? (now - start) / 1000 - (target ? prep : 0) : 0;

  useEffect(() => {
    if (!start || !target) return;
    if (elapsed >= target && !fired.current) {
      fired.current = true;
      beep(990, 300, 2);
    }
  }, [elapsed, start, target]);

  const countdown = start && target ? Math.ceil(-elapsed) : 0;
  useEffect(() => {
    if (countdown >= 1 && countdown <= 3) beep(660, 90, 1);
  }, [countdown]);

  const toggle = () => {
    unlockAudio();
    if (start) {
      const r = Math.max(0, Math.round(elapsed));
      setResult(r);
      setStart(null);
      onStop(r);
    } else {
      fired.current = false;
      setResult(null);
      stopRest();
      setStart(Date.now());
    }
  };

  const showing = start ? elapsed : result ?? 0;
  return (
    <div className="card row" style={{ gap: 14 }}>
      <button className={`btn ${start ? '' : 'primary'}`} style={{ minWidth: 112 }} onClick={toggle}>
        <Icon name={start ? 'x' : 'timer'} size={18} /> {start ? 'Parar' : target ? 'Empezar' : 'Cronómetro'}
      </button>
      <div className="grow">
        <div className="tul" style={{ fontSize: 28, fontWeight: 800 }}>
          {start && showing < 0 ? `${Math.ceil(-showing)}…` : fmtClock(showing)}
          {target ? <span className="muted" style={{ fontSize: 15, fontWeight: 600 }}> / {fmtClock(target)}</span> : null}
        </div>
        <div className="tiny muted">
          {target
            ? ex.perSide ? 'Cuenta atrás de 3 s · pita al llegar · haz un lado y luego el otro' : 'Cuenta atrás de 3 s · pita al llegar al objetivo'
            : 'Opcional: mide cuánto dura la serie (tiempo bajo tensión)'}
        </div>
      </div>
    </div>
  );
}
