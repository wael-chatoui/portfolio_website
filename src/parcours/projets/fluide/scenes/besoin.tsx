import { getTranslations } from 'next-intl/server';
import Semaine from '../semaine';

type Chg = { t: string; d: string };

/** Scene 2: the need. Three changes, lit one after the other while the week moves (main.ts). */
export default async function Besoin() {
  const t = await getTranslations('projet-fluide');
  const chg = t.raw('besoin.changements') as Chg[];
  return (
    <section id="besoin" className="pj-piste fl-s2" data-scene data-theme="sombre" aria-labelledby="fl-h2">
      <div className="pj-calque">
        <div className="fl-s2-txt">
          <p className="etiquette fl-k">{t('besoin.kicker')}</p>
          <h2 className="fl-titre2" id="fl-h2">{t('besoin.titre')}</h2>
          <p className="fl-lede">{t('besoin.lede')}</p>
          <ol className="fl-chg" id="fl-chg">
            {chg.map((c, i) => (
              <li key={i} data-i={i}>
                <span className="fl-chg-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <div><h3>{c.t}</h3><p>{c.d}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="fl-s2-plat" aria-hidden="true"><Semaine /></div>
    </section>
  );
}
