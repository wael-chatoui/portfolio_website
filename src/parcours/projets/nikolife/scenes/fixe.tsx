import { getTranslations } from 'next-intl/server';
import { Bulle, Fiche, type BulleTextes, type FicheTextes } from '../fiche';
import { Formes, Voiture } from '../voitures';

/** Garage behind scenes 1 to 3 (inside .nk-monde, before the scenes), pinned mode only: door, lamp, floor, cars, and what scene 3 shows (label, price card, message). */
export default async function Fixe() {
  const t = await getTranslations('projet-nikolife');
  return (
    <>
      <Formes />
      <div className="nk-fixe" id="nk-fixe" aria-hidden="true">
        <i className="nk-porte" />
        <i className="nk-sol" />
        <div className="nk-lampe" id="nk-lampe"><i className="nk-cone" /><i className="nk-abat" /></div>
        <div className="nk-auto nk-auto-1" id="nk-auto-1"><Voiture n={5} /></div>
        <div className="nk-auto" id="nk-auto-2"><Voiture n={6} /></div>
        {[0, 1, 2, 3, 4, 5].map((n) => <div className="nk-auto nk-flotte" key={n}><Voiture n={n} /></div>)}
        <p className="nk-etiq" id="nk-etiq"><span /><b /></p>
        <p className="pj-mention nk-mention" id="nk-mention">{t('outil.illustration')}</p>
        <Fiche id="nk-fiche" f={t.raw('outil.fiche') as FicheTextes} />
        <Bulle id="nk-bulle" b={t.raw('outil.bulle') as BulleTextes} />
      </div>
    </>
  );
}
