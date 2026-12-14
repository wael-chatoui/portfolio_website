import Image from 'next/image';
import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import { BESOINS, PROJETS } from './donnees';
import { apercus } from './svg';

// "Nomenclature" list: one row per project, each a link to /projets/<slug> (slide transition via data-vers / data-projet).
// Effects (apparition, anchors #project-<slug>, big counter) live in effets/realisations.ts.

async function Ligne({ slug, index }: { slug: string; index: number }) {
  const t = await getTranslations('accueil');
  const p = PROJETS[index];
  const k = `realisations.projets.${slug}` as const;
  const nature = t.raw(`${k}.nature`) as string[];
  const besoin = p.besoin ? BESOINS.find((b) => b.n === p.besoin) : undefined;
  return (
    <li className={`rg-row rg-ext${besoin ? ' rg-has' : ''}`} id={`project-${slug}`} data-besoin={p.besoin}>
      <div className="rg-hd">
        <h3 className="rg-h">
          <a
            className="rg-btn rg-lien"
            href={`/projets/${slug}`}
            data-vers="droite"
            data-projet={slug}
            aria-labelledby={`rn-${slug}`}
            aria-describedby={`rd-${slug} rg-lib-${slug}`}
          >
            <span className="rg-bub" aria-hidden="true">{index + 1}</span>
            <span className="rg-id">
              <span className="rg-name" id={`rn-${slug}`}>{t(`${k}.nom` as never)}</span>
              <span className="rg-desc" id={`rd-${slug}`}>{t(`${k}.description` as never)}</span>
            </span>
            <span className="rg-nat"><span>{nature[0]}</span><span>{nature[1]}</span></span>
            <span className="rg-mat">{t(`${k}.matiere` as never)}</span>
            {p.vignette === 'outil' ? (
              <span className="rg-th rg-th-tool" data-ecran aria-hidden="true">{apercus[slug]}</span>
            ) : (
              <span className="rg-th" data-ecran>
                <Image
                  src={p.vignette.image}
                  width={p.vignette.largeur}
                  height={p.vignette.hauteur}
                  sizes="560px"
                  alt=""
                />
              </span>
            )}
            <span className="rg-go" aria-hidden="true" data-label={t('realisations.entrer')}><i /></span>
            <span className="sr-only" id={`rg-lib-${slug}`}>{t('realisations.ouvre')}</span>
          </a>
        </h3>
        {besoin && (
          <a className="rg-besoin" href={`#besoin-${besoin.cle}`}>
            {t('besoins.commun.etiquette', { n: besoin.cle })}
            <span className="sr-only">{t('realisations.besoinSr', { titre: t(`besoins.${besoin.cle}.titre` as never) })}</span>
          </a>
        )}
      </div>
    </li>
  );
}

export default async function Realisations() {
  const t = await getTranslations('accueil');
  const colonnes = t.raw('realisations.colonnes') as string[];
  const nb = PROJETS.length;
  return (
    <section id="realisations" className="rg" data-theme="papier" aria-label={t('realisations.label')}>
      <div className="rg-cut" aria-hidden="true"><span>A</span><i /><span>{t('realisations.coupe')}</span><i /><span>A</span></div>
      <div className="rg-zones rg-zx" aria-hidden="true"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span></div>
      <div className="rg-zones rg-zy" aria-hidden="true"><span>A</span><span>B</span><span>C</span><span>D</span><span>E</span><span>F</span></div>
      <div className="rg-in">
        <header className="rg-head">
          <div className="rg-head-l">
            <p className="etiquette rg-lab"><span className="rg-lab-sq" aria-hidden="true" />{t('realisations.planche')}</p>
            <p className="rg-intro">{t('realisations.intro')}</p>
          </div>
          <div className="rg-head-r" aria-hidden="true">
            <span className="t-chiffre rg-gros" id="rg-gros" style={{ '--c': '11,12,14', '--fill': '0' } as CSSProperties}>{String(nb).padStart(2, '0')}</span>
            <span className="etiquette rg-gros-l">{t('realisations.reperes')}</span>
          </div>
        </header>
        <ul className="rg-legende" aria-label={t('realisations.legende.aria')}>
          {BESOINS.map((b) => (
            <li key={b.cle}>
              <a href={`#besoin-${b.cle}`} data-besoin={b.n}>
                <span className="rg-lg-k"><i aria-hidden="true" /><span className="rg-lg-n">{t('besoins.commun.etiquette', { n: b.cle })}</span></span>
                <span className="rg-lg-t">{t(`besoins.${b.cle}.titre` as never)}</span>
                <span className="rg-lg-r">
                  {t('realisations.legende.rep', {
                    n: PROJETS.findIndex((p) => p.slug === b.slug) + 1,
                    projet: t(`realisations.projets.${b.slug}.nom` as never),
                  })}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="rg-cols etiquette" aria-hidden="true">{colonnes.map((c, i) => <span key={i}>{c}</span>)}</div>
        <ul className="rg-list" id="rg-list">
          {PROJETS.map((p, i) => <Ligne key={p.slug} slug={p.slug} index={i} />)}
        </ul>
        <div className="rg-cartouche etiquette" aria-hidden="true">
          <span>{t('realisations.cartouche.planche')}</span>
          <span>{t('realisations.cartouche.reperes', { count: nb })}</span>
          <span>{t('realisations.cartouche.echelle')}</span>
        </div>
      </div>
    </section>
  );
}
