import { getTranslations } from 'next-intl/server';

type Etape = { t: string; d: string };

/** Scene 4: what exists. A public prototype, the output of the program, and the path of a question in four steps. */
export default async function Livre() {
  const t = await getTranslations('projet-screen-ai-copilot');
  const lignes = t.raw('livre.sortie.lignes') as string[];
  const etapes = t.raw('livre.chaine.etapes') as Etape[];
  return (
    <section id="livre" className="bb-s4 m-grain" data-scene data-theme="papier" aria-labelledby="bb-h4">
      <div className="bb-s4-in">
        <div>
          <h2 className="bb-t4" id="bb-h4">{t('livre.titre')}</h2>
          <p className="bb-d4">{t('livre.description')}</p>
        </div>
        <figure className="bb-sortie">
          <div className="bb-sortie-f">
            <p className="bb-fen-t">{t('ecran.commande')}</p>
            <pre tabIndex={0} aria-label={t('livre.sortie.label')}>{lignes.join('\n')}</pre>
          </div>
          <figcaption className="pj-mention">{t('livre.sortie.legende')}</figcaption>
        </figure>
        <ol className="bb-chaine" aria-label={t('livre.chaine.label')}>
          {etapes.map((e) => <li key={e.t}><h3>{e.t}</h3><p>{e.d}</p></li>)}
        </ol>
      </div>
    </section>
  );
}
