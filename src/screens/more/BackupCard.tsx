import { useRef } from 'react';
import { getState, replaceAll } from '../../store';
import { EX_BY_ID } from '../../data/exercises';
import { today } from '../../logic/dates';
import { isPair, totalLoad } from '../../logic/load';
import { Icon } from '../../components/ui';
import type { AppData } from '../../types';

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export function toCSV(d: AppData): string {
  const rows = [['fecha', 'dia', 'ejercicio', 'serie', 'peso_kg', 'mancuernas', 'carga_total_kg', 'reps_o_segundos', 'nota']];
  const kg = (x: number) => String(x).replace('.', ',');
  for (const s of d.sessions) {
    const day = s.dayName ?? d.days.find((x) => x.id === s.dayId)?.name ?? s.dayId;
    for (const e of s.entries) {
      const ex = EX_BY_ID[e.exId];
      e.sets.filter((x) => x.done).forEach((x, j) =>
        rows.push([s.date, day, ex?.name ?? e.exId, String(j + 1), x.weight == null ? '' : kg(x.weight), isPair(ex) ? '2 (peso de cada una)' : '',
          x.weight == null ? '' : kg(totalLoad(ex, x.weight)), String(x.reps ?? ''), e.note ?? '']));
    }
  }
  return '﻿' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n');
}

/** Copias manuales: exportar/restaurar .json y exportar series a .csv */
export function BackupCard({ toast }: { toast: (t: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);

  const exportJSON = async () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const name = `gym-app-copia-${today()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Copia de seguridad Gym App' }); return; } catch { /* cancelado */ }
    }
    download(blob, name);
  };

  const importJSON = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as AppData;
      if (!data || !Array.isArray(data.sessions) || !Array.isArray(data.days)) throw new Error();
      if (confirm(`¿Restaurar la copia? Tiene ${data.sessions.length} entrenamientos y sustituirá los datos actuales.`)) {
        replaceAll(data);
        toast('Copia restaurada');
      }
    } catch {
      alert('Ese archivo no es una copia válida de Gym App.');
    }
  };

  return (
    <div className="card stack">
      <p className="small muted">Además de la copia en la nube, puedes guardar un archivo en Archivos o iCloud.</p>
      <button className="btn full" onClick={exportJSON}><Icon name="down" size={18} /> Exportar copia (.json)</button>
      <button className="btn full" onClick={() => fileRef.current?.click()}><Icon name="up" size={18} /> Restaurar copia</button>
      <button className="btn full" onClick={() => download(new Blob([toCSV(getState())], { type: 'text/csv' }), `gym-app-series-${today()}.csv`)}>Exportar series a Excel (.csv)</button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importJSON(e.target.files[0])} />
    </div>
  );
}
