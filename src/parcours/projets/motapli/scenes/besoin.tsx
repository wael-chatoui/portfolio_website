import { getTranslations } from 'next-intl/server';
import { Rature } from '../logo';

/** Scene 2: the need, on the week's planner. Monday's correction stays on Monday: the days are crossed off and the same mistake comes back. */
export default async function Besoin() {
  const t = await getTranslations('projet-motapli');
  const texte = t.raw('besoin.texte') as string[];
  const [je, veux, suite] = t.raw('besoin.phraseA') as string[];
  const semaine = t.raw('besoin.semaine') as string[];
  const fin = semaine.length - 1;
  return (
    <section id="besoin" className="pj-piste mp-s2" data-scene data-theme="papier" aria-labelledby="mp-h2">
      <div className="pj-calque">
        <div className="mp-s2-in">
          <div className="mp-s2-txt">
            <h2 className="mp-t" id="mp-h2">{t('besoin.titre')}</h2>
            {texte.map((p) => <p key={p} className="mp-p">{p}</p>)}
            <p className="pj-mention">{t('besoin.illustration')}</p>
          </div>
          <p className="sr-only">{t('besoin.sr')}</p>
          <div className="mp-plan" aria-hidden="true">
            <p className="mp-plan-tete">{t('besoin.jours')}</p>
            <ol className="mp-plan-jours">
              {semaine.map((j, i) => (
                <li key={i} className={i === 0 || i === fin ? 'mp-jr mp-jr-c' : 'mp-jr'} style={{ ['--i' as string]: i }}>
                  <span className="mp-jr-n">{j}</span>
                  {i === 0 ? (
                    <div className="mp-cours mp-cours-a">
                      <p className="mp-cours-k">{t('besoin.coursA')}</p>
                      <p className="mp-cours-ph">{je}<span className="mp-mot"><span className="mp-veux">{veux}<Rature /></span><em className="mp-corr">{t('besoin.corrA')}</em></span>{suite}</p>
                    </div>
                  ) : i === fin ? (
                    <div className="mp-cours mp-cours-b">
                      <p className="mp-cours-k">{t('besoin.coursB')}</p>
                      <p className="mp-cours-ph"><mark>{t('besoin.phraseB')}</mark></p>
                    </div>
                  ) : (
                    <i className="mp-xx" />
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
