import { getTranslations } from 'next-intl/server';

// "Produits": Wael's two own products, two rows of the same format as the réalisations (number in a circle, name, one line,
// drawn object, "Enter" circle). The objects slide in from the left as the section scrolls; an orange line comes down and plugs
// into each row. Each row is wired for the slide transition (id project-<slug> with a [data-ecran]). Effects: effets/produits.ts.

async function Fiche() {
  const t = await getTranslations('accueil');
  return (
    <svg viewBox="0 0 240 150" role="img" aria-label={t('produits.motapli.alt')}>
      <g transform="rotate(5 120 80)"><rect x="34" y="18" width="178" height="118" rx="4" fill="#cfd3cd" /></g>
      <g transform="rotate(-3 120 75)">
        <rect x="26" y="14" width="184" height="120" rx="4" fill="#e6eae5" />
        <path d="M26 44 H210 M26 68 H210 M26 92 H210 M26 116 H210" stroke="#9fb2c9" strokeWidth="1" opacity=".7" />
        <path d="M52 14 V134" stroke="#ff5b1f" strokeWidth="1" opacity=".5" />
        <text className="pd-apres" x="62" y="36" fontSize="10" fill="#ff5b1f" letterSpacing=".02em">{t('produits.motapli.apres')}</text>
        <text x="62" y="62" fontSize="10" fill="#0b0c0e">{t('produits.motapli.avant')}</text>
        <path className="pd-strike" pathLength={100} d="M58 59 H112" stroke="#ff5b1f" strokeWidth="1.6" />
        <path className="pd-lignes" d="M62 86 H128 M62 110 H150" stroke="#0b0c0e" strokeWidth="1" opacity=".25" />
      </g>
      <g transform="translate(184 112)"><circle r="24" fill="#0b0c0e" stroke="#ff5b1f" strokeWidth="2" /><circle className="pd-anneau" pathLength={100} r="24" transform="rotate(-90)" stroke="#ffb36b" strokeWidth="4" fill="none" /><text y="4" textAnchor="middle" fontSize="11" fontWeight="600" fill="#eef0ee">5:00</text></g>
    </svg>
  );
}

async function Carnet() {
  const t = await getTranslations('accueil');
  const sem = t('produits.fluide.sem');
  return (
    <svg viewBox="0 0 240 150" role="img" aria-label={t('produits.fluide.alt')}>
      <g transform="rotate(-2 120 75)">
        <rect x="36" y="12" width="176" height="128" rx="5" fill="#161a1f" stroke="#3a4048" strokeWidth="1.2" />
        <rect x="36" y="12" width="14" height="128" rx="3" fill="#ff5b1f" />
        <g fill="#07080a" stroke="#8b929a" strokeWidth="1.4"><rect x="26" y="26" width="22" height="7" rx="3.5" /><rect x="26" y="50" width="22" height="7" rx="3.5" /><rect x="26" y="74" width="22" height="7" rx="3.5" /><rect x="26" y="98" width="22" height="7" rx="3.5" /><rect x="26" y="122" width="22" height="7" rx="3.5" /></g>
        <text x="64" y="32" fontSize="8.5" fill="#a7aeb5" letterSpacing=".1em">{sem} 1</text>
        <text className="pd-s2 pd-s2a" x="140" y="32" fontSize="8.5" fill="#ffb36b" letterSpacing=".1em">{sem} 2</text>
        <path d="M62 40 H198" stroke="#3a4048" />
        <g fontSize="11" fill="#eef0ee">
          <text x="64" y="62">8 8 7</text><text className="pd-s2 pd-s2b" x="140" y="62" fill="#ffb36b">8 8 8</text>
          <text x="64" y="86">10 9 9</text><text className="pd-s2 pd-s2c" x="140" y="86" fill="#ffb36b">10 10 9</text>
          <text x="64" y="110">6 6 5</text><text className="pd-s2 pd-s2d" x="140" y="110" fill="#ffb36b">6 6 6</text>
        </g>
        <path d="M62 120 H198" stroke="#3a4048" />
        <rect className="pd-cadre" pathLength={100} x="132" y="68" width="68" height="24" fill="none" stroke="#ff5b1f" strokeWidth="1.4" rx="2" />
      </g>
    </svg>
  );
}

const PRODUITS = ['motapli', 'fluide'] as const;

export default async function Produits() {
  const t = await getTranslations('accueil');
  return (
    <section id="produits" className="pd" data-theme="sombre" aria-labelledby="pd-titre">
      <div className="pd-in" id="pd-in">
        <header className="pd-tete">
          <p className="etiquette pd-k"><i aria-hidden="true" />{t('produits.kicker')}</p>
          <h2 className="pd-t" id="pd-titre">{t('produits.titre')}</h2>
          <p className="pd-sous">{t('produits.sous')}</p>
          <p className="pd-cpt" aria-hidden="true">
            <span className="t-chiffre pd-gros" id="pd-gros">02</span>
            <span className="etiquette pd-gros-l">{t('produits.compteur')}</span>
          </p>
        </header>
        <div className="pd-cone" id="pd-cone" aria-hidden="true" />
        <div className="pd-lampe" id="pd-lampe" aria-hidden="true">
          <svg viewBox="0 0 60 58"><path d="M14 44 Q16 16 30 12 Q44 16 46 44 Z" fill="#1d2126" stroke="#8b929a" strokeWidth="1.3" /><ellipse cx="30" cy="44" rx="16" ry="3" fill="#ffd9a8" /><ellipse cx="30" cy="44" rx="24" ry="9" fill="rgba(255,200,130,.35)" /></svg>
        </div>
        <ul className="pd-liste" id="pd-liste">
          <li className="pd-filet" id="pd-filet" aria-hidden="true"><i /></li>
          <li className="pd-lueur" id="pd-lueur" aria-hidden="true" />
          {PRODUITS.map((slug, i) => (
            <li className="pd-row" id={`project-${slug}`} key={slug}>
              <a
                className="pd-lien"
                href={`/projets/${slug}`}
                data-vers="droite"
                data-projet={slug}
                aria-labelledby={`pn-${slug}`}
                aria-describedby={`pp-${slug} pl-${slug}`}
              >
                <span className="pd-n" aria-hidden="true">{i + 1}</span>
                <span className="pd-txt">
                  <span className="pd-nom" id={`pn-${slug}`}>{t(`produits.${slug}.nom`)}</span>
                  <span className="pd-phrase" id={`pp-${slug}`}>{t(`produits.${slug}.phrase`)}</span>
                </span>
                <span className="pd-obj" data-ecran suppressHydrationWarning><span className="pd-obj-in">{slug === 'motapli' ? <Fiche /> : <Carnet />}</span></span>
                <span className="pd-go rg-go" aria-hidden="true" data-label={t('produits.entrer')}><i /></span>
                <span className="sr-only" id={`pl-${slug}`}>{t('produits.ouvre')}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
