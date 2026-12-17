import { getTranslations } from 'next-intl/server';
import Logo, { Coche, Rature } from '../logo';

/**
 * Scene 1: the product in one sentence and one picture. The picture is the corrected lesson sheet, complete from the
 * first paint: what was said, the correction, the exercise made from it. It is the opening element of the slide transition ([data-ecran]).
 */
export default async function Ouverture() {
  const t = await getTranslations('projet-motapli');
  const [je, veux, suite] = t.raw('ouverture.feuille.phrase') as string[];
  const infos = t.raw('ouverture.infos') as string[];
  const choix = t.raw('outil.joue.choix') as string[];
  return (
    <section id="ouverture" className="pj-piste mp-s1" data-scene data-theme="papier" aria-labelledby="mp-h1">
      <div className="pj-calque">
        <div className="mp-s1-in">
          <div className="mp-s1-txt">
            <h1 className="mp-titre" id="mp-h1"><Logo className="mp-logo" /><span>{t('ouverture.titre')}</span></h1>
            <p className="mp-lede">{t('ouverture.lede')}</p>
            <p className="mp-auteur">{t('ouverture.auteur')}</p>
            <p className="pj-infos">{infos.map((x) => <span key={x}>{x}</span>)}</p>
          </div>
          {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
          <div className="mp-feuille" id="mp-feuille" data-ecran suppressHydrationWarning>
            <p className="sr-only">{t('ouverture.feuille.sr')}</p>
            <div className="mp-f-in" aria-hidden="true">
              <p className="mp-f-lecon">{t('ouverture.feuille.lecon')}</p>
              <div className="mp-f-corr">
                <p className="mp-f-avant">{t('ouverture.feuille.avant')}</p>
                <p className="mp-phrase">
                  {je} <span className="mp-mot"><span className="mp-veux">{veux}<Rature /></span><em className="mp-corr">{t('ouverture.feuille.correction')}</em></span> {suite}
                </p>
                <p className="mp-note">{t('ouverture.feuille.note')}</p>
              </div>
              <div className="mp-f-ex">
                <p className="mp-f-ex-t"><b>{t('outil.joue.titre')}</b> {t('outil.joue.consigne')}</p>
                <ul className="mp-choix mp-choix-l">
                  {choix.map((c, i) => <li key={c} className={i === 1 ? 'mp-choisi' : undefined}>{c}{i === 1 ? <Coche className="mp-coche-s" /> : null}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
