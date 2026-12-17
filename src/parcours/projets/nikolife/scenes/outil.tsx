import { getTranslations } from 'next-intl/server';
import { Bulle, Fiche, type BulleTextes, type FicheTextes } from '../fiche';
import { Voiture } from '../voitures';

/** Scene 3: how a customer books. Pinned: the captions, over the garage; flat (reduced motion, ?flat): four stacked pictures. */
export default async function Outil() {
  const t = await getTranslations('projet-nikolife');
  const leg = t.raw('outil.legendes') as string[];
  const vig = t.raw('outil.vignettes') as string[];
  const images = [
    <div className="nk-vf nk-vf-flotte" key="flotte"><Voiture n={0} /><Voiture n={1} /><Voiture n={2} /></div>,
    <div className="nk-vf nk-vf-choix" key="choix"><Voiture n={5} /></div>,
    <div className="nk-vf" key="fiche"><Fiche f={t.raw('outil.fiche') as FicheTextes} /></div>,
    <div className="nk-vf" key="bulle"><Bulle b={t.raw('outil.bulle') as BulleTextes} /></div>,
  ];
  return (
    <section id="outil" className="pj-piste nk-s3" data-scene data-theme="sombre" aria-labelledby="nk-h3" aria-describedby="nk-transcript">
      <h2 className="nk-titre2 nk-h3" id="nk-h3">{t('outil.titre')}</h2>
      <div className="pj-calque nk-legs">
        {leg.map((l) => <h3 className="nk-leg" key={l}>{l}</h3>)}
      </div>
      <ol className="nk-story">
        {leg.map((l, i) => (
          <li key={l}><div role="img" aria-label={vig[i]}>{images[i]}</div><h3 className="nk-leg">{l}</h3></li>
        ))}
        <li className="pj-mention">{t('outil.illustration')}</li>
      </ol>
      <p className="nk-transcript" id="nk-transcript">{t('outil.transcript')}</p>
    </section>
  );
}
