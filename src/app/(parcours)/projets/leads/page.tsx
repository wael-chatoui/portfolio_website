import '@/parcours/projets/leads/leads.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import Resultats from '@/parcours/projets/commun/resultats';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/leads/effets';
import Ouverture from '@/parcours/projets/leads/scenes/ouverture';
import Ville from '@/parcours/projets/leads/scenes/ville';
import Besoin from '@/parcours/projets/leads/scenes/besoin';
import Outil from '@/parcours/projets/leads/scenes/outil';
import Livre from '@/parcours/projets/leads/scenes/livre';
import Suite from '@/parcours/projets/leads/scenes/suite';

export const generateMetadata = () => metadonneesProjet('leads');
export const viewport = viewportProjet('#050912');

export default function Leads() {
  return (
    <PageProjet slug="leads" besoin={1} Effets={Effets} attendre="lg-ecran">
      <Ouverture />
      {/* World: scenes 2 and 3 share one city, pinned behind them. */}
      <div className="lg-monde" id="lg-monde">
        <Ville />
        <Besoin />
        <Outil />
      </div>
      <Livre />
      <Resultats slug="leads" />
      <Suite />
    </PageProjet>
  );
}
