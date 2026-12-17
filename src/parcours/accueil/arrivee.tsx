import './arrivee.css';
import { getTranslations } from 'next-intl/server';
import { siteUrl } from '@/lib/site';
import { Mots } from './mots';

// Arrival: four posters (portrait, time, money, AI) drawn with the same 64 lines. Pinned, they share one stage and the last one
// shrinks into the screen of the dark room (ouverture.tsx). Without pinning (reduced motion, ?flat, short window, no JS) they are stacked.
// Drawing and timing: effets/lignes.ts and effets/arrivee.ts. The visible phrases are decorative pieces: screen readers get them as one sentence each.

async function textes() {
  const t = await getTranslations('accueil');
  return { t, lignes: (cle: string) => t.raw(`arrivee.${cle}` as never) as string[] };
}

export default async function Arrivee() {
  const { t, lignes } = await textes();
  const phrases = [lignes('temps'), lignes('argent'), [...lignes('question'), ...lignes('reponse')]].map((l) => l.join(' ')).join(' ');
  return (
    <div className="arr" id="arrivee">
      <p className="sr-only">{phrases}</p>
      <div className="arr-fixe">
        <div className="arr-a" id="arr-a" data-theme="affiche">
          <canvas className="arr-c" aria-hidden="true" />
          <div className="arr-p arr-moi">
            <h1 className="arr-nom"><span className="n1"><i>Wael</i></span> <span className="n2"><i>Chatoui</i></span></h1>
            <p className="arr-metier"><Mots mots={lignes('metier')} /></p>
            {/* A plain <img>: the largest paint of the page, one small file for every screen. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="arr-img" src="/parcours/arrivee/wael.webp" width={1200} height={1200} alt={t('arrivee.portrait')} fetchPriority="high" />
            <p className="arr-cue" aria-hidden="true"><span>{t('arrivee.cue')}</span><i /></p>
          </div>
          <div className="arr-p arr-temps" aria-hidden="true">
            <p className="arr-gros"><Mots mots={lignes('temps')} /></p>
          </div>
          <div className="arr-p arr-argent" aria-hidden="true">
            {(['g', 'c', 'd'] as const).map((place, i) => (
              <p className={`arr-gros ${place}`} key={place}><span>{lignes('argent')[i]}</span></p>
            ))}
          </div>
          <div className="arr-p arr-ia" aria-hidden="true">
            <p className="arr-gros g"><Mots mots={lignes('question')} /></p>
            <p className="arr-gros d"><Mots mots={lignes('reponse')} /></p>
          </div>
        </div>
      </div>
      <div className="arr-apres" id="besoins" tabIndex={-1} />
    </div>
  );
}

/** Phones only, once: "even better on a computer". Shown and closed by the head script (html.arr-porte), completed by effets/porte.ts. */
export async function Porte() {
  const { t, lignes } = await textes();
  return (
    <div className="porte" id="porte" role="dialog" aria-modal="true" aria-labelledby="porte-t" tabIndex={-1}>
      <canvas className="porte-c" aria-hidden="true" />
      <p className="arr-gros porte-nom">Wael Chatoui</p>
      <div className="porte-poste" aria-hidden="true">
        <div className="porte-ecran" id="porte-ecran">
          <div className="arr-p arr-temps"><canvas className="arr-f" /><p className="arr-gros"><Mots mots={lignes('temps')} /></p></div>
        </div>
      </div>
      <p className="arr-gros porte-t" id="porte-t"><Mots mots={lignes('ordinateur.titre')} /></p>
      <button type="button" className="porte-go" id="porte-go">{t('arrivee.ordinateur.continuer')}</button>
      <button type="button" className="porte-lien" id="porte-lien" data-lien={`${siteUrl}/`} data-copie={t('arrivee.ordinateur.copie')}>{t('arrivee.ordinateur.lien')}</button>
    </div>
  );
}
