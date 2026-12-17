import { getTranslations } from 'next-intl/server';

// Runs while the page streams in, before first paint and before hydration: hides the opening texts (html.lg-attente)
// until main.ts plays the entrance, as the prototype's end-of-body script did. The timer is a failsafe if the effect never starts.
const avantPeinture = `(function(){var r=document.documentElement;if(r.classList.contains('pj-pin')){r.classList.add('lg-attente');setTimeout(function(){r.classList.remove('lg-attente')},6000)}})()`;

/**
 * Layer shared by scenes 1 to 3 (first children of .lg-monde): the city canvas and the pinned tracking board.
 * main.ts draws the map, fills the three counters and rewrites the four scores from the formula.
 */
export default async function Fixe() {
  const t = await getTranslations('projet-leads');
  const fiches = t.raw('tableau.fiches') as { nom: string; details: string }[];
  const colonnes = t.raw('tableau.colonnes') as string[];
  const scores = [72, 70, 70, 70];
  return (
    <>
      <canvas className="lg-cv" id="lg-cv" aria-hidden="true" data-vu={t('jeu.vu')} />
      <div className="lg-fixe" id="lg-fixe" aria-hidden="true">
        <div className="lg-suivi" id="lg-suivi">
          <p className="lg-suivi-h">
            <span className="etiquette lg-suivi-t"><i className="lg-led" />{t('tableau.titre')}</span>
            <span className="etiquette lg-suivi-i">{t('tableau.illustration')}</span>
          </p>
          <div className="lg-suivi-c etiquette">
            {colonnes.map((c) => <span key={c}>{c}</span>)}
          </div>
          <ol className="lg-lignes" id="lg-lignes">
            {fiches.map((f, i) => (
              <li className="lg-slot" key={i}>
                <div className="lg-fiche" data-n={i}>
                  <span className="lg-sc">{scores[i]}</span>
                  <span className="lg-fn"><strong>{f.nom}</strong><small>{f.details}</small></span>
                  <span className="lg-st"><b className="lg-st-n">{t('tableau.nouveau')}</b><b className="lg-st-c">{t('tableau.contacte')}</b></span>
                </div>
              </li>
            ))}
          </ol>
          <p className="lg-suivi-b etiquette">
            <span>{t('tableau.points')} <b id="lg-k-pts">0</b></span>
            <span>{t('tableau.scores')} <b id="lg-k-sc">0</b></span>
            <span>{t('tableau.prioritaires')} <b id="lg-k-top">0</b></span>
          </p>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: avantPeinture }} />
    </>
  );
}
