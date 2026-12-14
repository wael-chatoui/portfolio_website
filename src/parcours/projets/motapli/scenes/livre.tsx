import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import { Coche } from '../logo';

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
  const puces = t.raw('livre.puces') as string[];
  const tarifs = t.raw('livre.tarifs.lignes') as Tarif[];
  const langues = t.raw('livre.entrer.langues') as string[];
  const faces = [
    <div className="mp-capt" key="e">
      <figure>
        <Image src={`/parcours/projects/motapli/bilan-${lang}.jpg`} width={lang === 'en' ? 530 : 524} height={lang === 'en' ? 695 : 690} alt={t('livre.capture')} sizes="(max-width: 899px) 60vw, 340px" loading="lazy" decoding="async" />
        <figcaption className="etiquette">{t('livre.legende')}</figcaption>
      </figure>
    </div>,
    <div className="mp-carte mp-mota" key="m">
      <p className="mp-mota-nom"><span className="mp-mota-av" aria-hidden="true">M</span>{t('livre.mota.nom')}</p>
      <p className="mp-bulle mp-bulle-e">{t('livre.mota.dit')}</p>
      <p className="mp-bulle mp-bulle-m">{t('livre.mota.repond')}</p>
      <p className="mp-mota-carte"><Coche className="mp-coche-s" /><b>{t('livre.mota.mot')}</b><span>{t('livre.mota.carte')}</span></p>
      <p className="mp-limite etiquette">{t('livre.mota.limite')}</p>
    </div>,
    <div className="mp-carte mp-prof" key="p">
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
    </div>,
    <div className="mp-carte mp-entrer" key="n">
      <p className="mp-carte-t">{t('livre.entrer.titre')}</p>
      <p className="mp-b-sous">{t('livre.entrer.sous')}</p>
      <ol className="mp-pas mp-pas-g">{Array.from({ length: 5 }, (_, i) => <li key={i} style={{ ['--i' as string]: i }}><Coche className="mp-coche-p" /></li>)}</ol>
      <ul className="mp-onglets mp-langues">{langues.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="mp-jouer"><span className="mp-bouton-pub">{t('livre.entrer.bouton')}</span></p>
      <p className="mp-limite etiquette">{t('livre.entrer.note')}</p>
    </div>,
    <div className="mp-carte mp-prix-c" key="x">
      <ul>
        {tarifs.map((p, i) => (
          <li key={i} style={{ ['--i' as string]: i }}>
            <p className="mp-tarif-nom etiquette">{p.nom}</p>
            <p className="mp-tarif-prix"><span className="mp-prix">{p.prix}<svg className="mp-cercle" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="M18 44 C 8 14, 80 4, 130 6 S 196 24, 192 46 S 120 78, 70 72 S 4 62, 22 30" /></svg></span>{p.unite ? <span className="mp-unite"> {p.unite}</span> : null}</p>
            <p className="mp-tarif-d">{p.d}</p>
          </li>
        ))}
      </ul>
      <p className="mp-tarifs-note">{t('livre.tarifs.note')}</p>
    </div>,
  ];
  return (
    <section id="livre" className="pj-piste mp-s4 mp-etage" data-scene data-theme="papier" aria-labelledby="mp-h4">
      <div className="pj-calque">
        <header className="mp-s4-tete">
          <p className="etiquette mp-k">{t('livre.kicker')}</p>
          <h2 className="mp-t4" id="mp-h4">{t('livre.titre')}</h2>
        </header>
        <p className="mp-ill3 etiquette">{t('livre.illustration')}</p>
        <div className="mp-plateau" aria-hidden="true">
          <ol className="mp-chips">{puces.map((x) => <li key={x} className="mp-chip">{x}</li>)}</ol>
        </div>
        <ol className="mp-etapes">
          {etapes.map((e, i) => (
            <li key={i} className="mp-et" data-i={i}>
              <div className="mp-et-txt">
                <p className="etiquette mp-et-k">{e.k}</p>
                <h3 className="mp-et-t">{e.t}</h3>
                <p className="mp-et-d">{e.d}</p>
              </div>
              <div className="mp-face">{faces[i]}</div>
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
