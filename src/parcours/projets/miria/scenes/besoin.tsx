import { getTranslations } from 'next-intl/server';

const ICONES = {
  connaissances: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.5 1.5h6l3 3v10h-9z" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M9.5 1.5v3h3M5.5 8h5M5.5 10.5h5" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  ),
  conversations: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 3.5h12v7H8l-3 2.5v-2.5H2z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  ),
  abonnements: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1.8" y="3.5" width="12.4" height="9" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M1.8 6.6h12.4M4 10h3" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  ),
};

/** Scene 2: the need. Three islands (knowledge, conversations, subscriptions) join into one product (main.ts drives --j and --j2). */
export default async function Besoin() {
  const t = await getTranslations('projet-miria');
  const items = t.raw('besoin.ilots.connaissances.items') as { type: string; texte: string }[];
  const bulles = t.raw('besoin.ilots.conversations.bulles') as string[];
  const lignes = t.raw('besoin.ilots.abonnements.lignes') as { offre: string; statut: string }[];
  return (
    <section id="besoin" className="pj-piste mi-s2" data-scene data-theme="sombre" aria-labelledby="mi-h2">
      <div className="pj-calque">
        <p className="mi-num mi-num2 t-chiffre" aria-hidden="true">{t('besoin.numero')}</p>
        <div className="mi-s2-txt">
          <p className="etiquette mi-k">{t('besoin.kicker')}</p>
          <h2 className="mi-titre2" id="mi-h2">{t('besoin.titre')}</h2>
          <p className="mi-lede">{t('besoin.lede')}</p>
        </div>
        <div className="mi-isles" id="mi-isles" aria-hidden="true">
          <div className="mi-isle i1">
            <p className="etiquette mi-isle-k">{ICONES.connaissances}{t('besoin.ilots.connaissances.titre')}</p>
            <ul>{items.map((l, i) => <li key={i}><b>{l.type}</b>{l.texte}</li>)}</ul>
          </div>
          <div className="mi-isle i2">
            <p className="etiquette mi-isle-k">{ICONES.conversations}{t('besoin.ilots.conversations.titre')}</p>
            {bulles.map((b, i) => <p key={i} className={`mi-i-b ${i === 1 ? 'ro' : 'ex'}`}>{b}</p>)}
          </div>
          <div className="mi-isle i3">
            <p className="etiquette mi-isle-k">{ICONES.abonnements}{t('besoin.ilots.abonnements.titre')}</p>
            {lignes.map((l, i) => (
              <p key={i} className="mi-i-r"><span>{l.offre}</span><em className={i === 2 ? 'mi-pill att' : 'mi-pill act on'}>{l.statut}</em></p>
            ))}
          </div>
          <p className="mi-pont" id="mi-pont"><span className="etiquette">{t('besoin.ilots.pont')}</span></p>
        </div>
      </div>
    </section>
  );
}
