import '@/parcours/projets/miria/miria.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import Resultats from '@/parcours/projets/commun/resultats';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Bibliotheque from '@/parcours/projets/miria/bibliotheque';
import Effets from '@/parcours/projets/miria/effets';
import Ouverture from '@/parcours/projets/miria/scenes/ouverture';
import Besoin from '@/parcours/projets/miria/scenes/besoin';
import Outil from '@/parcours/projets/miria/scenes/outil';
import Livre from '@/parcours/projets/miria/scenes/livre';
import Suite from '@/parcours/projets/miria/scenes/suite';

export const generateMetadata = () => metadonneesProjet('miria');
export const viewport = viewportProjet('#0b1220');

export default function Miria() {
  return (
    <PageProjet slug="miria" besoin={3} Effets={Effets} attendre="mi-ecran">
      {/* World: scenes 1 to 3 pass in front of the same bookcase. */}
      <div className="mi-monde" id="mi-monde">
        <Bibliotheque />
        <Ouverture />
        <Besoin />
        <Outil />
      </div>
      <Livre />
      <Resultats slug="miria" />
      <Suite />
    </PageProjet>
  );
}
