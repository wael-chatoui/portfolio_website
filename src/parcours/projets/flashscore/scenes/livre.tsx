import { getTranslations } from 'next-intl/server';

/** Scene 4: what the tool did every day, in five cards, and the state of the service. */
export default async function Livre() {
  const t = await getTranslations('projet-flashscore');
  const etapes = t.raw('livre.etapes') as { t: string; d: string }[];
  return (
    <section id="livre" className="fs-s4 m-grain" data-scene data-theme="papier" aria-labelledby="fs-h4">
      <div className="fs-s4-in">
        <div className="fs-s4-tete">
          <h2 className="fs-t4" id="fs-h4">{t('livre.titre')}</h2>
          <p className="fs-arret"><strong>{t('livre.statut.gras')}</strong> {t('livre.statut.texte')}</p>
        </div>
        <ul className="fs-cartes">
          {etapes.map((e) => <li key={e.t}><h3>{e.t}</h3><p>{e.d}</p></li>)}
        </ul>
      </div>
    </section>
  );
}
