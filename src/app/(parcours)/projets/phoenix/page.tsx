import '@/parcours/projets/phoenix/phoenix.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import Resultats from '@/parcours/projets/commun/resultats';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/phoenix/effets';
import Fixe from '@/parcours/projets/phoenix/scenes/fixe';
import Ouverture from '@/parcours/projets/phoenix/scenes/ouverture';
import Besoin from '@/parcours/projets/phoenix/scenes/besoin';
import Outil from '@/parcours/projets/phoenix/scenes/outil';
import Livre from '@/parcours/projets/phoenix/scenes/livre';
import Suite from '@/parcours/projets/phoenix/scenes/suite';

export const generateMetadata = () => metadonneesProjet('phoenix');
export const viewport = viewportProjet('#12323d');

export default function Phoenix() {
  return (
    <PageProjet slug="phoenix" besoin={3} Effets={Effets} attendre="ph-ecran">
      {/* World: scenes 1 to 3 share one valley (landscape pinned behind the texts). */}
      <div className="ph-monde" id="ph-monde">
        <Fixe />
        <Ouverture />
        <Besoin />
        <Outil />
      </div>
      <Livre />
      <Resultats slug="phoenix" />
      <Suite />
    </PageProjet>
  );
}
