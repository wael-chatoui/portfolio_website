import { getTranslations } from 'next-intl/server';
import { SPRITES } from '../sprites';
import { Bulle, Fiche, type BulleTextes, type FicheTextes } from '../fiche';

// Runs while the page streams in, before first paint and before hydration: hides the opening texts (html.nk-attente)
// until main.ts plays the entrance, as the prototype did once its script ran; nk-venue keeps the screen lit when the
// visitor comes from the home. The timer is a failsafe if the effect never starts.
const avantPeinture = `(function(){var r=document.documentElement;if(r.classList.contains('pj-pin')){r.classList.add('nk-attente');var f=document.referrer;if(f&&f.indexOf(location.origin)===0&&/^\\/?(#.*)?$/.test(f.replace(location.origin,'').split('?')[0]))r.classList.add('nk-venue');setTimeout(function(){r.classList.remove('nk-attente')},6000)}})()`;

/** Pinned layer of scenes 1 to 3 (inside .nk-monde, before the scenes): the garage canvas, the car label, the price card and the message. */
export default async function Fixe() {
  const t = await getTranslations('projet-nikolife');
  return (
    <>
      <svg className="nk-sprites" width="0" height="0" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: SPRITES }} />
      <canvas className="nk-gl" id="nk-gl" aria-hidden="true" />
      <div className="nk-fixe" id="nk-fixe" aria-hidden="true">
        <p className="nk-etiq" id="nk-etiq"><i /><span id="nk-etiq-t">{(t.raw('outil.flotte') as string[])[0]}</span></p>
        <p className="nk-ill3 etiquette" id="nk-ill3"><i className="nk-led" />{t('outil.illustration')}<span className="nk-ill3-b">{t('outil.illustrationSuite')}</span></p>
        <Fiche live f={t.raw('outil.fiche') as FicheTextes} />
        <Bulle live b={t.raw('outil.bulle') as BulleTextes} />
      </div>
      <script dangerouslySetInnerHTML={{ __html: avantPeinture }} />
    </>
  );
}
