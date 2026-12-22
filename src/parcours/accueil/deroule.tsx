import { getTranslations } from 'next-intl/server';
import { Mots } from './mots';

// The "déroulé" section: iris reveal, then the three steps along a wire. Effects: effets/fin.ts (iris, circuit).

export default async function Deroule() {
  const t = await getTranslations('accueil');
  const titre = t.raw('deroule.titre') as string[];
  const etapes = t.raw('deroule.etapes') as { titre: string; texte: string }[];
  return (
    <section id="deroule" className="fn-deroule m-points" data-theme="sombre" aria-labelledby="deroule-t">
      <div className="fn-iris" id="fn-iris" data-theme="papier">
        <div className="fn-iris-stick">
          <div className="fn-layer fn-light m-grille" aria-hidden="true">
            <p className="t-geant fn-big"><Mots mots={titre} /></p>
          </div>
          <i className="fn-ring" id="fn-ring" aria-hidden="true" />
          <div className="fn-layer fn-dark" id="fn-dark">
            <i className="fn-halo" aria-hidden="true" />
            <h2 className="t-geant fn-big" id="deroule-t"><Mots mots={titre} /></h2>
          </div>
        </div>
      </div>
      <div className="fn-wrap">
        <div className="fn-circuit" id="fn-circuit">
          <i className="fn-wire" aria-hidden="true"><b id="fn-wire-fill" /></i>
          <ol className="fn-steps">
            {etapes.map((e, i) => (
              <li className="fn-step" key={e.titre}>
                <i className="fn-lamp" aria-hidden="true" />
                <span className="t-chiffre fn-n" aria-hidden="true">{i + 1}</span>
                <div className="fn-step-t">
                  <p className="etiquette">{t('deroule.etape', { n: i + 1 })}</p>
                  <h3 className="t-titre">{e.titre}</h3>
                  {e.texte && <p className="texte">{e.texte}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
