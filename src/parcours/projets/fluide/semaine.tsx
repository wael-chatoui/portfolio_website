import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';

/**
 * The week of scene 2: seven ruled rows (days), a thread running down the margin, and four session tiles tied to it by a knot.
 * Live (pinned): main.ts moves the tiles (--row), swaps an exercise (--sw), adds a tile (--o) and shifts the week.
 * Static (flat mode): the week as it stands after the exercise swap and the added session.
 */
export default async function Semaine({ live = false }: { live?: boolean }) {
  const t = await getTranslations('projet-fluide');
  const jours = t.raw('besoin.jours') as string[];
  const tp = (k: string) => t(`besoin.tuiles.${k}`);
  const tuile = (id: string, row: number, nom: string, exos: React.ReactNode, extra: CSSProperties = {}) => (
    <li className="fl-tuile" id={live ? `fl-t-${id}` : undefined} data-k={id} style={{ '--row': row, ...extra } as CSSProperties}>
      <i className="fl-noeud" aria-hidden="true" />
      <strong>{nom}</strong>
      <span className="fl-exos">{exos}</span>
    </li>
  );
  return (
    <div className="fl-sem" id={live ? 'fl-sem' : undefined} style={{ '--th': 1 } as CSSProperties}>
      <div className="fl-sem-cadre">
        <ol className="fl-jours" aria-hidden="true">
          {jours.map((j) => <li key={j}><span>{j}</span></li>)}
        </ol>
        <i className="fl-fil" aria-hidden="true" />
        <ul className="fl-tuiles">
          {tuile('pect', 0, tp('pect.nom'), live ? (
            <span className="fl-sw"><span className="fl-av">{tp('pect.avant')}</span><span className="fl-ap">{tp('pect.apres')}</span></span>
          ) : <span className="fl-sw"><span className="fl-ap">{tp('pect.apres')}</span></span>, { '--sw': 1 } as CSSProperties)}
          {tuile('dos', 2, tp('dos.nom'), tp('dos.exos'))}
          {tuile('bras', 4, tp('bras.nom'), tp('bras.exos'))}
        </ul>
      </div>
      <p className="fl-sem-ill etiquette"><i className="fl-pastille" aria-hidden="true" />{t('besoin.illustration')}</p>
    </div>
  );
}
