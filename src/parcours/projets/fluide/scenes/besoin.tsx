import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';

type Cas = { t: string; d: string };

const COCHE = (
  <svg viewBox="0 0 12 12" focusable="false"><path d="m2.4 6.4 2.4 2.4 4.8-5.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/**
 * Scene 2: the need, on a made-up week. The three cases light up in turn while the week changes (main.ts writes --a, --b and --d on the
 * section). Without the scroll, the week shows the three changes at once: the swapped exercise, the added session, the shifted days.
 */
export default async function Besoin() {
  const t = await getTranslations('projet-fluide');
  const cas = t.raw('besoin.cas') as Cas[];
  const jours = t.raw('besoin.jours') as string[];
  const [couche, rowing] = [t('maquette.n1'), t('maquette.n2')];
  const ligne = (row: number) => ({ '--row': row }) as CSSProperties;
  return (
    <section id="besoin" className="pj-piste fl-s2" data-scene data-theme="sombre" aria-labelledby="fl-h2">
      <div className="pj-calque">
        <div className="fl-s2-in">
          <div className="fl-s2-txt">
            <h2 className="fl-t" id="fl-h2">{t('besoin.titre')}</h2>
            <ul className="fl-cas">
              {cas.map((c) => <li key={c.t}><h3>{c.t}</h3><p>{c.d}</p></li>)}
            </ul>
            <p className="fl-p">{t('besoin.texte')}</p>
            <p className="pj-mention">{t('besoin.illustration')}</p>
          </div>
          <div className="fl-sem" aria-hidden="true">
            <ol className="fl-jours">{jours.map((j) => <li key={j}>{j}</li>)}</ol>
            <i className="fl-prevu" style={ligne(0)} />
            <i className="fl-prevu" style={ligne(2)} />
            <p className="fl-tuile" style={ligne(0)}><s>{couche}</s><b>{rowing}</b>{COCHE}</p>
            <p className="fl-tuile" style={ligne(2)}><span>{couche}, {rowing}</span>{COCHE}</p>
            <p className="fl-tuile fl-tuile-plus" style={ligne(4)}><span>{couche}</span>{COCHE}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
