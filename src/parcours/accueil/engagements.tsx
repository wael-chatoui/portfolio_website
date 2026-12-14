import { getTranslations } from 'next-intl/server';

// Orange band lit once on scroll (effets/fin.ts).
export default async function Engagements() {
  const t = await getTranslations('accueil');
  const faits = t.raw('engagements.faits') as { etiquette: string; texte: string }[];
  return (
    <section id="engagements" className="fn-eng m-orange" data-theme="orange" aria-labelledby="engagements-t">
      <i className="fn-tube" aria-hidden="true" />
      <div className="fn-eng-in">
        <header className="fn-eng-head">
          <p className="etiquette">{t('engagements.kick')}</p>
          <h2 className="etiquette" id="engagements-t">{t('engagements.titre')}</h2>
          <p className="etiquette fn-eng-cote" aria-hidden="true">{t('engagements.cote')}</p>
        </header>
        <ul className="fn-faits">
          {faits.map((f) => (
            <li className="fn-fait" key={f.etiquette}>
              <span className="etiquette">{f.etiquette}</span>
              <p className="fn-fait-t">{f.texte}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
