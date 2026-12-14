import { getTranslations } from 'next-intl/server';
import { Rature } from '../logo';

/** Scene 2: the need. Monday's correction fades through the week, the same mistake comes back at the next class. */
export default async function Besoin() {
  const t = await getTranslations('projet-motapli');
  const lede = t.raw('besoin.lede') as string[];
  const [je, veux, suite] = t.raw('besoin.phraseA') as string[];
  const semaine = t.raw('besoin.semaine') as string[];
  return (
    <section id="besoin" className="pj-piste mp-s2" data-scene data-theme="papier" aria-labelledby="mp-h2">
      <div className="pj-calque">
        <div className="mp-s2-in">
          <div className="mp-s2-txt">
            <p className="etiquette mp-k">{t('besoin.kicker')}</p>
            <h2 className="mp-t2" id="mp-h2">{t('besoin.titre')}</h2>
            {lede.map((p, i) => <p key={i} className="mp-lede">{p}</p>)}
          </div>
          <div className="mp-sem" aria-hidden="true">
            <div className="mp-fe mp-fe-a">
              <p className="etiquette mp-fe-k">{t('besoin.feuilleA')}</p>
              <p className="mp-fe-sous etiquette">{t('besoin.avantA')}</p>
              <p className="mp-fe-ph">{je}<span className="mp-mot"><span className="mp-veux">{veux}<Rature /></span><em className="mp-corr">{t('besoin.corrA')}</em></span>{suite}</p>
            </div>
            <div className="mp-fe mp-fe-b">
              <p className="etiquette mp-fe-k">{t('besoin.feuilleB')}</p>
              <p className="mp-fe-ph"><mark>{t('besoin.phraseB')}</mark></p>
              <p className="mp-fe-note">{t('besoin.noteB')}</p>
            </div>
            <div className="mp-jours">
              <ol className="mp-jours-reg">{semaine.map((j, i) => <li key={i}><span>{j}</span></li>)}<li className="mp-jours-pion" /></ol>
              <p className="mp-jours-n"><b className="t-chiffre mp-n" /><span className="etiquette">{t('besoin.jours')}</span></p>
            </div>
            <p className="mp-ill2 etiquette">{t('besoin.illustration')}</p>
          </div>
          <p className="sr-only">{t('besoin.sr')}</p>
        </div>
      </div>
    </section>
  );
}
