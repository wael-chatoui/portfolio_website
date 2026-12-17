import { getTranslations } from 'next-intl/server';
import Logo, { Coche, Rature } from '../logo';

/** Scene 1: the product in one line. The sheet is the opening element of the slide transition ([data-ecran]). */
export default async function Ouverture() {
  const t = await getTranslations('projet-motapli');
  const [je, veux, suite] = t.raw('ouverture.feuille.phrase') as string[];
  return (
    <section id="ouverture" className="pj-piste mp-s1" data-scene data-theme="papier" aria-labelledby="mp-h1">
      <div className="pj-calque">
        {/* the desk: wood, window light, and what lies on it (pure decoration) */}
        <div className="mp-bureau" aria-hidden="true">
          <i className="mp-bois" /><i className="mp-jour" />
          <i className="mp-regle-o" />
          <i className="mp-gomme" /><i className="mp-crayon" /><i className="mp-stylo" />
          <span className="mp-tasse"><i /><i /><i /></span>
          <i className="mp-ombre-o" />
        </div>
        <div className="mp-s1-in">
          <div className="mp-s1-txt">
            <p className="etiquette mp-k">{t('ouverture.kicker')}</p>
            <h1 className="mp-titre" id="mp-h1"><Logo className="mp-logo" /><span>{t('ouverture.titre')}</span></h1>
            <p className="mp-lede">{t('ouverture.lede')}</p>
            <p className="mp-auteur">{t('ouverture.auteur')}</p>
            <ul className="mp-puces">
              <li className="mp-puce"><i className="pj-led" aria-hidden="true" />{t('ouverture.enLigne')}</li>
              <li className="mp-ill">{t('ouverture.illustration')}</li>
            </ul>
          </div>
          {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
          <div className="mp-feuille" id="mp-feuille" data-ecran suppressHydrationWarning>
            <p className="sr-only">{t('ouverture.feuille.sr')}</p>
            <div aria-hidden="true">
              <p className="etiquette mp-f-etiq">{t('ouverture.feuille.etiquette')}</p>
              <p className="mp-f-avant">{t('ouverture.feuille.avant')}</p>
              <p className="mp-phrase">
                <span>{je}</span>{' '}
                <span className="mp-mot"><span className="mp-veux">{veux}<Rature /></span><em className="mp-corr">{t('ouverture.feuille.correction')}</em></span>{' '}
                <span>{suite}</span>
              </p>
              <p className="mp-note">{t('ouverture.feuille.note')}</p>
              <p className="mp-marge">{t('ouverture.feuille.marge')}</p>
              <Coche className="mp-coche" />
            </div>
          </div>
        </div>
        <p className="mp-cue" aria-hidden="true"><span>{t('ouverture.defiler')}</span><i /></p>
      </div>
    </section>
  );
}
