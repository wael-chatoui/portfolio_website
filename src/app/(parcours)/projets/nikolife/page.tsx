import '@/parcours/projets/nikolife/nikolife.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import Resultats from '@/parcours/projets/commun/resultats';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/nikolife/effets-serveur';
import Fixe from '@/parcours/projets/nikolife/scenes/fixe';
import Ouverture from '@/parcours/projets/nikolife/scenes/ouverture';
import Besoin from '@/parcours/projets/nikolife/scenes/besoin';
import Outil from '@/parcours/projets/nikolife/scenes/outil';
import Livre from '@/parcours/projets/nikolife/scenes/livre';
import Suite from '@/parcours/projets/nikolife/scenes/suite';

export const generateMetadata = () => metadonneesProjet('nikolife');
export const viewport = viewportProjet('#16233f');

export default function Nikolife() {
  return (
    <PageProjet slug="nikolife" besoin={3} Effets={Effets} attendre="nk-ecran">
      {/* World: scenes 1 to 3 share one garage (cars and cards pinned behind the texts). */}
      <div className="nk-monde" id="nk-monde">
        <Fixe />
        <Ouverture />
        <Besoin />
        <Outil />
      </div>
      <Livre />
      <Resultats slug="nikolife" />
      <Suite />
    </PageProjet>
  );
}
