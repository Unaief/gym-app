export interface PlateResult {
  perSide: number[]; // discos por lado, de mayor a menor
  loaded: number; // peso total que queda montado
  exact: boolean;
}

/** Discos por lado para llegar a `total` con una barra de `bar` kg (algoritmo voraz) */
export function platesFor(total: number, bar: number, available: number[]): PlateResult {
  const plates = [...available].sort((a, b) => b - a);
  let side = Math.max(0, (total - bar) / 2);
  const perSide: number[] = [];
  for (const p of plates) {
    while (side + 1e-9 >= p) {
      perSide.push(p);
      side = Math.round((side - p) * 1000) / 1000;
    }
  }
  const loaded = bar + 2 * perSide.reduce((a, b) => a + b, 0);
  return { perSide, loaded: Math.round(loaded * 100) / 100, exact: Math.abs(loaded - total) < 1e-6 };
}

export const fmtPlates = (r: PlateResult) => {
  if (!r.perSide.length) return 'Solo la barra';
  const count = new Map<number, number>();
  r.perSide.forEach((p) => count.set(p, (count.get(p) ?? 0) + 1));
  return [...count.entries()].map(([p, n]) => `${n > 1 ? `${n}×` : ''}${String(p).replace('.', ',')}`).join(' + ');
};
