import '@/parcours/projets/leads/leads.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/leads/effets';
import Fixe from '@/parcours/projets/leads/scenes/fixe';
import Ouverture from '@/parcours/projets/leads/scenes/ouverture';
import Besoin from '@/parcours/projets/leads/scenes/besoin';
import Outil from '@/parcours/projets/leads/scenes/outil';
import Livre from '@/parcours/projets/leads/scenes/livre';
import Suite from '@/parcours/projets/leads/scenes/suite';

export const generateMetadata = () => metadonneesProjet('leads');
export const viewport = viewportProjet('#050912');

export default function Leads() {
  return (
    <PageProjet slug="leads" besoin={1} Effets={Effets} attendre="lg-ecran">
      {/* World: scenes 1 to 3 share one control table (map canvas and tracking board pinned behind the texts). */}
      <div className="lg-monde" id="lg-monde">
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
