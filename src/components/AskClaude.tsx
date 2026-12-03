import { useMemo, useState } from 'react';
import { useData } from '../store';
import { buildReport } from '../logic/report';
import { Icon, Sheet } from './ui';

const QUESTIONS = [
  '¿Cómo voy? Dime qué va bien y qué no.',
  '¿Por qué me he estancado y qué hago?',
  '¿Cambiarías algo de mi rutina para pádel y monte?',
  '¿Estoy subiendo pesos al ritmo adecuado?',
  '¿Cómo voy de peso corporal y proteína?',
];

export function AskClaude({ open, onClose }: { open: boolean; onClose: () => void }) {
  const d = useData();
  const [q, setQ] = useState('');
  const [weeks, setWeeks] = useState<number | null>(8);
  const [done, setDone] = useState<string | null>(null);
  const text = useMemo(() => buildReport(d, weeks, q), [d, weeks, q]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // plan B para navegadores sin permiso de portapapeles
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove();
      return ok;
    }
  };

  return (
    <Sheet open={open} onClose={() => { setDone(null); onClose(); }}>
      <h2 style={{ fontSize: 22 }}>🤖 Preguntar a Claude</h2>
      <p className="small muted" style={{ marginTop: 4 }}>Preparo un resumen de tus datos con tu pregunta. Lo pegas en Claude y te responde con tus números delante.</p>

      <div className="section-h" style={{ marginTop: 16 }}>Tu pregunta</div>
      <div className="chips">
        {QUESTIONS.map((x) => <button key={x} className={`chip ${q === x ? 'on' : ''}`} style={{ textAlign: 'left' }} onClick={() => setQ(x)}>{x}</button>)}
      </div>
      <textarea rows={3} style={{ marginTop: 10, resize: 'vertical' }} placeholder="O escribe la tuya…" value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="section-h" style={{ marginTop: 14 }}>Datos a incluir</div>
      <div className="seg">
        {[4, 8, 12, null].map((w) => <button key={String(w)} className={weeks === w ? 'on' : ''} onClick={() => setWeeks(w)}>{w ? `${w} sem` : 'Todo'}</button>)}
      </div>

      <details style={{ marginTop: 12 }}>
        <summary>Ver lo que se va a enviar ({text.length.toLocaleString('es-ES')} caracteres) <Icon name="down" size={18} /></summary>
        <pre className="tiny" style={{ whiteSpace: 'pre-wrap', margin: 0, maxHeight: 260, overflow: 'auto', color: 'var(--muted)' }}>{text}</pre>
      </details>

      {done ? (
        <div className="card" style={{ marginTop: 14, borderColor: 'rgba(61,220,132,.4)' }}>
          <div className="bold">✅ {done}</div>
          <p className="small muted" style={{ marginTop: 4 }}>En Claude, mantén pulsado el cuadro de texto → <b>Pegar</b> → enviar. Mejor dentro del proyecto <b>Gimnasio</b>: ahí ya conozco tu rutina.</p>
          <a className="btn primary full" style={{ marginTop: 10 }} href="https://claude.ai/new" target="_blank" rel="noreferrer">Abrir Claude</a>
        </div>
      ) : (
        <div className="stack" style={{ marginTop: 14 }}>
          <button className="btn primary big" onClick={async () => {
            const ok = await copy();
            setDone(ok ? 'Copiado. Ahora ábrelo en Claude y pégalo.' : 'No se pudo copiar: usa "Compartir".');
          }}><Icon name="up" size={18} /> Copiar para Claude</button>
          {typeof navigator.share === 'function' && (
            <button className="btn full" onClick={async () => {
              try { await navigator.share({ text }); setDone('Enviado.'); } catch { /* cancelado */ }
            }}>Compartir… (elige la app de Claude)</button>
          )}
        </div>
      )}
    </Sheet>
  );
}
