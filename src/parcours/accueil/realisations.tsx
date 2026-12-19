import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import { PROJETS } from './donnees';
import { Mots } from './mots';

// The list of projects: one row per project, each a link to /projets/<slug> (slide transition via data-vers / data-projet).
// Effects (apparition, anchors #project-<slug>) live in effets/realisations.ts.

async function Ligne({ slug, vignette }: (typeof PROJETS)[number]) {
  const t = await getTranslations('accueil');
  const k = `realisations.projets.${slug}` as const;
  return (
    <li className="rg-row rg-ext" id={`project-${slug}`}>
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
            <span className="rg-id">
              <span className="rg-name" id={`rn-${slug}`}>{t(`${k}.nom` as never)}</span>
              <span className="rg-desc" id={`rd-${slug}`}>{t(`${k}.description` as never)}</span>
            </span>
            <span className="rg-th" data-ecran suppressHydrationWarning>
              <Image src={vignette.image.replace('{langue}', await getLocale())} width={vignette.largeur} height={vignette.hauteur} sizes="(max-width: 999px) 220px, 176px" alt="" />
            </span>
            <span className="rg-go" aria-hidden="true" data-label={t('realisations.entrer')}><i /></span>
            <span className="sr-only" id={`rg-lib-${slug}`}>{t('realisations.ouvre')}</span>
          </a>
        </h3>
      </div>
    </li>
  );
}

export default async function Realisations() {
  const t = await getTranslations('accueil');
  const titre = t.raw('realisations.titre') as string[];
  return (
    <section id="realisations" className="rg" data-theme="papier" aria-labelledby="realisations-t">
      <div className="rg-in">
        {/* Pinned on a computer, this title has just had its own page (.sf-flood): it is then only read aloud (style.css). */}
        <h2 className="rg-t t-geant" id="realisations-t"><Mots mots={titre} /></h2>
        <ul className="rg-list" id="rg-list">
          {PROJETS.map((p) => <Ligne key={p.slug} {...p} />)}
        </ul>
      </div>
    </section>
  );
}
