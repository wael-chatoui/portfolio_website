import { getTranslations } from 'next-intl/server';
import { Rature } from '../logo';

/** Scene 2: the need, on a wall. A planner hangs by the window: Monday's correction fades as the week passes, the same mistake comes back. */
export default async function Besoin() {
  const t = await getTranslations('projet-motapli');
  const lede = t.raw('besoin.lede') as string[];
  const [je, veux, suite] = t.raw('besoin.phraseA') as string[];
  const semaine = t.raw('besoin.semaine') as string[];
  return (
    <section id="besoin" className="pj-piste mp-s2" data-scene data-theme="papier" aria-labelledby="mp-h2">
      <div className="pj-calque">
        <div className="mp-mur" aria-hidden="true"><i className="mp-soleil" /><i className="mp-soir" /><i className="mp-plinthe" /></div>
        <div className="mp-s2-in">
          <div className="mp-s2-txt">
            <p className="etiquette mp-k">{t('besoin.kicker')}</p>
            <h2 className="mp-t2" id="mp-h2">{t('besoin.titre')}</h2>
            {lede.map((p, i) => <p key={i} className="mp-lede">{p}</p>)}
          </div>
          <div className="mp-sem" aria-hidden="true">
            <i className="mp-clou" />
            <div className="mp-plan">
              <div className="mp-plan-tete">
                <b className="t-chiffre mp-n" />
                <span className="etiquette">{t('besoin.jours')}</span>
              </div>
              <ol className="mp-plan-jours">
                {semaine.map((j, i) => (
                  <li key={i} className={i === 0 ? 'mp-jr mp-jr-a' : i === semaine.length - 1 ? 'mp-jr mp-jr-b' : 'mp-jr'} style={{ ['--i' as string]: i }}>
                    <span className="mp-jr-n">{j}</span>
                    {i === 0 ? (
                      <div className="mp-note-a mp-post">
                        <p className="etiquette mp-post-k">{t('besoin.feuilleA')} · {t('besoin.avantA')}</p>
                        <p className="mp-fe-ph">{je}<span className="mp-mot"><span className="mp-veux">{veux}<Rature /></span><em className="mp-corr">{t('besoin.corrA')}</em></span>{suite}</p>
                      </div>
                    ) : i === semaine.length - 1 ? (
                      <div className="mp-note-b mp-post">
                        <p className="etiquette mp-post-k">{t('besoin.feuilleB')}</p>
                        <p className="mp-fe-ph"><mark>{t('besoin.phraseB')}</mark></p>
                        <p className="mp-fe-note">{t('besoin.noteB')}</p>
                      </div>
                    ) : (
                      <i className="mp-xx" />
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <p className="mp-ill2 etiquette">{t('besoin.illustration')}</p>
          </div>
          <p className="sr-only">{t('besoin.sr')}</p>
        </div>
      </div>
    </section>
  );
}
