import { getLocale, getTranslations } from 'next-intl/server';
import { entier } from './entier';

type Textes = {
  langue: string; reserver: string; titre: string; etapes: string[]; choisir: string; sejours: [string, string][]; arriver: string; dates: string[];
  occuper: string; occupations: string[]; resume: string; lignes: string[]; confirmer: string; sans: string; enregistree: string; continuer: string;
};
type Bord = { adresse: string; titre: string; colonnes: string[]; lignes: { code: string; nom: string; sejour: string; statut: string }[] };

const LANGUES = ['fr', 'en', 'es'] as const;

const Coche = () => <i className="ph-u-coche"><svg viewBox="0 0 12 12" focusable="false"><path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></i>;

/**
 * Scene 3: how a visitor pre-books. One drawn window of the site, then the dashboard of the team, with their captions.
 * The HTML is the flat state (reduced motion, ?flat): a retreat is chosen, in the language of the page. main.ts plays the rest with the scroll
 * through the data-* attributes of #ph-nav: data-vue 1 | 2 | 4 | ok, data-sel, data-occ, data-lang, data-pop (language menu open).
 */
export default async function Outil() {
  const [t, locale] = await Promise.all([getTranslations('projet-phoenix'), getLocale()]);
  const legendes = t.raw('outil.legendes') as string[], marque = t.raw('outil.marque') as string[];
  const site = t.raw('outil.site') as Record<string, Textes>, bord = t.raw('outil.bord') as Bord;
  /** One text of the drawn site in its three languages, on top of each other: the CSS shows the one of data-lang. */
  const dire = (f: (s: Textes) => string) => <span className="ph-t">{LANGUES.map((l) => <span lang={l} key={l}>{f(site[l])}</span>)}</span>;
  const resume = [dire((s) => s.sejours[1].join(' · ')), dire((s) => s.occupations[0]), t('outil.nom')];
  return (
    <section id="outil" className="pj-piste ph-s3" data-scene data-theme="sombre" aria-labelledby="ph-h3" aria-describedby="ph-transcript">
      <div className="pj-calque">
        <h2 className="ph-h3" id="ph-h3">{entier(t('outil.titre'))}</h2>
        <ol className="ph-legs">{legendes.map((l) => <li className="ph-leg" key={l}><h3>{entier(l)}</h3></li>)}</ol>
        <div className="ph-ecrans">
          <div className="ph-fenetres" aria-hidden="true">
            <div className="ph-nav" id="ph-nav" data-lang={locale} data-vue="1" data-sel="1" data-occ="0" data-pop="0">
              <p className="ph-adresse">{t('outil.adresse')}</p>
              <div className="ph-ui" id="ph-ui">
                <div className="ph-u-tete">
                  <span className="ph-u-logo"><i />{marque[0]} <span>{marque[1]}</span></span>
                  <span className="ph-u-lang">
                    {dire((s) => s.langue)}
                    <svg viewBox="0 0 10 6" focusable="false"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                    <span className="ph-u-pop">{LANGUES.map((l) => <b data-l={l} key={l}>{site[l].langue}</b>)}</span>
                  </span>
                  <span className="ph-u-cta">{dire((s) => s.reserver)}</span>
                </div>
                <p className="ph-u-bandeau">{dire((s) => s.titre)}</p>
                <ol className="ph-u-etapes">{[0, 1, 2, 3].map((i) => <li key={i}><b>{i + 1}</b>{dire((s) => s.etapes[i])}</li>)}</ol>
                <div className="ph-u-corps">
                  <div className="ph-u-v ph-u-v1">
                    <div>
                      <p className="ph-u-h">{dire((s) => s.choisir)}</p>
                      <ul className="ph-u-cartes">
                        {[0, 1, 2, 3].map((i) => <li className="ph-u-carte" data-i={i} key={i}><b>{dire((s) => s.sejours[i][0])}</b><span className="ph-u-jours">{dire((s) => s.sejours[i][1])}</span><Coche /></li>)}
                      </ul>
                    </div>
                    <div className="ph-u-dates">
                      <p className="ph-u-h">{dire((s) => s.arriver)}</p>
                      <ul>{[0, 1].map((i) => <li key={i}><i />{dire((s) => s.dates[i])}</li>)}</ul>
                    </div>
                    <p className="ph-u-bouton ph-u-suite">{dire((s) => s.continuer)}</p>
                  </div>
                  <div className="ph-u-v ph-u-v2">
                    <p className="ph-u-h">{dire((s) => s.occuper)}</p>
                    <ul className="ph-u-occs">
                      {[0, 1, 2].map((i) => <li className="ph-u-carte" data-i={i} key={i}><b>{dire((s) => s.occupations[i])}</b><Coche /></li>)}
                    </ul>
                    <p className="ph-u-bouton ph-u-suite">{dire((s) => s.continuer)}</p>
                  </div>
                  <div className="ph-u-v ph-u-v4">
                    <p className="ph-u-h">{dire((s) => s.resume)}</p>
                    <dl>{resume.map((v, i) => <div key={i}><dt>{dire((s) => s.lignes[i])}</dt><dd>{v}</dd></div>)}</dl>
                    <div className="ph-u-envoi"><p className="ph-u-bouton">{dire((s) => s.confirmer)}</p><p>{dire((s) => s.sans)}</p></div>
                  </div>
                  <div className="ph-u-v ph-u-vok">
                    <Coche />
                    <p className="ph-u-h">{dire((s) => s.enregistree)}</p>
                    <p className="ph-u-code">{t('outil.code')}</p>
                  </div>
                </div>
                <i className="ph-curseur" id="ph-curseur"><svg viewBox="0 0 24 28" focusable="false"><path d="M3 2l17 12-7.4 1.6L16.8 24l-3.6 1.6-4.2-8.2L3 22z" fill="#fff" stroke="#1d1d1b" strokeWidth="1.8" strokeLinejoin="round" /></svg></i>
              </div>
            </div>
            <div className="ph-dash" id="ph-dash">
              <p className="ph-adresse">{bord.adresse}</p>
              <div className="ph-d-corps">
                <p className="ph-d-h">{bord.titre}</p>
                <p className="ph-d-l ph-d-th">{bord.colonnes.map((c) => <span key={c}>{c}</span>)}</p>
                {bord.lignes.map((l, i) => (
                  <p className={i ? 'ph-d-l' : 'ph-d-l ph-d-new'} key={l.code}><span>{l.code}</span><b>{l.nom}</b><span>{l.sejour}</span><span><i className={i === 1 ? 'ph-d-oui' : undefined}>{l.statut}</i></span></p>
                ))}
              </div>
            </div>
          </div>
          <p className="pj-mention">{t('outil.illustration')}</p>
        </div>
        <p className="sr-only" id="ph-transcript">{t('outil.transcript')}</p>
      </div>
    </section>
  );
}
