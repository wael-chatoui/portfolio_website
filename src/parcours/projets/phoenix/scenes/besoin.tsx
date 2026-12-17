import { getTranslations } from 'next-intl/server';

/** Scene 2: the need, in a dark blurred panel over the pavilion (the only blurred panel of the site, kept on purpose). */
export default async function Besoin() {
  const t = await getTranslations('projet-phoenix');
  return (
    <section id="besoin" className="pj-piste ph-s2" data-scene data-theme="sombre" aria-labelledby="ph-h2">
      <div className="pj-calque">
        <div className="ph-s2-txt">
          <h2 className="ph-titre2" id="ph-h2">{t('besoin.titre')}</h2>
          <p>{t('besoin.lede')}</p>
        </div>
      </div>
    </section>
  );
}
