import type { CSSProperties } from 'react';
import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Casiers } from '../decor';

type Entree = { k: string; t: string; d: string };
type Ligne = { n: string; p: string };

// Real captures of the public site, 390 px wide at twice the density (780 px), cut on whole sentences.
const IMAGES = [
  { src: '/parcours/projects/fluide/capture-seance.jpg', cle: 'demo', h: 1660 },
  { src: '/parcours/projects/fluide/capture-accueil.jpg', cle: 'accueil', h: 1340 },
  { src: '/parcours/projects/fluide/capture-tarifs.jpg', cle: 'tarifs', h: 2080 },
] as const;
const TAILLES = '(max-width: 700px) 80vw, 410px';

/**
 * Scene 4: what exists today. Pinned: one phone showing the real public site, panned and swapped by the scroll
 * (main.ts), three entries taking turns on the left, the planned reports as a printed slip in the last one.
 * Flat: the same three entries, each with its own capture.
 */
export default async function Livre() {
  const t = await getTranslations('projet-fluide');
  const entrees = t.raw('livre.entrees') as Entree[];
  const lignes = t.raw('livre.prix.lignes') as Ligne[];
  const prix = (
    <div className="fl-prix">
      <h4 className="etiquette fl-prix-t">{t('livre.prix.titre')}</h4>
      <ul>
        {lignes.map((l) => (
          <li key={l.n}>
            <span className="fl-prix-n">{l.n}</span>
            <i className="fl-pointilles" aria-hidden="true" />
            <span className="fl-prix-p">{l.p}</span>
          </li>
        ))}
      </ul>
      <p className="fl-prix-note">{t('livre.prix.note')}</p>
    </div>
  );
  const texte = (e: Entree, i: number) => (
    <>
      <p className="etiquette fl-leg-k">{e.k}</p>
      <h3 className="fl-leg-t">{e.t}</h3>
      <p className="fl-leg-d">{e.d}</p>
      {i === 2 ? prix : null}
    </>
  );
  return (
    <section id="livre" className="pj-piste fl-s4" data-scene data-theme="sombre" aria-labelledby="fl-h4">
      <div className="pj-calque">
        <Casiers />
        <p className="etiquette fl-k fl-k4">{t('livre.kicker')}</p>
        <h2 className="fl-h4" id="fl-h4">{t('livre.titre')}</h2>
        <div className="fl-legs fl-legs4" id="fl-legs4">
          {entrees.map((e, i) => (
            <article key={i} className="fl-leg" data-i={i}>{texte(e, i)}</article>
          ))}
        </div>
        <div className="fl-n4s" aria-hidden="true">
          {entrees.map((_, i) => <p key={i} className="fl-n4" data-i={i}>{String(i + 1).padStart(2, '0')}</p>)}
        </div>
        <div className="fl-tel" id="fl-tel" aria-hidden="true">
          <i className="fl-bt fl-bt1" /><i className="fl-bt fl-bt2" /><i className="fl-bt fl-bt3" />
          <div className="fl-tel-v">
            {IMAGES.map((im, i) => (
              <Image key={im.cle} className="fl-tel-i" data-i={i} style={{ '--ar': im.h / 780 } as CSSProperties} src={im.src} width={780} height={im.h} alt="" sizes={TAILLES} loading="eager" />
            ))}
          </div>
        </div>
        <p className="etiquette fl-legende fl-legende4" aria-hidden="true">{t('livre.legende')}</p>
        <div className="pj-regle fl-regle fl-regle4" id="fl-regle4" aria-hidden="true"><i className="fl-regle-c" /></div>
      </div>
      <ol className="fl-story fl-story4">
        {entrees.map((e, i) => (
          <li key={i} className="fl-vig">
            <div className="fl-vig-c">
              <div className="fl-tel fl-tel-s">
                <div className="fl-tel-v">
                  <Image className="fl-tel-i" src={IMAGES[i].src} width={780} height={IMAGES[i].h} alt={t(`livre.captures.${IMAGES[i].cle}`)} sizes={TAILLES} loading="eager" />
                </div>
                <p className="etiquette fl-legende">{t('livre.legende')}</p>
              </div>
            </div>
            <div className="fl-vig-t">{texte(e, i)}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
