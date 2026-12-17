import '@/parcours/projets/miria/miria.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import { serif } from '@/parcours/projets/miria/police';
import Effets from '@/parcours/projets/miria/effets';
import Ouverture from '@/parcours/projets/miria/scenes/ouverture';
import Besoin from '@/parcours/projets/miria/scenes/besoin';
import Outil from '@/parcours/projets/miria/scenes/outil';
import Livre from '@/parcours/projets/miria/scenes/livre';
import Suite from '@/parcours/projets/miria/scenes/suite';

export const generateMetadata = () => metadonneesProjet('miria');
export const viewport = viewportProjet('#07090d');

export default function Miria() {
  return (
    <PageProjet slug="miria" besoin={3} Effets={Effets} attendre="mi-moniteur">
      {/* World: scenes 1 to 3 share one wall of books (canvas pinned behind the scenes). */}
      <div className={`mi-monde ${serif.variable}`} id="mi-monde">
        <Ouverture />
        <Besoin />
        <Outil />
      </div>
      <Livre />
      <Suite />
    </PageProjet>
  );
}
