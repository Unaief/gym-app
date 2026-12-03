import { useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_DATA, replaceAll, useData } from '../../store';
import { CloudPanel, CloudPill } from '../../components/Cloud';
import { Icon } from '../../components/ui';
import { forceUpdate } from '../../updater';
import { Stopwatch, Countdown, PlateCalc } from './Tools';
import { Routines } from './Routines';
import { Catalog } from './Catalog';
import { SettingsCard } from './SettingsCard';
import { BackupCard } from './BackupCard';

export type MoreView = 'routines' | 'catalog' | 'tools' | 'plates' | 'cloud';

function MenuItem({ icon, title, sub, onClick }: { icon: string; title: string; sub: ReactNode; onClick: () => void }) {
  return (
    <button className="card tap row between" onClick={onClick}>
      <span className="row"><Icon name={icon} /> <span><b>{title}</b><div className="small muted">{sub}</div></span></span>
      <Icon name="next" />
    </button>
  );
}

function SubPage({ onBack, title, subtitle, children }: { onBack: () => void; title?: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="screen">
      <button className="btn sm" onClick={onBack}><Icon name="back" size={16} /> Volver</button>
      {title && <h1 className="title" style={{ marginTop: 12 }}>{title}</h1>}
      {subtitle && <div className="subtitle">{subtitle}</div>}
      {children}
    </div>
  );
}

export function More({ toast, initialView, onViewUsed }: { toast: (t: string) => void; initialView?: MoreView | null; onViewUsed?: () => void }) {
  const d = useData();
  const [view, setView] = useState<MoreView | 'menu'>(initialView ?? 'menu');
  useEffect(() => { if (initialView) onViewUsed?.(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const back = () => setView('menu');

  switch (view) {
    case 'routines':
      return <Routines onBack={back} toast={toast} />;
    case 'catalog':
      return <SubPage onBack={back}><Catalog /></SubPage>;
    case 'tools':
      return (
        <SubPage onBack={back} title="Cronómetro">
          <div className="section-h section">Cronómetro</div>
          <Stopwatch />
          <div className="section-h section">Temporizador</div>
          <Countdown />
        </SubPage>
      );
    case 'plates':
      return <SubPage onBack={back} title="Calculadora de discos" subtitle="Qué discos poner en cada lado de la barra"><div className="section"><PlateCalc /></div></SubPage>;
    case 'cloud':
      return <SubPage onBack={back} title="Copia en la nube"><div className="section"><CloudPanel toast={toast} /></div></SubPage>;
  }

  const activeName = d.routines?.find((r) => r.id === d.activeRoutineId)?.name ?? '—';
  return (
    <div className="screen">
      <h1 className="title">Más</h1>

      <div className="section stack">
        <MenuItem icon="edit" title="Mis rutinas" sub={`Activa: ${activeName} · crear, editar, cambiar`} onClick={() => setView('routines')} />
        <MenuItem icon="dumbbell" title="Ejercicios" sub="Fotos, técnica y ajustes de cada uno" onClick={() => setView('catalog')} />
        <MenuItem icon="timer" title="Cronómetro y temporizador" sub="Para cualquier cosa, sin salir de la app" onClick={() => setView('tools')} />
        <MenuItem icon="swap" title="Calculadora de discos" sub="Qué discos poner en la barra" onClick={() => setView('plates')} />
        <MenuItem icon="up" title="Copia en la nube" sub={<CloudPill />} onClick={() => setView('cloud')} />
      </div>

      <div className="section">
        <div className="section-h">Ajustes</div>
        <SettingsCard />
      </div>

      <div className="section">
        <div className="section-h">Copia manual (archivo)</div>
        <BackupCard toast={toast} />
      </div>

      <div className="section">
        <div className="section-h">Instalar en el iPhone</div>
        <div className="card">
          <ol className="list-steps small">
            <li>Abre esta página en <b>Safari</b>.</li>
            <li>Pulsa el botón <b>Compartir</b> (cuadrado con flecha).</li>
            <li>Elige <b>Añadir a pantalla de inicio</b>.</li>
            <li>Ábrela siempre desde el icono: va a pantalla completa y funciona sin internet.</li>
          </ol>
        </div>
      </div>

      <div className="section">
        <button className="btn danger full" onClick={() => { if (confirm('¿Borrar TODOS los datos? No se puede deshacer.') && confirm('¿Seguro? Haz antes una copia si la quieres.')) { replaceAll(structuredClone(DEFAULT_DATA)); toast('Datos borrados'); } }}>
          <Icon name="trash" size={18} /> Borrar todos los datos
        </button>
        <p className="tiny muted center" style={{ marginTop: 14 }}>
          Fotos de ejercicios: Free Exercise DB (dominio público).<br />Gym App · versión del {__BUILD__}
        </p>
        <button className="btn ghost full muted" onClick={forceUpdate}>Buscar actualización</button>
      </div>
    </div>
  );
}
