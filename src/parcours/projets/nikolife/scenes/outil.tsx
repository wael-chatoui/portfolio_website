import { getTranslations } from 'next-intl/server';
import { Bulle, Fiche, type BulleTextes, type FicheTextes } from '../fiche';

type Legende = { k: string; t: string };

const Voiture = ({ cls, n }: { cls: string; n: number }) => (
  <svg className={`nk-voit ${cls}`} viewBox="0 0 1200 440" aria-hidden="true" focusable="false"><use href={`#nk-car-${n}`} /></svg>
);

const Texte = ({ l }: { l: Legende }) => (
  <div className="nk-vig-t"><p className="etiquette nk-vig-k">{l.k}</p><h3 className="nk-leg-t">{l.t}</h3></div>
);

/** Scene 3: the tool at work. Pinned: captions and ruler; flat (reduced motion, ?flat): five stacked vignettes. */
export default async function Outil() {
  const t = await getTranslations('projet-nikolife');
  const leg = t.raw('outil.legendes') as Legende[];
  const vig = t.raw('outil.vignettes') as string[];
  const fiche = t.raw('outil.fiche') as FicheTextes;
  const bulle = t.raw('outil.bulle') as BulleTextes;
  const lignes = t.raw('outil.transcript.lignes') as string[];
  return (
    <section id="outil" className="pj-piste nk-s3" data-scene data-theme="sombre" aria-labelledby="nk-h3" aria-describedby="nk-transcript">
      <div className="pj-calque" data-illustration={t('outil.illustrationPlat')}>
        <h2 className="etiquette nk-k nk-h3" id="nk-h3">{t('outil.etiquette')}</h2>
        <div className="nk-legs" id="nk-legs">
          {leg.map((l, i) => (
            <article className="nk-leg" data-i={i} key={i}><p className="etiquette nk-leg-k">{l.k}</p><h3 className="nk-leg-t">{l.t}</h3></article>
          ))}
        </div>
        <div className="nk-regle" id="nk-regle" aria-hidden="true">
          <i className="nk-regle-c" id="nk-regle-c" />
          {[0, 1, 2, 3, 4, 5].map((n) => <span className="nk-regle-n" key={n} />)}
        </div>
      </div>
      <ol className="nk-story">
        <li className="nk-vig">
          <div className="nk-vf nk-vf-a" role="group" aria-label={vig[0]}>
            <span className="nk-vf-s" /><Voiture cls="nk-vf-c1" n={0} /><Voiture cls="nk-vf-c2" n={1} /><Voiture cls="nk-vf-c3" n={2} />
          </div>
          <Texte l={leg[0]} />
        </li>
        <li className="nk-vig">
          <div className="nk-vf nk-vf-b" role="group" aria-label={vig[1]}><span className="nk-vf-s" /><Voiture cls="nk-vf-un" n={5} /></div>
          <Texte l={leg[1]} />
        </li>
        <li className="nk-vig">
          <div className="nk-vf nk-vf-c" role="group" aria-label={vig[2]}><Fiche f={fiche} /></div>
          <Texte l={leg[2]} />
        </li>
        <li className="nk-vig">
          <div className="nk-vf nk-vf-d" role="group" aria-label={vig[3]}><Bulle b={bulle} /></div>
          <Texte l={leg[3]} />
        </li>
        <li className="nk-vig">
          <div className="nk-vf nk-vf-e" role="group" aria-label={vig[4]}><span className="nk-vf-s" /><Voiture cls="nk-vf-sort" n={5} /></div>
          <Texte l={leg[4]} />
        </li>
      </ol>
      <div className="nk-transcript" id="nk-transcript">
        <h3>{t('outil.transcript.titre')}</h3>
        <ol>{lignes.map((l, i) => <li key={i}>{l}</li>)}</ol>
      </div>
    </section>
  );
}
