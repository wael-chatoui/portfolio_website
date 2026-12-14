import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';

type Etape = { t: string; d: string };

/** Scene 4: what was delivered. Program output with a "prototype, on hold" stamp, then the chain of four steps. */
export default async function Livre() {
  const t = await getTranslations('projet-screen-ai-copilot');
  const lignes = t.raw('livre.sortie.lignes') as string[];
  const etapes = t.raw('livre.chaine.etapes') as Etape[];
  return (
    <section id="livre" className="bb-s4 m-grain" data-scene data-theme="papier" aria-labelledby="bb-h4">
      <i className="bb-quad" aria-hidden="true" />
      <div className="bb-s4-in">
        <div className="bb-s4-tete">
          <p className="etiquette bb-k4">{t('livre.kicker')}</p>
          <h2 className="bb-t4" id="bb-h4">{t('livre.titre')}</h2>
          <p className="bb-d4">{t('livre.description')}</p>
        </div>
        <figure className="bb-sortie" id="bb-sortie">
          <div className="bb-fen-sortie">
            <p className="bb-fen-sortie-t"><i /><i /><i /><span>{t('ecran.commande')}</span></p>
            <pre className="bb-pre-s" tabIndex={0} aria-label={t('livre.sortie.label')}>{lignes.join('\n')}</pre>
          </div>
          <p className="bb-tampon etiquette" aria-label={t('livre.sortie.tampon.label')}><span>{t('livre.sortie.tampon.a')}</span><span>{t('livre.sortie.tampon.b')}</span></p>
          <figcaption className="etiquette bb-legende">{t('livre.sortie.legende')}</figcaption>
        </figure>
        <ol className="bb-chaine" id="bb-chaine" aria-label={t('livre.chaine.label')}>
          {etapes.map((e, i) => (
            <li key={e.t} style={{ '--k': i } as CSSProperties}>
              <span className="bb-ch-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="bb-ch-t">{e.t}</h3>
              <p className="bb-ch-d">{e.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
