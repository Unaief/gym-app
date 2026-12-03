import { Sheet } from '../../components/ui';
import { ExerciseList } from '../../components/ExerciseList';
import { ALTERNATIVES } from '../../data/alternatives';
import { EX_BY_ID } from '../../data/exercises';
import { swapToday } from '../../actions';
import type { EntryLog } from '../../types';

/** Cambiar un ejercicio solo para hoy (p. ej. máquina ocupada). La rutina no cambia. */
export function SwapSheet({ open, onClose, entry, index }: { open: boolean; onClose: () => void; entry: EntryLog; index: number }) {
  const original = entry.from ?? entry.exId;
  const anyDone = entry.sets.some((x) => x.done);
  const pick = (id: string) => {
    if (id === entry.exId) return onClose();
    if (anyDone && !confirm('Ya has marcado series de este ejercicio. Si lo cambias, se borran. ¿Seguir?')) return;
    swapToday(index, id);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose}>
      <h2 style={{ fontSize: 20 }}>Cambiar solo hoy</h2>
      <p className="small muted" style={{ marginTop: 4, marginBottom: 12 }}>
        Por ejemplo, si la máquina está ocupada. Tu rutina no cambia: la próxima vez vuelve a salir {EX_BY_ID[original]?.name}.
      </p>
      {entry.from && (
        <button className="btn full" style={{ marginBottom: 12 }} onClick={() => pick(original)}>↩︎ Volver a {EX_BY_ID[original]?.name}</button>
      )}
      <ExerciseList compact recommended={ALTERNATIVES[original] ?? []} onPick={(ex) => pick(ex.id)} />
    </Sheet>
  );
}
