import { getTranslations } from 'next-intl/server';
import Ecran from '../ecran';

const ETAT = { '--vl': '1', '--on': '1', '--q': '0', '--cap': '0', '--ask': '0', '--t': '0', '--dim': '0', '--bur': '0' };

/** Scene 1: opening. Title, lede, two status pills; the flat mode (no pin) shows the screen under the text. */
export default async function Ouverture() {
  const t = await getTranslations('projet-screen-ai-copilot');
  const puces = t.raw('ouverture.puces') as string[];
  return (
    <section id="ouverture" className="pj-piste bb-s1" data-scene data-theme="sombre" aria-labelledby="bb-h1">
      <div className="pj-calque">
        <p className="etiquette bb-k bb-k1">{t('ouverture.kicker')}</p>
        <div className="bb-s1-pile">
          <div className="bb-s1-g">
            <p className="bb-lede">{t('ouverture.lede')}</p>
          </div>
          <ul className="bb-s1-d">
            <li className="bb-puce"><i className="bb-led bb-led-pause" aria-hidden="true" />{puces[0]}</li>
            <li className="bb-puce"><i className="bb-led" aria-hidden="true" />{puces[1]}</li>
          </ul>
          <h1 className="bb-titre" id="bb-h1"><span className="bb-pre">{t('ouverture.pre')}</span> <span className="bb-nom">{t('ouverture.nom')}</span></h1>
        </div>
        <p className="bb-cue" aria-hidden="true"><span>{t('ouverture.defiler')}</span><i /></p>
      </div>
      <div className="bb-s1-plat" aria-hidden="true"><Ecran etat={ETAT} /></div>
    </section>
  );
}
