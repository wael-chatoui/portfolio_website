import '@/parcours/projets/flashscore/flashscore.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import Resultats from '@/parcours/projets/commun/resultats';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/flashscore/effets';
import Ouverture from '@/parcours/projets/flashscore/scenes/ouverture';
import Besoin from '@/parcours/projets/flashscore/scenes/besoin';
import Outil from '@/parcours/projets/flashscore/scenes/outil';
import Livre from '@/parcours/projets/flashscore/scenes/livre';
import Suite from '@/parcours/projets/flashscore/scenes/suite';

export const generateMetadata = () => metadonneesProjet('flashscore');
export const viewport = viewportProjet('#0b1722');

export default function Flashscore() {
  return (
    <PageProjet slug="flashscore" besoin={4} Effets={Effets} attendre="fs-ecran">
      <Ouverture />
      <Besoin />
      <Outil />
      <Livre />
      <Resultats slug="flashscore" />
      <Suite />
    </PageProjet>
  );
}
