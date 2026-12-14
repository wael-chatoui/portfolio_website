import { getTranslations } from 'next-intl/server';
import { Mots } from './mots';

// "Fin de papier" strip, then the "déroulé" section: iris reveal, then the three steps along a wire.
// Effects: effets/fin.ts (iris, circuit).

/** Strip that closes the paper sheet of the réalisations (sits right after them, before the dark "produits"). */
export async function FinDePapier() {
  const t = await getTranslations('accueil');
  return (
    <div className="fn-papier m-grille m-grille-120" data-theme="papier" aria-hidden="true">
      <div className="fn-papier-in">
        <span className="etiquette">{t('deroule.fin.gauche')}</span>
        <i className="fn-papier-cote" />
        <span className="etiquette">{t('deroule.fin.droite')}</span>
      </div>
    </div>
  );
}

export default async function Deroule() {
  const t = await getTranslations('accueil');
  const titre = t.raw('deroule.titre') as string[];
  const etapes = t.raw('deroule.etapes') as { titre: string; texte: string }[];
  return (
    <>
      <section id="deroule" className="fn-deroule m-points" data-theme="sombre" aria-labelledby="deroule-t">
        <div className="fn-iris" id="fn-iris" data-theme="papier">
          <div className="fn-iris-stick">
            <div className="fn-layer fn-light m-grille m-grille-120" aria-hidden="true">
              <p className="etiquette fn-kick">{t('deroule.kick')}</p>
              <p className="t-geant fn-big"><Mots mots={titre} /></p>
              <p className="etiquette fn-sous">{t('deroule.sous')}</p>
            </div>
            <i className="fn-ring" id="fn-ring" aria-hidden="true" />
            <div className="fn-layer fn-dark" id="fn-dark">
              <i className="fn-halo" aria-hidden="true" />
              <p className="etiquette fn-kick">{t('deroule.kick')}</p>
              <h2 className="t-geant fn-big" id="deroule-t"><Mots mots={titre} /></h2>
              <p className="etiquette fn-sous">{t('deroule.sous')}</p>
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
    </>
  );
}
