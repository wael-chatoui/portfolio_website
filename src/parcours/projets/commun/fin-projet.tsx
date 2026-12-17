import { Fragment, type ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { calendlyUrl } from '@/lib/site';

type Lien = { url: string; label: string };

type Props = {
  /** Class prefix of the project (nf, ph, mi, lg...): the section keeps <prefix>-s5 and the band <prefix>-suivant for its colours. */
  prefixe: string;
  /** Title lines. May contain non-breaking spaces. */
  titre: string[];
  description?: string;
  reserver: string;
  /** " (new tab)" read by screen readers, leading space included. */
  nouvelOnglet: string;
  /** Link to the live product, with the small mention under it. Omit for an internal tool. */
  voir?: Lien;
  fine?: string;
  /** When true (and `voir` is set), the product link is the main button and the booking link becomes the secondary one. */
  produitEnPremier?: boolean;
  suivant: { slug: string; nom: string };
  /** Pictogram at the centre of the text ring: the whole ring is a link to the main action. Omit for no ring. */
  rond?: ReactNode;
  /** Decoration placed before the content. */
  decor?: ReactNode;
  /** Placed after the buttons, inside the content block. */
  children?: ReactNode;
};

const FLECHE_EXTERNE = (
  <svg className="pj-fin-fleche" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2.5 9.5l7-7M3.5 2.5h6v6" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

const CALENDRIER = (
  <svg className="pj-fin-cal" viewBox="0 0 20 20" aria-hidden="true">
    <rect x="2.5" y="4" width="15" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <path d="M2.5 8.2h15M6.5 2.5v3M13.5 2.5v3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/**
 * Last scene of a presentation (#suite): call to action, optional link to the product, and the "next project" band.
 * One look for the ten presentations (styles/projet.css, .pj-fin): a project only sets its colours (--fin-bg, --suivant) and, for long titles, --fin-t.
 * The next link is a plain <a> with data-vers="droite" data-projet="<slug>": the slide transition reads both.
 */
export default async function FinProjet({
  prefixe: p, titre, description, reserver, nouvelOnglet, voir, fine, produitEnPremier, suivant, rond, decor, children,
}: Props) {
  const t = await getTranslations('parcours');
  const appel: Lien = { url: calendlyUrl, label: reserver };
  const enPremier = produitEnPremier && voir ? voir : appel;
  const boutonAppel = (
    <div className="pj-fin-w" key="appel">
      <a className={`btn ${enPremier === appel ? 'btn-ink' : 'btn-ligne'}`} href={appel.url} target="_blank" rel="noopener noreferrer">
        {CALENDRIER}
        {appel.label}
        <span className="sr-only">{nouvelOnglet}</span>
      </a>
      {/* The length and the terms of the call are said once per page, here. */}
      {enPremier === appel ? <p className="etiquette">{t('appel')}</p> : null}
    </div>
  );
  const boutonVoir = voir ? (
    <div className="pj-fin-w" key="voir">
      <a className={`btn ${enPremier === voir ? 'btn-ink' : 'btn-ligne'}`} href={voir.url} target="_blank" rel="noopener noreferrer">
        {voir.label} {FLECHE_EXTERNE}
        <span className="sr-only">{nouvelOnglet}</span>
      </a>
      {fine ? <p className="etiquette">{fine}</p> : null}
    </div>
  ) : null;
  return (
    <section id="suite" className={`pj-fin ${p}-s5`} data-scene data-theme="papier" aria-labelledby={`${p}-h5`}>
      {decor}
      <div className="pj-fin-in">
        <h2 className="pj-fin-t" id={`${p}-h5`}>
          {titre.map((ligne, i) => (
            <Fragment key={i}>
              <span className="ln">{ligne}</span>
              {i < titre.length - 1 ? ' ' : null}
            </Fragment>
          ))}
        </h2>
        {description ? <p className="pj-fin-d">{description}</p> : null}
        <div className="pj-fin-btns">{enPremier === appel ? [boutonAppel, boutonVoir] : [boutonVoir, boutonAppel]}</div>
        {rond ? <Rond prefixe={p} lien={enPremier}>{rond}</Rond> : null}
        {children}
      </div>
      <a className={`pj-suivant ${p}-suivant`} href={`/projets/${suivant.slug}`} data-vers="droite" data-projet={suivant.slug}>
        <span className="pj-suivant-t">
          <span className="etiquette">{t('projetSuivant')}</span>
          <strong>{suivant.nom}</strong>
        </span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 12h15m-5-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </a>
    </section>
  );
}

/**
 * Text ring of the ending: it turns with the scroll (shared PROJET module, --rot) and opens the page's main action.
 * The ring repeats the label of the main button just above it, so it is hidden from assistive tech and skipped by the Tab key.
 */
async function Rond({ prefixe: p, lien, children }: { prefixe: string; lien: Lien; children: ReactNode }) {
  const mot = `${lien.label} · `.toLocaleUpperCase(await getLocale());
  return (
    <a className={`pj-rond ${p}-rond`} href={lien.url} target="_blank" rel="noopener noreferrer" aria-hidden="true" tabIndex={-1}>
      <svg className="pj-anneau" data-anneau viewBox="0 0 200 200" focusable="false">
        <defs><path id={`${p}-cercle`} d="M100 100m-82 0a82 82 0 1 1 164 0a82 82 0 1 1-164 0" /></defs>
        <text><textPath href={`#${p}-cercle`} startOffset="0" textLength="508" lengthAdjust="spacing">{mot.repeat(Math.max(2, Math.round(42 / mot.length)))}</textPath></text>
      </svg>
      <span className="pj-rond-c">{children}</span>
    </a>
  );
}
