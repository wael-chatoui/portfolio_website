import { getTranslations } from 'next-intl/server';
import { IconeBulle, IconeCarte, IconeDoc } from '../icones';

/** Scene 2: the need. Knowledge, conversations and subscriptions start apart and end in one window (main.ts drives --j and --j2). */
export default async function Besoin() {
  const t = await getTranslations('projet-miria');
  const items = t.raw('besoin.ilots.connaissances.items') as { type: string; texte: string }[];
  const bulles = t.raw('besoin.ilots.conversations.bulles') as string[];
  const lignes = t.raw('besoin.ilots.abonnements.lignes') as { offre: string; statut: string }[];
  return (
    <section id="besoin" className="pj-piste mi-s2" data-scene data-theme="sombre" aria-labelledby="mi-h2">
      <div className="pj-calque">
        <div className="mi-s2-txt">
          <h2 className="mi-titre2" id="mi-h2">{t('besoin.titre')}</h2>
          <p className="mi-lede">{t('besoin.lede')}</p>
        </div>
        <div className="mi-ilots" id="mi-ilots" aria-hidden="true">
          <p className="mi-ilots-t">{t('ouverture.titre')}</p>
          <div className="mi-ilot i1">
            <p className="mi-ilot-t"><IconeDoc />{t('besoin.ilots.connaissances.titre')}</p>
            {items.map((l) => <p key={l.texte} className="mi-i-d"><span>{l.type}</span>{l.texte}</p>)}
          </div>
          <div className="mi-ilot i2">
            <p className="mi-ilot-t"><IconeBulle />{t('besoin.ilots.conversations.titre')}</p>
            {bulles.map((b, i) => <p key={b} className={i === 1 ? 'mi-i-b ro' : 'mi-i-b'}>{b}</p>)}
          </div>
          <div className="mi-ilot i3">
            <p className="mi-ilot-t"><IconeCarte />{t('besoin.ilots.abonnements.titre')}</p>
            {lignes.map((l, i) => <p key={i} className="mi-i-r">{l.offre}<span className={i === 2 ? 'mi-pill att' : 'mi-pill act'}>{l.statut}</span></p>)}
          </div>
        </div>
      </div>
    </section>
  );
}
