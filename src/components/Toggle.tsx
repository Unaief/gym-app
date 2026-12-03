/** Interruptor tipo iOS */
export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="row between" style={{ width: '100%', textAlign: 'left' }} onClick={() => onChange(!on)} aria-pressed={on}>
      <span>{label}</span>
      <span style={{ width: 50, height: 30, borderRadius: 20, background: on ? 'var(--accent)' : 'var(--line)', position: 'relative', flexShrink: 0, transition: '.2s' }}>
        <span style={{ position: 'absolute', top: 3, left: on ? 23 : 3, width: 24, height: 24, borderRadius: 12, background: on ? 'var(--accent-ink)' : '#fff', transition: '.2s' }} />
      </span>
    </button>
  );
}
