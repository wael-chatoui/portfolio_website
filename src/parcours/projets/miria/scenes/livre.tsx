import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { RANGEE } from '../donnees';
import Rayon from '../rayon';

/** Scene 4: what was delivered. The index cards arrive, the windows land and the row of spines unrolls (main.ts). */
export default async function Livre() {
  const t = await getTranslations('projet-miria');
  const fiches = t.raw('livre.fiches') as { t: string }[];
  const domaine = t('livre.domaine');
  const barre = (
    <p className="mi-w-b" aria-hidden="true"><i /><i /><i /><span>{domaine}</span></p>
  );
  return (
    <section id="livre" className="mi-s4 m-grain" data-scene data-theme="papier" aria-labelledby="mi-h4">
      <Rayon id="mi-rang" className="mi-rang" dos={RANGEE} />
      <div className="mi-s4-in">
        <div className="mi-s4-txt">
          <p className="etiquette mi-k4">{t('livre.kicker')}</p>
          <h2 className="mi-t4" id="mi-h4">{t('livre.titre')}</h2>
          <p className="mi-s4-note">{t('livre.note')}</p>
          <ol className="mi-fiches" id="mi-fiches">
            {fiches.map((f, i) => (
              <li key={i} className="mi-fch"><span className="mi-fch-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span className="mi-fch-t">{f.t}</span></li>
            ))}
          </ol>
        </div>
        <figure className="mi-fen" id="mi-fen">
          <p className="mi-fine">{t('livre.fine')}</p>
          <div className="mi-fen-c">
            <div className="mi-w mi-w2" id="mi-w2">{barre}<Image src="/parcours/projects/miria/cerveau-bureau.jpg" width={1440} height={900} alt={t('livre.captures.cerveau')} sizes="(max-width: 700px) 90vw, 540px" loading="lazy" decoding="async" /></div>
            <div className="mi-w mi-w1" id="mi-w1">{barre}<Image src="/parcours/projects/miria/accueil-bureau.jpg" width={1440} height={900} alt={t('livre.captures.accueil')} sizes="(max-width: 700px) 90vw, 540px" loading="lazy" decoding="async" /></div>
            <div className="mi-w mi-w3" id="mi-w3"><Image src="/parcours/projects/miria/accueil-mobile.jpg" width={780} height={1688} alt={t('livre.captures.mobile')} sizes="(max-width: 700px) 30vw, 170px" loading="lazy" decoding="async" /></div>
          </div>
          <figcaption className="etiquette mi-legende">{t('livre.legende')}</figcaption>
        </figure>
      </div>
    </section>
  );
}
