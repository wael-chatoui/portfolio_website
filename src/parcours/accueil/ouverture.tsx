import Image from 'next/image';
import './ouverture.css';
import { getTranslations } from 'next-intl/server';
import { BESOINS, SITES, type Besoin as BesoinDonnee } from './donnees';
import Arrivee from './arrivee';
import { icones } from './svg';
import { Mots } from './mots';

// The arrival (arrivee.tsx), then the pinned opening scene: WebGL room, the four needs, the curtain and the ceiling light.
// Layout and timing are computed by effets/ouverture.ts from the scroll position inside #ouverture.

async function Besoin({ b }: { b: BesoinDonnee }) {
  const t = await getTranslations('accueil');
  const k = `besoins.${b.cle}` as const;
  const c = (cle: string, valeurs?: Record<string, string>) => t(`besoins.commun.${cle}` as never, valeurs as never);
  const projet = t(`realisations.projets.${b.slug}.nom` as never);
  const flux = b.type === 'outil' ? (t.raw(`${k}.flux`) as { cap: string; titre: string; detail: string }[]) : null;
  return (
    <article className="sc-b" id={`besoin-${b.cle}`} data-besoin={b.n} aria-labelledby={`sc-b${b.n}-t`}>
      <p className="sc-b-num t-chiffre" aria-hidden="true">{b.cle}</p>
      <div className="sc-b-txt">
        <p className="sc-b-k etiquette">{c('etiquette', { n: b.cle })}</p>
        <h2 className="sc-b-t" id={`sc-b${b.n}-t`}>{t(`${k}.titre` as never)}</h2>
        <p className="sc-b-d">{t(`${k}.description` as never)}</p>
      </div>
      {flux ? (
        <div className="sc-b-fig sc-b-fig-flow">
          <ol className="sc-flow" aria-label={c('flux', { projet })}>
            {flux.map((e, i) => (
              <li className="sc-node" key={e.titre}>
                <span className="sc-node-cap">{e.cap}</span>
                {icones[`${b.slug}${i + 1}`]}
                <strong className="sc-node-t">{e.titre}</strong>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <figure className="sc-b-fig sc-b-fig-img">
          <Image
            src={b.image!.src}
            width={b.image!.largeur}
            height={b.image!.hauteur}
            sizes="(max-width: 900px) 100vw, 50vw"
            alt={t(`${k}.capture` as never)}
          />
        </figure>
      )}
      <div className="sc-b-rel">
        <p className="sc-b-a">
          <a className="btn" href={`/projets/${b.slug}`} data-vers="droite" data-projet={b.slug}>{c('voir')}<span className="sr-only">{t(`${k}.voirSr` as never)}</span></a>
          <span className="sc-b-proj etiquette" aria-hidden="true">{projet}</span>
        </p>
      </div>
    </article>
  );
}

async function Plafonnier() {
  const t = await getTranslations('accueil');
  const titre = t.raw('ouverture.plafonnier.titre') as string[];
  const legende = (
    <div className="sc-plaf-leg etiquette" aria-hidden="true">
      <span className="sc-pl-line"><i>A</i><b /><i>A</i></span>
      <span className="sc-pl-row">
        <span>{t('ouverture.plafonnier.planche')}</span>
        <span>{t('ouverture.plafonnier.compte')}</span>
        <span>{t('ouverture.plafonnier.echelle')}</span>
      </span>
    </div>
  );
  return (
    <div className="sc-plaf" id="sc-plaf" data-theme="papier">
      <div className="sc-plaf-dark" id="sc-plaf-dark">
        <i className="sc-tube" id="sc-tube" aria-hidden="true" />
        <h2 className="sc-plaf-t t-geant" id="sc-plaf-t"><Mots mots={titre} /></h2>
        {legende}
      </div>
      <div className="sc-plaf-light" id="sc-plaf-light" aria-hidden="true">
        <p className="sc-plaf-t t-geant"><Mots mots={titre} /></p>
        {legende}
      </div>
    </div>
  );
}

export default async function Ouverture() {
  const t = await getTranslations('accueil');
  const titre = t.raw('ouverture.titre') as string[];
  return (
    <section id="ouverture" className="sc" data-theme="sombre" aria-label={t('ouverture.label')}>
      <a className="skip" href="#besoins">{t('arrivee.passer')}</a>
      <Arrivee />
      <div className="sc-pin" id="sc-pin">
        <canvas className="sc-gl" id="sc-gl" aria-hidden="true" />

        <div className="sc-open">
          <h2 className="sc-h1" id="sc-h1"><Mots mots={titre} /></h2>
          <p className="sc-lede" id="sc-lede"><span>{t('ouverture.lede')}</span></p>
        </div>

        <div className="sc-scr" id="sc-scr" role="img" aria-label={t('ouverture.ecran.veille')}>
          {/* A plain <img>, not next/image: the effects swap `src` when WebGL is missing, which a srcset would override.
              lazy: hidden (display:none) while the room is pinned, so the browser never fetches it then; it loads in flat mode and without WebGL, where it shows. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sc-scr-img" id="sc-scr-img" src="/parcours/ecran/notifai.webp" width={1440} height={900} alt="" loading="lazy" decoding="async" />
          <div className="sc-frame" aria-hidden="true"><i className="e1" /><i className="e2" /><i className="e3" /><i className="e4" /><s className="h1" /><s className="h2" /><s className="h3" /><s className="h4" /></div>
          <p className="sc-chip" id="sc-chip" aria-hidden="true"><i /><span id="sc-chip-t">{SITES.notifai}</span><span className="sc-chip-s">{t('ouverture.enLigne')}</span></p>
        </div>

        <div className="sc-veille" id="sc-veille">
          <p className="sc-veille-k etiquette">{t('ouverture.veille')}</p>
        </div>

        <div className="sc-needs" id="sc-needs">
          {BESOINS.map((b) => <Besoin key={b.cle} b={b} />)}
        </div>

        <Plafonnier />
        <p className="sr-only" id="sc-live" role="status" aria-live="polite" />
      </div>
    </section>
  );
}
