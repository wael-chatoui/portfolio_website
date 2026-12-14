import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import { Coche } from '../logo';
import Logo from '../logo';

type Etape = { k: string; t: string; d: string };
type Tarif = { nom: string; prix: string; unite: string; d: string };

/**
 * Scene 4: what exists today. Pinned like scene 3: the same notebook page stays on the desk (it is morning now)
 * and shows, one after the other, the student's recap, Mota, the teacher's space, the way in and the prices.
 * Flat: the five steps follow each other, each mock-up in its final state.
 */
export default async function Livre() {
  const t = await getTranslations('projet-motapli');
  const lang = (await getLocale()) === 'en' ? 'en' : 'fr';
  const etapes = t.raw('livre.etapes') as Etape[];
  const tarifs = t.raw('livre.tarifs.lignes') as Tarif[];
  const tel = (c: string, key: string, node: React.ReactNode) => <div className={`mp-face mp-f-tel ${c}`} key={key}>{node}</div>;
  const faces: React.ReactNode[][] = [
    [
      <div className="mp-face mp-f-capt" key="c">
        <figure>
          <Image src={`/parcours/projects/motapli/bilan-coupe-${lang}.jpg`} width={lang === 'en' ? 524 : 1026} height={lang === 'en' ? 524 : 916} alt={t('livre.capture')} sizes="(max-width: 899px) 80vw, 480px" loading="eager" />
          <figcaption className="etiquette">{t('livre.legende')}</figcaption>
        </figure>
      </div>,
      tel('mp-ec-seance', 's', (
        <div className="mp-carte mp-seance-ec">
          <Logo className="mp-seance-logo" />
          <p className="mp-seance-t etiquette">{t('outil.joue.seance')}</p>
          <ol className="mp-pas mp-pas-g">{Array.from({ length: 5 }, (_, i) => <li key={i} style={{ ['--i' as string]: i }}><Coche className="mp-coche-p" /></li>)}</ol>
          <p className="mp-q"><b className="mp-q-n" /><span>{t('outil.joue.sur')}</span></p>
          <p className="mp-serie"><span className="mp-serie-n"><i>6</i><i>7</i></span><span>{t('outil.joue.serie')}</span></p>
        </div>
      )),
    ],
    [tel('mp-ec-mota', 'm', (
      <div className="mp-carte mp-mota">
        <p className="mp-mota-nom"><span className="mp-mota-av" aria-hidden="true">{t('livre.mota.nom').charAt(0)}</span>{t('livre.mota.nom')}</p>
        <p className="mp-bulle mp-bulle-e">{t('livre.mota.dit')}</p>
        <p className="mp-bulle mp-bulle-m">{t('livre.mota.repond')}</p>
        <p className="mp-mota-carte"><Coche className="mp-coche-s" /><b>{t('livre.mota.mot')}</b><span>{t('livre.mota.carte')}</span></p>
        <p className="mp-limite etiquette">{t('livre.mota.limite')}</p>
        <p className="mp-limite mp-ill-ec etiquette">{t('livre.illustration')}</p>
      </div>
    ))],
    [tel('mp-ec-prof', 'p', (
      <div className="mp-carte mp-prof">
        <p className="mp-carte-t">{t('livre.prof.titre')}</p>
        <div className="mp-prof-l">
          <span className="mp-prof-t">{t('livre.prof.lecon')}</span>
          <span className="mp-etats"><span className="mp-tampon mp-et-b">{t('livre.prof.brouillon')}</span><span className="mp-tampon mp-tampon-ok mp-et-p">{t('livre.prof.publie')}</span></span>
        </div>
        <div className="mp-prive-b">
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><rect x="4" y="9" width="12" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
          <p><b>{t('livre.prof.prive')}</b><span>{t('livre.prof.priveSous')}</span></p>
        </div>
        <p className="mp-prof-act"><span>{t('livre.prof.action')}</span><span>{t('livre.prof.retirer')}</span></p>
        <p className="mp-limite mp-ill-ec etiquette">{t('livre.illustration')}</p>
      </div>
    ))],
    [tel('mp-ec-jeu', 'j', (
      <figure className="mp-jeu">
        <Image src={`/parcours/projects/motapli/jeu-${lang}.jpg`} width={693} height={lang === 'en' ? 999 : 1083} alt={t('livre.entrer.capture')} sizes="(max-width: 899px) 70vw, 260px" loading="eager" />
        <figcaption className="etiquette">{t('livre.entrer.legende')}</figcaption>
      </figure>
    ))],
    [
      <div className="mp-face mp-f-ard" key="x">
        <ul className="mp-prix-c">
          {tarifs.map((p, i) => (
            <li key={i} style={{ ['--i' as string]: i }}>
              <p className="mp-tarif-nom etiquette">{p.nom}</p>
              <p className="mp-tarif-prix"><span className="mp-prix">{p.prix}<svg className="mp-cercle" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="M18 44 C 8 14, 80 4, 130 6 S 196 24, 192 46 S 120 78, 70 72 S 4 62, 22 30" /></svg></span>{p.unite ? <span className="mp-unite"> {p.unite}</span> : null}</p>
              <p className="mp-tarif-d">{p.d}</p>
            </li>
          ))}
        </ul>
      </div>,
    ],
  ];
  return (
    <section id="livre" className="pj-piste mp-s4 mp-etage" data-scene data-theme="papier" aria-labelledby="mp-h4">
      <div className="pj-calque">
        <header className="mp-s4-tete">
          <p className="etiquette mp-k">{t('livre.kicker')}</p>
          <h2 className="mp-t4" id="mp-h4">{t('livre.titre')}</h2>
        </header>
        <p className="mp-ill3 etiquette">{t('livre.illustration')}</p>
        <div className="mp-cafe" aria-hidden="true">
          <i className="mp-mur4" /><i className="mp-fen4" /><i className="mp-rayon4" /><i className="mp-table4" />
          <span className="mp-tasse4"><i /><i /><i /></span><i className="mp-sucre4" />
          <div className="mp-lieu mp-l2"><i className="mp-l2-lampe" /><i className="mp-l2-pied" /><i className="mp-l2-etagere" /><i className="mp-l2-canape" /><i className="mp-l2-coussin" /><i className="mp-l2-plaid" /></div>
          <div className="mp-lieu mp-l3"><i className="mp-l3-liege" /><i className="mp-l3-f1" /><i className="mp-l3-f2" /><i className="mp-l3-f3" /><i className="mp-l3-bureau" /></div>
          <div className="mp-lieu mp-l4"><i className="mp-l4-mur" /><i className="mp-l4-rail" /><i className="mp-l4-fen" /><i className="mp-l4-horloge" /><i className="mp-l4-sol" /><i className="mp-l4-plinthe" /><i className="mp-l4-livres" /><i className="mp-l4-craie" /></div>
          <i className="mp-ard" />
          <div className="mp-tel"><i className="mp-tel-haut" /><i className="mp-tel-bas" /></div>
        </div>
        <ol className="mp-etapes">
          {etapes.map((e, i) => (
            <li key={i} className="mp-et" data-i={i}>
              <div className="mp-et-txt">
                <p className="etiquette mp-et-k">{e.k}</p>
                <h3 className="mp-et-t">{e.t}</h3>
                <p className="mp-et-d">{e.d}</p>
              </div>
              {faces[i]}
            </li>
          ))}
        </ol>
        <div className="pj-regle mp-regle" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => <span key={i} className="mp-regle-n" style={{ ['--k' as string]: i / 4 }} />)}
        </div>
      </div>
    </section>
  );
}
