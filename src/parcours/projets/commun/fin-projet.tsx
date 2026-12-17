import { Fragment, type ReactNode } from 'react';
import { calendlyUrl } from '@/lib/site';

type Props = {
  /** Class prefix of the project (nf, ph, mi, lg...): the markup is <prefix>-s5, -k5, -t5, -d5, -btns, -reserver, -cal, -voir-w, -voir, -fine. */
  prefixe: string;
  kicker: string;
  /** Title lines: each one is a masked line (.ln > span). May contain non-breaking spaces. */
  titre: string[];
  description: string;
  reserver: string;
  /** " (new tab)" read by screen readers, leading space included. */
  nouvelOnglet: string;
  /** Style of the booking button: "btn" (default) or "btn btn-ink". */
  bouton?: string;
  /** Link to the live product, with the small mention under it. Omit for an internal tool. */
  voir?: { url: string; label: string };
  fine?: string;
  /** Class of the small mention when it differs from <prefix>-fine. */
  fineClasse?: string;
  /** When true (and `voir` is set), the product link is the main button and the booking link becomes the secondary one. */
  produitEnPremier?: boolean;
  suivant: { slug: string; nom: string; label: string };
  /** Decoration placed before the content (sun, wall...). */
  decor?: ReactNode;
  /** Placed after the buttons inside <prefix>-s5-in (text ring...). */
  children?: ReactNode;
};

const FLECHE_EXTERNE = (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2.5 9.5l7-7M3.5 2.5h6v6" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

/**
 * Last scene of a presentation (#suite): call to action, optional link to the product, and the "next project" band.
 * The next link is a plain <a> with data-vers="droite" data-projet="<slug>": the slide transition reads both.
 */
export default function FinProjet({
  prefixe: p, kicker, titre, description, reserver, nouvelOnglet, bouton = 'btn', voir, fine, fineClasse, produitEnPremier, suivant, decor, children,
}: Props) {
  return (
    <section id="suite" className={`pj-fin ${p}-s5`} data-scene data-theme="papier" aria-labelledby={`${p}-h5`}>
      {decor}
      <div className={`${p}-s5-in`}>
        <p className={`etiquette ${p}-k5`}>{kicker}</p>
        <h2 className={`${p}-t5`} id={`${p}-h5`}>
          {titre.map((ligne, i) => (
            <Fragment key={i}>
              <span className="ln"><span>{ligne}</span></span>
              {i < titre.length - 1 ? ' ' : null}
            </Fragment>
          ))}
        </h2>
        <p className={`${p}-d5`}>{description}</p>
        <div className={`${p}-btns`}>
          {produitEnPremier && voir ? (
            <>
              <div className={`${p}-voir-w`}>
                <a className={`${bouton} ${p}-voir ${p}-principal`} href={voir.url} target="_blank" rel="noopener noreferrer">
                  {voir.label} {FLECHE_EXTERNE}
                  <span className="sr-only">{nouvelOnglet}</span>
                </a>
                {fine ? <p className={`${fineClasse ?? `${p}-fine`} etiquette`}>{fine}</p> : null}
              </div>
              <a className={`btn btn-ligne ${p}-reserver`} href={calendlyUrl} target="_blank" rel="noopener noreferrer">
                {reserver}
                <span className="sr-only">{nouvelOnglet}</span>
              </a>
            </>
          ) : (
            <>
            <a className={`${bouton} ${p}-reserver`} href={calendlyUrl} target="_blank" rel="noopener noreferrer">
              <svg className={`${p}-cal`} viewBox="0 0 20 20" aria-hidden="true">
                <rect x="2.5" y="4" width="15" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d="M2.5 8.2h15M6.5 2.5v3M13.5 2.5v3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              {reserver}
              <span className="sr-only">{nouvelOnglet}</span>
            </a>
            {voir ? (
              <div className={`${p}-voir-w`}>
                <a className={`btn btn-ligne ${p}-voir`} href={voir.url} target="_blank" rel="noopener noreferrer">
                  {voir.label} {FLECHE_EXTERNE}
                  <span className="sr-only">{nouvelOnglet}</span>
                </a>
                {fine ? <p className={`${fineClasse ?? `${p}-fine`} etiquette`}>{fine}</p> : null}
              </div>
            ) : fine ? (
              <p className={`${fineClasse ?? `${p}-fine`} etiquette`}>{fine}</p>
            ) : null}
            </>
          )}
        </div>
        {children}
      </div>
      <a className={`pj-suivant ${p}-suivant`} href={`/projets/${suivant.slug}`} data-vers="droite" data-projet={suivant.slug}>
        <span className="pj-suivant-t">
          <span className="etiquette">{suivant.label}</span>
          <strong>{suivant.nom}</strong>
        </span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 12h15m-5-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </a>
    </section>
  );
}

type AnneauProps = {
  prefixe: string;
  /** Text written on the ring. */
  texte: string;
  /** Centre pictogram (an <svg viewBox="0 0 20 20">). */
  icone: ReactNode;
  /** Optional id of the ring svg (the prototype's notifai used #nf-anneau; data-anneau is always set). */
  id?: string;
};

/** Rotating text ring of the ending (turns with the scroll, driven by the shared PROJET module). */
export function Anneau({ prefixe: p, texte, icone, id }: AnneauProps) {
  return (
    <div className={`${p}-rond`} aria-hidden="true">
      <svg className={`${p}-anneau`} id={id} data-anneau viewBox="0 0 200 200" focusable="false">
        <defs><path id={`${p}-cercle`} d="M100 100m-82 0a82 82 0 1 1 164 0a82 82 0 1 1-164 0" /></defs>
        <text><textPath href={`#${p}-cercle`} startOffset="0" textLength="508" lengthAdjust="spacing">{texte}</textPath></text>
      </svg>
      <span className={`${p}-rond-c`}>{icone}</span>
    </div>
  );
}
