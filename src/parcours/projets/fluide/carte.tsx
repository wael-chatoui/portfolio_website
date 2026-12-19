import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';

type Props = {
  /**
   * What the scroll does to the card in scene 3 (--t, 0 to 1 ; without it, the final state).
   * saisir: the first set goes from 10 to 12 reps and the totals follow. lire: the same total, by exercise then by muscle.
   * suivre: the three sessions are read one by one. comprendre: the third one, heavier, for a smaller total.
   * Left out (opening): the session as it opens in the demo, nothing moves.
   */
  etape?: 'saisir' | 'lire' | 'suivre' | 'comprendre';
};

const CHEVRON = (
  <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const LECTURE = (
  <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M3.2 2.2v7.6L9.6 6z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
);

// Made-up data of the public demo: bench press 10 x 20, row 8 x 22.5 ; progression 10 x 20, 12 x 20, 10 x 22.5. h: height of the bar.
const SEANCES = [
  { r: 10, c: 20, v: 200, h: 0.83 },
  { r: 12, c: 20, v: 240, h: 1 },
  { r: 10, c: 22.5, v: 225, h: 0.94 },
] as const;

/**
 * The card of the product, rebuilt in HTML and CSS from the public demo: a session and its volume, or the progression of one exercise.
 * Pure markup, hidden from assistive technology: each scene says in words what the card shows.
 */
export default async function Carte({ etape }: Props) {
  const t = await getTranslations('projet-fluide');
  const dec = (await getLocale()) === 'en' ? '.' : ',';
  const n = (v: number) => String(v).replace('.', dec);
  const m = (k: string) => t(`maquette.${k}`);
  const kg = m('kg');
  /** A number that depends on the first set: the value with 10 reps, then the value with 12. */
  const nombre = (avant: number, apres: number) =>
    etape === 'saisir' ? (
      <span className="fl-nb"><span className="fl-nb-a">{n(avant)}</span><span className="fl-nb-b">{n(apres)}</span></span>
    ) : n(etape ? apres : avant);
  const liste = (lignes: [string, React.ReactNode][], cls: string) => (
    <ul className={cls}>{lignes.map(([nom, v]) => <li key={nom}><span>{nom}</span><span><b>{v}</b> {kg}</span></li>)}</ul>
  );

  if (etape === 'suivre' || etape === 'comprendre') {
    return (
      <div className={`fl-carte fl-c-${etape}`} aria-hidden="true">
        <div className="fl-pg">
          <div className="fl-haut fl-haut-p">
            <div className="fl-c-tete">
              <p className="fl-c-titre">{m('n1')}</p>
              <p className="fl-lire">{LECTURE}{m('lire')}</p>
            </div>
            <p className="fl-c-sous">{m('seances')}</p>
            <ul className="fl-barres">
              {SEANCES.map((s, i) => (
                <li key={i} style={{ '--h': s.h, '--i': i } as CSSProperties}>
                  <span className="fl-bv"><b>{n(s.v)}</b> {kg}</span>
                  <i />
                  <span className="fl-bs">{m('seance')} {i + 1}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="fl-bas fl-bas-p">
            <p className="fl-res-t">{m('plus')}</p>
            <div className="fl-res">
              {SEANCES.map((s, i) => (
                <p key={i} style={{ '--i': i } as CSSProperties}>
                  <b>{s.r}</b> {m('repsCourt')} × <b className="fl-res-c">{n(s.c)}</b> {kg} = <b>{n(s.v)}</b> {kg}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const series = [
    { e: m('ex1'), nom: m('n1'), r: nombre(10, 12), c: n(20) },
    { e: m('ex2'), nom: m('n2'), r: n(8), c: n(22.5) },
  ];
  return (
    <div className={`fl-carte${etape ? ` fl-c-${etape}` : ''}`} aria-hidden="true">
      <div className="fl-pg">
        <div className="fl-haut">
          <div className="fl-c-tete">
            <p className="fl-c-titre">{m('titre')}</p>
            <p className="fl-c-type">{m('type')}</p>
          </div>
          <p className="fl-c-sous">{m('donnees')}</p>
          {series.map((s, i) => (
            <div className={`fl-serie fl-serie-${i + 1}`} key={s.e}>
              <p className="fl-lab">{s.e}</p>
              <p className="fl-lab">{m('reps')}</p>
              <p className="fl-lab">{m('charge')}</p>
              <p className="fl-champ">{s.nom}{CHEVRON}</p>
              <p className="fl-champ fl-champ-r">{s.r}</p>
              <p className="fl-champ">{s.c}</p>
            </div>
          ))}
        </div>
        <div className="fl-bas">
          <div className="fl-onglets"><span>{m('tabExo')}</span><span>{m('tabMuscle')}</span></div>
          <div className="fl-listes">
            {liste([[m('n1'), nombre(200, 240)], [m('n2'), n(180)]], 'fl-l-exo')}
            {etape === 'lire' ? liste([[m('pect'), nombre(200, 240)], [m('dors'), n(180)]], 'fl-l-mus') : null}
          </div>
          <div className="fl-total">
            <p>{m('total')}<br />{m('calcul')}</p>
            {etape === 'saisir' ? <p className="fl-delta">+40 {kg}</p> : null}
            <p className="fl-tot"><b>{nombre(380, 420)}</b> {kg}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
