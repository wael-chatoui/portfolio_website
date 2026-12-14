import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';

type Props = {
  /** The live card (pinned scenes): both pages and both lists are rendered, main.ts drives them. */
  live?: boolean;
  /** Static card: the page shown. */
  vue?: 'log' | 'prog';
  /** Static card: repetitions of the first set (10 or 12). */
  reps?: 10 | 12;
  /** Static card: the list shown under the tabs. */
  tab?: 'exo' | 'muscle';
  /** Static progression page: the session read (0 to 2). */
  sel?: 0 | 1 | 2;
};

const CHEVRON = (
  <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const PLAY = (
  <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M3.2 2.2v7.6L9.6 6z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
);

// Made-up data of the public demo: bench press 10 x 20, row 8 x 22.5; progression 10 x 20, 12 x 20, 10 x 22.5.
const SEANCES = [
  { r: 10, c: 20, v: 200, h: 0.83 },
  { r: 12, c: 20, v: 240, h: 1 },
  { r: 10, c: 22.5, v: 225, h: 0.94 },
] as const;

/**
 * The central object of the Fluide presentation: the narrow notebook card of the demo, rebuilt in HTML/CSS.
 * Two pages side by side (the session with its volume, the progression timeline). Numbers are written by main.ts
 * when the card is live (class fl-live); a static card is rendered by props.
 */
export default async function Carte({ live = false, vue = 'log', reps = 10, tab = 'exo', sel = 2 }: Props) {
  const t = await getTranslations('projet-fluide');
  const dec = (await getLocale()) === 'en' ? '.' : ',';
  const n = (v: number) => String(v).replace('.', dec);
  const m = (k: string) => t(`maquette.${k}`);
  const v1 = reps * 20;
  const total = v1 + 180;
  const pg = vue === 'prog' ? 1 : 0;
  const style = { '--pg': live ? 0 : pg, '--tab': live ? 0 : tab === 'muscle' ? 1 : 0 } as CSSProperties;
  const lignesExo = [[m('n1'), n(v1), 'fl-v1'], [m('n2'), '180', '']] as const;
  const lignesMus = [[m('pect'), n(v1), 'fl-v1'], [m('dors'), '180', '']] as const;
  const liste = (lignes: readonly (readonly string[])[], cls: string) => (
    <ul className={`fl-lignes ${cls}`}>
      {lignes.map(([nom, val, k]) => (
        <li key={nom}><span>{nom}</span><span><b className={k}>{val}</b> {m('kg')}</span></li>
      ))}
    </ul>
  );
  return (
    <div className={`fl-carte${live ? ' fl-live' : ''}`} style={style} data-sel={live ? 2 : sel}>
      <i className="fl-ruban" aria-hidden="true" />
      <div className="fl-pages">
      {(live || vue === 'log') && (
        <section className="fl-pg fl-pg-log">
          <header className="fl-c-tete">
            <h3 className="fl-c-titre">{m('titre')}</h3>
            <p className="fl-c-type"><i className="fl-pastille" aria-hidden="true" />{m('type')} · {m('donnees')}</p>
          </header>
          <div className="fl-sets">
            {[{ e: m('ex1'), nom: m('n1'), r: String(reps), c: '20', id: 'a' }, { e: m('ex2'), nom: m('n2'), r: '8', c: n(22.5), id: 'b' }].map((s) => (
              <div className="fl-set" key={s.id}>
                <p className="fl-lab">{s.e}</p>
                <div className="fl-ligne">
                  <span className="fl-nom">{s.nom}{CHEVRON}</span>
                  <span className="fl-chp"><small>{m('reps')}</small><b className={`fl-in fl-in-r${s.id}`}>{s.r}</b></span>
                  <span className="fl-chp"><small>{m('charge')}</small><b className={`fl-in fl-in-c${s.id}`}>{s.c}</b></span>
                </div>
              </div>
            ))}
          </div>
          <div className="fl-bilan">
            <div className="fl-onglets">
              <span className="fl-ong fl-ong-0">{m('tabExo')}</span>
              <span className="fl-ong fl-ong-1">{m('tabMuscle')}</span>
              <i className="fl-souligne" aria-hidden="true" />
            </div>
            <div className="fl-listes">
              {(live || tab === 'exo') && liste(lignesExo, 'fl-l-exo')}
              {(live || tab === 'muscle') && liste(lignesMus, 'fl-l-mus')}
            </div>
            <p className="fl-total">
              <span>{m('total')}</span>
              <strong><b className="fl-tot">{n(total)}</b> <small>{m('kg')}</small><em className="fl-delta" aria-hidden="true">+40</em></strong>
            </p>
          </div>
        </section>
      )}
      {(live || vue === 'prog') && (
        <section className="fl-pg fl-pg-prog">
          <header className="fl-c-tete fl-c-tete-p">
            <div>
              <h3 className="fl-c-titre">{m('n1')}</h3>
              <p className="fl-c-type">{m('seances')}</p>
            </div>
            <span className="fl-lire">{PLAY}{m('lire')}</span>
          </header>
          <div className="fl-barres">
            {SEANCES.map((s, i) => (
              <div className="fl-bar" key={i} data-i={i} style={{ '--h': s.h } as CSSProperties}>
                <span className="fl-bv"><b>{n(s.v)}</b> {m('kg')}</span>
                <i />
              </div>
            ))}
          </div>
          <ol className="fl-frise">
            {SEANCES.map((s, i) => (
              <li key={i} data-i={i}><i>{String(i + 1).padStart(2, '0')}</i><span>{m('seance')} {i + 1}</span></li>
            ))}
          </ol>
          <div className="fl-res">
            <p className="fl-res-t">{m('plus')}</p>
            <p className="fl-res-f">
              {SEANCES.map((s, i) => (
                <span key={i} className="fl-res-s" data-i={i}><b>{s.r}</b> <small>{m('repsCourt')}</small> × <b>{n(s.c)}</b> <small>{m('kg')}</small> = <b>{n(s.v)}</b> <small>{m('kg')}</small></span>
              ))}
            </p>
          </div>
        </section>
      )}
      </div>
    </div>
  );
}
