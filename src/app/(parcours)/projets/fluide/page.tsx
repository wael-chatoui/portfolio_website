import '@/parcours/projets/fluide/fluide.css';
import '@/parcours/projets/fluide/fluide-decor.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import { getTranslations } from 'next-intl/server';
import Effets from '@/parcours/projets/fluide/effets';
import Fixe from '@/parcours/projets/fluide/scenes/fixe';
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
    <PageProjet slug="fluide" besoin={2} Effets={Effets} attendre="fl-carte-w" retour={t('retour')} scenes={{ outil: t('marqueur.outil'), livre: t('marqueur.livre') }}>
      {/* World: scenes 1 to 3 share one stage (the card, the week and the light stay pinned behind the texts). */}
      <div className="fl-monde" id="fl-monde">
        <Fixe />
        <Ouverture />
        <Besoin />
        <Outil />
      </div>
      <Livre />
      <Suite />
    </PageProjet>
  );
}
