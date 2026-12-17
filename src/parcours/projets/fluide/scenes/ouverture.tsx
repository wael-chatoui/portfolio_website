import { getTranslations } from 'next-intl/server';
import Carte from '../carte';

/**
 * Scene 1: the product in one sentence and one picture. The picture is the session card of the demo, straight and complete from the
 * first paint: two sets, their volume, the total. It is the opening element of the slide transition ([data-ecran]).
 */
export default async function Ouverture() {
  const t = await getTranslations('projet-fluide');
  const infos = t.raw('ouverture.infos') as string[];
  return (
    <section id="ouverture" className="pj-piste fl-s1" data-scene data-theme="sombre" aria-labelledby="fl-h1">
      <div className="pj-calque">
        <div className="fl-s1-in">
          <div className="fl-s1-txt">
            <h1 className="fl-titre" id="fl-h1">{t('ouverture.titre').replace('.', '')}<span className="fl-point">.</span></h1>
            <p className="fl-lede">{t('ouverture.lede')}</p>
            <p className="fl-precision">{t('ouverture.precision')}</p>
            <p className="pj-infos">{infos.map((x) => <span key={x}>{x}</span>)}</p>
          </div>
          {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
          <div className="fl-pose" id="fl-carte" data-ecran suppressHydrationWarning>
            <p className="sr-only">{t('ouverture.carte')}</p>
            <Carte />
          </div>
        </div>
      </div>
    </section>
  );
}
