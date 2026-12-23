import '@/parcours/projets/notifai/notifai.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import Resultats from '@/parcours/projets/commun/resultats';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/notifai/effets';
import Ouverture from '@/parcours/projets/notifai/scenes/ouverture';
import Fixe from '@/parcours/projets/notifai/scenes/fixe';
import Besoin from '@/parcours/projets/notifai/scenes/besoin';
import Outil from '@/parcours/projets/notifai/scenes/outil';
import Livre from '@/parcours/projets/notifai/scenes/livre';
import Suite from '@/parcours/projets/notifai/scenes/suite';

export const generateMetadata = () => metadonneesProjet('notifai');
export const viewport = viewportProjet('#17142d');

export default function Notifai() {
  return (
    <PageProjet slug="notifai" besoin={2} Effets={Effets} attendre="nf-tel">
      {/* World: scenes 1 to 3 share the salon and the phone (Fixe), pinned behind the texts. */}
      <div className="nf-monde" id="nf-monde">
        <Ouverture />
        <Fixe />
        <Besoin />
        <Outil />
      </div>
      <Livre />
      <Resultats slug="notifai" />
      <Suite />
    </PageProjet>
  );
}
