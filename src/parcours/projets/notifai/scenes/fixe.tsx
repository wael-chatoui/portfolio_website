import Image from 'next/image';
import Telephone from '../telephone';
import { getTranslations } from 'next-intl/server';

// Runs while the page streams in, before first paint and before hydration: hides the opening texts (html.nf-attente)
// until main.ts plays the entrance, as the prototype's end-of-body script did. The timer is a failsafe if the effect never starts.
const avantPeinture = `(function(){var r=document.documentElement;if(r.classList.contains('pj-pin')){r.classList.add('nf-attente');setTimeout(function(){r.classList.remove('nf-attente')},6000)}})()`;

/**
 * Pinned layer of scenes 1 to 3 (inside .nf-monde, before the scenes): the room canvas, the opening mirror
 * (the screen of the project row lands here during the slide transition), the frame, the shadow, the big "02"
 * and the live phone. Everything is positioned by main.ts; CSS shows it only under html.pj-pin.
 */
export default async function Fixe() {
  const t = await getTranslations('projet-notifai');
  return (
    <>
      <canvas className="nf-gl" id="nf-gl" aria-hidden="true" />
      <div className="nf-fixe" id="nf-fixe" aria-hidden="true">
        {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
        <div className="nf-miroir" id="nf-miroir" data-ecran suppressHydrationWarning>
          <Image src="/parcours/projects/notifai/accueil-bureau.jpg" width={1440} height={900} alt="" sizes="(max-width: 700px) 70vw, 540px" loading="eager" decoding="async" />
        </div>
        <div className="nf-cadre" id="nf-cadre"><i className="e1" /><i className="e2" /><i className="e3" /><i className="e4" /></div>
        <div className="nf-ombre" id="nf-ombre" />
        <p className="nf-num nf-num2 t-chiffre" id="nf-num2" aria-hidden="true" data-besoin="2">{t('besoin.numero')}</p>
        <div className="nf-tel-w" id="nf-tel-w">
          <p className="nf-cab" id="nf-cab"><i />{t('outil.cabine')}<b id="nf-badge">0</b></p>
          <p className="nf-ill3 etiquette" id="nf-ill3"><i className="nf-led" />{t('outil.illustrationTel')}</p>
          <Telephone live lk={1} ch={0} ag={0} bd={1} nd={1} messages={4} />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: avantPeinture }} />
    </>
  );
}
