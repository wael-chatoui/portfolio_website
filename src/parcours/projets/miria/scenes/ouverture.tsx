import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { avantPeinture } from './avant-peinture';

/** Scene 1: the public site on a monitor, title and lede over the wall of books (canvas #mi-gl, drawn by main.ts). */
export default async function Ouverture() {
  const t = await getTranslations('projet-miria');
  return (
    <>
      <canvas className="mi-gl" id="mi-gl" aria-hidden="true" />
      <section id="ouverture" className="pj-piste mi-s1" data-scene data-theme="sombre" aria-labelledby="mi-h1">
        <div className="pj-calque">
          <figure className="mi-moniteur" aria-hidden="true">
            {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
            <div className="mi-m-ecran" id="mi-moniteur" data-ecran suppressHydrationWarning>
              <Image src="/parcours/projects/miria/accueil-bureau.jpg" width={1440} height={900} alt="" sizes="(max-width: 700px) 90vw, 640px" loading="eager" decoding="async" />
            </div>
            <figcaption className="etiquette mi-m-etq"><i className="mi-led" />{t('ouverture.moniteur')}</figcaption>
          </figure>
          <div className="mi-s1-txt">
            <p className="etiquette mi-k">{t('ouverture.kicker')}</p>
            <h1 className="mi-titre" id="mi-h1">{t('ouverture.titre')}</h1>
            <p className="mi-lede">{t('ouverture.lede')}</p>
            <ul className="mi-puces">
              <li className="mi-puce"><i className="mi-led mi-vert" aria-hidden="true" />{t('ouverture.enLigne')}</li>
            </ul>
          </div>
          <p className="mi-cue" aria-hidden="true"><span>{t('ouverture.defiler')}</span><i /></p>
        </div>
      </section>
      <script dangerouslySetInnerHTML={{ __html: avantPeinture }} />
    </>
  );
}
