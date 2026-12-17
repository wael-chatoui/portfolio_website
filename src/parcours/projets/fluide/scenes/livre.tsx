import type { CSSProperties } from 'react';
import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

type Etape = { t: string; d: string };
type Ligne = { n: string; p: string };

// Real captures of the public site, 390 px wide at twice the density (780 px), cut on whole sentences.
const ECRANS = [
  { cle: 'accueil', h: 1340 },
  { cle: 'seance', h: 1660 },
  { cle: 'tarifs', h: 2080 },
] as const;

/**
 * Scene 4: what exists today, on a phone showing the public site as it is. Same layout as scene 3: one title and one screen at a time.
 * Pinned: the phone stays, its screen changes and scrolls (--pan). Flat: each screen is shown in full.
 */
export default async function Livre() {
  const t = await getTranslations('projet-fluide');
  const etapes = t.raw('livre.etapes') as Etape[];
  const lignes = t.raw('livre.prix.lignes') as Ligne[];
  const telephone = (i: number) => (
    <div className="fl-face">
      <div className="fl-tel">
        <div className="fl-tel-v">
          <Image className="fl-tel-i" style={{ '--ar': ECRANS[i].h / 780 } as CSSProperties} src={`/parcours/projects/fluide/capture-${ECRANS[i].cle}.jpg`} width={780} height={ECRANS[i].h} alt={t(`livre.captures.${ECRANS[i].cle}`)} sizes="(max-width: 999px) 88vw, 380px" loading="eager" />
        </div>
      </div>
    </div>
  );
  return (
    <section id="livre" className="pj-piste fl-s4 fl-etage" data-scene data-theme="sombre" aria-labelledby="fl-h4">
      <div className="pj-calque">
        <div className="fl-et" data-cadre="tel" data-page="accueil">
          <div className="fl-et-txt">
            <h2 className="fl-t fl-t4" id="fl-h4">{t('livre.titre')}</h2>
            <p className="fl-p">{t('livre.texte')}</p>
            <p className="pj-mention">{t('livre.legende')}</p>
          </div>
          {telephone(0)}
        </div>
        {etapes.map((e, i) => (
          <div key={e.t} className="fl-et" data-cadre="tel" data-page={ECRANS[i + 1].cle}>
            <div className="fl-et-txt">
              <h3 className="fl-t">{e.t}</h3>
              <p className="fl-p">{e.d}</p>
              {i === 1 ? (
                <div className="fl-prix">
                  <h4>{t('livre.prix.titre')}</h4>
                  <ul>{lignes.map((l) => <li key={l.n}><span>{l.n}</span><b>{l.p}</b></li>)}</ul>
                  <p>{t('livre.prix.note')}</p>
                </div>
              ) : null}
              <p className="pj-mention">{t('livre.legende')}</p>
            </div>
            {telephone(i + 1)}
          </div>
        ))}
      </div>
    </section>
  );
}
