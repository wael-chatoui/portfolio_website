import { getLocale, getTranslations } from 'next-intl/server';
import Langue from '@/parcours/langue';
import { calendlyUrl } from '@/lib/site';

// Server components for the fixed top bar (class "barre", styles in styles/style.css and styles/projet.css).
// All text comes from the "parcours" messages. The runtime (socle) finds the bar by its id="barre".

async function selecteurLangue() {
  const t = await getTranslations('parcours');
  const locale = (await getLocale()) === 'en' ? 'en' : 'fr';
  return (
    <Langue
      locale={locale}
      label={t('langue.groupe')}
      names={{ fr: t('langue.fr'), en: t('langue.en') }}
    />
  );
}

async function Reserver() {
  const t = await getTranslations('parcours');
  return (
    <a className="barre-cta" href={calendlyUrl} target="_blank" rel="noopener noreferrer">
      {t('cta')} <span className="cta-suite">{t('ctaSuite')}</span>
      <span className="sr-only"> {t('nouvelOnglet')}</span>
    </a>
  );
}

/** Home bar (`avecLangue={false}`: the home keeps the prototype's bar and puts the switch in its footer; `theme="affiche"`: it opens on the arrival, see accueil/arrivee.css): brand, the four needs marker, section links, language switch, booking button. */
export async function Barre({ avecLangue = true, theme = 'sombre' }: { avecLangue?: boolean; theme?: 'sombre' | 'affiche' } = {}) {
  const t = await getTranslations('parcours');
  const langue = avecLangue ? await selecteurLangue() : null;
  return (
    <header className="barre" id="barre" data-theme={theme}>
      <div className="barre-in">
        <a className="marque" href="#top" aria-label={t('marqueHaut')} data-court={t('marqueCourt')}>
          <span className="marque-nom">{t('marque')}</span>
        </a>
        <nav className="repere" id="repere" aria-label={t('repereBesoins')}>
          {(['1', '2', '3', '4'] as const).map((n) => (
            <a key={n} href={`#besoin-0${n}`} data-besoin={n}>
              <span className="rp-n">0{n}</span>
              <i className="rp-led" aria-hidden="true" />
              <span className="rp-t">{t(`besoins.${n}`)}</span>
            </a>
          ))}
        </nav>
        <nav className="barre-liens" aria-label={t('liensSections')}>
          <a href="#savoir-faire">{t('liens.savoirFaire')}</a>
          {/* The only one kept under 900 px, with its short name (styles/style.css). */}
          <a href="#realisations"><span className="bl-long">{t('liens.realisations')}</span><span className="bl-court">{t('liens.projets')}</span></a>
          <a href="#produits">{t('liens.produits')}</a>
          <a href="#deroule">{t('liens.deroule')}</a>
          <a href="#contact">{t('liens.contact')}</a>
        </nav>
        {langue}
        <Reserver />
      </div>
    </header>
  );
}

/** Bar of a page outside the home and the presentations: brand, language switch, booking button. It opens in the ink of the light pages. */
export async function BarrePage() {
  const t = await getTranslations('parcours');
  return (
    <header className="barre" id="barre" data-theme="papier">
      <div className="barre-in">
        <a className="marque" href="/" data-vers="gauche" aria-label={t('marqueAccueil')} data-court={t('marqueCourt')}>
          <span className="marque-nom">{t('marque')}</span>
        </a>
        <span className="barre-vide" />
        {await selecteurLangue()}
        <Reserver />
      </div>
    </header>
  );
}

const SCENES = ['ouverture', 'besoin', 'outil', 'livre', 'suite'] as const;

/**
 * Presentation bar: "back to projects" link, brand, five scenes marker, language switch, booking button.
 * `besoin` (1-4) colours the marker (data-besoin). `slug` lets the back link return to the project row on the home.
 * Links keep data-vers="gauche": the slide transition (public/parcours/transition.js) reads it.
 */
export async function BarreProjet({ slug, besoin, retour, scenes }: { slug: string; besoin: 1 | 2 | 3 | 4; retour?: string; scenes?: Partial<Record<(typeof SCENES)[number], string>> }) {
  const t = await getTranslations('parcours');
  const langue = await selecteurLangue();
  return (
    <header className="barre pj-barre" id="barre" data-theme="sombre">
      <div className="barre-in">
        <a className="pj-retour" href={`/#project-${slug}`} data-vers="gauche">
          <svg viewBox="0 0 18 18" aria-hidden="true" focusable="false">
            <path d="M16 9H3m5-5L3 9l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <span>{retour ?? t('retour')}</span>
        </a>
        <a className="marque pj-marque" href="/" data-vers="gauche" aria-label={t('marqueAccueil')} data-court={t('marqueCourt')}>
          <span className="marque-nom">{t('marque')}</span>
        </a>
        <nav className="repere" id="repere" aria-label={t('scenes.repere')}>
          {SCENES.map((s) => (
            <a key={s} href={`#${s}`} data-besoin={besoin}>
              <span className="rp-n">{scenes?.[s] ?? t(`scenes.${s}`)}</span>
              <i className="rp-led" aria-hidden="true" />
              <span className="rp-t" aria-hidden="true">{scenes?.[s] ?? t(`scenes.${s}`)}</span>
            </a>
          ))}
        </nav>
        {langue}
        <Reserver />
      </div>
    </header>
  );
}
