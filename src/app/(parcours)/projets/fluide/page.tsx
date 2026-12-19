import '@/parcours/projets/fluide/fluide.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import { getTranslations } from 'next-intl/server';
import Effets from '@/parcours/projets/fluide/effets';
import Ouverture from '@/parcours/projets/fluide/scenes/ouverture';
import Besoin from '@/parcours/projets/fluide/scenes/besoin';
import Outil from '@/parcours/projets/fluide/scenes/outil';
import Livre from '@/parcours/projets/fluide/scenes/livre';
import Suite from '@/parcours/projets/fluide/scenes/suite';

export const generateMetadata = () => metadonneesProjet('fluide');
export const viewport = viewportProjet('#141518');

export default async function Fluide() {
  const t = await getTranslations('projet-fluide');
  return (
    <PageProjet slug="fluide" besoin={2} Effets={Effets} attendre="fl-carte" retour={t('retour')} scenes={{ livre: t('barre.livre') }}>
      {/* One plain dark wall from the first scene to the last: the session card, the week, the card on its rack, the phone. */}
      <div className="fl-salle" id="fl-salle">
        <Ouverture />
        <Besoin />
        <Outil />
        <Livre />
        <Suite />
      </div>
    </PageProjet>
  );
}
