import { useState } from 'react';
import { connect, disconnect, gistUrl, pull, push, useCloud } from '../cloud';
import { relDay, toISO } from '../logic/dates';
import { Icon } from './ui';

const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Gym%20App%20(copia)';

function ago(ts?: number) {
  if (!ts) return 'nunca';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'hace un momento';
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  return `${relDay(toISO(new Date(ts)))} a las ${new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
}

export function CloudPill() {
  const c = useCloud();
  const map = {
    off: ['warn', 'Sin activar'],
    syncing: ['info', 'Guardando…'],
    pending: ['info', 'Pendiente de subir'],
    ok: ['good', `Guardado ${ago(c.lastSync)}`],
    error: ['bad', 'Error al guardar'],
  } as const;
  const [tone, text] = map[c.status];
  return <span className={`pill ${tone}`}>☁️ {text}</span>;
}

export function CloudPanel({ toast }: { toast: (t: string) => void }) {
  const c = useCloud();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (c.status === 'off' || !c.token) {
    return (
      <div className="stack">
        <div className="card">
          <p className="small">
            Los datos ya se guardan en el móvil cada vez que tocas algo. La copia en la nube los guarda <b>también en tu cuenta de GitHub</b>: si cambias de móvil, borras la app o el iPhone borra datos, los recuperas solos.
          </p>
          <p className="small muted" style={{ marginTop: 8 }}>Se sube sola en cada cambio y al abrir la app baja la versión más reciente. Funciona sin internet y sube lo pendiente cuando vuelve la conexión.</p>
        </div>
        <div className="card">
          <div className="bold">Activarla (2 minutos, solo una vez)</div>
          <ol className="list-steps small" style={{ marginTop: 6 }}>
            <li>Pulsa el botón de abajo. Se abre GitHub (inicia sesión si te lo pide).</li>
            <li>En <b>Expiration</b> elige <b>No expiration</b>. Deja marcada solo la casilla <b>gist</b>.</li>
            <li>Baja del todo y pulsa <b>Generate token</b>.</li>
            <li>Copia el código que empieza por <b>ghp_</b> y pégalo aquí.</li>
          </ol>
          <a className="btn full" style={{ marginTop: 10 }} href={TOKEN_URL} target="_blank" rel="noreferrer"><Icon name="up" size={18} /> Crear código en GitHub</a>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Código (token)</label>
            <input value={token} placeholder="ghp_…" autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={(e) => setToken(e.target.value)} />
          </div>
          {(err || c.error) && <p className="small" style={{ color: 'var(--bad)', marginTop: 8 }}>{err || c.error}</p>}
          <button className="btn primary big" style={{ marginTop: 12 }} disabled={busy || token.trim().length < 20} onClick={async () => {
            setBusy(true); setErr(null);
            try {
              const r = await connect(token);
              toast(r.restored ? `Datos recuperados (${r.sessions} entrenamientos)` : 'Copia en la nube activada');
              setToken('');
            } catch (e) { setErr((e as Error).message); }
            setBusy(false);
          }}>{busy ? 'Conectando…' : 'Activar copia en la nube'}</button>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            El código solo permite crear "gists" (notas) en tu GitHub, no toca tus repositorios. Se guarda solo en este móvil. La copia es un gist secreto: no aparece en tu perfil ni en buscadores.
          </p>
        </div>
      </div>
    );
  }

  const url = gistUrl();
  return (
    <div className="stack">
      <div className="card">
        <div className="row between"><span className="bold">Estado</span><CloudPill /></div>
        <div className="small muted" style={{ marginTop: 8 }}>Cuenta: {c.user ?? '—'} · Última copia: {ago(c.lastSync)}</div>
        {c.status === 'error' && <p className="small" style={{ color: 'var(--bad)', marginTop: 8 }}>{c.error} Si el código ha caducado, desconecta y crea otro.</p>}
        <p className="small" style={{ marginTop: 10 }}>Se guarda sola en cada cambio. No tienes que hacer nada.</p>
      </div>
      <button className="btn full" onClick={async () => { await pull(); await push(); toast('Sincronizado'); }}><Icon name="swap" size={18} /> Sincronizar ahora</button>
      {url && <a className="btn full" href={url} target="_blank" rel="noreferrer">Ver la copia en GitHub</a>}
      <button className="btn ghost danger full" onClick={() => confirm('¿Desconectar la nube? Tus datos se quedan en el móvil y la copia en GitHub no se borra.') && disconnect()}>Desconectar</button>
    </div>
  );
}
