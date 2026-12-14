import '@/parcours/projets/notifai/notifai.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/notifai/effets';
import Fixe from '@/parcours/projets/notifai/scenes/fixe';
import Ouverture from '@/parcours/projets/notifai/scenes/ouverture';
import Besoin from '@/parcours/projets/notifai/scenes/besoin';
import Outil from '@/parcours/projets/notifai/scenes/outil';
import Livre from '@/parcours/projets/notifai/scenes/livre';
import Suite from '@/parcours/projets/notifai/scenes/suite';

export const generateMetadata = () => metadonneesProjet('notifai');
export const viewport = viewportProjet('#0a0914');

export default function Notifai() {
  return (
    <PageProjet slug="notifai" besoin={2} Effets={Effets} attendre="nf-miroir">
      {/* World: scenes 1 to 3 share one room (canvas and phone pinned behind the texts). */}
      <div className="nf-monde" id="nf-monde">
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
