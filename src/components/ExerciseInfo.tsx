import type { Exercise } from '../types';
import { ExPhotos, Icon } from './ui';
import { setState, useData } from '../store';

export const videoUrl = (ex: Exercise) => `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.video)}`;

export function MachineNote({ exId }: { exId: string }) {
  const d = useData();
  const cfg = d.exSettings[exId] ?? {};
  return (
    <div className="field">
      <label>Mis ajustes de máquina (asiento, agarre, altura…)</label>
      <input
        value={cfg.note ?? ''}
        placeholder="Ej.: asiento 5, respaldo 3"
        onChange={(e) => setState((s) => ({ ...s, exSettings: { ...s.exSettings, [exId]: { ...cfg, note: e.target.value } } }))}
      />
    </div>
  );
}

export function ExerciseInfo({ ex, showPhotos = true, openSteps = false }: { ex: Exercise; showPhotos?: boolean; openSteps?: boolean }) {
  return (
    <div className="stack">
      {showPhotos && <ExPhotos ex={ex} />}
      <div className="card">
        <div className="small muted">Dónde se hace</div>
        <div className="bold">{ex.equipment}</div>
        <div className="chips" style={{ marginTop: 8 }}>
          {ex.muscles.map((m) => <span key={m} className="pill">{m}</span>)}
        </div>
        {ex.why && <p className="small" style={{ marginTop: 8 }}>🎯 {ex.why}</p>}
      </div>
      <details open={openSteps}>
        <summary>Cómo se hace <Icon name="down" size={18} /></summary>
        <ol className="list-steps">{ex.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      </details>
      <details>
        <summary>Errores típicos <Icon name="down" size={18} /></summary>
        <ul className="list-steps">{ex.errors.map((s, i) => <li key={i}>{s}</li>)}</ul>
      </details>
      <a className="btn full" href={videoUrl(ex)} target="_blank" rel="noreferrer">
        <Icon name="video" /> Ver vídeo en YouTube
      </a>
    </div>
  );
}
