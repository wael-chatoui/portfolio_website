import '@/parcours/projets/attio/attio.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/attio/effets';
import Fixe from '@/parcours/projets/attio/scenes/fixe';
import Ouverture from '@/parcours/projets/attio/scenes/ouverture';
import Besoin from '@/parcours/projets/attio/scenes/besoin';
import Outil from '@/parcours/projets/attio/scenes/outil';
import Livre from '@/parcours/projets/attio/scenes/livre';
import Suite from '@/parcours/projets/attio/scenes/suite';

export const generateMetadata = () => metadonneesProjet('attio');
export const viewport = viewportProjet('#070d0e');

export default function Attio() {
  return (
    <PageProjet slug="attio" besoin={4} Effets={Effets} attendre="ab-plaque">
      {/* World: scenes 1 to 3 share one bench (perforated wall and workbench pinned behind the texts). */}
      <div className="ab-monde" id="ab-monde">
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
