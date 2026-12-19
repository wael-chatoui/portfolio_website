import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import { Eleve, Mota, Professeur, Telephone } from '../faces';

type Etape = { t: string; d: string };
type Tarif = { nom: string; prix: string; unite: string; d: string };

/**
 * Scene 4: what exists today. Same layout as scene 3: one title and one picture at a time. First the product itself
 * ("Motapli is live", with the real recap), then the student, Mota, the teacher, the demo (real screen) and the prices.
 * Flat: the six steps follow each other, each mock-up in its final state.
 */
export default async function Livre() {
  const t = await getTranslations('projet-motapli');
  const lang = (await getLocale()) === 'en' ? 'en' : 'fr';
  const etapes = t.raw('livre.etapes') as Etape[];
  const tarifs = t.raw('livre.tarifs.lignes') as Tarif[];
  const dessin = t('livre.illustration');
  const faces: { cadre: string; mention?: string; face: React.ReactNode }[] = [
    { cadre: 'tel', mention: dessin, face: <div className="mp-face" aria-hidden="true"><Telephone><Eleve /></Telephone></div> },
    { cadre: 'tel', mention: dessin, face: <div className="mp-face" aria-hidden="true"><Telephone><Mota /></Telephone></div> },
    { cadre: 'tel', mention: dessin, face: <div className="mp-face" aria-hidden="true"><Telephone><Professeur /></Telephone></div> },
    {
      cadre: 'tel',
      mention: t('livre.demo.legende'),
      face: (
        <div className="mp-face">
          <Telephone capture>
            <Image className="mp-demo" src={`/parcours/projects/motapli/jeu-${lang}.jpg`} width={693} height={lang === 'en' ? 999 : 1083} alt={t('livre.demo.alt')} sizes="(max-width: 999px) 80vw, 340px" loading="eager" />
          </Telephone>
        </div>
      ),
    },
    {
      cadre: 'tarifs',
      face: (
        <div className="mp-face">
          <ul className="mp-tarifs">
            {tarifs.map((p) => (
              <li key={p.nom}>
                <p className="mp-tarif-nom">{p.nom}</p>
                <p className="mp-tarif-prix"><b>{p.prix}</b>{p.unite ? ` ${p.unite}` : null}</p>
                <p className="mp-tarif-d">{p.d}</p>
              </li>
            ))}
          </ul>
        </div>
      ),
    },
  ];
  return (
    <section id="livre" className="pj-piste mp-s4 mp-etage" data-scene data-theme="papier" aria-labelledby="mp-h4">
      <div className="pj-calque">
        <div className="mp-et" data-cadre="bilan">
          <div className="mp-et-txt">
            <h2 className="mp-t mp-t4" id="mp-h4">{t('livre.titre')}</h2>
            <p className="pj-mention">{t('livre.bilan.legende')}</p>
          </div>
          <div className="mp-face">
            <Image className="mp-bilan" src={`/parcours/projects/motapli/bilan-${lang}.jpg`} width={1026} height={lang === 'en' ? 1364 : 1238} alt={t('livre.bilan.alt')} sizes="(max-width: 999px) 90vw, 640px" loading="eager" />
          </div>
        </div>
        <ol className="mp-etapes">
          {etapes.map((e, i) => (
            <li key={e.t} className="mp-et" data-cadre={faces[i].cadre}>
              <div className="mp-et-txt">
                <h3 className="mp-t">{e.t}</h3>
                <p className="mp-p">{e.d}</p>
                {faces[i].mention ? <p className="pj-mention">{faces[i].mention}</p> : null}
              </div>
              {faces[i].face}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
