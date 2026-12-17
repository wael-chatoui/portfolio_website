import { getTranslations } from 'next-intl/server';
import Carte from '../carte';
import Semaine from '../semaine';
import Decor from '../decor';

// Runs before first paint and before hydration: hides the opening (html.fl-attente) until main.ts plays the entrance.
// The timer is a failsafe if the effect never starts.
const avantPeinture = `(function(){var r=document.documentElement;if(r.classList.contains('pj-pin')){r.classList.add('fl-attente');setTimeout(function(){r.classList.remove('fl-attente')},6000)}})()`;

/**
 * Pinned layer of scenes 1 to 3 (inside .fl-monde, before the scenes): the warm light, the big outlined total,
 * the live card and the week. Everything is positioned by main.ts; CSS shows it only under html.pj-pin.
 */
export default async function Fixe() {
  const t = await getTranslations('projet-fluide');
  return (
    <>
      <div className="fl-fixe" id="fl-fixe" aria-hidden="true">
        <Decor />
        <div className="fl-lueur" id="fl-lueur" />
        <p className="fl-num" id="fl-num">380</p>
        <Semaine live />
        {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
        <div className="fl-carte-w" id="fl-carte-w" data-ecran suppressHydrationWarning>
          <Carte live />
        </div>
        <p className="fl-ill1 etiquette" id="fl-ill1"><i className="fl-pastille" />{t('outil.illustrationPlat')}</p>
      </div>
      <script dangerouslySetInnerHTML={{ __html: avantPeinture }} />
    </>
  );
}
