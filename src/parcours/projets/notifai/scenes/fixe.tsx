import { getTranslations } from 'next-intl/server';
import Salon from '../salon';
import Telephone from '../telephone';

/**
 * Layer shared by scenes 1 to 3, after the opening text: the salon and the phone. Placed by CSS alone, it stays behind the texts
 * while they scroll (html.pj-pin). First state, the one of the opening: the whole conversation is on screen; main.ts plays it.
 */
export default async function Fixe() {
  const t = await getTranslations('projet-notifai');
  return (
    <div className="nf-fixe" aria-hidden="true">
      <Salon />
      {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
      <div className="nf-tel-w" id="nf-tel" data-ecran suppressHydrationWarning><Telephone vivant ecran="fil" /></div>
      <p className="pj-mention nf-mention" id="nf-mention">{t('outil.illustration')}</p>
    </div>
  );
}
