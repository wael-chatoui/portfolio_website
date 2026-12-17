import { getTranslations } from 'next-intl/server';

// Orange band lit once on scroll (effets/fin.ts).
export default async function Engagements() {
  const t = await getTranslations('accueil');
  const faits = t.raw('engagements.faits') as string[];
  return (
    <section id="engagements" className="fn-eng m-orange" data-theme="orange" aria-labelledby="engagements-t">
      <i className="fn-tube" aria-hidden="true" />
      <div className="fn-eng-in">
        {/* The four sentences stand alone: the heading is only read aloud. */}
        <h2 className="sr-only" id="engagements-t">{t('engagements.titre')}</h2>
        <ul className="fn-faits">
          {faits.map((f) => <li className="fn-fait" key={f}><p className="fn-fait-t">{f}</p></li>)}
        </ul>
      </div>
    </section>
  );
}
